# Data Model: Analytics Platform (Mixpanel/Amplitude)

A product analytics platform ingests billions of user events, resolves user identities across devices, and enables querying patterns like funnels, retention, and cohort analysis. The data model is optimized for append-heavy writes with ClickHouse's columnar engine, uses Redis for real-time identity resolution, and pre-aggregates common metrics to serve dashboards without scanning raw events. The core challenge is linking anonymous activity (before login) to identified users (after login) across multiple devices.

---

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
      max-width: 1028px;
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
    svg { display: block; width: 100%; min-width: 1028px; }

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
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1028 1336" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="32-analytics-platform-0-0-title 32-analytics-platform-0-0-desc">
        <title id="32-analytics-platform-0-0-title">High-Level Architecture</title>
        <desc id="32-analytics-platform-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Web SDK, iOS SDK, Android SDK, Collector / Validator and 9 related components.</desc>
        <defs>
          <pattern id="32-analytics-platform-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="32-analytics-platform-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="32-analytics-platform-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="32-analytics-platform-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="32-analytics-platform-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#32-analytics-platform-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="404" y="248" width="220" height="276" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="416" y="252" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="464" y="261" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">INGESTION LAYER</text>
        <path class="dd-line-muted" d="M 308,140 V 168 Q 308,176 316,176 H 462 Q 470,176 470,184 V 276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 508,140 V 189 Q 508,192 511,192 H 511 Q 514,192 514,195 V 276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 716,140 V 200 Q 716,208 708,208 H 566 Q 558,208 558,216 V 276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 518,340 V 373 Q 518,376 521,376 H 521 Q 524,376 524,379 V 444" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 528,508 V 536 Q 528,544 520,544 H 512 Q 504,544 504,552 V 612" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#32-analytics-platform-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 483,676 V 704 Q 483,712 475,712 H 184 Q 176,712 176,720 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 180,892 V 924 Q 180,932 188,932 H 404 Q 412,932 412,940 V 1016" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 511,676 V 720 Q 511,728 503,728 H 400 Q 392,728 392,736 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 539,676 V 736 Q 539,744 547,744 H 588 Q 596,744 596,752 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 567,676 V 752 Q 567,760 575,760 H 590 a 6,6 0 0,1 12,0 H 824 Q 832,760 832,768 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 836,896 V 940 Q 836,948 828,948 H 624 Q 616,948 616,956 V 1016" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 620,1080 V 1112 Q 620,1120 612,1120 H 529 Q 521,1120 521,1128 V 1188" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-0-0-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 528,508 V 536 Q 528,544 520,544 H 512 Q 504,544 504,552 V 612"/>
        <rect class="dd-mask" x="532" y="404" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="582" y="413" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ENRICH: GEO, DE…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Web SDK, iOS SDK, Android SDK">
          <rect class="dd-mask" x="232" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="232" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="240" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="254" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="308" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Web SDK</text>
          <rect class="dd-mask" x="436" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="436" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="444" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="458" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="512" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">iOS SDK</text>
          <rect class="dd-mask" x="640" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="640" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="648" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="662" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="716" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Android SDK</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Collector / Validator">
          <rect class="dd-mask" x="420" y="276" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="420" y="276" width="188" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="428" y="282" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="442" y="291" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="514" y="319" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collector / Validator</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Kafka">
          <rect class="dd-mask" x="440" y="444" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="440" y="444" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="448" y="450" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="466" y="459" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="516" y="487" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Stream Processor">
          <rect class="dd-mask" x="440" y="612" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="440" y="612" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="448" y="618" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="466" y="627" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="516" y="655" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stream Processor</text>
          <text class="dd-wm-accent" x="584" y="670" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Identity Resolution, Sessionization, Deduplication">
          <rect class="dd-mask" x="88" y="828" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="828" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="834" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="176" y="871" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Identity Resolution</text>
          <rect class="dd-mask" x="316" y="828" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="316" y="828" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="324" y="834" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="338" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="392" y="871" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sessionization</text>
          <rect class="dd-mask" x="520" y="828" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="520" y="828" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="528" y="834" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="542" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="596" y="871" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Deduplication</text>
          <rect class="dd-mask" x="724" y="828" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="724" y="828" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="732" y="834" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="748" y="843" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="832" y="865" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ClickHouse</text>
          <text class="dd-txt-muted" x="832" y="883" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">events + profiles · + aggregates</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Redis, Query Service">
          <rect class="dd-mask" x="336" y="1016" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="336" y="1016" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="344" y="1022" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="362" y="1031" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="412" y="1053" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis</text>
          <text class="dd-txt-muted" x="412" y="1071" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Identity Graph</text>
          <rect class="dd-mask" x="540" y="1016" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="540" y="1016" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="548" y="1022" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="562" y="1031" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="616" y="1059" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query Service</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Dashboard / API">
          <rect class="dd-mask" x="440" y="1188" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="440" y="1188" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="448" y="1194" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="462" y="1203" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="516" y="1231" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dashboard / API</text>
        </g>
        <line class="dd-rule" x1="40" y1="1284" x2="988" y2="1284" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1300" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1312" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1320" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1312" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1320" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1312" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1320" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

