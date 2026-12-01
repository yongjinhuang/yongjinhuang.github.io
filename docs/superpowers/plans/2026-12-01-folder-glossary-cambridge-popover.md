# Folder-Layer Glossary & Cambridge Dictionary Popover Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a reusable folder-layer glossary system in `/docs` driven by `public/vaults/<vault>/<category>/glossary.json`—featuring inline dotted highlights, a Cambridge English–Chinese Dictionary popover with instant UK/US pronunciation, and a virtual `VOCAB` folder page—and author verified `glossary.json` files across all 21 `Life OS` (`public/vaults/life-wellness/`) folders.

**Architecture:** At build time, `lib/docs/vaults.ts` detects `glossary.json` in any vault category directory, appends a virtual `kind: 'glossary'` entry (`${category}/glossary`) to that folder's metadata, and indexes all English/Chinese definitions and examples into `search-index.json`. On the client, opening any Markdown file in a glossary-backed folder loads and caches `glossary.json` without 404 probes, runs a post-sanitize rehype HAST pass (`rehypeFolderGlossary`) to highlight at most one occurrence per entry per prose block, delegates hover/tap/keyboard events to a Cambridge Dictionary popover (`CambridgeTermPopover`) wired to a dual-accent UK/US speech helper (`pronounceGlossaryText`), and renders a full interactive Cambridge Dictionary browser (`GlossaryVaultDocument`) for the virtual `VOCAB` page in both single-pane and `SplitPaneViewer`.

**Tech Stack:** Next.js 16 (`output: 'export'`), React 19, TypeScript 5.9, Tailwind CSS v4, `react-markdown` 10 + unified/rehype HAST, `react-icons/hi2`, Kokoro-82M WebWorker + Web Speech API, Node 24 native test runner (`node --test`).

**Spec:** `docs/superpowers/specs/2026-12-01-folder-glossary-cambridge-popover-design.md`

## Global Constraints

- Static export compatibility (`next.config.ts` sets `output: 'export'`); no dynamic server APIs or runtime filesystem calls on the client.
- Use `pnpm` exclusively for scripts/commands; add zero new npm dependencies.
- Never modify or regenerate `.pdf` files, and never edit existing `.md` files in `public/vaults/` (`00-README.md` and `01`–`05` chapters stay untouched on disk).
- Do **not** run `git commit` or `git push` unless the user explicitly asks (per session git rules; if commits are later requested, omit `Co-Authored-By:` lines).
- Every glossary entry in `public/vaults/life-wellness/*/glossary.json` must have both `enDef` (English learner definition) and `zhDef` (Simplified Chinese meaning), `ukIpa` and `usIpa`, `example` and `docQuote`, and at least one surface string in `forms` matching verbatim (case-insensitively on word boundaries) inside `sourceModule`.
- Clicking `UK 🔊` or `US 🔊` must never trigger a cold 80 MB Kokoro ONNX download or interrupt active `DocsAudioPlayer` document narration: use the warm Kokoro worker (`bf_emma` UK / `af_heart` US) only when already loaded and idle, falling back immediately to `window.speechSynthesis` (`en-GB` / `en-US`).

## Review Focus

1. **Multi-word phrasal verbs overlapping shorter words or spanning soft newlines** (e.g., `"curdle"` vs. `"curdles\ninto"`): longest surface phrase must win as a single highlight span, matching flexible internal whitespace (`\s+`).
2. **Substring, hyphen, and apostrophe boundary false positives** (e.g., `"ram"` inside `"frame"`, `"self"` inside `"self-aware"`, `"men"` inside `"men's"`): matcher must enforce `(?<![A-Za-z0-9'-])...(?![A-Za-z0-9'-])` boundaries so partial tokens never highlight.
3. **Protected HAST subtrees and per-block deduplication**: `rehypeFolderGlossary` must never wrap text inside `h1`–`h6`, `code`, `pre`, `a`, `button`, `svg`, `.katex`, `.math-inline`, `.math-display`, or `[data-docs-ui]`, and must wrap at most the first match of each `entry.id` per block (`p`, `li`, `td`, `blockquote`, `dd`) while allowing the next paragraph to highlight it again.
4. **Malformed or empty `glossary.json`**: invalid JSON or `{ "entries": [] }` must return `null` from `parseFolderGlossary` without throwing during `next build` or client rendering.
5. **Dictionary placeholders spoken literally by TTS** (e.g., `"curdle into sth"`, `"give sb the benefit of the doubt"`, `"stand one's ground"`): `cleanSpeakableTerm` must normalize `sb` -> `"somebody"`, `one's` -> `"your"`, and strip trailing/inline `sth` cleanly so TTS never pronounces `"S-T-H"` or `"S-B"`.

