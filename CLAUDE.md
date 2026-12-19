# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Personal portfolio and standalone technical documentation viewer built with Next.js 16 (App Router), React 19, and Tailwind CSS v4, statically exported and deployed to GitHub Pages (`https://yongjinhuang.github.io`) or a self-hosted Nginx Docker image. Supports English (`en`) and Chinese (`zh`) locales, dark/light themes, 12 dynamic accent color schemes, in-browser vector PDF resume generation (`@react-pdf/renderer`), and a 12-vault Markdown documentation IDE (`/docs`) with a folder-layer Cambridge bilingual glossary engine and Kokoro-82M neural TTS reader.

## Common Commands

### Development & Build

```bash
pnpm install --frozen-lockfile # Install dependencies from pnpm-lock.yaml
pnpm dev                       # Start Next.js development server
pnpm build                     # Build static export to ./out (automatically runs scripts/postbuild.js)
pnpm preview                   # Preview the static export locally via npx serve out (next start is unsupported with output: 'export')
```

### Code Quality & Verification

```bash
pnpm lint                      # Run ESLint across the project
pnpm lint:fix                  # Auto-fix ESLint issues
pnpm typecheck                 # Run TypeScript type checking (tsc --noEmit)
pnpm format                    # Format TS, JS, JSON, and Markdown files with Prettier (**/*.{ts,tsx,mts,js,mjs,json,md})
pnpm format:check              # Check Prettier formatting across project files (**/*.{ts,tsx,mts,js,mjs,json,md})
pnpm test                      # Run Node native unit tests (node --test "lib/**/*.test.mts", covering lib/__tests__/ and lib/docs/__tests__/)
pnpm run verify:glossaries     # Validate all vault glossary.json files against schema and coverage rules (--require-all-life-os)
```

### Deployment & Assets

```bash
pnpm deploy                          # Legacy manual helper: publish ./out to gh-pages branch (does not publish when Pages Source is GitHub Actions)
./download-fonts.sh                  # Download self-hosted Plus Jakarta Sans, Newsreader variable serif & JetBrains Mono (.woff2 web + static .ttf PDF fonts) to public/fonts/ (NotoSansSC-{Regular,Bold}.otf are committed in public/fonts/ for CJK resume PDF generation)
python3 scripts/generate-og-image.py # Regenerate public/og-image.png (requires Pillow)
```

Production deployments run automatically via GitHub Actions (`.github/workflows/deploy.yml`) on pushes to `main` (running lint, typecheck, format check, unit tests, glossary verification, and static build before uploading `./out` and deploying via `actions/deploy-pages@v4`).

## Architecture

### Directory Structure