---

## Table Responsibilities

| Table                      | Purpose                                                         | Storage                                 | Key Characteristic                                                  |
| -------------------------- | --------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------- |
| **events**                 | Immutable raw product telemetry (`page_view`, `checkout`, etc.) | ClickHouse (`ReplacingMergeTree`)       | Columnar compression (10-100x), ordered for funnel/retention scans  |
| **identity_graph**         | Maps `anonymous_id` and `device_id` to canonical `distinct_id`  | Redis (hot) + ClickHouse (durable)      | Sub-millisecond lookup in stream processor on every ingested event  |
| **user_profiles**          | Latest user traits, cohort `first_seen_at`, and `anonymous_ids` | ClickHouse (`ReplacingMergeTree`)       | Deduplicated on `(project_id, distinct_id)` during background merge |
| **event_counts_minutely**  | Continuous rollups of event counts + HyperLogLog unique sketches| ClickHouse (`AggregatingMergeTree` MV)  | Serves `< 100ms` dashboard time-series queries without raw scans    |
| **experiment_assignments** | Variant exposure logs and goal conversion status per user       | ClickHouse (`ReplacingMergeTree`)       | Powers A/B conversion rates and statistical significance engines    |

---

## Detailed Field Descriptions

### events (ClickHouse `ReplacingMergeTree`)

| Column          | Type                    | Constraints / Engine Key                                       | Why It Exists                                                                                           |
| --------------- | ----------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| project_id      | UUID                    | Partition/Sorting key #1                                       | Hard multi-tenant isolation prefix so every customer query prunes other tenants' granules immediately.  |
| event_name      | LowCardinality(String)  | Sorting key #2                                                 | Dictionary-encoded action name; placing it early in `ORDER BY` skips 99% of data on funnel queries.     |
| distinct_id     | String                  | Sorting key #3                                                 | Canonical user identifier (resolved via `identity_graph`) grouping cross-device user journeys.          |
| event_time      | DateTime64(3)           | Partitioned `toYYYYMM(event_time)`, Sorting key #4             | Client-side business timestamp (clock-skew adjusted) used for funnels, retention, and late events.      |
| insert_id       | String                  | Sorting key #5 (dedup key)                                     | Client-generated UUID dropped in stream dedup and collapsed by `ReplacingMergeTree` on SDK retries.     |
| anonymous_id    | String                  | NOT NULL                                                       | Pre-login SDK cookie/install UUID preserved so pre-login events can be stitched retroactively.          |
| device_id       | String                  | NOT NULL                                                       | Hardware/browser identifier linking multiple anonymous sessions on the same device.                     |
| session_id      | UUID                    | Assigned by Streamizer                                         | Groups events separated by `<= 30` minutes of inactivity for session-duration and bounce metrics.       |
| properties_json | Map(String, String)     | Columnar dynamic sub-columns                                   | Arbitrary customer event properties (`plan`, `cart_value`) without per-tenant schema migrations.        |
| country / city  | LowCardinality(String)  | Enriched at Collector                                          | Derived from client IP at ingest (IP discarded afterward if privacy mode enabled).                      |
| device_info     | String (JSON)           | Enriched from User-Agent                                       | OS, browser, app version, and screen dimensions for platform breakdown charts.                          |