---

### Task 1: Glossary Types, Matcher, Rehype Plugin & Unit Tests

**Files:**

- Modify: `types/docs.ts`
- Create: `lib/docs/glossary-utils.ts`
- Create: `lib/docs/rehype-folder-glossary.ts`
- Create: `lib/docs/__tests__/glossary.test.mts`

**Interfaces:**

- Produces in `types/docs.ts`:
  - `DocFileKind = 'markdown' | 'html' | 'glossary'`
  - `GlossaryEntry` (`id`, `term`, `forms`, `pos`, `cefr?`, `register?`, `domain`, `ukIpa`, `usIpa`, `enDef`, `zhDef`, `example`, `docQuote`, `sourceModule`)
  - `FolderGlossary` (`category`, `title`, `description?`, `entries: readonly GlossaryEntry[]`)
- Produces in `lib/docs/glossary-utils.ts`:
  - `GlossaryMatcher` (`regex: RegExp`, `formToEntryId: ReadonlyMap<string, string>`, `entryMap: ReadonlyMap<string, GlossaryEntry>`)
  - `parseFolderGlossary(rawJson: string, fallbackCategory?: string): FolderGlossary | null`
  - `cleanSpeakableTerm(term: string): string`
  - `compileGlossaryMatcher(glossary: FolderGlossary | null | undefined): GlossaryMatcher | null`
  - `extractGlossarySearchData(glossary: FolderGlossary): { readonly headings: readonly SearchHeadingItem[]; readonly text: string }`
- Produces in `lib/docs/rehype-folder-glossary.ts`:
  - `createRehypeFolderGlossary(matcher: GlossaryMatcher | null)` (unified rehype plugin mutating HAST text nodes into `<span class="docs-glossary-term" data-glossary-id="..." tabindex="0" role="button">`)

- [ ] **Step 1: Write the failing unit tests in `lib/docs/__tests__/glossary.test.mts`**

