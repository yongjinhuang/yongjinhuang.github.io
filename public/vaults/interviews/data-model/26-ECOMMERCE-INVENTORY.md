# Data Model: E-commerce Inventory & Orders (Amazon)

An e-commerce inventory system must handle the critical challenge of selling physical goods without overselling. The core tension is between showing accurate availability to millions of concurrent browsers while ensuring that checkout does not sell more units than exist. This model uses a reservation-based pattern with TTLs to hold inventory during checkout without permanently locking it.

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1300" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="26-ecommerce-inventory-0-0-title 26-ecommerce-inventory-0-0-desc">
        <title id="26-ecommerce-inventory-0-0-title">High-Level Architecture</title>
        <desc id="26-ecommerce-inventory-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across User / Browser, Load Balancer, API Gateway, Catalog Service and 9 related components.</desc>
        <defs>
          <pattern id="26-ecommerce-inventory-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="26-ecommerce-inventory-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="26-ecommerce-inventory-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="26-ecommerce-inventory-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="26-ecommerce-inventory-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#26-ecommerce-inventory-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 212,140 V 172 Q 212,180 220,180 H 436 Q 444,180 444,188 V 280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 448,344 V 376 Q 448,380 444,380 H 444 Q 440,380 440,384 V 448" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#26-ecommerce-inventory-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 417,512 V 540 Q 417,548 409,548 H 248 Q 240,548 240,556 V 648" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 452,512 V 556 Q 452,564 444,564 H 444 Q 436,564 436,572 V 648" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 487,512 V 572 Q 487,580 495,580 H 640 Q 648,580 648,588 V 648" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 244,712 V 740 Q 244,748 252,748 H 760 Q 768,748 768,756 V 992 Q 768,1000 760,1000 H 574 Q 566,1000 566,1008 V 1148" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 456,712 V 756 Q 456,764 464,764 H 776 Q 784,764 784,772 V 1008 Q 784,1016 776,1016 H 602 Q 594,1016 594,1024 V 1148" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 652,712 V 772 Q 652,780 644,780 H 440 Q 432,780 432,788 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 617,712 V 788 Q 617,796 609,796 H 438 a 6,6 0 0,0 -12,0 H 244 Q 236,796 236,804 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 687,712 V 804 Q 687,812 679,812 H 637 Q 629,812 629,820 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 473,960 V 1024 Q 473,1032 481,1032 H 502 Q 510,1032 510,1040 V 1148" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 423,960 V 1040 Q 423,1048 415,1048 H 327 Q 319,1048 319,1056 V 1148" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 656,960 V 1056 Q 656,1064 648,1064 H 600 a 6,6 0 0,0 -12,0 H 572 a 6,6 0 0,0 -12,0 H 546 Q 538,1064 538,1072 V 1148" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 420,144 V 188 Q 420,196 428,196 H 438 a 6,6 0 0,1 12,0 H 792 Q 800,196 800,204 V 1072 Q 800,1080 792,1080 H 600 a 6,6 0 0,0 -12,0 H 572 a 6,6 0 0,0 -12,0 H 544 a 6,6 0 0,0 -12,0 H 516 a 6,6 0 0,0 -12,0 H 377 Q 369,1080 369,1088 V 1148" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 642,140 V 204 Q 642,212 650,212 H 808 Q 816,212 816,220 V 820 Q 816,828 808,828 H 806 a 6,6 0 0,0 -12,0 H 790 a 6,6 0 0,0 -12,0 H 774 a 6,6 0 0,0 -12,0 H 683 Q 675,828 675,836 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 448,344 V 376 Q 448,380 444,380 H 444 Q 440,380 440,384 V 448"/>
        <rect class="dd-mask" x="323" y="1029" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="371" y="1038" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OPTIMISTIC LOCK</text>
        <rect class="dd-mask" x="808" y="632" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="858" y="641" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SWEEP EXPIRED T…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: User / Browser, Background Job, Warehouse / Fulfillment">
          <rect class="dd-mask" x="136" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="136" y="76" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="144" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="160" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="212" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User / Browser</text>
          <rect class="dd-mask" x="340" y="76" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="340" y="76" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="348" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="364" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="416" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Background Job</text>
          <text class="dd-txt-muted" x="416" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Reservation Expiry</text>
          <rect class="dd-mask" x="544" y="76" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="544" y="76" width="204" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="552" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="566" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="646" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Warehouse / Fulfillment</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Load Balancer">
          <rect class="dd-mask" x="368" y="280" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="280" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="286" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="295" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="444" y="323" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: API Gateway">
          <rect class="dd-mask" x="368" y="448" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="368" y="448" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="376" y="454" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="392" y="463" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="444" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
          <text class="dd-wm-accent" x="512" y="506" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Catalog Service, Cart Service, Checkout Service">
          <rect class="dd-mask" x="164" y="648" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="164" y="648" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="172" y="654" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="190" y="663" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="240" y="691" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Catalog Service</text>
          <rect class="dd-mask" x="368" y="648" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="648" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="654" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="663" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="444" y="691" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cart Service</text>
          <rect class="dd-mask" x="572" y="648" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="572" y="648" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="580" y="654" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="594" y="663" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="648" y="691" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Checkout Service</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Inventory Service, Order Service, Payment Gateway">
          <rect class="dd-mask" x="364" y="896" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="896" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="902" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="911" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="444" y="939" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Inventory Service</text>
          <rect class="dd-mask" x="576" y="896" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="576" y="896" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="584" y="902" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="598" y="911" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="652" y="939" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Service</text>
          <rect class="dd-mask" x="160" y="896" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="160" y="896" width="152" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="168" y="902" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="184" y="911" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="236" y="933" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Gateway</text>
          <text class="dd-txt-muted" x="236" y="951" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stripe</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: PostgreSQL, inventory +">
          <rect class="dd-mask" x="476" y="1148" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="476" y="1148" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="484" y="1154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="498" y="1163" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="552" y="1185" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="552" y="1203" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">products, skus</text>
          <rect class="dd-mask" x="264" y="1148" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="264" y="1148" width="160" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="272" y="1154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="286" y="1163" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="344" y="1185" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">inventory +</text>
          <text class="dd-txt-muted" x="344" y="1203" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">inventory_reservations</text>
        </g>
        <line class="dd-rule" x1="40" y1="1248" x2="920" y2="1248" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1264" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1276" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1284" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1276" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1284" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="265" y="1276" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1284" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="1276" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="1284" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="495" y="1276" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="515" y="1284" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