**Why `ORDER BY (project_id, event_name, distinct_id, event_time, insert_id)` in ClickHouse?** Unlike OLTP databases that create B-tree indexes per column, ClickHouse physically sorts columnar blocks on disk by the sorting key and keeps a sparse primary index in RAM (1 mark per 8,192 rows). Putting `(project_id, event_name, distinct_id)` first lets both single-event trends and per-user funnel window functions stream contiguous compressed blocks sequentially.

### identity_graph (Redis + ClickHouse) & user_profiles (ClickHouse)

| Column                         | Type             | Constraints                     | Why It Exists                                                                                           |
| ------------------------------ | ---------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| identity_graph.project_id      | UUID             | PK (composite)                  | Prevents `anonymous_id` collisions or cross-project identity leakage.                                   |
| identity_graph.alias_id        | STRING           | PK (composite, Redis Hash key)  | Either `anonymous_id` or `device_id` looked up on every incoming event in `< 1ms`.                      |
| identity_graph.distinct_id     | STRING           | NOT NULL                        | Canonical authenticated `user_id` written when the SDK fires `identify(user_id)`.                       |
| identity_graph.linked_at       | TIMESTAMP        | NOT NULL                        | Audit timestamp used to bound retroactive backfills of recent pre-login events.                         |
| user_profiles.project_id       | UUID             | PK (composite)                  | Tenant namespace.                                                                                       |
| user_profiles.distinct_id      | String           | PK (composite)                  | Canonical user profile key.                                                                             |
| user_profiles.anonymous_ids    | `Array(String)`  | NOT NULL                        | All known device/anonymous aliases merged into this profile.                                            |
| user_profiles.traits_json      | String (JSON)    | Merged on `identify`            | Latest mutable user attributes (`tier = "enterprise"`, `company = "Acme"`) for cohort filtering.        |
| user_profiles.first_seen_at    | DateTime64(3)    | Immutable once set              | Anchors Week-0 acquisition cohorts for N-week retention matrices.                                       |
| user_profiles.last_seen_at     | DateTime64(3)    | Updated by stream processor     | Powers DAU/WAU/MAU stickiness and churn-risk cohorts.                                                   |
| user_profiles.total_events     | UInt64           | Monotonic counter               | Power-user segmentation metric.                                                                         |

### event_counts_minutely (`AggregatingMergeTree`) & experiment_assignments

| Column                                | Type                                       | Constraints                  | Why It Exists                                                                                           |
| ------------------------------------- | ------------------------------------------ | ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| event_counts_minutely.project_id      | UUID                                       | PK (composite)               | Tenant partition prefix.                                                                                |
| event_counts_minutely.event_name      | LowCardinality(String)                     | PK (composite)               | Pre-aggregated event type.                                                                              |
| event_counts_minutely.minute_bucket   | DateTime                                   | PK (composite)               | `toStartOfMinute(event_time)`; supports rolling up to hourly/daily/monthly in milliseconds.             |
| event_counts_minutely.count           | `SimpleAggregateFunction(sum, UInt64)`     | Incremental sum              | Exact event count merged automatically even when late-arriving offline mobile events land days later.   |
| event_counts_minutely.unique_users    | `AggregateFunction(uniqHLL12, String)`     | 12 KB HyperLogLog sketch     | Unionable HLL sketch: merging 30 days of minute buckets yields unique monthly users without raw scans!  |
| experiment_assignments.project_id     | UUID                                       | PK (composite)               | Tenant namespace.                                                                                       |
| experiment_assignments.experiment_id  | UUID                                       | PK (composite)               | Experiment identifier.                                                                                  |
| experiment_assignments.distinct_id    | String                                     | PK (composite)               | Exposed user.                                                                                           |
| experiment_assignments.variant_key    | LowCardinality(String)                     | NOT NULL                     | Assigned bucket (`control`, `treatment_a`).                                                             |
| experiment_assignments.assigned_at    | DateTime64(3)                              | NOT NULL                     | Exposure timestamp; conversions are only counted if `conversion_time >= assigned_at`.                   |
| experiment_assignments.converted      | Boolean                                    | DEFAULT false                | Flipped to `true` when the user emits the experiment's target goal event.                               |
| experiment_assignments.converted_at   | Nullable(DateTime64(3))                    | NULLABLE                     | Time-to-convert metric for survival/experiment analysis.                                                |

