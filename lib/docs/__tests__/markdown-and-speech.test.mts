import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ESCAPED_DOLLAR_TOKEN,
  computeReadingStats,
  decodeHashSlug,
  extractHtmlHeadings,
  extractHtmlPlainText,
  extractHtmlTitle,
  extractSearchablePlainText,
  hydrateVaultManifest,
  isHtmlDocument,
  normalizeMarkdownMath,
  parseMarkdownHeadings,
  resolveRelativeDocLink,
  slugify,
  stripMarkdownFormatting,
  stripYamlFrontmatter,
} from '../markdown-utils.ts';
import {
  extractSpeechSegments,
  findBestSpeechSegmentIndex,
} from '../speech-utils.ts';
import { LruCache } from '../lru-cache.ts';
import { CODE_THEMES, isValidCodeTheme } from '../code-themes.ts';
import {
  isValidReaderFontFamily,
  isValidReaderFontSize,
  isValidReaderLineWidth,
  isValidReaderPaperTheme,
} from '../reader-appearance.ts';
import {
  extractMatchSnippet,
  rankSearchRecords,
  scoreSearchRecord,
  tokenizeSearchQuery,
} from '../search-utils.ts';
import {
  clampHorizontalCenter,
  computeClampedPopoverPosition,
  supportsHoverPointer,
} from '../popover-geometry.ts';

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

test('stripYamlFrontmatter strips LF/CRLF frontmatter with accurate lineOffset and preserves parseMarkdownHeadings line numbers', () => {
  assert.deepEqual(stripYamlFrontmatter('# Plain Heading\nBody'), {
    body: '# Plain Heading\nBody',
    lineOffset: 0,
  });

  const lfDoc = [
    '---',
    'title: Raft',
    'tags: [consensus]',
    '---',
    '# Intro',
  ].join('\n');
  assert.deepEqual(stripYamlFrontmatter(lfDoc), {
    body: '# Intro',
    lineOffset: 4,
  });

  const crlfDoc = '---\r\ntitle: Raft\r\n---\r\n## Details';
  assert.deepEqual(stripYamlFrontmatter(crlfDoc), {
    body: '## Details',
    lineOffset: 3,
  });

  assert.deepEqual(stripYamlFrontmatter('---\ntitle: Only\n---'), {
    body: '',
    lineOffset: 3,
  });

  const headings = parseMarkdownHeadings(lfDoc);
  assert.deepEqual(headings, [
    { line: 5, level: 1, text: 'Intro', slug: 'intro' },
  ]);
});

test('isHtmlDocument detects full HTML documents and rejects fragments or markdown', () => {
  assert.equal(
    isHtmlDocument('<!DOCTYPE html><html><body>Hi</body></html>'),
    true
  );
  assert.equal(isHtmlDocument('   <!doctype html>\n<p>Hi</p>'), true);
  assert.equal(isHtmlDocument('<html lang="en"><head></head></html>'), true);
  assert.equal(isHtmlDocument('<div>Fragment only</div>'), false);
  assert.equal(isHtmlDocument('# Markdown Title\n\nSome text'), false);
});

test('normalizeMarkdownMath escapes standalone currency, preserves code/math, protects inner escaped dollars, and repairs tab-corrupted LaTeX', () => {
  const input = [
    'Price rose from $10 to $25 today.',
    'Inline math $a + b = c$ and price inside math $\\$50$ stay valid.',
    'Block math $$2 \timess 3 + \text{cost}$$ repairs tabs.',
    'Inline code `$99` and fenced code:',
    '```sh',
    'echo $HOME $100',
    '```',
  ].join('\n');

  const tabFixedInput = input
    .replace('\timess', '\t' + 'imes')
    .replace('\text{cost}', '\t' + 'ext{cost}');

  const output = normalizeMarkdownMath(tabFixedInput);
  assert.match(output, /Price rose from \\\$10 to \\\$25 today\./);
  assert.match(output, /Inline math \$a \+ b = c\$/);
  assert.ok(output.includes(`$${ESCAPED_DOLLAR_TOKEN}50$`));
  assert.ok(output.includes('$$2 \\times 3 + \\text{cost}$$'));
  assert.ok(output.includes('Inline code `$99`'));
  assert.ok(output.includes('echo $HOME $100'));
});

