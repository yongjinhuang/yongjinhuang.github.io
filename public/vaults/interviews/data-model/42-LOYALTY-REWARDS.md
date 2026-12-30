# Data Model: Loyalty & Rewards (Starbucks/Airlines)

A loyalty program must track points earning, redemption, expiration, and tier qualification while maintaining financial-grade accuracy -- loyalty points are a liability on the company's balance sheet. The data model uses an append-only ledger for audit compliance, FIFO lot-based expiration for fair point aging, and a tier system with qualification windows. The central challenge is that points are effectively a currency: they must never be double-spent, lost, or miscounted.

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
      max-width: 1376px;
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
    svg { display: block; width: 100%; min-width: 1376px; }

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
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1376 1064" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="42-loyalty-rewards-0-0-title 42-loyalty-rewards-0-0-desc">
        <title id="42-loyalty-rewards-0-0-title">High-Level Architecture</title>
        <desc id="42-loyalty-rewards-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Point of Sale, Mobile App, Partner API, Earning Service and 10 related components.</desc>
        <defs>
          <pattern id="42-loyalty-rewards-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="42-loyalty-rewards-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="42-loyalty-rewards-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="42-loyalty-rewards-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="42-loyalty-rewards-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#42-loyalty-rewards-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="88" y="56" width="604" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="100" y="60" width="112" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="156" y="69" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CLIENT TOUCHPOINTS</text>
        <rect class="dd-zone" x="712" y="48" width="524" height="128" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="724" y="52" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="772" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">BACKGROUND JOBS</text>
        <path class="dd-line-accent" d="M 186,152 V 188 Q 186,196 194,196 H 619 Q 627,196 627,204 V 376" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#42-loyalty-rewards-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 373,152 V 204 Q 373,212 381,212 H 621 a 6,6 0 0,1 12,0 H 660 Q 668,212 668,220 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 419,152 V 220 Q 419,228 427,228 H 621 a 6,6 0 0,1 12,0 H 662 a 6,6 0 0,1 12,0 H 900 Q 908,228 908,236 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 600,152 V 236 Q 600,244 608,244 H 621 a 6,6 0 0,1 12,0 H 662 a 6,6 0 0,1 12,0 H 701 Q 709,244 709,252 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 672,444 V 472 Q 672,480 680,480 H 932 Q 940,480 940,488 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 944,720 V 756 Q 944,764 936,764 H 652 Q 644,764 644,772 V 880" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 713,444 V 488 Q 713,496 721,496 H 934 a 6,6 0 0,1 12,0 H 1104 Q 1112,496 1112,504 V 644" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 631,444 V 504 Q 631,512 639,512 H 686 Q 694,512 694,520 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 698,720 V 772 Q 698,780 690,780 H 650 a 6,6 0 0,0 -12,0 H 611 Q 603,780 603,788 V 880" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 865,444 V 520 Q 865,528 857,528 H 700 a 6,6 0 0,0 -12,0 H 184 Q 176,528 176,536 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 959,444 V 536 Q 959,544 967,544 H 1106 a 6,6 0 0,1 12,0 H 1142 Q 1150,544 1150,552 V 644" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 912,444 V 552 Q 912,560 904,560 H 700 a 6,6 0 0,0 -12,0 H 432 Q 424,560 424,568 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 805,160 V 252 Q 805,260 813,260 H 902 a 6,6 0 0,1 12,0 H 1248 Q 1256,260 1256,268 V 568 Q 1256,576 1248,576 H 1196 Q 1188,576 1188,584 V 644" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 871,160 V 268 Q 871,276 879,276 H 902 a 6,6 0 0,1 12,0 H 1264 Q 1272,276 1272,284 V 788 Q 1272,796 1264,796 H 692 Q 684,796 684,804 V 880" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1142,152 V 284 Q 1142,292 1150,292 H 1250 a 6,6 0 0,1 12,0 H 1280 Q 1288,292 1288,300 V 804 Q 1288,812 1280,812 H 733 Q 725,812 725,820 V 880" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1070,152 V 300 Q 1070,308 1062,308 H 914 a 6,6 0 0,0 -12,0 H 715 a 6,6 0 0,0 -12,0 H 674 a 6,6 0 0,0 -12,0 H 633 a 6,6 0 0,0 -12,0 H 438 Q 430,308 430,316 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 186,152 V 188 Q 186,196 194,196 H 619 Q 627,196 627,204 V 376"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Point of Sale, Mobile App, Partner API">
          <rect class="dd-mask" x="104" y="84" width="164" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="104" y="84" width="164" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="112" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="126" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="186" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Point of Sale</text>
          <rect class="dd-mask" x="320" y="84" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="320" y="84" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="328" y="90" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="344" y="99" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="396" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mobile App</text>
          <rect class="dd-mask" x="524" y="84" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="524" y="84" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="532" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="546" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="600" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Partner API</text>
          <rect class="dd-mask" x="728" y="76" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="728" y="76" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="736" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="752" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="834" y="121" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Point Expiration Job</text>
          <text class="dd-txt-muted" x="834" y="139" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Daily FIFO scan</text>
          <rect class="dd-mask" x="992" y="84" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="992" y="84" width="228" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1000" y="90" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1016" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="1106" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tier Recalculation Job</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Earning Service, Redemption Service, Notification Service">
          <rect class="dd-mask" x="580" y="376" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="580" y="376" width="176" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="588" y="382" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="604" y="391" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="668" y="421" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Earning Service</text>
          <text class="dd-wm-accent" x="748" y="438" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="808" y="376" width="200" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="808" y="376" width="200" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="816" y="382" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="830" y="391" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="908" y="421" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redemption Service</text>
          <rect class="dd-mask" x="316" y="376" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="316" y="376" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="324" y="382" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="338" y="391" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="422" y="421" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notification Service</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Tier Management Service, Rule Engine, Points Ledger">
          <rect class="dd-mask" x="576" y="652" width="236" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="576" y="652" width="236" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="584" y="658" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="598" y="667" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="694" y="697" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tier Management Service</text>
          <rect class="dd-mask" x="864" y="652" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="864" y="652" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="872" y="658" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="886" y="667" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="940" y="697" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rule Engine</text>
          <rect class="dd-mask" x="1068" y="644" width="164" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1068" y="644" width="164" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1076" y="650" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1092" y="659" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="1150" y="689" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Points Ledger</text>
          <text class="dd-txt-muted" x="1150" y="707" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Append-Only</text>
          <rect class="dd-mask" x="88" y="652" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="88" y="652" width="176" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="96" y="658" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="114" y="667" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="176" y="697" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rewards Catalog</text>
          <rect class="dd-mask" x="316" y="652" width="208" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="316" y="652" width="208" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="324" y="658" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="338" y="667" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="420" y="697" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fulfillment Service</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: PostgreSQL">
          <rect class="dd-mask" x="552" y="880" width="216" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="552" y="880" width="216" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="560" y="886" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="574" y="895" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="660" y="927" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="660" y="945" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">members, tiers, · rewards,</text>
          <text class="dd-txt-muted" x="660" y="958" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">earning_rules</text>
        </g>
        <line class="dd-rule" x1="40" y1="1012" x2="1336" y2="1012" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1028" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1040" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1048" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="1040" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1048" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="265" y="1040" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1048" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1040" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1048" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

