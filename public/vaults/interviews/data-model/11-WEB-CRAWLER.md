# Data Model: Web Crawler

A web crawler systematically discovers and downloads web pages by following links. The data model must manage a massive URL frontier, respect robots.txt policies, deduplicate content via fingerprinting, and track link structure. The system is write-heavy with billions of URLs and requires politeness controls to avoid overwhelming individual domains.

## High-Level Architecture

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
      <svg viewBox="0 0 960 1572" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-web-crawler-0-0-title 11-web-crawler-0-0-desc">
        <title id="11-web-crawler-0-0-title">High-Level Architecture</title>
        <desc id="11-web-crawler-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Seed URLs, URL Scheduler Priority Queue, URL Frontier PostgreSQL Partitioned by Domain, Robots Rules Cache and 9 related components.</desc>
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
        <rect class="dd-zone" x="296" y="48" width="388" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="308" y="52" width="108" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="362" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">SEED &amp; SCHEDULING</text>
        <rect class="dd-zone" x="360" y="252" width="260" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="372" y="256" width="60" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="402" y="265" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">FRONTIER</text>
        <rect class="dd-zone" x="396" y="424" width="184" height="284" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="408" y="428" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="458" y="437" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">POLITENESS &amp; DNS</text>
        <rect class="dd-zone" x="192" y="800" width="592" height="108" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="204" y="804" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="246" y="813" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CRAWL WORKERS</text>
        <path class="dd-line-muted" d="M 388,140 V 172 Q 388,180 396,180 H 482 Q 490,180 490,188 V 280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 592,144 V 188 Q 592,196 584,196 H 552 Q 544,196 544,204 V 280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 494,348 V 379 Q 494,384 489,384 H 489 Q 484,384 484,389 V 452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,520 V 548 Q 480,556 488,556 H 490 Q 498,556 498,564 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 441,692 V 720 Q 441,728 433,728 H 292 Q 284,728 284,736 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 476,692 V 738 Q 476,744 482,744 H 482 Q 488,744 488,750 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 511,692 V 752 Q 511,760 519,760 H 684 Q 692,760 692,768 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 288,892 V 920 Q 288,928 296,928 H 445 Q 453,928 453,936 V 1028" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#11-web-crawler-0-0-arrow-accent)"/>
        <path class="dd-line-link" d="M 488,892 V 1028" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow-link)"/>
        <path class="dd-line-link" d="M 696,892 V 952 Q 696,960 688,960 H 531 Q 523,960 523,968 V 1028" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 515,1096 V 1124 Q 515,1132 523,1132 H 588 Q 596,1132 596,1140 V 1216" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 588,1284 V 1314 Q 588,1320 594,1320 H 594 Q 600,1320 600,1326 V 1420" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 469,1096 V 1140 Q 469,1148 461,1148 H 400 Q 392,1148 392,1156 V 1216" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 384,1284 V 1328 Q 384,1336 392,1336 H 403 Q 411,1336 411,1344 V 1420" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 365,1420 V 1360 Q 365,1352 357,1352 H 180 Q 172,1352 172,1344 V 220 Q 172,212 180,212 H 428 Q 436,212 436,220 V 280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path data-motion-item data-step="6" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 288,892 V 920 Q 288,928 296,928 H 445 Q 453,928 453,936 V 1028"/>
        <rect class="dd-mask" x="552" y="232" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="600" y="241" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SELECT HIGHEST…</text>
        <rect class="dd-mask" x="506" y="584" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="534" y="593" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ALLOWED?</text>
        <rect class="dd-mask" x="342" y="909" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="370" y="918" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTP GET</text>
        <rect class="dd-mask" x="496" y="954" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="524" y="963" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTP GET</text>
        <rect class="dd-mask" x="582" y="941" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="610" y="950" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTP GET</text>
        <rect class="dd-mask" x="604" y="1168" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="640" y="1177" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NEW CONTENT</text>
        <rect class="dd-mask" x="180" y="776" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="208" y="785" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NEW URLS</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Seed URLs, URL Scheduler">
          <rect class="dd-mask" x="312" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="312" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="320" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="334" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="388" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Seed URLs</text>
          <rect class="dd-mask" x="516" y="76" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="76" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="524" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="542" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="592" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">URL Scheduler</text>
          <text class="dd-txt-muted" x="592" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Priority Queue</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: URL Frontier">
          <rect class="dd-mask" x="376" y="280" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="376" y="280" width="228" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="384" y="286" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="295" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="490" y="317" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">URL Frontier</text>
          <text class="dd-txt-muted" x="490" y="335" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL · Partitioned by Domain</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Robots Rules">
          <rect class="dd-mask" x="412" y="452" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="412" y="452" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="420" y="458" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="438" y="467" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="488" y="489" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Robots Rules</text>
          <text class="dd-txt-muted" x="488" y="507" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cache</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: DNS Cache">
          <rect class="dd-mask" x="412" y="624" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="412" y="624" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="420" y="630" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="438" y="639" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="488" y="661" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DNS Cache</text>
          <text class="dd-txt-muted" x="488" y="679" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Redis</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Worker 1, Worker 2, Worker N">
          <rect class="dd-mask" x="208" y="828" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="208" y="828" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="216" y="834" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="232" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="284" y="871" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Worker 1</text>
          <rect class="dd-mask" x="412" y="828" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="828" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="834" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="436" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="488" y="871" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Worker 2</text>
          <rect class="dd-mask" x="616" y="828" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="616" y="828" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="624" y="834" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="640" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="692" y="871" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Worker N</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Content Dedup">
          <rect class="dd-mask" x="412" y="1028" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="412" y="1028" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="420" y="1034" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="436" y="1043" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="488" y="1065" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content Dedup</text>
          <text class="dd-txt-muted" x="488" y="1083" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SimHash</text>
          <text class="dd-wm-accent" x="556" y="1090" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: HTML Parser, Crawled Pages">
          <rect class="dd-mask" x="312" y="1216" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="312" y="1216" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="320" y="1222" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="334" y="1231" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="388" y="1253" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HTML Parser</text>
          <text class="dd-txt-muted" x="388" y="1271" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Link Extractor</text>
          <rect class="dd-mask" x="516" y="1216" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="516" y="1216" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="524" y="1222" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="538" y="1231" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="592" y="1253" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Crawled Pages</text>
          <text class="dd-txt-muted" x="592" y="1271" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: S3, Outlinks">
          <rect class="dd-mask" x="516" y="1420" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="516" y="1420" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="524" y="1426" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="542" y="1435" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="592" y="1457" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">S3</text>
          <text class="dd-txt-muted" x="592" y="1475" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Raw HTML</text>
          <rect class="dd-mask" x="312" y="1420" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="312" y="1420" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="320" y="1426" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="334" y="1435" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="388" y="1457" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Outlinks</text>
          <text class="dd-txt-muted" x="388" y="1475" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL</text>
        </g>
        <line class="dd-rule" x1="40" y1="1520" x2="920" y2="1520" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1536" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1548" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1556" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="1548" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1556" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="1548" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1556" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## Table Responsibilities