```text
app/
  [lang]/                      # Locale-scoped portfolio routes (/en, /zh)
  docs/                        # Standalone full-viewport Docs IDE route (/docs)
    page.tsx                   # Server entry preloading active vault manifest, initial doc & pre-hydration bootstrap script
    docs.css                   # Route-isolated Docs IDE typography, prose, KaTeX, glossary & pre-hydration guard styles
    manifests/[manifest]/      # Build-time per-vault compact manifest JSON route handlers
      route.ts
    search-index/[shard]/      # Build-time per-vault compact search shard JSON route handlers
      route.ts
  fonts/                       # Self-hosted @font-face declarations (fonts.css)
  i18n/                        # Locale settings (settings.ts) and translation JSON files (locales/{en,zh}.json)
  layout.tsx                   # RootLayout with inline critical CSS, font preloads, THEME_BOOTSTRAP_SCRIPT & hoisted theme providers
  page.tsx                     # Root / locale-aware client redirect + meta-refresh + crawlable fallback link & canonical metadata
  globals.css                  # Tailwind v4 source(none) + @source scoping, @theme tokens, data-ready transition gate & @property transitions
  sitemap.ts                   # Static sitemap.xml generator with hreflang alternates
components/
  docs/                        # Standalone Docs IDE components
    doc-shell/                 # Shared document chrome (DocRenderer, DocArticleHeader [exports GlossaryPillButton], DocPrevNextNav, DocLoadError [exports DocLoadingSkeleton])
    markdown/                  # Markdown sub-renderers (HeadingCopyAnchor, ImageLightboxModal, MarkdownMathBody, ScrollableTable, SmartBlockquote)
    # Markdown & media:        MarkdownContent, CodeBlock, CodeBlockPrefsContext, MermaidDiagram, HtmlSandboxPreview, RichMarkdownWidgets, hljs-themes.css
    # Core IDE shell:          DocsViewer, DocsHeader, Sidebar, SidebarCategoryNode, SidebarItem, SidebarTooltip, MobileSidebarDrawer, MobileTocBar, TabBar, SplitPaneViewer, TableOfContents, VaultPicker
    # Glossary & overlays:     GlossaryVaultDocument, CambridgeTermCard, CambridgeTermPopover, DocLinkPreviewPopover, SelectionActionToolbar, GlobalSearchModal, KeyboardShortcutsModal, ReaderAppearancePicker
    # Audio narration:         DocsAudioPlayer
  layout/                      # Page layout chrome (Navbar, Footer, LanguageSelector, AnimatedBackground, ScrollToTop, JsonLd)
  sections/                    # Portfolio Server/Client sections (Intro, ContactLedger, Experience, Skills, ResumeDownloadButton)
  theme/                       # Theme & color-scheme providers and pickers (ThemeProvider, ThemeToggle, ColorSchemeProvider, ColorSchemePicker)
  ui/                          # Reusable design-system primitives (Card, CopyButton, IconButton, SectionHeader [exports CollapsibleSection], SkillTag)
lib/
  __tests__/                   # Portfolio unit tests (inline-markdown.test.mts)
  docs/                        # Docs ingestion, caching, rendering, scroll progress, glossary & speech utilities
    hooks/                     # Docs IDE React hooks (useClipboardCopy, useDismissablePopover, useDocContentLoader, useDocScrollProgress [exports useDocsScrollProgressStore, usePaneScrollProgress], useDocsKeyboardShortcuts, useDocsPreferences, useDocsScrollAndHash, useDocsWorkspaces, useFileSelection, useFocusTrap, useGlossaryPronunciation, useSidebarResize, useSidebarTooltip, useSidebarTreeNavigation, useTtsLineHighlight)
    __tests__/                 # Docs unit tests (glossary.test.mts, markdown-and-speech.test.mts, scroll-progress.test.mts)
    # Modules:                 vaults.ts [server], vault-registry.ts, code-themes.ts, lru-cache.ts, content-loader.ts, glossary-loader.ts, glossary-surface.mjs (+ .d.mts), glossary-utils.ts, rehype-folder-glossary.ts, markdown-pipeline.ts, markdown-utils.ts, highlight-matches.tsx, search-utils.ts, popover-geometry.ts, reader-appearance.ts, scroll-progress.ts, speech-utils.ts, pronounce.ts, kokoro-bridge.ts, print-doc.ts
  pdf/                         # In-browser @react-pdf/renderer resume engine (index.ts exports only exportResumePdf; export-resume-pdf.ts, ResumePdfDocument.tsx, config.ts, helpers.tsx, styles.ts)
  inline-markdown.ts           # Lightweight safe inline Markdown tokenizer (**bold**, `code`, safe links) for portfolio copy
  color-schemes.ts             # 12 accent color scheme definitions
  seo.ts                       # Centralized SEO constants & helpers (OG_IMAGES, getLocaleAlternates, buildHomeMetadata)
  skills.ts                    # Single source of truth for technology skill icon mappings
  use-isomorphic-layout-effect.ts # SSR-safe useLayoutEffect / useEffect helper for pre-paint hydration
  utils.ts                     # Shared class merging (cn) and CJK formatting utilities
public/
  fonts/                       # Self-hosted .woff2 web fonts, static .ttf PDF fonts & committed NotoSansSC-{Regular,Bold}.otf
  vaults/                      # 12 Markdown/HTML documentation vaults with 112 folder-level glossary.json files
  workers/kokoro-tts.worker.js # Web Worker running Kokoro-82M WebGPU/WASM neural TTS synthesis
scripts/
  postbuild.js                 # Post-build static export fixups (.nojekyll, sitemap.xsl, <html lang>, .DS_Store)
  verify-glossaries.mjs        # Schema, CEFR, IPA, quote & surface validator for all glossary.json files
  glossary-schema.mjs          # Shared glossary entry schema & validation rules
  merge-glossary-entries.mjs   # Helper for merging/deduplicating folder glossary entries
  generate-og-image.py         # Pillow script to regenerate public/og-image.png (1200x630)
docs/
  SEO.md                       # Living SEO architecture and verification reference
  superpowers/                 # Historical point-in-time design specs and implementation plans
types/
  docs.ts                      # Vault, manifest, search shard, glossary, and document interfaces
  translations.ts              # Strictly typed i18n translation schema
Dockerfile                     # 3-stage Docker build (deps -> builder -> nginx:alpine runner)
nginx.conf                     # Static Nginx server configuration for Docker deployments
.dockerignore                  # Excludes local build artifacts and caches from Docker build context
```

