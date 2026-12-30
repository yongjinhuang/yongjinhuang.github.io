# SEO

## What Is It?

SEO (Search Engine Optimization) is making your website findable and rankable by search engines like Google. When someone searches "best project management tool," SEO determines whether your site appears on page 1 or page 50. It covers technical factors (can Google crawl your site?), content factors (does your page answer the query?), and authority factors (do other sites link to you?). As a developer, you own the technical SEO — the code-level decisions that make or break a site's search visibility.

## Why Should You Care?

Organic search traffic is free and often the largest traffic source for websites. A well-optimized site can generate millions of visits without paying for ads. But a single technical mistake — blocking Google's crawler, missing meta tags, slow page loads — can tank a site's rankings overnight. Developers make these mistakes because they don't understand SEO basics. You don't need to be an SEO expert, but you need to know enough to not accidentally break things.

## How It Works (The Business Flow)

### How Search Engines Work

1. **Crawling**: Googlebot visits your site and follows links to discover pages
2. **Indexing**: Google reads the page content and stores it in its index (a massive database)
3. **Ranking**: When a user searches, Google finds relevant pages in the index and ranks them by quality/relevance
4. **Serving**: The ranked results are shown on the search results page (SERP)

### Technical SEO (Developer's Responsibility)

**Crawlability — Can Google find your pages?**

- Your site must be accessible to search engine bots
- `robots.txt` tells crawlers which parts of your site to crawl or skip
- XML sitemap lists all pages you want indexed (submit via Google Search Console)
- Internal linking ensures all important pages are reachable from other pages
- JavaScript-rendered content must be crawlable (SSR/SSG preferred over client-side rendering)

**Indexability — Can Google understand your pages?**

- Each page needs a unique, descriptive `<title>` tag (50-60 characters)
- Each page needs a `<meta name="description">` (150-160 characters)
- Use proper heading hierarchy (`<h1>` once per page, then `<h2>`, `<h3>`)
- Canonical URLs (`<link rel="canonical">`) prevent duplicate content issues
- `noindex` meta tag tells Google not to index a page (use for admin pages, thank-you pages)

**Performance — Is your site fast?**

- **Core Web Vitals**: Google's performance metrics that affect ranking
  - **LCP** (Largest Contentful Paint): Main content loads in < 2.5s
  - **INP** (Interaction to Next Paint): Page responds to interaction in < 200ms
  - **CLS** (Cumulative Layout Shift): Layout doesn't jump around (score < 0.1)
- Fast sites rank better. Optimize images, minimize JavaScript, use CDN

**Mobile-First**

- Google indexes the mobile version of your site first
- Responsive design is a must — not a separate mobile site
- Touch targets must be large enough, text readable without zooming

### Content SEO (Usually Marketing's Responsibility, but Developers Enable It)

- Each page should target a specific search query (keyword)
- Content should be comprehensive, original, and useful
- Heading structure should be logical and include relevant terms
- Images should have descriptive `alt` text

### Structured Data (Schema Markup)

Machine-readable metadata that helps Google understand your content:

```html
<script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": "Running Shoes",
    "image": "https://example.com/shoes.jpg",
    "description": "Lightweight running shoes",
    "offers": {
      "@type": "Offer",
      "price": "89.99",
      "priceCurrency": "USD"
    }
  }
</script>
```

This enables rich results in Google — star ratings, price info, FAQ dropdowns, recipe cards, etc.

## Key Terms You'll Hear

