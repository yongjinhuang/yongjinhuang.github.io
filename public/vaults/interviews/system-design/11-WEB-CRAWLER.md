# Design a Web Crawler

A web crawler (also called a spider or bot) systematically browses the World Wide Web to
discover and download web pages. It is a foundational component of search engines, data
mining pipelines, and web archiving systems.

---

## 1. Requirements Clarification

### Functional Requirements

| Requirement              | Description                                                  |
| ------------------------ | ------------------------------------------------------------ |
| Crawl web pages          | Download HTML content from billions of URLs                  |
| Store content            | Persist raw HTML and parsed content for downstream consumers |
| Extract links            | Parse downloaded pages and discover new URLs                 |
| Detect duplicate URLs    | Avoid re-crawling the same URL                               |
| Detect duplicate content | Identify near-duplicate pages (mirrors, syndication)         |
| Respect robots.txt       | Honor crawl rules declared by site owners                    |
| Handle content types     | Process HTML, PDF, images, and other media                   |
| Incremental crawling     | Re-crawl pages based on change frequency                     |
| URL normalization        | Canonicalize URLs to avoid redundant fetches                 |

### Non-Functional Requirements

| Requirement     | Target                                                         |
| --------------- | -------------------------------------------------------------- |
| Scalability     | 1 billion pages per month                                      |
| Politeness      | Respect per-domain rate limits, crawl-delay, robots.txt        |
| Robustness      | Handle spider traps, malformed HTML, timeouts, server errors   |
| Extensibility   | Plugin architecture for new content types and extraction logic |
| Freshness       | Re-crawl important pages within hours of change                |
| Fault tolerance | No single point of failure; resume after crashes               |

### Scale Estimation

```
Target:           1,000,000,000 pages / month
Days per month:   30
Pages per day:    1B / 30 = ~33,333,333 pages/day
Pages per second: 33.3M / 86,400 = ~386 pages/sec

Average page size:       500 KB (HTML + embedded resources)
Raw storage per month:   1B * 500 KB = 500 TB / month
Raw storage per year:    500 TB * 12 = 6 PB / year

Bandwidth required:      386 pages/sec * 500 KB = ~193 MB/sec = ~1.54 Gbps

DNS lookups per second:  ~386 (cached reduces to ~40/sec with 90% hit rate)

Metadata per URL:        ~500 bytes (URL, status, timestamps, priority)
URL metadata storage:    1B * 500 bytes = 500 GB / month
```

### Back-of-Envelope Summary

```
+-----------------------------+-------------------+
| Metric                      | Value             |
+-----------------------------+-------------------+
| Pages per second            | ~400              |
| Bandwidth                   | ~1.5 Gbps        |
| Raw storage per month       | 500 TB            |
| URL metadata per month      | 500 GB            |
| DNS lookups per second      | ~400 (pre-cache)  |
| Crawler instances needed    | 50-100            |
| Avg crawl latency per page  | ~2-3 seconds      |
+-----------------------------+-------------------+
```

With ~400 pages/sec and each fetch taking ~2 seconds, we need at least 800 concurrent
connections spread across multiple crawler machines to sustain throughput.

---

## 2. High-Level Architecture

```html preview title="High-Level Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>High-Level Architecture</title>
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
      --motion-total: 4480ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1304" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-web-crawler-0-0-title 11-web-crawler-0-0-desc">
        <title id="11-web-crawler-0-0-title">High-Level Architecture</title>
        <desc id="11-web-crawler-0-0-desc">Architecture diagram for 2. High-Level Architecture illustrating relationships across Seed URLs, URL Frontier (Priority Queue + Politeness), Robots.txt Cache (per domain), DNS Resolver Cache and 9 related components.</desc>
        <defs>
          <pattern id="11-web-crawler-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="11-web-crawler-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="11-web-crawler-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="11-web-crawler-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="11-web-crawler-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#11-web-crawler-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 488,104 V 116 Q 488,124 496,124 H 511 Q 519,124 519,132 V 184" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#11-web-crawler-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 461,244 V 256 Q 461,264 453,264 H 392 Q 384,264 384,272 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 523,244 V 272 Q 523,280 531,280 H 576 Q 584,280 584,288 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 388,384 V 396 Q 388,404 396,404 H 457 Q 465,404 465,412 V 464" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 588,380 V 412 Q 588,420 580,420 H 539 Q 531,420 531,428 V 464" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 494,524 V 539 Q 494,544 489,544 H 489 Q 484,544 484,549 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 451,648 V 660 Q 451,668 443,668 H 400 Q 392,668 392,676 V 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 369,796 V 808 Q 369,816 361,816 H 320 Q 312,816 312,824 V 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 415,796 V 824 Q 415,832 423,832 H 472 Q 480,832 480,840 V 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 509,648 V 676 Q 509,684 517,684 H 586 Q 594,684 594,692 V 732" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 578,792 V 840 Q 578,848 586,848 H 658 Q 666,848 666,856 V 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 670,952 V 964 Q 670,972 662,972 H 523 Q 515,972 515,980 V 1032" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 498,1100 V 1112 Q 498,1120 490,1120 H 484 Q 476,1120 476,1128 V 1164" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 469,1032 V 996 Q 469,988 461,988 H 232 Q 224,988 224,980 V 148 Q 224,140 232,140 H 449 Q 457,140 457,148 V 184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path data-motion-item data-step="1" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 488,104 V 116 Q 488,124 496,124 H 511 Q 519,124 519,132 V 184"/>
        <rect class="dd-mask" x="320" y="848" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="336" y="857" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="436" y="813" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="448" y="822" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="484" y="1136" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="500" y="1145" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="232" y="558" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="244" y="567" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Seed URLs, URL Frontier">
          <rect class="dd-mask" x="420" y="48" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="420" y="48" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Seed URLs</text>
          <rect class="dd-mask" x="388" y="184" width="200" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="388" y="184" width="200" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="210" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">URL Frontier</text>
          <text class="dd-txt-muted" x="488" y="228" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Priority Queue + Politeness)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Robots.txt Cache, DNS Resolver Cache">
          <rect class="dd-mask" x="308" y="324" width="152" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="308" y="324" width="152" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="384" y="350" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Robots.txt Cache</text>
          <text class="dd-txt-muted" x="384" y="368" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(per domain)</text>
          <rect class="dd-mask" x="500" y="324" width="168" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="500" y="324" width="168" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="584" y="356" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DNS Resolver Cache</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: HTML Downloader">
          <rect class="dd-mask" x="384" y="464" width="212" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="384" y="464" width="212" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="490" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HTML Downloader</text>
          <text class="dd-txt-muted" x="490" y="508" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(HTTP client + retry + timeout)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Content Parser">
          <rect class="dd-mask" x="396" y="588" width="184" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="588" width="184" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="614" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content Parser</text>
          <text class="dd-txt-muted" x="488" y="632" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(HTML parse, link extract)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Content Seen?, URL Extractor">
          <rect class="dd-mask" x="316" y="728" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="316" y="728" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="324" y="734" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="344" y="743" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="392" y="765" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content Seen?</text>
          <text class="dd-txt-muted" x="392" y="783" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(SimHash / MinHash)</text>
          <rect class="dd-mask" x="508" y="732" width="156" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="732" width="156" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="586" y="758" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">URL Extractor</text>
          <text class="dd-txt-muted" x="586" y="776" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(normalize + extract)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Discard, Content Store, URL Filter">
          <rect class="dd-mask" x="244" y="892" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="244" y="892" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="312" y="924" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Discard</text>
          <rect class="dd-mask" x="420" y="892" width="136" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="420" y="892" width="136" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="918" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content Store</text>
          <text class="dd-txt-muted" x="488" y="936" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(S3 / HDFS)</text>
          <rect class="dd-mask" x="596" y="892" width="140" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="892" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="666" y="918" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">URL Filter</text>
          <text class="dd-txt-muted" x="666" y="936" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(blacklist, scope)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: URL Seen?">
          <rect class="dd-mask" x="412" y="1032" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="1032" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="1038" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="440" y="1047" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="488" y="1069" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">URL Seen?</text>
          <text class="dd-txt-muted" x="488" y="1087" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Bloom Filter)</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Discard">
          <rect class="dd-mask" x="420" y="1164" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="420" y="1164" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="1196" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Discard</text>
        </g>
        <line class="dd-rule" x1="40" y1="1252" x2="920" y2="1252" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1268" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1280" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1288" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1280" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1288" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1280" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1288" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-input" x="385" y="1280" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1288" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>8</span> of 8</span>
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

### Data Flow Summary

```
1. Seed URLs initialize the URL Frontier
2. Frontier selects next URL (respecting priority + politeness)
3. Check robots.txt cache for crawl permission
4. Resolve domain via DNS cache
5. Download page via HTTP client
6. Parse HTML content and extract links
7. Check content for near-duplicates (SimHash)
8. Store unique content to blob storage
9. Normalize extracted URLs
10. Filter URLs (scope, blacklist)
11. Check URL deduplication (Bloom filter)
12. Enqueue new URLs back to Frontier
13. Repeat
```

---

## 3. Core Components Deep Dive

### 3.1 Seed URLs

Seed URLs bootstrap the crawl. The choice of seeds dramatically affects coverage and
efficiency.

**Domain-Based Seeds:**

```
- Top sites from Alexa/Similarweb rankings (top 10K domains)
- Country-specific top domains (.uk, .de, .jp)
- Known high-quality directories (DMOZ, Wikipedia)
```

**Topic-Based Seeds:**

```
- Curated lists per vertical (news, e-commerce, academic)
- Sitemaps from major sites (sitemap.xml)
- Feeds from content aggregators (RSS, Atom)
```

**Seed Selection Strategy:**

```python
def generate_seeds():
    seeds = []

    # Tier 1: Major hubs with high outlink density
    seeds.extend(load_top_sites(count=10000))

    # Tier 2: Country-specific entry points
    for country_tld in ['.uk', '.de', '.fr', '.jp', '.cn', '.br']:
        seeds.extend(load_top_sites_for_tld(country_tld, count=1000))

    # Tier 3: Topic-specific entry points
    for topic in ['news', 'academic', 'ecommerce', 'government']:
        seeds.extend(load_topic_seeds(topic, count=500))

    # Tier 4: Known sitemaps
    seeds.extend(load_sitemap_urls())

    # Deduplicate and assign initial priorities
    return deduplicate_and_prioritize(seeds)