---

## Table Responsibilities

| Table               | Purpose                                                   | Why It Exists                                                                                                  |
| ------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| **members**         | Loyalty program membership with tier tracking             | Links a user to the loyalty program with lifetime aggregates and current tier status                           |
| **points_balances** | Real-time point balance by type                           | Provides instant balance lookups with optimistic locking to prevent race conditions on concurrent transactions |
| **points_ledger**   | Append-only record of every point movement                | Immutable audit trail; the source of truth for all point operations; analogous to a financial ledger           |
| **point_lots**      | Individual batches of earned points with expiration dates | Enables FIFO expiration and redemption -- oldest points are used/expired first                                 |
| **tiers**           | Tier definitions with thresholds and benefits             | Defines the tier structure (bronze through platinum) with qualification rules and multipliers                  |
| **tier_history**    | Records every tier change                                 | Audit trail for tier upgrades, downgrades, and renewals; enables dispute resolution                            |
| **earning_rules**   | Configurable rules for how points are earned              | Decouples earning logic from code; enables marketing to launch campaigns without engineering changes           |
| **rewards**         | Catalog of redeemable items                               | What members can spend points on; includes inventory tracking and tier-gating                                  |
| **redemptions**     | Records of point-for-reward exchanges                     | Tracks the full lifecycle of a redemption from hold through fulfillment or cancellation                        |

---

## Detailed Field Descriptions

### members

| Field                | Type       | Description                                                                  |
| -------------------- | ---------- | ---------------------------------------------------------------------------- |
| member_id            | PK, UUID   | Unique loyalty member identifier                                             |
| user_id              | FK → users | Links to the user account; a user may have one loyalty membership            |
| enrollment_status    | ENUM       | active, suspended, closed; suspended members cannot earn or redeem           |
| current_tier_id      | FK → tiers | Current tier level; determines earn multiplier and reward eligibility        |
| tier_qualified_until | DATE       | When current tier status expires; if not re-qualified, member is downgraded  |
| lifetime_earned      | BIGINT     | Total points ever earned; used for lifetime tier qualification and analytics |
| lifetime_redeemed    | BIGINT     | Total points ever redeemed; part of the liability calculation                |
| lifetime_expired     | BIGINT     | Total points that expired unused; important for financial reporting          |
| joined_at            | TIMESTAMP  | When the member enrolled in the loyalty program                              |

### points_balances

| Field       | Type                  | Description                                                                                     |
| ----------- | --------------------- | ----------------------------------------------------------------------------------------------- |
| member_id   | FK, composite PK      | Which member's balance                                                                          |
| point_type  | VARCHAR, composite PK | base, bonus, promotional; different types may have different expiration rules                   |
| balance     | BIGINT                | Current available point balance                                                                 |
| held_amount | BIGINT                | Points currently held (reserved) for pending redemptions; cannot be spent or expired            |
| version     | INT                   | Optimistic locking; prevents race conditions when two transactions try to deduct simultaneously |

