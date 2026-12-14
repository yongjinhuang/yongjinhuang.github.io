# yongjinhuang.github.io

Personal portfolio and standalone 12-vault Markdown documentation IDE built with **Next.js 16 (App Router)**, **React 19**, and **Tailwind CSS v4**, statically exported and deployed to GitHub Pages at [https://yongjinhuang.github.io](https://yongjinhuang.github.io) or a self-hosted Nginx Docker image.

## Features

- **Bilingual i18n (`en` / `zh`)**: Pre-rendered Server Component portfolio routes (`/en`, `/zh`) backed by strongly typed translation dictionaries (`app/i18n/locales/` and `types/translations.ts`) with safe inline Markdown rendering (`lib/inline-markdown.ts`).
- **Dual-Layer Theming & Anti-FOUC Bootstrap**: Light/dark mode (`components/theme/ThemeProvider.tsx`) paired with 12 dynamic accent color schemes (`lib/color-schemes.ts`) that rotate hourly by default or persist user overrides in `localStorage`. Providers are hoisted in `app/layout.tsx` alongside an inline `<head>` bootstrap script to prevent theme flash on load.
- **In-Browser Vector Resume PDF (`lib/pdf/`)**: Dynamically loads `@react-pdf/renderer` on demand behind a strict dynamic-import boundary (`lib/pdf/index.ts`) to generate a 1-page A4 vector PDF styled in the active locale and accent color scheme using self-hosted Latin and CJK fonts.
- **Standalone 12-Vault Documentation IDE (`/docs`)**: Full-viewport 3-pane reader (`components/docs/` & `lib/docs/`) for Markdown and HTML vaults in `public/vaults/` (defaulting to `mental-model`), featuring per-vault static manifests (`/docs/manifests/[manifest]`), sharded full-text search (`⌘K` via `/docs/search-index/[shard]`), collapsible folder trees, multi-tab & resizable split-pane reading, GFM Markdown, on-demand KaTeX math and Mermaid diagrams, sandboxed HTML previews, syntax-highlighted code blocks with theme/copy controls, and active-heading table of contents.
- **Folder-Layer Cambridge Bilingual Glossary & Neural TTS**: 112 folder-level verified `glossary.json` files powering inline term highlights, `CambridgeTermPopover` definitions, and virtual `VOCAB` pages (`GlossaryVaultDocument`), paired with an in-browser Kokoro-82M neural TTS reader (`DocsAudioPlayer` + `public/workers/kokoro-tts.worker.js`, WebGPU/WASM with automatic Web Speech API fallback).
- **Static Export & Post-Build Pipeline**: Configured with `output: 'export'` and `images: { unoptimized: true }`, plus `scripts/postbuild.js` to create `out/.nojekyll`, inject `/sitemap.xsl` into `out/sitemap.xml`, regex-patch `<html lang="zh">` across Chinese HTML output, and clean `.DS_Store` files.

## Development & Commands

Requires **Node.js 22+** and **pnpm** (`corepack enable` activates the pinned `pnpm` version from `package.json`).

```bash
pnpm install --frozen-lockfile # Install dependencies from pnpm-lock.yaml
pnpm dev                       # Start Next.js development server at http://localhost:3000
pnpm build                     # Build static export to ./out and run scripts/postbuild.js
pnpm preview                   # Preview the ./out static export locally via npx serve out
pnpm lint                      # Run ESLint across the project
pnpm lint:fix                  # Auto-fix ESLint issues
pnpm typecheck                 # Run TypeScript compiler checks (tsc --noEmit)
pnpm format                    # Format TypeScript, JSON, and Markdown files with Prettier
pnpm format:check              # Verify Prettier formatting without modifying files
pnpm test                      # Run Node native unit tests (lib/**/*.test.mts)
pnpm run verify:glossaries     # Validate all vault glossary.json files against schema & coverage rules
pnpm deploy                    # Manually publish ./out to the gh-pages branch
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
    page.tsx                   # Server entry preloading active vault manifest & initial doc
    docs.css                   # Route-isolated Docs IDE typography, prose, KaTeX & glossary styles
    manifests/[manifest]/      # Static per-vault compact manifest JSON route handler
    search-index/[shard]/      # Static per-vault compact search shard JSON route handler
  fonts/                       # Self-hosted @font-face declarations (fonts.css)
  i18n/                        # Locale settings and translation JSON files (en.json, zh.json)
  layout.tsx                   # RootLayout with hoisted theme providers & anti-FOUC script
  page.tsx                     # Root / -> /en static meta-refresh redirect with canonical metadata
  globals.css                  # Scoped Tailwind v4 @source, @theme tokens & @property transitions
  sitemap.ts                   # Static sitemap.xml generator with hreflang alternates
components/
  docs/                        # 12-vault Docs IDE (doc-shell/, markdown/, glossary, search, TTS)
  layout/                      # Navbar, Footer, LanguageSelector, AnimatedBackground, ScrollToTop, PageTransition, JsonLd
  sections/                    # Portfolio sections (Intro, ContactLedger, Experience, Skills, ResumeDownloadButton)
  theme/                       # ThemeProvider, ThemeToggle, ColorSchemeProvider, ColorSchemePicker
  ui/                          # Shared UI primitives (Card, CollapsibleSection, CopyButton, IconButton, SectionHeader, SkillTag)
lib/
  docs/                        # Vault ingestion, caching, rendering, glossary, TTS & hooks + __tests__/
  pdf/                         # In-browser @react-pdf/renderer resume engine (dynamic-import boundary)
  color-schemes.ts             # 12 accent color schemes
  inline-markdown.ts           # Safe inline Markdown tokenizer for portfolio copy
  seo.ts                       # Centralized SEO metadata constants
  skills.ts                    # Shared technology skill icon map
  utils.ts                     # Shared class merging (cn) and CJK formatting utilities
public/
  fonts/                       # Self-hosted .woff2/.ttf fonts & committed NotoSansSC .otf fonts
  vaults/                      # 12 Markdown/HTML documentation vaults with folder-level glossary.json files
  workers/kokoro-tts.worker.js # Web Worker running Kokoro-82M WebGPU/WASM neural TTS synthesis
scripts/
  postbuild.js                 # Post-build static export fixups (.nojekyll, sitemap.xsl, <html lang>, .DS_Store)
  verify-glossaries.mjs        # Schema, CEFR, IPA, quote & surface validator for vault glossaries
  merge-glossary-entries.mjs   # Helper for merging/deduplicating folder glossary entries
  generate-og-image.py         # Pillow generator for public/og-image.png (1200x630)
docs/
  SEO.md                       # Living SEO architecture and verification reference
types/
  docs.ts                      # Vault, manifest, search shard, glossary, and document interfaces
  translations.ts              # Strictly typed i18n translation schema
Dockerfile                     # Multi-stage pnpm builder + nginx:alpine static runner
nginx.conf                     # Static Nginx config (gzip, immutable /_next/static/, clean URLs)
```

## Deployment

### GitHub Pages (GitHub Actions CI)

Pushes to `main` (or manual `workflow_dispatch`) run `.github/workflows/deploy.yml` on Node.js 22 with `pnpm`:

1. `pnpm install --frozen-lockfile`
2. `pnpm run lint`
3. `pnpm run typecheck`
4. `pnpm run format:check`
5. `pnpm test`
6. `pnpm run verify:glossaries`
7. `pnpm run build` (static export to `./out` + `scripts/postbuild.js`)
8. Publish `./out` to the `gh-pages` branch via `peaceiris/actions-gh-pages@v4`

For manual publishing from a local build, run `pnpm build && pnpm deploy`.

### Docker / Nginx (Self-Hosted)

The repository includes a 3-stage `Dockerfile` (`node:22-alpine` with Corepack/`pnpm` for dependency installation and static build, followed by an `nginx:alpine` runtime image using `nginx.conf` with gzip compression, immutable `/_next/static/` caching, clean `.html` route fallback, and custom `/404.html`).

```bash
docker build -t portfolio .
docker run -p 8080:80 portfolio
```

Pushes to `main` (or a manual `workflow_dispatch` run) run lint, typecheck, and static export build via GitHub Actions (`.github/workflows/deploy.yml`). CI uses pnpm 9.5.0 and `pnpm install --frozen-lockfile` with the committed `pnpm-lock.yaml`. After the build and postbuild finish, `actions/upload-pages-artifact` uploads `./out`, and a dependent job uses `actions/deploy-pages` to publish it directly to GitHub Pages.

In the repository's **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**. Allow deployments from `main` in the `github-pages` environment if branch restrictions are configured. The workflow uses the built-in `GITHUB_TOKEN` with `pages: write` and `id-token: write` for the deployment job; no PAT or additional secret is required.

The existing `gh-pages` branch, `gh-pages` dependency, and `npm run deploy` command are retained for legacy manual use. Automatic deployment no longer updates that branch. With Source set to GitHub Actions, running `npm run deploy` alone does not publish the site; use the workflow instead.