test('stripMarkdownFormatting, slugify, and decodeHashSlug clean markdown syntax and decode hashes safely', () => {
  assert.equal(
    stripMarkdownFormatting(
      '[!WARNING]+ **Bold** _italic_ ~~strike~~ `code` [Link](https://x.test) ![Alt](img.png) $x^2$ <span>tag</span>'
    ),
    'WARNING: Bold italic strike code Link Alt x^2 tag'
  );

  assert.equal(
    slugify('  **Phase 1**: Distributed Systems (分布式) & `Raft`!  '),
    'phase-1-distributed-systems-分布式-raft'
  );
  assert.equal(slugify('---'), '');

  assert.equal(decodeHashSlug('#distributed-systems'), 'distributed-systems');
  assert.equal(
    decodeHashSlug('#%E5%88%86%E5%B8%83%E5%BC%8F%20%E7%B3%BB%E7%BB%9F'),
    '分布式 系统'
  );
  assert.equal(decodeHashSlug('#%E0%A4%A'), '%E0%A4%A');
  assert.equal(decodeHashSlug('#   '), '');
  assert.equal(decodeHashSlug(''), '');
});

test('resolveRelativeDocLink handles anchors, external URLs, relative paths, cross-vault links, and hashes', () => {
  const knownVaults = ['mental-model', 'engineering-notes'];

  assert.equal(resolveRelativeDocLink(undefined, 'cat', 'mental-model'), null);
  assert.equal(
    resolveRelativeDocLink('https://example.com/a.md', 'cat', 'mental-model'),
    null
  );
  assert.equal(
    resolveRelativeDocLink('mailto:test@example.com', 'cat', 'mental-model'),
    null
  );
  assert.equal(
    resolveRelativeDocLink('./diagram.png', 'cat', 'mental-model'),
    null
  );

  assert.deepEqual(
    resolveRelativeDocLink('#section-%E4%B8%80', 'systems', 'mental-model'),
    {
      kind: 'anchor',
      vault: 'mental-model',
      slug: '',
      hash: 'section-一',
    }
  );

  // Same category relative markdown link with hash
  assert.deepEqual(
    resolveRelativeDocLink(
      './02-loops.md#key-ideas',
      'systems',
      'mental-model',
      knownVaults
    ),
    {
      kind: 'doc',
      vault: 'mental-model',
      slug: 'systems/02-loops',
      hash: 'key-ideas',
    }
  );

  // Parent directory traversal to sibling category HTML doc
  assert.deepEqual(
    resolveRelativeDocLink(
      '../finance/01-calc.html',
      'systems',
      'mental-model',
      knownVaults
    ),
    {
      kind: 'doc',
      vault: 'mental-model',
      slug: 'finance/01-calc',
      hash: '',
    }
  );

  // Top-level vault file (currentCategory === currentVault)
  assert.deepEqual(
    resolveRelativeDocLink(
      './01-overview.md',
      'mental-model',
      'mental-model',
      knownVaults
    ),
    {
      kind: 'doc',
      vault: 'mental-model',
      slug: 'mental-model/01-overview',
      hash: '',
    }
  );

  // Cross-vault link traversal
  assert.deepEqual(
    resolveRelativeDocLink(
      '../../engineering-notes/distributed/raft.md#election',
      'systems',
      'mental-model',
      knownVaults
    ),
    {
      kind: 'doc',
      vault: 'engineering-notes',
      slug: 'distributed/raft',
      hash: 'election',
    }
  );
});

test('extractSearchablePlainText and computeReadingStats handle frontmatter, mermaid, live HTML, code tokens, and CJK/Latin counts', () => {
  const md = [
    '---',
    'title: Secret Frontmatter',
    '---',
    '# Architecture Overview',
    '',
    'See [Consensus Guide](./raft.md) for **quorum** design.',
    '',
    '```mermaid',
    'graph TD; A-->B; MermaidOnlyToken-->C;',
    '```',
    '',
    '```html-preview',
    '<section><h2>Live Widget</h2><p>Interactive simulator</p></section>',
    '```',
    '',
    '```ts',
    'export function commitLogEntry(term: number) { return term + 1; }',
    '```',
    '',
    '系统设计需要在延迟与吞吐之间平衡。',
  ].join('\n');

  const searchable = extractSearchablePlainText(md);
  assert.equal(searchable.includes('Secret Frontmatter'), false);
  assert.equal(searchable.includes('MermaidOnlyToken'), false);
  assert.ok(searchable.includes('Architecture Overview'));
  assert.ok(searchable.includes('Consensus Guide'));
  assert.equal(searchable.includes('./raft.md'), false);
  assert.ok(searchable.includes('Live Widget'));
  assert.ok(searchable.includes('Interactive simulator'));
  assert.ok(searchable.includes('commitLogEntry'));
  assert.ok(searchable.includes('系统设计需要在延迟与吞吐之间平衡'));

  const stats = computeReadingStats(md);
  assert.ok(stats.wordCount > 20);
  assert.equal(stats.readingMinutes, 1);

  const longLatin = Array.from({ length: 660 }, () => 'consensus').join(' ');
  assert.deepEqual(computeReadingStats(longLatin), {
    wordCount: 660,
    readingMinutes: 3,
  });
});