Cover all 5 Review Focus cases using `node:test` and `node:assert/strict` (relative imports `../glossary-utils.ts` and `../rehype-folder-glossary.ts` so Node 24 executes directly):

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseFolderGlossary,
  cleanSpeakableTerm,
  compileGlossaryMatcher,
  extractGlossarySearchData,
} from '../glossary-utils.ts';
import { createRehypeFolderGlossary } from '../rehype-folder-glossary.ts';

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
```

- [ ] **Step 2: Run the unit tests to verify they fail**

Run: `node --test lib/docs/__tests__/glossary.test.mts`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `../glossary-utils.ts`.

- [ ] **Step 3: Update `types/docs.ts` and implement `lib/docs/glossary-utils.ts` + `lib/docs/rehype-folder-glossary.ts`**

- In `types/docs.ts`, update `DocFileKind` to `'markdown' | 'html' | 'glossary'` and add `GlossaryEntry` and `FolderGlossary`.
- In `lib/docs/glossary-utils.ts` (use relative `import type { FolderGlossary, GlossaryEntry, SearchHeadingItem } from '../../types/docs.ts'` or `'../../types/docs'` compatible with both `tsc` and Node 24—note: check `tsconfig.json` `moduleResolution: "bundler"`; omit `.ts` extension inside `lib/docs/*.ts` if `tsc --noEmit` disallows `.ts` extensions, and in `.test.mts` import via `node --experimental-transform-types` or check with `pnpm run typecheck`!):
  - Implement `parseFolderGlossary`, `cleanSpeakableTerm`, `compileGlossaryMatcher` (normalize keys via `s.trim().toLowerCase().replace(/\s+/g, ' ')`, sort surface patterns by normalized length descending, build `new RegExp('(?<![A-Za-z0-9\\x27\\u2019-])(?:' + patterns.join('|') + ')(?![A-Za-z0-9\\x27\\u2019-])', 'gi')`), and `extractGlossarySearchData`.
- In `lib/docs/rehype-folder-glossary.ts`:
  - Walk HAST nodes; skip tagNames `h1`–`h6`, `code`, `pre`, `a`, `button`, `script`, `style`, `svg`, `math`, `kbd`, `samp`, `var` and elements whose `properties.className` contains `katex`, `math-inline`, `math-display`, or `docs-glossary-term`, or `properties['data-docs-ui']` / `properties.dataDocsUi`.
  - Track `seenInBlock` per `p`, `li`, `td`, `blockquote`, `dd`; split text nodes on matches whose `entryId` is not yet in `seenInBlock`, adding `entryId` to `seenInBlock` once wrapped.

- [ ] **Step 4: Run unit tests and TypeScript check**

Run: `node --test lib/docs/__tests__/glossary.test.mts && pnpm run typecheck`
Expected: All 5 tests PASS and `tsc --noEmit` exits 0.

---

### Task 2: Build-Time Vault Ingestion, Search Index & Zero-404 Client Loader

**Files:**

- Modify: `lib/docs/vaults.ts`
- Create: `lib/docs/glossary-loader.ts`
- Modify: `lib/docs/index.ts`

**Interfaces:**

- Consumes from Task 1: `FolderGlossary`, `parseFolderGlossary`, `extractGlossarySearchData`
- Produces in `lib/docs/vaults.ts`:
  - `getVaultFiles(vaultName)` appends a virtual `InterviewFile` (`slug: "${category}/glossary"`, `filename: "glossary.json"`, `kind: "glossary"`, `wordCount: glossary.entries.length`, `readingMinutes: Math.max(1, Math.ceil(glossary.entries.length / 18))`) whenever `glossary.json` in `dir` parses with `entries.length > 0`.
  - `buildSearchIndex()` emits `headings` and `text` via `extractGlossarySearchData` when `file.kind === 'glossary'`.
- Produces in `lib/docs/glossary-loader.ts` (re-exported in `lib/docs/index.ts`):
  - `findFolderGlossaryMeta(files: readonly InterviewFileMeta[], category: string): InterviewFileMeta | null`
  - `getCachedFolderGlossary(vault: string, category: string): FolderGlossary | null`
  - `loadFolderGlossary(vault: string, category: string, files: readonly InterviewFileMeta[]): Promise<FolderGlossary | null>`

- [ ] **Step 1: Add `readCategoryGlossary` and search indexing to `lib/docs/vaults.ts`**

- Implement `readCategoryGlossary(dir: string, category: string, vaultName: string, isTopLevel = false): InterviewFile | null` reading `path.join(dir, 'glossary.json')` if `fs.existsSync` is true, validating with `parseFolderGlossary(raw, category)`.
- Append its result (when non-null) after `readMarkdownFiles` for top-level vaults, category subdirectories, and nested subdirectories.
- In `buildSearchIndex()`, branch on `file.kind === 'glossary'` before `isHtml` so glossary entries populate `headings` (`term-${entry.id}`) and `text`.

- [ ] **Step 2: Create `lib/docs/glossary-loader.ts` and export from `lib/docs/index.ts`**

- Lookup `findFolderGlossaryMeta(files, category)` (`f.category === category && f.kind === 'glossary'`). Return `null` immediately without calling `fetch` when absent (guaranteeing zero 404 requests).
- Otherwise fetch raw JSON string via `fetchDocContent(vault, glossaryMeta)`, parse once with `parseFolderGlossary`, cache in a bounded `Map<string, FolderGlossary>` (max 40 entries), and return.
- Re-export `parseFolderGlossary`, `cleanSpeakableTerm`, `compileGlossaryMatcher`, `createRehypeFolderGlossary`, `findFolderGlossaryMeta`, `getCachedFolderGlossary`, `loadFolderGlossary`, and `GlossaryMatcher` from `lib/docs/index.ts`.

- [ ] **Step 3: Verify typecheck and lint**

Run: `pnpm run typecheck && pnpm run lint`
Expected: PASS with 0 errors and 0 warnings.

---

### Task 3: Dual-Accent UK/US Pronunciation Helper (`pronounce.ts` + Warm Kokoro Bridge)

**Files:**

- Modify: `components/docs/DocsAudioPlayer.tsx`
- Create: `lib/docs/pronounce.ts`
- Modify: `lib/docs/index.ts`

**Interfaces:**

- Consumes from Task 1: `cleanSpeakableTerm`
- Produces in `components/docs/DocsAudioPlayer.tsx`:
  - `synthesizeKokoroShortClip(text: string, voice: KokoroVoiceId): Promise<string | null>` (returns cached `blob:` WAV URL **only** if `sharedModelReady === true` and `activePlayerPlaying === false`; never initializes the worker if cold)
- Produces in `lib/docs/pronounce.ts` (re-exported in `lib/docs/index.ts`):
  - `GlossaryAccent = 'uk' | 'us'`
  - `pronounceGlossaryText(text: string, accent: GlossaryAccent, opts?: { isHeadword?: boolean; rate?: number; onEnd?: () => void }): Promise<void>`
  - `stopGlossaryPronunciation(): void`

- [ ] **Step 1: Expose warm-only `synthesizeKokoroShortClip` in `components/docs/DocsAudioPlayer.tsx`**

- Track module-level `let activePlayerBusy = false` synced with `isPlaying || isSynthesizing` inside `DocsAudioPlayer`.
- Add a small bounded LRU cache (`max = 48`) of `voice:text -> blobUrl` for short glossary clips.
- If `!sharedWorker || !sharedModelReady || activePlayerBusy`, return `Promise.resolve(null)` immediately without creating the worker. Otherwise send `{ type: 'synthesize', requestId, sessionId: workerSessionCounter, text, voice }` and resolve the WAV blob URL.

- [ ] **Step 2: Implement `lib/docs/pronounce.ts` and export from `lib/docs/index.ts`**

- Register the optional Kokoro bridge via `registerWarmKokoroSynthesizer` (or import a shared `lib/docs/kokoro-bridge.ts` helper so `lib/docs` never imports from `components/docs` upward—keep module layering clean: `lib/docs/kokoro-bridge.ts` holds the registered callback set by `DocsAudioPlayer`!).
- Clean input via `opts?.isHeadword ? cleanSpeakableTerm(text) : text.trim()`.
- Try the warm Kokoro bridge (`'bf_emma'` for `'uk'`, `'af_heart'` for `'us'`) played through a dedicated singleton `HTMLAudioElement`; if unavailable or rejected, speak immediately via `window.speechSynthesis` selecting the best installed `en-GB` (`Daniel`, `Martha`, `Arthur`, `Google UK English Female`, or `v.lang.startsWith('en-GB')`) or `en-US` (`Samantha`, `Ava`, `Alex`, `Google US English`, or `v.lang.startsWith('en-US')`) voice at `rate = opts?.rate ?? 0.92`.

- [ ] **Step 3: Verify typecheck and lint**

Run: `pnpm run typecheck && pnpm run lint`
Expected: PASS with 0 errors and 0 warnings.

---

### Task 4: Cambridge Dictionary Card, Inline Popover, Virtual `VOCAB` Page & Reader Wiring

**Files:**

- Modify: `app/globals.css`
- Modify: `components/docs/ReaderAppearancePicker.tsx`
- Modify: `components/docs/SidebarItem.tsx`
- Create: `components/docs/CambridgeTermCard.tsx`
- Create: `components/docs/CambridgeTermPopover.tsx`
- Create: `components/docs/GlossaryVaultDocument.tsx`
- Modify: `components/docs/MarkdownContent.tsx`
- Modify: `components/docs/SplitPaneViewer.tsx`
- Modify: `components/docs/DocsViewer.tsx`

**Interfaces:**

- Consumes from Tasks 1–3: `FolderGlossary`, `GlossaryEntry`, `compileGlossaryMatcher`, `createRehypeFolderGlossary`, `findFolderGlossaryMeta`, `getCachedFolderGlossary`, `loadFolderGlossary`, `pronounceGlossaryText`, `stopGlossaryPronunciation`
- Produces:
  - `ReaderAppearancePrefs.glossaryHighlights: boolean` (default `true`)
  - `CambridgeTermCard`: renders single `GlossaryEntry` in Cambridge English–Chinese style (navy `#1d2a57` + `#fec400` header bar, headword, italic `pos`, `cefr`/`register` pill, `UK 🔊 /ukIpa/` & `US 🔊 /usIpa/` + `▶ Sentence`, `enDef`, `zhDef`, gold-bordered `example` + `docQuote` with clickable `sourceModule` jump, optional footer `"View in Folder Glossary"` action).
  - `CambridgeTermPopover`: delegated hover/tap/keyboard floating card anchored to `.docs-glossary-term[data-glossary-id]` inside active scroll container(s).
  - `GlossaryVaultDocument`: full interactive view when `file.kind === 'glossary'` (search input, `domain` / `sourceModule` / `cefr` filters, **Cambridge Cards** vs. **Compact Table** view toggle, UK/US audio, `#term-<id>` hash scroll + highlight, Prev/Next navigation).

- [ ] **Step 1: Add `.docs-glossary-term` styles in `app/globals.css` and `glossaryHighlights` toggle in `ReaderAppearancePicker.tsx`**

- Add `.docs-glossary-term` styling in `app/globals.css` (1.5px dotted amber/gold underline, subtle hover/focus/pinned background highlight, zero line-height shift across all 4 paper themes).
- Add `readonly glossaryHighlights: boolean` (default `true`) to `ReaderAppearancePrefs` in `ReaderAppearancePicker.tsx` and render an `"Inline Glossary"` toggle button next to `"Code Line Numbers"`. Hydrate/persist in `DocsViewer.tsx` (`docs-ui-prefs-v1`).

- [ ] **Step 2: Build `CambridgeTermCard.tsx`, `CambridgeTermPopover.tsx`, and `GlossaryVaultDocument.tsx`**

- `CambridgeTermCard.tsx`: implements the Cambridge Dictionary layout from Spec §5.6 with active speaking pulse state on `UK 🔊`, `US 🔊`, and `▶ Sentence`.
- `CambridgeTermPopover.tsx`: attaches delegated `pointerover` (140 ms delay on fine pointers, stays open while pointer is over popover), `click` (pins open; tap on coarse pointers), `keydown` (`Enter`/`Space` on `.docs-glossary-term`, `Escape` to close), viewport collision positioning above/below target rect.
- `GlossaryVaultDocument.tsx`: parses `content` with `parseFolderGlossary`, supports search + `domain` / `sourceModule` filter pills + Cards/Table toggle + `#term-<id>` hash deep-linking + Prev/Next navigation footer matching `MarkdownContent`.

- [ ] **Step 3: Wire `SidebarItem.tsx`, `MarkdownContent.tsx`, `SplitPaneViewer.tsx`, and `DocsViewer.tsx`**

- `SidebarItem.tsx`: render `HiBookOpen` icon and `VOCAB` badge when `file.kind === 'glossary'`.
- `MarkdownContent.tsx`: accept optional `folderGlossary?: FolderGlossary | null`, `glossaryFileMeta?: InterviewFileMeta | null`, and `onOpenGlossary?: () => void`; append `createRehypeFolderGlossary(matcher)` to `rehypePlugins` when `appearance.glossaryHighlights && folderGlossary`; show `${file.wordCount} terms` when needed and render a compact `Glossary · ${folderGlossary.entries.length}` button in the metadata bar (calling `onOpenGlossary`).
- `SplitPaneViewer.tsx` & `DocsViewer.tsx`: load `folderGlossary` via `loadFolderGlossary` for the active main (and split) category; render `GlossaryVaultDocument` when `file.kind === 'glossary'`; wire `onOpenGlossary` to open `${category}/glossary` in Split View when `canShowSplit` is true (unless already open) or navigate to `${category}/glossary` tab on mobile; mount `CambridgeTermPopover` over the active pane wrapper.

- [ ] **Step 4: Verify typecheck, lint, and unit tests**

Run: `node --test lib/docs/__tests__/glossary.test.mts && pnpm run typecheck && pnpm run lint`
Expected: PASS with 0 errors and 0 warnings.

---

### Task 5: Glossary Verification Script (`scripts/verify-glossaries.mjs`)

**Files:**

- Create: `scripts/verify-glossaries.mjs`

**Interfaces:**

- Consumes: `public/vaults/*/*/glossary.json` (and `*/*/*/glossary.json`) + sibling `.md` files in each folder.
- Produces: CLI validator `node scripts/verify-glossaries.mjs [--require-all-life-os]` exiting non-zero on any schema defect, duplicate `id`, missing CJK in `zhDef`, missing `/.../` IPA, missing `sourceModule` `.md` file, or any entry whose `forms` fail word-boundary regex matching against its declared `sourceModule` `.md` file (or any `.md` chapter in a `life-wellness` folder having 0 attributed entries).

- [ ] **Step 1: Implement `scripts/verify-glossaries.mjs`**

Check for every discovered `glossary.json`:

1. Valid JSON, `category` matches directory name, non-empty `title`, `entries.length >= 25`.
2. Every entry has unique kebab-case `id`, non-empty `term`, `forms.length >= 1`, `pos`, `domain`, `ukIpa` & `usIpa` starting/ending with `/`, `enDef.length >= 12`, `zhDef` containing `/[一-鿿]/`, `example.length >= 12`, `docQuote.length >= 8`, and `sourceModule` matching an actual `.md` filename stem in that directory.
3. Using the exact boundary regex `(?<![A-Za-z0-9'’-])(?:...)(?![A-Za-z0-9'’-])` (with `\s+` for multi-word spaces), verify at least one string in `entry.forms` matches inside `<sourceModule>.md`.
4. Verify every `.md` file in that folder is represented by at least 3 entries (`sourceModule`) so chapters `01`–`05` are never neglected.
5. When `--require-all-life-os` is passed, assert all 21 subdirectories of `public/vaults/life-wellness/` have a passing `glossary.json`.

- [ ] **Step 2: Run `node scripts/verify-glossaries.mjs` (0 files baseline) and `node scripts/verify-glossaries.mjs --require-all-life-os` (expected fail before authoring)**

Run: `node scripts/verify-glossaries.mjs`
Expected: Exits 0 (`0 glossary.json files verified`); with `--require-all-life-os` exits 1 listing the 21 missing `life-wellness` folders.

---

### Task 6: Author `Life OS` Glossaries — Batch 1 (Character, Psychology, Social, Love & Etiquette — 5 Folders)

**Files:**

- Create: `public/vaults/life-wellness/character-ethics-and-life-philosophy/glossary.json`
- Create: `public/vaults/life-wellness/psychology-positive-mindset/glossary.json`
- Create: `public/vaults/life-wellness/social-warmth-charisma-and-humor/glossary.json`
- Create: `public/vaults/life-wellness/deep-love-and-cross-cultural-partnership/glossary.json`
- Create: `public/vaults/life-wellness/chinese-etiquette-gifting-and-family-boundaries/glossary.json`

- [ ] **Step 1: Read all `.md` files (`00` through `04`) in each of the 5 folders and curate 32–45 entries per folder**

Focus on genuinely unfamiliar literary/psychological terms, idioms, and phrasal verbs (_eulogy_, _curdle into_, _compersion_, _fawning_, _magnanimity_, _litmus test_, _unvarnished_, _hermetically sealed_, _ruminate_, _catastrophize_, _stonewalling_, _bid for connection_, _contempt_, _self-deprecation_, _deadpan_, _white lie_, _toast_, _save face_, etc.) with accurate UK/US IPA, Cambridge-style `enDef`, natural `zhDef`, standalone `example`, and verbatim `docQuote` + `sourceModule`.

- [ ] **Step 2: Run verifier across Batch 1**

Run: `node scripts/verify-glossaries.mjs`
Expected: PASS (`5 glossary.json files verified, 0 errors`).

---

### Task 7: Author `Life OS` Glossaries — Batch 2 (Home Craft, Cooking, Sensory Aesthetics, Smart Buying & Deals — 5 Folders)

**Files:**

- Create: `public/vaults/life-wellness/home-maintenance-and-living-craft/glossary.json`
- Create: `public/vaults/life-wellness/chinese-cooking/glossary.json`
- Create: `public/vaults/life-wellness/sensory-aesthetics-tea-scent-plants-and-pets/glossary.json`
- Create: `public/vaults/life-wellness/self-care-smart-buying/glossary.json`
- Create: `public/vaults/life-wellness/smart-life-hacks-and-deals/glossary.json`

- [ ] **Step 1: Read all `.md` files (`00` through `04`) in each of the 5 folders and curate 32–45 entries per folder**

Focus on physical household/plumbing/electrical, culinary, botanical/fragrance, grooming, and travel/deal expressions (_squeegee_, _gasket_, _aerator_, _weeping_, _ootheca_, _descale_, _velveting_, _lard_, _render_, _chelate_, _scallion_, _baffle_, _astringency_, _sillage_, _root-bound_, _comedogenic_, _layover_, _open-jaw_, _fine print_, etc.).

- [ ] **Step 2: Run verifier across Batches 1–2**

Run: `node scripts/verify-glossaries.mjs`
Expected: PASS (`10 glossary.json files verified, 0 errors`).

---

### Task 8: Author `Life OS` Glossaries — Batch 3 (Body Health, Physique, Pain/Rehab/ENT/Dental, Intimacy, Marriage/Parenting & Live Younger — 6 Folders)

**Files:**

- Create: `public/vaults/life-wellness/body-health-longevity/glossary.json`
- Create: `public/vaults/life-wellness/lean-muscle-and-physique/glossary.json`
- Create: `public/vaults/life-wellness/everyday-pain-rehab-ent-dental-and-hospitals/glossary.json`
- Create: `public/vaults/life-wellness/intimacy-and-reproductive-health/glossary.json`
- Create: `public/vaults/life-wellness/future-marriage-pregnancy-and-parenting/glossary.json`
- Create: `public/vaults/life-wellness/live-younger-enjoy-life/glossary.json`

- [ ] **Step 1: Read all `.md` files (`00` through `04`) in each of the 6 folders and curate 32–45 entries per folder**

Focus on physiological, clinical/anatomical, biomechanics, reproductive/perinatal, and lifestyle idioms (_circadian_, _visceral_, _triage_, _eccentric_, _scapular_, _radiculopathy_, _rhinitis_, _tartar_, _impaction_, _follicular_, _luteal_, _contraception_, _trimester_, _postpartum_, _apostille_, _novelty_, _savor_, _cozy_, etc.).

- [ ] **Step 2: Run verifier across Batches 1–3**

Run: `node scripts/verify-glossaries.mjs`
Expected: PASS (`16 glossary.json files verified, 0 errors`).

---

### Task 9: Author `Life OS` Glossaries — Batch 4 (Wealth/Housing, Family/Legal, Going Abroad, Driving & Men's OOTD — 5 Folders) + Full Production Build Gate

**Files:**

- Create: `public/vaults/life-wellness/personal-wealth-investing-and-housing/glossary.json`
- Create: `public/vaults/life-wellness/family-stewardship-and-legal-literacy/glossary.json`
- Create: `public/vaults/life-wellness/going-abroad-guide/glossary.json`
- Create: `public/vaults/life-wellness/smooth-driving-car-math-and-roadtrips/glossary.json`
- Create: `public/vaults/life-wellness/mens-ootd-style-guide/glossary.json`

- [ ] **Step 1: Read all `.md` files (`00` through `05`) in each of the 5 folders and curate 32–45 entries per folder**

Focus on personal finance, real estate/lease/labor law, customs/immigration/travel, driving physics/vehicle maintenance, and menswear/tailoring expressions (_amortization_, _escrow_, _illiquid_, _severability_, _arbitration_, _power of attorney_, _stewardship_, _immigration officer_, _itinerary_, _curbside_, _hydroplaning_, _blind spot_, _feathering_, _depreciation_, _drape_, _inseam_, _selvedge_, _silhouette_, _colorway_, etc.).

- [ ] **Step 2: Run complete 21-folder glossary verification**

Run: `node scripts/verify-glossaries.mjs --require-all-life-os`
Expected: PASS (`21 glossary.json files verified, 0 errors`).

- [ ] **Step 3: Format, typecheck, lint, test, and run full Next.js static export build**

Run: `pnpm run format && node --test lib/docs/__tests__/glossary.test.mts && pnpm run typecheck && pnpm run lint && pnpm run build`
Expected: All checks PASS; static export builds `./out` cleanly including `out/docs/search-index.json` with all 21 virtual `glossary` entries indexed.