---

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
      <svg viewBox="0 0 960 828" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="32-analytics-platform-1-1-title 32-analytics-platform-1-1-desc">
        <title id="32-analytics-platform-1-1-title">ER Diagram</title>
        <desc id="32-analytics-platform-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across identity_graph, events, user_profiles, event_counts_minutely and 1 related components.</desc>
        <defs>
          <pattern id="32-analytics-platform-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="32-analytics-platform-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="32-analytics-platform-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="32-analytics-platform-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="32-analytics-platform-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#32-analytics-platform-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 364,204 V 244 Q 364,252 356,252 H 338 Q 330,252 330,260 V 328" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#32-analytics-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 566,232 V 260 Q 566,268 558,268 H 398 Q 390,268 390,276 V 328" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#32-analytics-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 360,532 V 544 Q 360,552 368,552 H 472 Q 480,552 480,560 V 596" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#32-analytics-platform-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 626,232 V 276 Q 626,284 618,284 H 602 Q 594,284 594,292 V 336" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#32-analytics-platform-1-1-arrow)"/>
        <rect class="dd-mask" x="338" y="284" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="388" y="293" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RESOLVES ANON…</text>
        <rect class="dd-mask" x="428" y="249" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="478" y="258" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· GROUPS JOURNE…</text>
        <rect class="dd-mask" x="372" y="559" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="420" y="568" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· MATERIALIZED…</text>
        <rect class="dd-mask" x="634" y="252" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="684" y="261" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· TRACKS VARIAN…</text>
        <rect class="dd-mask" x="268" y="72" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="268" y="72" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="268" y1="116" x2="460" y2="116" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="280" y="87" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="280" y="106" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">identity_graph</text>
        <text class="dd-txt-ink" x="280" y="132" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID project_id PK</text>
        <text class="dd-txt-ink" x="280" y="150" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING alias_id PK</text>
        <text class="dd-txt-ink" x="280" y="168" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING distinct_id</text>
        <text class="dd-txt-ink" x="280" y="186" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP linked_at</text>
        <rect class="dd-mask" x="264" y="328" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="264" y="328" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="264" y1="372" x2="456" y2="372" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="276" y="343" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="276" y="362" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">events</text>
        <text class="dd-txt-ink" x="276" y="388" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID project_id PK</text>
        <text class="dd-txt-ink" x="276" y="406" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR event_name PK</text>
        <text class="dd-txt-ink" x="276" y="424" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING distinct_id PK</text>
        <text class="dd-txt-ink" x="276" y="442" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP event_time PK</text>
        <text class="dd-txt-ink" x="276" y="460" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING insert_id PK</text>
        <text class="dd-txt-ink" x="276" y="478" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING anonymous_id</text>
        <text class="dd-txt-ink" x="276" y="496" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING device_id</text>
        <text class="dd-txt-ink" x="276" y="514" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="500" y="48" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="500" y="48" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="500" y1="92" x2="692" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="512" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="512" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">user_profiles</text>
        <text class="dd-txt-ink" x="512" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID project_id PK</text>
        <text class="dd-txt-ink" x="512" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING distinct_id PK</text>
        <text class="dd-txt-ink" x="512" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ARRAY anonymous_ids</text>
        <text class="dd-txt-ink" x="512" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB traits_json</text>
        <text class="dd-txt-ink" x="512" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP first_seen_at</text>
        <text class="dd-txt-ink" x="512" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP last_seen_at</text>
        <text class="dd-txt-ink" x="512" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT total_events</text>
        <rect class="dd-mask" x="384" y="596" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="384" y="596" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="384" y1="640" x2="576" y2="640" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="396" y="611" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="396" y="630" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">event_counts_minutely</text>
        <text class="dd-txt-ink" x="396" y="656" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID project_id PK</text>
        <text class="dd-txt-ink" x="396" y="674" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR event_name PK</text>
        <text class="dd-txt-ink" x="396" y="692" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP minute_bucket PK</text>
        <text class="dd-txt-ink" x="396" y="710" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT count</text>
        <text class="dd-txt-ink" x="396" y="728" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">HLL_SKETCH unique_users</text>
        <rect class="dd-mask" x="496" y="336" width="196" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="496" y="336" width="196" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="496" y1="380" x2="692" y2="380" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="508" y="351" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="508" y="370" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">experiment_assignments</text>
        <text class="dd-txt-ink" x="508" y="396" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID project_id PK</text>
        <text class="dd-txt-ink" x="508" y="414" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID experiment_id PK</text>
        <text class="dd-txt-ink" x="508" y="432" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING distinct_id PK</text>
        <text class="dd-txt-ink" x="508" y="450" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR variant_key</text>
        <text class="dd-txt-ink" x="508" y="468" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP assigned_at</text>
        <text class="dd-txt-ink" x="508" y="486" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN converted</text>
        <text class="dd-txt-ink" x="508" y="504" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP converted_at</text>
        <line class="dd-rule" x1="40" y1="776" x2="920" y2="776" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="792" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="802" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="810" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="802" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="810" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## Data Flow