test('extractHtmlTitle, extractHtmlHeadings, and extractHtmlPlainText parse HTML safely and decode entities', () => {
  const html = `<!doctype html>
  <html>
    <head>
      <title>Latency &amp; Throughput &mdash; Guide</title>
      <style>h1 { color: red; } .hidden { content: "Ignore CSS"; }</style>
    </head>
    <body>
      <script>const secret = "Ignore Script";</script>
      <svg><text>Ignore SVG</text></svg>
      <h1 id="intro-sec">Introduction &rarr; Basics</h1>
      <h2>Setup</h2>
      <h2>Setup</h2>
      <h3>   </h3>
      <h4>Deep Dive &amp; v2</h4>
      <p>Use <strong>queues</strong> &amp; backoff&#39;s&#32;&lt;retry&gt;.</p>
    </body>
  </html>`;

  assert.equal(
    extractHtmlTitle(html, 'Fallback'),
    'Latency & Throughput — Guide'
  );
  assert.equal(
    extractHtmlTitle('<h1>Only <em>H1</em> &bull; Title</h1>', 'Fallback'),
    'Only H1 • Title'
  );
  assert.equal(
    extractHtmlTitle('<p>No title here</p>', 'Fallback'),
    'Fallback'
  );

  assert.deepEqual(extractHtmlHeadings(html), [
    { level: 1, text: 'Introduction → Basics', slug: 'intro-sec' },
    { level: 2, text: 'Setup', slug: 'setup' },
    { level: 2, text: 'Setup', slug: 'setup-1' },
    { level: 4, text: 'Deep Dive & v2', slug: 'deep-dive-v2' },
  ]);

  const plain = extractHtmlPlainText(html);
  assert.equal(plain.includes('Ignore Script'), false);
  assert.equal(plain.includes('Ignore CSS'), false);
  assert.equal(plain.includes('Ignore SVG'), false);
  assert.ok(plain.includes('Introduction → Basics'));
  assert.ok(plain.includes("Use queues & backoff's <retry>."));
});

test('isValidCodeTheme and reader appearance validators accept valid enums and reject invalid inputs', () => {
  for (const theme of CODE_THEMES) {
    assert.equal(isValidCodeTheme(theme.id), true);
  }
  assert.equal(isValidCodeTheme('monokai-pro'), false);
  assert.equal(isValidCodeTheme(null), false);
  assert.equal(isValidCodeTheme(42), false);

  assert.equal(isValidReaderFontFamily('sans'), true);
  assert.equal(isValidReaderFontFamily('serif'), true);
  assert.equal(isValidReaderFontFamily('mono'), true);
  assert.equal(isValidReaderFontFamily('cursive'), false);

  assert.equal(isValidReaderFontSize('sm'), true);
  assert.equal(isValidReaderFontSize('md'), true);
  assert.equal(isValidReaderFontSize('lg'), true);
  assert.equal(isValidReaderFontSize('xl'), true);
  assert.equal(isValidReaderFontSize('xxl'), false);

  assert.equal(isValidReaderLineWidth('narrow'), true);
  assert.equal(isValidReaderLineWidth('optimal'), true);
  assert.equal(isValidReaderLineWidth('wide'), true);
  assert.equal(isValidReaderLineWidth('full'), true);
  assert.equal(isValidReaderLineWidth('compact'), false);

  assert.equal(isValidReaderPaperTheme('auto'), true);
  assert.equal(isValidReaderPaperTheme('sepia'), true);
  assert.equal(isValidReaderPaperTheme('dusk'), true);
  assert.equal(isValidReaderPaperTheme('oled'), true);
  assert.equal(isValidReaderPaperTheme('solarized'), false);
});