### points_ledger (append-only, immutable)

| Field           | Type            | Description                                                                             |
| --------------- | --------------- | --------------------------------------------------------------------------------------- |
| entry_id        | PK, UUID        | Unique ledger entry identifier                                                          |
| member_id       | FK → members    | Which member this entry affects                                                         |
| point_type      | VARCHAR         | base, bonus, promotional; matches points_balances.point_type                            |
| operation       | ENUM            | earn, redeem, expire, adjust, hold, release; every point movement has a named operation |
| amount          | BIGINT          | Positive for earn/release, negative for redeem/expire/hold; signed amount               |
| running_balance | BIGINT          | Balance after this operation; enables point-in-time balance reconstruction              |
| reference_id    | UUID            | Links to the source (transaction_id, redemption_id, earning_rule_id); enables tracing   |
| idempotency_key | VARCHAR, UNIQUE | Prevents double-crediting from retried events                                           |
| created_at      | TIMESTAMP       | When this entry was recorded; immutable                                                 |

### point_lots (FIFO expiration)

| Field            | Type               | Description                                                                    |
| ---------------- | ------------------ | ------------------------------------------------------------------------------ |
| lot_id           | PK, UUID           | Unique lot identifier                                                          |
| member_id        | FK → members       | Which member earned this lot                                                   |
| earned_amount    | BIGINT             | Original points in this lot; never changes after creation                      |
| remaining_amount | BIGINT             | Points still available in this lot; decremented on redemption or expiration    |
| earned_at        | TIMESTAMP          | When these points were earned; determines FIFO order                           |
| expires_at       | TIMESTAMP          | When these points expire if not used; typically 12-24 months after earning     |
| source_rule_id   | FK → earning_rules | Which rule generated these points; useful for analytics and dispute resolution |

### tiers

| Field                   | Type     | Description                                                                        |
| ----------------------- | -------- | ---------------------------------------------------------------------------------- |
| tier_id                 | PK, UUID | Unique tier identifier                                                             |
| name                    | ENUM     | bronze, silver, gold, platinum; display name and sort order                        |
| qualification_threshold | BIGINT   | Points required to qualify for this tier within the qualification window           |
| retention_threshold     | BIGINT   | Points required to retain this tier at renewal; typically lower than qualification |
| earn_multiplier         | DECIMAL  | Multiplier applied to base earning (e.g., gold = 1.5x, platinum = 2x)              |
| benefits_json           | JSONB    | Tier-specific perks (free shipping, priority support, exclusive access)            |

### tier_history

| Field                      | Type         | Description                                                                        |
| -------------------------- | ------------ | ---------------------------------------------------------------------------------- |
| member_id                  | FK → members | Which member changed tier                                                          |
| old_tier_id                | FK → tiers   | Previous tier; null for initial enrollment                                         |
| new_tier_id                | FK → tiers   | New tier after the change                                                          |
| change_type                | ENUM         | upgrade, downgrade, renewal; categorizes the reason for the change                 |
| qualifying_points          | BIGINT       | Points accumulated during the qualification window; evidence for the tier decision |
| qualification_window_start | DATE         | Start of the evaluation period                                                     |
| qualification_window_end   | DATE         | End of the evaluation period                                                       |
| changed_at                 | TIMESTAMP    | When the tier change took effect                                                   |

### earning_rules

| Field                | Type      | Description                                                                                       |
| -------------------- | --------- | ------------------------------------------------------------------------------------------------- |
| rule_id              | PK, UUID  | Unique rule identifier                                                                            |
| name                 | VARCHAR   | Human-readable rule name (e.g., "Standard Purchase", "Double Points Weekend")                     |
| rule_type            | ENUM      | spend (per dollar), activity (per action), partner (partner transactions), campaign (promotional) |
| points_per_unit      | INT       | Base points earned per unit (e.g., 1 point per dollar spent)                                      |
| tier_multiplier_json | JSONB     | Tier-specific multipliers: `{"bronze": 1, "silver": 1.25, "gold": 1.5, "platinum": 2}`            |
| daily_cap            | INT       | Maximum points earnable per day under this rule; prevents gaming and limits liability             |
| effective_from       | TIMESTAMP | When this rule becomes active; enables scheduling promotional campaigns                           |
| effective_until      | TIMESTAMP | When this rule expires; null for permanent rules                                                  |

### rewards

| Field            | Type     | Description                                                                                               |
| ---------------- | -------- | --------------------------------------------------------------------------------------------------------- |
| reward_id        | PK, UUID | Unique reward identifier                                                                                  |
| name             | VARCHAR  | Reward display name (e.g., "Free Coffee", "$10 Voucher", "Lounge Access")                                 |
| description      | TEXT     | Detailed reward description                                                                               |
| points_cost      | BIGINT   | How many points this reward costs to redeem                                                               |
| reward_type      | ENUM     | product (physical item), voucher (discount code), experience (event/lounge), partner (third-party reward) |
| inventory_count  | INT      | Available quantity; null for unlimited digital rewards                                                    |
| daily_limit      | INT      | Maximum redemptions per day across all members; prevents stock-outs from bot attacks                      |
| tier_eligibility | ARRAY    | Which tiers can redeem this reward (e.g., ["gold", "platinum"] for exclusive rewards)                     |

