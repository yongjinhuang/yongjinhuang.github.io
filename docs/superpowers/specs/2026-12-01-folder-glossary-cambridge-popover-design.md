# Folder-Layer Glossary & Cambridge Dictionary Popover Design

- **Date:** 2026-12-01
- **Status:** Approved
- **Initial Content Scope:** `Life OS: Health, Mind & Living` (`public/vaults/life-wellness/`, all 21 folders / 90 Markdown files)
- **Engine Scope:** Folder-layer capability across all `/docs` vaults (`public/vaults/<vault>/<category>/glossary.json`)

---

## 1. Intent & Why

While reading `Life OS` (`public/vaults/life-wellness/`), many unfamiliar non-engineering English words, native phrasal verbs/idioms, and everyday household, culinary, psychological, medical, and legal expressions slow down reading (_eulogy_, _curdle into_, _fawning_, _compersion_, _magnanimity_, _squeegee_, _velveting_, _weeping valve_, _litmus test_, etc.).

Rather than manually editing static Markdown vocabulary tables into `00-README.md` or across all 90 `.md` essays, we want a **clean folder-layer glossary system** in `/docs`:

1. Dropping a single `glossary.json` into any vault folder (`public/vaults/<vault>/<category>/glossary.json`) activates vocabulary support for every document in that folder, leaving all `.md` files on disk untouched.
2. Unfamiliar words and multi-word expressions inside `00`–`05` articles get subtle dotted underlines that open a **Cambridge English–Chinese (Simplified) Dictionary-style popover** on hover/click, complete with **UK & US IPA + spoken pronunciation**, **English learner definition**, **中文释义**, dictionary example, and the in-folder quote.
3. Readers can also browse and study the folder's full expression list via the **virtual `Vocabulary & Idioms` (`VOCAB`) entry** at the bottom of the folder in the `/docs` sidebar (openable as a full tab, side-by-side in `SplitPaneViewer` from a compact `Glossary · N` header chip, and indexed in `Cmd+K` global search)—leaving `00-README.md` completely clean both on disk and at render time.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals

- **Reusable Folder-Layer Engine:** Any folder under `public/vaults/<vault>/<category>/` (including nested categories like `cloud/aws` if ever used) that contains a `glossary.json` automatically gains inline highlights, Cambridge popovers, a header `Glossary · N` quick-open chip, a virtual sidebar `VOCAB` page, and `Cmd+K` search indexing with zero code changes.
- **Exhaustive `Life OS` Authoring (All 21 Folders):** Populate curated, high-accuracy `glossary.json` files for every one of the 21 folders in `public/vaults/life-wellness/`, harvesting genuinely unfamiliar words, idioms, phrasal verbs, and domain/household terms across **both `00-README.md` and all `01`–`05` chapters** (~30–50 entries per folder, proportional to folder size).
- **Cambridge Dictionary Look & Bilingual Clarity:** Every entry provides both a clear **English learner definition** and natural **Simplified Chinese meaning (`中文释义`)**, part of speech, CEFR/register tag, dual **UK / US IPA**, working **UK / US audio pronunciation** (plus example-sentence audio), a natural dictionary example, and the actual quote/module from the folder.
- **Automated Content Integrity Check:** Provide a verification script (`scripts/verify-glossaries.mjs`) ensuring schema validity and verifying that every entry's `term` or `forms` actually matches text inside that folder's `.md` files.

### Non-Goals

- Populating `glossary.json` for the other 10 technical vaults in this initial pass (the engine supports them out of the box; content authoring targets `life-wellness` first).
- Creating or committing generated `GLOSSARY.md` files on disk, or editing existing `00-README.md` / `01`–`05` `.md` prose files.
- Dynamic server routes or external dictionary API calls at runtime.

### Anti-Goals (Failure Modes to Prevent)

