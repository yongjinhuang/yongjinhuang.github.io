# Data Model: Food Delivery (DoorDash/Uber Eats)

A food delivery platform coordinates three parties in real time: customers ordering food, restaurants preparing it, and drivers delivering it. The data model must handle menu management with real-time availability, order lifecycle across multiple status transitions, driver matching using geospatial queries, live location tracking, and split payments to restaurants and drivers. The core challenge is coordinating these three independent actors with different incentives and constraints.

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
      max-width: 1064px;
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
    svg { display: block; width: 100%; min-width: 1064px; }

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
      <svg viewBox="0 0 1064 1588" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="30-food-delivery-0-0-title 30-food-delivery-0-0-desc">
        <title id="30-food-delivery-0-0-title">High-Level Architecture</title>
        <desc id="30-food-delivery-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Customer App, Restaurant App, Driver App, Load Balancer and 12 related components.</desc>
        <defs>
          <pattern id="30-food-delivery-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="30-food-delivery-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="30-food-delivery-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="30-food-delivery-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="30-food-delivery-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#30-food-delivery-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="496" y="1408" width="388" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="508" y="1412" width="76" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="546" y="1421" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">DATA STORES</text>
        <rect class="dd-zone" x="72" y="1408" width="404" height="108" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="1412" width="60" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="114" y="1421" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">EXTERNAL</text>
        <path class="dd-line-muted" d="M 276,140 V 168 Q 276,176 284,176 H 433 Q 441,176 441,184 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,140 V 192 H 476 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 661,140 V 200 Q 661,208 653,208 H 519 Q 511,208 511,216 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,356 V 386 Q 472,392 478,392 H 478 Q 484,392 484,398 V 460" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 433,524 V 552 Q 433,560 425,560 H 288 Q 280,560 280,568 V 676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 468,524 V 568 Q 468,576 476,576 H 480 Q 488,576 488,584 V 676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 503,524 V 584 Q 503,592 511,592 H 657 Q 665,592 665,600 V 676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 307,740 V 768 Q 307,776 315,776 H 896 Q 904,776 904,784 V 1216 Q 904,1224 896,1224 H 800 Q 792,1224 792,1232 V 1436" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#30-food-delivery-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 272,740 V 784 Q 272,792 280,792 H 596 Q 604,792 604,800 V 908" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 237,740 V 800 Q 237,808 245,808 H 370 Q 378,808 378,816 V 908" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 374,1188 V 1232 Q 374,1240 382,1240 H 557 Q 565,1240 565,1248 V 1436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 422,1188 V 1248 Q 422,1256 430,1256 H 559 a 6,6 0 0,1 12,0 H 737 Q 745,1256 745,1264 V 1436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 492,740 V 816 Q 492,824 500,824 H 598 a 6,6 0 0,1 12,0 H 912 Q 920,824 920,832 V 1264 Q 920,1272 912,1272 H 823 Q 815,1272 815,1280 V 1436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 684,740 V 832 Q 684,840 692,840 H 898 a 6,6 0 0,1 12,0 H 928 Q 936,840 936,848 V 1280 Q 936,1288 928,1288 H 821 a 6,6 0 0,0 -12,0 H 798 a 6,6 0 0,0 -12,0 H 751 a 6,6 0 0,0 -12,0 H 619 Q 611,1288 611,1296 V 1436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 581,972 V 1000 Q 581,1008 589,1008 H 898 a 6,6 0 0,1 12,0 H 914 a 6,6 0 0,1 12,0 H 944 Q 952,1008 952,1016 V 1296 Q 952,1304 944,1304 H 821 a 6,6 0 0,0 -12,0 H 798 a 6,6 0 0,0 -12,0 H 751 a 6,6 0 0,0 -12,0 H 617 a 6,6 0 0,0 -12,0 H 571 a 6,6 0 0,0 -12,0 H 415 Q 407,1304 407,1312 V 1436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 627,972 V 1016 Q 627,1024 635,1024 H 898 a 6,6 0 0,1 12,0 H 914 a 6,6 0 0,1 12,0 H 930 a 6,6 0 0,1 12,0 H 960 Q 968,1024 968,1032 V 1312 Q 968,1320 960,1320 H 847 Q 839,1320 839,1328 V 1436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 631,1188 V 1328 Q 631,1336 639,1336 H 739 a 6,6 0 0,1 12,0 H 761 Q 769,1336 769,1344 V 1436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 585,1188 V 1344 Q 585,1352 577,1352 H 571 a 6,6 0 0,0 -12,0 H 413 a 6,6 0 0,0 -12,0 H 369 Q 361,1352 361,1360 V 1436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 351,972 V 1032 Q 351,1040 359,1040 H 362 Q 370,1040 370,1048 V 1124" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 413,972 V 1048 Q 413,1056 421,1056 H 600 Q 608,1056 608,1064 V 1124" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 707,140 V 216 Q 707,224 715,224 H 976 Q 984,224 984,232 V 600 Q 984,608 976,608 H 719 Q 711,608 711,616 V 676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 326,1188 V 1360 Q 326,1368 318,1368 H 180 Q 172,1368 172,1376 V 1436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-0-0-arrow)"/>
        <path data-motion-item data-step="7" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 307,740 V 768 Q 307,776 315,776 H 896 Q 904,776 904,784 V 1216 Q 904,1224 896,1224 H 800 Q 792,1224 792,1232 V 1436"/>
        <rect class="dd-mask" x="904" y="410" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="940" y="419" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GPS UPDATES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Customer App, Restaurant App, Driver App">
          <rect class="dd-mask" x="200" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="200" y="76" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="208" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="224" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="276" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Customer App</text>
          <rect class="dd-mask" x="404" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="428" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Restaurant App</text>
          <rect class="dd-mask" x="608" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="608" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="616" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="632" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="684" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Driver App</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Load Balancer">
          <rect class="dd-mask" x="400" y="292" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="292" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="298" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="307" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="476" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: API Gateway">
          <rect class="dd-mask" x="400" y="460" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="460" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="466" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="424" y="475" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="476" y="503" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Order Service, Menu Service, Tracking Service">
          <rect class="dd-mask" x="200" y="676" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="200" y="676" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="208" y="682" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="222" y="691" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="276" y="719" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Service</text>
          <rect class="dd-mask" x="404" y="676" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="676" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="682" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="691" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="719" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Menu Service</text>
          <rect class="dd-mask" x="608" y="676" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="608" y="676" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="616" y="682" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="630" y="691" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="684" y="719" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tracking Service</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Payment Service, Message Queue / Events">
          <rect class="dd-mask" x="528" y="908" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="908" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="536" y="914" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="550" y="923" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="604" y="951" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Service</text>
          <rect class="dd-mask" x="280" y="908" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="908" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="288" y="914" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="306" y="923" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="378" y="951" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Message Queue / Events</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Driver Matching Service, Payout Service">
          <rect class="dd-mask" x="272" y="1124" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="1124" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="280" y="1130" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="294" y="1139" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="374" y="1167" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Driver Matching Service</text>
          <rect class="dd-mask" x="528" y="1124" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="1124" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="536" y="1130" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="550" y="1139" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="604" y="1167" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payout Service</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: PostgreSQL, Redis, Payment Gateway">
          <rect class="dd-mask" x="716" y="1436" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="716" y="1436" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="724" y="1442" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="738" y="1451" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="792" y="1479" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-wm-accent" x="860" y="1494" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="512" y="1436" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="512" y="1436" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="520" y="1442" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="538" y="1451" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="588" y="1473" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis</text>
          <text class="dd-txt-muted" x="588" y="1491" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Driver Locations</text>
          <rect class="dd-mask" x="308" y="1436" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="1436" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="316" y="1442" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="332" y="1451" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="384" y="1479" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Gateway</text>
          <rect class="dd-mask" x="88" y="1436" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="1436" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="1442" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="1451" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="172" y="1479" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Maps / Routing API</text>
        </g>
        <line class="dd-rule" x1="40" y1="1536" x2="1024" y2="1536" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1552" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1564" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1572" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1564" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1572" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1564" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1572" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1564" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1572" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