---

## Table Responsibilities

| Table                      | Purpose                                                    | Storage             | Key Characteristic                                                |
| -------------------------- | ---------------------------------------------------------- | ------------------- | ----------------------------------------------------------------- |
| **products**               | Parent catalog entries (title, brand, category)            | PostgreSQL + Cache  | Read-heavy catalog container grouping concrete SKUs               |
| **skus**                   | Sellable variants (size/color) with canonical integer price| PostgreSQL + Cache  | Atomic unit of stock, pricing (`price_cents`), and barcode lookup |
| **warehouses**             | Physical fulfillment centers and geo-coordinates           | PostgreSQL          | Enables proximity-based stock allocation during checkout          |
| **inventory**              | Per-SKU, per-warehouse stock counts (`available/reserved`) | PostgreSQL          | Protected by optimistic locking (`version`) + `CHECK (>= 0)`      |
| **cart_items**             | Persistent shopping cart lines with price snapshots        | PostgreSQL / Redis  | Non-blocking (`available_qty` untouched until checkout starts)    |
| **inventory_reservations** | Short-lived (15-min TTL) stock holds during checkout       | PostgreSQL          | Swept by expiry worker to prevent abandoned checkouts locking stock|
| **orders**                 | Customer purchase header, payment state, idempotency key   | PostgreSQL          | Exactly-once creation via `idempotency_key`                       |
| **order_items**            | Line items pinned to a specific warehouse and unit price   | PostgreSQL          | Independent fulfillment state machine (`picked` -> `delivered`)   |

---

## Detailed Field Descriptions

### products (PostgreSQL)

| Column      | Type                               | Constraints      | Why It Exists                                                                          |
| ----------- | ---------------------------------- | ---------------- | -------------------------------------------------------------------------------------- |
| product_id  | UUID                               | PK               | Groups all variant SKUs (e.g., all sizes/colors of one shoe model) on one detail page. |
| title       | VARCHAR(255)                       | NOT NULL         | Display name indexed for catalog browse and search sync.                               |
| description | TEXT                               | NOT NULL         | Rich product specification copy.                                                       |
| category_id | UUID                               | NOT NULL, INDEX  | Taxonomy foreign key for category navigation and facet filtering.                      |
| brand       | VARCHAR(128)                       | NOT NULL, INDEX  | Brand filter and merchandising dimension.                                              |
| status      | ENUM('draft', 'active', 'archived')| NOT NULL         | Controls storefront visibility without deleting historical order references.           |
| created_at  | TIMESTAMP                          | NOT NULL         | Used for "New Arrivals" sorting and catalog auditing.                                  |