1. **Client SDK sends event** -- The SDK (web, iOS, Android) captures a user action and sends it to the collector endpoint with anonymous_id, device_id, event_name, properties, and a client-generated insert_id. Events are batched and sent every 10-30 seconds.

2. **Collector validates and enriches** -- The collector server:

   - Validates the event schema (required fields, types)
   - Performs geo-IP lookup to derive country/region/city
   - Parses user agent for device_info
   - Adjusts event_time for obvious clock skew (rejects events from the future)
   - Writes the event to Kafka for downstream processing

3. **Identity resolution** -- The stream processor queries the `identity_graph` in Redis:

   - If anonymous_id has a mapping, set distinct_id to the mapped value
   - If no mapping exists, use anonymous_id as a temporary distinct_id
   - When an `identify` call arrives (linking anonymous_id to a known user), update Redis and retroactively update recent events

4. **Sessionization** -- The stream processor groups events into sessions:

   - Events from the same distinct_id within 30 minutes of inactivity are assigned the same session_id
   - A gap of >30 minutes starts a new session
   - This is computed in the stream processor, not in the database

5. **Deduplication** -- Events with duplicate (project_id, insert_id) are dropped. This handles SDK retries. ClickHouse's ReplacingMergeTree provides eventual deduplication during compaction as a safety net.

6. **Write to ClickHouse** -- Deduplicated, enriched events are batch-inserted into the `events` table. ClickHouse handles millions of inserts per second with columnar compression.

7. **User profile update** -- The stream processor updates `user_profiles`:

   - Update last_seen_at and total_events
   - Merge new traits from `identify` or `set_profile` calls
   - Add newly discovered anonymous_ids to the array
   - ClickHouse ReplacingMergeTree handles deduplication on (project_id, distinct_id)

8. **Pre-aggregation** -- Materialized views in ClickHouse continuously aggregate new events into `event_counts_minutely`:

   - Group by (project_id, event_name, minute_bucket)
   - Increment count
   - Merge into unique_users HyperLogLog sketch
   - AggregatingMergeTree merges partial aggregates during background compaction

9. **Experiment tracking** -- When a user is assigned to an experiment variant, an `experiment_assignments` row is written. When the user completes the conversion goal (detected from events), converted=true and converted_at are set.

10. **Query service** -- Analysts and dashboards query the data:
    - **Simple metrics** (event counts, unique users): query event_counts_minutely
    - **Funnels** (step 1 → step 2 → step 3 conversion): query raw events, window-function by distinct_id
    - **Retention** (% of users who return in week 2, 3, 4): query events grouped by first_seen cohort
    - **Cohort analysis**: query user_profiles for trait-based segments, then join with events
    - **Experiment results**: query experiment_assignments, compute conversion rate per variant, run statistical significance test

### Event Ingestion Pipeline