| Table             | Purpose                                           | Storage                            | Key Characteristic                             |
| ----------------- | ------------------------------------------------- | ---------------------------------- | ---------------------------------------------- |
| **url_frontier**  | Queue of URLs to crawl, prioritized by importance | PostgreSQL (partitioned by domain) | Priority queue with per-domain politeness      |
| **crawled_pages** | Downloaded page content and metadata              | PostgreSQL + S3 for raw HTML       | Content-hashed for deduplication               |
| **robots_rules**  | Cached robots.txt rules per domain                | PostgreSQL                         | TTL-based refresh, checked before every fetch  |
| **dns_cache**     | Resolved DNS entries to avoid repeated lookups    | Redis / PostgreSQL                 | Short TTL, reduces DNS resolver load           |
| **outlinks**      | Links discovered on each crawled page             | PostgreSQL (partitioned by source) | Append-only, feeds new URLs back into frontier |

## Detailed Field Descriptions

### url_frontier

| Field            | Type                                          | Description                                                                                                                                             |
| ---------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| url_id           | BIGINT, PK                                    | Unique identifier for each URL. Auto-generated. Using a synthetic PK avoids indexing the full URL string as PK (URLs can be 2000+ chars).               |
| url              | TEXT, NOT NULL                                | The full URL to crawl. Normalized (lowercase scheme/host, sorted query params) to prevent duplicates like `HTTP://Example.com` vs `http://example.com`. |
| domain           | VARCHAR(255), INDEX                           | Extracted domain for politeness grouping. Indexed because the crawler must enforce per-domain crawl delays.                                             |
| priority         | FLOAT, INDEX                                  | Crawl priority (higher = more important). Computed from PageRank, freshness needs, and domain authority. Indexed for efficient dequeuing.               |
| depth            | INT                                           | Link depth from seed URLs. Limits how deep the crawler follows links. Prevents infinite crawling into low-value deep pages.                             |
| status           | ENUM('pending', 'crawling', 'done', 'failed') | Current crawl state. `crawling` prevents multiple workers from fetching the same URL simultaneously.                                                    |
| last_crawled_at  | TIMESTAMP, NULLABLE                           | When this URL was last successfully crawled. Null means never crawled. Used to calculate staleness.                                                     |
| next_crawl_at    | TIMESTAMP, INDEX                              | Earliest time this URL should be re-crawled. Derived from `change_frequency`. Indexed for the scheduler to find due URLs efficiently.                   |
| change_frequency | INTERVAL                                      | How often this page typically changes (e.g., daily, weekly). Learned from historical crawls by comparing content hashes across visits.                  |