| Table                | Purpose                                                       | Storage                   | Key Characteristic                                                |
| -------------------- | ------------------------------------------------------------- | ------------------------- | ----------------------------------------------------------------- |
| **restaurants**      | Store location, open/busy flags, prep time & commission rate  | PostgreSQL (`PostGIS`)    | Spatial `GIST` index powers nearby restaurant discovery           |
| **menu_items**       | Dish catalog, base prices, modifier groups & live availability| PostgreSQL + Cache        | Real-time `is_available` toggle when kitchen 86s an ingredient    |
| **drivers**          | Courier profiles, vehicle class, rating & `acceptance_rate`   | PostgreSQL                | Feeds dispatch ranking alongside live Redis coordinates           |
| **driver_locations** | Sub-second courier GPS coordinates and availability status    | Redis (`GEO` ZSET + Hash) | Updated every 3-5s; queried via `GEOSEARCH` near restaurant       |
| **orders**           | 3-party order state machine, fee breakdown & delivery address | PostgreSQL                | Coordinates customer, restaurant kitchen, and assigned courier    |
| **order_items**      | Immutable dish name, price, and customization snapshots       | PostgreSQL                | Insulates historical receipts from subsequent menu edits          |
| **deliveries**       | Courier assignment, pickup/dropoff timestamps & route metrics | PostgreSQL                | Decouples courier dispatch attempts from kitchen order prep       |
| **payments**         | Customer payment authorization (at order) & capture (delivery)| PostgreSQL                | Two-phase auth/capture avoids refunding restaurant cancellations  |
| **payouts**          | Split settlement records for restaurants and couriers         | PostgreSQL                | Computes net commission deduction and driver base + distance + tip|

---

## Detailed Field Descriptions

### restaurants & menu_items (PostgreSQL)