```

**Prioritization of Starting Points:**

| Tier | Source              | Priority | Rationale                       |
| ---- | ------------------- | -------- | ------------------------------- |
| 1    | Top 10K domains     | Highest  | Maximum outlink coverage        |
| 2    | Country TLD leaders | High     | Geographic coverage             |
| 3    | Topic verticals     | Medium   | Domain-specific depth           |
| 4    | Sitemaps            | Medium   | Direct URL discovery            |
| 5    | Re-crawl backlog    | Variable | Based on freshness requirements |

---

### 3.2 URL Frontier

The URL Frontier is the most critical component. It determines which URL to crawl next
while balancing two competing concerns: **priority** (crawl important pages first) and
**politeness** (do not overwhelm any single host).

#### Architecture

```html preview title="Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture</title>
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
      --motion-total: 3920ms;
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
      max-width: 1136px;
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
    svg { display: block; width: 100%; min-width: 1136px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1136 1176" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-web-crawler-1-1-title 11-web-crawler-1-1-desc">
        <title id="11-web-crawler-1-1-title">Architecture</title>
        <desc id="11-web-crawler-1-1-desc">Architecture diagram for Architecture illustrating relationships across Incoming URLs, Prioritizer (PageRank, freshness, depth), Priority Queue P1 (High), Priority Queue P2 (Medium) and 9 related components.</desc>
        <defs>
          <pattern id="11-web-crawler-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="11-web-crawler-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="11-web-crawler-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="11-web-crawler-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="11-web-crawler-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#11-web-crawler-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 568,112 V 129 Q 568,132 571,132 H 571 Q 574,132 574,135 V 176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 532,244 V 256 Q 532,264 524,264 H 322 Q 314,264 314,272 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 578,244 V 273 Q 578,280 571,280 H 571 Q 564,280 564,287 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 624,244 V 288 Q 624,296 632,296 H 818 Q 826,296 826,304 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 318,404 V 416 Q 318,424 326,424 H 502 Q 510,424 510,432 V 500" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 582,404 V 432 Q 582,440 574,440 H 568 Q 560,440 560,448 V 500" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 830,404 V 448 Q 830,456 822,456 H 618 Q 610,456 610,464 V 500" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 570,568 V 581 Q 570,588 563,588 H 563 Q 556,588 556,595 V 632" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#11-web-crawler-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 511,700 V 712 Q 511,720 503,720 H 160 Q 152,720 152,728 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 539,700 V 728 Q 539,736 531,736 H 376 Q 368,736 368,744 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 568,700 V 744 Q 568,752 576,752 H 580 Q 588,752 588,760 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 597,700 V 760 Q 597,768 605,768 H 784 Q 792,768 792,776 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 625,700 V 776 Q 625,784 633,784 H 786 a 6,6 0 0,1 12,0 H 984 Q 992,784 992,792 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 156,896 V 908 Q 156,916 164,916 H 508 Q 516,916 516,924 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 372,896 V 924 Q 372,932 380,932 H 510 a 6,6 0 0,1 12,0 H 534 Q 542,932 542,940 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 591,896 V 940 Q 591,948 583,948 H 576 Q 568,948 568,956 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 796,896 V 956 Q 796,964 788,964 H 602 Q 594,964 594,972 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 996,896 V 972 Q 996,980 988,980 H 628 Q 620,980 620,988 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 570,568 V 581 Q 570,588 563,588 H 563 Q 556,588 556,595 V 632"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Incoming URLs">
          <rect class="dd-mask" x="492" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="492" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="500" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="514" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="568" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Incoming URLs</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Prioritizer">
          <rect class="dd-mask" x="472" y="176" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="176" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="480" y="182" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="494" y="191" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="570" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Prioritizer</text>
          <text class="dd-txt-muted" x="570" y="231" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(PageRank, freshness, depth)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Priority Queue P1 (High), Priority Queue P2 (Medium), Priority Queue P3">
          <rect class="dd-mask" x="208" y="340" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="208" y="340" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="216" y="346" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="234" y="355" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="314" y="383" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Priority Queue P1 (High)</text>
          <rect class="dd-mask" x="460" y="340" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="460" y="340" width="224" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="468" y="346" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="486" y="355" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="572" y="383" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Priority Queue P2 (Medium)</text>
          <rect class="dd-mask" x="724" y="340" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="724" y="340" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="732" y="346" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="750" y="355" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="826" y="383" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Priority Queue P3 (Low)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Front Queue Selector">
          <rect class="dd-mask" x="464" y="500" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="464" y="500" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="472" y="506" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="490" y="515" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="570" y="537" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Front Queue Selector</text>
          <text class="dd-txt-muted" x="570" y="555" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Weighted random / Round robin)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Politeness Router">
          <rect class="dd-mask" x="476" y="632" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="476" y="632" width="184" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="484" y="638" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="502" y="647" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="568" y="669" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Politeness Router</text>
          <text class="dd-txt-muted" x="568" y="687" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Assign URL to host queue)</text>
          <text class="dd-wm-accent" x="652" y="694" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Host Queue: cnn.com, Host Queue: bbc.com, Host Queue: nyt.com">
          <rect class="dd-mask" x="64" y="828" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="828" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="72" y="834" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="90" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="152" y="865" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Host Queue: cnn.com</text>
          <text class="dd-txt-muted" x="152" y="883" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Timer: 1s delay)</text>
          <rect class="dd-mask" x="280" y="828" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="828" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="288" y="834" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="306" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="368" y="865" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Host Queue: bbc.com</text>
          <text class="dd-txt-muted" x="368" y="883" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Timer: 2s delay)</text>
          <rect class="dd-mask" x="496" y="828" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="828" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="834" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="584" y="865" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Host Queue: nyt.com</text>
          <text class="dd-txt-muted" x="584" y="883" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Timer: 1s delay)</text>
          <rect class="dd-mask" x="712" y="828" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="712" y="828" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="720" y="834" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="738" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="792" y="865" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Host Queue: *.edu</text>
          <text class="dd-txt-muted" x="792" y="883" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Timer: 3s delay)</text>
          <rect class="dd-mask" x="912" y="828" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="912" y="828" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="920" y="834" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="938" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="992" y="865" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Host Queue: *.gov</text>
          <text class="dd-txt-muted" x="992" y="883" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Timer: 1s delay)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Worker Thread Pool">
          <rect class="dd-mask" x="484" y="1024" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="484" y="1024" width="168" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="492" y="1030" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="508" y="1039" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="568" y="1061" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Worker Thread Pool</text>
          <text class="dd-txt-muted" x="568" y="1079" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(HTML Downloaders)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1124" x2="1096" y2="1124" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1140" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1152" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1160" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1152" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1160" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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

#### Politeness Queue Implementation

```python
class PolitenessQueue:
    """Per-host FIFO queue with rate limiting."""

    def __init__(self, host, crawl_delay=1.0):
        self.host = host
        self.crawl_delay = crawl_delay   # seconds between requests
        self.queue = deque()
        self.last_access_time = 0

    def enqueue(self, url_entry):
        self.queue.append(url_entry)

    def can_dequeue(self):
        now = time.time()
        return (
            len(self.queue) > 0
            and (now - self.last_access_time) >= self.crawl_delay
        )

    def dequeue(self):
        if not self.can_dequeue():
            return None
        self.last_access_time = time.time()
        return self.queue.popleft()

    def size(self):
        return len(self.queue)
```

#### Priority Calculation

```python
def calculate_priority(url, metadata):
    """
    Compute crawl priority score (0-100, higher = more important).
    """
    score = 0.0

    # Factor 1: Domain authority (0-30 points)
    domain_rank = get_domain_rank(url)  # e.g., from Alexa
    if domain_rank <= 1000:
        score += 30
    elif domain_rank <= 10000:
        score += 20
    elif domain_rank <= 100000:
        score += 10

    # Factor 2: PageRank from link graph (0-25 points)
    pagerank = get_pagerank(url)
    score += min(pagerank * 25, 25)

    # Factor 3: Freshness need (0-25 points)
    if metadata.last_crawled is not None:
        hours_since_crawl = hours_since(metadata.last_crawled)
        change_rate = metadata.estimated_change_rate  # changes per day
        staleness = hours_since_crawl * change_rate / 24.0
        score += min(staleness * 10, 25)
    else:
        score += 25  # never crawled = high priority

    # Factor 4: Crawl depth (0-20 points, prefer shallow)
    depth = metadata.depth
    score += max(0, 20 - depth * 2)

    return min(score, 100)
```

#### Frontier Persistence

The frontier must survive process restarts. Two common approaches:

```
Option A: Disk-backed queues (RocksDB / LevelDB)
  - Fast sequential writes
  - Survives crashes
  - Single-machine frontier

Option B: Distributed message queue (Kafka / RabbitMQ)
  - Multiple frontier partitions
  - Distributed crawlers consume from topics
  - Built-in persistence and replay
```

---

### 3.3 HTML Downloader

The downloader is responsible for fetching web pages over HTTP/HTTPS.

#### Core Implementation

```python
class HTMLDownloader:
    def __init__(self, config):
        self.timeout = config.get('timeout', 30)         # seconds
        self.max_retries = config.get('max_retries', 3)
        self.max_page_size = config.get('max_page_size', 10 * 1024 * 1024)  # 10MB
        self.user_agent = config.get('user_agent', 'MyCrawler/1.0')
        self.session = self._create_session()
        self.robots_cache = RobotsTxtCache()
        self.dns_cache = DNSCache()

    def _create_session(self):
        session = requests.Session()
        session.headers.update({
            'User-Agent': self.user_agent,
            'Accept': 'text/html,application/xhtml+xml',
            'Accept-Language': 'en-US,en;q=0.9',
            'Accept-Encoding': 'gzip, deflate',
        })
        return session

    def download(self, url):
        # Step 1: Check robots.txt permission
        if not self.robots_cache.is_allowed(url, self.user_agent):
            return DownloadResult(url=url, status='ROBOTS_BLOCKED')

        # Step 2: Resolve DNS (cached)
        try:
            ip = self.dns_cache.resolve(get_host(url))
        except DNSError:
            return DownloadResult(url=url, status='DNS_FAILED')

        # Step 3: Download with retry
        for attempt in range(self.max_retries):
            try:
                response = self.session.get(
                    url,
                    timeout=self.timeout,
                    stream=True,
                    allow_redirects=True
                )

                # Check content length before downloading body
                content_length = int(
                    response.headers.get('Content-Length', 0)
                )
                if content_length > self.max_page_size:
                    return DownloadResult(
                        url=url, status='TOO_LARGE'
                    )

                # Read content with size limit
                content = self._read_with_limit(response)

                return DownloadResult(
                    url=url,
                    final_url=response.url,
                    status_code=response.status_code,
                    content=content,
                    content_type=response.headers.get('Content-Type'),
                    headers=dict(response.headers),
                    status='SUCCESS'
                )

            except requests.Timeout:
                if attempt == self.max_retries - 1:
                    return DownloadResult(url=url, status='TIMEOUT')
            except requests.ConnectionError:
                if attempt == self.max_retries - 1:
                    return DownloadResult(url=url, status='CONN_ERROR')

            # Exponential backoff between retries
            time.sleep(2 ** attempt)

    def _read_with_limit(self, response):
        chunks = []
        total = 0
        for chunk in response.iter_content(chunk_size=8192):
            total += len(chunk)
            if total > self.max_page_size:
                raise ContentTooLargeError()
            chunks.append(chunk)
        return b''.join(chunks)
```