### Static Export & Post-Build Pipeline

- **Static Export**: `next.config.ts` sets `output: 'export'` and `images: { unoptimized: true }`. Server features (middleware, dynamic API routes, ISR) are incompatible with this build mode; static JSON endpoints under `app/docs/` use `export const dynamic = 'force-static'`.
- **Post-Build (`scripts/postbuild.js`)**: Chained directly inside `pnpm build` (`next build && node scripts/postbuild.js`, not an npm lifecycle hook). It:
  1. Creates `out/.nojekyll` so GitHub Pages serves `_next/` assets.
  2. Injects the `/sitemap.xsl` stylesheet processing instruction into `out/sitemap.xml` (idempotently).
  3. Recursively patches `<html ... lang="en">` via `/<html\b([^>]*?)\blang="en"/i` -> `` `<html$1lang="${lang}"` `` in generated non-English HTML files (`out/zh.html`, `out/zh/**/*.html`), with a malformed-tag sanity check (`/<html[^>]*>\s+class=/i`).
  4. Recursively removes any `.DS_Store` files inside `out/`.

### Routing, Portfolio Server Components & i18n

- **Locales**: Configured in `app/i18n/settings.ts` (`en` default, `zh`).
- **Translation Data**: Stored in `app/i18n/locales/{en,zh}.json` and strictly typed via `types/translations.ts` (`Translations` interface). Always update both locale JSON files and `types/translations.ts` when adding or changing portfolio copy.
- **Portfolio Server Components & Centralized SEO (`app/[lang]/page.tsx`, `app/page.tsx`, `lib/seo.ts`)**: Pre-rendered for every locale in `i18n.locales` via `generateStaticParams()`. Shared SEO helpers in `lib/seo.ts` (`OG_IMAGES`, `getLocaleAlternates`, `buildHomeMetadata`) supply canonical, `hreflang`, Open Graph, and Twitter Card metadata across root `/` and `/[lang]`. Portfolio sections render as Server Components where possible, using `lib/inline-markdown.ts` (`tokenizeInlineMarkdown` / `isSafeInlineHref`) to render `**bold**`, `` `code` ``, and validated links without shipping a Markdown parser on portfolio routes.
- **Standalone Docs Route (`app/docs/page.tsx`)**: Top-level `/docs` route outside `[lang]` with its own full-viewport IDE shell and `noindex, nofollow` metadata.

### Markdown Vaults & Docs Viewer (`/docs`)

- **12-Vault Build-Time Ingestion (`lib/docs/vaults.ts` & `lib/docs/vault-registry.ts`)**: Server-only module that scans `public/vaults/<vault-name>/` across all 12 vaults (defaulting to `mental-model`) during static generation.
- **Per-Vault Manifests & Sharded Search**: Emits compact static per-vault manifests at `/docs/manifests/<vault>.json` (hydrated on demand via `hydrateVaultManifest` in `lib/docs/markdown-utils.ts`) and compact per-vault search shards at `/docs/search-index/<vault>.json` (pre-lowercased on load for fast `⌘K` search in `GlobalSearchModal`).
- **Client IDE, Scroll Progress & On-Demand Heavy Chunks (`components/docs/` & `lib/docs/`)**: Renders a 3-pane documentation reader with collapsible folder trees, multi-tab & resizable split-pane reading, URL query synchronization (`lib/docs/hooks/useFileSelection.ts`), LRU document/glossary caching (`lib/docs/lru-cache.ts`), reading scroll progress persistence across reloads (`lib/docs/scroll-progress.ts` + `lib/docs/hooks/useDocScrollProgress.ts`), and on-demand dynamic loading for KaTeX math (`MarkdownMathBody`), Mermaid diagrams (`MermaidDiagram`), HTML sandbox previews (`HtmlSandboxPreview`), and glossary views (`GlossaryVaultDocument`).
- **Folder-Layer Cambridge Bilingual Glossary Engine**: 112 vault folders include verified `glossary.json` files (validated by `pnpm run verify:glossaries`). Opening any Markdown file in a glossary-backed folder loads the folder glossary without 404 probes (`findFolderGlossaryMeta`), runs a post-sanitize HAST pass (`lib/docs/rehype-folder-glossary.ts` + `lib/docs/glossary-utils.ts`) highlighting at most one occurrence per entry per prose block, opens `CambridgeTermPopover` on hover/tap/keyboard, and exposes a virtual `VOCAB` page (`GlossaryVaultDocument`).
- **Neural TTS Audio Reader (`DocsAudioPlayer`, `public/workers/kokoro-tts.worker.js`, `lib/docs/speech-utils.ts`, `lib/docs/pronounce.ts`, `lib/docs/kokoro-bridge.ts`)**: Extracts frontmatter-safe, CJK-aware speech segments and synthesizes English narration in a Web Worker using Kokoro-82M (WebGPU/WASM) with automatic Web Speech API fallback (and system ZH voice for CJK-dominant segments).

