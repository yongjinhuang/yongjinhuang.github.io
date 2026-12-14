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
pnpm format                    # Format TypeScript, JSON, and Markdown files with Prettier
pnpm format:check              # Check Prettier formatting across project files
pnpm test                      # Run Node native unit tests (node --test "lib/**/*.test.mts")
pnpm run verify:glossaries     # Validate all vault glossary.json files against schema and coverage rules
```

### Deployment & Assets

```bash
pnpm deploy                          # Manually publish ./out to gh-pages branch
./download-fonts.sh                  # Download self-hosted Plus Jakarta Sans, Newsreader variable serif & JetBrains Mono (.woff2 web + static .ttf PDF fonts) to public/fonts/ (NotoSansSC-{Regular,Bold}.otf are committed in public/fonts/ for CJK resume PDF generation)
python3 scripts/generate-og-image.py # Regenerate public/og-image.png (requires Pillow)
```

Production deployments run automatically via GitHub Actions (`.github/workflows/deploy.yml`) on pushes to `main` (running lint, typecheck, format check, unit tests, glossary verification, and static build before publishing `./out`).

## Architecture

### Directory Structure

```text
app/
  [lang]/                      # Locale-scoped portfolio routes (/en, /zh)
  docs/                        # Standalone full-viewport Docs IDE route (/docs)
    page.tsx                   # Server entry preloading active vault manifest & initial doc
    docs.css                   # Route-isolated Docs IDE typography, prose, KaTeX & glossary styles
    manifests/[manifest]/      # Build-time per-vault compact manifest JSON route handlers
      route.ts
    search-index/[shard]/      # Build-time per-vault compact search shard JSON route handlers
      route.ts
  fonts/                       # Self-hosted @font-face declarations (fonts.css)
  i18n/                        # Locale settings and translation JSON files (en.json, zh.json)
  layout.tsx                   # RootLayout with hoisted ThemeProvider/ColorSchemeProvider & anti-FOUC bootstrap script
  page.tsx                     # Root / -> /en static redirect with crawlable link & canonical metadata
  globals.css                  # Tailwind v4 source(none) + @source scoping, @theme tokens & @property transitions
  sitemap.ts                   # Static sitemap.xml generator with hreflang alternates
components/
  docs/                        # Standalone Docs IDE components
    doc-shell/                 # Shared document chrome (DocRenderer, DocArticleHeader, DocPrevNextNav, DocLoadError)
    markdown/                  # Markdown & rich media renderers (MarkdownContent, MarkdownMathBody, SmartBlockquote, ScrollableTable, HeadingCopyAnchor, ImageLightboxModal, CodeBlock, CodeBlockPrefsContext, MermaidDiagram, HtmlSandboxPreview, RichMarkdownWidgets, hljs-themes.css)
    # Core IDE shell:          DocsViewer, DocsHeader, Sidebar, SidebarCategoryNode, SidebarItem, SidebarTooltip, MobileSidebarDrawer, MobileTocBar, TabBar, SplitPaneViewer, TableOfContents, VaultPicker
    # Glossary & overlays:     GlossaryVaultDocument, CambridgeTermCard, CambridgeTermPopover, DocLinkPreviewPopover, SelectionActionToolbar, GlobalSearchModal, KeyboardShortcutsModal, ReaderAppearancePicker
    # Audio narration:         DocsAudioPlayer
  layout/                      # Page layout chrome (Navbar, Footer, LanguageSelector, AnimatedBackground, ScrollToTop, PageTransition, JsonLd)
  sections/                    # Portfolio Server/Client sections (Intro, ContactLedger, Experience, Skills, ResumeDownloadButton)
  theme/                       # Theme & color-scheme providers and pickers (ThemeProvider, ThemeToggle, ColorSchemeProvider, ColorSchemePicker)
  ui/                          # Reusable design-system primitives (Card, CollapsibleSection, CopyButton, IconButton, SectionHeader, SkillTag)
