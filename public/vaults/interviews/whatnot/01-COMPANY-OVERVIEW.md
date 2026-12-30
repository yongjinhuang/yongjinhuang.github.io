# Whatnot Company Overview

## What Whatnot Does

Whatnot is the **largest livestream shopping platform** in North America and Europe, founded in 2019 (Y Combinator W20). It combines eBay-style auctions with Twitch-like live video, creating a social commerce experience where sellers broadcast live and buyers bid in real-time.

```html preview title="What Whatnot Does"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>What Whatnot Does</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>What Whatnot Does</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 536" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-company-overview-0-0-title 01-company-overview-0-0-desc">
        <title id="01-company-overview-0-0-title">What Whatnot Does</title>
        <desc id="01-company-overview-0-0-desc">Architecture diagram for What Whatnot Does illustrating relationships across Buyer, Whatnot Platform, Seller, Real-time Auction Engine.</desc>
        <defs>
          <pattern id="01-company-overview-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-company-overview-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-company-overview-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-company-overview-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-company-overview-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-company-overview-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 404,148 V 160 Q 404,168 412,168 H 506 Q 514,168 514,176 V 260" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-company-overview-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 458,260 V 192 Q 458,184 450,184 H 316 Q 308,184 308,176 V 32 Q 308,24 316,24 H 400 Q 408,24 408,32 V 84" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-company-overview-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 596,148 V 192 Q 596,200 588,200 H 550 Q 542,200 542,208 V 260" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-company-overview-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 486,260 V 224 Q 486,216 478,216 H 464 a 6,6 0 0,0 -12,0 H 300 Q 292,216 292,208 V 48 Q 292,40 300,40 H 302 a 6,6 0 0,1 12,0 H 402 a 6,6 0 0,1 12,0 H 592 Q 600,40 600,48 V 84" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-company-overview-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 500,324 V 341 Q 500,344 497,344 H 497 Q 494,344 494,347 V 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-company-overview-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 404,148 V 160 Q 404,168 412,168 H 506 Q 514,168 514,176 V 260"/>
        <rect class="dd-mask" x="423" y="175" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="459" y="184" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WATCH / BID</text>
        <rect class="dd-mask" x="244" y="98" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="272" y="107" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WON ITEM</text>
        <rect class="dd-mask" x="550" y="224" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="584" y="233" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LIVE VIDEO</text>
        <rect class="dd-mask" x="396" y="21" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="446" y="30" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PAYOUT (MINUS 8…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Buyer, Seller">
          <rect class="dd-mask" x="328" y="84" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="84" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="336" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="350" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="404" y="127" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Buyer</text>
          <rect class="dd-mask" x="520" y="84" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="520" y="84" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="528" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="542" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="596" y="127" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Seller</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Whatnot Platform">
          <rect class="dd-mask" x="424" y="260" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="424" y="260" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="432" y="266" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="448" y="275" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="500" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Whatnot Platform</text>
          <text class="dd-wm-accent" x="568" y="318" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Real-time Auction Engine">
          <rect class="dd-mask" x="392" y="388" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="388" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="394" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="414" y="403" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="498" y="431" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Real-time Auction Engine</text>
        </g>
        <line class="dd-rule" x1="40" y1="484" x2="920" y2="484" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="500" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="512" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="520" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="512" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="520" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## Scale & Numbers

| Metric                     | Value                                           |
| -------------------------- | ----------------------------------------------- |
| GMV (2025)                 | $8B+ (doubled from $3B in 2024)                 |
| Valuation                  | $11.5B (Series F, Oct 2025)                     |
| Revenue (2024)             | ~$359M, targeting ~$1B for 2025                 |
| Total Funding              | ~$975M                                          |
| Users                      | 20M+ new accounts in 2025                       |
| Peak Concurrent            | 583K viewers (MrBeast event, Feb 2026)          |
| Platform Peak              | 1.35M concurrent viewers                        |
| Daily Engagement           | 80-95 min/day per user                          |
| Month-over-Month Retention | 80%+                                            |
| Sellers at $1M+            | 500+ sellers                                    |
| Employees                  | ~1,644                                          |
| App Downloads (Nov 2025)   | 1.61M (541% YoY growth)                         |
| Headquarters               | Remote-first (US, UK, Ireland, Poland, Germany) |

## Business Model

### Revenue Streams

- **Seller Commission**: 8% (US) / 6.67% (UK/EU) on each sale
- **Payment Processing**: 2.9% + $0.30 per transaction
- **Advertising**: Boosted livestreams (launched 2023)
- **Blended Take Rate**: ~12-12.5%

### Product Categories

- Originally: Funko Pops and collectibles
- Now: Sports cards, coins, sneakers, fashion, beauty (+791% YoY), electronics (+444% YoY), jewelry (+259% YoY), and hundreds more
- Women shoppers more than doubled in 2025

### Auction Mechanics

- Sellers go live with video stream
- Items auctioned in 30-second to 1-minute windows
- Buyers bid in real-time via the app
- "Secret Max Bid" allows auto-bidding (proxy bidding)
- Also supports "Buy It Now" fixed-price listings and giveaways

## Tech Stack

### Backend Services

| Service               | Technology            | Responsibility                                   |
| --------------------- | --------------------- | ------------------------------------------------ |
| **Main Backend**      | Python/Flask, GraphQL | User profiles, inventory, payments, seller tools |
| **Live Service**      | Elixir/Phoenix        | Real-time auctions, chat, live interactions      |
| **Admission Service** | Go                    | Rate limiting, load shedding, session caps       |

### Live Service Architecture (Elixir)

- **Phoenix Channels**: WebSocket-based real-time communication
- **PubSub**: Livestreams modeled as PubSub topics
- **GenServer**: Each auction runs as an Elixir GenServer process
- **Horde**: Distributed process registry across cluster
- **Redis**: Giveaway state management

### Infrastructure

| Technology                   | Usage                                              |
| ---------------------------- | -------------------------------------------------- |
| **AWS**                      | Primary cloud (EC2, ECS, EKS, Lambda, S3, Kinesis) |
| **Kubernetes**               | Container orchestration                            |
| **Terraform**                | Infrastructure as code                             |
| **Docker**                   | Containerization                                   |
| **Apache Kafka**             | Event bus backbone                                 |
| **Elasticsearch/OpenSearch** | Search and discovery                               |
| **Datadog/Grafana**          | Monitoring and observability                       |

### Data & ML

| Technology          | Usage                                   |
| ------------------- | --------------------------------------- |
| **Snowflake**       | Data warehouse                          |
| **dbt**             | Data transformation                     |
| **Dagster/Airflow** | Orchestration                           |
| **Spark/Flink**     | Stream processing                       |
| **SageMaker**       | ML model training and inference         |
| **Statsig**                | Experimentation (400+ experiments/year)                                                  |
| **ClickHouse / Pinot**     | Real-time OLAP & feature aggregations _(replaces legacy Rockset, sunset in 2024)_        |

### Video Delivery

| Technology     | Usage                                           |
| -------------- | ----------------------------------------------- |
| **WebRTC**     | Low-latency streams (small audiences)           |
| **Amazon IVS** | Resilient streaming at scale                    |
| **Agora**      | Ultra-high concurrency events                   |
| Multi-vendor   | Dynamic provider selection based on stream size |

### Frontend

- React and GraphQL for web seller tooling
- Native iOS and Android apps

## Engineering Culture

### Core Principles

1. **Customer Obsession** - Team members actively use Whatnot
2. **Speed** - Ship for the community now, don't wait for perfection
3. **High Impact Focus** - Only work on the highest-impact problems
4. **Ownership** - See things through to completion

### Work Environment

- Remote-first ("office optional")
- Hubs in US, UK, Ireland, Poland, Germany
- Flexible PTO with company-wide Winter and Summer breaks
- 4.0/5.0 on Glassdoor (80% would recommend)

### Engineering Approach

- Engineers work across the full stack
- ~30 open engineering roles at any time
- Spans: frontend, backend, ML/AI, mobile, ads, merchant tooling, developer productivity
- Active experimentation culture (400+ annual experiments via Statsig)

## Key Engineering Challenges

### 1. Real-Time Bidding at Scale

- Auctions last 30-60 seconds with many concurrent bidders
- "Secret Max Bid" requires auto-bidding with sub-second consistency
- Must handle fast-paced bid events without race conditions

### 2. Live Streaming Scalability

- WebRTC works for small rooms but doesn't scale to massive audiences
- MrBeast event required 583K concurrent viewers on a single stream
- Solution: multi-vendor streaming with dynamic provider selection
- Chat priority management: auction events must take precedence over chat

### 3. Admission Control & Traffic Surges

- Design philosophy: "design for the peak, not the average"
- Every system must handle 3x traffic spikes
- Client Admission Service (Go): global session cap, rate-limited joins, deterministic load shedding
- Load shedding in Main Backend during zero-commission promotions

### 4. Real-Time Recommendations

- Livestreams are ephemeral: "you can't recommend yesterday's streams to today's users"
- Migrated from batch to online inference to eliminate cold-start problems
- Requires real-time signals: user behavior, seller activity, livestream metadata

### 5. Chat at Scale

- 50 people: 10 msgs/sec = 500 messages on the wire
- 50,000 people: 10 msgs/sec = 500,000 messages competing with auction events
- Priority management between chat and time-critical auction state

## Competitors

- **TikTok Shop** - Aggressive 6% commission, integrated with TikTok
- **Amazon Live** - Amazon's livestream shopping feature
- **eBay Live** - eBay's live auction platform
- **Poshmark** - Social commerce for fashion
- **NTWRK** - Livestream shopping for collectibles

Note: 62% of Whatnot sellers remain exclusive to the platform despite competition.

## Key Investors

- Andreessen Horowitz (a16z)
- Y Combinator
- DST Global
- CapitalG (Alphabet)
- Greycroft
- Avra

## Notable Engineering Blog Posts

- "Scaling Whatnot: Behind the Largest Live Shopping Stream in US History" (Feb 2026)
- "Expecting the Unexpected: Managing 3x Traffic Surges at Whatnot" (Sep 2024)
- "Evolving Feed Ranking at Whatnot" - Batch to online inference migration
- "Peeking Behind the Curtain of Secret Max Bid" - Auto-bidding engineering
- "Keeping Up with the Fans: Scaling with Elixir and Phoenix" (Apr 2022)
- "Scaling Data Stack with Kafka and Real-Time Stream Processing"
- Blog: medium.com/whatnot-engineering

## Why This Matters for Your Interview

Understanding Whatnot's business helps you:

1. **System Design**: Frame solutions around their actual problems (real-time auctions, livestream scaling, admission control)
2. **Coding**: Expect problems involving tries, BFS/DFS, graphs, hash maps (Medium to Medium-Hard)
3. **Behavioral**: Show genuine interest in live commerce and their engineering challenges
4. **Cultural Fit**: Demonstrate you understand their scale and "move fast" culture
