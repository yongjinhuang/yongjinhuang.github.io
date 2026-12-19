import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseFolderGlossary,
  cleanSpeakableTerm,
  buildEntryHighlightRegex,
  compileGlossaryMatcher,
  extractGlossarySearchData,
  findFolderGlossaryMeta,
} from '../glossary-utils.ts';
import { createRehypeFolderGlossary } from '../rehype-folder-glossary.ts';
import {
  registerWarmKokoroSynthesizer,
  requestWarmKokoroSynthesis,
} from '../kokoro-bridge.ts';
import {
  isNonEmptyString,
  validateGlossaryEntrySchema,
} from '../../../scripts/glossary-schema.mjs';

const SAMPLE_JSON = JSON.stringify({
  category: 'character-ethics-and-life-philosophy',
  title: 'Vocabulary, Idioms & Expressions',
  entries: [
    {
      id: 'curdle',
      term: 'curdle',
      forms: ['curdle', 'curdles'],
      pos: 'verb',
      domain: 'Metaphors',
      ukIpa: '/ˈkɜː.dəl/',
      usIpa: '/ˈkɜːr.dəl/',
      enDef: 'to turn sour and lumpy',
      zhDef: '凝结变酸',
      example: 'Milk curdles in heat.',
      docQuote: 'ego curdles',
      sourceModule: '00-README',
    },
    {
      id: 'curdle-into',
      term: 'curdle into sth',
      forms: ['curdle into', 'curdles into', 'curdled into'],
      pos: 'phrasal verb',
      cefr: 'C2',
      domain: 'Metaphors',
      ukIpa: '/ˈkɜː.dəl ˈɪn.tuː/',
      usIpa: '/ˈkɜːr.dəl ˈɪn.tuː/',
      enDef: 'to gradually spoil into something unpleasant',
      zhDef: '逐渐变质恶化为',
      example: 'Pride curdled into resentment.',
      docQuote: 'ego easily curdles into impatience',
      sourceModule: '00-README',
    },
    {
      id: 'ram',
      term: 'ram',
      forms: ['ram'],
      pos: 'noun [C]',
      domain: 'Hardware',
      ukIpa: '/ræm/',
      usIpa: '/ræm/',
      enDef: 'a striking plunger',
      zhDef: '冲头',
      example: 'Use a hydraulic ram.',
      docQuote: 'ram',
      sourceModule: '00-README',
    },
  ],
});

test('Review Focus 1 & 2: longest multi-word phrase wins across newlines; hyphen/apostrophe/substring boundaries respected', () => {
  const glossary = parseFolderGlossary(SAMPLE_JSON)!;
  const matcher = compileGlossaryMatcher(glossary)!;
  const transform = createRehypeFolderGlossary(matcher);

  const tree = {
    type: 'root',
    children: [
      {
        type: 'element',
        tagName: 'p',
        properties: {},
        children: [
          {
            type: 'text',
            value:
              "In a frame or ram-packed or ram's horn, ego curdles\ninto pride before milk curdles.",
          },
        ],
      },
    ],
  };

  transform(tree as never);
  const pChildren = tree.children[0].children as Array<Record<string, unknown>>;
  const spans = pChildren.filter((n) => n.type === 'element');
  assert.equal(spans.length, 2);
  assert.equal(
    (spans[0].properties as Record<string, string>)['data-glossary-id'],
    'curdle-into'
  );
  assert.equal(
    (spans[0].children as Array<{ value: string }>)[0].value,
    'curdles\ninto'
  );
  assert.equal(
    (spans[1].properties as Record<string, string>)['data-glossary-id'],
    'curdle'
  );
});