**Why separate `domain` column?** Politeness requires that a crawler limits requests to a single domain (e.g., max 1 req/sec). Extracting `domain` into its own indexed column lets the scheduler group and throttle per-domain efficiently, rather than parsing it from the URL at query time.

### crawled_pages

| Field        | Type                       | Description                                                                                                                                                 |
| ------------ | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| page_id      | BIGINT, PK                 | Unique identifier per crawl attempt. A URL can have multiple entries if crawled multiple times.                                                             |
| url_id       | BIGINT, FK -> url_frontier | Which URL was crawled. Links back to the frontier for re-crawl scheduling.                                                                                  |
| content_hash | BIGINT                     | SimHash fingerprint of the page content. Used for near-duplicate detection. Two pages with Hamming distance < 3 on their SimHash are considered duplicates. |
| html_size    | INT                        | Size of downloaded HTML in bytes. Useful for monitoring storage growth and detecting anomalies (e.g., soft 404 pages returning tiny HTML).                  |
| title        | VARCHAR(512)               | Extracted `<title>` tag content. Stored for search index metadata without re-parsing the full HTML.                                                         |
| status_code  | SMALLINT                   | HTTP response code (200, 301, 404, 500, etc.). Used to decide whether to keep or discard the page and whether to re-crawl.                                  |
| crawled_at   | TIMESTAMP                  | When this page was fetched. Used for freshness calculations and change frequency learning.                                                                  |

**Why SimHash instead of SHA-256?** SHA-256 detects exact duplicates only. SimHash is a locality-sensitive hash: similar pages produce similar hashes. This lets us detect near-duplicates (e.g., pages differing only in ads or timestamps) by comparing Hamming distance, which is critical at web scale where millions of pages are near-identical.

### robots_rules