### redemptions

| Field         | Type         | Description                                                                                          |
| ------------- | ------------ | ---------------------------------------------------------------------------------------------------- |
| redemption_id | PK, UUID     | Unique redemption identifier                                                                         |
| member_id     | FK → members | Who redeemed                                                                                         |
| reward_id     | FK → rewards | What was redeemed                                                                                    |
| points_spent  | BIGINT       | Points deducted for this redemption                                                                  |
| status        | ENUM         | held (points reserved), confirmed (order placed), fulfilled (delivered), cancelled (points returned) |
| hold_id       | UUID         | References the points_ledger hold entry; used to release points if cancelled                         |
| voucher_code  | VARCHAR      | Generated voucher/discount code; null for physical rewards                                           |
| fulfilled_at  | TIMESTAMP    | When the reward was delivered; null until fulfilled                                                  |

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
      <svg viewBox="0 0 960 1300" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="42-loyalty-rewards-1-1-title 42-loyalty-rewards-1-1-desc">
        <title id="42-loyalty-rewards-1-1-title">ER Diagram</title>
        <desc id="42-loyalty-rewards-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across members, tiers, points_balances, points_ledger and 5 related components.</desc>
        <defs>
          <pattern id="42-loyalty-rewards-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="42-loyalty-rewards-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="42-loyalty-rewards-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="42-loyalty-rewards-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="42-loyalty-rewards-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#42-loyalty-rewards-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 457,252 V 264 Q 457,272 465,272 H 792 Q 800,272 800,280 V 912 Q 800,920 792,920 H 254 Q 246,920 246,928 V 1028" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#42-loyalty-rewards-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 380,252 V 280 Q 380,288 372,288 H 220 Q 212,288 212,296 V 424" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#42-loyalty-rewards-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 405,252 V 296 Q 405,304 413,304 H 436 Q 444,304 444,312 V 396" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#42-loyalty-rewards-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 431,252 V 312 Q 431,320 439,320 H 438 a 6,6 0 0,1 12,0 H 668 Q 676,320 676,328 V 404" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#42-loyalty-rewards-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 483,252 V 328 Q 483,336 491,336 H 670 a 6,6 0 0,1 12,0 H 808 Q 816,336 816,344 V 612 Q 816,620 808,620 H 806 a 6,6 0 0,0 -12,0 H 338 Q 330,620 330,628 V 696" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#42-loyalty-rewards-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 508,252 V 344 Q 508,352 516,352 H 670 a 6,6 0 0,1 12,0 H 794 a 6,6 0 0,1 12,0 H 824 Q 832,352 832,360 V 628 Q 832,636 824,636 H 806 a 6,6 0 0,0 -12,0 H 580 Q 572,636 572,644 V 696" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#42-loyalty-rewards-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 576,900 V 928 Q 576,936 568,936 H 460 Q 452,936 452,944 V 1012" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#42-loyalty-rewards-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 680,588 V 644 Q 680,652 688,652 H 794 a 6,6 0 0,1 12,0 H 840 Q 848,652 848,660 V 944 Q 848,952 840,952 H 692 Q 684,952 684,960 V 1012" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#42-loyalty-rewards-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 334,900 V 960 Q 334,968 326,968 H 252 a 6,6 0 0,0 -12,0 H 190 Q 182,968 182,976 V 1028" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#42-loyalty-rewards-1-1-arrow)"/>
        <rect class="dd-mask" x="808" y="590" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="854" y="599" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· CURRENT TIER</text>
        <rect class="dd-mask" x="246" y="269" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="296" y="278" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE PER POINT…</text>
        <rect class="dd-mask" x="452" y="344" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="502" y="353" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ALL POINT OPE…</text>
        <rect class="dd-mask" x="504" y="301" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="554" y="310" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ALL EARNED BA…</text>
        <rect class="dd-mask" x="523" y="627" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="573" y="636" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ALL TIER CHAN…</text>
        <rect class="dd-mask" x="620" y="333" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="670" y="342" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ALL REDEMPTIO…</text>
        <rect class="dd-mask" x="466" y="917" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="514" y="926" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· WHICH REWARD…</text>
        <rect class="dd-mask" x="740" y="796" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="790" y="805" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· WHICH RULE GE…</text>
        <rect class="dd-mask" x="208" y="949" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="258" y="958" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· OLD AND NEW T…</text>
        <rect class="dd-mask" x="348" y="48" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="348" y="48" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="348" y1="92" x2="540" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="360" y="63" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="360" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">members</text>
        <text class="dd-txt-ink" x="360" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID member_id PK</text>
        <text class="dd-txt-ink" x="360" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id FK</text>
        <text class="dd-txt-ink" x="360" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM enrollment_status</text>
        <text class="dd-txt-ink" x="360" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID current_tier_id FK</text>
        <text class="dd-txt-ink" x="360" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DATE tier_qualified_until</text>
        <text class="dd-txt-ink" x="360" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT lifetime_earned</text>
        <text class="dd-txt-ink" x="360" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT lifetime_redeemed</text>
        <text class="dd-txt-ink" x="360" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="112" y="1028" width="204" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="112" y="1028" width="204" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="112" y1="1072" x2="316" y2="1072" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="124" y="1043" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="124" y="1062" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">tiers</text>
        <text class="dd-txt-ink" x="124" y="1088" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID tier_id PK</text>
        <text class="dd-txt-ink" x="124" y="1106" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM name</text>
        <text class="dd-txt-ink" x="124" y="1124" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT qualification_threshold</text>
        <text class="dd-txt-ink" x="124" y="1142" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT retention_threshold</text>
        <text class="dd-txt-ink" x="124" y="1160" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL earn_multiplier</text>
        <text class="dd-txt-ink" x="124" y="1178" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB benefits_json</text>
        <rect class="dd-mask" x="116" y="424" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="116" y="424" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="116" y1="468" x2="308" y2="468" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="128" y="439" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="128" y="458" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">points_balances</text>
        <text class="dd-txt-ink" x="128" y="484" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID member_id PK, FK</text>
        <text class="dd-txt-ink" x="128" y="502" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR point_type PK</text>
        <text class="dd-txt-ink" x="128" y="520" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT balance</text>
        <text class="dd-txt-ink" x="128" y="538" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT held_amount</text>
        <text class="dd-txt-ink" x="128" y="556" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT version</text>
        <rect class="dd-mask" x="348" y="396" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="348" y="396" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="348" y1="440" x2="540" y2="440" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="360" y="411" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="360" y="430" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">points_ledger</text>
        <text class="dd-txt-ink" x="360" y="456" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID entry_id PK</text>
        <text class="dd-txt-ink" x="360" y="474" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID member_id FK</text>
        <text class="dd-txt-ink" x="360" y="492" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR point_type</text>
        <text class="dd-txt-ink" x="360" y="510" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM operation</text>
        <text class="dd-txt-ink" x="360" y="528" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT amount</text>
        <text class="dd-txt-ink" x="360" y="546" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT running_balance</text>
        <text class="dd-txt-ink" x="360" y="564" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID reference_id</text>
        <text class="dd-txt-ink" x="360" y="582" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="580" y="404" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="580" y="404" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="580" y1="448" x2="772" y2="448" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="592" y="419" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="592" y="438" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">point_lots</text>
        <text class="dd-txt-ink" x="592" y="464" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID lot_id PK</text>
        <text class="dd-txt-ink" x="592" y="482" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID member_id FK</text>
        <text class="dd-txt-ink" x="592" y="500" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT earned_amount</text>
        <text class="dd-txt-ink" x="592" y="518" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT remaining_amount</text>
        <text class="dd-txt-ink" x="592" y="536" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP earned_at</text>
        <text class="dd-txt-ink" x="592" y="554" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP expires_at</text>
        <text class="dd-txt-ink" x="592" y="572" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID source_rule_id FK</text>
        <rect class="dd-mask" x="224" y="696" width="212" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="224" y="696" width="212" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="224" y1="740" x2="436" y2="740" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="236" y="711" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="236" y="730" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">tier_history</text>
        <text class="dd-txt-ink" x="236" y="756" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID member_id FK</text>
        <text class="dd-txt-ink" x="236" y="774" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID old_tier_id FK</text>
        <text class="dd-txt-ink" x="236" y="792" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID new_tier_id FK</text>
        <text class="dd-txt-ink" x="236" y="810" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM change_type</text>
        <text class="dd-txt-ink" x="236" y="828" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT qualifying_points</text>
        <text class="dd-txt-ink" x="236" y="846" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DATE qualification_window_start</text>
        <text class="dd-txt-ink" x="236" y="864" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DATE qualification_window_end</text>
        <text class="dd-txt-ink" x="236" y="882" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="476" y="696" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="476" y="696" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="476" y1="740" x2="668" y2="740" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="488" y="711" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="488" y="730" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">redemptions</text>
        <text class="dd-txt-ink" x="488" y="756" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID redemption_id PK</text>
        <text class="dd-txt-ink" x="488" y="774" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID member_id FK</text>
        <text class="dd-txt-ink" x="488" y="792" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID reward_id FK</text>
        <text class="dd-txt-ink" x="488" y="810" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT points_spent</text>
        <text class="dd-txt-ink" x="488" y="828" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="488" y="846" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID hold_id</text>
        <text class="dd-txt-ink" x="488" y="864" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR voucher_code</text>
        <text class="dd-txt-ink" x="488" y="882" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="356" y="1012" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="356" y="1012" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="356" y1="1056" x2="548" y2="1056" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="368" y="1027" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="368" y="1046" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">rewards</text>
        <text class="dd-txt-ink" x="368" y="1072" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID reward_id PK</text>
        <text class="dd-txt-ink" x="368" y="1090" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="368" y="1108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT description</text>
        <text class="dd-txt-ink" x="368" y="1126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT points_cost</text>
        <text class="dd-txt-ink" x="368" y="1144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM reward_type</text>
        <text class="dd-txt-ink" x="368" y="1162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT inventory_count</text>
        <text class="dd-txt-ink" x="368" y="1180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT daily_limit</text>
        <text class="dd-txt-ink" x="368" y="1198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="588" y="1012" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="588" y="1012" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="588" y1="1056" x2="780" y2="1056" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="600" y="1027" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="600" y="1046" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">earning_rules</text>
        <text class="dd-txt-ink" x="600" y="1072" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID rule_id PK</text>
        <text class="dd-txt-ink" x="600" y="1090" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="600" y="1108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM rule_type</text>
        <text class="dd-txt-ink" x="600" y="1126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT points_per_unit</text>
        <text class="dd-txt-ink" x="600" y="1144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB tier_multiplier_json</text>
        <text class="dd-txt-ink" x="600" y="1162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT daily_cap</text>
        <text class="dd-txt-ink" x="600" y="1180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP effective_from</text>
        <text class="dd-txt-ink" x="600" y="1198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <line class="dd-rule" x1="40" y1="1248" x2="920" y2="1248" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1264" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1274" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1282" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="1274" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1282" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---