lib/
  docs/                        # Docs ingestion, caching, rendering, glossary & speech utilities
    hooks/                     # Docs IDE React hooks
    __tests__/                 # Node native unit tests (glossary.test.mts, markdown-and-speech.test.mts)
    # Modules:                 vaults.ts [server], vault-registry.ts, code-themes.ts, lru-cache.ts, content-loader.ts, glossary-loader.ts, glossary-surface.mjs, glossary-utils.ts, rehype-folder-glossary.ts, markdown-pipeline.ts, markdown-utils.ts, highlight-matches.tsx, speech-utils.ts, pronounce.ts, kokoro-bridge.ts, print-doc.ts, useFileSelection.ts, useSidebarResize.ts
  pdf/                         # In-browser @react-pdf/renderer resume engine (index.ts, export-resume-pdf.ts, ResumePdfDocument.tsx, config.ts, helpers.tsx, styles.ts)
  inline-markdown.ts           # Lightweight safe inline Markdown tokenizer (**bold**, `code`, safe links) for portfolio copy
  color-schemes.ts             # 12 accent color scheme definitions
  seo.ts                       # Centralized SEO constants and localized metadata
  skills.ts                    # Single source of truth for technology skill icon mappings
  utils.ts                     # Shared class merging (cn) and CJK formatting utilities
public/
  fonts/                       # Self-hosted .woff2 web fonts, static .ttf PDF fonts & committed NotoSansSC-{Regular,Bold}.otf
  vaults/                      # 12 Markdown/HTML documentation vaults with 112 folder-level glossary.json files
  workers/kokoro-tts.worker.js # Web Worker running Kokoro-82M WebGPU/WASM neural TTS synthesis
scripts/
  postbuild.js                 # Post-build static export fixups (.nojekyll, sitemap.xsl, <html lang>, .DS_Store)
  verify-glossaries.mjs        # Schema, CEFR, IPA, quote & surface validator for all glossary.json files
  merge-glossary-entries.mjs   # Helper for merging/deduplicating folder glossary entries
  generate-og-image.py         # Pillow script to regenerate public/og-image.png (1200x630)
docs/
  SEO.md                       # Living SEO architecture and verification reference
  superpowers/                 # Historical point-in-time design specs and implementation plans
types/
  docs.ts                      # Vault, manifest, search shard, glossary, and document interfaces
  translations.ts              # Strictly typed i18n translation schema