| Field            | Type             | Description                                                                                                                      |
| ---------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| domain           | VARCHAR(255), PK | The domain these rules apply to. One entry per domain since robots.txt is domain-scoped.                                         |
| rules_text       | TEXT             | Raw robots.txt content. Stored for debugging and re-parsing if rule interpretation logic changes.                                |
| crawl_delay_sec  | INT              | Requested delay between requests to this domain. Parsed from `Crawl-delay` directive. Overrides the default politeness interval. |
| allowed_paths    | TEXT[]           | Paths explicitly allowed (from `Allow:` directives). Checked before crawling any URL on this domain.                             |
| disallowed_paths | TEXT[]           | Paths disallowed (from `Disallow:` directives). If a URL matches any disallowed path, it is skipped.                             |
| fetched_at       | TIMESTAMP        | When robots.txt was last fetched. Used to determine staleness.                                                                   |
| expires_at       | TIMESTAMP        | When to re-fetch robots.txt. Typically `fetched_at + 24 hours`. Rules can change, so periodic refresh is necessary.              |

**Why cache robots.txt?** Fetching robots.txt before every page request would double the number of HTTP requests. Caching with a 24-hour TTL is the standard practice and reduces load on both the crawler and the target domain.

### dns_cache

| Field        | Type             | Description                                                                                                                                                         |
| ------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| domain       | VARCHAR(255), PK | The domain name to resolve. One entry per domain.                                                                                                                   |
| ip_addresses | TEXT[]           | Resolved IP addresses (may have multiple for load balancing). Stored as an array to support round-robin selection.                                                  |
| resolved_at  | TIMESTAMP        | When the DNS resolution was performed. Used to calculate cache freshness.                                                                                           |
| ttl_seconds  | INT              | DNS TTL from the authoritative response. Cache entry should be refreshed after this period. Respecting TTL ensures we follow DNS-based failover and load balancing. |

**Why a custom DNS cache?** At billions of URLs, the system makes millions of DNS queries per hour. OS-level DNS caching is not sufficient at this scale. A dedicated cache reduces resolver load and avoids hitting per-second query limits on upstream DNS servers.

### outlinks

| Field          | Type                        | Description                                                                                                                    |
| -------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| source_page_id | BIGINT, FK -> crawled_pages | The page these links were found on. Enables link graph analysis (e.g., PageRank computation).                                  |
| target_url     | TEXT                        | The discovered URL (after resolving relative paths). Will be normalized and inserted into url_frontier if not already present. |
| anchor_text    | VARCHAR(1024)               | The visible text of the hyperlink. Provides context about what the target page is about, useful for search ranking.            |
| discovered_at  | TIMESTAMP                   | When this link was found. Helps track link freshness and detect spam link injection over time.                                 |

**Why store anchor_text?** In search engines, anchor text from inbound links is one of the strongest signals for understanding what a page is about. Storing it at crawl time avoids re-downloading and re-parsing pages later.

## ER Diagram