## Data Flow

1. **Transaction Event**: A purchase or qualifying activity event arrives (from POS, app, or partner API).

2. **Rule Matching**: The system evaluates `earning_rules` to find applicable rules based on rule_type, effective dates, and the transaction context. Multiple rules can match (e.g., base spend rule + promotional campaign).

3. **Points Calculation**: For each matching rule, points are calculated: `transaction_amount * points_per_unit * tier_multiplier`. The member's current tier determines the multiplier from `tier_multiplier_json`. The `daily_cap` is checked to prevent exceeding maximum earnings.

4. **Idempotency Check**: The `idempotency_key` (derived from the transaction ID) is checked against `points_ledger`. If it exists, the operation is a duplicate and is skipped.

5. **Ledger Entry**: An `earn` entry is appended to `points_ledger` with the calculated amount and running_balance. This is immutable.

6. **Balance Update**: `points_balances.balance` is incremented using optimistic locking (version check). If the version changed since read, the operation retries.

7. **Lot Creation**: A `point_lots` record is created with `earned_amount = remaining_amount`, `earned_at = now`, and `expires_at` calculated from the earning rule's expiration policy (typically 12-24 months).

8. **Tier Recalculation**: The system checks if the member's qualifying points (earned within the qualification window) now exceed the next tier's `qualification_threshold`. If so, a `tier_history` record is created with change_type = `upgrade`, the member's `current_tier_id` is updated, and `tier_qualified_until` is extended.