#### Robots.txt Parsing and Caching

```python
class RobotsTxtCache:
    def __init__(self, ttl=86400):   # 24-hour cache
        self.cache = {}              # domain -> (RobotFileParser, expiry)
        self.ttl = ttl

    def is_allowed(self, url, user_agent):
        domain = get_domain(url)

        # Check cache
        if domain in self.cache:
            parser, expiry = self.cache[domain]
            if time.time() < expiry:
                return parser.can_fetch(user_agent, url)

        # Fetch and parse robots.txt
        robots_url = f"https://{domain}/robots.txt"
        try:
            resp = requests.get(robots_url, timeout=10)
            parser = RobotFileParser()
            parser.parse(resp.text.splitlines())
        except Exception:
            # If robots.txt unreachable, assume allowed
            parser = RobotFileParser()
            parser.allow_all = True

        self.cache[domain] = (parser, time.time() + self.ttl)
        return parser.can_fetch(user_agent, url)

    def get_crawl_delay(self, domain, user_agent):
        if domain in self.cache:
            parser, _ = self.cache[domain]
            delay = parser.crawl_delay(user_agent)
            return delay if delay else 1.0
        return 1.0
```

#### DNS Resolution Caching

```python
class DNSCache:
    """
    Local DNS cache to reduce DNS lookup latency.
    DNS lookups can take 10-200ms; caching reduces this to <1ms.
    """

    def __init__(self, ttl=3600, max_size=100000):
        self.cache = LRUCache(max_size)
        self.ttl = ttl

    def resolve(self, hostname):
        cached = self.cache.get(hostname)
        if cached and time.time() < cached['expiry']:
            return cached['ip']

        # Perform actual DNS lookup
        ip = socket.gethostbyname(hostname)
        self.cache.put(hostname, {
            'ip': ip,
            'expiry': time.time() + self.ttl
        })
        return ip
```

#### Redirect Handling

```
HTTP redirects can form chains. The downloader must:
1. Follow redirects up to a maximum depth (e.g., 10)
2. Record the final URL after all redirects
3. Treat the final URL as the canonical URL
4. Detect redirect loops

Common redirect patterns:
  http://example.com  ->  https://example.com       (protocol upgrade)
  https://example.com ->  https://www.example.com   (www canonicalization)
  https://example.com/old -> https://example.com/new (content moved)
```

---

### 3.4 Content Parser

The content parser extracts useful information from downloaded pages.

```python
class ContentParser:
    def __init__(self):
        self.html_parser = HTMLParser()
        self.link_extractor = LinkExtractor()
        self.content_extractor = ContentExtractor()

    def parse(self, download_result):
        content_type = download_result.content_type or ''

        if 'text/html' in content_type:
            return self._parse_html(download_result)
        elif 'application/pdf' in content_type:
            return self._parse_pdf(download_result)
        elif content_type.startswith('image/'):
            return self._parse_image(download_result)
        else:
            return ParseResult(
                url=download_result.url,
                content_type='unknown',
                links=[]
            )

    def _parse_html(self, result):
        soup = BeautifulSoup(result.content, 'lxml')

        # Extract text content
        text = self.content_extractor.extract_text(soup)

        # Extract metadata
        title = self._extract_title(soup)
        meta_desc = self._extract_meta(soup, 'description')
        canonical = self._extract_canonical(soup)

        # Extract all links
        links = self.link_extractor.extract(
            soup, base_url=result.final_url
        )

        return ParseResult(
            url=result.url,
            final_url=result.final_url,
            content_type='text/html',
            title=title,
            description=meta_desc,
            text_content=text,
            canonical_url=canonical,
            links=links,
            raw_html=result.content
        )

    def _extract_title(self, soup):
        tag = soup.find('title')
        return tag.get_text(strip=True) if tag else None

    def _extract_meta(self, soup, name):
        tag = soup.find('meta', attrs={'name': name})
        return tag.get('content', '') if tag else None

    def _extract_canonical(self, soup):
        tag = soup.find('link', attrs={'rel': 'canonical'})
        return tag.get('href') if tag else None
```

#### Link Extraction and Normalization

```python
class LinkExtractor:
    def extract(self, soup, base_url):
        links = []
        for anchor in soup.find_all('a', href=True):
            raw_href = anchor['href']

            # Resolve relative URLs
            absolute_url = urljoin(base_url, raw_href)

            # Normalize the URL
            normalized = self.normalize_url(absolute_url)

            if normalized and self._is_crawlable(normalized):
                links.append(ExtractedLink(
                    url=normalized,
                    anchor_text=anchor.get_text(strip=True),
                    rel=anchor.get('rel', []),
                    is_nofollow='nofollow' in anchor.get('rel', [])
                ))

        return links

    def normalize_url(self, url):
        """
        URL normalization rules:
        1. Lowercase the scheme and host
        2. Remove default ports (80 for HTTP, 443 for HTTPS)
        3. Remove fragment (#section)
        4. Remove trailing slash (except root)
        5. Sort query parameters
        6. Remove tracking parameters (utm_*, fbclid, etc.)
        7. Decode percent-encoded characters where safe
        """
        parsed = urlparse(url)

        # Only crawl HTTP/HTTPS
        if parsed.scheme not in ('http', 'https'):
            return None

        scheme = parsed.scheme.lower()
        host = parsed.hostname.lower() if parsed.hostname else None
        if not host:
            return None

        # Remove default ports
        port = parsed.port
        if (scheme == 'http' and port == 80) or \
           (scheme == 'https' and port == 443):
            port = None

        # Remove fragment
        path = parsed.path or '/'

        # Remove trailing slash (except root)
        if path != '/' and path.endswith('/'):
            path = path.rstrip('/')

        # Sort and filter query parameters
        query_params = parse_qs(parsed.query, keep_blank_values=True)
        tracking_params = {
            'utm_source', 'utm_medium', 'utm_campaign',
            'utm_term', 'utm_content', 'fbclid', 'gclid',
            'ref', 'source'
        }
        filtered_params = {
            k: v for k, v in query_params.items()
            if k not in tracking_params
        }
        sorted_query = urlencode(filtered_params, doseq=True)

        # Reconstruct
        netloc = host
        if port:
            netloc = f"{host}:{port}"

        return urlunparse((scheme, netloc, path, '', sorted_query, ''))

    def _is_crawlable(self, url):
        """Filter out non-crawlable URLs."""
        skip_extensions = {
            '.jpg', '.jpeg', '.png', '.gif', '.svg', '.ico',
            '.css', '.js', '.woff', '.woff2', '.ttf',
            '.mp3', '.mp4', '.avi', '.mov', '.zip', '.tar',
            '.exe', '.dmg', '.rpm', '.deb'
        }
        parsed = urlparse(url)
        path_lower = parsed.path.lower()
        return not any(path_lower.endswith(ext) for ext in skip_extensions)
```

#### Handling JavaScript-Rendered Pages

Many modern websites rely on client-side JavaScript rendering. A standard HTTP fetch
returns only a shell HTML document. For these sites, a headless browser is required.

```python
class HeadlessBrowserDownloader:
    """
    Uses a headless browser (Playwright/Puppeteer) for JS-heavy sites.
    Much slower and more resource-intensive than HTTP fetching.
    Use selectively for known JS-rendered domains.
    """

    def __init__(self):
        self.browser = None
        self.js_domains = load_js_domain_list()  # pre-configured list

    def should_use_headless(self, url):
        domain = get_domain(url)
        return domain in self.js_domains

    async def download(self, url):
        if not self.browser:
            self.browser = await launch_browser(headless=True)

        page = await self.browser.new_page()
        try:
            await page.goto(url, wait_until='networkidle', timeout=30000)

            # Wait for dynamic content to load
            await page.wait_for_timeout(2000)

            content = await page.content()
            final_url = page.url

            return DownloadResult(
                url=url,
                final_url=final_url,
                content=content,
                status='SUCCESS'
            )
        except Exception as e:
            return DownloadResult(url=url, status='JS_RENDER_FAILED')
        finally:
            await page.close()
```

---

### 3.5 URL Deduplication

#### Bloom Filters

A Bloom filter is a space-efficient probabilistic data structure that tests whether an
element is a member of a set. It can produce false positives but never false negatives.

```
How a Bloom Filter Works:

1. Initialize a bit array of m bits, all set to 0
2. Use k independent hash functions
3. To ADD an element:
   - Hash the element with each of k hash functions
   - Set the corresponding bit positions to 1
4. To QUERY an element:
   - Hash the element with each of k hash functions
   - If ALL corresponding bits are 1 -> "probably in set"
   - If ANY bit is 0 -> "definitely not in set"


Adding "url_A" with k=3 hash functions:

  h1("url_A") = 2    h2("url_A") = 5    h3("url_A") = 9

  Bit array (m=12):
  Before: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]

  After:  [0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0]
                 ^           ^              ^
                 h1          h2             h3

Adding "url_B":
  h1("url_B") = 2    h2("url_B") = 7    h3("url_B") = 11

  After:  [0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1]
                 ^           ^     ^     ^     ^
               h1(A,B)     h2(A) h2(B) h3(A) h3(B)

Query "url_C":
  h1("url_C") = 2    h2("url_C") = 5    h3("url_C") = 11

  Check:  [0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1]
                 ^           ^                 ^
                 1           1                 1    -> All 1s!

  Result: "Probably in set" (FALSE POSITIVE - url_C was never added)

Query "url_D":
  h1("url_D") = 0    h2("url_D") = 3    h3("url_D") = 8

  Check:  [0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1]
           ^        ^              ^
           0        0              0    -> At least one 0

  Result: "Definitely not in set" (CORRECT)
```

#### False Positive Rate Calculation

```
Given:
  n = number of elements inserted
  m = number of bits in the filter
  k = number of hash functions

False positive probability:

  p = (1 - e^(-kn/m))^k

Optimal number of hash functions:

  k_opt = (m/n) * ln(2) ≈ 0.693 * (m/n)

For our web crawler:
  n = 1,000,000,000 (1 billion URLs)
  Target false positive rate: p = 1% = 0.01

Required bits per element:
  m/n = -1.44 * log2(p) = -1.44 * log2(0.01) = -1.44 * (-6.644) = 9.57

  m = 9.57 * 1,000,000,000 = 9.57 billion bits ≈ 1.14 GB

Optimal hash functions:
  k = 0.693 * 9.57 ≈ 7

+-------------------+----------+-----------+----------+
| False Positive    | Bits per | Total     | Hash     |
| Rate (p)          | Element  | Size (1B) | Functions|
+-------------------+----------+-----------+----------+
| 10%   (0.1)       | 4.79     | 572 MB    | 3        |
| 5%    (0.05)      | 6.24     | 745 MB    | 4        |
| 1%    (0.01)      | 9.57     | 1.14 GB   | 7        |
| 0.1%  (0.001)     | 14.35    | 1.71 GB   | 10       |
| 0.01% (0.0001)    | 19.17    | 2.29 GB   | 13       |
+-------------------+----------+-----------+----------+
```