test('Review Focus 3: skips headings, code, links, katex; deduplicates per block and resets across blocks', () => {
  const glossary = parseFolderGlossary(SAMPLE_JSON)!;
  const matcher = compileGlossaryMatcher(glossary)!;
  const transform = createRehypeFolderGlossary(matcher);

  const tree = {
    type: 'root',
    children: [
      {
        type: 'element',
        tagName: 'h2',
        properties: {},
        children: [{ type: 'text', value: 'Why milk curdles into lumps' }],
      },
      {
        type: 'element',
        tagName: 'p',
        properties: {},
        children: [
          { type: 'text', value: 'Milk curdles fast, and curdles again, ' },
          {
            type: 'element',
            tagName: 'code',
            properties: {},
            children: [{ type: 'text', value: 'curdles into' }],
          },
          {
            type: 'element',
            tagName: 'span',
            properties: { className: ['katex'] },
            children: [{ type: 'text', value: 'curdles into' }],
          },
        ],
      },
      {
        type: 'element',
        tagName: 'p',
        properties: {},
        children: [{ type: 'text', value: 'Next paragraph curdles too.' }],
      },
    ],
  };

  transform(tree as never);
  assert.equal(tree.children[0].children.length, 1); // h2 untouched
  const p1Spans = tree.children[1].children.filter(
    (n: { tagName?: string; properties?: Record<string, unknown> }) =>
      n.tagName === 'span' && n.properties?.['data-glossary-id']
  );
  assert.equal(p1Spans.length, 1); // deduplicated within first <p>, code & katex skipped
  const p2Spans = tree.children[2].children.filter(
    (n: { tagName?: string; properties?: Record<string, unknown> }) =>
      n.tagName === 'span' && n.properties?.['data-glossary-id']
  );
  assert.equal(p2Spans.length, 1); // reset in second <p>
});

test('Review Focus 4: malformed or empty glossary.json returns null safely', () => {
  assert.equal(parseFolderGlossary('{bad json'), null);
  assert.equal(parseFolderGlossary('{"entries":[]}'), null);
});

test('Review Focus 5: cleanSpeakableTerm removes dictionary placeholders cleanly', () => {
  assert.equal(cleanSpeakableTerm('curdle into sth'), 'curdle into');
  assert.equal(
    cleanSpeakableTerm('give sb the benefit of the doubt'),
    'give somebody the benefit of the doubt'
  );
  assert.equal(cleanSpeakableTerm("stand one's ground"), 'stand your ground');
  assert.equal(cleanSpeakableTerm('squeegee (n./v.)'), 'squeegee');
});

test('extractGlossarySearchData builds deep-linkable term headings and CJK+EN text', () => {
  const glossary = parseFolderGlossary(SAMPLE_JSON)!;
  const search = extractGlossarySearchData(glossary);
  assert.equal(search.headings[1].slug, 'term-curdle-into');
  assert.match(search.text, /逐渐变质恶化为/);
});

test('findFolderGlossaryMeta matches only kind==="glossary" for the target category (zero-404 guard)', () => {
  const files = [
    {
      slug: 'chinese-cooking/00-README',
      filename: '00-README.md',
      title: 'Chinese Cooking Mastery',
      category: 'chinese-cooking',
      publicPath: '/vaults/life-wellness/chinese-cooking/00-README.md',
      wordCount: 1200,
      readingMinutes: 6,
      kind: 'markdown' as const,
    },
    {
      slug: 'chinese-cooking/glossary',
      filename: 'glossary.json',
      title: 'Vocabulary, Idioms & Expressions',
      category: 'chinese-cooking',
      publicPath: '/vaults/life-wellness/chinese-cooking/glossary.json',
      wordCount: 36,
      readingMinutes: 2,
      kind: 'glossary' as const,
    },
  ];

  const found = findFolderGlossaryMeta(files, 'chinese-cooking');
  assert.ok(found);
  assert.equal(found.slug, 'chinese-cooking/glossary');
  assert.equal(findFolderGlossaryMeta(files, 'other-folder'), null);
  assert.equal(findFolderGlossaryMeta([], 'chinese-cooking'), null);
});

