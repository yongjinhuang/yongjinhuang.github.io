# Monetization & Ad Metrics

## Table of Contents

1. [The Ad Ecosystem](#the-ad-ecosystem)
2. [Key Metrics with Formulas and Benchmarks](#key-metrics-with-formulas-and-benchmarks)
3. [Why Playable Ads Outperform](#why-playable-ads-outperform)
4. [Creative Optimization](#creative-optimization)
5. [Production Pipeline](#production-pipeline)
6. [Business Models](#business-models)
7. [Interview Questions](#interview-questions)

---

## The Ad Ecosystem

### The Value Chain

```
Advertiser → Ad Network → Publisher

Example flow:
1. "Puzzle Game Inc." (advertiser) wants new players
2. They create a playable ad showing their game
3. They upload it to Facebook, Unity Ads, IronSource, etc. (ad networks)
4. The ad network shows it inside "News App" (publisher)
5. A user plays the ad, clicks "Install", downloads the game
6. Puzzle Game Inc. pays for that install
```

### Key Players

```html preview title="Key Players"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Key Players</title>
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
      max-width: 1280px;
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
    svg { display: block; width: 100%; min-width: 1280px; }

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
    <p class="eyebrow">Steps · Frontier Tech</p>
    <h1>Key Players</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="14-monetization-and-metrics-0-0-title 14-monetization-and-metrics-0-0-desc">
        <title id="14-monetization-and-metrics-0-0-title">Key Players</title>
        <desc id="14-monetization-and-metrics-0-0-desc">Steps diagram for Key Players illustrating relationships across ADVERTISER (Game Studio Paying for UA) Examples: King, Supercell, Zynga Key Metrics: CPI, ROAS, LTV, AD NETWORK (Connects Advertisers &amp; Publishers) Examples</desc>
        <defs>
          <pattern id="14-monetization-and-metrics-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="14-monetization-and-metrics-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="14-monetization-and-metrics-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="14-monetization-and-metrics-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="14-monetization-and-metrics-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#14-monetization-and-metrics-0-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="2" data-index="2" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: ADVERTISER (Game Studio Pa…">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ADVERTISER (Game Studio Pa…</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Examples: King, Supercell, Zynga ·</text>
          <text class="dd-txt-muted" x="416" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Key Metrics: CPI, ROAS, LTV</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: AD NETWORK (Connects Adver…">
          <text class="dd-txt-accent" data-role="number" data-step="2" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="2" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AD NETWORK (Connects Adver…</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Examples: Unity Ads, ironSource,</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">AppLovin, Meta, Google, Mintegral…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: PUBLISHER (App Showing Ads…">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PUBLISHER (App Showing Ads…</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Examples: F2P games, utility apps ·</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Key Metrics: eCPM, Fill Rate, Rete…</text>
        </g>
        <line class="dd-rule" x1="80" y1="476" x2="1200" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="80" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-box-backend" cx="88" cy="518" r="6" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="102" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stage</text>
        <circle class="dd-box-focal" cx="188" cy="518" r="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="202" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Focal transformation</text>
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

### Ad Formats

| Format         | Description                      | Typical CPM | User Experience                |
| -------------- | -------------------------------- | ----------- | ------------------------------ |
| Banner         | Small bar at top/bottom          | $0.50 - $2  | Low disruption, low engagement |
| Interstitial   | Full-screen static/video         | $5 - $15    | Medium disruption              |
| Rewarded Video | User chooses to watch for reward | $10 - $30   | Good UX (opt-in)               |
| Playable       | Interactive mini-game            | $15 - $50   | Best UX, highest engagement    |
| Native         | Blends with app content          | $3 - $10    | Low disruption                 |

### Real-Time Bidding (RTB)

```
User opens app → Ad request sent → Multiple ad networks bid → Highest bid wins → Ad displayed

Timeline:
0ms     - User triggers ad opportunity
5ms     - Publisher's SDK sends bid request to ad exchange
10ms    - Exchange broadcasts to demand-side platforms (DSPs)
50ms    - DSPs evaluate user data, bid accordingly
100ms   - Auction closes, winner determined
150ms   - Winning ad creative delivered
200ms   - Ad begins rendering

Key factors in bid price:
- User demographics (age, gender, location)
- User behavior history (past installs, in-app purchases)
- Device type (iOS users typically more valuable)
- Time of day (evening = higher engagement)
- Ad format (playable commands higher bids)
- Creative performance history
```

### Ad Mediation

```
What: Platform that manages multiple ad networks simultaneously
Why: No single network fills 100% of inventory at optimal price

Mediation flow:
1. Ad opportunity arises
2. Mediation layer queries multiple networks
3. Uses waterfall or in-app bidding to select best option
4. Serves the winning ad

Waterfall vs. In-App Bidding:

WATERFALL (Legacy):
Network A (floor: $20 CPM) → miss
Network B (floor: $15 CPM) → miss
Network C (floor: $10 CPM) → fill!
Problem: Sequential, slow, may miss higher bids from lower-priority networks

IN-APP BIDDING (Modern):
All networks bid simultaneously
Network A bids: $12
Network B bids: $18  ← wins!
Network C bids: $8
Advantage: Fair auction, higher revenue, faster

Popular mediation platforms:
- ironSource (now Unity)
- AppLovin MAX
- Google AdMob
- Facebook Audience Network
```

---

## Key Metrics with Formulas and Benchmarks

### CPM (Cost Per Mille / Cost Per Thousand Impressions)

```
Formula:
  CPM = (Total Ad Spend / Total Impressions) × 1000

Example:
  Spent $500, got 100,000 impressions
  CPM = ($500 / 100,000) × 1000 = $5.00

Benchmarks by format:
┌──────────────────────────┬────────────┐
│ Format                   │ Typical CPM│
├──────────────────────────┼────────────┤
│ Banner                   │ $0.50 - $2 │
│ Interstitial (static)    │ $3 - $8    │
│ Interstitial (video)     │ $5 - $15   │
│ Rewarded Video           │ $10 - $30  │
│ Playable Ad              │ $15 - $50  │
└──────────────────────────┴────────────┘

Platform benchmarks:
- Facebook: $5 - $20 CPM
- Unity Ads: $8 - $25 CPM
- ironSource: $10 - $30 CPM
- Google Ads: $3 - $15 CPM
```

### CPI (Cost Per Install)

```
Formula:
  CPI = Total Ad Spend / Number of Installs

Example:
  Spent $10,000, got 5,000 installs
  CPI = $10,000 / 5,000 = $2.00

Benchmarks by genre (mobile games):
┌──────────────────────────┬────────────────┐
│ Genre                    │ Typical CPI    │
├──────────────────────────┼────────────────┤
│ Hyper-casual             │ $0.20 - $1.00  │
│ Casual (puzzle, match-3) │ $1.00 - $3.00  │
│ Mid-core (strategy, RPG) │ $3.00 - $8.00  │
│ Hardcore (MOBA, FPS)     │ $5.00 - $15.00 │
└──────────────────────────┴────────────────┘

Platform benchmarks:
- Android global avg: $1.50 - $3.00
- iOS global avg: $2.50 - $5.00
- iOS US: $3.00 - $8.00
- Android India: $0.30 - $0.80
```

### CPC (Cost Per Click)

```
Formula:
  CPC = Total Ad Spend / Number of Clicks

Example:
  Spent $1,000, got 2,500 clicks
  CPC = $1,000 / 2,500 = $0.40

Less commonly used in mobile game advertising,
more relevant for web/search campaigns.
```

### CTR (Click-Through Rate)

```
Formula:
  CTR = (Clicks / Impressions) × 100%

Example:
  10,000 impressions, 350 clicks
  CTR = (350 / 10,000) × 100% = 3.5%

Benchmarks:
┌──────────────────────────┬────────────┐
│ Format                   │ Typical CTR│
├──────────────────────────┼────────────┤
│ Banner                   │ 0.5 - 1.5% │
│ Interstitial (static)    │ 1 - 3%     │
│ Interstitial (video)     │ 2 - 5%     │
│ Rewarded Video           │ 3 - 8%     │
│ Playable Ad              │ 2 - 8%     │
└──────────────────────────┴────────────┘

Why playable CTR is high:
- User is already engaged (played the game)
- CTA appears at a natural stopping point
- User has "investment" from playing
```

### IVR (Install-per-View Rate) / CVR (Conversion Rate)

```
Formula:
  IVR = (Installs / Impressions) × 100%

Alternative:
  CVR = (Installs / Clicks) × 100%

Example:
  50,000 impressions, 2,500 installs
  IVR = (2,500 / 50,000) × 100% = 5.0%

  2,500 installs from 8,000 clicks
  CVR = (2,500 / 8,000) × 100% = 31.25%

Benchmarks:
┌──────────────────────────┬─────────────┐
│ Format                   │ Typical IVR │
├──────────────────────────┼─────────────┤
│ Static interstitial      │ 1 - 3%      │
│ Video                    │ 2 - 5%      │
│ Playable Ad              │ 3 - 10%     │
└──────────────────────────┴─────────────┘
```

### IPM (Installs Per Mille / Installs Per Thousand Impressions)

```
Formula:
  IPM = (Installs / Impressions) × 1000

  Or equivalently:
  IPM = IVR × 10

Example:
  50,000 impressions, 250 installs
  IPM = (250 / 50,000) × 1000 = 5.0

Why IPM matters:
- Ad networks optimize for IPM internally
- Higher IPM = more efficient spend
- A playable ad with 50 IPM massively outperforms
  a video ad with 10 IPM

Benchmarks:
- Below average: < 10 IPM
- Average: 10-30 IPM
- Good: 30-50 IPM
- Excellent: 50+ IPM
```

### ROAS (Return On Ad Spend)

```
Formula:
  ROAS = Revenue from Acquired Users / Ad Spend × 100%

Example:
  Spent $10,000 on ads
  Those users generated $15,000 in revenue
  ROAS = ($15,000 / $10,000) × 100% = 150%

Time-based ROAS:
  D0 ROAS:  Revenue on install day / Spend     (target: >5%)
  D7 ROAS:  Revenue in first 7 days / Spend    (target: >30%)
  D30 ROAS: Revenue in first 30 days / Spend   (target: >80%)
  D90 ROAS: Revenue in first 90 days / Spend   (target: >100%)

Breakeven:
  ROAS = 100% means you earned back exactly what you spent
  Target: >100% for profitability
  Many games need D180+ to hit 100% ROAS

Why it matters:
  CPI alone doesn't tell profitability.
  A $5 CPI user who spends $50 in-game is better than
  a $0.50 CPI user who churns on day 1.
```

### LTV (Lifetime Value)

```
Formula (simplified):
  LTV = ARPU × Average Lifetime (in months)

Formula (detailed):
  LTV = Σ(Revenue_day_n × Retention_day_n) for n = 0 to ∞

Practical LTV calculation:
  LTV_D30 = Σ(ARPU_day × retention_day) for days 0-30

Example:
  D1 retention: 40%, ARPU D1: $0.10
  D7 retention: 20%, ARPU D7: $0.08
  D30 retention: 8%, ARPU D30: $0.05

  Rough LTV_D30 ≈ $0.10 + (6 × $0.08 × 0.40) + (23 × $0.05 × 0.20)
                 ≈ $0.10 + $0.19 + $0.23
                 ≈ $0.52

LTV by genre:
┌──────────────────────────┬──────────────────┐
│ Genre                    │ Typical LTV (D90)│
├──────────────────────────┼──────────────────┤
│ Hyper-casual             │ $0.10 - $0.50    │
│ Casual                   │ $0.50 - $3.00    │
│ Mid-core                 │ $3.00 - $20.00   │
│ RPG/Strategy             │ $10.00 - $50.00  │
│ Casino                   │ $20.00 - $100.00 │
└──────────────────────────┴──────────────────┘

Profitability rule:
  LTV > CPI → Profitable
  LTV < CPI → Losing money

  Target: LTV/CPI ratio > 1.3 (30% margin)
```

### Retention (D1, D7, D30)

```
Formula:
  D(N) Retention = (Users active on day N / Users who installed) × 100%

Example:
  10,000 installs on Monday
  D1: 4,000 opened app Tuesday → 40%
  D7: 1,800 opened app next Monday → 18%
  D30: 600 opened app in 30 days → 6%

Industry benchmarks (mobile games):
┌──────────┬────────────────────────┐
│ Metric   │ Good / Great           │
├──────────┼────────────────────────┤
│ D1       │ 35% / 45%+             │
│ D7       │ 15% / 22%+             │
│ D30      │ 5% / 10%+              │
│ D90      │ 2% / 5%+               │
└──────────┴────────────────────────┘

Why retention matters for playable ads:
- Playable ads show gameplay before install
- Users self-select: only interested users install
- Result: higher D1 retention vs video ads (typically 5-15% higher)
- Higher retention → higher LTV → can afford higher CPI
```

### ARPU / ARPPU

```
ARPU (Average Revenue Per User):
  ARPU = Total Revenue / Total Active Users

ARPPU (Average Revenue Per Paying User):
  ARPPU = Total Revenue / Number of Paying Users

Example:
  10,000 monthly active users
  Total revenue: $5,000
  200 users made purchases

  ARPU = $5,000 / 10,000 = $0.50
  ARPPU = $5,000 / 200 = $25.00
  Conversion rate = 200 / 10,000 = 2%

Typical mobile game metrics:
- Free-to-play conversion rate: 2-5%
- ARPU: $0.10 - $2.00 / month
- ARPPU: $5 - $50 / month
- Whale ARPPU: $100+ / month
```

### eCPM (Effective Cost Per Mille)

```
Formula:
  eCPM = (Total Earnings / Total Impressions) × 1000

This is the PUBLISHER's metric (how much they earn per 1000 ad views).

Example:
  Publisher showed 50,000 ads, earned $750
  eCPM = ($750 / 50,000) × 1000 = $15.00

Why publishers prefer playable ads:
  Banner eCPM: $1-3
  Interstitial eCPM: $5-15
  Rewarded Video eCPM: $15-30
  Playable eCPM: $20-50

Higher eCPM = publisher earns more = more willing to show your ads.
```

### Metric Relationships Map

```html preview title="Metric Relationships Map"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Metric Relationships Map</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>Metric Relationships Map</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1120" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="14-monetization-and-metrics-1-1-title 14-monetization-and-metrics-1-1-desc">
        <title id="14-monetization-and-metrics-1-1-title">Metric Relationships Map</title>
        <desc id="14-monetization-and-metrics-1-1-desc">Architecture diagram for Metric Relationships Map illustrating relationships across Ad Spend, CPM, CPC, CPI and 9 related components.</desc>
        <defs>
          <pattern id="14-monetization-and-metrics-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="14-monetization-and-metrics-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="14-monetization-and-metrics-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="14-monetization-and-metrics-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="14-monetization-and-metrics-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#14-monetization-and-metrics-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 445,112 V 124 Q 445,132 437,132 H 296 Q 288,132 288,140 V 208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#14-monetization-and-metrics-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 480,112 V 148 H 484 V 208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#14-monetization-and-metrics-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 515,112 V 156 Q 515,164 523,164 H 664 Q 672,164 672,172 V 208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#14-monetization-and-metrics-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 292,272 V 288 Q 292,292 288,292 H 288 Q 284,292 284,296 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#14-monetization-and-metrics-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 476,272 V 302 Q 476,308 482,308 H 482 Q 488,308 488,314 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#14-monetization-and-metrics-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 676,272 V 320 Q 676,324 672,324 H 672 Q 668,324 668,328 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#14-monetization-and-metrics-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 296,432 V 444 Q 296,452 304,452 H 409 Q 417,452 417,460 V 528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#14-monetization-and-metrics-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 492,432 V 460 Q 492,468 484,468 H 480 Q 472,468 472,476 V 528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#14-monetization-and-metrics-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 680,432 V 476 Q 680,484 672,484 H 535 Q 527,484 527,492 V 528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#14-monetization-and-metrics-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 468,612 V 626 Q 468,632 474,632 H 474 Q 480,632 480,638 V 676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#14-monetization-and-metrics-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 480,744 V 808" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#14-monetization-and-metrics-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 441,876 V 888 Q 441,896 433,896 H 288 Q 280,896 280,904 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#14-monetization-and-metrics-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 480,876 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#14-monetization-and-metrics-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 519,876 V 920 Q 519,928 527,928 H 656 Q 664,928 664,936 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#14-monetization-and-metrics-1-1-arrow)"/>
        <path data-motion-item data-step="6" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,744 V 808"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Ad Spend">
          <rect class="dd-mask" x="404" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ad Spend</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: CPM, CPC, CPI">
          <rect class="dd-mask" x="212" y="208" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="212" y="208" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="220" y="214" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="234" y="223" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="288" y="251" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CPM</text>
          <rect class="dd-mask" x="404" y="208" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="208" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="214" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="223" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="251" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CPC</text>
          <rect class="dd-mask" x="596" y="208" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="208" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="604" y="214" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="618" y="223" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="672" y="251" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CPI</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Impressions, Clicks, Installs">
          <rect class="dd-mask" x="212" y="368" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="212" y="368" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="220" y="374" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="234" y="383" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="288" y="411" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Impressions</text>
          <rect class="dd-mask" x="404" y="368" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="404" y="368" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="412" y="374" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="428" y="383" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="411" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Clicks</text>
          <rect class="dd-mask" x="596" y="368" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="368" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="604" y="374" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="618" y="383" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="672" y="411" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Installs</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Funnel Conversion Rates">
          <rect class="dd-mask" x="364" y="528" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="364" y="528" width="232" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="372" y="534" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="388" y="543" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="567" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Funnel Conversion Rates</text>
          <text class="dd-txt-muted" x="480" y="585" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- CTR = Clicks / Impressions · - IVR</text>
          <text class="dd-txt-muted" x="480" y="598" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">= Installs / Impressions · - CVR = I…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Retention">
          <rect class="dd-mask" x="404" y="676" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="676" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="682" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="691" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="713" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Retention</text>
          <text class="dd-txt-muted" x="480" y="731" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(D1 / D7 / D30)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Revenue">
          <rect class="dd-mask" x="396" y="808" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="396" y="808" width="168" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="404" y="814" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="420" y="823" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="845" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Revenue</text>
          <text class="dd-txt-muted" x="480" y="863" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(IAP + Ad Monetization)</text>
          <text class="dd-wm-accent" x="556" y="870" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: ARPU, LTV, ROAS">
          <rect class="dd-mask" x="212" y="972" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="212" y="972" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="220" y="978" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="234" y="987" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="288" y="1015" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ARPU</text>
          <rect class="dd-mask" x="404" y="972" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="972" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="978" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="987" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="1015" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LTV</text>
          <rect class="dd-mask" x="596" y="972" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="972" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="604" y="978" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="618" y="987" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="672" y="1015" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ROAS</text>
        </g>
        <line class="dd-rule" x1="40" y1="1068" x2="920" y2="1068" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1084" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1096" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1104" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="1096" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1104" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="265" y="1096" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1104" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## Why Playable Ads Outperform

### Engagement Advantage

```
Traditional funnel (video ad):
  See ad → Maybe watch → Click → App Store → Install → Try game → Like?

  Impression: 100,000
  Watched 75%: 60,000
  Clicked: 3,000 (3% CTR)
  Installed: 900 (30% CVR from click)
  D1 Retained: 270 (30% D1)
  Result: 270 engaged users from 100K impressions

Playable ad funnel:
  See ad → Play mini-game → Enjoy → Click → Install → Already know game → Like!

  Impression: 100,000
  Engaged (played): 80,000
  Completed play: 50,000
  Clicked CTA: 5,000 (5% CTR)
  Installed: 2,000 (40% CVR from click)
  D1 Retained: 800 (40% D1)
  Result: 800 engaged users from 100K impressions → 3x better!
```

### User Quality Advantage

```
Video ad users:
- May install based on misleading trailer
- First experience is loading/tutorial (not exciting)
- High "expectation mismatch" churn
- Lower IAP conversion (less committed)

Playable ad users:
- Already experienced core gameplay
- Installed because they LIKED the gameplay
- Expectations match reality
- Higher IAP conversion (already invested)

Measured differences:
┌──────────────────┬────────────┬────────────────┐
│ Metric           │ Video Ads  │ Playable Ads   │
├──────────────────┼────────────┼────────────────┤
│ D1 Retention     │ 30-35%     │ 38-45%         │
│ D7 Retention     │ 12-18%     │ 18-25%         │
│ IAP Conversion   │ 1.5-3%     │ 3-5%           │
│ LTV (D30)        │ $1.00      │ $1.50-2.50     │
│ CPI              │ $1.50      │ $1.00-2.00     │
└──────────────────┴────────────┴────────────────┘

Net effect: Higher LTV + Lower CPI = Much better ROAS
```

### Lower CPI Through Higher Engagement

```
How ad networks set CPI:

  CPI = CPM / (IPM)
  CPI = CPM / (CTR × CVR × 1000)

Example with video ad:
  CPM = $10, CTR = 2%, CVR = 25%
  IPM = 0.02 × 0.25 × 1000 = 5
  CPI = $10 / 5 = $2.00

Example with playable ad:
  CPM = $20 (higher!), CTR = 5%, CVR = 35%
  IPM = 0.05 × 0.35 × 1000 = 17.5
  CPI = $20 / 17.5 = $1.14

Even though playable CPM is 2x higher,
the CPI is 43% lower because engagement is so much higher!
```

---

## Creative Optimization

### A/B Testing Framework

```typescript
interface CreativeVariant {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly changes: readonly string[];
}

interface ABTestConfig {
  readonly testName: string;
  readonly hypothesis: string;
  readonly primaryMetric: string;
  readonly secondaryMetrics: readonly string[];
  readonly variants: readonly CreativeVariant[];
  readonly trafficSplit: Record<string, number>;
  readonly minSampleSize: number;
  readonly maxDuration: number; // days
}

// Example test configuration
const colorSchemeTest: ABTestConfig = {
  testName: 'Match-3 Color Scheme',
  hypothesis: 'Brighter colors will increase CTR by 10%+',
  primaryMetric: 'CTR',
  secondaryMetrics: ['IVR', 'completion_rate', 'avg_play_time'],
  variants: [
    {
      id: 'control',
      name: 'Original Colors',
      description: 'Current pastel color palette',
      changes: [],
    },
    {
      id: 'variant_a',
      name: 'Bright Neon',
      description: 'Saturated neon color palette',
      changes: ['Increased color saturation by 40%', 'Added glow effects'],
    },
    {
      id: 'variant_b',
      name: 'Candy Theme',
      description: 'Warm candy-like colors',
      changes: ['Warm orange/pink palette', 'Rounded gem shapes'],
    },
  ],
  trafficSplit: { control: 34, variant_a: 33, variant_b: 33 },
  minSampleSize: 10000, // impressions per variant
  maxDuration: 7,
};
```

### What to Test

```
High-Impact Variables (test these first):
┌─────────────────────────┬──────────────────────────────────────┐
│ Variable                │ What to Try                          │
├─────────────────────────┼──────────────────────────────────────┤
│ Game difficulty          │ Easy (more wins) vs. Hard (challenge)│
│ Tutorial length          │ No tutorial vs. 1-step vs. 3-step   │
│ CTA timing              │ After win vs. after loss vs. timed   │
│ CTA text                │ "Play Now" vs. "Download" vs. custom │
│ End card design          │ Simple vs. elaborate vs. animated    │
│ Game duration            │ 10s vs. 15s vs. 25s vs. 30s         │
│ Hook strategy            │ Start near win vs. cold start        │
│ Color palette            │ Warm vs. cool vs. neon               │
│ Sound effects            │ On vs. off vs. minimal               │
└─────────────────────────┴──────────────────────────────────────┘

Medium-Impact Variables:
┌─────────────────────────┬──────────────────────────────────────┐
│ Variable                │ What to Try                          │
├─────────────────────────┼──────────────────────────────────────┤
│ Orientation              │ Portrait vs. landscape vs. both      │
│ UI layout                │ Score position, timer visibility      │
│ Animation style          │ Smooth vs. bouncy vs. minimal        │
│ Character design         │ Cute vs. cool vs. abstract           │
│ Reward visualization     │ Coins vs. stars vs. progress bar     │
│ Idle behavior            │ Auto-play vs. hint vs. nothing       │
└─────────────────────────┴──────────────────────────────────────┘
```

### Creative Fatigue

```
What: Performance degradation of an ad creative over time
Why: Same users see the ad repeatedly, engagement drops

Fatigue timeline (typical):
Day 1-3:   Peak performance (novel creative)
Day 4-7:   Slight decline (5-10%)
Day 8-14:  Moderate decline (15-25%)
Day 15-30: Significant decline (30-50%)
Day 30+:   Severe fatigue, should be replaced

Detection:
- Monitor CTR daily
- Flag when CTR drops >15% from 7-day moving average
- Track frequency (avg times same user sees the ad)

Mitigation:
1. Creative rotation: 3-5 variants active simultaneously
2. Network-level frequency capping: max 3 views per user per day
3. Iterative refreshes: small changes to reset novelty
   - New color scheme
   - Different level layout
   - Updated end card
   - New character/theme
4. Full replacement every 3-4 weeks
```

### Statistical Significance

```typescript
// Simplified significance testing for A/B creative tests

interface TestResult {
  readonly impressions: number;
  readonly conversions: number;
  readonly rate: number;
}

function calculateSignificance(
  control: TestResult,
  variant: TestResult
): {
  zScore: number;
  pValue: number;
  isSignificant: boolean;
  liftPercent: number;
} {
  const p1 = control.rate;
  const p2 = variant.rate;
  const n1 = control.impressions;
  const n2 = variant.impressions;

  // Pooled proportion
  const pPool = (control.conversions + variant.conversions) / (n1 + n2);

  // Standard error
  const se = Math.sqrt(pPool * (1 - pPool) * (1 / n1 + 1 / n2));

  // Z-score
  const zScore = se > 0 ? (p2 - p1) / se : 0;

  // Approximate p-value (two-tailed)
  const pValue = 2 * (1 - normalCDF(Math.abs(zScore)));

  return {
    zScore,
    pValue,
    isSignificant: pValue < 0.05, // 95% confidence
    liftPercent: p1 > 0 ? ((p2 - p1) / p1) * 100 : 0,
  };
}

// Approximation of normal CDF
function normalCDF(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989422804014327;
  const p =
    d *
    Math.exp((-x * x) / 2) *
    (t *
      (0.3193815 +
        t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))));
  return x > 0 ? 1 - p : p;
}

// Example usage:
const controlResult: TestResult = {
  impressions: 50000,
  conversions: 1500,
  rate: 0.03, // 3% CTR
};

const variantResult: TestResult = {
  impressions: 50000,
  conversions: 1850,
  rate: 0.037, // 3.7% CTR
};

const result = calculateSignificance(controlResult, variantResult);
// result.liftPercent ≈ 23.3%
// result.isSignificant ≈ true (p < 0.05)
```

---

## Production Pipeline

### Timeline Overview

```html preview title="Timeline Overview"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Timeline Overview</title>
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
      --motion-total: 3360ms;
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
      max-width: 1280px;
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
    svg { display: block; width: 100%; min-width: 1280px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Frontier Tech</p>
    <h1>Timeline Overview</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="14-monetization-and-metrics-2-2-title 14-monetization-and-metrics-2-2-desc">
        <title id="14-monetization-and-metrics-2-2-title">Timeline Overview</title>
        <desc id="14-monetization-and-metrics-2-2-desc">Steps diagram for Timeline Overview illustrating relationships across Day 1: Concept &amp; Brief Identify core hook, wireframe, sign-off, Day 2-4: Prototype Core mechanic, touch input, tutorial-&gt;game-&gt;endcard, Day 5-7: Polis</desc>
        <defs>
          <pattern id="14-monetization-and-metrics-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="14-monetization-and-metrics-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="14-monetization-and-metrics-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="14-monetization-and-metrics-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="14-monetization-and-metrics-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#14-monetization-and-metrics-2-2-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="88" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="272" y="188" width="184" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="456" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="4" data-index="4" data-focal="true" x="640" y="188" width="184" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="640" y1="188" x2="824" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="640" y1="236" x2="824" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="824" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="6" data-index="6" x="1008" y="188" width="184" height="48" fill="rgba(45,49,66,0.09)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Day 1: Concept &amp; Brief">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="180" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="180" y1="128" x2="180" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="180" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="180" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="168" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="180" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Day 1: Concept &amp; Brief</text>
          <text class="dd-txt-muted" x="180" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Identify core hook,</text>
          <text class="dd-txt-muted" x="180" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">wireframe, sign-off</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Day 2-4: Prototype">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="364" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="364" y1="128" x2="364" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="364" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="364" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="352" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="364" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Day 2-4: Prototype</text>
          <text class="dd-txt-muted" x="364" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Core mechanic, touch input,</text>
          <text class="dd-txt-muted" x="364" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">tutorial-&gt;game-&gt;endcard</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Day 5-7: Polish">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="548" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="548" y1="128" x2="548" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="548" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="548" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="536" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="548" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Day 5-7: Polish</text>
          <text class="dd-txt-muted" x="548" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Final art, juice/particles,</text>
          <text class="dd-txt-muted" x="548" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SFX, MRAID, size opt</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Day 8: QA &amp; Testing">
          <text class="dd-txt-accent" data-role="number" data-step="4" x="732" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-accent" x1="732" y1="128" x2="732" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="732" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="4" data-focal="true" cx="732" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="720" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-accent" x="732" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Day 8: QA &amp; Testing</text>
          <text class="dd-txt-muted" x="732" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cross-device lab, MRAID &amp;</text>
          <text class="dd-txt-muted" x="732" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">size validation</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Day 9-10: Deployment…">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="916" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="916" y1="128" x2="916" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="916" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="916" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="904" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="916" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Day 9-10: Deployment…</text>
          <text class="dd-txt-muted" x="916" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Upload to networks &amp; pass</text>
          <text class="dd-txt-muted" x="916" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">creative review</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Day 11-12: Live &amp; Ite…">
          <text class="dd-txt-muted" data-role="number" data-step="6" x="1100" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">06</text>
          <line class="dd-line-muted" x1="1100" y1="128" x2="1100" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1100" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="6" cx="1100" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1088" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878" /></svg>
          <text class="dd-txt-ink" x="1100" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Day 11-12: Live &amp; Ite…</text>
          <text class="dd-txt-muted" x="1100" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Monitor IPM/CPI/ROAS &amp; A/B</text>
          <text class="dd-txt-muted" x="1100" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">test variants</text>
        </g>
        <line class="dd-rule" x1="80" y1="476" x2="1200" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="80" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-box-backend" cx="88" cy="518" r="6" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="102" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stage</text>
        <circle class="dd-box-focal" cx="188" cy="518" r="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="202" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Focal transformation</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>6</span> of 6</span>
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

### Rapid Iteration Workflow

```
Week 1: Ship initial creative
Week 2: Analyze metrics, create 2-3 variants
Week 3: Test variants, identify winner
Week 4: Polish winner, create new concept

Monthly output target:
- 2-4 new concepts per month
- 5-10 variants per concept
- Top performer gets scaled across networks

Speed matters because:
- Creative fatigue: best creative loses 30% effectiveness in 3 weeks
- Seasonal trends: holiday themes, events
- Competitive pressure: competitors test constantly
- Network algorithms favor fresh creatives
```

### Asset Preparation

```typescript
interface AssetSpec {
  readonly name: string;
  readonly format: string;
  readonly maxSize: string;
  readonly dimensions: string;
  readonly notes: string;
}

const playableAdAssetSpecs: readonly AssetSpec[] = [
  {
    name: 'Sprite Atlas',
    format: 'PNG (RGBA)',
    maxSize: '500KB',
    dimensions: '1024x1024 or 2048x2048',
    notes: 'Pack all game sprites into single atlas. Use TexturePacker.',
  },
  {
    name: 'Background',
    format: 'JPEG or generated',
    maxSize: '100KB',
    dimensions: 'Match canvas size',
    notes: 'Consider generating programmatically to save size.',
  },
  {
    name: 'End Card BG',
    format: 'JPEG',
    maxSize: '80KB',
    dimensions: '1080x1920 (portrait), 1920x1080 (landscape)',
    notes: 'Show app store screenshot or game scene.',
  },
  {
    name: 'App Icon',
    format: 'PNG',
    maxSize: '20KB',
    dimensions: '128x128',
    notes: 'Shown on end card near CTA button.',
  },
  {
    name: 'CTA Button',
    format: 'PNG or CSS',
    maxSize: '10KB',
    dimensions: 'Variable',
    notes: 'CSS-generated buttons save file size.',
  },
  {
    name: 'Sound Effects',
    format: 'MP3/OGG or Web Audio',
    maxSize: '100KB total',
    dimensions: 'N/A',
    notes: 'Web Audio oscillators = 0KB file size.',
  },
  {
    name: 'Tutorial Hand',
    format: 'PNG or CSS',
    maxSize: '5KB',
    dimensions: '64x64',
    notes: 'Animated finger/hand for tutorial overlay.',
  },
];
```

---

## Business Models

### In-House Teams

```
Structure:
- 2-5 developers (JavaScript/TypeScript)
- 1-2 designers (2D art, UI/UX)
- 1 product/creative manager
- Often shared with marketing team

Pros:
- Deep knowledge of the game
- Fast iteration
- Lower cost per creative over time
- Direct access to game assets and data
- Can align closely with UA strategy

Cons:
- High fixed cost ($500K-1M+ annually)
- Needs enough creative volume to justify team
- Risk of creative tunnel vision
- Recruitment challenge (niche skillset)

Best for:
- Studios spending >$1M/month on UA
- Games with long lifespans (2+ years)
- Studios that want creative as competitive advantage

Cost per creative (amortized):
  $200-500 per playable ad
  (at 20+ creatives/month volume)
```

### Creative Agency Model

```
Structure:
- Client provides game build, assets, brand guidelines
- Agency produces playable ads
- Typically 5-15 day turnaround

Pricing models:
┌───────────────────────┬──────────────────┬────────────────────┐
│ Model                 │ Price Range      │ What's Included    │
├───────────────────────┼──────────────────┼────────────────────┤
│ Per creative          │ $1,000 - $5,000  │ 1 playable + 2-3   │
│                       │                  │ minor variants      │
├───────────────────────┼──────────────────┼────────────────────┤
│ Monthly retainer      │ $5,000 - $20,000 │ 4-8 creatives/month│
│                       │                  │ + variants + A/B    │
├───────────────────────┼──────────────────┼────────────────────┤
│ Performance-based     │ Base + bonus     │ Bonus for beating   │
│                       │                  │ KPI targets         │
├───────────────────────┼──────────────────┼────────────────────┤
│ Full-service          │ $15,000-50,000/mo│ Strategy + creative │
│                       │                  │ + optimization      │
└───────────────────────┴──────────────────┴────────────────────┘

Pros:
- No fixed headcount costs
- Access to diverse creative talent
- Experience across many game genres
- Scalable up/down with campaigns

Cons:
- Higher per-unit cost
- Less game knowledge
- Communication overhead
- IP/NDA concerns
- Quality variance between agencies

Notable agencies:
- Supersonic (Voodoo) - In-house + agency
- CraftedGames
- ConsultMyApp
- Various boutique studios

Best for:
- Studios spending $50K-500K/month on UA
- Testing whether playable ads work before building a team
- Supplementing in-house capacity during peaks
```

### Freelance Model

```
Platforms:
- Upwork, Fiverr (general)
- Specialized game dev freelance platforms
- LinkedIn/personal networks
- Game jams (talent scouting)

Typical rates:
- Junior developer: $30-60/hour
- Senior developer: $60-120/hour
- Specialist (playable ad expert): $80-150/hour
- Per-project: $500-3,000 per creative

Pros:
- Lowest cost
- Flexible engagement
- Can find niche expertise
- No long-term commitment

Cons:
- Quality varies enormously
- Availability uncertainty
- IP concerns
- Communication challenges
- No institutional knowledge built

Best for:
- Testing the playable ad market
- One-off projects
- Very specific technical needs
- Small studios with limited budget
```

### Build vs. Buy Decision Framework

```typescript
interface BuildVsBuyFactors {
  readonly monthlyUASpend: number;
  readonly creativesPerMonth: number;
  readonly gameLifespan: number; // months
  readonly inHouseDevAvailable: boolean;
  readonly currentROAS: number;
}

function recommendModel(factors: BuildVsBuyFactors): string {
  const {
    monthlyUASpend,
    creativesPerMonth,
    gameLifespan,
    inHouseDevAvailable,
  } = factors;

  // In-house team justified at scale
  if (monthlyUASpend > 500000 && gameLifespan > 24 && creativesPerMonth > 15) {
    return 'IN-HOUSE: Volume and spend justify dedicated team';
  }

  // Agency for mid-scale
  if (monthlyUASpend > 50000 && creativesPerMonth > 4) {
    return 'AGENCY: Good balance of quality and flexibility';
  }

  // Hybrid if you have developers
  if (inHouseDevAvailable && monthlyUASpend > 100000) {
    return 'HYBRID: In-house prototypes + agency polish';
  }

  // Freelance for testing
  if (monthlyUASpend < 50000 || creativesPerMonth < 4) {
    return 'FREELANCE: Test market viability before committing';
  }

  return 'AGENCY: Default recommendation for most studios';
}
```

---

## Interview Questions

### Q1: "Calculate the CPI given the following scenario: CPM is $15, CTR is 4%, and CVR (click-to-install) is 30%."

**Strong Answer:**

"Let me work through this step by step.

First, I'll calculate IPM (installs per 1000 impressions):

```
IPM = CTR × CVR × 1000
IPM = 0.04 × 0.30 × 1000
IPM = 12
```

Then CPI:

```
CPI = CPM / IPM
CPI = $15 / 12
CPI = $1.25
```

To verify: for every 1,000 impressions, we get 40 clicks (4% CTR), and 12 installs (30% of 40 clicks). At $15 per 1,000 impressions, that's $15/12 = $1.25 per install.

This is a strong CPI for most casual game genres. The 4% CTR suggests an engaging creative (likely a playable ad), and the 30% CVR indicates good expectation-to-reality match."

---

### Q2: "A playable ad has 500,000 impressions, 25,000 clicks, 8,000 installs. Of those installers, 3,200 are active on D1 and 400 are active on D30. The total revenue from these users after 30 days is $6,000. Calculate all relevant metrics."

**Strong Answer:**

```
Given:
- Impressions: 500,000
- Clicks: 25,000
- Installs: 8,000
- D1 active: 3,200
- D30 active: 400
- Revenue (D30): $6,000

Calculated metrics:

CTR = Clicks / Impressions = 25,000 / 500,000 = 5.0%
CVR = Installs / Clicks = 8,000 / 25,000 = 32.0%
IVR = Installs / Impressions = 8,000 / 500,000 = 1.6%
IPM = IVR × 1000 = 16.0

D1 Retention = 3,200 / 8,000 = 40.0%
D30 Retention = 400 / 8,000 = 5.0%

ARPU (D30) = $6,000 / 8,000 = $0.75

If ad spend was, say, $10,000:
  CPI = $10,000 / 8,000 = $1.25
  CPM = ($10,000 / 500,000) × 1000 = $20.00
  D30 ROAS = $6,000 / $10,000 = 60%
```

**Analysis:**

- CTR of 5% is strong, indicating high engagement
- 40% D1 retention is excellent (above industry average of 35%)
- 5% D30 retention is solid
- $0.75 ARPU at D30 is reasonable for casual games
- 60% D30 ROAS means we need D60-D90 to break even, which is typical
- If LTV projection hits $1.50+ at D180, this is a profitable campaign

The overall picture shows a high-quality creative driving good user quality."

---

### Q3: "What is ROAS and why is it more important than CPI?"

**Strong Answer:**

"CPI tells you how much you paid per user. ROAS tells you whether that investment was profitable.

**Why CPI alone is misleading:**

A $0.50 CPI user who opens the app once and never returns generates $0 revenue. ROAS = 0%.
A $5.00 CPI user who plays daily for 6 months and spends $20 on IAP generates great returns. ROAS = 400%.

**ROAS accounts for the full picture:**

```
ROAS = Revenue from acquired users / Ad spend × 100%

It incorporates:
1. How much you paid (CPI, ad spend)
2. How well users retained (D1, D7, D30 retention)
3. How much they spent (IAP revenue)
4. How much ad revenue they generated (in-game ads)
```

**ROAS targets by timeline:**

```
D0:  5-10%   (install day revenue)
D7:  25-40%  (first week)
D30: 60-90%  (first month)
D90: 90-120% (quarter)
D180: 120%+  (breakeven + profit)
```

**In practice, studios use ROAS to:**

1. Decide which ad networks to scale (high ROAS networks get more budget)
2. Choose which creatives to keep running (best ROAS wins)
3. Set CPI bids (LTV prediction × target ROAS margin = max CPI bid)
4. Decide whether to keep acquiring users at all

The nuance is that you need enough data (typically 1000+ installs) and enough time (D30+) to reliably measure ROAS. Early decisions often use proxy metrics like D1 retention and early engagement as predictors."

---

### Q4: "Explain the difference between CPM, eCPM, and why a publisher would prefer playable ads."

**Strong Answer:**

"**CPM** is what the **advertiser pays** per 1,000 impressions. It's a cost metric.

**eCPM** is what the **publisher earns** per 1,000 impressions. It's a revenue metric.

They can differ because:

- Ad networks take a cut (typically 30-40%)
- Fill rates vary (not every ad request gets filled)
- Different ad formats in the same slot earn differently

**Formula comparison:**

```
CPM (advertiser) = Ad spend / Impressions × 1000
eCPM (publisher) = Publisher earnings / Impressions × 1000
```

**Why publishers prefer playable ads:**

1. **Higher eCPM**: Playable ads command $20-50 eCPM vs. $5-15 for standard interstitials. Publishers earn 2-4x more revenue.

2. **Better user experience**: Users engage rather than skip. This leads to less ad fatigue and lower churn from the publisher's own app.

3. **Higher fill rate**: Advertiser demand for playable ad inventory is growing, meaning more of the publisher's ad requests get filled.

4. **Session length preservation**: Users who enjoy an ad feel positive about the experience, and are more likely to continue using the publisher's app.

However, there's a tradeoff: playable ads take longer to load and consume more data. Smart publishers implement:

- Loading playable ads during natural pauses (between levels)
- WiFi-only for larger creatives
- Fallback to video if playable fails to load"

---

### Q5: "How do you decide whether a playable ad creative is performing well enough to keep running?"

**Strong Answer:**

"I evaluate creatives across three dimensions: efficiency, quality, and sustainability.

**1. Efficiency metrics (is it cost-effective?):**

```
- IPM > 15 (installs per mille)
- CPI within target for genre (e.g., < $2 for casual)
- CTR > 3% (shows engagement)
```

**2. Quality metrics (are we getting good users?):**

```
- D1 retention ≥ 35% (users stick around)
- D7 retention ≥ 15%
- D7 ROAS > 25% of target
- Cohort LTV trending toward CPI breakeven within expected window
```

**3. Sustainability metrics (how long will it last?):**

```
- Frequency < 3 per user per day
- CTR trend stable or declining <5% per week
- No significant creative fatigue signals
```

**Decision framework:**

```
                    Good User Quality    Poor User Quality
                    (D1 > 35%)          (D1 < 30%)
                    ┌────────────────┬──────────────────┐
 Low CPI            │ SCALE UP       │ INVESTIGATE      │
 (below target)     │ Increase spend │ Check targeting   │
                    │ Expand networks│ Fix game/creative │
                    ├────────────────┼──────────────────┤
 High CPI           │ OPTIMIZE       │ KILL             │
 (above target)     │ Test variants  │ Replace creative  │
                    │ Adjust bidding │ Start new concept  │
                    └────────────────┴──────────────────┘
```

I also compare against the portfolio: is this creative in the top 25% of all active creatives? If not, replace it with a new concept. The marginal cost of a new creative ($1-5K) is tiny compared to the campaign spend it influences ($50K-500K)."

---

### Q6: "A competitor's playable ad has a much higher CTR than yours. How do you analyze and respond?"

**Strong Answer:**

"First, I'd verify the data. Higher CTR doesn't necessarily mean better performance if the installs are low quality. But assuming it's genuinely better:

**Analysis (what I'd do):**

1. **Play their ad repeatedly** and note:

   - What's the hook? (First 3 seconds)
   - How long is the gameplay?
   - How difficult is it?
   - What's the CTA design and timing?
   - What emotional trigger are they using? (Satisfaction, curiosity, frustration)

2. **Deconstruct the design patterns:**

   - Is the game simpler? (Simplicity often wins)
   - Are they using fake gameplay? (Showing impossible/enhanced scenarios)
   - Is the end card more compelling?
   - Are they using urgency? (Timer, limited offer)

3. **Systematic response:**

   Week 1: Quick wins

   - Test their CTA style on our existing creative
   - Test their game length on our creative
   - A/B test 3 variants inspired by their approach

   Week 2: New concepts

   - Build a new creative using their best elements + our unique twist
   - Test different hooks (the first 3 seconds matter most)

   Week 3: Differentiate

   - Find an angle they're NOT doing
   - Test completely different emotional triggers
   - Try a different game genre that showcases our game better

**Key principle:** Don't just copy — understand WHY their approach works and apply the underlying principle in your own way. Direct copies usually underperform because the audience has already seen the competitor's version."

---

### Q7: "Explain creative fatigue and your strategy for managing it."

**Strong Answer:**

"Creative fatigue occurs when an ad's performance declines because the target audience has seen it too many times. It's the natural lifecycle of every ad creative.

**Detection signals:**

- CTR declining 5%+ week-over-week
- CPM rising (network detects lower engagement, charges more to serve it)
- Frequency (avg views per user) exceeding 3 per day
- IPM declining faster than seasonal/market trends

**My management strategy operates on three time horizons:**

**Daily: Monitor and react**

- Dashboard tracking CTR, CPI, ROAS by creative
- Automated alerts when any metric drops >15% from 7-day average
- Pause underperforming creatives before they waste budget

**Weekly: Iterate and test**

- Always have 3-5 active creatives per campaign
- Launch 1-2 new variants per week
- Variants test: colors, difficulty, CTA text, game length
- Kill bottom 20% performers, scale top 20%

**Monthly: Refresh and innovate**

- Completely new creative concepts every 3-4 weeks
- Different game genres, new hooks, fresh themes
- Seasonal updates (holidays, events, trending topics)
- Competitor analysis for new ideas

**Budget allocation:**

```
70% - Proven performers (scale what works)
20% - Variants of winners (iterate)
10% - New experimental concepts (innovate)
```

**The math:** If a creative's average lifespan is 3 weeks and you need 3 active at all times, you need to ship ~4 new creatives per month. At $2K each, that's $8K/month in creative costs — typically <2% of ad spend for a studio running $500K+ monthly campaigns."

---

### Q8: "What metrics would you present in a weekly performance review meeting?"

**Strong Answer:**

"I'd structure the report around three questions: How much did we spend? What did we get? Was it worth it?

```
WEEKLY PERFORMANCE REPORT
=========================

1. SPEND OVERVIEW
   ├── Total spend: $125,000 (+5% vs last week)
   ├── By network: Facebook 40%, Unity 30%, ironSource 20%, Other 10%
   └── By creative: Top 3 creatives account for 75% of spend

2. ACQUISITION METRICS
   ├── Total installs: 62,500
   ├── CPI: $2.00 (target: $2.50, under budget ✓)
   ├── IPM: 18.5 (up 12% from last week)
   ├── CTR: 4.2% (stable)
   └── CVR: 28% (down 3%, investigate)

3. QUALITY METRICS
   ├── D1 retention: 38% (target: 35% ✓)
   ├── D7 retention: 16% (target: 15% ✓)
   ├── D7 ROAS: 28% (on track for 100% at D90)
   └── Cohort LTV trending: $3.20 projected D90

4. CREATIVE PERFORMANCE
   ├── Active creatives: 5
   ├── Best performer: Match-3 Neon (CPI $1.60, D1 42%)
   ├── Worst performer: Runner Galaxy (CPI $3.10, D1 28%) → PAUSE
   ├── New this week: Puzzle Challenge (launched Wed, early data promising)
   └── In production: 2 new concepts for next week

5. ACTION ITEMS
   ├── Scale Match-3 Neon on Unity Ads (underspent on this network)
   ├── Pause Runner Galaxy, reallocate budget
   ├── Investigate CVR drop (end card? targeting?)
   └── Ship 2 variants of Match-3 Neon (test color + difficulty)
```

The key is making it actionable. Every slide/section should answer 'So what? What do we do about it?'"

---

### Q9: "How do you calculate LTV and why is it hard to measure accurately?"

**Strong Answer:**

"LTV (Lifetime Value) is the total revenue a user generates over their entire relationship with your game.

**Calculation methods:**

**1. Simple projection:**

```
LTV = ARPU_daily × Σ(retention_day_n) for n = 0 to N
```

**2. Cohort-based (more accurate):**

```
For each cohort (users acquired on the same day):
Track their cumulative revenue over 30, 60, 90, 180 days
LTV_D30 = Total cohort revenue at D30 / Cohort size
```

**3. Predictive (most useful, hardest):**

```
Use D7 retention + D7 revenue to predict D180 LTV
Models: logarithmic decay, power law, custom ML
```

**Why it's hard to measure accurately:**

1. **Time lag:** You don't know D180 LTV until 180 days have passed. By then, your creative and targeting may have changed completely.

2. **Organic overlap:** Did the user install because of your ad, or would they have installed anyway? Attribution is imperfect.

3. **Ad revenue complexity:** Users generate revenue from watching ads in your game, which depends on their session length, engagement, and the ad market conditions when they play.

4. **IAP whales:** A single whale can skew cohort LTV dramatically. One user spending $500 in a 1,000-person cohort adds $0.50 to average LTV.

5. **Market changes:** App Store algorithm changes, competitor launches, seasonal trends all affect retention curves in ways you can't predict.

6. **Attribution windows:** Post-install events (purchases) need to be attributed back to the original ad. Different networks use different attribution windows (7-day, 28-day).

**Practical approach:**

- Use D7 LTV as a proxy for early decisions (well-correlated with D180)
- Build a predictive model using historical cohort data
- Always compare cohort-to-cohort, not absolute numbers
- Update LTV projections weekly as more data comes in"

---

### Q10: "Your boss says 'We need to cut CPI by 30%. How?' What's your plan?"

**Strong Answer:**

"Cutting CPI by 30% is aggressive but achievable. I'd attack it from three angles simultaneously:

**1. Creative optimization (biggest lever):**
The #1 driver of CPI is creative quality. Higher IPM = lower CPI.

```
CPI = CPM / IPM
To cut CPI by 30%, I need IPM to increase by ~43% (or CPM to decrease by 30%).
```

Actions:

- Analyze top 10% performing creatives across ALL competitors in the genre (use creative intelligence tools like Sensor Tower, AppMagic)
- Build 5 new concepts testing radically different hooks
- A/B test aggressively: test 3-4 variables per week
- Focus on the first 3 seconds (hook determines CTR)
- Test shorter gameplay duration (15s vs 25s)

**2. Targeting and network optimization (medium lever):**

- Identify which GEOs have lowest CPI (often Southeast Asia, LATAM, Eastern Europe)
- Shift budget to high-IPM networks (some networks have 2x performance difference)
- Use lookalike audiences based on highest-LTV users (not just any installers)
- Test different ad placements within each network
- Increase bids during low-competition times (late night, weekday mornings)

**3. Funnel optimization (smaller but compounds):**

- Improve app store page (better screenshots, video, description) to boost CVR
- Test different CTA text and end card designs
- Reduce ad load time (faster first frame = lower abandonment)
- Ensure seamless App Store redirect

**Timeline:**

- Week 1: Launch 5 new creative concepts, start testing
- Week 2: Analyze results, cut losers, double down on winners
- Week 3: Targeting adjustments based on network data
- Week 4: Should see measurable CPI improvement
- Month 2: Continue iterating, target the full 30% reduction

**Realistic expectation:** 15-20% CPI reduction in month 1, full 30% by month 2-3 with sustained creative iteration."