At 1.14 GB for 1 billion URLs with a 1% false positive rate, a Bloom filter is vastly
more efficient than storing all URLs in a hash set (~50-100 GB).

#### Bloom Filter Implementation

```python
import mmh3   # MurmurHash3
import math
from bitarray import bitarray

class BloomFilter:
    def __init__(self, expected_items, fp_rate=0.01):
        self.fp_rate = fp_rate
        self.size = self._optimal_size(expected_items, fp_rate)
        self.hash_count = self._optimal_hash_count(
            self.size, expected_items
        )
        self.bit_array = bitarray(self.size)
        self.bit_array.setall(0)
        self.count = 0

    def _optimal_size(self, n, p):
        """Calculate optimal bit array size."""
        m = -(n * math.log(p)) / (math.log(2) ** 2)
        return int(m)

    def _optimal_hash_count(self, m, n):
        """Calculate optimal number of hash functions."""
        k = (m / n) * math.log(2)
        return int(k)

    def _get_hash_values(self, item):
        """
        Generate k hash values using double hashing technique.
        h_i(x) = h1(x) + i * h2(x)   (mod m)
        """
        h1 = mmh3.hash(item, 0) % self.size
        h2 = mmh3.hash(item, 1) % self.size
        return [
            (h1 + i * h2) % self.size
            for i in range(self.hash_count)
        ]

    def add(self, item):
        for idx in self._get_hash_values(item):
            self.bit_array[idx] = 1
        self.count += 1

    def might_contain(self, item):
        return all(
            self.bit_array[idx]
            for idx in self._get_hash_values(item)
        )
```

#### URL Normalization for Deduplication

Before checking the Bloom filter, URLs must be normalized to their canonical form.
Different URL strings can point to the same resource:

```
All of these refer to the same page:
  http://Example.com/page
  http://example.com/page
  http://example.com/page/
  http://example.com/page?
  http://example.com/page#section
  http://example.com:80/page
  https://example.com/page?b=2&a=1
  https://example.com/page?a=1&b=2

After normalization, all become:
  https://example.com/page?a=1&b=2
```

---

### 3.6 Content Deduplication

URL deduplication catches identical URLs, but different URLs can serve identical or
near-identical content (mirrors, syndicated articles, URL parameters that do not change
content). Content deduplication addresses this.

#### SimHash for Near-Duplicate Detection

SimHash is a locality-sensitive hashing technique. Similar documents produce similar
hash values, and the Hamming distance between hashes indicates content similarity.

```
How SimHash Works:

Input: "the quick brown fox jumps over the lazy dog"

Step 1: Tokenize into features (shingles)
  Features: ["the quick", "quick brown", "brown fox",
             "fox jumps", "jumps over", "over the",
             "the lazy", "lazy dog"]

Step 2: Hash each feature to a 64-bit value
  hash("the quick")   = 0b1010...0011  (64 bits)
  hash("quick brown") = 0b0110...1101
  hash("brown fox")   = 0b1100...0010
  ... etc.

Step 3: For each bit position, sum +1 (if bit=1) or -1 (if bit=0)

  Bit position:    63  62  61  60  ...  1   0
  "the quick":     +1  -1  +1  -1       +1  +1
  "quick brown":   -1  +1  +1  -1       -1  +1
  "brown fox":     +1  +1  -1  -1       +1  -1
  ... (sum all features)
  -------------------------------------------------
  Running sum:     +3  -1  +5  -7       +1  +3

Step 4: Convert sums to bits (positive -> 1, negative -> 0)
  SimHash:         1    0   1   0  ...   1   1

Step 5: Compare SimHash values
  Two documents are "near-duplicates" if their SimHash values
  differ in <= k bit positions (Hamming distance <= k).

  Typically k = 3 for 64-bit SimHash.
```

#### SimHash Implementation

```python
import hashlib
import struct

class SimHash:
    def __init__(self, hash_bits=64, shingle_size=3):
        self.hash_bits = hash_bits
        self.shingle_size = shingle_size

    def compute(self, text):
        tokens = text.lower().split()
        if len(tokens) < self.shingle_size:
            return self._simple_hash(text)

        # Create shingles
        shingles = [
            ' '.join(tokens[i:i + self.shingle_size])
            for i in range(len(tokens) - self.shingle_size + 1)
        ]

        # Initialize bit vote counters
        votes = [0] * self.hash_bits

        for shingle in shingles:
            h = self._hash_feature(shingle)
            for i in range(self.hash_bits):
                if h & (1 << i):
                    votes[i] += 1
                else:
                    votes[i] -= 1

        # Convert votes to bits
        fingerprint = 0
        for i in range(self.hash_bits):
            if votes[i] > 0:
                fingerprint |= (1 << i)

        return fingerprint

    def _hash_feature(self, feature):
        digest = hashlib.md5(feature.encode()).digest()
        return struct.unpack('<Q', digest[:8])[0]

    @staticmethod
    def hamming_distance(hash1, hash2):
        diff = hash1 ^ hash2
        return bin(diff).count('1')

    @staticmethod
    def is_near_duplicate(hash1, hash2, threshold=3):
        return SimHash.hamming_distance(hash1, hash2) <= threshold
```

#### MinHash for Jaccard Similarity (Alternative)

MinHash estimates the Jaccard similarity between two sets of shingles.

```
Jaccard Similarity:  J(A, B) = |A ∩ B| / |A ∪ B|

MinHash Approximation:
  1. Create N random hash functions (e.g., N=200)
  2. For each document, compute N minimum hash values
     across all shingles
  3. Estimated Jaccard = (# matching min-hash values) / N

Two documents are near-duplicates if Jaccard >= 0.8 (80% similar).
```

---

## 4. Data Model

### URL Metadata Table

```sql
CREATE TABLE url_metadata (
    url_hash        BIGINT PRIMARY KEY,   -- 64-bit hash of normalized URL
    url             TEXT NOT NULL,
    domain          VARCHAR(255) NOT NULL,
    status          ENUM('PENDING', 'IN_PROGRESS', 'COMPLETED',
                         'FAILED', 'ROBOTS_BLOCKED') DEFAULT 'PENDING',
    http_status     SMALLINT,
    last_crawled    TIMESTAMP,
    next_crawl      TIMESTAMP,
    crawl_count     INT DEFAULT 0,
    priority        FLOAT DEFAULT 0.0,
    depth           SMALLINT DEFAULT 0,
    content_hash    BIGINT,               -- SimHash fingerprint
    content_size    INT,
    content_type    VARCHAR(100),
    redirect_url    TEXT,
    error_message   TEXT,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_domain (domain),
    INDEX idx_status_priority (status, priority DESC),
    INDEX idx_next_crawl (next_crawl)
);
```

### Page Content Storage

```
Storage Strategy: Object storage (S3 / HDFS) for raw content

Object key format:
  s3://crawler-content/{year}/{month}/{day}/{url_hash}.html.gz

Metadata stored alongside:
  {
    "url": "https://example.com/page",
    "url_hash": 1234567890,
    "crawl_timestamp": "2026-03-01T12:00:00Z",
    "http_status": 200,
    "content_type": "text/html",
    "content_length": 45230,
    "content_encoding": "gzip",
    "headers": { ... },
    "simhash": "0xABCDEF1234567890"
  }
```

### Link Graph

```sql
-- Edge list representation for the web graph
CREATE TABLE link_graph (
    source_url_hash   BIGINT NOT NULL,
    target_url_hash   BIGINT NOT NULL,
    anchor_text       TEXT,
    is_nofollow       BOOLEAN DEFAULT FALSE,
    discovered_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (source_url_hash, target_url_hash),
    INDEX idx_target (target_url_hash)
);
```

For PageRank computation at scale, the link graph is typically stored in a distributed
format:

```
+--------------------+------------------------------------------+
| Storage Option     | Use Case                                 |
+--------------------+------------------------------------------+
| Adjacency list     | MapReduce-based PageRank (HDFS files)    |
| Graph database     | Real-time graph queries (Neo4j, JanusGraph)|
| Adjacency matrix   | In-memory PageRank (sparse matrix)       |
| Edge list (Kafka)  | Streaming graph updates                  |
+--------------------+------------------------------------------+
```

---

## 5. Crawling Strategy

### BFS vs DFS

```
BFS (Breadth-First Search) - PREFERRED:
+------+
|Seed  | -> Level 0
+--+---+
   |
   +-----+-----+-----+
   |     |     |     |
   v     v     v     v
  [A]   [B]   [C]   [D]  -> Level 1
   |     |     |
   +--+  +--+  +--+
   |  |  |  |  |  |
   v  v  v  v  v  v
  [E][F][G][H][I][J]     -> Level 2

Advantages:
  - Discovers important pages first (high-value pages are typically
    linked from well-known seeds)
  - Avoids getting trapped in deep site hierarchies
  - Better for broad web coverage
  - Natural fit for priority-based crawling

DFS (Depth-First Search) - NOT PREFERRED for general crawling:
+------+
|Seed  |
+--+---+
   |
   v
  [A]
   |
   v
  [E] -> goes deep before exploring siblings
   |
   v
  [K]
   |
   ...  (may crawl thousands of pages on one site)

Problems:
  - Can get stuck in deep site hierarchies
  - Poor coverage breadth
  - Susceptible to spider traps
  - Unfair to other domains
```

### Path-Ascending Crawling

When a deep URL is discovered (e.g., from an external link), crawl the parent paths too:

```
Discovered: https://example.com/a/b/c/page.html

Path-ascending generates:
  https://example.com/a/b/c/
  https://example.com/a/b/
  https://example.com/a/
  https://example.com/

Rationale: parent pages often contain navigation and links to other
important content not directly linked from the original deep page.
```

### Re-Crawl Strategy

```python
def calculate_recrawl_interval(url_metadata):
    """
    Adaptive re-crawl interval based on historical change rate.

    Uses exponential moving average of change detection.
    """
    if url_metadata.crawl_count < 2:
        return timedelta(days=7)  # Default for new URLs

    # Calculate change rate from history
    change_rate = url_metadata.change_rate  # changes per day

    if change_rate > 1.0:
        # Changes multiple times per day (news sites)
        return timedelta(hours=1)
    elif change_rate > 0.1:
        # Changes roughly weekly
        return timedelta(days=3)
    elif change_rate > 0.01:
        # Changes roughly monthly
        return timedelta(days=14)
    else:
        # Rarely changes
        return timedelta(days=30)
```