- **"Christmas-Tree" Over-Highlighting:** Defining basic engineering/everyday words (_system_, _schedule_, _habit_, _optimize_) or underlining the same term five times inside one paragraph. Only highlight the **first occurrence of each entry per block element** (`<p>`, `<li>`, `<td>`, `<blockquote>`), and let users toggle inline underlines off/on in `ReaderAppearancePicker`.
- **80 MB Cold-Start Audio Delay on Word Click:** Clicking `UK 🔊` or `US 🔊` on a single word must speak **instantly** (`< 100 ms`). Never block a 0.6-second word pronunciation on downloading the 80 MB Kokoro ONNX model if it isn't already warm in memory—reuse the warm Kokoro worker (`bf_emma` UK / `af_heart` US) when `DocsAudioPlayer` has already loaded it and is idle, and use instant native `window.speechSynthesis` (`en-GB` / `en-US`) otherwise.
- **404 Network Noise:** Folders without `glossary.json` must never trigger speculative `fetch('/vaults/.../glossary.json')` 404 requests in browser DevTools.
- **DOM / Markdown Regressions:** Inline term highlighting must never alter `h1`–`h6` heading slugs, `code` / `pre` blocks, KaTeX math (`$...$`, `$$...$$`), Mermaid diagrams, `<doc-*>` custom widgets, `<a>` / `<button>` links, or `data-source-line` attributes used by `DocsAudioPlayer`.

---

## 3. Constraints

- **Next.js 16 Static Export (`output: 'export'`):** All vault discovery and search-index generation happen at build time in `lib/docs/vaults.ts` and `app/docs/search-index.json/route.ts` (`dynamic = 'force-static'`). Client fetches use static paths under `/vaults/...`.
- **Package Manager & Dependencies:** Use `pnpm` exclusively. Implement HAST/text matching and UI using existing packages (`react-markdown` unified/rehype pipeline, `react-icons/hi2`, `framer-motion`, Tailwind CSS v4) without adding new heavy runtime dependencies.
- **Quality Gates:** Must pass `pnpm run typecheck`, `pnpm run lint`, `pnpm run format:check`, `node scripts/verify-glossaries.mjs`, and `pnpm run build` cleanly. Never touch `.pdf` files.

---

## 4. Approaches Considered

### UX & Content Architecture

1. **Static Vocabulary Table in Each `00-README.md` (21 files):** Pure Markdown, zero React changes, but bloats `00-README.md`, dirties git history on essays, and forces tab-switching while reading `01`–`05` chapters in single-pane view.
2. **Static Per-File Vocabulary Table in Every `Life OS` File (90 files):** Keeps tables focused per file, but edits all 90 Markdown articles and still requires scrolling away from the sentence being read.
3. **Folder-Layer `glossary.json` + Inline Cambridge Popovers + Virtual `VOCAB` Folder Page (Chosen):** Gives instant zero-scroll Cambridge lookup inline across `00`–`05` and a dedicated interactive `Vocabulary & Idioms` (`VOCAB`) page per folder (openable in a tab or `SplitPaneViewer`)—all driven from one structured JSON source per folder, without cluttering `00-README.md` on disk or at render time.

### File & Sidebar Representation

1. **`glossary.json` + Script-Generated `GLOSSARY.md` on Disk:** Readable as Markdown directly on GitHub/Obsidian, but duplicates every folder into two glossary files on disk.
2. **`glossary.json` Only on Disk + Virtual `kind: 'glossary'` Entry in `/docs` (Chosen):** Keeps each folder clean with a single `glossary.json` file (`00-README.md` untouched on disk), while `vaults.ts` exposes a virtual `Vocabulary & Idioms` (`VOCAB`) item at the bottom of the folder in `/docs` (working in Sidebar, TabBar, SplitPaneViewer, and `Cmd+K` search). A `GLOSSARY.md` generator script can always be added later if desired.

---

## 5. Detailed Design

### 5.1 `glossary.json` Schema (`types/docs.ts`)

Path: `public/vaults/<vault>/<category>/glossary.json`