| Column                           | Type                     | Constraints              | Why It Exists                                                                                           |
| -------------------------------- | ------------------------ | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| restaurants.restaurant_id        | UUID                     | PK                       | Unique merchant store identifier.                                                                       |
| restaurants.name                 | VARCHAR(255)             | NOT NULL                 | Storefront display name.                                                                                |
| restaurants.cuisine_tags         | `VARCHAR[]`              | GIN INDEX                | Powers category browse (`thai`, `pizza`, `halal`).                                                      |
| restaurants.location             | GEOGRAPHY(POINT, 4326)   | NOT NULL, GIST INDEX     | Spatial coordinate queried for restaurants within delivery radius of the customer.                      |
| restaurants.is_open              | BOOLEAN                  | NOT NULL                 | Operating-hours flag toggled automatically by schedule or tablet heartbeat.                             |
| restaurants.accepting_orders     | BOOLEAN                  | NOT NULL, DEFAULT true   | Manual "Kitchen Busy / Pause Orders" switch without changing regular operating hours.                   |
| restaurants.avg_prep_minutes     | INT                      | NOT NULL                 | Rolling prep-time estimate used both for customer ETA and for timing when to dispatch a driver.         |
| restaurants.commission_rate      | DECIMAL(4,3)             | NOT NULL                 | Contractual platform take-rate (e.g., `0.220` = 22%) used when scheduling restaurant `payouts`.         |
| restaurants.rating               | DECIMAL(2,1)             | NOT NULL                 | Denormalized store rating for discovery ranking.                                                        |
| menu_items.item_id               | UUID                     | PK                       | Unique dish identifier.                                                                                 |
| menu_items.restaurant_id         | UUID                     | FK -> restaurants, INDEX | Owning restaurant menu.                                                                                 |
| menu_items.name                  | VARCHAR(255)             | NOT NULL                 | Dish title copied into `order_items.name_snapshot` at checkout.                                         |
| menu_items.price_cents           | INT                      | NOT NULL, CHECK (`>= 0`) | Dish base price in cents.                                                                               |
| menu_items.modifier_groups_json  | JSONB                    | NOT NULL                 | Nested customization rules (`{"group": "Spice Level", "min": 1, "max": 1, "options": [...]}`).          |
| menu_items.is_available          | BOOLEAN                  | NOT NULL, DEFAULT true   | Instant out-of-stock toggle when a restaurant runs out of an item mid-service.                          |

### drivers (PostgreSQL) & driver_locations (Redis)

| Column                           | Type                                                 | Constraints        | Why It Exists                                                                                           |
| -------------------------------- | ---------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------- |
| drivers.driver_id                | UUID                                                 | PK                 | Unique courier account identifier.                                                                      |
| drivers.vehicle_type             | ENUM('bike', 'scooter', 'car')                       | NOT NULL           | Prevents assigning large catering orders or highway routes to bicycles.                                 |
| drivers.status                   | ENUM('offline', 'online', 'assigned', 'delivering')  | NOT NULL, INDEX    | Eligibility state mirrored in Redis for fast dispatch filtering.                                        |
| drivers.rating                   | DECIMAL(2,1)                                         | NOT NULL           | Quality signal weighted in candidate scoring.                                                           |
| drivers.acceptance_rate          | DECIMAL(4,3)                                         | NOT NULL           | Rolling offer acceptance ratio used to deprioritize couriers likely to stall dispatch timeouts.         |
| driver_locations.driver_id       | STRING                                               | ZSET member + Hash | Indexed via `GEOADD` (52-bit geohash) for `< 10ms` spatial search around `restaurants.location`.        |
| driver_locations.lat / lng       | FLOAT                                                | Updated every 3-5s | Streams live courier map pin to the customer once `status = 'en_route'`.                                |
| driver_locations.status          | STRING                                               | Companion Hash TTL | Mirrors `online`/`assigned` with a 30s TTL so disconnected couriers drop out of matching automatically. |

### orders, order_items & deliveries (PostgreSQL)

| Column                            | Type                                                                                                 | Constraints               | Why It Exists                                                                                          |
| --------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------ |
| orders.order_id                   | UUID                                                                                                 | PK                        | Central 3-party coordination identifier.                                                               |
| orders.customer_id                | UUID                                                                                                 | NOT NULL, INDEX           | Ordering customer.                                                                                     |
| orders.restaurant_id              | UUID                                                                                                 | FK -> restaurants, INDEX  | Preparing restaurant.                                                                                  |
| orders.driver_id                  | UUID                                                                                                 | FK -> drivers, NULLABLE   | Remains `NULL` while kitchen starts prep; populated ~5 min before ready time so driver does not wait.  |
| orders.status                     | ENUM('placed', 'accepted', 'preparing', 'ready', 'picked_up', 'en_route', 'delivered', 'cancelled')  | NOT NULL, INDEX           | 8-state lifecycle driving tablet alerts, dispatch timing, and payment capture.                         |
| orders.subtotal_cents             | INT                                                                                                  | NOT NULL                  | Sum of food items + modifiers before tax, tip, and delivery fee; basis for restaurant commission.      |
| orders.delivery_fee_cents         | INT                                                                                                  | NOT NULL                  | Distance/surge delivery fee charged to customer.                                                       |
| orders.tax_cents / tip_cents      | INT                                                                                                  | NOT NULL                  | Pass-through tax and 100%-to-driver tip in cents.                                                      |
| orders.delivery_address_json      | JSONB                                                                                                | NOT NULL                  | Snapshot of drop-off coordinates, apartment buzzer instructions, and drop-off preference.              |
| order_items.order_item_id         | UUID                                                                                                 | PK                        | Individual cart line on the order.                                                                     |
| order_items.order_id              | UUID                                                                                                 | FK -> orders, INDEX       | Parent order.                                                                                          |
| order_items.item_id               | UUID                                                                                                 | FK -> menu_items          | Reference for dish popularity analytics.                                                               |
| order_items.name_snapshot         | VARCHAR(255)                                                                                         | NOT NULL                  | Frozen dish name at order time.                                                                        |
| order_items.price_snapshot        | INT                                                                                                  | NOT NULL                  | Frozen unit price (including selected modifiers) in cents.                                             |
| order_items.quantity              | INT                                                                                                  | NOT NULL, CHECK (`> 0`)   | Item count.                                                                                            |
| order_items.customizations_json   | JSONB                                                                                                | NOT NULL                  | Selected modifiers (`["No onions", "Extra cheese (+$1.50)"]`) printed on kitchen ticket.               |
| deliveries.delivery_id            | UUID                                                                                                 | PK                        | Tracks courier fulfillment leg (supports re-dispatching a new delivery if first courier cancels).      |
| deliveries.order_id               | UUID                                                                                                 | FK -> orders, INDEX       | Associated food order.                                                                                 |
| deliveries.driver_id              | UUID                                                                                                 | FK -> drivers, INDEX      | Assigned courier.                                                                                      |
| deliveries.distance_km            | DECIMAL(6,2)                                                                                         | NOT NULL                  | Road-network distance used to compute courier `distance_bonus`.                                        |
| deliveries.picked_up_at/delivered | TIMESTAMP                                                                                            | NULLABLE                  | Exact timestamps for courier SLA auditing and cold-food dispute resolution.                            |