### Crawl Budget Per Domain

```
Crawl Budget = Maximum pages to crawl per domain per day

Factors:
  1. Domain importance (rank, traffic)
  2. Server capacity (response times, error rates)
  3. Content freshness (how often the site updates)
  4. Content quality (unique vs duplicate content)

+------------------+------------------+
| Domain Tier      | Daily Budget     |
+------------------+------------------+
| Tier 1 (top 1K)  | 100,000 pages   |
| Tier 2 (top 10K) | 10,000 pages    |
| Tier 3 (top 100K)| 1,000 pages     |
| Tier 4 (others)  | 100 pages       |
+------------------+------------------+
```

---

## 6. Handling Edge Cases

### Spider Traps

Spider traps are URL patterns that generate an infinite number of pages:

```
Common trap types:

1. Infinite query parameter combinations:
   /page?sort=asc&page=1&filter=new&tag=...
   (combinatorial explosion of parameters)

2. Calendar traps:
   /calendar/2026/03/01
   /calendar/2026/03/02
   /calendar/2026/03/03
   ... (infinite future dates)

3. Session ID traps:
   /page?sessionid=abc123
   /page?sessionid=def456
   (same content, different session IDs)

4. Soft 404s:
   /nonexistent/page -> returns 200 OK with "not found" content
   (crawler thinks it found a valid page)

5. Dynamically generated paths:
   /a/b/c/d/e/f/g/h/i/j/k/l/...
   (infinite depth)
```

**Detection and Mitigation:**

```python
class SpiderTrapDetector:
    def __init__(self):
        self.max_depth = 16
        self.max_params = 5
        self.max_pages_per_path_pattern = 1000
        self.path_pattern_counts = defaultdict(int)

    def is_trap(self, url, depth):
        parsed = urlparse(url)

        # Check 1: Maximum crawl depth
        if depth > self.max_depth:
            return True

        # Check 2: Too many query parameters
        params = parse_qs(parsed.query)
        if len(params) > self.max_params:
            return True

        # Check 3: Repeating path segments
        segments = parsed.path.strip('/').split('/')
        if len(segments) != len(set(segments)):
            return True  # Repeating segments suggest a trap

        # Check 4: Path pattern frequency
        pattern = self._extract_path_pattern(parsed.path)
        self.path_pattern_counts[pattern] += 1
        if self.path_pattern_counts[pattern] > self.max_pages_per_path_pattern:
            return True

        # Check 5: Very long URLs
        if len(url) > 2048:
            return True

        return False

    def _extract_path_pattern(self, path):
        """
        Replace numeric segments with {N} to detect patterns.
        /blog/2026/03/01/post -> /blog/{N}/{N}/{N}/post
        """
        segments = path.strip('/').split('/')
        pattern_segments = []
        for seg in segments:
            if seg.isdigit():
                pattern_segments.append('{N}')
            elif len(seg) > 32:
                pattern_segments.append('{HASH}')
            else:
                pattern_segments.append(seg)
        return '/'.join(pattern_segments)
```

### Dynamic Content / JavaScript Rendering

```
Decision matrix for JS rendering:

+----------------------------------+------------------+------------------+
| Signal                           | Use HTTP Fetch   | Use Headless     |
+----------------------------------+------------------+------------------+
| Static HTML (server-rendered)    | Yes              | No               |
| Single Page Application (SPA)    | No               | Yes              |
| Minimal <body> content           | No               | Yes              |
| data-reactroot / ng-app attrs    | No               | Yes              |
| Known JS-heavy domain            | No               | Yes              |
| <noscript> tag with full content | Yes              | No               |
+----------------------------------+------------------+------------------+

Strategy:
  1. First attempt with HTTP fetch
  2. If page body is suspiciously small (<1KB text) or contains
     JS framework markers, retry with headless browser
  3. Maintain a domain-level cache of "needs headless" decisions
```

### Very Large Pages

```
Protection mechanisms:
  1. Content-Length header check before downloading body
  2. Streaming download with byte limit (10MB default)
  3. Timeout per page (30 seconds)
  4. Drop oversized pages and log for review

Handling:
  - Pages > 10MB: skip entirely
  - Pages > 1MB: download but reduce parsing effort
  - Pages < 1MB: full processing
```

### Broken HTML

```
The parser must be fault-tolerant:
  - Use lenient parsers (BeautifulSoup with lxml or html5lib)
  - Never crash on malformed HTML
  - Extract what is possible, skip what is not
  - Log parsing errors for monitoring
```

### Non-HTML Content

```
+---------------+------------------+----------------------------------+
| Content Type  | Action           | Notes                            |
+---------------+------------------+----------------------------------+
| text/html     | Full parse       | Extract text + links             |
| application/  | PDF extraction   | Use pdfminer/PyPDF2              |
|   pdf         |                  |                                  |
| text/plain    | Store as-is      | No link extraction               |
| image/*       | Store metadata   | Extract EXIF, alt text from      |
|               |                  | referring page                   |
| application/  | Parse JSON       | Extract URLs from values         |
|   json        |                  |                                  |
| text/xml      | Parse sitemap    | Extract URLs from sitemaps       |
| Other         | Skip or store    | Based on crawl configuration     |
+---------------+------------------+----------------------------------+
```

---

## 7. Distributed Crawling

### Architecture

```html preview title="Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 740" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-web-crawler-2-2-title 11-web-crawler-2-2-desc">
        <title id="11-web-crawler-2-2-title">Architecture</title>
        <desc id="11-web-crawler-2-2-desc">Architecture diagram for Architecture illustrating relationships across Coordination Service (ZooKeeper), Crawler Node 1 (domains A-H), Crawler Node 2 (domains I-P), Crawler Node N (domains Q-Z) and 5 related components.</desc>
        <defs>
          <pattern id="11-web-crawler-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="11-web-crawler-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="11-web-crawler-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="11-web-crawler-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="11-web-crawler-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#11-web-crawler-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 440,116 V 128 Q 440,136 432,136 H 296 Q 288,136 288,144 V 212" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#11-web-crawler-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 482,116 V 149 Q 482,152 479,152 H 479 Q 476,152 476,155 V 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 524,116 V 160 Q 524,168 532,168 H 664 Q 672,168 672,176 V 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 292,280 V 296 Q 292,300 288,300 H 288 Q 284,300 284,304 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 488,280 V 308 Q 488,316 480,316 H 480 Q 472,316 472,324 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 676,280 V 328 Q 676,332 672,332 H 672 Q 668,332 668,336 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 265,444 V 456 Q 265,464 273,464 H 325 Q 333,464 333,472 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 457,444 V 472 Q 457,480 449,480 H 396 Q 388,480 388,488 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 649,444 V 488 Q 649,496 641,496 H 451 Q 443,496 443,504 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 311,444 V 504 Q 311,512 319,512 H 327 a 6,6 0 0,1 12,0 H 382 a 6,6 0 0,1 12,0 H 437 a 6,6 0 0,1 12,0 H 577 Q 585,512 585,520 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 503,444 V 520 Q 503,528 511,528 H 579 a 6,6 0 0,1 12,0 H 612 Q 620,528 620,536 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 695,444 V 536 Q 695,544 687,544 H 663 Q 655,544 655,552 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 440,116 V 128 Q 440,136 432,136 H 296 Q 288,136 288,144 V 212"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Coordination Service">
          <rect class="dd-mask" x="392" y="48" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="392" y="48" width="180" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="400" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="416" y="63" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="482" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Coordination Service</text>
          <text class="dd-txt-muted" x="482" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(ZooKeeper)</text>
          <text class="dd-wm-accent" x="564" y="110" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Crawler Node 1, Crawler Node 2, Crawler Node N">
          <rect class="dd-mask" x="212" y="212" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="212" y="212" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="220" y="218" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="234" y="227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="288" y="249" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Crawler Node 1</text>
          <text class="dd-txt-muted" x="288" y="267" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(domains A-H)</text>
          <rect class="dd-mask" x="404" y="212" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="212" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="218" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="249" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Crawler Node 2</text>
          <text class="dd-txt-muted" x="480" y="267" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(domains I-P)</text>
          <rect class="dd-mask" x="596" y="212" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="212" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="604" y="218" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="618" y="227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="672" y="249" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Crawler Node N</text>
          <text class="dd-txt-muted" x="672" y="267" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(domains Q-Z)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Local Frontier, Local Frontier, Local Frontier">
          <rect class="dd-mask" x="212" y="376" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="212" y="376" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="220" y="382" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="238" y="391" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="288" y="413" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Local Frontier</text>
          <text class="dd-txt-muted" x="288" y="431" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(per-domain queues)</text>
          <rect class="dd-mask" x="404" y="376" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="376" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="382" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="430" y="391" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="413" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Local Frontier</text>
          <text class="dd-txt-muted" x="480" y="431" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(per-domain queues)</text>
          <rect class="dd-mask" x="596" y="376" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="376" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="604" y="382" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="622" y="391" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="672" y="413" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Local Frontier</text>
          <text class="dd-txt-muted" x="672" y="431" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(per-domain queues)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Shared Bloom Filter Cluster, Content Store">
          <rect class="dd-mask" x="268" y="588" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="268" y="588" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="276" y="594" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="294" y="603" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="384" y="625" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shared Bloom Filter Cluster</text>
          <text class="dd-txt-muted" x="384" y="643" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Redis)</text>
          <rect class="dd-mask" x="540" y="588" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="540" y="588" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="548" y="594" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="566" y="603" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="616" y="625" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content Store</text>
          <text class="dd-txt-muted" x="616" y="643" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(S3 / HDFS)</text>
        </g>
        <line class="dd-rule" x1="40" y1="688" x2="920" y2="688" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="704" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="716" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="716" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="716" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### URL Space Partitioning

```python
def assign_url_to_crawler(url, num_crawlers):
    """
    Partition URLs by domain using consistent hashing.
    All URLs from the same domain go to the same crawler,
    ensuring politeness is enforced locally.
    """
    domain = get_domain(url)
    domain_hash = hash(domain) % num_crawlers
    return domain_hash
```

### Consistent Hashing for Crawler Assignment

```
Hash ring with virtual nodes:

           Crawler 1 (v1)
               |
    Crawler 3 (v2)---+---Crawler 1 (v2)
         |                       |
         |       Hash Ring       |
         |                       |
    Crawler 2 (v2)---+---Crawler 3 (v1)
               |
           Crawler 2 (v1)

Domain hash -> nearest clockwise crawler node