| Term                 | What It Means                                                                                     |
| -------------------- | ------------------------------------------------------------------------------------------------- |
| **SERP**             | Search Engine Results Page — what you see when you Google something                               |
| **Organic Traffic**  | Visitors who find you through search (not ads)                                                    |
| **Keyword**          | The search query you want to rank for ("project management tool")                                 |
| **Backlink**         | A link from another website to yours. More quality backlinks = higher authority                   |
| **Domain Authority** | A score estimating how likely a domain is to rank (not a Google metric, but widely used)          |
| **Crawl Budget**     | How many pages Google will crawl on your site in a given period. Matters for large sites          |
| **Index**            | Google's database of web pages. "Getting indexed" = appearing in Google's database                |
| **Canonical URL**    | The "official" version of a page when duplicate versions exist                                    |
| **301 Redirect**     | Permanent redirect from old URL to new URL. Passes SEO value                                      |
| **404 Page**         | Page not found. Too many 404s = poor user experience = ranking penalty                            |
| **Rich Results**     | Enhanced search results with extra visual info (stars, prices, images) powered by structured data |
| **Core Web Vitals**  | Google's page experience metrics (LCP, INP, CLS)                                                  |
| **Sitemap**          | An XML file listing all URLs on your site, submitted to search engines                            |
| **robots.txt**       | A file telling crawlers which URLs to crawl or skip                                               |
| **Faceted Navigation** | Multi-select category filters (color, size, price, sort) that can generate millions of URL permutations |
| **Soft 404**         | A missing or empty page that returns HTTP `200 OK` instead of `404 Not Found`, polluting search indexes |
| **hreflang**         | HTML `<link>` or HTTP header attribute telling search engines which language/region a URL targets |
| **x-default**        | Fallback `hreflang` value pointing to the language-selector or default global version of a page   |
| **noindex**          | Meta robots directive (`<meta name="robots" content="noindex">`) instructing crawlers not to index a page |

## Common Patterns

### Pattern 1: Server-Side Rendering (SSR) / Static Site Generation (SSG)

HTML is generated on the server so search engines receive complete content.

**When it's used:** Content-heavy sites, e-commerce, blogs. Next.js, Nuxt.js, Astro.