### payments & payouts (PostgreSQL)

| Column                 | Type                                                  | Constraints              | Why It Exists                                                                                           |
| ---------------------- | ----------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| payments.payment_id    | UUID                                                  | PK                       | Customer charge record.                                                                                 |
| payments.order_id      | UUID                                                  | FK -> orders, UNIQUE     | Enforces at most one active charge per order.                                                           |
| payments.amount_cents  | INT                                                   | NOT NULL                 | Total authorized/captured amount (`subtotal + delivery_fee + tax + tip`).                               |
| payments.status        | ENUM('authorized', 'captured', 'voided', 'refunded')  | NOT NULL                 | `authorized` at checkout, `captured` on `delivered`, or `voided` if restaurant times out/cancels.       |
| payments.idempotency_key| VARCHAR(64)                                          | UNIQUE, NOT NULL         | Prevents double-charging on checkout retries.                                                           |
| payouts.payout_id      | UUID                                                  | PK                       | Outbound settlement credit generated upon delivery completion.                                          |
| payouts.order_id       | UUID                                                  | FK -> orders, INDEX      | Each delivered order generates 2 rows: one `restaurant` payout and one `driver` payout.                 |
| payouts.recipient_type | ENUM('restaurant', 'driver')                          | NOT NULL                 | Distinguishes merchant weekly settlement from courier daily/instant cash-out.                           |
| payouts.recipient_id   | UUID                                                  | NOT NULL, INDEX          | Target `restaurant_id` or `driver_id`.                                                                  |
| payouts.amount_cents   | INT                                                   | NOT NULL                 | Net transfer (`subtotal * (1 - commission_rate)` for restaurant; `base_pay + distance_bonus + tip` for driver).|
| payouts.status         | ENUM('scheduled', 'processing', 'paid')               | NOT NULL, INDEX          | Settlement batch state machine.                                                                         |
| payouts.scheduled_for  | DATE                                                  | NOT NULL, INDEX          | Settlement date (daily for drivers, weekly for restaurants).                                            |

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
      <svg viewBox="0 0 960 1228" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="30-food-delivery-1-1-title 30-food-delivery-1-1-desc">
        <title id="30-food-delivery-1-1-title">ER Diagram</title>
        <desc id="30-food-delivery-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across restaurants, menu_items, orders, drivers and 5 related components.</desc>
        <defs>
          <pattern id="30-food-delivery-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="30-food-delivery-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="30-food-delivery-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="30-food-delivery-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="30-food-delivery-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#30-food-delivery-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 314,252 V 264 Q 314,272 306,272 H 240 Q 232,272 232,280 V 380" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#30-food-delivery-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 374,252 V 280 Q 374,288 382,288 H 456 Q 464,288 464,296 V 364" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#30-food-delivery-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 546,224 V 296 Q 546,304 554,304 H 688 Q 696,304 696,312 V 400" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#30-food-delivery-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 606,224 V 312 Q 606,320 614,320 H 690 a 6,6 0 0,1 12,0 H 804 Q 812,320 812,328 V 580 Q 812,588 804,588 H 502 Q 494,588 494,596 V 720" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#30-food-delivery-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 410,568 V 596 Q 410,604 402,604 H 270 Q 262,604 262,612 V 712" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#30-food-delivery-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 236,548 V 612 Q 236,620 228,620 H 210 Q 202,620 202,628 V 712" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#30-food-delivery-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 446,568 V 630 Q 446,636 440,636 H 440 Q 434,636 434,642 V 720" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#30-food-delivery-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 482,568 V 644 Q 482,652 490,652 H 488 a 6,6 0 0,1 12,0 H 692 Q 700,652 700,660 V 728" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#30-food-delivery-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 518,568 V 660 Q 518,668 526,668 H 694 a 6,6 0 0,1 12,0 H 820 Q 828,668 828,676 V 908 Q 828,916 820,916 H 476 Q 468,916 468,924 V 960" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#30-food-delivery-1-1-arrow)"/>
        <rect class="dd-mask" x="240" y="320" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="290" y="329" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· PUBLISHES MENU</text>
        <rect class="dd-mask" x="369" y="269" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="419" y="278" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ACCEPTS AND P…</text>
        <rect class="dd-mask" x="571" y="285" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="621" y="294" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· STREAMS GPS T…</text>
        <rect class="dd-mask" x="603" y="569" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="653" y="578" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· COMPLETES DEL…</text>
        <rect class="dd-mask" x="286" y="585" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="336" y="594" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· SNAPSHOTS ORD…</text>
        <rect class="dd-mask" x="210" y="660" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="260" y="669" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· REFERENCED BY…</text>
        <rect class="dd-mask" x="442" y="672" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="492" y="681" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· DISPATCHED TO…</text>
        <rect class="dd-mask" x="541" y="633" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="591" y="642" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· AUTHORIZED TH…</text>
        <rect class="dd-mask" x="598" y="897" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="648" y="906" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· SPLITS INTO R…</text>
        <rect class="dd-mask" x="248" y="48" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="248" y="48" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="248" y1="92" x2="440" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="260" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="260" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">restaurants</text>
        <text class="dd-txt-ink" x="260" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID restaurant_id PK</text>
        <text class="dd-txt-ink" x="260" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="260" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ARRAY cuisine_tags</text>
        <text class="dd-txt-ink" x="260" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">GEOGRAPHY location</text>
        <text class="dd-txt-ink" x="260" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN is_open</text>
        <text class="dd-txt-ink" x="260" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN accepting_orders</text>
        <text class="dd-txt-ink" x="260" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT avg_prep_minutes</text>
        <text class="dd-txt-ink" x="260" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="136" y="380" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="136" y="380" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="136" y1="424" x2="328" y2="424" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="148" y="395" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="148" y="414" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">menu_items</text>
        <text class="dd-txt-ink" x="148" y="440" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID item_id PK</text>
        <text class="dd-txt-ink" x="148" y="458" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID restaurant_id FK</text>
        <text class="dd-txt-ink" x="148" y="476" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="148" y="494" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT price_cents</text>
        <text class="dd-txt-ink" x="148" y="512" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB modifier_groups_json</text>
        <text class="dd-txt-ink" x="148" y="530" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN is_available</text>
        <rect class="dd-mask" x="368" y="364" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="368" y="364" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="408" x2="560" y2="408" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="380" y="379" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="380" y="398" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">orders</text>
        <text class="dd-txt-ink" x="380" y="424" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID order_id PK</text>
        <text class="dd-txt-ink" x="380" y="442" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID customer_id</text>
        <text class="dd-txt-ink" x="380" y="460" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID restaurant_id FK</text>
        <text class="dd-txt-ink" x="380" y="478" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID driver_id FK</text>
        <text class="dd-txt-ink" x="380" y="496" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="380" y="514" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT subtotal_cents</text>
        <text class="dd-txt-ink" x="380" y="532" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT delivery_fee_cents</text>
        <text class="dd-txt-ink" x="380" y="550" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="480" y="76" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="76" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="480" y1="120" x2="672" y2="120" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="492" y="91" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="492" y="110" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">drivers</text>
        <text class="dd-txt-ink" x="492" y="136" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID driver_id PK</text>
        <text class="dd-txt-ink" x="492" y="154" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM vehicle_type</text>
        <text class="dd-txt-ink" x="492" y="172" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="492" y="190" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL rating</text>
        <text class="dd-txt-ink" x="492" y="208" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL acceptance_rate</text>
        <rect class="dd-mask" x="600" y="400" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="600" y="400" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="600" y1="444" x2="792" y2="444" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="612" y="415" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="612" y="434" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">driver_locations</text>
        <text class="dd-txt-ink" x="612" y="460" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING driver_id PK</text>
        <text class="dd-txt-ink" x="612" y="478" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">FLOAT lat</text>
        <text class="dd-txt-ink" x="612" y="496" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">FLOAT lng</text>
        <text class="dd-txt-ink" x="612" y="514" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING status</text>
        <rect class="dd-mask" x="368" y="720" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="368" y="720" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="764" x2="560" y2="764" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="380" y="735" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="380" y="754" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">deliveries</text>
        <text class="dd-txt-ink" x="380" y="780" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID delivery_id PK</text>
        <text class="dd-txt-ink" x="380" y="798" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID order_id FK</text>
        <text class="dd-txt-ink" x="380" y="816" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID driver_id FK</text>
        <text class="dd-txt-ink" x="380" y="834" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL distance_km</text>
        <text class="dd-txt-ink" x="380" y="852" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP picked_up_at</text>
        <text class="dd-txt-ink" x="380" y="870" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP delivered_at</text>
        <rect class="dd-mask" x="136" y="712" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="136" y="712" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="136" y1="756" x2="328" y2="756" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="148" y="727" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="148" y="746" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">order_items</text>
        <text class="dd-txt-ink" x="148" y="772" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID order_item_id PK</text>
        <text class="dd-txt-ink" x="148" y="790" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID order_id FK</text>
        <text class="dd-txt-ink" x="148" y="808" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID item_id FK</text>
        <text class="dd-txt-ink" x="148" y="826" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name_snapshot</text>
        <text class="dd-txt-ink" x="148" y="844" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT price_snapshot</text>
        <text class="dd-txt-ink" x="148" y="862" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT quantity</text>
        <text class="dd-txt-ink" x="148" y="880" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB customizations_json</text>
        <rect class="dd-mask" x="600" y="728" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="600" y="728" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="600" y1="772" x2="792" y2="772" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="612" y="743" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="612" y="762" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">payments</text>
        <text class="dd-txt-ink" x="612" y="788" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID payment_id PK</text>
        <text class="dd-txt-ink" x="612" y="806" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID order_id FK, UK</text>
        <text class="dd-txt-ink" x="612" y="824" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT amount_cents</text>
        <text class="dd-txt-ink" x="612" y="842" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="612" y="860" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR idempotency_key UK</text>
        <rect class="dd-mask" x="368" y="960" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="368" y="960" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="1004" x2="560" y2="1004" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="380" y="975" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="380" y="994" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">payouts</text>
        <text class="dd-txt-ink" x="380" y="1020" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID payout_id PK</text>
        <text class="dd-txt-ink" x="380" y="1038" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID order_id FK</text>
        <text class="dd-txt-ink" x="380" y="1056" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM recipient_type</text>
        <text class="dd-txt-ink" x="380" y="1074" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID recipient_id</text>
        <text class="dd-txt-ink" x="380" y="1092" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT amount_cents</text>
        <text class="dd-txt-ink" x="380" y="1110" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="380" y="1128" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DATE scheduled_for</text>
        <line class="dd-rule" x1="40" y1="1176" x2="920" y2="1176" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1192" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1202" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1210" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="1202" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1210" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## Data Flow