Benefits:
  - Adding/removing crawlers only redistributes ~1/N of domains
  - Virtual nodes ensure even distribution
  - Failed crawler's domains automatically reroute
```

### Cross-Crawler Communication

When Crawler A discovers a URL that belongs to Crawler B's partition:

```
+-------------------+        URL Exchange Queue        +-------------------+
|   Crawler A       |  -----> (Kafka topic per       |   Crawler B       |
|   discovers       |         crawler partition)      |   receives URL    |
|   url for B's     |                                 |   and enqueues    |
|   partition       |                                 |   in local        |
+-------------------+                                 |   frontier        |
                                                      +-------------------+

Kafka Topics:
  crawler-urls-partition-0   (Crawler 0 consumes)
  crawler-urls-partition-1   (Crawler 1 consumes)
  crawler-urls-partition-2   (Crawler 2 consumes)
  ...
  crawler-urls-partition-N   (Crawler N consumes)
```

### Fault Tolerance

```
Failure Scenarios and Recovery:

1. Crawler node crashes:
   - ZooKeeper detects heartbeat loss
   - URLs in crashed node's frontier are reassigned
   - Other crawlers take over affected domain partitions

2. Network partition:
   - Crawler continues with locally queued URLs
   - Cross-crawler URL exchange buffers in Kafka
   - Reconciles when connectivity restored

3. Storage failure:
   - Content store (S3/HDFS) has built-in replication
   - Bloom filter state periodically checkpointed
   - Frontier state persisted to disk (RocksDB)

4. DNS failure:
   - Local DNS cache provides temporary resilience
   - Fallback to multiple DNS resolvers
   - URLs with DNS failures re-queued with backoff
```

---

## 8. Politeness and Ethics

### robots.txt Compliance

```
Example robots.txt:

  User-agent: *
  Disallow: /admin/
  Disallow: /private/
  Crawl-delay: 2

  User-agent: MyCrawler
  Allow: /public/
  Disallow: /
  Crawl-delay: 5

  Sitemap: https://example.com/sitemap.xml

Interpretation:
  - All crawlers: blocked from /admin/ and /private/, 2s delay
  - MyCrawler specifically: only allowed /public/, 5s delay
  - Sitemap location provided for efficient URL discovery
```

### Rate Limiting Strategy

```python
class DomainRateLimiter:
    """
    Token bucket rate limiter per domain.
    """

    def __init__(self, default_delay=1.0):
        self.default_delay = default_delay
        self.domain_states = {}

    def acquire(self, domain):
        """Block until it is polite to crawl this domain."""
        state = self.domain_states.get(domain)
        if state is None:
            state = {
                'last_request': 0,
                'delay': self.default_delay,
                'consecutive_errors': 0
            }
            self.domain_states[domain] = state

        now = time.time()
        wait_time = state['delay'] - (now - state['last_request'])

        if wait_time > 0:
            time.sleep(wait_time)

        state['last_request'] = time.time()

    def update_delay(self, domain, response_time, status_code):
        """Adapt delay based on server behavior."""
        state = self.domain_states[domain]

        if status_code == 429:  # Too Many Requests
            state['delay'] = min(state['delay'] * 2, 60)  # back off
            state['consecutive_errors'] += 1
        elif status_code >= 500:
            state['delay'] = min(state['delay'] * 1.5, 30)
            state['consecutive_errors'] += 1
        else:
            state['consecutive_errors'] = 0
            # Gradually reduce delay if server is responsive
            if response_time < 1.0 and state['delay'] > self.default_delay:
                state['delay'] = max(
                    state['delay'] * 0.9, self.default_delay
                )
```

### Ethical Crawling Checklist

```
+----+--------------------------------------------+
| #  | Practice                                   |
+----+--------------------------------------------+
| 1  | Always identify with a descriptive         |
|    | User-Agent string                          |
| 2  | Include contact info in User-Agent or      |
|    | provide a crawl info page                  |
| 3  | Respect robots.txt directives              |
| 4  | Honor Crawl-delay headers                  |
| 5  | Respond to abuse complaints promptly       |
| 6  | Avoid crawling during site peak hours       |
|    | (if known)                                 |
| 7  | Do not follow nofollow links for crawling   |
|    | priority (respect publisher intent)         |
| 8  | Identify and honor meta robots tags         |
|    | (noindex, nofollow)                        |
| 9  | Support If-Modified-Since for re-crawls     |
| 10 | Do not store or redistribute copyrighted    |
|    | content without permission                 |
+----+--------------------------------------------+
```

### Legal Considerations

```
Key legal frameworks affecting web crawlers:

1. Terms of Service (ToS)
   - Many sites explicitly prohibit automated access
   - Violating ToS can lead to legal action (hiQ v. LinkedIn)

2. CFAA (Computer Fraud and Abuse Act) - US
   - Accessing a computer "without authorization" is a federal crime
   - Court interpretations vary on what constitutes authorization

3. GDPR (General Data Protection Regulation) - EU
   - Crawled content may contain personal data
   - Must have a lawful basis for processing
   - Data subjects have the right to erasure

4. Copyright Law
   - Crawling itself may be fair use (for indexing purposes)
   - Storing and redistributing content may violate copyright
   - Safe harbor provisions may apply
```

---

## 9. Storage System

### Storage Tiers

```
+-------------------+-----------------+------------------+------------------+
| Data Type         | Storage System  | Access Pattern   | Retention        |
+-------------------+-----------------+------------------+------------------+
| Raw HTML          | S3 / HDFS       | Write-heavy,     | 6 months         |
|                   |                 | batch read       | (compressed)     |
+-------------------+-----------------+------------------+------------------+
| Parsed content    | Elasticsearch   | Read-heavy,      | Indefinite       |
| (text + metadata) |                 | full-text search | (latest version) |
+-------------------+-----------------+------------------+------------------+
| URL metadata      | Cassandra /     | Read-write,      | Indefinite       |
|                   | DynamoDB        | key-value lookup |                  |
+-------------------+-----------------+------------------+------------------+
| Link graph        | Neo4j /         | Graph traversal, | Indefinite       |
|                   | HDFS (batch)    | batch processing | (snapshot)       |
+-------------------+-----------------+------------------+------------------+
| Bloom filter      | Redis / In-mem  | High-frequency   | Rebuilt on       |
| (URL seen)        |                 | lookups          | restart          |
+-------------------+-----------------+------------------+------------------+
| Robots.txt cache  | Local + Redis   | Per-domain       | 24h TTL          |
|                   |                 | lookups          |                  |
+-------------------+-----------------+------------------+------------------+
| DNS cache         | Local + shared  | Per-domain       | 1h TTL           |
|                   | (memcached)     | lookups          |                  |
+-------------------+-----------------+------------------+------------------+
```

### Raw HTML Storage (S3/HDFS)

```
Storage layout:

s3://crawler-raw/
  ├── 2026/
  │   ├── 03/
  │   │   ├── 01/
  │   │   │   ├── 00/   (hour)
  │   │   │   │   ├── abc123def456.html.gz
  │   │   │   │   ├── fed789cba012.html.gz
  │   │   │   │   └── ...
  │   │   │   ├── 01/
  │   │   │   └── ...
  │   │   ├── 02/
  │   │   └── ...
  │   └── ...
  └── ...

Compression:  gzip (typical 5:1 ratio for HTML)
Effective storage: 500 TB/month raw -> ~100 TB/month compressed

Lifecycle policy:
  - Hot tier (< 7 days):   Standard S3
  - Warm tier (7-30 days): S3 Infrequent Access
  - Cold tier (30-180 days): S3 Glacier
  - Delete after 180 days (unless flagged for archival)
```

### Parsed Content Storage (Elasticsearch)

```json
{
  "mappings": {
    "properties": {
      "url": { "type": "keyword" },
      "url_hash": { "type": "long" },
      "domain": { "type": "keyword" },
      "title": { "type": "text", "analyzer": "standard" },
      "description": { "type": "text", "analyzer": "standard" },
      "body_text": { "type": "text", "analyzer": "standard" },
      "language": { "type": "keyword" },
      "content_length": { "type": "integer" },
      "crawl_time": { "type": "date" },
      "simhash": { "type": "long" },
      "outlink_count": { "type": "integer" },
      "inlink_count": { "type": "integer" }
    }
  }
}
```

### URL Metadata Storage (Distributed KV Store)

```
Cassandra schema optimized for crawl operations:

CREATE TABLE url_metadata (
    domain        TEXT,
    url_hash      BIGINT,
    url           TEXT,
    status        TEXT,
    http_status   INT,
    priority      FLOAT,
    depth         SMALLINT,
    last_crawled  TIMESTAMP,
    next_crawl    TIMESTAMP,
    content_hash  BIGINT,
    crawl_count   INT,
    error_count   INT,
    PRIMARY KEY ((domain), url_hash)
) WITH CLUSTERING ORDER BY (url_hash ASC);

-- Partition by domain for:
--   1. Efficient per-domain queries (crawl budget)
--   2. Co-located data for politeness enforcement
--   3. Even distribution across Cassandra nodes
```

---

## 10. Scaling

### Horizontal Scaling of Crawlers

```
Scaling formula:

  Required crawlers = (target_pages_per_sec * avg_latency) / concurrency_per_node

Example:
  Target:    400 pages/sec
  Avg latency: 2 seconds per page
  Concurrency: 100 connections per node

  Required:  (400 * 2) / 100 = 8 crawler nodes

With headroom (2x):  16 crawler nodes

Scaling triggers:
  - Queue depth exceeding threshold
  - Crawl rate below target
  - Average latency increasing

Auto-scaling policy:
  - Scale up:   if crawl_rate < 0.8 * target for 5 minutes
  - Scale down: if crawl_rate > 1.2 * target for 15 minutes
  - Min nodes:  8 (handle baseline load)
  - Max nodes:  64 (cost ceiling)
```

### DNS Cache Cluster

```
Architecture:

  Crawler Node  --(cache miss)-->  Local DNS Cache (LRU, 100K entries)
       |
       +--(cache miss)-->  Shared DNS Cache (Memcached cluster)
       |
       +--(cache miss)-->  Recursive DNS Resolver (Unbound)
       |
       +--(cache miss)-->  Public DNS (8.8.8.8, 1.1.1.1)

Cache hit rates:
  Local cache:    ~85% hit rate
  Shared cache:   ~10% (of misses from local)
  DNS resolver:   ~4%
  Public DNS:     ~1%

Effective DNS lookups to external servers:
  400 pages/sec * 1% = 4 lookups/sec (negligible)
```

### Distributed URL Frontier (Kafka-Based)

```
Kafka-based frontier for distributed crawling:

Producer (URL Extractor):
  - Extracts URLs from parsed pages
  - Hashes domain to determine partition
  - Produces to crawler-urls-partition-{N}