```ts
export type DocFileKind = 'markdown' | 'html' | 'glossary';

export interface GlossaryEntry {
  readonly id: string; // Stable kebab-case slug, e.g. "curdle-into"
  readonly term: string; // Canonical headword, e.g. "curdle into sth" or "eulogy"
  readonly forms: readonly string[]; // Exact/inflected surface phrases matched in prose, e.g. ["curdle into", "curdles into", "curdled into"]
  readonly pos: string; // e.g. "noun [C]", "phrasal verb", "idiom", "adj."
  readonly cefr?: string; // e.g. "B2", "C1", "C2"
  readonly register?: string; // e.g. "formal", "figurative", "household", "culinary", "medical"
  readonly domain: string; // Thematic group within the folder, e.g. "Idioms & Metaphors"
  readonly ukIpa: string; // e.g. "/ˈjuː.lə.dʒi/"
  readonly usIpa: string; // e.g. "/ˈjuː.lə.dʒi/"
  readonly enDef: string; // Clear Cambridge-style learner definition in plain English
  readonly zhDef: string; // Concise Simplified Chinese meaning & nuance (中文释义)
  readonly example: string; // Natural standalone dictionary example sentence
  readonly docQuote: string; // Actual sentence/excerpt from this folder using the term
  readonly sourceModule: string; // File stem where docQuote appears, e.g. "00-README" or "01-HEAT-WOK-HEI-KNIFE-AND-VELVETING"
}

export interface FolderGlossary {
  readonly category: string;
  readonly title: string; // Default: "Vocabulary, Idioms & Expressions"
  readonly description?: string;
  readonly entries: readonly GlossaryEntry[];
}
```

### 5.2 Build-Time Vault Ingestion & Search Index (`lib/docs/vaults.ts`)

- In `readCategoryGlossary(dir, category, vaultName, isTopLevel)`:
  - Check for `path.join(dir, 'glossary.json')`. If present and valid (`Array.isArray(parsed.entries) && parsed.entries.length > 0`), append one virtual `InterviewFile` after the folder's `.md`/`.html` files:
    - `slug`: `${category}/glossary`
    - `filename`: `'glossary.json'`
    - `title`: `parsed.title || 'Vocabulary, Idioms & Expressions'`
    - `category`: `category`
    - `publicPath`: isTopLevel ? `/vaults/${vaultName}/glossary.json` : `/vaults/${vaultName}/${category}/glossary.json`
    - `wordCount`: `parsed.entries.length` (term count; UI displays `${wordCount} terms` when `kind === 'glossary'`)
    - `readingMinutes`: `Math.max(1, Math.ceil(parsed.entries.length / 18))`
    - `kind`: `'glossary'`
    - `content`: raw JSON string (server-only; client metadata strips `content` via `getVaultMetadataCategories()` just like `.md`/`.html`).
- In `buildSearchIndex()`:
  - Handle `file.kind === 'glossary'`:
    - `headings`: each entry mapped to `{ level: 3, text: "${entry.term} — ${entry.zhDef}", slug: "term-${entry.id}" }` so `Cmd+K` heading hits deep-link directly to `#term-<id>` inside the virtual Glossary view!
    - `text`: concatenated `term`, `forms`, `pos`, `domain`, `enDef`, `zhDef`, `example`, `docQuote`.

### 5.3 Zero-404 Client Glossary Loader (`lib/docs/glossary-loader.ts`)

- Given `vault`, `category`, and the vault's `files: readonly InterviewFileMeta[]`:
  - Find `glossaryFile = files.find((f) => f.category === category && f.kind === 'glossary')`.
  - If `!glossaryFile`, return `null` immediately with **zero network requests**.
  - Otherwise load via `fetchDocContent(vault, glossaryFile)` (sharing the bounded in-memory cache with `GlossaryVaultDocument`), parse JSON once, and memoize the parsed `FolderGlossary` in a `Map<string, FolderGlossary>`.

### 5.4 Dual-Accent Pronunciation Utility (`lib/docs/pronounce.ts` + `DocsAudioPlayer.tsx`)

- Expose a lightweight bridge in `DocsAudioPlayer.tsx` (`synthesizeKokoroShortClip(text: string, voice: KokoroVoiceId): Promise<string | null>`):
  - Returns a cached WAV blob URL **only** when `sharedModelReady === true` and `DocsAudioPlayer` is not currently playing a document stream (so word pronunciation never hijacks an active audiobook session or triggers an unrequested 80 MB model download).
- `pronounceText(text: string, accent: 'uk' | 'us', opts?: { rate?: number })`:
  - Strips dictionary placeholders from headwords before speaking (e.g., `"curdle into sth"` -> `"curdle into"`, `"give sb the benefit of the doubt"` -> `"give someone the benefit of the doubt"`).
  - First tries `synthesizeKokoroShortClip` (`bf_emma` for `'uk'`, `af_heart` for `'us'`).
  - Falls back instantaneously to `window.speechSynthesis`:
    - Cancels any prior word utterance, selects the highest-quality installed local/system voice matching `en-GB` (e.g., `Daniel`, `Martha`, `Arthur`, `Google UK English Female`, or any `en-GB` voice) or `en-US` (e.g., `Samantha`, `Ava`, `Alex`, `Google US English`, or any `en-US` voice), sets `utterance.lang = accent === 'uk' ? 'en-GB' : 'en-US'` and `utterance.rate = opts?.rate ?? 0.92`, and speaks immediately.