### skus (PostgreSQL)

| Column          | Type         | Constraints              | Why It Exists                                                                                       |
| --------------- | ------------ | ------------------------ | --------------------------------------------------------------------------------------------------- |
| sku_id          | UUID         | PK                       | Exact sellable item key referenced by `inventory`, `cart_items`, and `order_items`.                 |
| product_id      | UUID         | FK -> products, INDEX    | Links variant back to its parent product page.                                                      |
| sku_code        | VARCHAR(64)  | UNIQUE, NOT NULL         | Human/scanner-readable warehouse stock-keeping code (e.g., `SHOE-BLK-10`).                          |
| attributes_json | JSONB        | NOT NULL                 | Variant dimensions (`{"color": "Black", "size": "10"}`) without rigid column sprawl per category.   |
| price_cents     | INT          | NOT NULL, CHECK (`> 0`)  | Current unit price in smallest currency unit (cents) to eliminate floating-point rounding bugs.     |
| currency        | VARCHAR(3)   | NOT NULL                 | ISO 4217 currency code (e.g., `USD`).                                                               |
| weight_grams    | INT          | NOT NULL                 | Drives shipping carrier rate calculation at checkout.                                               |
| is_active       | BOOLEAN      | NOT NULL, DEFAULT true   | Allows discontinuing one variant while sibling SKUs remain purchasable.                             |

### warehouses (PostgreSQL)

| Column       | Type         | Constraints      | Why It Exists                                                                                |
| ------------ | ------------ | ---------------- | -------------------------------------------------------------------------------------------- |
| warehouse_id | UUID         | PK               | Identifies the physical fulfillment center holding stock.                                    |
| code         | VARCHAR(16)  | UNIQUE, NOT NULL | Operational facility code (e.g., `US-WEST-ONT8`).                                            |
| region       | VARCHAR(64)  | NOT NULL, INDEX  | Shipping zone used to select the closest warehouse with `available_qty >= requested`.        |
| lat          | DECIMAL(9,6) | NOT NULL         | Facility latitude for distance/shipping-SLA calculation.                                     |
| lng          | DECIMAL(9,6) | NOT NULL         | Facility longitude for distance/shipping-SLA calculation.                                    |
| is_active    | BOOLEAN      | DEFAULT true     | Temporarily excludes a warehouse from new allocations during weather events or maintenance.  |

### inventory (PostgreSQL)

| Column        | Type      | Constraints                        | Why It Exists                                                                                               |
| ------------- | --------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| sku_id        | UUID      | PK (composite), FK -> skus         | Partitions stock counts per sellable SKU.                                                                   |
| warehouse_id  | UUID      | PK (composite), FK -> warehouses   | Tracks physical location so multi-warehouse split shipments can be allocated accurately.                    |
| available_qty | INT       | NOT NULL, CHECK (`>= 0`)           | Units immediately open to reserve; DB-level `CHECK (available_qty >= 0)` makes negative stock impossible.   |
| reserved_qty  | INT       | NOT NULL, CHECK (`>= 0`)           | Units locked in active 15-minute checkout sessions (`inventory_reservations`).                              |
| sold_qty      | INT       | NOT NULL, CHECK (`>= 0`)           | Cumulative paid units awaiting warehouse pick/ship reconciliation.                                          |
| version       | INT       | NOT NULL, DEFAULT 1                | Optimistic concurrency token: `UPDATE ... SET version = version + 1 WHERE version = :expected`.             |
| updated_at    | TIMESTAMP | NOT NULL                           | Tracks last stock mutation for CDC cache invalidation.                                                      |

**Why separate `available_qty`, `reserved_qty`, and `sold_qty` with a `CHECK (>= 0)` constraint?** Physical warehouse shelf stock equals `available_qty + reserved_qty` (until picked/shipped), while shoppers should only see `available_qty`. Tracking all three buckets preserves the conservation invariant (`physical_on_hand = available_qty + reserved_qty + unshipped_sold`) so lost reservations or double-allocations are detectable via audit queries.

### cart_items (PostgreSQL / Redis)

| Column               | Type      | Constraints             | Why It Exists                                                                                            |
| -------------------- | --------- | ----------------------- | -------------------------------------------------------------------------------------------------------- |
| user_id              | UUID      | PK (composite)          | Scopes the shopping cart to a customer (or guest session UUID).                                          |
| sku_id               | UUID      | PK (composite), FK      | Ensures one row per SKU per cart; adding the same item increments `quantity`.                            |
| quantity             | INT       | NOT NULL, CHECK (`> 0`) | Desired unit count.                                                                                      |
| price_snapshot_cents | INT       | NOT NULL                | Captures SKU price at cart-add time so checkout can alert the buyer if the price changed in the interim. |
| added_at             | TIMESTAMP | NOT NULL                | Supports abandoned-cart reminders and TTL cleanup.                                                       |