test('tokenizeSearchQuery, extractMatchSnippet, scoreSearchRecord, and rankSearchRecords rank and format search matches accurately', () => {
  assert.deepEqual(tokenizeSearchQuery('   '), []);
  assert.deepEqual(tokenizeSearchQuery('Raft  consensus raft  LOG'), [
    'Raft',
    'consensus',
    'LOG',
  ]);

  assert.equal(extractMatchSnippet('', 0), null);
  assert.equal(extractMatchSnippet('hello world', -1), null);

  const longBody =
    'Distributed consensus protocols replicate state machines safely across unreliable networks using leader election and quorum log replication for fault tolerance.';
  const matchIdx = longBody.indexOf('quorum');
  const snippet = extractMatchSnippet(longBody, matchIdx);
  assert.ok(snippet);
  assert.ok(snippet.startsWith('…'));
  assert.ok(snippet.includes('quorum'));

  const records = [
    {
      key: 'v1:systems/raft',
      vault: 'v1',
      vaultLabel: 'Systems',
      category: 'systems',
      categoryLabel: 'Distributed Systems',
      slug: 'systems/raft',
      kind: 'markdown' as const,
      title: 'Raft Consensus',
      text: longBody,
      lowerVault: 'systems',
      lowerCategory: 'distributed systems',
      lowerTitle: 'raft consensus',
      lowerText: longBody.toLowerCase(),
      headings: [
        {
          level: 2,
          text: 'Leader Election',
          slug: 'leader-election',
          lowerText: 'leader election',
        },
        {
          level: 2,
          text: 'Quorum Log Replication',
          slug: 'quorum-log-replication',
          lowerText: 'quorum log replication',
        },
      ],
    },
    {
      key: 'v2:notes/paxos',
      vault: 'v2',
      vaultLabel: 'Notes',
      category: 'notes',
      categoryLabel: 'Algorithms',
      slug: 'notes/paxos',
      kind: 'markdown' as const,
      title: 'Paxos vs Raft',
      text: 'Comparison of Paxos and Raft consensus mechanisms in practice.',
      lowerVault: 'notes',
      lowerCategory: 'algorithms',
      lowerTitle: 'paxos vs raft',
      lowerText:
        'comparison of paxos and raft consensus mechanisms in practice.',
      headings: [],
    },
  ] as const;

  assert.equal(scoreSearchRecord(records[0], []), null);
  assert.equal(scoreSearchRecord(records[0], ['nonexistent']), null);

  const ranked = rankSearchRecords(records, 'raft consensus', {
    currentVault: 'v1',
    maxResults: 5,
  });
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].key, 'v1:systems/raft');
  assert.ok(ranked[0].score > ranked[1].score);
  assert.ok(ranked[0].snippet?.includes('consensus'));

  // Heading-only token match populates matchedHeadings
  const headingMatch = rankSearchRecords(records, 'leader election');
  assert.equal(headingMatch.length, 1);
  assert.equal(headingMatch[0].matchedHeadings.length, 1);
  assert.equal(headingMatch[0].matchedHeadings[0].slug, 'leader-election');

  // Empty query returns empty results
  assert.deepEqual(rankSearchRecords(records, '   '), []);
});

test('popover-geometry clamps coordinates inside viewport, flips placement when tight, and checks hover support safely in Node', () => {
  const below = computeClampedPopoverPosition({
    anchorRect: { top: 100, bottom: 124, left: 400, width: 80 },
    popoverWidth: 300,
    popoverHeight: 200,
    viewportWidth: 1000,
    viewportHeight: 800,
  });
  assert.equal(below.placement, 'below');
  assert.equal(below.top, 132);
  assert.equal(below.left, 290);
  assert.equal(below.width, 300);

  // Near bottom edge flips above
  const flippedAbove = computeClampedPopoverPosition({
    anchorRect: { top: 720, bottom: 744, left: 10, width: 40 },
    popoverWidth: 320,
    popoverHeight: 220,
    viewportWidth: 1000,
    viewportHeight: 800,
  });
  assert.equal(flippedAbove.placement, 'above');
  assert.equal(flippedAbove.top, 712);
  assert.equal(flippedAbove.left, 12); // clamped to margin

  // Narrow viewport clamps popover width
  const narrow = computeClampedPopoverPosition({
    anchorRect: { top: 50, bottom: 70, left: 100, width: 60 },
    popoverWidth: 400,
    popoverHeight: 100,
    margin: 12,
    viewportWidth: 320,
    viewportHeight: 600,
  });
  assert.equal(narrow.width, 296);
  assert.equal(narrow.left, 12);

  assert.equal(clampHorizontalCenter(10, 100, 8, 500), 108);
  assert.equal(clampHorizontalCenter(490, 100, 8, 500), 392);
  assert.equal(clampHorizontalCenter(250, 100, 8, 500), 250);
  assert.equal(clampHorizontalCenter(50, 300, 8, 400), 200); // wider than viewport centers

  // Node environment has no window.matchMedia
  assert.equal(supportsHoverPointer(), false);
});