```html preview title="Event Ingestion Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Event Ingestion Pipeline</title>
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
    <h1>Event Ingestion Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 2088" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="32-analytics-platform-2-2-title 32-analytics-platform-2-2-desc">
        <title id="32-analytics-platform-2-2-title">Event Ingestion Pipeline</title>
        <desc id="32-analytics-platform-2-2-desc">Architecture diagram for Event Ingestion Pipeline illustrating relationships across SDK captures user action, Batch events every 10-30s, Send to Collector endpoint, Validate schema and 15 related components.</desc>
        <defs>
          <pattern id="32-analytics-platform-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="32-analytics-platform-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="32-analytics-platform-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="32-analytics-platform-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="32-analytics-platform-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#32-analytics-platform-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 482,104 V 121 Q 482,124 479,124 H 479 Q 476,124 476,127 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 488,224 V 236 Q 488,244 480,244 H 480 Q 472,244 472,252 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 492,344 V 356 Q 492,364 484,364 H 476 Q 468,364 468,372 V 408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 485,464 V 484 H 480 V 528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,584 V 648" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,704 V 768" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,824 V 844 H 478 V 888" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,944 V 964 H 480 V 1008" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1064 V 1128" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 480,1184 V 1248" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#32-analytics-platform-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 457,1316 V 1328 Q 457,1336 449,1336 H 382 Q 374,1336 374,1344 V 1396" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 503,1316 V 1344 Q 503,1352 511,1352 H 582 Q 590,1352 590,1360 V 1396" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 378,1452 V 1468 Q 378,1476 386,1476 H 435 Q 443,1476 443,1484 V 1536" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 594,1456 V 1484 Q 594,1492 586,1492 H 505 Q 497,1492 497,1500 V 1536" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,1596 V 1616 H 480 V 1660" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 461,1728 V 1740 Q 461,1748 453,1748 H 356 Q 348,1748 348,1756 V 1808" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 507,1728 V 1756 Q 507,1764 515,1764 H 560 Q 568,1764 568,1772 V 1808" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 533,1864 V 1876 Q 533,1884 525,1884 H 362 Q 354,1884 354,1892 V 1944" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 603,1864 V 1900 H 600 V 1944" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-2-2-arrow)"/>
        <path data-motion-item data-step="6" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,1184 V 1248"/>
        <rect class="dd-mask" x="400" y="1343" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="416" y="1352" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="534" y="1333" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="546" y="1342" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="388" y="1755" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="404" y="1764" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="526" y="1745" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="538" y="1754" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: SDK captures user action, Batch events every 10-30s">
          <rect class="dd-mask" x="376" y="48" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="376" y="48" width="212" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SDK captures user action</text>
          <rect class="dd-mask" x="372" y="168" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="168" width="216" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="200" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Batch events every 10-30s</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Send to Collector endpoint, Validate schema">
          <rect class="dd-mask" x="368" y="288" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="288" width="224" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="320" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Send to Collector endpoint</text>
          <rect class="dd-mask" x="408" y="408" width="144" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="408" y="408" width="144" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="440" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Validate schema</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Geo-IP lookup, Parse user agent">
          <rect class="dd-mask" x="412" y="528" width="136" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="528" width="136" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="560" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Geo-IP lookup</text>
          <rect class="dd-mask" x="404" y="648" width="152" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="404" y="648" width="152" height="56" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="680" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Parse user agent</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Adjust clock skew, Write to Kafka">
          <rect class="dd-mask" x="400" y="768" width="160" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="768" width="160" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="800" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Adjust clock skew</text>
          <rect class="dd-mask" x="408" y="888" width="140" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="408" y="888" width="140" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="920" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Write to Kafka</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Stream Processor, Query Redis Identity Graph">
          <rect class="dd-mask" x="404" y="1008" width="152" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1008" width="152" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1040" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stream Processor</text>
          <rect class="dd-mask" x="368" y="1128" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="1128" width="224" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1160" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query Redis Identity Graph</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: anonymous_id, Set distinct_id from mapping, Use anonymous_id">
          <rect class="dd-mask" x="404" y="1248" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="1248" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="1254" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="432" y="1263" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="1285" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">anonymous_id</text>
          <text class="dd-txt-muted" x="480" y="1303" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">mapped?</text>
          <rect class="dd-mask" x="284" y="1396" width="180" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="284" y="1396" width="180" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="374" y="1421" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Set distinct_id from</text>
          <text class="dd-txt-ink" x="374" y="1436" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">mapping</text>
          <rect class="dd-mask" x="504" y="1396" width="172" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="1396" width="172" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="590" y="1422" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Use anonymous_id</text>
          <text class="dd-txt-muted" x="590" y="1440" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">as temporary distinct_id</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Assign session_id, Duplicate">
          <rect class="dd-mask" x="392" y="1536" width="172" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="1536" width="172" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="1562" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Assign session_id</text>
          <text class="dd-txt-muted" x="478" y="1580" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">30-min inactivity window</text>
          <rect class="dd-mask" x="404" y="1660" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1660" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="1666" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="432" y="1675" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="1697" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Duplicate</text>
          <text class="dd-txt-muted" x="480" y="1715" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">insert_id?</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Drop event, Batch insert to ClickHouse, Update user_profiles">
          <rect class="dd-mask" x="280" y="1808" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="1808" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="348" y="1840" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Drop event</text>
          <rect class="dd-mask" x="456" y="1808" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="456" y="1808" width="224" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="568" y="1840" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Batch insert to ClickHouse</text>
          <rect class="dd-mask" x="264" y="1944" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="264" y="1944" width="180" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="354" y="1976" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update user_profiles</text>
          <rect class="dd-mask" x="484" y="1944" width="216" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="484" y="1944" width="216" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="592" y="1970" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Materialized view updates</text>
          <text class="dd-txt-muted" x="592" y="1988" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">event_counts_minutely</text>
        </g>
        <line class="dd-rule" x1="40" y1="2036" x2="920" y2="2036" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="2052" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="2064" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="2072" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="2064" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="2072" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="265" y="2064" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="2072" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="2064" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="2072" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Identity Resolution Flow

```html preview title="Identity Resolution Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Identity Resolution Flow</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Identity Resolution Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 788" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="32-analytics-platform-3-3-title 32-analytics-platform-3-3-desc">
        <title id="32-analytics-platform-3-3-title">Identity Resolution Flow</title>
        <desc id="32-analytics-platform-3-3-desc">Architecture diagram for Identity Resolution Flow illustrating relationships across identify call arrives: anonymous_id + user_id, Store in Redis: anonymous_id -&gt; user_id, Store in Redis: device_id -&gt; user_id, Retroactiv</desc>
        <defs>
          <pattern id="32-analytics-platform-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="32-analytics-platform-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="32-analytics-platform-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="32-analytics-platform-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="32-analytics-platform-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#32-analytics-platform-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 242,108 V 125 Q 242,128 239,128 H 239 Q 236,128 236,131 V 204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 232,264 V 276 Q 232,284 240,284 H 250 Q 258,284 258,292 V 360" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 262,420 V 444 H 266 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 270,580 V 592 Q 270,600 278,600 H 472 Q 480,600 480,608 V 644" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 460,104 V 141 Q 460,144 463,144 H 463 Q 466,144 466,147 V 204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 470,260 V 292 Q 470,300 462,300 H 456 Q 448,300 448,308 V 360" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#32-analytics-platform-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 429,424 V 452 Q 429,460 437,460 H 478 Q 486,460 486,468 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 475,424 V 468 Q 475,476 483,476 H 692 Q 700,476 700,484 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 696,104 V 155 Q 696,160 701,160 H 701 Q 706,160 706,165 V 204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 710,260 V 308 Q 710,316 702,316 H 678 Q 670,316 670,324 V 360" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#32-analytics-platform-3-3-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 470,260 V 292 Q 470,300 462,300 H 456 Q 448,300 448,308 V 360"/>
        <rect class="dd-mask" x="494" y="484" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="510" y="493" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="576" y="457" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="588" y="466" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: identify call arrives:, New event arrives, Same user logs in on Device ">
          <rect class="dd-mask" x="144" y="48" width="196" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="144" y="48" width="196" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="242" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">identify call arrives:</text>
          <text class="dd-txt-muted" x="242" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">anonymous_id + user_id</text>
          <rect class="dd-mask" x="380" y="48" width="160" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="380" y="48" width="160" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="460" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">New event arrives</text>
          <rect class="dd-mask" x="580" y="48" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="580" y="48" width="232" height="56" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="696" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Same user logs in on Device</text>
          <text class="dd-txt-ink" x="696" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">B</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Store in Redis:, Look up anonymous_id in Redis, Store anonymous_id_B -&gt;">
          <rect class="dd-mask" x="152" y="204" width="168" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="152" y="204" width="168" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="236" y="230" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Store in Redis:</text>
          <text class="dd-txt-muted" x="236" y="248" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">anonymous_id -&gt; user_id</text>
          <rect class="dd-mask" x="360" y="204" width="204" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="360" y="204" width="204" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Look up anonymous_id in</text>
          <text class="dd-txt-ink" x="462" y="244" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis</text>
          <rect class="dd-mask" x="604" y="204" width="204" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="604" y="204" width="204" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="706" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Store anonymous_id_B -&gt;</text>
          <text class="dd-txt-ink" x="706" y="244" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">user_id</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Store in Redis:, Mapping exists?, Events from both devices">
          <rect class="dd-mask" x="184" y="360" width="148" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="184" y="360" width="148" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="258" y="386" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Store in Redis:</text>
          <text class="dd-txt-muted" x="258" y="404" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">device_id -&gt; user_id</text>
          <rect class="dd-mask" x="372" y="360" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="372" y="360" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="380" y="366" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="400" y="375" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="448" y="403" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mapping exists?</text>
          <rect class="dd-mask" x="564" y="360" width="212" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="564" y="360" width="212" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="670" y="386" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Events from both devices</text>
          <text class="dd-txt-muted" x="670" y="404" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">now attributed to same user</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Retroactively update, Resolve to canonical distinct_id, Use anonymous_i">
          <rect class="dd-mask" x="172" y="520" width="180" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="172" y="520" width="180" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="262" y="546" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Retroactively update</text>
          <text class="dd-txt-muted" x="262" y="564" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">recent events</text>
          <rect class="dd-mask" x="392" y="520" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="520" width="180" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="545" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Resolve to canonical</text>
          <text class="dd-txt-ink" x="482" y="560" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">distinct_id</text>
          <rect class="dd-mask" x="612" y="520" width="176" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="612" y="520" width="176" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="700" y="545" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Use anonymous_id as</text>
          <text class="dd-txt-ink" x="700" y="560" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">distinct_id</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Add anonymous_id to">
          <rect class="dd-mask" x="368" y="644" width="224" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="368" y="644" width="224" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="670" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Add anonymous_id to</text>
          <text class="dd-txt-muted" x="480" y="688" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">user_profiles.anonymous_ids array</text>
        </g>
        <line class="dd-rule" x1="40" y1="736" x2="920" y2="736" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="752" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="764" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="772" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="764" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="772" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="265" y="764" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="772" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="764" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="772" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## Interview Discussion Points