### 5.5 Rehype Inline Term Matcher (`lib/docs/rehype-folder-glossary.ts` & `MarkdownContent.tsx`)

- Add `glossaryHighlights: boolean` (default `true`, persisted in `docs-ui-prefs-v1`) to `ReaderAppearancePrefs` in `ReaderAppearancePicker.tsx`, with an `"Inline Glossary Underlines"` toggle row in the appearance popover.
- When `appearance.glossaryHighlights` is `true` and `folderGlossary` is non-null:
  - Compile a cached matcher per `FolderGlossary`:
    - Collect all surface strings (`entry.forms` + cleaned `entry.term`), normalize whitespace, sort by descending length (so `"curdles into"` beats `"curdles"`), escape regex metacharacters, and allow flexible whitespace (`\s+`) between multi-word tokens.
    - Guard with ASCII word boundaries (`(?<![A-Za-z0-9'-])(?:...)(?![A-Za-z0-9'-])`) case-insensitively.
  - Run `rehypeFolderGlossary` at the end of `REHYPE_PLUGINS`:
    - Skip subtrees rooted at `h1`–`h6`, `code`, `pre`, `a`, `button`, `script`, `style`, `svg`, `math`, elements with class `katex` or `math-inline` / `math-display`, and `[data-docs-ui]`.
    - Reset a `seenInBlock = new Set<string>()` on each block boundary (`p`, `li`, `td`, `blockquote`, `dd`) so each term is underlined **at most once per block**.
    - Replace matched text slices with:
      ```html
      <span
        class="docs-glossary-term"
        data-glossary-id="curdle-into"
        tabindex="0"
        role="button"
        >curdles into</span
      >
      ```
  - Styling in `app/globals.css`: subtle warm gold/accent dotted underline (`border-bottom: 1.5px dotted ...`) that respects Studio/Sepia/Dusk/OLED and light/dark modes without shifting line-height.

### 5.6 Cambridge Dictionary UI Surfaces (`components/docs/`)

Only **two** clean UI surfaces are needed (no table injected into `00-README.md`, and no redundant slide-over drawer duplicating `SplitPaneViewer`):

1. **`CambridgeTermPopover.tsx` (Inline Hover / Tap / Keyboard Card)**
   - Mounted once at the reader container level using DOM event delegation on `[data-glossary-id]` inside active panes (works seamlessly in both single-pane and `SplitPaneViewer`).
   - **Interactions:**
     - Pointer fine (desktop): 140 ms hover intent opens card; moving cursor onto card keeps it open so user can click `UK 🔊`, `US 🔊`, `▶ Sentence`, or links; clicking the underlined term pins it until outside click or `Escape`.
     - Touch / keyboard: tap or `Enter`/`Space` opens card; `Escape` or outside tap closes.
   - **Visual Layout (Cambridge Dictionary aesthetic):**
     - Top bar in Cambridge navy (`#1d2a57`, with `#fec400` gold accent border/pill in dark & light themes): `domain` badge + `sourceModule` chip.
     - Headword (`term`) in bold + italic `pos` + `cefr` / `register` pill.
     - Pronunciation strip: **`UK` 🔊 `/ukIpa/`** · **`US` 🔊 `/usIpa/`** · **`▶ Sentence`** button (with active speaking pulse state).
     - **English definition (`enDef`)** in crisp bold-medium body type.
     - **中文释义 (`zhDef`)** right below in distinct Cambridge sky/blue accent.
     - Gold-bordered example block:
       - _Dictionary Example:_ `example` (with matched term bolded)
       - _In This Folder:_ `docQuote` + clickable link to jump to `sourceModule` if in another file of the folder.
     - Footer action: `"View in Folder Glossary →"` (opens `${category}/glossary` at `#term-<id>`, or in Split View on desktop).