test('kokoro-bridge returns null when unregistered or failing, and delegates to registered warm synthesizer', async () => {
  registerWarmKokoroSynthesizer(null);
  assert.equal(
    await requestWarmKokoroSynthesis('curdle into', 'bf_emma'),
    null
  );

  registerWarmKokoroSynthesizer(async (text, voice) => `blob:${voice}:${text}`);
  assert.equal(
    await requestWarmKokoroSynthesis('curdle into', 'bf_emma'),
    'blob:bf_emma:curdle into'
  );

  registerWarmKokoroSynthesizer(async () => {
    throw new Error('worker busy');
  });
  assert.equal(
    await requestWarmKokoroSynthesis('curdle into', 'af_heart'),
    null
  );
  registerWarmKokoroSynthesizer(null);
});

test('GlossaryMatcher precomputes minSurfaceLength/requiresAsciiLetter and safely reuses regex.lastIndex across text nodes', () => {
  const glossary = parseFolderGlossary(SAMPLE_JSON)!;
  const matcher = compileGlossaryMatcher(glossary)!;

  assert.equal(matcher.minSurfaceLength, 3); // "ram"
  assert.equal(matcher.requiresAsciiLetter, true);

  const numericGlossary = parseFolderGlossary(
    JSON.stringify({
      category: 'ops',
      title: 'Ops Glossary',
      entries: [
        {
          id: 'always-on',
          term: '24/7',
          forms: ['24/7'],
          pos: 'adverb',
          domain: 'Operations',
          ukIpa: '/ˌtwen.ti.fɔː ˈsev.ən/',
          usIpa: '/ˌtwen.ti.fɔːr ˈsev.ən/',
          enDef: 'all the time without stopping',
          zhDef: '全天候',
          example: 'The service runs 24/7.',
          docQuote: '24/7',
          sourceModule: '00-README',
        },
      ],
    })
  )!;
  const numericMatcher = compileGlossaryMatcher(numericGlossary)!;
  assert.equal(numericMatcher.minSurfaceLength, 4);
  assert.equal(numericMatcher.requiresAsciiLetter, false);

  // Poison matcher.regex.lastIndex before transforming multiple sibling/block text nodes
  matcher.regex.lastIndex = 999;
  const transform = createRehypeFolderGlossary(matcher);

  const tree = {
    type: 'root',
    children: [
      {
        type: 'element',
        tagName: 'p',
        properties: {},
        children: [
          { type: 'text', value: 'A ram hits hard.' },
          {
            type: 'element',
            tagName: 'em',
            properties: {},
            children: [{ type: 'text', value: 'Pride curdles into doubt.' }],
          },
          { type: 'text', value: 'Milk curdles fast.' },
        ],
      },
      {
        type: 'element',
        tagName: 'p',
        properties: {},
        children: [{ type: 'text', value: 'Another ram in block two.' }],
      },
    ],
  };

  transform(tree as never);

  const p1 = tree.children[0].children as Array<{
    type?: string;
    tagName?: string;
    properties?: Record<string, unknown>;
    children?: Array<{
      tagName?: string;
      properties?: Record<string, unknown>;
    }>;
  }>;
  const p1DirectIds = p1
    .filter((n) => n.tagName === 'span' && n.properties?.['data-glossary-id'])
    .map((n) => n.properties?.['data-glossary-id']);
  assert.deepEqual(p1DirectIds, ['ram', 'curdle']);

  const emNode = p1.find((n) => n.tagName === 'em');
  const emIds = (emNode?.children ?? [])
    .filter((n) => n.tagName === 'span' && n.properties?.['data-glossary-id'])
    .map((n) => n.properties?.['data-glossary-id']);
  assert.deepEqual(emIds, ['curdle-into']);

  const p2Ids = (
    tree.children[1].children as Array<{
      tagName?: string;
      properties?: Record<string, unknown>;
    }>
  )
    .filter((n) => n.tagName === 'span' && n.properties?.['data-glossary-id'])
    .map((n) => n.properties?.['data-glossary-id']);
  assert.deepEqual(p2Ids, ['ram']);
});