### In-Browser Vector Resume PDF (`lib/pdf/`)

- **Strict Dynamic-Import Boundary (`lib/pdf/index.ts`)**: Exports only `exportResumePdf` so `@react-pdf/renderer` and `ResumePdfDocument.tsx` are never statically bundled into initial portfolio chunks.
- Clicking "View Resume" (`components/sections/ResumeDownloadButton.tsx`) dynamically imports `@react-pdf/renderer` via `lib/pdf/export-resume-pdf.ts` and renders `lib/pdf/ResumePdfDocument.tsx` into a 1-page A4 vector PDF styled in the active accent color scheme (`lib/pdf/config.ts`, `lib/pdf/styles.ts`, `lib/pdf/helpers.tsx`).

### Theming & Zero-Flicker Anti-FOUC System

- **Root Anti-FOUC Bootstrap & Pre-Paint Hydration (`app/layout.tsx`, `app/globals.css`, `lib/use-isomorphic-layout-effect.ts`)**: `ThemeProvider` (light/dark mode) and `ColorSchemeProvider` (12 accent schemes in `lib/color-schemes.ts`, rotating hourly by default unless overridden in `localStorage`) are hoisted in `RootLayout`. `<head>` inlines critical light/dark canvas background CSS (`CRITICAL_THEME_CSS`), preloads primary `Plus Jakarta Sans` regular/bold `.woff2` fonts, and executes `THEME_BOOTSTRAP_SCRIPT` synchronously before first paint to set `light`/`dark`, `data-color-scheme`, and `data-color-mode` (`manual`/`auto`). `ThemeProvider` and `ColorSchemeProvider` reconcile saved preferences via `useIsomorphicLayoutEffect`, and `ThemeProvider` sets `data-ready="true"` after a double `requestAnimationFrame` so `app/globals.css` suppresses transitions and smooth scroll until the first stable frame has painted (alongside `data-color-mode="manual"` pre-hydration swatch/badge guards).
- **Root Locale Redirect (`app/page.tsx`)**: Runs an instant synchronous client redirect (`LOCALE_REDIRECT_SCRIPT`) respecting saved locale preference (`PORTFOLIO_LOCALE_STORAGE_KEY`), paired with `<meta httpEquiv="refresh" content="0;url=/en" />` and an `sr-only` crawlable fallback link (`<a href="/en">`).
- **Docs Pre-Hydration Bootstrap (`app/docs/page.tsx`, `app/docs/docs.css`)**: `buildDocsBootstrapScript` injects a synchronous inline script before `<DocsViewer>` that marks `data-docs-prehydrate="true"` and pre-applies saved sidebar width (`--docs-sidebar-w`), paper surface (`data-docs-paper` for `sepia`/`dusk`/`oled`), responsive left/right panel collapse states (`data-docs-left-closed`, `data-docs-right-closed`), and a `data-docs-pending-target="true"` preload visibility guard whenever the URL query targets a different document or split pane than the SSR default. Docs hooks hydrate state via `useIsomorphicLayoutEffect` and clear the pre-hydration guards atomically once settled.
- **Scoped Tailwind CSS v4 (`app/globals.css`)**: Uses `@import 'tailwindcss' source(none);` with explicit `@source '../app'`, `@source '../components'`, and `@source '../lib'` directives (excluding `public/vaults/` from Tailwind class scanning), `@custom-variant dark`, `@theme inline`, and CSS `@property` declarations for smooth 1s accent color transitions once `html[data-ready='true']` is active.
- **Route-Isolated Docs Styles (`app/docs/docs.css`)**: Keeps Docs IDE prose, KaTeX, syntax-highlighting, glossary popover, and pre-hydration layout guard styling isolated to `/docs` so portfolio routes stay lean.