Dockerfile                     # Multi-stage pnpm builder + nginx:alpine static runner
nginx.conf                     # Static Nginx server configuration for Docker deployments
.dockerignore                  # Excludes local build artifacts and caches from Docker build context
```

### Static Export & Post-Build Pipeline

- **Static Export**: `next.config.ts` sets `output: 'export'` and `images: { unoptimized: true }`. Server features (middleware, dynamic API routes, ISR) are incompatible with this build mode; static JSON endpoints under `app/docs/` use `export const dynamic = 'force-static'`.
- **Post-Build (`scripts/postbuild.js`)**: Triggered automatically via the `postbuild` lifecycle script after `next build`. It:
  1. Creates `out/.nojekyll` so GitHub Pages serves `_next/` assets.
  2. Injects the `/sitemap.xsl` stylesheet processing instruction into `out/sitemap.xml` (idempotently).
  3. Recursively patches `<html ... lang="en">` via regex to `lang="zh"` in generated non-English HTML files (`out/zh.html`, `out/zh/**/*.html`).
  4. Recursively removes any `.DS_Store` files inside `out/`.

### Routing, Portfolio Server Components & i18n

- **Locales**: Configured in `app/i18n/settings.ts` (`en` default, `zh`).
- **Translation Data**: Stored in `app/i18n/locales/{en,zh}.json` and strictly typed via `types/translations.ts` (`Translations` interface). Always update both locale JSON files and `types/translations.ts` when adding or changing portfolio copy.
- **Portfolio Server Components (`app/[lang]/page.tsx`)**: Pre-rendered for every locale in `i18n.locales` via `generateStaticParams()`. Portfolio sections render as Server Components where possible, using `lib/inline-markdown.ts` (`tokenizeInlineMarkdown` / `isSafeInlineHref`) to render `**bold**`, `` `code` ``, and validated links without shipping a Markdown parser on portfolio routes.
- **Standalone Docs Route (`app/docs/page.tsx`)**: Top-level `/docs` route outside `[lang]` with its own full-viewport IDE shell and `noindex, nofollow` metadata.

### Markdown Vaults & Docs Viewer (`/docs`)

- **12-Vault Build-Time Ingestion (`lib/docs/vaults.ts` & `lib/docs/vault-registry.ts`)**: Server-only module that scans `public/vaults/<vault-name>/` across all 12 vaults (defaulting to `mental-model`) during static generation.
- **Per-Vault Manifests & Sharded Search**: Emits compact static per-vault manifests at `/docs/manifests/<vault>.json` (hydrated on demand via `hydrateVaultManifest` in `lib/docs/markdown-utils.ts`) and compact per-vault search shards at `/docs/search-index/<vault>.json` (pre-lowercased on load for fast `⌘K` search in `GlobalSearchModal`).
- **Client IDE & On-Demand Heavy Chunks (`components/docs/` & `lib/docs/`)**: Renders a 3-pane documentation reader with collapsible folder trees, multi-tab & resizable split-pane reading, URL query synchronization (`lib/docs/useFileSelection.ts`), LRU document/glossary caching (`lib/docs/lru-cache.ts`), and on-demand dynamic loading for KaTeX math (`MarkdownMathBody`) and Mermaid diagram chunks (`MermaidDiagram`).
- **Folder-Layer Cambridge Bilingual Glossary Engine**: 112 vault folders include verified `glossary.json` files (validated by `pnpm run verify:glossaries`). Opening any Markdown file in a glossary-backed folder loads the folder glossary without 404 probes (`findFolderGlossaryMeta`), runs a post-sanitize HAST pass (`lib/docs/rehype-folder-glossary.ts` + `lib/docs/glossary-utils.ts`) highlighting at most one occurrence per entry per prose block, opens `CambridgeTermPopover` on hover/tap/keyboard, and exposes a virtual `VOCAB` page (`GlossaryVaultDocument`).
- **Neural TTS Audio Reader (`DocsAudioPlayer`, `public/workers/kokoro-tts.worker.js`, `lib/docs/speech-utils.ts`, `lib/docs/pronounce.ts`, `lib/docs/kokoro-bridge.ts`)**: Extracts frontmatter-safe, CJK-aware speech segments and synthesizes English narration in a Web Worker using Kokoro-82M (WebGPU/WASM) with automatic Web Speech API fallback (and system ZH voice for CJK-dominant segments).

### In-Browser Vector Resume PDF (`lib/pdf/`)

- **Strict Dynamic-Import Boundary (`lib/pdf/index.ts`)**: Exports only `exportResumePdf` (and the type-only `ResumePdfDocumentProps`) so `@react-pdf/renderer` and `ResumePdfDocument.tsx` are never statically bundled into initial portfolio chunks.
- Clicking "View Resume" (`components/sections/ResumeDownloadButton.tsx`) dynamically imports `@react-pdf/renderer` via `lib/pdf/export-resume-pdf.ts` and renders `lib/pdf/ResumePdfDocument.tsx` into a 1-page A4 vector PDF styled in the active accent color scheme (`lib/pdf/config.ts`, `lib/pdf/styles.ts`, `lib/pdf/helpers.tsx`).

### Theming & Styling System

- **Hoisted Providers & Anti-FOUC Bootstrap (`app/layout.tsx`)**: `ThemeProvider` (light/dark mode) and `ColorSchemeProvider` (12 accent schemes in `lib/color-schemes.ts`, rotating hourly by default unless overridden in `localStorage`) are hoisted in `RootLayout`. An inline `<head>` bootstrap script resolves saved theme and accent scheme before hydration to prevent flash of unstyled/wrong-theme content.
- **Scoped Tailwind CSS v4 (`app/globals.css`)**: Uses `@import 'tailwindcss' source(none);` with explicit `@source '../app'`, `@source '../components'`, and `@source '../lib'` directives (excluding `public/vaults/` from Tailwind class scanning), `@custom-variant dark`, `@theme inline`, and CSS `@property` declarations for smooth 1s accent color transitions.
- **Route-Isolated Docs Styles (`app/docs/docs.css`)**: Keeps Docs IDE prose, KaTeX, syntax-highlighting, and glossary popover styling isolated to `/docs` so portfolio routes stay lean.