test('buildEntryHighlightRegex creates capturing boundary regex matching cleaned headword and inflected forms', () => {
  const glossary = parseFolderGlossary(SAMPLE_JSON)!;
  const curdleInto = glossary.entries.find((e) => e.id === 'curdle-into')!;
  const regex = buildEntryHighlightRegex(curdleInto);
  assert.ok(regex);

  // Split preserves captured matches and respects word/hyphen boundaries
  const parts =
    'Pride curdled into resentment, while uncurdled into-nothing stayed untouched.'.split(
      regex
    );
  assert.ok(parts.includes('curdled into'));
  assert.equal(parts.includes('uncurdled into'), false);

  // Matches cleaned headword ("curdle into sth" -> "curdle into") case-insensitively
  const headwordParts = 'Watch ego CURDLE INTO impatience.'.split(regex);
  assert.ok(headwordParts.includes('CURDLE INTO'));
});

test('scripts/glossary-schema.mjs validates valid entries and flags schema, IPA, CJK, and sourceModule violations', () => {
  assert.equal(isNonEmptyString('ok'), true);
  assert.equal(isNonEmptyString('   '), false);
  assert.equal(isNonEmptyString(null), false);

  const mdContentByStem = new Map<string, string>([
    [
      '00-README',
      'Unchecked ego easily curdles into impatience during code reviews.',
    ],
  ]);

  const validEntry = {
    id: 'curdle-into',
    term: 'curdle into sth',
    forms: ['curdle into', 'curdles into', 'curdled into'],
    pos: 'phrasal verb',
    cefr: 'C2',
    domain: 'Metaphors',
    ukIpa: '/ˈkɜː.dəl ˈɪn.tuː/',
    usIpa: '/ˈkɜːr.dəl ˈɪn.tuː/',
    enDef: 'to gradually spoil into something unpleasant',
    zhDef: '逐渐变质恶化为',
    example: 'Pride curdled into resentment over time.',
    docQuote: 'ego easily curdles into impatience',
    sourceModule: '00-README',
  };

  assert.deepEqual(
    validateGlossaryEntrySchema(validEntry, {
      folderLabel: 'ethics',
      mdContentByStem,
    }),
    []
  );

  // Non-object entry fails immediately
  assert.equal(validateGlossaryEntrySchema(null).length, 1);

  // Invalid fields are all reported
  const brokenErrors = validateGlossaryEntrySchema(
    {
      id: 'Not_Kebab',
      term: '',
      forms: [],
      pos: '',
      cefr: 'D9',
      domain: '',
      ukIpa: 'no-slashes',
      usIpa: '/missing-end',
      enDef: 'too short',
      zhDef: 'english only',
      example: 'short',
      docQuote: 'tiny',
      sourceModule: '00-README.md',
    },
    { folderLabel: 'ethics', mdContentByStem }
  );
  assert.ok(brokenErrors.some((e: string) => e.includes('kebab-case')));
  assert.ok(brokenErrors.some((e: string) => e.includes('"forms"')));
  assert.ok(brokenErrors.some((e: string) => e.includes('cefr')));
  assert.ok(brokenErrors.some((e: string) => e.includes('ukIpa')));
  assert.ok(brokenErrors.some((e: string) => e.includes('usIpa')));
  assert.ok(brokenErrors.some((e: string) => e.includes('enDef')));
  assert.ok(brokenErrors.some((e: string) => e.includes('zhDef')));
  assert.ok(brokenErrors.some((e: string) => e.includes('example')));
  assert.ok(brokenErrors.some((e: string) => e.includes('docQuote')));
  assert.ok(brokenErrors.some((e: string) => e.includes('without ".md"')));

  // Missing surface match in source markdown is reported
  const unmatchedErrors = validateGlossaryEntrySchema(
    {
      ...validEntry,
      id: 'ghost-phrase',
      term: 'vanishing phantom',
      forms: ['vanishing phantom'],
    },
    { folderLabel: 'ethics', mdContentByStem }
  );
  assert.equal(unmatchedErrors.length, 1);
  assert.match(unmatchedErrors[0], /word-boundary regex/);
});