### inventory_reservations (PostgreSQL)

| Column         | Type                                     | Constraints                | Why It Exists                                                                                         |
| -------------- | ---------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------- |
| reservation_id | UUID                                     | PK                         | Unique hold record created when checkout begins.                                                      |
| order_id       | UUID                                     | FK -> orders, NULLABLE     | Bound once the `orders` row is created; allows releasing all holds if payment fails.                  |
| sku_id         | UUID                                     | FK -> skus, NOT NULL       | Reserved SKU.                                                                                         |
| warehouse_id   | UUID                                     | FK -> warehouses, NOT NULL | Specific warehouse from which `available_qty` was deducted.                                           |
| quantity       | INT                                      | NOT NULL, CHECK (`> 0`)    | Number of units held in `inventory.reserved_qty`.                                                     |
| status         | ENUM('active', 'confirmed', 'released')  | NOT NULL, INDEX            | `active` during checkout, `confirmed` on payment capture, `released` on timeout or payment decline.   |
| expires_at     | TIMESTAMP                                | NOT NULL, INDEX            | Partial index `WHERE status = 'active'` lets the expiry sweeper reclaim abandoned holds in O(expired).|
| created_at     | TIMESTAMP                                | NOT NULL                   | Audit timestamp for hold duration metrics.                                                            |

### orders & order_items (PostgreSQL)