Kafka Topics:
  crawler-urls-high-priority    (partition by domain hash)
  crawler-urls-medium-priority  (partition by domain hash)
  crawler-urls-low-priority     (partition by domain hash)

Consumer (Crawler Node):
  - Each crawler consumes from its assigned partitions
  - Maintains local per-domain politeness queues
  - Commits offsets after successful crawl

Benefits:
  - Built-in persistence and replay
  - Horizontal scaling by adding partitions
  - Back-pressure handling
  - Exactly-once processing (with idempotent consumers)
```

### Storage Tiering

```
                     Hot Path                    Cold Path
                   (real-time)                  (batch)
                       |                           |
                       v                           v
              +--------+--------+         +--------+--------+
              | Elasticsearch   |         | HDFS / S3       |
              | (parsed content,|         | (raw HTML,      |
              |  URL metadata)  |         |  link graph)    |
              +--------+--------+         +--------+--------+
                       |                           |
                       v                           v
              +--------+--------+         +--------+--------+
              | SSD-backed      |         | HDD / Object    |
              | nodes           |         | storage         |
              +-----------------+         +-----------------+

Data flow:
  1. Crawled page -> Kafka (buffer)
  2. Kafka -> Elasticsearch (hot, searchable)
  3. Kafka -> S3 (cold, archival)
  4. S3 -> Spark/MapReduce (batch processing: PageRank, analytics)
