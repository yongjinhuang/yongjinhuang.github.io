import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSafeInlineHref,
  tokenizeInlineMarkdown,
} from '../../inline-markdown.ts';
import {
  hydrateVaultManifest,
  parseMarkdownHeadings,
} from '../markdown-utils.ts';
import {
  extractSpeechSegments,
  findBestSpeechSegmentIndex,
} from '../speech-utils.ts';
import { LruCache } from '../lru-cache.ts';

test('tokenizeInlineMarkdown parses bold, inline code, safe links, and downgrades unsafe schemes to plain text', () => {
  assert.deepEqual(tokenizeInlineMarkdown(''), []);

  const tokens = tokenizeInlineMarkdown(
    'Built **LLM gateways** with `TypeScript`, see [Docs](/docs), [Site](https://example.com), and [XSS](javascript:alert) plus [Proto](//evil.test).'
  );

  assert.deepEqual(tokens, [
    { type: 'text', value: 'Built ' },
    { type: 'bold', value: 'LLM gateways' },
    { type: 'text', value: ' with ' },
    { type: 'code', value: 'TypeScript' },
    { type: 'text', value: ', see ' },
    { type: 'link', label: 'Docs', href: '/docs' },
    { type: 'text', value: ', ' },
    { type: 'link', label: 'Site', href: 'https://example.com' },
    { type: 'text', value: ', and ' },
    { type: 'text', value: 'XSS' },
    { type: 'text', value: ' plus ' },
    { type: 'text', value: 'Proto' },
    { type: 'text', value: '.' },
  ]);

  assert.equal(isSafeInlineHref('https://yongjinhuang.github.io'), true);
  assert.equal(isSafeInlineHref('http://localhost:3000'), true);
  assert.equal(isSafeInlineHref('/en'), true);
  assert.equal(isSafeInlineHref('//evil.example/path'), false);
  assert.equal(isSafeInlineHref('javascript:void(0)'), false);
  assert.equal(isSafeInlineHref('data:text/html,<script>'), false);
});

test('parseMarkdownHeadings respects tilde fences, 4-backtick nested fences, and deduplicates slugs', () => {
  const md = [
    '# Overview',
    '',
    '~~~markdown',
    '## Fake Inside Tilde Fence',
    '~~~',
    '',
    '## Setup',
    '',
    '````markdown',
    '```ts',
    '### Fake Inside Nested 3-Tick Fence',
    '```',
    '## Still Inside 4-Tick Fence',
    '````',
    '',
    '## Setup',
    '### Setup',
  ].join('\n');

  const headings = parseMarkdownHeadings(md);

  assert.deepEqual(headings, [
    { line: 1, level: 1, text: 'Overview', slug: 'overview' },
    { line: 7, level: 2, text: 'Setup', slug: 'setup' },
    { line: 16, level: 2, text: 'Setup', slug: 'setup-1' },
    { line: 17, level: 3, text: 'Setup', slug: 'setup-2' },
  ]);
});

test('hydrateVaultManifest resolves canonical top-level, nested, html, glossary, and custom publicPath entries', () => {
  const meta = hydrateVaultManifest({
    vault: 'mental-model',
    categories: [
      {
        n: 'mental-model',
        l: 'Overview',
        files: [{ s: 'mental-model/00-INDEX', t: 'Index', w: 500, r: 3 }],
      },
      {
        n: 'systems-thinking',
        l: 'Systems Thinking',
        files: [
          { s: 'systems-thinking/01-loops', t: 'Feedback Loops', w: 900, r: 4 },
          {
            s: 'systems-thinking/02-sim',
            t: 'Simulator',
            w: 300,
            r: 2,
            k: 'h',
          },
          {
            s: 'systems-thinking/glossary',
            t: 'Vocabulary, Idioms & Expressions',
            w: 40,
            r: 2,
            k: 'g',
          },
          {
            s: 'systems-thinking/custom-doc',
            t: 'Custom Path Doc',
            w: 120,
            r: 1,
            f: 'README.custom.md',
            p: '/vaults/mental-model/special/README.custom.md',
          },
        ],
      },
    ],
  });

  assert.equal(meta.categories.length, 2);
  assert.equal(meta.files.length, 5);

  // Top-level vault file
  assert.equal(meta.files[0].filename, '00-INDEX.md');
  assert.equal(meta.files[0].publicPath, '/vaults/mental-model/00-INDEX.md');
  assert.equal(meta.files[0].kind, 'markdown');

  // Nested markdown
  assert.equal(meta.files[1].filename, '01-loops.md');
  assert.equal(
    meta.files[1].publicPath,
    '/vaults/mental-model/systems-thinking/01-loops.md'
  );
  assert.equal(meta.files[1].kind, 'markdown');

  // Nested HTML
  assert.equal(meta.files[2].filename, '02-sim.html');
  assert.equal(
    meta.files[2].publicPath,
    '/vaults/mental-model/systems-thinking/02-sim.html'
  );
  assert.equal(meta.files[2].kind, 'html');

  // Nested glossary
  assert.equal(meta.files[3].filename, 'glossary.json');
  assert.equal(
    meta.files[3].publicPath,
    '/vaults/mental-model/systems-thinking/glossary.json'
  );
  assert.equal(meta.files[3].kind, 'glossary');

  // Custom filename + publicPath override
  assert.equal(meta.files[4].filename, 'README.custom.md');
  assert.equal(
    meta.files[4].publicPath,
    '/vaults/mental-model/special/README.custom.md'
  );
});