| Column                        | Type                                                                               | Constraints            | Why It Exists                                                                                       |
| ----------------------------- | ---------------------------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------- |
| orders.order_id               | UUID                                                                               | PK                     | Customer-facing order identifier.                                                                   |
| orders.user_id                | UUID                                                                               | NOT NULL, INDEX        | Buyer account for order history lookups.                                                            |
| orders.status                 | ENUM('pending_payment', 'paid', 'fulfilling', 'shipped', 'delivered', 'cancelled') | NOT NULL               | Top-level order state machine summarizing payment and fulfillment progress.                         |
| orders.total_cents            | INT                                                                                | NOT NULL               | Exact total charged (items + tax + shipping - discounts) in cents.                                  |
| orders.currency               | VARCHAR(3)                                                                         | NOT NULL               | ISO 4217 settlement currency.                                                                       |
| orders.idempotency_key        | VARCHAR(64)                                                                        | UNIQUE, NOT NULL       | Guarantees clicking "Place Order" twice during a network retry creates only one order and charge.   |
| orders.shipping_address_json  | JSONB                                                                              | NOT NULL               | Immutable snapshot of delivery address at purchase time (unaffected if user edits profile address). |
| orders.created_at             | TIMESTAMP                                                                          | NOT NULL, INDEX        | Purchase timestamp.                                                                                 |
| order_items.order_item_id     | UUID                                                                               | PK                     | Line-item identifier supporting split shipments across multiple warehouses.                         |
| order_items.order_id          | UUID                                                                               | FK -> orders, INDEX    | Parent order reference.                                                                             |
| order_items.sku_id            | UUID                                                                               | FK -> skus, NOT NULL   | Purchased SKU.                                                                                      |
| order_items.warehouse_id      | UUID                                                                               | FK -> warehouses       | Assigned fulfillment warehouse transferred from the confirmed `inventory_reservations` row.         |
| order_items.quantity          | INT                                                                                | NOT NULL, CHECK (`> 0`)| Units purchased on this line.                                                                       |
| order_items.unit_price_cents  | INT                                                                                | NOT NULL               | Locked unit price at purchase time for receipts and partial refunds.                                |
| order_items.status            | ENUM('allocated', 'picked', 'packed', 'shipped', 'delivered', 'cancelled')         | NOT NULL               | Granular warehouse fulfillment lifecycle per line item.                                             |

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
      <svg viewBox="0 0 960 1280" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="26-ecommerce-inventory-1-1-title 26-ecommerce-inventory-1-1-desc">
        <title id="26-ecommerce-inventory-1-1-title">ER Diagram</title>
        <desc id="26-ecommerce-inventory-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across products, skus, inventory, warehouses and 4 related components.</desc>
        <defs>
          <pattern id="26-ecommerce-inventory-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="26-ecommerce-inventory-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="26-ecommerce-inventory-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="26-ecommerce-inventory-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="26-ecommerce-inventory-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#26-ecommerce-inventory-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 212,240 V 264 Q 212,272 220,272 H 436 Q 444,272 444,280 V 380" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 403,584 V 596 Q 403,604 395,604 H 190 Q 182,604 182,612 V 728" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 414,232 V 280 Q 414,288 422,288 H 438 a 6,6 0 0,1 12,0 H 784 Q 792,288 792,296 V 612 Q 792,620 784,620 H 250 Q 242,620 242,628 V 728" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 448,584 V 632 Q 448,636 444,636 H 444 Q 440,636 440,640 V 744" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 216,912 V 924 Q 216,932 224,932 H 399 Q 407,932 407,940 V 992" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 646,252 V 296 Q 646,304 654,304 H 800 Q 808,304 808,312 V 940 Q 808,948 800,948 H 477 Q 469,948 469,956 V 992" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 706,252 V 312 Q 706,320 714,320 H 786 a 6,6 0 0,1 12,0 H 816 Q 824,320 824,328 V 644 Q 824,652 816,652 H 814 a 6,6 0 0,0 -12,0 H 684 Q 676,652 676,660 V 728" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 493,584 V 660 Q 493,668 501,668 H 623 Q 631,668 631,676 V 728" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 474,232 V 328 Q 474,336 482,336 H 786 a 6,6 0 0,1 12,0 H 802 a 6,6 0 0,1 12,0 H 832 Q 840,336 840,344 V 676 Q 840,684 832,684 H 814 a 6,6 0 0,0 -12,0 H 729 Q 721,684 721,692 V 728" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#26-ecommerce-inventory-1-1-arrow)"/>
        <rect class="dd-mask" x="280" y="253" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="328" y="262" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· HAS SELLABLE…</text>
        <rect class="dd-mask" x="242" y="585" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="292" y="594" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· STOCKED PER W…</text>
        <rect class="dd-mask" x="467" y="601" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="517" y="610" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· HOLDS PHYSICA…</text>
        <rect class="dd-mask" x="448" y="684" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="498" y="693" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ADDED WITH PR…</text>
        <rect class="dd-mask" x="262" y="939" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="312" y="948" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· LOCKS STOCK V…</text>
        <rect class="dd-mask" x="816" y="620" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="866" y="629" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· CONFIRMS OR R…</text>
        <rect class="dd-mask" x="832" y="480" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="882" y="489" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· CONTAINS LINE…</text>
        <rect class="dd-mask" x="512" y="649" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="562" y="658" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· PURCHASED VAR…</text>
        <rect class="dd-mask" x="607" y="317" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="657" y="326" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· SHIPS FROM FA…</text>
        <rect class="dd-mask" x="116" y="56" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="116" y="56" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="116" y1="100" x2="308" y2="100" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="128" y="71" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="128" y="90" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">products</text>
        <text class="dd-txt-ink" x="128" y="116" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID product_id PK</text>
        <text class="dd-txt-ink" x="128" y="134" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR title</text>
        <text class="dd-txt-ink" x="128" y="152" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT description</text>
        <text class="dd-txt-ink" x="128" y="170" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID category_id</text>
        <text class="dd-txt-ink" x="128" y="188" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR brand</text>
        <text class="dd-txt-ink" x="128" y="206" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="128" y="224" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP created_at</text>
        <rect class="dd-mask" x="348" y="380" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="348" y="380" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="348" y1="424" x2="540" y2="424" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="360" y="395" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="360" y="414" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">skus</text>
        <text class="dd-txt-ink" x="360" y="440" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID sku_id PK</text>
        <text class="dd-txt-ink" x="360" y="458" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID product_id FK</text>
        <text class="dd-txt-ink" x="360" y="476" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR sku_code UK</text>
        <text class="dd-txt-ink" x="360" y="494" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB attributes_json</text>
        <text class="dd-txt-ink" x="360" y="512" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT price_cents</text>
        <text class="dd-txt-ink" x="360" y="530" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR currency</text>
        <text class="dd-txt-ink" x="360" y="548" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT weight_grams</text>
        <text class="dd-txt-ink" x="360" y="566" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="116" y="728" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="116" y="728" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="116" y1="772" x2="308" y2="772" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="128" y="743" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="128" y="762" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">inventory</text>
        <text class="dd-txt-ink" x="128" y="788" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID sku_id PK, FK</text>
        <text class="dd-txt-ink" x="128" y="806" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID warehouse_id PK, FK</text>
        <text class="dd-txt-ink" x="128" y="824" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT available_qty</text>
        <text class="dd-txt-ink" x="128" y="842" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT reserved_qty</text>
        <text class="dd-txt-ink" x="128" y="860" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT sold_qty</text>
        <text class="dd-txt-ink" x="128" y="878" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT version</text>
        <text class="dd-txt-ink" x="128" y="896" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP updated_at</text>
        <rect class="dd-mask" x="348" y="64" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="348" y="64" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="348" y1="108" x2="540" y2="108" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="360" y="79" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="360" y="98" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">warehouses</text>
        <text class="dd-txt-ink" x="360" y="124" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID warehouse_id PK</text>
        <text class="dd-txt-ink" x="360" y="142" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR code UK</text>
        <text class="dd-txt-ink" x="360" y="160" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR region</text>
        <text class="dd-txt-ink" x="360" y="178" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL lat</text>
        <text class="dd-txt-ink" x="360" y="196" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL lng</text>
        <text class="dd-txt-ink" x="360" y="214" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN is_active</text>
        <rect class="dd-mask" x="348" y="744" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="348" y="744" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="348" y1="788" x2="540" y2="788" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="360" y="759" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="360" y="778" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">cart_items</text>
        <text class="dd-txt-ink" x="360" y="804" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id PK</text>
        <text class="dd-txt-ink" x="360" y="822" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID sku_id PK, FK</text>
        <text class="dd-txt-ink" x="360" y="840" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT quantity</text>
        <text class="dd-txt-ink" x="360" y="858" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT price_snapshot_cents</text>
        <text class="dd-txt-ink" x="360" y="876" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP added_at</text>
        <rect class="dd-mask" x="344" y="992" width="196" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="344" y="992" width="196" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="344" y1="1036" x2="540" y2="1036" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="356" y="1007" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="356" y="1026" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">inventory_reservations</text>
        <text class="dd-txt-ink" x="356" y="1052" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID reservation_id PK</text>
        <text class="dd-txt-ink" x="356" y="1070" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID order_id FK</text>
        <text class="dd-txt-ink" x="356" y="1088" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID sku_id FK</text>
        <text class="dd-txt-ink" x="356" y="1106" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID warehouse_id FK</text>
        <text class="dd-txt-ink" x="356" y="1124" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT quantity</text>
        <text class="dd-txt-ink" x="356" y="1142" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="356" y="1160" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP expires_at</text>
        <text class="dd-txt-ink" x="356" y="1178" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="580" y="48" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="580" y="48" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="580" y1="92" x2="772" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="592" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="592" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">orders</text>
        <text class="dd-txt-ink" x="592" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID order_id PK</text>
        <text class="dd-txt-ink" x="592" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id</text>
        <text class="dd-txt-ink" x="592" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="592" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT total_cents</text>
        <text class="dd-txt-ink" x="592" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR currency</text>
        <text class="dd-txt-ink" x="592" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR idempotency_key UK</text>
        <text class="dd-txt-ink" x="592" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB shipping_address_json</text>
        <text class="dd-txt-ink" x="592" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="580" y="728" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="580" y="728" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="580" y1="772" x2="772" y2="772" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="592" y="743" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="592" y="762" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">order_items</text>
        <text class="dd-txt-ink" x="592" y="788" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID order_item_id PK</text>
        <text class="dd-txt-ink" x="592" y="806" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID order_id FK</text>
        <text class="dd-txt-ink" x="592" y="824" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID sku_id FK</text>
        <text class="dd-txt-ink" x="592" y="842" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID warehouse_id FK</text>
        <text class="dd-txt-ink" x="592" y="860" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT quantity</text>
        <text class="dd-txt-ink" x="592" y="878" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT unit_price_cents</text>
        <text class="dd-txt-ink" x="592" y="896" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <line class="dd-rule" x1="40" y1="1228" x2="920" y2="1228" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1244" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1254" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1262" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="1254" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1262" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## Data Flow