2. **Virtual `Vocabulary & Idioms` Page (`GlossaryVaultDocument.tsx`), Header Quick-Open Chip & `SidebarItem.tsx` Badge**
   - In `SidebarItem.tsx`: when `file.kind === 'glossary'`, show a dictionary/book icon (`HiBookOpen`) and a compact `VOCAB` badge (matching the existing `HTML` badge style), and display `${file.wordCount} terms` in headers instead of `${file.wordCount} words`.
   - In `MarkdownContent`'s metadata bar (and `SplitPaneViewer`'s pane bar): when the folder has a `glossary` entry, show a compact **`Glossary · N`** chip that opens `${category}/glossary` directly in Split View (on wide viewports) or as a tab (on narrow viewports).
   - In `DocsViewer.tsx` and `SplitPaneViewer.tsx`: when `file.kind === 'glossary'`, render `<GlossaryVaultDocument />`:
     - Full-width interactive Cambridge Dictionary browser for that folder: search bar, filter by `domain`, `pos`, `cefr`, or `sourceModule` (including quick filter by a specific chapter `00`/`01`/`02`...), toggle between **Cambridge Cards** and **Compact Table** views, UK/US audio buttons, `#term-<id>` deep-link scroll + highlight when arriving from `Cmd+K` global search or the inline popover, and Prev/Next navigation at the bottom.

### 5.7 Authoring All 21 `Life OS` `glossary.json` Files & Verification

Every one of the 21 folders under `public/vaults/life-wellness/` receives a `glossary.json` curated from reading **all `.md` files (`00` through `05`)** in that folder:

1. `body-health-longevity` (5 files)
2. `character-ethics-and-life-philosophy` (4 files)
3. `chinese-cooking` (5 files)
4. `chinese-etiquette-gifting-and-family-boundaries` (3 files)
5. `deep-love-and-cross-cultural-partnership` (4 files)
6. `everyday-pain-rehab-ent-dental-and-hospitals` (5 files)
7. `family-stewardship-and-legal-literacy` (4 files)
8. `future-marriage-pregnancy-and-parenting` (4 files)
9. `going-abroad-guide` (6 files)
10. `home-maintenance-and-living-craft` (4 files)
11. `intimacy-and-reproductive-health` (4 files)
12. `lean-muscle-and-physique` (4 files)
13. `live-younger-enjoy-life` (4 files)
14. `mens-ootd-style-guide` (4 files)
15. `personal-wealth-investing-and-housing` (4 files)
16. `psychology-positive-mindset` (5 files)
17. `self-care-smart-buying` (4 files)
18. `sensory-aesthetics-tea-scent-plants-and-pets` (5 files)
19. `smart-life-hacks-and-deals` (4 files)
20. `smooth-driving-car-math-and-roadtrips` (4 files)
21. `social-warmth-charisma-and-humor` (4 files)

**Selection rubric per folder (~30–45 entries per folder):**

- Prioritize C1/C2 vocabulary, figurative verbs/metaphors (_curdle into_, _steelman_, _hermetically sealed_), native idioms/collocations (_eat the loss_, _no-strings_, _give the benefit of the doubt_, _lucky break_), and concrete physical/household/culinary/medical/legal English terms that Chinese engineers rarely meet in code (_squeegee_, _velveting_, _lard_, _render_, _baffle_, _gasket_, _weeping_, _duvet_, _rhinitis_, _fawning_, _compersion_).
- Cover **every `.md` file** in the folder (`00` and each `01`–`05` module), with accurate UK & US IPA, Cambridge-style `enDef`, idiomatic `zhDef`, natural `example`, and verbatim `docQuote` + `sourceModule`.
- Validated by `scripts/verify-glossaries.mjs` (checks schema, duplicate IDs, IPA presence, CJK presence in `zhDef`, and confirms at least one `forms` string matches using the exact word-boundary matcher inside the declared `sourceModule` Markdown file).

---

## 6. What Is Left to the Builder

- Exact Tailwind spacing/responsive breakpoints on `GlossaryVaultDocument` and `CambridgeTermPopover` (following `/docs` CSS variables `--docs-*` + Cambridge `#1d2a57` / `#fec400` accents).
- Exact keyboard shortcut (if any) or aria attributes on popover/drawer beyond standard `role="dialog"`, focus restoration, and `Escape` dismissal.
- Exact per-folder count between 30 and 50 entries depending on the lexical density and number of chapters (`3` vs `6` files) in each `Life OS` folder.
