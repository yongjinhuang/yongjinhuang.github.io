# yongjinhuang.github.io

Personal portfolio and standalone 12-vault Markdown documentation IDE built with **Next.js 16 (App Router)**, **React 19**, and **Tailwind CSS v4**, statically exported and deployed to GitHub Pages at [https://yongjinhuang.github.io](https://yongjinhuang.github.io) or a self-hosted Nginx Docker image.

## Features

- **Bilingual i18n (`en` / `zh`)**: Pre-rendered Server Component portfolio routes (`/en`, `/zh`) backed by strongly typed translation dictionaries (`app/i18n/locales/` and `types/translations.ts`) with safe inline Markdown rendering (`lib/inline-markdown.ts`).
- **Dual-Layer Theming & Zero-Flicker Anti-FOUC Bootstrap**: Light/dark mode (`components/theme/ThemeProvider.tsx`) paired with 12 dynamic accent color schemes (`lib/color-schemes.ts`) that rotate hourly by default or persist user overrides in `localStorage`. `app/layout.tsx` inlines critical canvas background CSS, preloads primary `Plus Jakarta Sans` `.woff2` fonts, and runs `THEME_BOOTSTRAP_SCRIPT` (`light`/`dark`, `data-color-scheme`, `data-color-mode`) before first paint; `app/globals.css` gates CSS transitions and smooth scroll behind `html[data-ready='true']` (set after a double-rAF), while `app/docs/page.tsx` runs a synchronous Docs bootstrap script pre-applying sidebar width, paper surface (`sepia`/`dusk`/`oled`), panel collapse states, and pending-target preload guards before `useIsomorphicLayoutEffect` (`lib/use-isomorphic-layout-effect.ts`) hydration.
- **In-Browser Vector Resume PDF (`lib/pdf/`)**: Dynamically loads `@react-pdf/renderer` on demand behind a strict dynamic-import boundary (`lib/pdf/index.ts`) to generate a 1-page A4 vector PDF styled in the active locale and accent color scheme using self-hosted Latin and CJK fonts.
- **Standalone 12-Vault Documentation IDE (`/docs`)**: Full-viewport 3-pane reader (`components/docs/` & `lib/docs/`) for Markdown and HTML vaults in `public/vaults/` (defaulting to `mental-model`), featuring per-vault static manifests (`/docs/manifests/[manifest]`), sharded full-text search (`⌘K` via `/docs/search-index/[shard]`), collapsible folder trees, multi-tab & resizable split-pane reading, reading scroll progress persistence across reloads (`lib/docs/scroll-progress.ts` + `lib/docs/hooks/useDocScrollProgress.ts`), GFM Markdown, on-demand dynamic loading for KaTeX math (`MarkdownMathBody`), Mermaid diagrams (`MermaidDiagram`), and sandboxed HTML previews (`HtmlSandboxPreview`), syntax-highlighted code blocks with theme/copy controls, and active-heading table of contents.
- **Folder-Layer Cambridge Bilingual Glossary & Neural TTS**: 112 verified folder-level `glossary.json` files powering inline term highlights, `CambridgeTermPopover` definitions, and virtual `VOCAB` pages (`GlossaryVaultDocument`), paired with an in-browser Kokoro-82M neural TTS reader (`DocsAudioPlayer` + `public/workers/kokoro-tts.worker.js`, WebGPU/WASM with automatic Web Speech API fallback).
- **Static Export & Post-Build Pipeline**: Configured with `output: 'export'` and `images: { unoptimized: true }`, plus `scripts/postbuild.js` chained in `pnpm build` to create `out/.nojekyll`, inject `/sitemap.xsl` into `out/sitemap.xml`, regex-patch `<html lang="zh">` across Chinese HTML output with a malformed-tag sanity check, and clean `.DS_Store` files.

## Development & Commands

Requires **Node.js 22+** and **pnpm** (`corepack enable` activates the pinned `pnpm@12.14.0` from `package.json`).

```bash
pnpm install --frozen-lockfile # Install dependencies from pnpm-lock.yaml
pnpm dev                       # Start Next.js development server at http://localhost:3000
pnpm build                     # Build static export to ./out and run scripts/postbuild.js
pnpm preview                   # Preview the ./out static export locally via npx serve out
pnpm lint                      # Run ESLint across the project
pnpm lint:fix                  # Auto-fix ESLint issues
pnpm typecheck                 # Run TypeScript compiler checks (tsc --noEmit)
pnpm format                    # Format TS, JS, JSON, and Markdown files with Prettier
pnpm format:check              # Verify Prettier formatting without modifying files
pnpm test                      # Run Node native unit tests (node --test "lib/**/*.test.mts")
pnpm run verify:glossaries     # Validate all vault glossary.json files (--require-all-life-os)
pnpm deploy                    # Legacy manual helper: publish ./out to the gh-pages branch
```

### Asset Utilities

```bash
./download-fonts.sh                  # Download self-hosted web (.woff2) & PDF (.ttf) fonts to public/fonts/
python3 scripts/generate-og-image.py # Regenerate 1200x630 public/og-image.png (requires Pillow)
```

## Project Structure

```text
app/
  [lang]/                      # Locale-scoped portfolio routes (/en, /zh)
  docs/                        # Standalone full-viewport Docs IDE route (/docs)
    page.tsx                   # Server entry preloading active vault manifest, initial doc & pre-hydration bootstrap script
    docs.css                   # Route-isolated Docs IDE typography, prose, KaTeX, glossary & pre-hydration guard styles
    manifests/[manifest]/      # Static per-vault compact manifest JSON route handler (route.ts)
    search-index/[shard]/      # Static per-vault compact search shard JSON route handler (route.ts)
  fonts/                       # Self-hosted @font-face declarations (fonts.css)
  i18n/                        # Locale settings (settings.ts) & translation JSON (locales/{en,zh}.json)
  layout.tsx                   # RootLayout with inline critical CSS, font preloads, THEME_BOOTSTRAP_SCRIPT & hoisted theme providers
  page.tsx                     # Root / locale-aware client redirect + meta-refresh + crawlable fallback link & canonical metadata
  globals.css                  # Scoped Tailwind v4 @source, @theme tokens, data-ready transition gate & @property transitions
  sitemap.ts                   # Static sitemap.xml generator with hreflang alternates
components/
  docs/                        # 12-vault Docs IDE shell, MarkdownContent, CodeBlock, MermaidDiagram, HtmlSandboxPreview, glossary, search & TTS
    doc-shell/                 # Shared document chrome (DocRenderer, DocArticleHeader [exports GlossaryPillButton], DocPrevNextNav, DocLoadError [exports DocLoadingSkeleton])
    markdown/                  # Markdown helpers (HeadingCopyAnchor, ImageLightboxModal, MarkdownMathBody, ScrollableTable, SmartBlockquote)
  layout/                      # Navbar, Footer, LanguageSelector, AnimatedBackground, ScrollToTop, JsonLd
  sections/                    # Portfolio sections (Intro, ContactLedger, Experience, Skills, ResumeDownloadButton)
  theme/                       # ThemeProvider, ThemeToggle, ColorSchemeProvider, ColorSchemePicker
  ui/                          # Shared UI primitives (Card, CopyButton, IconButton, SectionHeader [exports CollapsibleSection], SkillTag)
lib/
  __tests__/                   # Portfolio unit tests (inline-markdown.test.mts)
  docs/                        # Vault ingestion, caching, rendering, scroll progress, glossary & TTS utilities
    hooks/                     # Docs IDE React hooks (useFileSelection, useDocScrollProgress [exports useDocsScrollProgressStore, usePaneScrollProgress], useSidebarResize, etc.)
    __tests__/                 # Docs unit tests (glossary.test.mts, markdown-and-speech.test.mts, scroll-progress.test.mts)
  pdf/                         # In-browser @react-pdf/renderer resume engine (index.ts exports only exportResumePdf)
  color-schemes.ts             # 12 accent color schemes
  inline-markdown.ts           # Safe inline Markdown tokenizer for portfolio copy
  seo.ts                       # Centralized SEO metadata constants & helpers (OG_IMAGES, getLocaleAlternates, buildHomeMetadata)
  skills.ts                    # Shared technology skill icon map
  use-isomorphic-layout-effect.ts # SSR-safe useLayoutEffect / useEffect helper for pre-paint hydration
  utils.ts                     # Shared class merging (cn) and CJK formatting utilities
public/
  fonts/                       # Self-hosted .woff2/.ttf fonts & committed NotoSansSC .otf fonts
  vaults/                      # 12 Markdown/HTML documentation vaults with 112 folder-level glossary.json files
  workers/kokoro-tts.worker.js # Web Worker running Kokoro-82M WebGPU/WASM neural TTS synthesis
scripts/
  postbuild.js                 # Post-build static export fixups (.nojekyll, sitemap.xsl, <html lang>, .DS_Store)
  verify-glossaries.mjs        # Schema, CEFR, IPA, quote & surface validator for vault glossaries
  glossary-schema.mjs          # Shared glossary entry schema & validation rules
  merge-glossary-entries.mjs   # Helper for merging/deduplicating folder glossary entries
  generate-og-image.py         # Pillow generator for public/og-image.png (1200x630)
docs/
  SEO.md                       # Living SEO architecture and verification reference
  superpowers/                 # Historical point-in-time design specs and implementation plans
types/
  docs.ts                      # Vault, manifest, search shard, glossary, and document interfaces
  translations.ts              # Strictly typed i18n translation schema
Dockerfile                     # 3-stage Docker build (deps -> builder -> nginx:alpine runner)
nginx.conf                     # Static Nginx config (gzip, immutable /_next/static/, clean URLs, /404.html)
```

## Deployment

### GitHub Pages (GitHub Actions CI)

Pushes to `main` (or manual `workflow_dispatch`) run `.github/workflows/deploy.yml` on `ubuntu-latest` with Node.js 22 and `pnpm@12.14.0` (read from `packageManager` in `package.json` via `pnpm/action-setup@v4` / Corepack):

1. `actions/checkout@v4`, `pnpm/action-setup@v4`, and `actions/setup-node@v4` (Node.js 22 with `pnpm` cache)
2. `pnpm install --frozen-lockfile`
3. `actions/configure-pages@v5`
4. `pnpm run lint`
5. `pnpm run typecheck`
6. `pnpm run format:check`
7. `pnpm test`
8. `pnpm run verify:glossaries`
9. `pnpm run build` (static export to `./out` + `scripts/postbuild.js`)
10. `actions/upload-pages-artifact@v4` (uploads `./out`)
11. Dependent `deploy` job publishes the artifact via `actions/deploy-pages@v4` into the `github-pages` environment (`pages: write`, `id-token: write`; no PAT or extra secrets required)

In repository **Settings -> Pages -> Build and deployment -> Source**, select **GitHub Actions** (and allow deployments from `main` in the `github-pages` environment if branch rules are enabled).

> **Legacy branch publishing note**: `pnpm deploy` (`gh-pages -d out`) and the `gh-pages` dependency are retained only for legacy branch-based manual publishing. Automatic CI deployment no longer pushes to the `gh-pages` branch, and running `pnpm deploy` alone will not publish the site when GitHub Pages Source is set to **GitHub Actions**.

### Docker / Nginx (Self-Hosted)

The repository includes a 3-stage `Dockerfile`:

1. `deps` (`node:22-alpine`): enables Corepack and installs dependencies via `pnpm install --frozen-lockfile`.
2. `builder` (`FROM deps`): copies the project source and runs `pnpm run build` (`NEXT_TELEMETRY_DISABLED=1`) to produce `./out`.
3. `runner` (`nginx:alpine`): copies `nginx.conf` and `./out` into `/usr/share/nginx/html` on port `80`, serving immutable `/_next/static/` assets, clean `.html` route fallback, custom `/404.html`, and gzip compression for HTML, CSS, JavaScript, JSON, SVG, Markdown, plain text, and XML.

```bash
docker build -t portfolio .
docker run -p 8080:80 portfolio
```