```html preview title="ER Diagram"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ER Diagram</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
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
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1000px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 960px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">Data Model · Interviews</p>
    <h1>ER Diagram</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 812" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-web-crawler-1-1-title 11-web-crawler-1-1-desc">
        <title id="11-web-crawler-1-1-title">ER Diagram</title>
        <desc id="11-web-crawler-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across url_frontier, crawled_pages, outlinks, dns_cache and 1 related components.</desc>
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
        <path class="dd-line-muted" d="M 435,252 V 264 Q 435,272 427,272 H 256 Q 248,272 248,280 V 348" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 252,532 V 544 Q 252,552 260,552 H 476 Q 484,552 484,560 V 596" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 480,252 V 288 H 476 V 372" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 525,252 V 296 Q 525,304 533,304 H 704 Q 712,304 712,312 V 348" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <rect class="dd-mask" x="292" y="279" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="342" y="288" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE URL CRAWL…</text>
        <rect class="dd-mask" x="320" y="559" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="368" y="568" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE PAGE HAS…</text>
        <rect class="dd-mask" x="484" y="324" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="534" y="333" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· MANY URLS SHA…</text>
        <rect class="dd-mask" x="568" y="285" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="618" y="294" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· MANY URLS SHA…</text>
        <rect class="dd-mask" x="384" y="48" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="384" y="48" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="384" y1="92" x2="576" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="396" y="63" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="396" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">url_frontier</text>
        <text class="dd-txt-ink" x="396" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT url_id PK</text>
        <text class="dd-txt-ink" x="396" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT url</text>
        <text class="dd-txt-ink" x="396" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR domain</text>
        <text class="dd-txt-ink" x="396" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">FLOAT priority</text>
        <text class="dd-txt-ink" x="396" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT depth</text>
        <text class="dd-txt-ink" x="396" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="396" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP last_crawled_at</text>
        <text class="dd-txt-ink" x="396" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="152" y="348" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="152" y="348" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="152" y1="392" x2="344" y2="392" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="164" y="363" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="164" y="382" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">crawled_pages</text>
        <text class="dd-txt-ink" x="164" y="408" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT page_id PK</text>
        <text class="dd-txt-ink" x="164" y="426" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT url_id FK</text>
        <text class="dd-txt-ink" x="164" y="444" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT content_hash</text>
        <text class="dd-txt-ink" x="164" y="462" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT html_size</text>
        <text class="dd-txt-ink" x="164" y="480" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR title</text>
        <text class="dd-txt-ink" x="164" y="498" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">SMALLINT status_code</text>
        <text class="dd-txt-ink" x="164" y="516" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP crawled_at</text>
        <rect class="dd-mask" x="384" y="596" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="384" y="596" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="384" y1="640" x2="576" y2="640" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="396" y="611" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="396" y="630" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">outlinks</text>
        <text class="dd-txt-ink" x="396" y="656" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT source_page_id FK</text>
        <text class="dd-txt-ink" x="396" y="674" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT target_url</text>
        <text class="dd-txt-ink" x="396" y="692" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR anchor_text</text>
        <text class="dd-txt-ink" x="396" y="710" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP discovered_at</text>
        <rect class="dd-mask" x="384" y="372" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="384" y="372" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="384" y1="416" x2="576" y2="416" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="396" y="387" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="396" y="406" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">dns_cache</text>
        <text class="dd-txt-ink" x="396" y="432" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR domain PK</text>
        <text class="dd-txt-ink" x="396" y="450" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT ip_addresses</text>
        <text class="dd-txt-ink" x="396" y="468" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP resolved_at</text>
        <text class="dd-txt-ink" x="396" y="486" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT ttl_seconds</text>
        <rect class="dd-mask" x="616" y="348" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="616" y="348" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="616" y1="392" x2="808" y2="392" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="628" y="363" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="628" y="382" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">robots_rules</text>
        <text class="dd-txt-ink" x="628" y="408" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR domain PK</text>
        <text class="dd-txt-ink" x="628" y="426" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT rules_text</text>
        <text class="dd-txt-ink" x="628" y="444" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT crawl_delay_sec</text>
        <text class="dd-txt-ink" x="628" y="462" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT allowed_paths</text>
        <text class="dd-txt-ink" x="628" y="480" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT disallowed_paths</text>
        <text class="dd-txt-ink" x="628" y="498" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP fetched_at</text>
        <text class="dd-txt-ink" x="628" y="516" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP expires_at</text>
        <line class="dd-rule" x1="40" y1="760" x2="920" y2="760" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="776" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="786" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="794" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="786" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="794" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```


## Data Flow

### Crawling a URL (Main Loop)