1. **Browse products** -- Users query products and skus. Inventory availability (available_qty > 0) is checked to show "In Stock" or "Out of Stock."

2. **Add to cart** -- A cart_items row is created with the current price_snapshot_cents. No inventory is reserved yet (carts are long-lived; reserving here would lock stock for days).

3. **Checkout initiated** -- The system attempts to reserve inventory for each cart item by creating `inventory_reservations` with a 15-minute TTL. The inventory record's `reserved_qty` is incremented and `available_qty` is decremented, using the optimistic lock version. If available_qty is insufficient, the item is shown as "Out of Stock."

4. **Payment processing** -- The payment processor authorizes the charge. The order is created with status=pending_payment and the idempotency_key prevents duplicate orders.

5. **Payment confirmed** -- On successful payment:

   - Order status updated to paid
   - Reservation status updated to confirmed
   - Inventory: reserved_qty decremented, sold_qty incremented
   - Order_items created with the confirmed warehouse and unit_price

6. **Reservation expiry** -- A background job periodically scans for reservations where `expires_at < NOW()` and status=active. Expired reservations are released: reservation status set to released, inventory available_qty incremented, reserved_qty decremented.

7. **Fulfillment** -- Warehouse picks, packs, and ships items. Order_items status updated to shipped, then delivered. Order status follows the latest item status.