1. **Customer browses** -- Customer opens the app. The system queries `restaurants` near the customer's location using a geo-query on the `location` field, filtered by is_open=true AND accepting_orders=true. Results are ranked by distance, rating, and cuisine match.

2. **Menu selection** -- Customer views a restaurant's `menu_items` where is_available=true. They add items with customizations to the cart.

3. **Checkout** -- The system computes the total: sum of order_items (price_cents x quantity + customization prices) + delivery_fee (distance-based) + tax. Payment is authorized (payments.status=authorized).

4. **Order placed** -- An `orders` row is created with status=placed. `order_items` rows capture name_snapshot, price_snapshot, and customizations_json.

5. **Restaurant accepts** -- The restaurant app shows the new order. Restaurant sets status=accepted. If the restaurant does not respond within a timeout (e.g., 5 minutes), the order is auto-cancelled and the customer is notified.

6. **Preparation** -- Restaurant sets status=preparing. The ETA is computed: avg_prep_minutes + estimated driving time from restaurant to customer (based on delivery_address distance).

7. **Driver matching** -- When the order is approaching ready (e.g., 5 minutes before expected ready time), the system queries `driver_locations` in Redis using GEORADIUS to find the nearest available drivers (status=online). The matching algorithm considers distance, driver rating, and acceptance_rate. The selected driver is offered the delivery.