```html preview title="Crawling a URL (Main Loop)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Crawling a URL (Main Loop)</title>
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
    <h1>Crawling a URL (Main Loop)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 2464" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-web-crawler-2-2-title 11-web-crawler-2-2-desc">
        <title id="11-web-crawler-2-2-title">Crawling a URL (Main Loop)</title>
        <desc id="11-web-crawler-2-2-desc">Architecture diagram for Crawling a URL (Main Loop) illustrating relationships across Scheduler selects highest-priority URLs status=pending, next_crawl_at &lt;= now, Group URLs by domain Enforce politeness delays, Check ro</desc>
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
        <path class="dd-line-muted" d="M 460,136 V 153 Q 460,156 463,156 H 463 Q 466,156 466,159 V 200" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 470,260 V 272 Q 470,280 462,280 H 462 Q 454,280 454,288 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 474,380 V 392 Q 474,400 466,400 H 458 Q 450,400 450,408 V 444" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#11-web-crawler-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 437,512 V 524 Q 437,532 429,532 H 372 Q 364,532 364,540 V 592" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 483,512 V 540 Q 483,548 491,548 H 556 Q 564,548 564,556 V 592" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 587,656 V 668 Q 587,676 595,676 H 700 Q 708,676 708,684 V 808 Q 708,816 700,816 H 497 Q 489,816 489,824 V 876" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 541,656 V 684 Q 541,692 533,692 H 465 Q 457,692 457,700 V 736" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 462,796 V 825 Q 462,832 455,832 H 454 Q 447,832 447,839 V 876" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 460,932 V 952 H 462 V 996" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 462,1056 V 1076 H 464 V 1120" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 464,1176 V 1196 H 460 V 1240" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 433,1308 V 1320 Q 433,1328 425,1328 H 342 Q 334,1328 334,1336 V 1388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 479,1308 V 1336 Q 479,1344 487,1344 H 572 Q 580,1344 580,1352 V 1388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 584,1444 V 1460 Q 584,1468 576,1468 H 468 Q 460,1468 460,1476 V 1528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 460,1584 V 1604 H 462 V 1648" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 462,1704 V 1724 H 460 V 1768" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 460,1832 V 1896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 460,1952 V 2016" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 440,2084 V 2096 Q 440,2104 432,2104 H 360 Q 352,2104 352,2112 V 2164" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 486,2084 V 2112 Q 486,2120 494,2120 H 542 Q 550,2120 550,2128 V 2164" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 338,1448 V 1476 Q 338,1484 346,1484 H 454 a 6,6 0 0,1 12,0 H 716 Q 724,1484 724,1492 V 2236 Q 724,2244 716,2244 H 511 Q 503,2244 503,2252 V 2320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 554,2224 V 2252 Q 554,2260 546,2260 H 509 a 6,6 0 0,0 -12,0 H 468 Q 460,2260 460,2268 V 2320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 356,2220 V 2268 Q 356,2276 364,2276 H 409 Q 417,2276 417,2284 V 2320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 474,380 V 392 Q 474,400 466,400 H 458 Q 450,400 450,408 V 444"/>
        <rect class="dd-mask" x="388" y="539" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="400" y="548" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="508" y="529" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="524" y="538" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="582" y="797" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="598" y="806" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="487" y="673" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="499" y="682" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="372" y="1335" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="384" y="1344" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="514" y="1325" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="530" y="1334" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="380" y="2111" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="396" y="2120" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="506" y="2101" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="518" y="2110" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Scheduler selects highest-priority URLs, Group URLs by domain, Check ro">
          <rect class="dd-mask" x="352" y="48" width="216" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="48" width="216" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="460" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scheduler selects</text>
          <text class="dd-txt-ink" x="460" y="89" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">highest-priority URLs</text>
          <text class="dd-txt-muted" x="460" y="107" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status=pending, next_crawl_at &lt;=</text>
          <text class="dd-txt-muted" x="460" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">now</text>
          <rect class="dd-mask" x="372" y="200" width="180" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="200" width="180" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="226" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Group URLs by domain</text>
          <text class="dd-txt-muted" x="462" y="244" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Enforce politeness delays</text>
          <rect class="dd-mask" x="364" y="324" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="324" width="196" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="349" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Check robots_rules for</text>
          <text class="dd-txt-ink" x="462" y="364" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">domain</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Allowed by, Mark status = done, DNS cache hit?">
          <rect class="dd-mask" x="384" y="444" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="444" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="450" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="412" y="459" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="460" y="481" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Allowed by</text>
          <text class="dd-txt-muted" x="460" y="499" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">robots.txt?</text>
          <rect class="dd-mask" x="280" y="592" width="168" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="592" width="168" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="364" y="618" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mark status = done</text>
          <text class="dd-txt-muted" x="364" y="636" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Skip permanently</text>
          <rect class="dd-mask" x="488" y="592" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="488" y="592" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="496" y="598" width="40" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="516" y="607" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="564" y="635" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DNS cache hit?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Use cached IP, DNS lookup">
          <rect class="dd-mask" x="392" y="876" width="136" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="392" y="876" width="136" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="460" y="908" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Use cached IP</text>
          <rect class="dd-mask" x="368" y="736" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="736" width="188" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="762" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DNS lookup</text>
          <text class="dd-txt-muted" x="462" y="780" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Store in dns_cache with TTL</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: HTTP GET page, Compute SimHash of content">
          <rect class="dd-mask" x="384" y="996" width="156" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="996" width="156" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="1022" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HTTP GET page</text>
          <text class="dd-txt-muted" x="462" y="1040" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Set status = crawling</text>
          <rect class="dd-mask" x="352" y="1120" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="1120" width="224" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="464" y="1152" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Compute SimHash of content</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Content hash, Update last_crawled_at, INSERT into crawled_pages">
          <rect class="dd-mask" x="384" y="1240" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1240" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="1246" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="412" y="1255" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="460" y="1277" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content hash</text>
          <text class="dd-txt-muted" x="460" y="1295" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">changed?</text>
          <rect class="dd-mask" x="236" y="1388" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="236" y="1388" width="196" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="334" y="1414" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update last_crawled_at</text>
          <text class="dd-txt-muted" x="334" y="1432" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Skip storage</text>
          <rect class="dd-mask" x="472" y="1388" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="1388" width="216" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="580" y="1420" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INSERT into crawled_pages</text>
          <rect class="dd-mask" x="352" y="1528" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="1528" width="216" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="460" y="1560" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Parse HTML, extract links</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: INSERT into outlinks, For each outlink">
          <rect class="dd-mask" x="372" y="1648" width="180" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="1648" width="180" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="1680" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INSERT into outlinks</text>
          <rect class="dd-mask" x="384" y="1768" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1768" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="1774" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="412" y="1783" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="460" y="1811" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">For each outlink</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Normalize URL, Already in">
          <rect class="dd-mask" x="392" y="1896" width="136" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="1896" width="136" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="460" y="1928" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Normalize URL</text>
          <rect class="dd-mask" x="384" y="2016" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="2016" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="2022" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="412" y="2031" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="460" y="2053" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Already in</text>
          <text class="dd-txt-muted" x="460" y="2071" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">frontier?</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Skip, INSERT with priority, Update url_frontier">
          <rect class="dd-mask" x="284" y="2164" width="136" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="284" y="2164" width="136" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="352" y="2196" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Skip</text>
          <rect class="dd-mask" x="460" y="2164" width="180" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="460" y="2164" width="180" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="550" y="2190" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INSERT with priority</text>
          <text class="dd-txt-muted" x="550" y="2208" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">depth = source_depth + 1</text>
          <rect class="dd-mask" x="368" y="2320" width="184" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="2320" width="184" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="460" y="2346" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update url_frontier</text>
          <text class="dd-txt-muted" x="460" y="2364" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status=done, next_crawl_at</text>
        </g>
        <line class="dd-rule" x1="40" y1="2412" x2="920" y2="2412" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="2428" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="2440" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="2448" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="2440" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="2448" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="2440" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="2448" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

**Why check content_hash before storing?** Many pages do not change between crawls. Comparing SimHash fingerprints avoids storing redundant copies and lets the crawler learn each page's actual change frequency, dynamically adjusting `next_crawl_at` to avoid wasting resources on static pages.

**Why partition url_frontier by domain?** The politeness constraint (max N requests per domain per second) means the scheduler must efficiently find the next eligible URL per domain. Partitioning by domain makes this query fast and avoids full-table scans across billions of URLs.