8. **Cancellation** -- If an order is cancelled before shipping, inventory is restored: available_qty incremented, sold_qty decremented. Refund is issued via the payment processor.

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
    <h1>Data Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1920" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="26-ecommerce-inventory-2-2-title 26-ecommerce-inventory-2-2-desc">
        <title id="26-ecommerce-inventory-2-2-title">Data Flow</title>
        <desc id="26-ecommerce-inventory-2-2-desc">Architecture diagram for Data Flow illustrating relationships across User browses products, Query products + skus Check available_qty &gt; 0, Add to cart Create cart_item with price_snapshot No inventory reserved yet, User </desc>
        <defs>
          <pattern id="26-ecommerce-inventory-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="26-ecommerce-inventory-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="26-ecommerce-inventory-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="26-ecommerce-inventory-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="26-ecommerce-inventory-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#26-ecommerce-inventory-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 390,104 V 120 Q 390,124 386,124 H 386 Q 382,124 382,128 V 188" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 386,248 V 264 Q 386,272 378,272 H 356 Q 348,272 348,280 V 332" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 352,404 V 416 Q 352,424 360,424 H 470 Q 478,424 478,432 V 468" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,524 V 544 H 486 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 490,660 V 672 Q 490,680 482,680 H 480 Q 472,680 472,688 V 724" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#26-ecommerce-inventory-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 457,792 V 804 Q 457,812 449,812 H 352 Q 344,812 344,820 V 880" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 503,792 V 820 Q 503,828 511,828 H 572 Q 580,828 580,836 V 872" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 584,944 V 956 Q 584,964 576,964 H 476 Q 468,964 468,972 V 1008" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 475,1068 V 1088 H 480 V 1132" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 461,1200 V 1212 Q 461,1220 453,1220 H 364 Q 356,1220 356,1228 V 1280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 507,1200 V 1228 Q 507,1236 515,1236 H 580 Q 588,1236 588,1244 V 1280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 592,1340 V 1352 Q 592,1360 584,1360 H 502 Q 494,1360 494,1368 V 1404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,1464 V 1484 H 478 V 1528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,1588 V 1608 H 480 V 1652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1712 V 1776" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 598,104 V 137 Q 598,140 601,140 H 601 Q 604,140 604,143 V 184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 608,252 V 284 Q 608,288 612,288 H 612 Q 616,288 616,292 V 332" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#26-ecommerce-inventory-2-2-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 490,660 V 672 Q 490,680 482,680 H 480 Q 472,680 472,688 V 724"/>
        <rect class="dd-mask" x="388" y="819" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="400" y="828" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="526" y="809" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="542" y="818" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="396" y="1227" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="408" y="1236" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="532" y="1217" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="548" y="1226" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="624" y="304" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="650" y="313" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EXPIRED</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: User browses products, Query products + skus, Background job">
          <rect class="dd-mask" x="296" y="48" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="296" y="48" width="188" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="390" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User browses products</text>
          <rect class="dd-mask" x="288" y="188" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="288" y="188" width="188" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="382" y="214" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query products + skus</text>
          <text class="dd-txt-muted" x="382" y="232" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Check available_qty &gt; 0</text>
          <rect class="dd-mask" x="524" y="48" width="140" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="524" y="48" width="140" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="594" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Background job</text>
          <rect class="dd-mask" x="516" y="184" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="184" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="524" y="190" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="544" y="199" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="596" y="221" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scan reservations</text>
          <text class="dd-txt-muted" x="596" y="239" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">expires_at &lt; NOW?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Add to cart, User initiates checkout, Release: status=released">
          <rect class="dd-mask" x="232" y="332" width="232" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="232" y="332" width="232" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="348" y="358" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Add to cart</text>
          <text class="dd-txt-muted" x="348" y="376" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Create cart_item with price_snapshot</text>
          <text class="dd-txt-muted" x="348" y="389" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· No inventory reserved yet</text>
          <rect class="dd-mask" x="376" y="468" width="204" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="376" y="468" width="204" height="56" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="500" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User initiates checkout</text>
          <rect class="dd-mask" x="504" y="332" width="224" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="504" y="332" width="224" height="72" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="616" y="358" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Release: status=released</text>
          <text class="dd-txt-muted" x="616" y="376" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Restore available_qty · Decrement</text>
          <text class="dd-txt-muted" x="616" y="389" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">reserved_qty</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: For each cart item:, available_qty">
          <rect class="dd-mask" x="368" y="588" width="228" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="588" width="228" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="614" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">For each cart item:</text>
          <text class="dd-txt-muted" x="482" y="632" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Create inventory_reservation · TTL =</text>
          <text class="dd-txt-muted" x="482" y="645" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">15 minutes</text>
          <rect class="dd-mask" x="404" y="724" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="724" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="730" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="432" y="739" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="761" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">available_qty</text>
          <text class="dd-txt-muted" x="480" y="779" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">sufficient?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Show Out of Stock, Decrement available_qty">
          <rect class="dd-mask" x="264" y="880" width="160" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="264" y="880" width="160" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="344" y="912" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Show Out of Stock</text>
          <rect class="dd-mask" x="464" y="872" width="232" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="464" y="872" width="232" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="580" y="898" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Decrement available_qty</text>
          <text class="dd-txt-muted" x="580" y="916" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Increment reserved_qty · Optimistic</text>
          <text class="dd-txt-muted" x="580" y="929" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">lock on version</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Process payment, Payment">
          <rect class="dd-mask" x="368" y="1008" width="224" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="1008" width="224" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1034" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Process payment</text>
          <text class="dd-txt-muted" x="480" y="1052" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Create order with idempotency_key</text>
          <rect class="dd-mask" x="404" y="1132" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1132" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="1138" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="432" y="1147" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="1169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment</text>
          <text class="dd-txt-muted" x="480" y="1187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">successful?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Release reservation, Update order status = paid, Decrement reserved_qty">
          <rect class="dd-mask" x="260" y="1280" width="176" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="260" y="1280" width="176" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="348" y="1306" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Release reservation</text>
          <text class="dd-txt-muted" x="348" y="1324" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Restore available_qty</text>
          <rect class="dd-mask" x="476" y="1280" width="224" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="476" y="1280" width="224" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="588" y="1306" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update order status = paid</text>
          <text class="dd-txt-muted" x="588" y="1324" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Reservation status = confirmed</text>
          <rect class="dd-mask" x="384" y="1404" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1404" width="196" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="1430" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Decrement reserved_qty</text>
          <text class="dd-txt-muted" x="482" y="1448" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Increment sold_qty</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Create order_items, Fulfillment:">
          <rect class="dd-mask" x="384" y="1528" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="384" y="1528" width="188" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="1554" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create order_items</text>
          <text class="dd-txt-muted" x="478" y="1572" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with warehouse + unit_price</text>
          <rect class="dd-mask" x="412" y="1652" width="136" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="1652" width="136" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1678" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fulfillment:</text>
          <text class="dd-txt-muted" x="480" y="1696" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">pick, pack, ship</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Update order_items">
          <rect class="dd-mask" x="396" y="1776" width="168" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="1776" width="168" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1802" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update order_items</text>
          <text class="dd-txt-muted" x="480" y="1820" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">shipped then delivered</text>
        </g>
        <line class="dd-rule" x1="40" y1="1868" x2="920" y2="1868" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1884" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1896" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1904" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1896" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1904" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="265" y="1896" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1904" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="1896" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="1904" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

**Q: Why not reserve inventory when adding to cart?**
Carts are long-lived (days to weeks). Reserving at cart-add time would lock inventory for extended periods, causing phantom stock-outs. Reservation should only happen during the short checkout window (10-15 minutes).

**Q: How do you handle flash sales with 10,000 concurrent buyers for 100 items?**
Optimistic locking on the inventory version field. All 10,000 users can read concurrently. When they attempt to reserve, only updates where the version matches succeed. Failed attempts retry with fresh data. For extreme cases, use Redis atomic decrements as a fast pre-check before hitting the database.

**Q: Why store price in cents as INT instead of DECIMAL?**
Floating-point arithmetic causes rounding errors (0.1 + 0.2 = 0.30000000000000004). Cents as integers eliminate this entirely. All monetary calculations are exact. Display formatting (inserting the decimal point) is a presentation concern.

**Q: What if the price changes between cart add and checkout?**
The cart stores price_snapshot_cents at add time. At checkout, compare snapshot against current SKU price. If different, notify the user and let them confirm. Some businesses honor the lower price; others always use current price. The snapshot enables both policies.