8. **Driver assigned** -- When a driver accepts, a `deliveries` row is created. Driver status changes to assigned. `orders.driver_id` is set.

9. **Pickup** -- Restaurant sets status=ready. Driver navigates to the restaurant. Upon arrival and pickup, status changes to picked_up. Driver location updates continue streaming to Redis every 3-5 seconds.

10. **En route** -- Status changes to en_route. The customer sees live driver location on a map, powered by polling `driver_locations` from Redis.

11. **Delivered** -- Driver confirms delivery. Status changes to delivered. Payment is captured (payments.status=captured). Driver status returns to online.

12. **Payouts scheduled** -- Two `payouts` rows are created:
    - Restaurant: subtotal - (subtotal x commission_rate)
    - Driver: base_pay + distance_bonus + tip
    - Payouts are scheduled per the settlement frequency (daily for drivers, weekly for restaurants).

### Order Lifecycle Flow

```html preview title="Order Lifecycle Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Order Lifecycle Flow</title>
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
    <h1>Order Lifecycle Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 2544" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="30-food-delivery-2-2-title 30-food-delivery-2-2-desc">
        <title id="30-food-delivery-2-2-title">Order Lifecycle Flow</title>
        <desc id="30-food-delivery-2-2-desc">Architecture diagram for Order Lifecycle Flow illustrating relationships across Customer browses restaurants, View menu, add items to cart, Checkout: compute total + delivery fee + tax, Authorize payment and 18 related c</desc>
        <defs>
          <pattern id="30-food-delivery-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="30-food-delivery-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="30-food-delivery-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="30-food-delivery-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="30-food-delivery-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#30-food-delivery-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,104 V 121 Q 480,124 477,124 H 477 Q 474,124 474,127 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 486,224 V 244 H 490 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 494,348 V 360 Q 494,368 486,368 H 478 Q 470,368 470,376 V 412" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 483,468 V 485 Q 483,488 480,488 H 480 Q 477,488 477,491 V 532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 480,592 V 656" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#30-food-delivery-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 454,724 V 736 Q 454,744 446,744 H 396 Q 388,744 388,752 V 804" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 506,724 V 752 Q 506,760 514,760 H 580 Q 588,760 588,768 V 804" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 592,860 V 872 Q 592,880 584,880 H 488 Q 480,880 480,888 V 924" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,980 V 1000 H 482 V 1044" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,1100 V 1120 H 480 V 1164" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1220 V 1284" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1344 V 1357 Q 480,1364 473,1364 H 473 Q 466,1364 466,1371 V 1408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,1464 V 1484 H 480 V 1528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 457,1592 V 1604 Q 457,1612 449,1612 H 390 Q 382,1612 382,1620 V 1672" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 503,1592 V 1620 Q 503,1628 511,1628 H 588 Q 596,1628 596,1636 V 1672" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 600,1728 V 1740 Q 600,1748 592,1748 H 490 Q 482,1748 482,1756 V 1792" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,1848 V 1868 H 480 V 1912" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1972 V 2036" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,2096 V 2116 H 482 V 2160" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,2216 V 2236 H 480 V 2280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,2336 V 2400" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-2-2-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,592 V 656"/>
        <rect class="dd-mask" x="409" y="751" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="421" y="760" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="531" y="741" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="547" y="750" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="408" y="1619" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="420" y="1628" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="534" y="1609" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="550" y="1618" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Customer browses restaurants, View menu, add items to cart, Checkout">
          <rect class="dd-mask" x="404" y="48" width="152" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="404" y="48" width="152" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Customer browses</text>
          <text class="dd-txt-ink" x="480" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">restaurants</text>
          <rect class="dd-mask" x="376" y="168" width="204" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="168" width="204" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="193" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">View menu, add items to</text>
          <text class="dd-txt-ink" x="478" y="208" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">cart</text>
          <rect class="dd-mask" x="368" y="288" width="228" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="288" width="228" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="314" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Checkout</text>
          <text class="dd-txt-muted" x="482" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">compute total + delivery fee + tax</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Authorize payment, Create order">
          <rect class="dd-mask" x="400" y="412" width="160" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="400" y="412" width="160" height="56" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="480" y="444" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Authorize payment</text>
          <rect class="dd-mask" x="412" y="532" width="136" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="532" width="136" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="558" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create order</text>
          <text class="dd-txt-muted" x="480" y="576" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status=placed</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Restaurant accepts, Auto-cancel, notify customer, status=accepted">
          <rect class="dd-mask" x="396" y="656" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="396" y="656" width="168" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="404" y="662" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="424" y="671" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="693" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Restaurant accepts</text>
          <text class="dd-txt-muted" x="480" y="711" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">within timeout?</text>
          <rect class="dd-mask" x="300" y="804" width="176" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="300" y="804" width="176" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="388" y="829" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Auto-cancel, notify</text>
          <text class="dd-txt-ink" x="388" y="844" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">customer</text>
          <rect class="dd-mask" x="516" y="804" width="144" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="804" width="144" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="588" y="836" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">status=accepted</text>
          <rect class="dd-mask" x="404" y="924" width="152" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="924" width="152" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="956" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">status=preparing</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Approaching ready time, GEOSEARCH query for nearest drivers">
          <rect class="dd-mask" x="384" y="1044" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1044" width="196" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="1076" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Approaching ready time</text>
          <rect class="dd-mask" x="364" y="1164" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="1164" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GEOSEARCH query for nearest</text>
          <text class="dd-txt-ink" x="480" y="1204" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">drivers</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Score drivers, Offer delivery to top driver, Driver accepts?">
          <rect class="dd-mask" x="368" y="1284" width="224" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="1284" width="224" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1310" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Score drivers</text>
          <text class="dd-txt-muted" x="480" y="1328" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">distance, rating, acceptance_rate</text>
          <rect class="dd-mask" x="384" y="1408" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1408" width="188" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="1433" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Offer delivery to top</text>
          <text class="dd-txt-ink" x="478" y="1448" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">driver</text>
          <rect class="dd-mask" x="404" y="1528" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1528" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="1534" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="432" y="1543" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="1571" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Driver accepts?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Offer to next driver, Create delivery, status=assigned, Restaurant mark">
          <rect class="dd-mask" x="296" y="1672" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="296" y="1672" width="180" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="386" y="1704" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Offer to next driver</text>
          <rect class="dd-mask" x="516" y="1672" width="152" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="1672" width="152" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="592" y="1697" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create delivery,</text>
          <text class="dd-txt-ink" x="592" y="1712" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">status=assigned</text>
          <rect class="dd-mask" x="384" y="1792" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1792" width="196" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="1824" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Restaurant marks ready</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Driver picks up, status=en_route, Driver confirms delivery">
          <rect class="dd-mask" x="408" y="1912" width="144" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="408" y="1912" width="144" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1938" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Driver picks up</text>
          <text class="dd-txt-muted" x="480" y="1956" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status=picked_up</text>
          <rect class="dd-mask" x="396" y="2036" width="168" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="396" y="2036" width="168" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="2062" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">status=en_route</text>
          <text class="dd-txt-muted" x="480" y="2080" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Live tracking via Redis</text>
          <rect class="dd-mask" x="376" y="2160" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="2160" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="2192" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Driver confirms delivery</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Capture payment, Schedule payouts:">
          <rect class="dd-mask" x="408" y="2280" width="144" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="408" y="2280" width="144" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="2312" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Capture payment</text>
          <rect class="dd-mask" x="400" y="2400" width="160" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="2400" width="160" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="2426" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Schedule payouts:</text>
          <text class="dd-txt-muted" x="480" y="2444" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Restaurant + Driver</text>
        </g>
        <line class="dd-rule" x1="40" y1="2492" x2="920" y2="2492" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="2508" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="2520" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="2528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="2520" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="2528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="265" y="2520" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="285" y="2528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-focal" x="395" y="2520" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="2528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="515" y="2520" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="535" y="2528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Driver Matching Flow

```html preview title="Driver Matching Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Driver Matching Flow</title>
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
    <h1>Driver Matching Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1372" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="30-food-delivery-3-3-title 30-food-delivery-3-3-desc">
        <title id="30-food-delivery-3-3-title">Driver Matching Flow</title>
        <desc id="30-food-delivery-3-3-desc">Architecture diagram for Driver Matching Flow illustrating relationships across Order approaching ready time, Query Redis GEOSEARCH near restaurant location, Filter: driver status=online, Score candidates and 9 related c</desc>
        <defs>
          <pattern id="30-food-delivery-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="30-food-delivery-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="30-food-delivery-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="30-food-delivery-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="30-food-delivery-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#30-food-delivery-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 490,104 V 124 H 494 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 486,228 V 242 Q 486,248 492,248 H 492 Q 498,248 498,254 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 482,352 V 372 H 478 V 416" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 488,472 V 536" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 488,592 V 604 Q 488,612 496,612 H 515 Q 523,612 523,620 V 672" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 488,728 V 792" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#30-food-delivery-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 465,856 V 868 Q 465,876 457,876 H 378 Q 370,876 370,884 V 936" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 374,992 V 1004 Q 374,1012 382,1012 H 384 Q 392,1012 392,1020 V 1092" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 396,1148 V 1164 Q 396,1172 388,1172 H 370 Q 362,1172 362,1180 V 1232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 511,856 V 884 Q 511,892 519,892 H 606 Q 614,892 614,900 V 936" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 618,992 V 1020 Q 618,1028 626,1028 H 635 Q 643,1028 643,1036 V 1088" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 597,1088 V 1052 Q 597,1044 589,1044 H 398 a 6,6 0 0,0 -12,0 H 252 Q 244,1044 244,1036 V 636 Q 244,628 252,628 H 445 Q 453,628 453,636 V 672" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 624,1152 V 1180 Q 624,1188 616,1188 H 610 Q 602,1188 602,1196 V 1232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-food-delivery-3-3-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 488,728 V 792"/>
        <rect class="dd-mask" x="402" y="883" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="418" y="892" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="522" y="873" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="562" y="882" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO / TIMEOUT</text>
        <rect class="dd-mask" x="252" y="830" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="268" y="839" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="610" y="1204" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="622" y="1213" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Order approaching ready time, Query Redis GEOSEARCH">
          <rect class="dd-mask" x="388" y="48" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="388" y="48" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order approaching ready</text>
          <text class="dd-txt-ink" x="490" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">time</text>
          <rect class="dd-mask" x="396" y="168" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="396" y="168" width="188" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="194" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query Redis GEOSEARCH</text>
          <text class="dd-txt-muted" x="490" y="212" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">near restaurant location</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Filter">
          <rect class="dd-mask" x="416" y="292" width="148" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="416" y="292" width="148" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="318" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Filter</text>
          <text class="dd-txt-muted" x="490" y="336" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">driver status=online</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Score candidates">
          <rect class="dd-mask" x="412" y="416" width="152" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="416" width="152" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="448" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Score candidates</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Rank by distance + rating + acceptance_rate">
          <rect class="dd-mask" x="372" y="536" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="536" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="561" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rank by distance + rating +</text>
          <text class="dd-txt-ink" x="488" y="576" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">acceptance_rate</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Offer to top-ranked driver, Accepted?">
          <rect class="dd-mask" x="376" y="672" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="672" width="224" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="704" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Offer to top-ranked driver</text>
          <rect class="dd-mask" x="412" y="792" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="412" y="792" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="420" y="798" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="440" y="807" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="488" y="835" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Accepted?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Create deliveries record, Remove from candidates">
          <rect class="dd-mask" x="264" y="936" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="264" y="936" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="370" y="968" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create deliveries record</text>
          <rect class="dd-mask" x="516" y="936" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="936" width="196" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="614" y="968" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Remove from candidates</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Set driver status=assigned, More candidates?">
          <rect class="dd-mask" x="280" y="1092" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="1092" width="224" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="392" y="1124" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Set driver status=assigned</text>
          <rect class="dd-mask" x="544" y="1088" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="544" y="1088" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="552" y="1094" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="572" y="1103" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="620" y="1131" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">More candidates?</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Set orders.driver_id, Expand search radius and retry">
          <rect class="dd-mask" x="272" y="1232" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="1232" width="180" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="362" y="1264" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Set orders.driver_id</text>
          <rect class="dd-mask" x="492" y="1232" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="492" y="1232" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="598" y="1257" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Expand search radius and</text>
          <text class="dd-txt-ink" x="598" y="1272" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">retry</text>
        </g>
        <line class="dd-rule" x1="40" y1="1320" x2="920" y2="1320" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1336" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1348" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1356" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="1348" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1356" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="1348" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1356" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## Interview Discussion Points

**Q: Why snapshot item names and prices instead of just referencing the menu_item?**
Restaurants frequently update menus (rename items, change prices, mark items unavailable). An order record must be self-contained -- if you look at an order from 6 months ago, you need to see exactly what was ordered and at what price. A foreign key to a potentially changed menu_item would show incorrect data.

**Q: How do you handle the driver matching problem?**
The matching algorithm balances multiple objectives: minimize customer wait time (nearest driver), maximize driver utilization (batching nearby pickups), and maintain fairness (rotate among available drivers). Redis GEORADIUS finds candidates; the ranking algorithm scores them. This is one of the most valuable IP in food delivery platforms.

**Q: Why authorize payment at order time but capture at delivery?**
If the restaurant cancels or is out of items, the customer should not be charged. Authorization holds the funds without transferring them. Capture only happens on successful delivery. This is standard for two-sided marketplaces where fulfillment is not guaranteed at order time.

**Q: How do you compute accurate delivery ETAs?**
ETA = restaurant prep time (avg_prep_minutes, adjusted for current order volume) + driver travel time to restaurant + driver travel time to customer. Travel times use real-time traffic data. The ETA is updated continuously as driver_locations stream in. Accurate ETAs are critical for customer satisfaction and are a major competitive differentiator.