**Q: Why ClickHouse instead of Postgres or BigQuery?**
ClickHouse is purpose-built for analytics: columnar storage compresses 10-100x, vectorized query execution scans billions of rows in seconds, and MergeTree engines handle millions of inserts per second without write amplification. Postgres would collapse under this write volume. BigQuery works but has query latency (seconds, not milliseconds) and cost-per-query pricing that becomes expensive for interactive dashboards.

**Q: How does identity resolution handle merging two identified users?**
If user_123 and user_456 turn out to be the same person (e.g., same email detected), you perform an identity merge: choose a canonical ID, update all identity_graph mappings, and asynchronously update historical events. This is the hardest part of identity resolution and can create cascading merges.

**Q: Why HyperLogLog instead of exact unique counts?**
For a query like "unique users who viewed the homepage in the last 30 days," exact counting requires holding all distinct_ids in memory (potentially millions). HLL provides ~2% accuracy with 12 KB. For dashboard-level analytics, this is more than sufficient. When exact counts are needed (e.g., billing), use exact COUNT(DISTINCT) on smaller result sets.

**Q: How do you handle late-arriving events?**
Events can arrive hours or days late (mobile app in offline mode). The event_time (client timestamp) is used for analytics queries, not the insertion time. Pre-aggregated tables need to handle re-aggregation: when a late event arrives for a past minute_bucket, the aggregate is updated. AggregatingMergeTree handles this naturally by merging partial aggregates.

**Q: How do you ensure data freshness for dashboards?**
The pipeline is real-time: events flow through Kafka → stream processor → ClickHouse with end-to-end latency of 1-5 seconds. Pre-aggregated tables are updated continuously via materialized views. Dashboard queries hit pre-aggregated tables for <100ms response times.
