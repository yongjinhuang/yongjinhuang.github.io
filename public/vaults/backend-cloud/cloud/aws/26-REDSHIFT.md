# Redshift (Data Warehouse)

Redshift is a fully managed, petabyte-scale columnar data warehouse built for online analytical processing (OLAP). It uses massively parallel processing (MPP) to execute complex queries across large datasets in seconds. Under the hood, Redshift stores data in columns rather than rows, which dramatically reduces I/O for analytical queries that scan a small number of columns across billions of rows. It is not a replacement for RDS or DynamoDB -- Redshift is purpose-built for analytics, reporting, and BI workloads, not transactional (OLTP) operations.

---

## 1. Architecture

Redshift uses a leader-compute node architecture:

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
      --motion-total: 1680ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 508" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="26-redshift-0-0-title 26-redshift-0-0-desc">
        <title id="26-redshift-0-0-title">Architecture</title>
        <desc id="26-redshift-0-0-desc">Architecture diagram for 1. Architecture illustrating relationships across Client (SQL / JDBC / ODBC), Leader Node (Parses SQL, builds MPP query plan, aggregates results), Compute Node 0 (2-16 Slices), Compute Node 1 (2-</desc>
        <defs>
          <pattern id="26-redshift-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="26-redshift-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="26-redshift-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="26-redshift-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="26-redshift-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#26-redshift-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,112 V 132 H 484 V 176" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#26-redshift-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 421,260 V 272 Q 421,280 413,280 H 296 Q 288,280 288,288 V 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-redshift-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 476,260 V 290 Q 476,296 482,296 H 482 Q 488,296 488,302 V 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-redshift-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 531,260 V 304 Q 531,312 539,312 H 664 Q 672,312 672,320 V 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-redshift-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,112 V 132 H 484 V 176"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client (SQL / JDBC / ODBC)">
          <rect class="dd-mask" x="368" y="48" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="48" width="224" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client (SQL / JDBC / ODBC)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Leader Node">
          <rect class="dd-mask" x="364" y="176" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="176" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="182" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="386" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="480" y="215" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Leader Node</text>
          <text class="dd-txt-muted" x="480" y="233" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Parses SQL, builds MPP query plan,</text>
          <text class="dd-txt-muted" x="480" y="246" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">aggregates results)</text>
          <text class="dd-wm-accent" x="588" y="254" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Compute Node 0, Compute Node 1, Compute Node 2">
          <rect class="dd-mask" x="212" y="356" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="212" y="356" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="220" y="362" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="234" y="371" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="288" y="393" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Compute Node 0</text>
          <text class="dd-txt-muted" x="288" y="411" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(2-16 Slices)</text>
          <rect class="dd-mask" x="404" y="356" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="356" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="362" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="371" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="393" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Compute Node 1</text>
          <text class="dd-txt-muted" x="480" y="411" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(2-16 Slices)</text>
          <rect class="dd-mask" x="596" y="356" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="356" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="604" y="362" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="618" y="371" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="672" y="393" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Compute Node 2</text>
          <text class="dd-txt-muted" x="672" y="411" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(2-16 Slices)</text>
        </g>
        <line class="dd-rule" x1="40" y1="456" x2="920" y2="456" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="472" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="484" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="484" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="484" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

- **Leader node**: Receives client connections, parses SQL, generates optimized query plans, distributes work to compute nodes, and aggregates results. Does not store user data.
- **Compute nodes**: Store data in columnar format and execute query fragments in parallel. Each node is divided into **slices**, where each slice processes a portion of the data independently.
- **Slices**: The unit of parallelism. A node with 16 slices can process 16 data partitions concurrently. Distribution keys determine which slice owns which rows.

---

## 2. Node Types

| Node Type | Storage                                          | Best For                           | Notes                                                   |
| --------- | ------------------------------------------------ | ---------------------------------- | ------------------------------------------------------- |
| **RA3**   | Managed storage (S3-backed with local SSD cache) | Most workloads                     | Decouple compute from storage, scale independently      |
| **DC2**   | Local NVMe SSD                                   | Small datasets needing low latency | Fixed storage per node, cost-effective under ~1 TB      |
| **DS2**   | Local HDD                                        | Legacy only                        | Deprecated in favor of RA3, do not use for new clusters |

**Decision rule:** Use RA3 for new clusters. RA3 nodes cache hot data on local SSD and spill cold data to S3, giving you effectively unlimited storage without managing disk capacity. DC2 is only worth it for small, latency-sensitive workloads where you want everything on local SSD.

---

## 3. Redshift Serverless

Serverless eliminates cluster management entirely. You create a **namespace** (database, schemas, users) and a **workgroup** (compute capacity in RPUs).

```bash
# Create a namespace (storage layer)
aws redshift-serverless create-namespace \
  --namespace-name analytics \
  --admin-username admin \
  --admin-user-password 'SecurePass123!' \
  --db-name warehouse

# Create a workgroup (compute layer)
aws redshift-serverless create-workgroup \
  --workgroup-name analytics-wg \
  --namespace-name analytics \
  --base-capacity 32
```

| Feature        | Provisioned                      | Serverless                               |
| -------------- | -------------------------------- | ---------------------------------------- |
| **Pricing**    | Per-node per-hour                | Per RPU-hour (only when queries run)     |
| **Scaling**    | Manual or elastic resize         | Automatic                                |
| **Management** | You manage nodes, WLM, VACUUM    | AWS manages everything                   |
| **Use case**   | Predictable, sustained workloads | Bursty, intermittent, or getting started |

Serverless is ideal when you do not want to tune cluster sizing, or when query volume is unpredictable. For steady, high-throughput pipelines, provisioned clusters with reserved instances are cheaper.

---

## 4. Distribution Styles

Distribution determines how rows are spread across compute nodes. Getting this wrong causes expensive data redistribution during joins.

| Style    | How It Works                                                                              | When to Use                                                             |
| -------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **AUTO** | Redshift chooses (starts as ALL for small tables, switches to EVEN or KEY as table grows) | Default, good starting point                                            |
| **KEY**  | Rows with the same key value go to the same node                                          | Large fact tables joined on a specific column (e.g., `customer_id`)     |
| **EVEN** | Round-robin across all slices                                                             | Tables not joined with others, or when no good key exists               |
| **ALL**  | Full copy on every node                                                                   | Small dimension tables (< ~5M rows) frequently joined with large tables |

```sql
-- KEY distribution on the join column
CREATE TABLE orders (
  order_id    BIGINT,
  customer_id BIGINT,
  order_date  DATE,
  total       DECIMAL(12,2)
)
DISTKEY(customer_id)
SORTKEY(order_date);

-- ALL distribution for a small dimension table
CREATE TABLE regions (
  region_id   INT,
  region_name VARCHAR(100)
)
DISTSTYLE ALL;
```

**Key principle:** Co-locate rows that are frequently joined together on the same node to avoid network shuffles. Distribute large fact tables by the most common join key.

---

## 5. Sort Keys

Sort keys determine the physical order of data on disk. Redshift uses zone maps (min/max metadata per 1 MB block) to skip blocks that cannot contain matching rows.

| Type            | Behavior                                                            | Best For                                                                      |
| --------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **Compound**    | Data sorted by columns in order (col1, then col2 within col1, etc.) | Range-restricted queries on a leading column (e.g., `WHERE date BETWEEN ...`) |
| **Interleaved** | Equal weight to each column in the key                              | Queries that filter on different columns unpredictably                        |

```sql
-- Compound sort key: queries filtering on event_date benefit most
CREATE TABLE events (
  event_id   BIGINT,
  event_date DATE,
  user_id    BIGINT,
  event_type VARCHAR(50)
)
SORTKEY(event_date, user_id);

-- Interleaved sort key: queries filter on any of these columns
CREATE TABLE logs (
  log_id     BIGINT,
  log_date   DATE,
  severity   VARCHAR(10),
  service    VARCHAR(50)
)
INTERLEAVED SORTKEY(log_date, severity, service);
```

**Practical advice:** Use compound sort keys in most cases. Interleaved keys have higher maintenance cost (VACUUM REINDEX is expensive) and are rarely worth the trade-off unless you genuinely have unpredictable filter patterns across multiple columns.

---

## 6. Columnar Storage and Compression

Redshift stores data by column, not by row. A query like `SELECT AVG(price) FROM orders` reads only the `price` column, skipping all others entirely.

Each column can have a compression encoding:

| Encoding      | Description                                          | Good For                                                             |
| ------------- | ---------------------------------------------------- | -------------------------------------------------------------------- |
| **AZ64**      | Amazon's proprietary encoding for numeric/date types | Default for numeric types, excellent compression                     |
| **LZO**       | General-purpose compression                          | VARCHAR columns with varied content                                  |
| **ZSTD**      | High compression ratio                               | Large VARCHAR, general use                                           |
| **BYTEDICT**  | Dictionary encoding                                  | Columns with fewer than ~256 distinct values                         |
| **RUNLENGTH** | Run-length encoding                                  | Columns with many consecutive repeated values (e.g., sorted columns) |
| **RAW**       | No compression                                       | Columns used in SORTKEY (sometimes recommended)                      |

```sql
-- Specify encodings explicitly
CREATE TABLE sales (
  sale_id    BIGINT ENCODE AZ64,
  product    VARCHAR(200) ENCODE ZSTD,
  category   VARCHAR(50) ENCODE BYTEDICT,
  amount     DECIMAL(12,2) ENCODE AZ64,
  sale_date  DATE ENCODE AZ64
);

-- Let Redshift recommend encodings for an existing table
ANALYZE COMPRESSION sales;
```

---

## 7. COPY Command (Bulk Loading)

COPY is the primary mechanism for loading data into Redshift. It reads from S3, DynamoDB, EMR, or remote hosts in parallel across all slices.

```sql
-- Load from S3 (Parquet, auto-detect compression)
COPY orders
FROM 's3://my-bucket/data/orders/'
IAM_ROLE 'arn:aws:iam::123456789012:role/redshift-s3-role'
FORMAT AS PARQUET;

-- Load CSV with options
COPY orders
FROM 's3://my-bucket/data/orders.csv.gz'
IAM_ROLE 'arn:aws:iam::123456789012:role/redshift-s3-role'
CSV
GZIP
IGNOREHEADER 1
DATEFORMAT 'auto'
TIMEFORMAT 'auto'
MAXERROR 100;

-- Load from DynamoDB
COPY users
FROM 'dynamodb://UserTable'
IAM_ROLE 'arn:aws:iam::123456789012:role/redshift-dynamo-role'
READRATIO 50;
```

**Performance tips for COPY:**

- Split input files so the number of files is a multiple of the number of slices (e.g., 16 slices = 16, 32, 48 files).
- Use compressed files (GZIP, LZO, ZSTD, BZIP2).
- Prefer columnar formats (Parquet, ORC) over CSV for large loads.
- Use a manifest file to explicitly list files and avoid loading stale data.
- Run `ANALYZE` after every significant load to update statistics.

---

## 8. UNLOAD (Exporting to S3)

```sql
-- Export query results to S3 as Parquet
UNLOAD ('SELECT * FROM orders WHERE order_date >= ''2025-01-01''')
TO 's3://my-bucket/exports/orders/'
IAM_ROLE 'arn:aws:iam::123456789012:role/redshift-s3-role'
FORMAT AS PARQUET
PARTITION BY (order_date);

-- Export as compressed CSV
UNLOAD ('SELECT * FROM orders')
TO 's3://my-bucket/exports/orders_csv/'
IAM_ROLE 'arn:aws:iam::123456789012:role/redshift-s3-role'
CSV
GZIP
HEADER
PARALLEL ON;
```

UNLOAD writes in parallel across all slices, producing multiple files. Use `PARALLEL OFF` only if you need a single output file (slower).

---

## 9. Concurrency Scaling

When query queues are full, Redshift can automatically spin up additional transient clusters to handle burst read traffic. You get one hour of free concurrency scaling credits per cluster per day.

- Kicks in when queries start queuing in a concurrency-scaling-enabled WLM queue
- Additional clusters are read-only replicas of your data
- Applies only to **read queries** -- write operations (INSERT, COPY, DELETE) always run on the main cluster
- Beyond free credits, you pay the per-second on-demand rate

---

## 10. Workload Management (WLM)

WLM controls how queries are queued and allocated memory. You define queues with different concurrency levels and memory allocation.

| WLM Mode          | Description                                                     |
| ----------------- | --------------------------------------------------------------- |
| **Automatic WLM** | Redshift manages concurrency and memory per queue (recommended) |
| **Manual WLM**    | You set concurrency slots and memory percentage per queue       |

```sql
-- Check current WLM configuration
SELECT * FROM stv_wlm_service_class_config;

-- See which queries are running in which queue
SELECT * FROM stv_wlm_query_state;

-- Route a query to a specific queue via query group
SET query_group TO 'etl-jobs';
SELECT COUNT(*) FROM large_fact_table;
RESET query_group;
```

Use **automatic WLM** unless you have a specific reason to manually tune. Assign query groups or user groups to route queries to specific queues for workload isolation (e.g., separate ETL pipelines from BI dashboards).

---

## 11. Redshift Spectrum

Spectrum lets you query data in S3 directly using external tables, without loading it into Redshift. It uses a shared pool of compute resources independent of your cluster.

```sql
-- Create an external schema pointing to a Glue Data Catalog database
CREATE EXTERNAL SCHEMA spectrum_schema
FROM DATA CATALOG
DATABASE 'my_datalake'
IAM_ROLE 'arn:aws:iam::123456789012:role/redshift-spectrum-role'
CREATE EXTERNAL DATABASE IF NOT EXISTS;

-- Create an external table
CREATE EXTERNAL TABLE spectrum_schema.web_logs (
  user_id      BIGINT,
  request_time TIMESTAMP,
  url          VARCHAR(1000),
  status_code  INT,
  user_agent   VARCHAR(500)
)
STORED AS PARQUET
LOCATION 's3://my-datalake/web-logs/';

-- Query external data joined with local Redshift data
SELECT o.customer_id, COUNT(w.url)
FROM orders o
JOIN spectrum_schema.web_logs w ON o.customer_id = w.user_id
WHERE o.order_date >= '2025-01-01'
GROUP BY o.customer_id;
```

**Spectrum pricing:** $5 per TB of data scanned in S3. Use columnar formats (Parquet/ORC) and partition your data to minimize scan volume. Spectrum requires a Glue Data Catalog -- your IAM role needs both S3 and Glue permissions.

---

## 12. Materialized Views

Materialized views precompute and store query results. Redshift can automatically rewrite incoming queries to use materialized views when possible.

```sql
-- Create a materialized view
CREATE MATERIALIZED VIEW daily_sales AS
SELECT order_date, product_id, SUM(amount) AS total_sales, COUNT(*) AS order_count
FROM orders
GROUP BY order_date, product_id;

-- Refresh manually
REFRESH MATERIALIZED VIEW daily_sales;

-- Auto-refresh when base tables change
CREATE MATERIALIZED VIEW daily_sales_auto
AUTO REFRESH YES
AS
SELECT order_date, product_id, SUM(amount) AS total_sales
FROM orders
GROUP BY order_date, product_id;
```

---

## 13. Data Sharing

Data sharing allows read-only access to live data across Redshift clusters without copying. Works across provisioned clusters, serverless workgroups, and even across AWS accounts.

```sql
-- On the producer cluster
CREATE DATASHARE sales_share;
ALTER DATASHARE sales_share ADD SCHEMA public;
ALTER DATASHARE sales_share ADD TABLE public.orders;
ALTER DATASHARE sales_share ADD TABLE public.customers;

-- Grant access to a consumer cluster namespace
GRANT USAGE ON DATASHARE sales_share TO NAMESPACE 'consumer-namespace-guid';

-- On the consumer cluster
CREATE DATABASE shared_sales FROM DATASHARE sales_share
OF NAMESPACE 'producer-namespace-guid';

-- Query shared data (read-only)
SELECT * FROM shared_sales.public.orders LIMIT 10;
```

---

## 14. Common CLI Commands

```bash
# Create a provisioned cluster
aws redshift create-cluster \
  --cluster-identifier analytics-cluster \
  --node-type ra3.xlplus \
  --number-of-nodes 3 \
  --master-username admin \
  --master-user-password 'SecurePass123!' \
  --db-name warehouse \
  --iam-roles 'arn:aws:iam::123456789012:role/redshift-role'

# Describe cluster status
aws redshift describe-clusters \
  --cluster-identifier analytics-cluster \
  --query 'Clusters[0].{Status:ClusterStatus,Endpoint:Endpoint.Address,Nodes:NumberOfNodes}'

# Resize cluster (elastic resize for quick node count changes)
aws redshift resize-cluster \
  --cluster-identifier analytics-cluster \
  --cluster-type multi-node \
  --node-type ra3.xlplus \
  --number-of-nodes 6

# Pause cluster (stop billing for compute)
aws redshift pause-cluster --cluster-identifier analytics-cluster

# Resume a paused cluster
aws redshift resume-cluster --cluster-identifier analytics-cluster

# Create a manual snapshot
aws redshift create-cluster-snapshot \
  --cluster-identifier analytics-cluster \
  --snapshot-identifier analytics-snap-20250301

# Execute SQL via Data API (no JDBC connection needed)
aws redshift-data execute-statement \
  --cluster-identifier analytics-cluster \
  --database warehouse \
  --db-user admin \
  --sql "SELECT COUNT(*) FROM orders WHERE order_date = '2025-03-01'"

# Check statement status
aws redshift-data describe-statement --id <statement-id>

# Get results from a completed statement
aws redshift-data get-statement-result --id <statement-id>

# Delete a cluster
aws redshift delete-cluster \
  --cluster-identifier analytics-cluster \
  --skip-final-cluster-snapshot
```

---

## 15. VACUUM and ANALYZE

After bulk operations (COPY, DELETE, UPDATE), Redshift does not automatically reclaim disk space or update statistics. You must run these maintenance commands.

```sql
-- VACUUM: reclaim space and re-sort rows
VACUUM FULL orders;           -- Re-sort and reclaim space
VACUUM DELETE ONLY orders;    -- Reclaim space only (faster)
VACUUM SORT ONLY orders;      -- Re-sort only
VACUUM REINDEX orders;        -- Rebuild interleaved sort key index (expensive)

-- ANALYZE: update table statistics for the query optimizer
ANALYZE orders;
ANALYZE PREDICATE COLUMNS orders;  -- Only analyze columns used in predicates

-- Check table health: storage, skew, unsorted percentage
SELECT "table", size, pct_used, unsorted, skew_rows
FROM svv_table_info
WHERE "table" = 'orders';
```

**Run ANALYZE after every significant COPY or bulk operation.** Without current statistics, the query planner makes poor decisions (wrong join strategies, bad distribution choices).

---

## 16. Common Gotchas

| Gotcha                                   | Details                                                                                                                                                                                |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Leader-node-only functions**           | Some functions (e.g., certain system catalog queries, `CURRENT_SCHEMA`) run only on the leader node. If used in a query against large datasets, the leader becomes a bottleneck.       |
| **VACUUM and ANALYZE are not automatic** | Unlike PostgreSQL with autovacuum, Redshift requires you to schedule VACUUM and ANALYZE. Skipping them degrades query performance over time.                                           |
| **Commit queue contention**              | Redshift serializes commits. Lots of small single-row INSERTs cause commit queue bottlenecks. Batch writes with COPY instead.                                                          |
| **Not for OLTP**                         | Single-row lookups, frequent small updates, and high-concurrency short transactions are anti-patterns. Use RDS/Aurora/DynamoDB for OLTP.                                               |
| **Cross-AZ data transfer costs**         | Multi-AZ deployments or Spectrum queries across AZs incur data transfer charges.                                                                                                       |
| **Concurrency limits**                   | Default concurrency is low (5-50 queries depending on WLM config). Design dashboards to cache results rather than hit Redshift directly.                                               |
| **Resize downtime**                      | Classic resize copies data to a new cluster (hours of downtime). Use elastic resize for faster node count changes (minutes), but it only supports same node type.                      |
| **Sort key maintenance**                 | Interleaved sort keys require expensive VACUUM REINDEX operations. Compound sort keys are much cheaper to maintain.                                                                    |
| **Distribution key changes**             | You cannot ALTER a distribution key. Changing it requires recreating the table via deep copy (`CREATE TABLE new AS SELECT ... FROM old`).                                              |
| **Distribution key skew**                | A low-cardinality DISTKEY puts most data on one node, making queries sequential. Check `svv_table_info.skew_rows` and choose high-cardinality columns.                                 |
| **Result caching**                       | Redshift caches results for identical queries. Great for dashboards, but can mask performance problems during development. Disable with `SET enable_result_cache_for_session TO off;`. |
| **Spectrum scan costs**                  | Spectrum charges $5 per TB scanned from S3. Use columnar formats (Parquet/ORC) and partition data to minimize scan volume.                                                             |
| **Disk space at 100%**                   | When disk usage exceeds ~80%, queries may fail. Monitor `PercentageDiskSpaceUsed` in CloudWatch. RA3 nodes avoid this by spilling to S3.                                               |