**Trade-off:** Faster for crawlers (they don't need to execute JavaScript). Slightly more complex than pure SPA.

### Pattern 2: Client-Side Rendering with Prerendering

SPA that uses a prerendering service (Prerender.io) to serve HTML snapshots to crawlers.

**When it's used:** SPAs that can't switch to SSR but need SEO.

**Trade-off:** Extra service to maintain. Content might be stale for crawlers.

### Pattern 3: Headless CMS + Static Generator

Content is managed in a CMS, pages are statically generated at build time.

**When it's used:** Blogs, documentation sites, marketing sites.

**Trade-off:** Fastest performance (static HTML on CDN). But content updates require a rebuild.

## Gotchas & Edge Cases

- **SPAs are SEO-hostile by default**: A React SPA that renders everything client-side shows an empty `<div>` to Google. Use SSR/SSG or ensure your content is server-rendered.
- **Changing URLs without redirects**: Moving `/blog/my-post` to `/articles/my-post` without a 301 redirect loses all SEO value that URL accumulated. Always redirect.
- **Blocking JavaScript in robots.txt**: If you block CSS/JS files, Google can't render your page properly and may not index it correctly.
- **Duplicate content**: Same content at multiple URLs (http vs https, www vs non-www, trailing slash vs no trailing slash) splits ranking signals. Set canonical URLs.
- **Slow page loads**: A 5-second page load isn't just bad UX — it directly hurts rankings. Optimize Core Web Vitals.
- **Missing alt text on images**: Google can't "see" images. Alt text describes images for search engines and screen readers. Always include it.
- **Pagination SEO**: For paginated content (product listings, blog archives), use proper pagination markup or load-more patterns. Don't make Google crawl infinite scroll.
- **Localized content**: For multi-language sites, use `hreflang` tags to tell Google which language version to show to which users.
- **Soft 404s**: Returning a 200 status code for a page that says "Not Found." Google gets confused. Return proper 404 status codes.

## Industry War Stories & Non-Obvious Best Practices

### 1. Faceted Navigation Crawl-Budget Traps

In e-commerce, real estate, or job board sites, **faceted navigation** (sidebar filters for color, brand, size, price range, rating, and sort order) is the #1 silent killer of organic search traffic.

Suppose a single category page (`/shoes`) has 15 filter checkboxes and 4 sort options. If every filter click generates a crawlable `<a href="/shoes?color=black&size=10&sort=price_asc">` link:
- Just 15 binary filters create $2^{15} = 32,768$ URL combinations—and if parameters can appear in arbitrary order (`?a=1&b=2` vs `?b=2&a=1`), permutations explode into the **millions** per category.
- Googlebot spends 99% of your site's **crawl budget** spidering useless empty filter combinations (`/shoes?color=purple&size=14&brand=acme`) while newly launched high-margin product pages sit undiscovered for weeks.

```html preview title="Faceted Navigation Crawl-Budget Traps"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Faceted Navigation Crawl-Budget Traps</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    :root {
      color-scheme: light;
      --color-paper: #f5f5f5;
      --color-paper-2: #ececec;
      --color-card: #ffffff;
      --color-ink: #2d3142;
      --color-muted: #4f5d75;
      --color-soft: #5a6580;
      --color-rule: rgba(45,49,66,0.12);
      --color-rule-solid: #bfc0c0;
      --color-accent: #bf4520;
      --color-accent-tint: rgba(191,69,32,0.08);
      --color-link: #2e5aa8;
      --font-sans: 'Geist', system-ui, sans-serif;
      --font-sans-cjk: 'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif;
      --font-serif: 'Instrument Serif', 'Noto Serif', 'Noto Serif KR', 'Noto Serif TC', 'PingFang SC', serif;
      --font-mono: 'Geist Mono', ui-monospace, monospace;
      --motion-fast: 160ms;
      --motion-step: 420ms;
      --motion-hold: 560ms;
      --motion-total: 2240ms;
      --motion-ease: cubic-bezier(.2,.8,.2,1);
    }
    :root[data-theme="dark"] {
      color-scheme: dark;
      --color-paper: #2d3142;
      --color-paper-2: #393e53;
      --color-card: #393e53;
      --color-ink: #f5f5f5;
      --color-muted: #bfc0c0;
      --color-soft: #949eb2;
      --color-rule: rgba(245,245,245,0.12);
      --color-rule-solid: rgba(191,192,192,0.25);
      --color-accent: #f08a59;
      --color-accent-tint: rgba(240,138,89,0.12);
      --color-link: #739fdf;
    }
    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) {
        color-scheme: dark;
        --color-paper: #2d3142;
        --color-paper-2: #393e53;
        --color-card: #393e53;
        --color-ink: #f5f5f5;
        --color-muted: #bfc0c0;
        --color-soft: #949eb2;
        --color-rule: rgba(245,245,245,0.12);
        --color-rule-solid: rgba(191,192,192,0.25);
        --color-accent: #f08a59;
        --color-accent-tint: rgba(240,138,89,0.12);
        --color-link: #739fdf;
      }
    }
    :root[data-theme="dark"] .dd-bg,
    :root[data-theme="dark"] .dd-mask { fill: #2d3142; }
    :root[data-theme="dark"] .dd-dot { fill: rgba(245,245,245,0.10); }
    :root[data-theme="dark"] .dd-zone { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.14); }
    :root[data-theme="dark"] .dd-box-focal { fill: rgba(240,138,89,0.12); stroke: #f08a59; }
    :root[data-theme="dark"] .dd-box-backend { fill: #393e53; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-box-store { fill: rgba(245,245,245,0.06); stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-box-external { fill: rgba(245,245,245,0.04); stroke: rgba(245,245,245,0.32); }
    :root[data-theme="dark"] .dd-box-input { fill: rgba(191,192,192,0.10); stroke: #949eb2; }
    :root[data-theme="dark"] .dd-box-optional { fill: rgba(245,245,245,0.03); stroke: rgba(245,245,245,0.26); }
    :root[data-theme="dark"] .dd-box-security { fill: rgba(240,138,89,0.07); stroke: rgba(240,138,89,0.60); }
    :root[data-theme="dark"] .dd-tag-focal { stroke: rgba(240,138,89,0.55); }
    :root[data-theme="dark"] .dd-tag-ink { stroke: rgba(245,245,245,0.38); }
    :root[data-theme="dark"] .dd-tag-muted { stroke: rgba(191,192,192,0.45); }
    :root[data-theme="dark"] .dd-tag-soft { stroke: rgba(148,158,178,0.45); }
    :root[data-theme="dark"] .dd-txt-ink { fill: #f5f5f5; }
    :root[data-theme="dark"] .dd-txt-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-txt-soft { fill: #949eb2; }
    :root[data-theme="dark"] .dd-txt-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-txt-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-wm-ink { fill: rgba(245,245,245,0.06); }
    :root[data-theme="dark"] .dd-wm-accent { fill: rgba(240,138,89,0.10); }
    :root[data-theme="dark"] .dd-line-muted { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-line-soft { stroke: rgba(245,245,245,0.22); }
    :root[data-theme="dark"] .dd-line-accent { stroke: #f08a59; }
    :root[data-theme="dark"] .dd-line-link { stroke: #739fdf; }
    :root[data-theme="dark"] .dd-rule { stroke: rgba(245,245,245,0.12); }
    :root[data-theme="dark"] .dd-marker-muted { fill: #bfc0c0; }
    :root[data-theme="dark"] .dd-marker-accent { fill: #f08a59; }
    :root[data-theme="dark"] .dd-marker-link { fill: #739fdf; }
    :root[data-theme="dark"] .dd-marker-open { stroke: #bfc0c0; }
    :root[data-theme="dark"] .dd-hollow-tri { fill: #2d3142; stroke: #f5f5f5; }
    :root[data-theme="dark"] .dd-filled-dia { fill: #f5f5f5; stroke: #f5f5f5; }

    body {
      margin: 0;
      padding: 20px 24px 18px;
      color: var(--color-ink);
      background: var(--color-paper);
      font-family: var(--font-sans);
    }
    [data-motion-root] {
      width: 100%;
      max-width: 1000px;
      min-width: 0;
      margin: 0 auto;
    }
    .eyebrow {
      margin: 0 0 6px;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      margin: 0 0 16px;
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    svg { display: block; width: 100%; min-width: 960px; }

    .motion-ready [data-motion-item] {
      opacity: .14;
      transform: translateY(6px);
      transform-box: fill-box;
      transform-origin: center;
      transition: opacity var(--motion-step) var(--motion-ease),
                  transform var(--motion-step) var(--motion-ease);
    }
    .motion-ready [data-motion-item].is-visible,
    .motion-ready[data-frame="end"] [data-motion-item],
    .motion-ready[data-frame="static"] [data-motion-item] {
      opacity: 1;
      transform: none;
    }
    .draw-path {
      fill: none;
      stroke: var(--color-accent);
      stroke-width: 2.4;
      stroke-dasharray: 1;
      stroke-dashoffset: 1;
      pointer-events: none;
    }
    .motion-ready .draw-path.is-visible {
      animation: draw-path var(--motion-step) linear forwards;
    }
    @keyframes draw-path { to { stroke-dashoffset: 0; } }

    [data-motion-controls] {
      display: none;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid var(--color-rule);
    }
    .motion-ready [data-motion-controls] { display: flex; }
    [data-motion-controls][hidden] { display: none !important; }
    [data-motion-controls] button {
      min-width: 44px;
      min-height: 44px;
      padding: 6px 11px;
      border: 1px solid var(--color-rule-solid);
      border-radius: 4px;
      color: var(--color-ink);
      background: var(--color-card);
      font: 600 11.5px/1 var(--font-sans);
      cursor: pointer;
    }
    [data-motion-controls] button:hover { border-color: var(--color-accent); }
    [data-motion-controls] button:focus-visible {
      outline: 2px solid var(--color-accent);
      outline-offset: 2px;
    }
    [data-motion-controls] button:disabled { cursor: not-allowed; opacity: .42; }
    .keyboard-help {
      color: var(--color-soft);
      font: 400 10.5px/1.4 var(--font-mono);
      margin-left: 4px;
    }
    [data-motion-status-visible] {
      margin-left: auto;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0,0,0,0);
      white-space: nowrap;
      border: 0;
    }
    noscript p {
      margin: 10px 0 0;
      color: var(--color-muted);
      font: 500 11px/1.4 var(--font-mono);
    }
    html[data-motion="static"] [data-motion-controls],
    html[data-motion="static"] [data-motion-decorative] { display: none !important; }
    html[data-motion="static"] [data-motion-item] {
      opacity: 1 !important;
      transform: none !important;
      animation: none !important;
      transition: none !important;
    }
    html[data-motion="step"] [data-motion-controls],
    html[data-motion="step"] [data-motion-decorative] { display: none !important; }
    html[data-motion="step"] [data-motion-item] {
      animation: none !important;
      transition: none !important;
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: .001ms !important;
        animation-iteration-count: 1 !important;
        scroll-behavior: auto !important;
        transition-duration: .001ms !important;
      }
      [data-motion-item] { opacity: 1 !important; transform: none !important; }
      [data-motion-decorative] { display: none !important; }
      [data-motion-controls] { display: none !important; }
    }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
      [data-motion-controls], [data-motion-decorative] { display: none !important; }
      [data-motion-item] {
        opacity: 1 !important;
        transform: none !important;
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
</head>
<body>
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>Faceted Navigation Crawl-Budget Traps</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 612" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="16-seo-0-0-title 16-seo-0-0-desc">
        <title id="16-seo-0-0-title">Faceted Navigation Crawl-Budget Traps</title>
        <desc id="16-seo-0-0-desc">Architecture diagram for 1. Faceted Navigation Crawl-Budget Traps illustrating relationships across Category Page: /shoes, Filter Depth &amp; Search Demand, Indexable Clean Path SSR + Self-Canonical + In Sitemap, Crawl Budge</desc>
        <defs>
          <pattern id="16-seo-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="16-seo-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="16-seo-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="16-seo-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="16-seo-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#16-seo-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 478,104 V 124 H 482 V 168" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#16-seo-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 449,236 V 248 Q 449,256 441,256 H 376 Q 368,256 368,264 V 316" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-seo-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 507,236 V 264 Q 507,272 515,272 H 604 Q 612,272 612,280 V 316" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-seo-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 616,376 V 388 Q 616,396 608,396 H 496 Q 488,396 488,404 V 440" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-seo-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 478,104 V 124 H 482 V 168"/>
        <rect class="dd-mask" x="358" y="263" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="408" y="272" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HIGH-SEARCH SIN…</text>
        <rect class="dd-mask" x="510" y="253" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="560" y="262" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2+ FILTERS, PRI…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Category Page: /shoes">
          <rect class="dd-mask" x="384" y="48" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="48" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Category Page: /shoes</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Filter Depth &amp; Search Demand">
          <rect class="dd-mask" x="384" y="168" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="168" width="188" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="174" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="412" y="183" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="478" y="206" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Filter Depth &amp; Search</text>
          <text class="dd-txt-ink" x="478" y="221" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Demand</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Indexable Clean Path, Crawl Budget Trap">
          <rect class="dd-mask" x="256" y="316" width="224" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="256" y="316" width="224" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="368" y="342" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Indexable Clean Path</text>
          <text class="dd-txt-muted" x="368" y="360" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SSR + Self-Canonical + In Sitemap</text>
          <rect class="dd-mask" x="520" y="316" width="184" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="520" y="316" width="184" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="612" y="342" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Crawl Budget Trap</text>
          <text class="dd-txt-muted" x="612" y="360" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Millions of Permutations)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 1. Canonical to Base &#x27;/shoes&#x27;">
          <rect class="dd-mask" x="364" y="440" width="232" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="440" width="232" height="88" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="466" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Canonical to Base</text>
          <text class="dd-txt-ink" x="480" y="481" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">&#x27;/shoes&#x27;</text>
          <text class="dd-txt-muted" x="480" y="499" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2. Meta robots &#x27;noindex, follow&#x27; · 3.</text>
          <text class="dd-txt-muted" x="480" y="512" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Trigger via JS button / Disallow in…</text>
        </g>
        <line class="dd-rule" x1="40" y1="560" x2="920" y2="560" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="576" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="588" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="596" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="588" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="596" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="588" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="596" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>4</span> of 4</span>
    </div>
    <p class="sr-only" data-motion-status role="status" aria-live="polite" aria-atomic="true"></p>
    <noscript><p>Animation controls require JavaScript. The complete final diagram is shown above.</p></noscript>
  </main>
  <script data-diagram-controls>
    (() => {
      const params = new URLSearchParams(location.search);
      const staticOverride = params.get('motion') === 'static' || document.documentElement.dataset.motion === 'static';
      const requestedStep = params.get('step');
      const reduce = matchMedia('(prefers-reduced-motion: reduce)');
      document.fonts.ready.then(() => { document.documentElement.dataset.fontsReady = 'true'; });

      document.querySelectorAll('[data-motion-root]').forEach((root) => {
        const count = Number(root.dataset.stepCount);
        const hold = parseFloat(getComputedStyle(root).getPropertyValue('--motion-hold')) || 720;
        const parsedStep = requestedStep !== null && /^\d+$/.test(requestedStep) ? Number(requestedStep) : null;
        const exactStep = params.get('motion') === 'step' && Number.isSafeInteger(parsedStep) && parsedStep >= 0 && parsedStep <= count ? parsedStep : null;
        const items = [...root.querySelectorAll('[data-motion-item]')];
        const labels = Array.from({ length: count + 1 }, (_, index) => index === 0
          ? 'Ready'
          : items.filter((item) => !item.hasAttribute('data-motion-decorative') && Number(item.dataset.step) === index)
              .map((item) => item.getAttribute('aria-label')).join('; '));
        const controls = root.querySelector('[data-motion-controls]');
        const status = root.querySelector('[data-motion-status]');
        const visibleStep = root.querySelector('[data-motion-step-label]');
        let step = count;
        let timer = 0;
        let playing = false;
        let stepBeforeReduce = 0;
        let resumeAfterReduce = root.dataset.motionMode === 'reveal';

        const buttons = (action) => controls.querySelector(`[data-motion-action="${action}"]`);
        const clearClock = () => { window.clearTimeout(timer); timer = 0; };
        const announce = () => { status.textContent = `Step ${step} of ${count}: ${labels[step] || 'Complete'}`; };
        const setControlsAvailable = (available) => {
          controls.hidden = !available;
          controls.setAttribute('aria-hidden', String(!available));
          controls.dataset.playbackDisabled = String(!available);
          controls.querySelectorAll('button').forEach((control) => { control.disabled = !available; });
        };

        function render(next, userInitiated = false) {
          step = Math.max(0, Math.min(count, next));
          root.dataset.stepCurrent = String(step);
          root.dataset.frame = step === count ? 'end' : step === 0 ? 'start' : 'step';
          items.forEach((item) => {
            const itemStep = Number(item.dataset.step);
            item.classList.toggle('is-visible', itemStep <= step);
            item.classList.toggle('is-current', itemStep === step);
          });
          if (visibleStep) visibleStep.textContent = String(step);
          const unavailable = controls.dataset.playbackDisabled === 'true';
          buttons('prev').disabled = unavailable || step === 0;
          buttons('next').disabled = unavailable || step === count;
          if (userInitiated) announce();
        }

        function pause(userInitiated = false) {
          clearClock();
          playing = false;
          root.classList.remove('is-playing');
          buttons('play').setAttribute('aria-pressed', 'false');
          buttons('pause').setAttribute('aria-pressed', 'true');
          if (userInitiated) status.textContent = `Paused at step ${step} of ${count}`;
        }

        function finish() {
          pause(false);
          root.dataset.frame = 'end';
          status.textContent = `Complete · step ${count} of ${count}`;
        }

        function tick() {
          if (!playing) return;
          if (step >= count) { finish(); return; }
          render(step + 1, false);
          if (step >= count) { finish(); return; }
          timer = window.setTimeout(tick, hold);
        }

        function play(fromStart = false, userInitiated = false) {
          clearClock();
          if (fromStart || step >= count) render(0, userInitiated);
          playing = true;
          root.classList.add('is-playing');
          buttons('play').setAttribute('aria-pressed', 'true');
          buttons('pause').setAttribute('aria-pressed', 'false');
          timer = window.setTimeout(tick, hold);
        }

        controls.addEventListener('click', (event) => {
          const button = event.target.closest('[data-motion-action]');
          if (!button) return;
          const action = button.dataset.motionAction;
          if (action === 'play') play(false, true);
          if (action === 'pause') pause(true);
          if (action === 'replay') play(true, true);
          if (action === 'prev') { pause(false); render(step - 1, true); }
          if (action === 'next') { pause(false); render(step + 1, true); }
        });

        root.addEventListener('keydown', (event) => {
          if (event.target.matches('input, textarea, select, a[href]')) return;
          const keys = { ArrowLeft: step - 1, ArrowRight: step + 1, Home: 0, End: count };
          if (event.code === 'Space' && !event.target.closest('button')) {
            event.preventDefault();
            playing ? pause(true) : play(false, true);
            return;
          }
          if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 'r') {
            event.preventDefault();
            play(true, true);
            return;
          }
          if (!(event.key in keys)) return;
          event.preventDefault();
          pause(false);
          render(keys[event.key], true);
        });

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden' && playing) pause(false);
        });
        reduce.addEventListener('change', (event) => {
          if (event.matches && root.dataset.motionState !== 'reduced') {
            stepBeforeReduce = step;
            resumeAfterReduce = playing;
          }
          pause(false);
          if (event.matches) {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'reduced';
            status.textContent = 'Reduced motion · complete static frame · playback controls unavailable';
          } else if (staticOverride || root.dataset.motionMode === 'none') {
            setControlsAvailable(false);
            render(count, false);
            root.dataset.frame = 'static';
            root.dataset.motionState = 'static';
            status.textContent = 'Static frame · complete diagram · playback controls unavailable';
          } else {
            delete root.dataset.motionState;
            if (exactStep !== null) {
              setControlsAvailable(false);
              render(exactStep, false);
              root.dataset.frame = 'step';
              root.dataset.motionState = 'test';
              status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
            } else {
              setControlsAvailable(true);
              render(stepBeforeReduce, false);
              status.textContent = `Ready · step ${step} of ${count}`;
              if (resumeAfterReduce && root.dataset.motionMode === 'reveal') {
                play(false, false);
              }
            }
            resumeAfterReduce = false;
          }
        });

        if (staticOverride) {
          document.documentElement.dataset.motion = 'static';
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = 'static';
          status.textContent = 'Static frame · complete diagram · playback controls unavailable';
        } else if (reduce.matches || root.dataset.motionMode === 'none') {
          pause(false);
          setControlsAvailable(false);
          render(count, false);
          root.dataset.frame = 'static';
          root.dataset.motionState = reduce.matches ? 'reduced' : 'static';
          status.textContent = reduce.matches
            ? 'Reduced motion · complete static frame · playback controls unavailable'
            : 'Static frame · complete diagram · playback controls unavailable';
        } else if (exactStep !== null) {
          document.documentElement.dataset.motion = 'step';
          pause(false);
          setControlsAvailable(false);
          render(exactStep, false);
          root.dataset.frame = 'step';
          root.dataset.motionState = 'test';
          status.textContent = `Test frame · step ${step} of ${count} · playback controls unavailable`;
        } else if (root.dataset.motionMode === 'reveal') {
          setControlsAvailable(true);
          render(0, false);
          play(false, false);
        } else {
          pause(false);
          setControlsAvailable(true);
          render(0, false);
          status.textContent = `Ready · step 0 of ${count}`;
        }
        root.classList.add('motion-ready');
      });
    })();
  </script>
</body>
</html>
```

**Production Defense Strategy:**
1. **Promote high-intent single facets to clean paths**: Allow indexation only for curated 1-level facets with real search volume (e.g., `/shoes/running` or `/shoes/nike`).
2. **Block multi-facet and sort combinations**: Whenever 2+ filters, price ranges, or `sort=` parameters are active:
   - Point `<link rel="canonical" href="https://example.com/shoes">` back to the clean parent category.
   - Add `<meta name="robots" content="noindex, follow">` or block non-SEO query parameters (`*?sort=*`, `*?price_min=*`) in `robots.txt` so crawlers never fetch them in the first place.
   - Enforce deterministic alphabetical parameter ordering in URL builders so `?b=2&a=1` is never generated.
   - Render purely interactive filter controls (like sort dropdowns or multi-select checkboxes) as `<button>` elements updating URL state via `history.pushState` rather than `<a href>` tags that bots blindly follow.

### 2. Soft-404s in SPAs & Streaming SSR Status Codes

A **Soft 404** occurs when a URL does not exist (deleted product, expired job listing, typo URL), the page displays a human-friendly *"Sorry, product not found"* message, **but the server responds with HTTP `200 OK`**.

Why does this happen constantly in modern web stacks?
1. **Client-Side SPAs (`index.html` catch-all)**: S3/CloudFront or Nginx is configured to rewrite all unknown routes (`/* -> /index.html` with status `200`) so React Router can handle routing in the browser. When Googlebot requests `/products/deleted-item-999`, it receives `HTTP 200 OK`, executes JS, sees thin "Not Found" text, flags a Soft-404 in Google Search Console, and wastes crawl budget re-crawling dead URLs.
2. **React 18/19 Streaming SSR (`renderToPipeableStream`)**: In streaming SSR, the server flushes the HTTP response headers (`HTTP 200 OK`) and `<head>` shell **immediately** while `<Suspense>` boundaries await database queries. If a nested async server component later discovers the product doesn't exist and throws `notFound()`, **the `200 OK` HTTP status code has already been sent over the TCP socket and cannot be changed to `404`!**

**Best Practice:**
- **Await primary entity existence before streaming**: In Next.js App Router (`generateMetadata` or top of the page Server Component before `<Suspense>`), verify the primary resource exists and call `notFound()` **before** the shell flushes so the server sends a real HTTP `404 Not Found` (or `410 Gone` for permanently removed items).
- **Dynamic `<meta name="robots" content="noindex">`**: If an error occurs inside a streamed boundary after headers are sent, inject `<meta name="robots" content="noindex">` into the DOM stream so Googlebot knows not to index the broken page.
- **Zero-result search pages**: Internal search result pages with 0 matches (`/search?q=asdfghjkl`) are also treated as Soft-404s by Google—always add `noindex` when `results.length === 0`.

### 3. International `hreflang` Reciprocity & Geo-IP Redirect Mistakes

Expanding a site into multiple languages or countries (`example.com/en/`, `example.com/de/`, `example.com/fr/`) often leads to two devastating SEO mistakes that de-index international pages overnight:

#### Mistake A: Automatic Geo-IP Redirects Block Googlebot

Product managers frequently ask developers: *"If a user visits from a US IP address, automatically `302` redirect them to `/en/`."*
- **Why this destroys SEO:** Googlebot crawls the web primarily from **US IP addresses** (Mountain View / US data centers). If your middleware auto-redirects all US IPs to `/en/`, then every time Googlebot tries to crawl `/de/pricing` or `/fr/pricing`, your server forces it back to `/en/pricing`! Googlebot can never see your German, French, or Japanese pages, and de-indexes all of them.
- **Fix:** **Never force auto-redirects based on IP or `Accept-Language` on indexable public URLs.** Instead, serve the exact URL requested (`/de/pricing`), and display a non-intrusive dismissible banner (*"It looks like you're in the United States. Switch to English?"*).

#### Mistake B: Missing `hreflang` Reciprocity (Return Tags)

`hreflang` annotations tell Google which regional or language URL corresponds to the current page so US searchers see `/en-us/` (in USD) while UK searchers see `/en-gb/` (in GBP) without duplicate-content penalties. However, Google enforces a strict **bidirectional reciprocity rule**:
- If Page A (`/en/`) links to Page B (`/de/`) via `hreflang="de"`, then Page B (`/de/`) **must** link back to Page A (`/en/`) via `hreflang="en"`. If Page B omits the return link, **Google silently ignores the `hreflang` tag entirely.**
- Every page must also include a **self-referencing `hreflang`** tag and an **`x-default`** tag for unmatched locales:

```html
<!-- Inside <head> of https://example.com/de/pricing -->
<link rel="canonical" href="https://example.com/de/pricing" />
<link rel="alternate" hreflang="en" href="https://example.com/en/pricing" />
<link rel="alternate" hreflang="de" href="https://example.com/de/pricing" />
<link rel="alternate" hreflang="zh-Hans" href="https://example.com/zh/pricing" />
<link rel="alternate" hreflang="x-default" href="https://example.com/en/pricing" />
```

Notice that `canonical` on the German page points to **itself** (`/de/pricing`), **never** to `/en/pricing`—pointing `/de/pricing`'s canonical to `/en/pricing` tells Google that the German page is a duplicate that should be de-indexed!

## Quick Reference

| SEO Factor          | Developer Action                                                                 |
| ------------------- | -------------------------------------------------------------------------------- |
| Page title          | Unique `<title>` per page, 50-60 chars, includes target keyword                  |
| Meta description    | Unique `<meta description>` per page, 150-160 chars                              |
| Headings            | One `<h1>` per page, logical hierarchy                                           |
| URLs                | Clean, descriptive, lowercase (`/blog/seo-guide` not `/page?id=123`)             |
| Faceted filters     | Canonical to base category + `noindex` on 2+ filters or sort query params        |
| Images              | Compressed, lazy-loaded (except LCP hero image), with descriptive `alt` text     |
| Performance         | LCP < 2.5s, INP < 200ms, CLS < 0.1                                               |
| Mobile              | Responsive design, readable text, tappable buttons                               |
| Rendering & 404s    | SSR/SSG; verify resource existence before streaming headers to return real `404` |
| Sitemap             | Auto-generated XML sitemap (only `200 OK` canonical URLs), submitted to GSC      |
| Redirects           | 301 for permanent URL changes; never Geo-IP auto-redirect crawlers               |
| Structured data     | JSON-LD schema markup for products, articles, FAQs                               |
| Canonical & i18n    | Self-referencing `<link rel="canonical">` + reciprocal `hreflang` + `x-default`  |