```

---

## 11. Deployment Architecture

### Production Deployment

```html preview title="Production Deployment"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Production Deployment</title>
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
      --motion-total: 1600ms;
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
      max-width: 1248px;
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
    svg { display: block; width: 100%; min-width: 1248px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="2" data-step-current="2" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Production Deployment</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1248 416" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-web-crawler-3-3-title 11-web-crawler-3-3-desc">
        <title id="11-web-crawler-3-3-title">Production Deployment</title>
        <desc id="11-web-crawler-3-3-desc">Architecture diagram for Production Deployment illustrating relationships across Control Plane ZooKeeper Cluster (coord) + Monitoring (Prometheus + Grafana), Crawler Cluster (8-16 nodes) -&gt; Kafka Cluster (URL frontier) -</desc>
        <defs>
          <pattern id="11-web-crawler-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="11-web-crawler-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="11-web-crawler-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="11-web-crawler-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="11-web-crawler-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#11-web-crawler-3-3-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="492" y="236" width="264" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="504" y="240" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="552" y="249" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REGION: US-EAST</text>
        <rect class="dd-zone" x="912" y="56" width="264" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="924" y="60" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="972" y="69" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REGION: EU-WEST</text>
        <rect class="dd-zone" x="628" y="56" width="264" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="640" y="60" width="124" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="702" y="69" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REGION: AP-SOUTHEAST</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Control Plane, Crawler Cluster (8-16 nodes) -&gt; Kafka Cluster (URL front">
          <rect class="dd-mask" x="88" y="76" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="76" width="224" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="200" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Control Plane</text>
          <text class="dd-txt-muted" x="200" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ZooKeeper Cluster (coord) +</text>
          <text class="dd-txt-muted" x="200" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Monitoring (Prometheus + Grafana)</text>
          <text class="dd-wm-accent" x="304" y="154" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="928" y="84" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="928" y="84" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="936" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="954" y="99" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="1044" y="122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Crawler Cluster (8-16 nodes)</text>
          <text class="dd-txt-ink" x="1044" y="137" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">-&gt; Kafka Cluster (URL front…</text>
          <rect class="dd-mask" x="644" y="84" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="644" y="84" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="652" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="670" y="99" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="760" y="122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Crawler Cluster (8-16 nodes)</text>
          <text class="dd-txt-ink" x="760" y="137" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">-&gt; Kafka Cluster (URL front…</text>
          <rect class="dd-mask" x="364" y="76" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="76" width="228" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="478" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global Storage</text>
          <text class="dd-txt-muted" x="478" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- S3 / HDFS (raw HTML content) · -</text>
          <text class="dd-txt-muted" x="478" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Elasticsearch (parsed content)…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Crawler Cluster (8-16 nodes) -&gt; Kafka Cluster (URL front…">
          <rect class="dd-mask" x="508" y="264" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="508" y="264" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="516" y="270" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="534" y="279" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="624" y="302" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Crawler Cluster (8-16 nodes)</text>
          <text class="dd-txt-ink" x="624" y="317" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">-&gt; Kafka Cluster (URL front…</text>
        </g>
        <line class="dd-rule" x1="40" y1="364" x2="1208" y2="364" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="380" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="392" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="160" y="392" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>2</span> of 2</span>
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

### Multi-Region Crawling Benefits

```
+------------------------+---------------------------------------------+
| Benefit                | Description                                 |
+------------------------+---------------------------------------------+
| Lower latency          | Crawl geographically close sites from       |
|                        | the nearest region                          |
+------------------------+---------------------------------------------+
| Better coverage        | Some sites block foreign IPs or serve       |
|                        | different content by region                 |
+------------------------+---------------------------------------------+
| Legal compliance       | Respect data residency requirements         |
|                        | (GDPR requires EU data stays in EU)         |
+------------------------+---------------------------------------------+
| Fault isolation        | Regional outage does not stop global crawl   |
+------------------------+---------------------------------------------+
| Bandwidth distribution | Spread network load across regions          |
+------------------------+---------------------------------------------+
```

### Region Assignment Strategy

```python
def assign_domain_to_region(domain):
    """
    Assign a domain to the best crawling region.
    """
    tld = get_tld(domain)

    # TLD-based assignment
    region_map = {
        '.us': 'us-east',    '.com': 'us-east',
        '.uk': 'eu-west',    '.de': 'eu-west',
        '.fr': 'eu-west',    '.eu': 'eu-west',
        '.cn': 'ap-southeast', '.jp': 'ap-southeast',
        '.kr': 'ap-southeast', '.au': 'ap-southeast',
    }

    if tld in region_map:
        return region_map[tld]

    # GeoIP-based fallback
    ip = dns_resolve(domain)
    geo = geoip_lookup(ip)
    return closest_region(geo.latitude, geo.longitude)
```

---

## 12. Monitoring

### Key Metrics Dashboard

```
+--------------------------------------------------------------+
|                 Web Crawler Monitoring Dashboard              |
+--------------------------------------------------------------+
|                                                              |
|  Crawl Rate              Error Rate           Queue Depth    |
|  +-----------+           +-----------+        +-----------+  |
|  |    /\     |           |           |        |      /\   |  |
|  |   /  \  / |           |  ___      |        |     /  \  |  |
|  |  /    \/  |           | /   \     |        |    /    \ |  |
|  | /         |           |/     \__  |        |   /      \|  |
|  |/          |           |          \|        |  /        |  |
|  +-----------+           +-----------+        +-----------+  |
|  Target: 400/s           Target: <1%          Alert: >1M     |
|  Current: 387/s          Current: 0.3%        Current: 450K  |
|                                                              |
|  Storage Used            DNS Cache Hit        Dedup Rate     |
|  +-----------+           +-----------+        +-----------+  |
|  |       __/ |           |_________  |        |    ____   |  |
|  |     _/    |           |          ||        |   /    \  |  |
|  |   _/      |           |          ||        |  /      \ |  |
|  |  /        |           |          ||        | /        \|  |
|  |_/         |           |          ||        |/          |  |
|  +-----------+           +-----------+        +-----------+  |
|  450 TB used             Hit: 95.2%           URL: 32%       |
|  Capacity: 2 PB          Miss: 4.8%           Content: 8%   |
+--------------------------------------------------------------+
```

### Metrics to Track

```
+---------------------------+------------------+------------------+
| Metric                    | Collection       | Alert Threshold  |
+---------------------------+------------------+------------------+
| Crawl rate (pages/sec)    | Counter          | < 300 pages/sec  |
| Crawl latency (p50/p99)   | Histogram        | p99 > 10s        |
| HTTP error rate            | Counter by code  | 5xx > 5%         |
| DNS resolution time        | Histogram        | p99 > 500ms      |
| Robots.txt block rate      | Counter          | > 20% (unusual)  |
| Content duplicate rate     | Counter          | > 50% (unusual)  |
| URL duplicate rate         | Counter          | > 80% (normal)   |
| Queue depth (frontier)     | Gauge            | > 10M URLs       |
| Storage write throughput   | Counter          | < 100 MB/sec     |
| Bloom filter FP rate       | Sampled counter  | > 2%             |
| Crawler node CPU           | Gauge            | > 80%            |
| Crawler node memory        | Gauge            | > 85%            |
| Network bandwidth          | Counter          | > 80% capacity   |
| Spider trap detections     | Counter          | > 100/hour       |
+---------------------------+------------------+------------------+
```

### Alerting Rules

```yaml
# Prometheus alerting rules (pseudo-config)

groups:
  - name: crawler_alerts
    rules:
      - alert: CrawlRateLow
        expr: rate(pages_crawled_total[5m]) < 300
        for: 10m
        labels:
          severity: warning
        annotations:
          summary: 'Crawl rate below threshold'

      - alert: HighErrorRate
        expr: >
          rate(crawl_errors_total[5m])
          / rate(crawl_attempts_total[5m]) > 0.05
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: 'Crawl error rate exceeds 5%'

      - alert: FrontierQueueOverflow
        expr: frontier_queue_depth > 10000000
        for: 30m
        labels:
          severity: warning
        annotations:
          summary: 'URL frontier queue depth exceeding 10M'

      - alert: StorageNearCapacity
        expr: storage_used_bytes / storage_capacity_bytes > 0.9
        for: 1h
        labels:
          severity: critical
        annotations:
          summary: 'Storage at 90% capacity'

      - alert: BloomFilterHighFPRate
        expr: bloom_filter_false_positive_rate > 0.02
        for: 1h
        labels:
          severity: warning
        annotations:
          summary: 'Bloom filter false positive rate exceeds 2%'
```

### Health Check Endpoints

```python
class CrawlerHealthCheck:
    def check(self):
        checks = {
            'frontier_accessible': self._check_frontier(),
            'storage_writable': self._check_storage(),
            'dns_resolving': self._check_dns(),
            'bloom_filter_loaded': self._check_bloom(),
            'kafka_connected': self._check_kafka(),
        }

        all_healthy = all(checks.values())
        return {
            'status': 'healthy' if all_healthy else 'degraded',
            'checks': checks,
            'metrics': {
                'pages_per_second': self.metrics.crawl_rate(),
                'queue_depth': self.frontier.total_size(),
                'error_rate': self.metrics.error_rate(),
                'uptime_seconds': self.metrics.uptime(),
            }
        }
```

---

## 13. Common Interview Follow-ups

### How to crawl the deep web?

```
The "deep web" refers to content not discoverable through standard link following:

1. Form-based content:
   - Identify search forms on pages
   - Generate queries from a dictionary of terms
   - Submit forms programmatically and crawl results

2. AJAX-loaded content:
   - Use headless browser to trigger dynamic loading
   - Intercept API calls made by the page
   - Directly call discovered APIs

3. Login-required content:
   - Not typically crawled by public crawlers
   - For internal crawlers: use authenticated sessions
   - Respect robots.txt and ToS

4. Database-driven content:
   - Discover URL patterns from sitemaps
   - Enumerate known ID patterns (/product/1, /product/2, ...)
   - Use site search features to discover content

Strategy:
  Surface web crawling provides links to deep web entry points.
  Specialized "deep web" crawlers focus on these entry points and
  use domain-specific strategies to discover hidden content.
```

### How to handle JavaScript-heavy sites?

```
Tiered rendering approach:

Tier 1: Static HTML (90% of pages)
  - Standard HTTP fetch
  - Fast and resource-efficient
  - Handles server-rendered content

Tier 2: Deferred rendering (8% of pages)
  - Download HTML first
  - Queue for headless browser rendering
  - Lower priority, higher resource cost

Tier 3: Full browser rendering (2% of pages)
  - Real-time headless browser (Playwright/Puppeteer)
  - For critical JS-heavy sites
  - Most expensive, limited throughput

Implementation:
  1. Fetch with HTTP client first
  2. Analyze response: check for JS framework markers,
     empty <body>, minimal text content
  3. If JS-heavy detected, route to headless browser pool
  4. Headless browser pool: 10-20 browser instances per node
  5. Cache domain-level rendering decisions

Cost comparison (per page):
  HTTP fetch:       ~0.001 CPU-seconds
  Headless browser: ~2-5 CPU-seconds (2000-5000x more expensive)
```

### How to detect and avoid crawler traps?

```
Detection strategies:

1. URL pattern analysis:
   - Track URL patterns per domain
   - Alert when a pattern generates > N URLs
   - Example: /calendar/YYYY/MM/DD generates infinite dates

2. Content similarity:
   - SimHash pages within the same domain
   - If > 80% of pages from a path are near-duplicates,
     likely a trap

3. Depth limiting:
   - Hard limit: never crawl beyond depth 16
   - Soft limit: reduce priority for pages beyond depth 8

4. Page-to-outlink ratio:
   - Normal page: 10-100 outlinks
   - Trap page: 1000+ outlinks (auto-generated navigation)

5. Cycle detection:
   - Track URL parameter patterns
   - Detect when same parameters appear in different orders

6. Response analysis:
   - Detect "soft 404s" (200 OK with "page not found" content)
   - Detect pages that redirect back to themselves

Avoidance:
  - Blacklist confirmed trap patterns per domain
  - Exponentially decrease priority for deep pages
  - Set per-domain page budget
  - Human review for flagged domains
```

### How to prioritize important pages?

```
Multi-signal priority scoring:

Signal 1: Link-based importance (PageRank)
  - Compute offline from link graph
  - Higher PageRank = more important page
  - Weight: 30%

Signal 2: Domain authority
  - Based on domain rank (Alexa, Majestic, etc.)
  - All pages on authoritative domains get a boost
  - Weight: 25%

Signal 3: Content freshness requirement
  - News sites: re-crawl every hour
  - Blogs: re-crawl every day
  - Static pages: re-crawl every month
  - Weight: 20%

Signal 4: Crawl depth
  - Shallower pages (fewer hops from seed) are more important
  - Inverse relationship with depth
  - Weight: 15%

Signal 5: User engagement signals (if available)
  - Click-through rate from search results
  - Time on page
  - Social shares
  - Weight: 10%

Combined score:
  priority = 0.30 * pagerank_score
           + 0.25 * domain_authority_score
           + 0.20 * freshness_urgency_score
           + 0.15 * depth_score
           + 0.10 * engagement_score
```

### How to implement incremental crawling?

```
Incremental crawling avoids re-downloading unchanged pages.

Technique 1: HTTP Conditional Requests
  Request:  GET /page HTTP/1.1
            If-Modified-Since: Thu, 01 Jan 2026 00:00:00 GMT
            If-None-Match: "etag-abc123"

  Response: 304 Not Modified  (no body, saves bandwidth)
       or:  200 OK (new content)

  Store ETag and Last-Modified from every response.

Technique 2: Content fingerprinting
  - Compute SimHash of previous crawl
  - Compute SimHash of new crawl
  - If Hamming distance = 0, page unchanged
  - Only update storage if content actually changed

Technique 3: Change detection frequency
  - Track change history per URL
  - Fit a model to predict next change
  - Schedule re-crawl just before expected change

Technique 4: Sitemap change tracking
  - Many sites publish <lastmod> in sitemaps
  - Compare <lastmod> with our last crawl time
  - Only re-crawl if <lastmod> is newer

Bandwidth savings:
  Without incremental: 500 TB/month (all pages re-downloaded)
  With incremental:    ~100 TB/month (only changed pages)
  Savings: ~80%
```

### How to build a search index from crawled data?

```html preview title="How to build a search index from crawled data?"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>How to build a search index from crawled data?</title>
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
      --motion-total: 2800ms;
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
      max-width: 1384px;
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
    svg { display: block; width: 100%; min-width: 1384px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>How to build a search index from crawled data?</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1384 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-web-crawler-4-4-title 11-web-crawler-4-4-desc">
        <title id="11-web-crawler-4-4-title">How to build a search index from crawled data?</title>
        <desc id="11-web-crawler-4-4-desc">Architecture diagram for How to build a search index from crawled data? illustrating relationships across Raw HTML (S3 / HDFS), Text Extract + Clean, Language Detection, Tokenize + Normalize and 3 related components.</desc>
        <defs>
          <pattern id="11-web-crawler-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="11-web-crawler-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="11-web-crawler-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="11-web-crawler-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="11-web-crawler-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#11-web-crawler-4-4-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 200,146 H 220 V 150 H 292" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#11-web-crawler-4-4-arrow-accent)"/>
        <path class="dd-line-muted" d="M 472,139 H 484 Q 492,139 492,131 V 100 Q 492,92 500,92 H 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 472,161 H 500 Q 508,161 508,169 V 190 Q 508,198 516,198 H 564" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 744,187 H 756 Q 764,187 764,179 V 106 Q 764,98 772,98 H 836" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 744,209 H 780 V 204 H 848" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 1000,192 H 1024 Q 1032,192 1032,184 V 150 Q 1032,142 1040,142 H 1104" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-4-4-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 200,146 H 220 V 150 H 292"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Raw HTML">
          <rect class="dd-mask" x="48" y="112" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="48" y="112" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="56" y="118" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="74" y="127" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="124" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Raw HTML</text>
          <text class="dd-txt-muted" x="124" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(S3 / HDFS)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Text Extract + Clean">
          <rect class="dd-mask" x="292" y="112" width="180" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="292" y="112" width="180" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="300" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="316" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="382" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Text Extract + Clean</text>
          <text class="dd-wm-accent" x="464" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Language Detection, Tokenize + Normalize">
          <rect class="dd-mask" x="572" y="60" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="572" y="60" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="580" y="66" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="594" y="75" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="656" y="103" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Language Detection</text>
          <rect class="dd-mask" x="564" y="160" width="180" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="564" y="160" width="180" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="572" y="166" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="586" y="175" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="654" y="209" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tokenize + Normalize</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Stop Word Removal + Stemming, Inverted Index">
          <rect class="dd-mask" x="836" y="64" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="836" y="64" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="844" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="858" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="924" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stop Word Removal +</text>
          <text class="dd-txt-ink" x="924" y="117" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stemming</text>
          <rect class="dd-mask" x="848" y="168" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="848" y="168" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="856" y="174" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="874" y="183" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="924" y="211" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Inverted Index</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Posting Lists">
          <rect class="dd-mask" x="1104" y="112" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1104" y="112" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1112" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1126" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1216" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Posting Lists</text>
          <text class="dd-txt-muted" x="1216" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">term -&gt; [(doc_id, tf, positions)]</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1344" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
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

---

## Summary

### Architecture Decision Record

```
+-------------------------+--------------------+-----------------------------+
| Component               | Technology Choice  | Rationale                   |
+-------------------------+--------------------+-----------------------------+
| URL Frontier            | Kafka + RocksDB    | Durable, distributed,       |
|                         |                    | horizontally scalable       |
+-------------------------+--------------------+-----------------------------+
| URL Deduplication       | Bloom Filter       | Space-efficient (1.14 GB    |
|                         | (Redis-backed)     | for 1B URLs at 1% FP)      |
+-------------------------+--------------------+-----------------------------+
| Content Deduplication   | SimHash (64-bit)   | Fast near-duplicate         |
|                         |                    | detection                   |
+-------------------------+--------------------+-----------------------------+
| Raw Content Store       | S3 with lifecycle  | Cheap, durable, tiered      |
+-------------------------+--------------------+-----------------------------+
| URL Metadata            | Cassandra          | High write throughput,      |
|                         |                    | partition by domain         |
+-------------------------+--------------------+-----------------------------+
| Search Index            | Elasticsearch      | Full-text search, real-time |
+-------------------------+--------------------+-----------------------------+
| Link Graph              | HDFS (batch) +     | PageRank computation +      |
|                         | Neo4j (queries)    | real-time traversal         |
+-------------------------+--------------------+-----------------------------+
| DNS Cache               | Local LRU +        | Multi-tier caching for      |
|                         | Memcached          | low-latency lookups         |
+-------------------------+--------------------+-----------------------------+
| Coordination            | ZooKeeper          | Leader election, config,    |
|                         |                    | health monitoring           |
+-------------------------+--------------------+-----------------------------+
| Monitoring              | Prometheus +       | Metrics, alerting,          |
|                         | Grafana            | dashboards                  |
+-------------------------+--------------------+-----------------------------+
```

### Key Trade-offs

```
1. Breadth vs Depth
   Broad crawling covers more domains; deep crawling captures more
   pages per domain. Balance with domain-specific crawl budgets.

2. Freshness vs Coverage
   Re-crawling existing pages competes with discovering new pages.
   Allocate ~70% budget to new URLs, ~30% to re-crawls.

3. Politeness vs Speed
   Aggressive crawling gets faster results but risks being blocked.
   Always err on the side of politeness.

4. Storage vs Compute
   Store raw HTML for reprocessing, or only store parsed content?
   Raw HTML enables reprocessing with improved parsers later.

5. Accuracy vs Space (Bloom Filter)
   Lower false positive rate requires more memory.
   1% FP at 1.14 GB is a reasonable trade-off for 1B URLs.

6. HTTP Fetch vs Headless Browser
   HTTP is 2000-5000x cheaper than headless rendering.
   Use headless only for confirmed JS-heavy sites.
```