9. **Point Expiration (Batch Job)**: A daily batch job scans `point_lots` for rows where `expires_at < now` and `remaining_amount > 0`. For each expired lot: `remaining_amount` is zeroed, a points_ledger `expire` entry is created, and `points_balances.balance` is decremented. `members.lifetime_expired` is incremented.

10. **Redemption Flow**:
    - Member selects a reward → Check tier_eligibility → Check inventory_count → Check daily_limit
    - **Hold**: Create a `hold` entry in points_ledger, increment `points_balances.held_amount`, create redemption with status = `held`
    - **Confirm**: Deduct from oldest `point_lots` first (FIFO), create a `redeem` entry in points_ledger, update status to `confirmed`
    - **Fulfill**: Deliver the reward (ship product, generate voucher_code), update status to `fulfilled`
    - **Cancel** (if needed): Create a `release` entry in points_ledger, restore `points_balances.balance`, update status to `cancelled`

```html preview title="Data Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Data Flow</title>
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
    svg { display: block; width: 100%; min-width: 984px; }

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
    <h1>Data Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 984 1684" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="42-loyalty-rewards-2-2-title 42-loyalty-rewards-2-2-desc">
        <title id="42-loyalty-rewards-2-2-title">Data Flow</title>
        <desc id="42-loyalty-rewards-2-2-desc">Architecture diagram for Data Flow illustrating relationships across Transaction event arrives POS / App / Partner, Match earning_rules by type and effective dates, Calculate points: amount x points_per_unit x tier_multi</desc>
        <defs>
          <pattern id="42-loyalty-rewards-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="42-loyalty-rewards-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="42-loyalty-rewards-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="42-loyalty-rewards-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="42-loyalty-rewards-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#42-loyalty-rewards-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 268,108 V 125 Q 268,128 265,128 H 265 Q 262,128 262,131 V 216" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 274,276 V 300 Q 274,308 266,308 H 164 Q 156,308 156,316 V 400" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 160,472 V 484 Q 160,492 168,492 H 372 Q 380,492 380,500 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 357,620 V 632 Q 357,640 349,640 H 288 Q 280,640 280,648 V 716" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 403,620 V 648 Q 403,656 411,656 H 456 Q 464,656 464,664 V 716" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 284,772 V 788 Q 284,796 292,796 H 355 Q 363,796 363,804 V 872" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#42-loyalty-rewards-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 468,772 V 804 Q 468,812 460,812 H 421 Q 413,812 413,820 V 872" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 367,940 V 952 Q 367,960 375,960 H 386 Q 394,960 394,968 V 1020" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 417,940 V 968 Q 417,976 425,976 H 612 Q 620,976 620,984 V 1020" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 624,1080 V 1092 Q 624,1100 616,1100 H 498 Q 490,1100 490,1108 V 1144" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 494,1204 V 1221 Q 494,1224 497,1224 H 497 Q 500,1224 500,1227 V 1268" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 484,1328 V 1340 Q 484,1348 492,1348 H 496 Q 504,1348 504,1356 V 1392" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 461,1460 V 1472 Q 461,1480 453,1480 H 416 Q 408,1480 408,1488 V 1540" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 515,1460 V 1488 Q 515,1496 523,1496 H 584 Q 592,1496 592,1504 V 1540" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 510,104 V 136 Q 510,144 502,144 H 480 Q 472,144 472,152 V 216" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 476,276 V 316 Q 476,324 468,324 H 406 Q 398,324 398,332 V 400" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 730,104 V 152 Q 730,160 722,160 H 706 Q 698,160 698,168 V 204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 662,288 V 332 Q 662,340 654,340 H 624 Q 616,340 616,348 V 408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 734,288 V 348 Q 734,356 742,356 H 822 Q 830,356 830,364 V 408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 834,468 V 500 Q 834,508 826,508 H 594 Q 586,508 586,516 V 556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 582,616 V 664 Q 582,672 590,672 H 670 Q 678,672 678,680 V 716" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 682,776 V 820 Q 682,828 674,828 H 604 Q 596,828 596,836 V 880" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-loyalty-rewards-2-2-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 284,772 V 788 Q 284,796 292,796 H 355 Q 363,796 363,804 V 872"/>
        <rect class="dd-mask" x="302" y="647" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="318" y="656" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="422" y="637" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="434" y="646" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="402" y="984" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="434" y="993" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DUPLICATE</text>
        <rect class="dd-mask" x="502" y="957" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="518" y="966" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NEW</text>
        <rect class="dd-mask" x="416" y="1504" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="432" y="1513" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="542" y="1477" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="554" y="1486" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="624" y="368" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="636" y="377" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="766" y="337" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="782" y="346" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transaction event arrives, Match earning_rules, Daily Expiration Job">
          <rect class="dd-mask" x="160" y="48" width="216" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="160" y="48" width="216" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="268" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transaction event arrives</text>
          <text class="dd-txt-muted" x="268" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">POS / App / Partner</text>
          <rect class="dd-mask" x="172" y="216" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="172" y="216" width="188" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="266" y="242" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Match earning_rules</text>
          <text class="dd-txt-muted" x="266" y="260" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">by type and effective dates</text>
          <rect class="dd-mask" x="416" y="48" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="416" y="48" width="180" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="506" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Daily Expiration Job</text>
          <rect class="dd-mask" x="400" y="216" width="144" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="216" width="144" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="242" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scan point_lots</text>
          <text class="dd-txt-muted" x="472" y="260" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">expires_at &lt; now</text>
          <rect class="dd-mask" x="636" y="48" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="636" y="48" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="730" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Member selects reward</text>
          <rect class="dd-mask" x="584" y="204" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="584" y="204" width="228" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="592" y="210" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="612" y="219" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="698" y="243" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tier eligible?</text>
          <text class="dd-txt-muted" x="698" y="261" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Inventory available? · Daily limit</text>
          <text class="dd-txt-muted" x="698" y="274" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">OK?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Calculate points:, Zero remaining_amount, Reject redemption">
          <rect class="dd-mask" x="64" y="400" width="184" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="400" width="184" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="156" y="426" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Calculate points:</text>
          <text class="dd-txt-muted" x="156" y="444" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">amount x points_per_unit x</text>
          <text class="dd-txt-muted" x="156" y="457" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">tier_multiplier</text>
          <rect class="dd-mask" x="288" y="400" width="212" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="288" y="400" width="212" height="72" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="394" y="426" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Zero remaining_amount</text>
          <text class="dd-txt-muted" x="394" y="444" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Append expire entry to ledger ·</text>
          <text class="dd-txt-muted" x="394" y="457" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Decrement balance</text>
          <rect class="dd-mask" x="540" y="408" width="160" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="540" y="408" width="160" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="620" y="440" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reject redemption</text>
          <rect class="dd-mask" x="740" y="408" width="180" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="740" y="408" width="180" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="830" y="434" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hold: reserve points</text>
          <text class="dd-txt-muted" x="830" y="452" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">held_amount += cost</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Daily cap, Cap at daily_cap, Use full amount">
          <rect class="dd-mask" x="304" y="552" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="304" y="552" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="312" y="558" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="332" y="567" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="380" y="589" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Daily cap</text>
          <text class="dd-txt-muted" x="380" y="607" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">exceeded?</text>
          <rect class="dd-mask" x="200" y="716" width="152" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="200" y="716" width="152" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="276" y="748" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cap at daily_cap</text>
          <rect class="dd-mask" x="392" y="716" width="144" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="716" width="144" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="464" y="748" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Use full amount</text>
          <rect class="dd-mask" x="496" y="556" width="180" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="556" width="180" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="586" y="582" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Confirm: deduct from</text>
          <text class="dd-txt-muted" x="586" y="600" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">oldest point_lots FIFO</text>
          <rect class="dd-mask" x="576" y="716" width="204" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="576" y="716" width="204" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="678" y="742" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fulfill: deliver reward</text>
          <text class="dd-txt-muted" x="678" y="760" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or generate voucher_code</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Idempotency check, Status = fulfilled">
          <rect class="dd-mask" x="308" y="872" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="308" y="872" width="160" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="316" y="878" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="336" y="887" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="388" y="909" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Idempotency check</text>
          <text class="dd-txt-muted" x="388" y="927" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">against ledger</text>
          <rect class="dd-mask" x="508" y="880" width="168" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="880" width="168" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="592" y="912" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Status = fulfilled</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Skip - already processed, Append earn entry">
          <rect class="dd-mask" x="288" y="1020" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="288" y="1020" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="394" y="1052" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Skip - already processed</text>
          <rect class="dd-mask" x="540" y="1020" width="160" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="540" y="1020" width="160" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="620" y="1046" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Append earn entry</text>
          <text class="dd-txt-muted" x="620" y="1064" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">to points_ledger</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Update points_balances, Create point_lot">
          <rect class="dd-mask" x="392" y="1144" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="1144" width="196" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="1170" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update points_balances</text>
          <text class="dd-txt-muted" x="490" y="1188" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with optimistic locking</text>
          <rect class="dd-mask" x="416" y="1268" width="152" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="416" y="1268" width="152" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="492" y="1294" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create point_lot</text>
          <text class="dd-txt-muted" x="492" y="1312" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with expires_at</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Qualifying points &gt;">
          <rect class="dd-mask" x="404" y="1392" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1392" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="1398" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="432" y="1407" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="492" y="1429" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Qualifying points &gt;</text>
          <text class="dd-txt-muted" x="492" y="1447" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">next tier threshold?</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Upgrade tier, Done">
          <rect class="dd-mask" x="324" y="1540" width="160" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="324" y="1540" width="160" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="404" y="1566" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Upgrade tier</text>
          <text class="dd-txt-muted" x="404" y="1584" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Record in tier_history</text>
          <rect class="dd-mask" x="524" y="1540" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="524" y="1540" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="592" y="1572" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Done</text>
        </g>
        <line class="dd-rule" x1="40" y1="1632" x2="944" y2="1632" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1648" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1660" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1668" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="1660" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1668" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="1660" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1668" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

---

## Key Design Decisions for Interviews

- **Why point_lots for FIFO expiration?** Without lot tracking, there is no way to know which points expire first. Points earned on January 1 should expire before points earned on March 1. Lot-based tracking enables fair, first-in-first-out expiration and ensures that the oldest points are consumed first during redemption. This is a legal and financial requirement in many jurisdictions.

- **Why an append-only points_ledger?** Loyalty points are a financial liability on the company's balance sheet. Auditors need to reconstruct any member's balance at any point in time. An append-only ledger with running_balance makes this trivial. Mistakes are corrected with `adjust` entries, never by modifying existing rows.

- **Why separate points_balances from points_ledger?** The ledger is the source of truth but is append-only and grows unboundedly. Computing the current balance from the ledger would require scanning all entries. The denormalized `points_balances` table provides O(1) balance lookups, while the ledger provides auditability.

- **Why hold/release operations for redemptions?** A two-phase redemption (hold then confirm) prevents a race condition where a member starts a redemption but the reward goes out of stock before fulfillment. During the hold, the points are reserved (moved to held_amount) and cannot be spent or expired. If the redemption fails, the hold is released.

- **Why daily_cap on earning_rules?** Without caps, a bug or malicious actor could generate unlimited points. Daily caps limit liability exposure and make fraudulent earning patterns easier to detect. Caps also enable marketing to offer generous promotions (10x points weekend) without unbounded risk.

- **Why separate qualification_threshold from retention_threshold on tiers?** It should be harder to reach a tier than to keep it. A member who earned gold status through loyal behavior should not be punished by a slightly off year. The retention threshold (typically 60-80% of qualification) provides a buffer that rewards loyalty.

- **Why tier_multiplier_json on earning_rules instead of a flat multiplier on tiers?** Different earning rules may have different tier multiplier structures. A partner earning rule might not offer any tier bonus, while the core spend rule offers 2x for platinum members. Per-rule multipliers provide this flexibility.