test('extractSpeechSegments strips YAML frontmatter without shifting startLine, detects CJK, splits long clauses, and supports seeking', () => {
  const longClause = Array.from(
    { length: 45 },
    (_, i) => `word${String(i + 1).padStart(2, '0')}`
  ).join(' ');

  const md = [
    '---',
    'title: Distributed Consensus',
    'tags: [raft, systems]',
    '---',
    '',
    '# Consensus Basics',
    '',
    'Green Tea (绿茶) keeps latency low across replicas.',
    '',
    '分布式系统需要在一致性与可用性之间做出明确的工程权衡。',
    '',
    longClause,
  ].join('\n');

  const segments = extractSpeechSegments(md);
  assert.ok(segments.length >= 5);

  // Heading on line 6 retains exact line number after 4-line YAML frontmatter
  assert.equal(segments[0].text, 'Consensus Basics.');
  assert.equal(segments[0].startLine, 6);
  assert.equal(segments[0].sectionSlug, 'consensus-basics');
  assert.equal(segments[0].isCjk, false);

  // English paragraph with parenthetical Chinese gloss stays EN and strips CJK for Kokoro
  assert.equal(segments[1].startLine, 8);
  assert.equal(segments[1].isCjk, false);
  assert.equal(
    segments[1].kokoroText,
    'Green Tea keeps latency low across replicas.'
  );

  // Predominantly CJK paragraph is flagged isCjk: true
  assert.equal(segments[2].startLine, 10);
  assert.equal(segments[2].isCjk, true);
  assert.equal(segments[2].kokoroText, segments[2].text);

  // Oversized punctuation-free clause on line 12 splits into <= 230-char chunks
  const longChunks = segments.filter((s) => s.startLine === 12);
  assert.ok(longChunks.length >= 2);
  for (const chunk of longChunks) {
    assert.ok(chunk.text.length <= 230);
  }

  // Segment seeking by text + line, text only, and line fallback
  assert.equal(
    findBestSpeechSegmentIndex(segments, {
      startLine: 8,
      text: 'Green Tea (绿茶) keeps latency low',
    }),
    1
  );
  assert.equal(
    findBestSpeechSegmentIndex(segments, {
      text: '分布式系统需要在一致性与可用性之间',
    }),
    2
  );
  assert.equal(
    findBestSpeechSegmentIndex(segments, {
      startLine: 11,
      text: 'nonexistent probe string',
    }),
    longChunks[0].index
  );
});

test('LruCache promotes recency on get() and invokes onEvict for LRU eviction, overwrite, delete, and clear', () => {
  const evicted: Array<[string, number]> = [];
  const cache = new LruCache<string, number>(2, (key, value) => {
    evicted.push([key, value]);
  });

  cache.set('a', 1);
  cache.set('b', 2);
  assert.equal(cache.size, 2);

  // Accessing 'a' promotes it so 'b' becomes least-recently-used
  assert.equal(cache.get('a'), 1);

  cache.set('c', 3);
  assert.equal(cache.has('b'), false);
  assert.equal(cache.has('a'), true);
  assert.equal(cache.has('c'), true);
  assert.deepEqual(evicted, [['b', 2]]);

  // Overwriting existing key with a new value evicts the old value
  cache.set('a', 10);
  assert.equal(cache.get('a'), 10);
  assert.deepEqual(evicted, [
    ['b', 2],
    ['a', 1],
  ]);

  // Deleting invokes onEvict
  assert.equal(cache.delete('c'), true);
  assert.equal(cache.delete('missing'), false);
  assert.deepEqual(evicted, [
    ['b', 2],
    ['a', 1],
    ['c', 3],
  ]);

  // Clear invokes onEvict for remaining entries
  cache.clear();
  assert.equal(cache.size, 0);
  assert.deepEqual(evicted, [
    ['b', 2],
    ['a', 1],
    ['c', 3],
    ['a', 10],
  ]);
});
