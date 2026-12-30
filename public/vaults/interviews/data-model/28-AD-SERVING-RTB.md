# Data Model: Ad Serving & Real-Time Bidding

An ad serving platform matches advertisers' ads with publisher inventory in real time, typically within 100ms. The data model spans the full lifecycle: campaign configuration, real-time auction mechanics, event tracking (impressions, clicks, conversions), and budget enforcement. Hot-path data (user profiles, budget counters) lives in Redis, while event analytics uses a columnar store like ClickHouse for fast aggregation over billions of rows.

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
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 972" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="28-ad-serving-rtb-0-0-title 28-ad-serving-rtb-0-0-desc">
        <title id="28-ad-serving-rtb-0-0-title">High-Level Architecture</title>
        <desc id="28-ad-serving-rtb-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Publisher Ad Server, Ad Exchange / SSP, Ad Serving Platform, Redis user_profiles + budget_counters and 6 related components.</desc>
        <defs>
          <pattern id="28-ad-serving-rtb-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="28-ad-serving-rtb-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="28-ad-serving-rtb-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="28-ad-serving-rtb-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="28-ad-serving-rtb-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#28-ad-serving-rtb-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="104" y="792" width="232" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="116" y="796" width="116" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="174" y="805" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CONFIG - POSTGRESQL</text>
        <path class="dd-line-accent" d="M 199,152 V 180 Q 199,188 207,188 H 352 Q 360,188 360,196 V 352" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#28-ad-serving-rtb-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 364,416 V 444 Q 364,452 372,452 H 592 Q 600,452 600,460 V 560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 604,624 V 664 Q 604,672 596,672 H 457 Q 449,672 449,680 V 820" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 645,624 V 680 Q 645,688 653,688 H 739 Q 747,688 747,696 V 820" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 563,624 V 696 Q 563,704 555,704 H 455 a 6,6 0 0,0 -12,0 H 197 Q 189,704 189,712 V 820" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 701,820 V 728 Q 701,720 693,720 H 455 a 6,6 0 0,0 -12,0 H 195 a 6,6 0 0,0 -12,0 H 92 Q 84,720 84,712 V 32 Q 84,24 92,24 H 240 Q 248,24 248,32 V 88" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 232,152 V 196 Q 232,204 240,204 H 354 a 6,6 0 0,1 12,0 H 529 Q 537,204 537,212 V 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 264,152 V 212 Q 264,220 272,220 H 354 a 6,6 0 0,1 12,0 H 531 a 6,6 0 0,1 12,0 H 564 Q 572,220 572,228 V 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 297,152 V 228 Q 297,236 305,236 H 354 a 6,6 0 0,1 12,0 H 531 a 6,6 0 0,1 12,0 H 566 a 6,6 0 0,1 12,0 H 599 Q 607,236 607,244 V 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 568,416 V 460 Q 568,468 560,468 H 318 Q 310,468 310,476 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 441,152 V 244 Q 441,252 449,252 H 531 a 6,6 0 0,1 12,0 H 566 a 6,6 0 0,1 12,0 H 601 a 6,6 0 0,1 12,0 H 812 Q 820,252 820,260 V 728 Q 820,736 812,736 H 753 a 6,6 0 0,0 -12,0 H 707 a 6,6 0 0,0 -12,0 H 527 Q 519,736 519,744 V 820" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 487,152 V 260 Q 487,268 495,268 H 531 a 6,6 0 0,1 12,0 H 566 a 6,6 0 0,1 12,0 H 601 a 6,6 0 0,1 12,0 H 828 Q 836,268 836,276 V 744 Q 836,752 828,752 H 753 a 6,6 0 0,0 -12,0 H 707 a 6,6 0 0,0 -12,0 H 525 a 6,6 0 0,0 -12,0 H 455 a 6,6 0 0,0 -12,0 H 259 Q 251,752 251,760 V 820" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 680,152 V 276 Q 680,284 688,284 H 814 a 6,6 0 0,1 12,0 H 844 Q 852,284 852,292 V 476 Q 852,484 844,484 H 842 a 6,6 0 0,0 -12,0 H 826 a 6,6 0 0,0 -12,0 H 606 a 6,6 0 0,0 -12,0 H 390 Q 382,484 382,492 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 199,152 V 180 Q 199,188 207,188 H 352 Q 360,188 360,196 V 352"/>
        <rect class="dd-mask" x="368" y="264" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="404" y="273" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BID REQUEST</text>
        <rect class="dd-mask" x="448" y="433" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="482" y="442" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AD REQUEST</text>
        <rect class="dd-mask" x="92" y="366" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="126" y="375" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WINNING AD</text>
        <rect class="dd-mask" x="338" y="185" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="384" y="194" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TRACKING PIXEL</text>
        <rect class="dd-mask" x="372" y="201" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="418" y="210" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CLICK REDIRECT</text>
        <rect class="dd-mask" x="402" y="217" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="452" y="226" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CONVERSION PIXEL</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Publisher Ad Server, Budget Sync Job, Reporting Dashboard">
          <rect class="dd-mask" x="160" y="88" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="160" y="88" width="176" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="168" y="94" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="182" y="103" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="248" y="131" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Publisher Ad Server</text>
          <text class="dd-wm-accent" x="328" y="146" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="388" y="88" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="388" y="88" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="396" y="94" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="412" y="103" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="464" y="131" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Budget Sync Job</text>
          <rect class="dd-mask" x="592" y="88" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="592" y="88" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="600" y="94" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="614" y="103" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="680" y="131" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reporting Dashboard</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Ad Exchange / SSP, Event Collector">
          <rect class="dd-mask" x="280" y="352" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="352" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="288" y="358" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="302" y="367" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="360" y="395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ad Exchange / SSP</text>
          <rect class="dd-mask" x="492" y="352" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="492" y="352" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="500" y="358" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="514" y="367" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="568" y="395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Collector</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Ad Serving Platform, ClickHouse">
          <rect class="dd-mask" x="512" y="560" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="512" y="560" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="520" y="566" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="534" y="575" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="600" y="603" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ad Serving Platform</text>
          <rect class="dd-mask" x="232" y="552" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="232" y="552" width="228" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="240" y="558" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="256" y="567" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="346" y="591" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ClickHouse</text>
          <text class="dd-txt-muted" x="346" y="609" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">impression_events, · click_events, ·</text>
          <text class="dd-txt-muted" x="346" y="622" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">conversion_events</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Redis, Auction Engine, campaigns, ad_groups,">
          <rect class="dd-mask" x="372" y="820" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="820" width="224" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="826" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="835" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="484" y="857" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis</text>
          <text class="dd-txt-muted" x="484" y="875" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">user_profiles + · budget_counters</text>
          <rect class="dd-mask" x="648" y="820" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="648" y="820" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="656" y="826" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="670" y="835" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="724" y="857" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Auction Engine</text>
          <text class="dd-txt-muted" x="724" y="875" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">predicted_ctr x bid</text>
          <rect class="dd-mask" x="120" y="820" width="200" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="120" y="820" width="200" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="128" y="826" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="142" y="835" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="220" y="857" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">campaigns, ad_groups,</text>
          <text class="dd-txt-muted" x="220" y="875" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ads, creatives, · advertisers</text>
        </g>
        <line class="dd-rule" x1="40" y1="920" x2="920" y2="920" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="936" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="948" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="956" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="948" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="956" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="948" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="956" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

| Table                  | Purpose                                                     | Storage                       | Key Characteristic                                               |
| ---------------------- | ----------------------------------------------------------- | ----------------------------- | ---------------------------------------------------------------- |
| **advertisers**        | Billing accounts, industry categories, and credit limits    | PostgreSQL                    | Root tenant entity owning ad spend and compliance status         |
| **campaigns**          | Flight dates, pacing strategy, daily/total budgets & spend  | PostgreSQL (cached on bidders)| Synced every few minutes from Redis real-time `budget_counters`  |
| **ad_groups**          | Audience targeting rules, bid strategy, and frequency caps  | PostgreSQL (indexed in RAM)   | Inverted targeting index evaluated in `< 5ms` per bid request    |
| **creatives / ads**    | Approved ad assets, click-through URLs, and ad-group links  | PostgreSQL + CDN              | Separated so one approved creative can run across many ad groups |
| **user_profiles**      | Behavioral interest segments and per-campaign `freq_caps`   | Redis / Aerospike             | Sub-millisecond key-value read on the `< 100ms` RTB hot path     |
| **budget_counters**    | Real-time atomic daily spend and impression counters        | Redis                         | Atomic `HINCRBY` prevents concurrent auctions overspending budget|
| **impression_events**  | Winning auction records fired by impression tracking pixels | ClickHouse (`MergeTree`)      | Billions of append-only rows/day, partitioned by date            |
| **click_events**       | Ad click redirect logs linked to `impression_id`            | ClickHouse (`MergeTree`)      | Feeds CTR model training and CPC billing reconciliation          |
| **conversion_events**  | Post-click / post-view purchase & signup attributions       | ClickHouse (`MergeTree`)      | Joined to impressions/clicks for CPA billing and ROAS reporting  |

---

## Detailed Field Descriptions

### advertisers & campaigns (PostgreSQL)

| Column                       | Type                                                       | Constraints                | Why It Exists                                                                                           |
| ---------------------------- | ---------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------- |
| advertisers.advertiser_id    | UUID                                                       | PK                         | Top-level billing account and tenant boundary.                                                          |
| advertisers.name             | VARCHAR(255)                                               | NOT NULL                   | Legal advertiser name disclosed in "Why this ad?" transparency UI.                                      |
| advertisers.iab_category     | VARCHAR(32)                                                | NOT NULL                   | IAB content taxonomy code (`IAB13` Finance) used so publishers can block competitor/sensitive categories.|
| advertisers.currency         | VARCHAR(3)                                                 | NOT NULL                   | Settlement currency (e.g., `USD`).                                                                      |
| campaigns.campaign_id        | UUID                                                       | PK                         | Groups ad groups sharing a marketing objective, flight window, and budget cap.                          |
| campaigns.advertiser_id      | UUID                                                       | FK -> advertisers, INDEX   | Owning advertiser.                                                                                      |
| campaigns.status             | ENUM('draft', 'active', 'paused', 'exhausted', 'ended')    | NOT NULL, INDEX            | Only `active` campaigns are loaded into bidder memory; flips to `exhausted` when `spend_total` hits cap.|
| campaigns.budget_daily       | BIGINT                                                     | NOT NULL, CHECK (`> 0`)    | Daily cap in **micro-dollars** (`$1.00 = 1,000,000` micros) because CPM clears in fractions of a cent.  |
| campaigns.budget_total       | BIGINT                                                     | NOT NULL, CHECK (`> 0`)    | Lifetime cap in micro-dollars.                                                                          |
| campaigns.spend_today        | BIGINT                                                     | NOT NULL, DEFAULT 0        | Periodically synced from Redis `budget_counters` for durable recovery and UI display.                   |
| campaigns.spend_total        | BIGINT                                                     | NOT NULL, DEFAULT 0        | Cumulative spend in micro-dollars; triggers `status = 'exhausted'` when `>= budget_total`.              |
| campaigns.pacing_strategy    | ENUM('even', 'accelerated')                                | NOT NULL                   | `even` throttles auction participation smoothly across 24h so budget does not burn out at 12:05 AM.     |
| campaigns.start_at / end_at  | TIMESTAMP                                                  | NOT NULL                   | Flight schedule window checked during campaign eligibility filtering.                                   |

**Why store monetary amounts in micro-dollars (`10^-6`) instead of cents (`10^-2`)?** Display ads are priced per 1,000 impressions (CPM). A `$2.50` CPM equals `$0.0025` (0.25 cents) per single impression! Cents cannot represent sub-cent auction clearing prices without rounding to zero, whereas integer micro-dollars (`2,500` micros) preserve exact integer arithmetic across billions of impressions.

### ad_groups, creatives & ads (PostgreSQL)

| Column                         | Type                                   | Constraints               | Why It Exists                                                                                         |
| ------------------------------ | -------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------- |
| ad_groups.ad_group_id          | UUID                                   | PK                        | Unit of audience targeting and bidding within a campaign.                                             |
| ad_groups.campaign_id          | UUID                                   | FK -> campaigns, INDEX    | Parent campaign providing budget and schedule constraints.                                            |
| ad_groups.bid_strategy         | ENUM('cpm', 'cpc', 'cpa')              | NOT NULL                  | Determines how `max_bid_micros` converts into an impression-level `effective_bid` (`pCTR * CPC_bid`). |
| ad_groups.max_bid_micros       | BIGINT                                 | NOT NULL                  | Advertiser's maximum bid in micro-dollars.                                                            |
| ad_groups.targeting_rules_json | JSONB                                  | NOT NULL                  | Structured geo, device, OS, agerange, and required/excluded `interest_segments` compiled into bitsets.|
| ad_groups.freq_cap_max         | INT                                    | NOT NULL                  | Max impressions per user within `freq_cap_window_sec` to prevent ad fatigue.                          |
| ad_groups.freq_cap_window_sec  | INT                                    | NOT NULL                  | Rolling/bucketed window (e.g., `86400` for max 3 impressions/day).                                    |
| creatives.creative_id          | UUID                                   | PK                        | Reusable media asset reviewed once for policy compliance.                                             |
| creatives.format               | ENUM('banner', 'native', 'video_vast') | NOT NULL                  | Matches incoming publisher slot format requirements.                                                  |
| creatives.width / height       | INT                                    | NOT NULL                  | Exact slot dimensions (e.g., `300x250`, `728x90`).                                                    |
| creatives.asset_cdn_url        | TEXT                                   | NOT NULL                  | CDN URL to image/HTML5/VAST asset returned in the OpenRTB bid response.                               |
| creatives.click_through_url    | TEXT                                   | NOT NULL                  | Advertiser landing page forwarded to after logging `click_events`.                                    |
| ads.ad_id                      | UUID                                   | PK                        | Binds a `creative_id` into an `ad_group_id` so auction scoring & CTR features are tracked per pair.   |
| ads.ad_group_id                | UUID                                   | FK -> ad_groups, INDEX    | Parent targeting group.                                                                               |
| ads.creative_id                | UUID                                   | FK -> creatives, INDEX    | Attached creative asset.                                                                              |
| ads.status                     | ENUM('active', 'paused')               | NOT NULL                  | Allows pausing underperforming ad variations during creative A/B tests.                               |

### user_profiles & budget_counters (Redis Hot Path)

| Column                            | Type                     | Constraints        | Why It Exists                                                                                           |
| --------------------------------- | ------------------------ | ------------------ | ------------------------------------------------------------------------------------------------------- |
| user_profiles.user_id_hash        | STRING                   | KEY                | Privacy-hashed cookie/MAID identifier (`TTL = 30d` if inactive).                                        |
| user_profiles.interest_segments   | `STRING[]`               | NOT NULL           | Pre-computed audience segment IDs (`in_market:auto`, `tech:cloud`) read in `< 1ms` during bid filtering.|
| user_profiles.freq_caps           | `MAP<campaign_id, INT>`  | TTL-scoped         | Per-campaign impression counters checked in step 4 and incremented when the impression pixel fires.     |
| budget_counters.campaign_day_key  | STRING                   | KEY                | Pattern `budget:{campaign_id}:{YYYY-MM-DD}` (`EXPIRE 172800`).                                          |
| budget_counters.spend_micros      | BIGINT                   | Atomic `HINCRBY`   | Real-time daily spend checked before entering an auction and incremented upon impression win notice.    |
| budget_counters.impressions       | BIGINT                   | Atomic `HINCRBY`   | Real-time daily impression count for pacing and delivery health monitoring.                             |

### Event Tables: `impression_events`, `click_events`, `conversion_events` (ClickHouse)

| Column                                   | Type                    | Constraints / Ordering                 | Why It Exists                                                                                       |
| ---------------------------------------- | ----------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------- |
| impression_events.impression_id          | UUID                    | Unique token in tracking pixel         | Primary join/attribution key echoed back on click redirects and conversion callbacks.               |
| impression_events.campaign_id / ad_id    | UUID                    | `ORDER BY (campaign_id, event_time)`   | Primary sorting prefix in ClickHouse `MergeTree` for instant per-campaign dashboard rollups.        |
| impression_events.user_id_hash           | String                  | NOT NULL                               | Powers unique-reach (`uniqCombined`) and multi-touch attribution queries.                           |
| impression_events.predicted_ctr          | Float32                 | NOT NULL                               | Logged ML score (`pCTR`) to monitor model calibration (predicted CTR vs realized CTR).              |
| impression_events.auction_price_micros   | Int64                   | NOT NULL                               | Second-price clearing amount billed to the advertiser for this impression.                          |
| impression_events.geo_country / device   | LowCardinality(String)  | Dictionary-encoded                     | Compresses repeated dimension strings by >10x for fast OLAP slice-and-dice.                         |
| impression_events.event_time             | DateTime64(3)           | Partitioned `toYYYYMMDD(event_time)`   | Millisecond event timestamp enabling fast time-range pruning and partition drops.                   |
| click_events.click_id                    | UUID                    | Generated at redirect                  | Deduplicates accidental double-taps and tracks click-to-landing latency.                            |
| click_events.impression_id               | UUID                    | Links -> impression_events             | Ties click back to auction context (`ad_id`, `predicted_ctr`, slot) for ML training labels.         |
| click_events.click_cost_micros           | Int64                   | NOT NULL                               | Charge recorded for CPC-billed campaigns.                                                           |
| conversion_events.conversion_id          | UUID                    | Advertiser idempotency ID              | Prevents duplicate conversion pixels from inflating ROAS.                                           |
| conversion_events.impression_id          | UUID                    | Attributed impression                  | Supports view-through and click-through attribution windows (e.g., 7-day click, 1-day view).        |
| conversion_events.click_id               | Nullable(UUID)          | Null for view-through conversions      | Distinguishes post-click conversions from view-through conversions.                                 |
| conversion_events.revenue_micros         | Int64                   | NOT NULL                               | Order value passed by advertiser pixel to compute Return on Ad Spend (`ROAS = revenue / spend`).    |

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
      <svg viewBox="0 0 960 1588" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="28-ad-serving-rtb-1-1-title 28-ad-serving-rtb-1-1-desc">
        <title id="28-ad-serving-rtb-1-1-title">ER Diagram</title>
        <desc id="28-ad-serving-rtb-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across advertisers, campaigns, creatives, ad_groups and 6 related components.</desc>
        <defs>
          <pattern id="28-ad-serving-rtb-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="28-ad-serving-rtb-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="28-ad-serving-rtb-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="28-ad-serving-rtb-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="28-ad-serving-rtb-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#28-ad-serving-rtb-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 314,180 V 192 Q 314,200 322,200 H 336 Q 344,200 344,208 V 276" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#28-ad-serving-rtb-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 374,180 V 208 Q 374,216 382,216 H 568 Q 576,216 576,224 V 284" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#28-ad-serving-rtb-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 318,480 V 492 Q 318,500 326,500 H 340 Q 348,500 348,508 V 576" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#28-ad-serving-rtb-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 378,480 V 508 Q 378,516 386,516 H 572 Q 580,516 580,524 V 612" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#28-ad-serving-rtb-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 340,760 V 772 Q 340,780 348,780 H 426 Q 434,780 434,788 V 840" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#28-ad-serving-rtb-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 572,468 V 524 Q 572,532 580,532 H 684 Q 692,532 692,540 V 788 Q 692,796 684,796 H 502 Q 494,796 494,804 V 840" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#28-ad-serving-rtb-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 464,972 V 984 Q 464,992 456,992 H 446 Q 438,992 438,1000 V 1052" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#28-ad-serving-rtb-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 430,1256 V 1268 Q 430,1276 422,1276 H 360 Q 352,1276 352,1284 V 1336" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#28-ad-serving-rtb-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 490,1256 V 1284 Q 490,1292 498,1292 H 576 Q 584,1292 584,1300 V 1336" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#28-ad-serving-rtb-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 568,168 V 224 Q 568,232 576,232 H 700 Q 708,232 708,240 V 1000 Q 708,1008 700,1008 H 506 Q 498,1008 498,1016 V 1052" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#28-ad-serving-rtb-1-1-arrow)"/>
        <rect class="dd-mask" x="352" y="232" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="402" y="241" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· FUNDS AND OWNS</text>
        <rect class="dd-mask" x="425" y="197" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="475" y="206" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· UPLOADS AD AS…</text>
        <rect class="dd-mask" x="356" y="532" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="406" y="541" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· CONTAINS TARG…</text>
        <rect class="dd-mask" x="429" y="497" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="479" y="506" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ENFORCED IN R…</text>
        <rect class="dd-mask" x="337" y="787" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="387" y="796" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RUNS AD VARIA…</text>
        <rect class="dd-mask" x="700" y="658" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="750" y="667" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RENDERED BY AD</text>
        <rect class="dd-mask" x="446" y="1016" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="494" y="1025" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· LOGS WINNING…</text>
        <rect class="dd-mask" x="341" y="1283" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="391" y="1292" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ATTRIBUTED ON…</text>
        <rect class="dd-mask" x="487" y="1273" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="537" y="1282" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ATTRIBUTED ON…</text>
        <rect class="dd-mask" x="716" y="614" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="766" y="623" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· MATCHED AND F…</text>
        <rect class="dd-mask" x="248" y="48" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="248" y="48" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="248" y1="92" x2="440" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="260" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="260" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">advertisers</text>
        <text class="dd-txt-ink" x="260" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID advertiser_id PK</text>
        <text class="dd-txt-ink" x="260" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="260" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR iab_category</text>
        <text class="dd-txt-ink" x="260" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR currency</text>
        <rect class="dd-mask" x="248" y="276" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="248" y="276" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="248" y1="320" x2="440" y2="320" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="260" y="291" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="260" y="310" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">campaigns</text>
        <text class="dd-txt-ink" x="260" y="336" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID campaign_id PK</text>
        <text class="dd-txt-ink" x="260" y="354" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID advertiser_id FK</text>
        <text class="dd-txt-ink" x="260" y="372" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="260" y="390" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT budget_daily</text>
        <text class="dd-txt-ink" x="260" y="408" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT budget_total</text>
        <text class="dd-txt-ink" x="260" y="426" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT spend_today</text>
        <text class="dd-txt-ink" x="260" y="444" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT spend_total</text>
        <text class="dd-txt-ink" x="260" y="462" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="480" y="284" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="284" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="480" y1="328" x2="672" y2="328" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="492" y="299" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="492" y="318" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">creatives</text>
        <text class="dd-txt-ink" x="492" y="344" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID creative_id PK</text>
        <text class="dd-txt-ink" x="492" y="362" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID advertiser_id FK</text>
        <text class="dd-txt-ink" x="492" y="380" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM format</text>
        <text class="dd-txt-ink" x="492" y="398" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT width</text>
        <text class="dd-txt-ink" x="492" y="416" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT height</text>
        <text class="dd-txt-ink" x="492" y="434" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT asset_cdn_url</text>
        <text class="dd-txt-ink" x="492" y="452" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT click_through_url</text>
        <rect class="dd-mask" x="248" y="576" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="248" y="576" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="248" y1="620" x2="440" y2="620" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="260" y="591" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="260" y="610" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">ad_groups</text>
        <text class="dd-txt-ink" x="260" y="636" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID ad_group_id PK</text>
        <text class="dd-txt-ink" x="260" y="654" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID campaign_id FK</text>
        <text class="dd-txt-ink" x="260" y="672" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM bid_strategy</text>
        <text class="dd-txt-ink" x="260" y="690" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT max_bid_micros</text>
        <text class="dd-txt-ink" x="260" y="708" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB targeting_rules_json</text>
        <text class="dd-txt-ink" x="260" y="726" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT freq_cap_max</text>
        <text class="dd-txt-ink" x="260" y="744" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT freq_cap_window_sec</text>
        <rect class="dd-mask" x="480" y="612" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="612" width="192" height="112" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="480" y1="656" x2="672" y2="656" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="492" y="627" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="492" y="646" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">budget_counters</text>
        <text class="dd-txt-ink" x="492" y="672" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING campaign_day_key PK</text>
        <text class="dd-txt-ink" x="492" y="690" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT spend_micros</text>
        <text class="dd-txt-ink" x="492" y="708" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT impressions</text>
        <rect class="dd-mask" x="368" y="840" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="368" y="840" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="884" x2="560" y2="884" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="380" y="855" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="380" y="874" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">ads</text>
        <text class="dd-txt-ink" x="380" y="900" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID ad_id PK</text>
        <text class="dd-txt-ink" x="380" y="918" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID ad_group_id FK</text>
        <text class="dd-txt-ink" x="380" y="936" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID creative_id FK</text>
        <text class="dd-txt-ink" x="380" y="954" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <rect class="dd-mask" x="368" y="1052" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="368" y="1052" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="1096" x2="560" y2="1096" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="380" y="1067" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="380" y="1086" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">impression_events</text>
        <text class="dd-txt-ink" x="380" y="1112" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID impression_id PK</text>
        <text class="dd-txt-ink" x="380" y="1130" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID campaign_id</text>
        <text class="dd-txt-ink" x="380" y="1148" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID ad_id</text>
        <text class="dd-txt-ink" x="380" y="1166" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING user_id_hash</text>
        <text class="dd-txt-ink" x="380" y="1184" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">FLOAT predicted_ctr</text>
        <text class="dd-txt-ink" x="380" y="1202" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT auction_price_micros</text>
        <text class="dd-txt-ink" x="380" y="1220" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR geo_country</text>
        <text class="dd-txt-ink" x="380" y="1238" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="248" y="1336" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="248" y="1336" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="248" y1="1380" x2="440" y2="1380" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="260" y="1351" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="260" y="1370" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">click_events</text>
        <text class="dd-txt-ink" x="260" y="1396" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID click_id PK</text>
        <text class="dd-txt-ink" x="260" y="1414" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID impression_id FK</text>
        <text class="dd-txt-ink" x="260" y="1432" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID campaign_id</text>
        <text class="dd-txt-ink" x="260" y="1450" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID ad_id</text>
        <text class="dd-txt-ink" x="260" y="1468" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT click_cost_micros</text>
        <text class="dd-txt-ink" x="260" y="1486" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP event_time</text>
        <rect class="dd-mask" x="480" y="1336" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="1336" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="480" y1="1380" x2="672" y2="1380" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="492" y="1351" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="492" y="1370" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">conversion_events</text>
        <text class="dd-txt-ink" x="492" y="1396" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID conversion_id PK</text>
        <text class="dd-txt-ink" x="492" y="1414" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID impression_id FK</text>
        <text class="dd-txt-ink" x="492" y="1432" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID click_id FK</text>
        <text class="dd-txt-ink" x="492" y="1450" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID campaign_id</text>
        <text class="dd-txt-ink" x="492" y="1468" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT revenue_micros</text>
        <text class="dd-txt-ink" x="492" y="1486" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP event_time</text>
        <rect class="dd-mask" x="480" y="56" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="56" width="192" height="112" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="480" y1="100" x2="672" y2="100" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="492" y="71" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="492" y="90" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">user_profiles</text>
        <text class="dd-txt-ink" x="492" y="116" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING user_id_hash PK</text>
        <text class="dd-txt-ink" x="492" y="134" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ARRAY interest_segments</text>
        <text class="dd-txt-ink" x="492" y="152" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">MAP freq_caps</text>
        <line class="dd-rule" x1="40" y1="1536" x2="920" y2="1536" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1552" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1562" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1570" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="1562" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1570" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## Data Flow

1. **Publisher sends ad request** -- A user loads a webpage. The publisher's ad server sends a bid request to the ad exchange with the ad slot dimensions, user_id_hash, page URL, and user consent flags.

2. **Load user profile** -- The system reads the `user_profiles` from Redis to get the user's interest segments, behavioral data, and current frequency cap counters.

3. **Filter eligible campaigns** -- Query campaigns where status=active, date range includes today, and budget is not exhausted. Check `budget_counters` in Redis to verify daily spend has not exceeded budget_daily.

4. **Apply targeting** -- For eligible campaigns, check ad_groups targeting rules: does the user's geo, device, and age match? Are they in the required interest segments? Has the frequency cap been reached (check freq_caps in user_profiles)?

5. **Run auction** -- For all eligible ads, compute the ranking score: `predicted_ctr x effective_bid`. The highest score wins. In a second-price auction, the winner pays just enough to beat the second-highest bid.

6. **Serve creative** -- The winning ad's creative is returned to the publisher. A tracking pixel URL is embedded for impression confirmation.

7. **Log impression** -- When the tracking pixel fires, an `impression_events` row is written to ClickHouse. The `budget_counters` in Redis are atomically incremented (spend += auction_price, impressions += 1). The user's freq_caps in user_profiles are updated.

8. **Track clicks** -- If the user clicks the ad, a redirect through the ad server logs a `click_events` row before forwarding to the click_through_url.

9. **Track conversions** -- A conversion pixel or server-to-server callback fires when the user completes an action (purchase, signup). A `conversion_events` row is written, attributed to the original impression and click.

10. **Budget sync** -- Periodically (every few minutes), Redis budget_counters are synced back to campaigns.spend_today and spend_total in Postgres. If spend_total >= budget_total, the campaign status is set to exhausted.

11. **Reporting** -- Dashboards query ClickHouse to aggregate impression, click, and conversion events by campaign, ad_group, ad, date, geo, and device. CTR, CPC, CPA, and ROAS are computed on the fly.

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Data Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1136 1828" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="28-ad-serving-rtb-2-2-title 28-ad-serving-rtb-2-2-desc">
        <title id="28-ad-serving-rtb-2-2-title">Data Flow</title>
        <desc id="28-ad-serving-rtb-2-2-desc">Architecture diagram for Data Flow illustrating relationships across Publisher sends bid request ad slot, user_id_hash, page URL, Load user_profiles from Redis segments, interests, freq_caps, Filter eligible campaigns st</desc>
        <defs>
          <pattern id="28-ad-serving-rtb-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="28-ad-serving-rtb-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="28-ad-serving-rtb-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="28-ad-serving-rtb-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="28-ad-serving-rtb-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#28-ad-serving-rtb-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 300,108 V 120 Q 300,128 292,128 H 174 Q 166,128 166,136 V 220" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#28-ad-serving-rtb-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 170,296 V 308 Q 170,316 178,316 H 364 Q 372,316 372,324 V 396" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 376,456 V 472 Q 376,480 384,480 H 470 Q 478,480 478,488 V 540" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,616 V 628 Q 482,636 490,636 H 558 Q 566,636 566,644 V 680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 570,740 V 760 H 574 V 804" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 578,864 V 876 Q 578,884 570,884 H 568 Q 560,884 560,892 V 928" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 556,1000 V 1012 Q 556,1020 564,1020 H 574 Q 582,1020 582,1028 V 1064" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 563,1124 V 1144 H 568 V 1188" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 568,1248 V 1268 H 570 V 1312" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 570,1372 V 1392 H 566 V 1436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 566,1496 V 1560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 566,1620 V 1684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 526,104 V 136 Q 526,144 518,144 H 428 Q 420,144 420,152 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 424,288 V 324 Q 424,332 432,332 H 592 Q 600,332 600,340 V 400" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 704,108 V 152 Q 704,160 696,160 H 694 Q 686,160 686,168 V 220" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 884,108 V 168 Q 884,176 892,176 H 948 Q 956,176 956,184 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 960,288 V 340 Q 960,348 952,348 H 804 Q 796,348 796,356 V 392" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 800,460 V 488 Q 800,496 792,496 H 702 Q 694,496 694,504 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#28-ad-serving-rtb-2-2-arrow)"/>
        <path data-motion-item data-step="1" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 300,108 V 120 Q 300,128 292,128 H 174 Q 166,128 166,136 V 220"/>
        <rect class="dd-mask" x="731" y="477" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="747" y="486" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Publisher sends bid request, Load user_profiles from Redis, User clicks">
          <rect class="dd-mask" x="184" y="48" width="232" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="184" y="48" width="232" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="300" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Publisher sends bid request</text>
          <text class="dd-txt-muted" x="300" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ad slot, user_id_hash, page URL</text>
          <rect class="dd-mask" x="64" y="220" width="204" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="64" y="220" width="204" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="166" y="247" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load user_profiles from</text>
          <text class="dd-txt-ink" x="166" y="262" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis</text>
          <text class="dd-txt-muted" x="166" y="280" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">segments, interests, freq_caps</text>
          <rect class="dd-mask" x="456" y="48" width="140" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="456" y="48" width="140" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="526" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User clicks ad</text>
          <rect class="dd-mask" x="308" y="228" width="224" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="308" y="228" width="224" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="420" y="254" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redirect through ad server</text>
          <text class="dd-txt-muted" x="420" y="272" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Log click_events to ClickHouse</text>
          <rect class="dd-mask" x="636" y="48" width="136" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="636" y="48" width="136" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="704" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User converts</text>
          <text class="dd-txt-muted" x="704" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">purchase/signup</text>
          <rect class="dd-mask" x="572" y="220" width="228" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="572" y="220" width="228" height="72" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="686" y="246" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Conversion pixel fires</text>
          <text class="dd-txt-muted" x="686" y="264" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Log conversion_events · attributed</text>
          <text class="dd-txt-muted" x="686" y="277" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">to impression + click</text>
          <rect class="dd-mask" x="812" y="48" width="144" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="812" y="48" width="144" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="884" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Budget sync job</text>
          <text class="dd-txt-muted" x="884" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">every few minutes</text>
          <rect class="dd-mask" x="840" y="228" width="232" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="840" y="228" width="232" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="956" y="254" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sync Redis counters</text>
          <text class="dd-txt-muted" x="956" y="272" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">to Postgres spend_today/spend_total</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Filter eligible campaigns, Check budget_counters in Redis, Forward to c">
          <rect class="dd-mask" x="264" y="396" width="216" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="264" y="396" width="216" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="372" y="422" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Filter eligible campaigns</text>
          <text class="dd-txt-muted" x="372" y="440" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status=active, date in range</text>
          <rect class="dd-mask" x="372" y="540" width="212" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="540" width="212" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="567" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Check budget_counters in</text>
          <text class="dd-txt-ink" x="478" y="582" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis</text>
          <text class="dd-txt-muted" x="478" y="600" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">daily spend &lt; budget_daily?</text>
          <rect class="dd-mask" x="520" y="400" width="160" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="520" y="400" width="160" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="600" y="425" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Forward to</text>
          <text class="dd-txt-ink" x="600" y="440" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">click_through_url</text>
          <rect class="dd-mask" x="720" y="392" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="720" y="392" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="728" y="398" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="748" y="407" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="796" y="429" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">spend_total &gt;=</text>
          <text class="dd-txt-muted" x="796" y="447" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">budget_total?</text>
          <rect class="dd-mask" x="624" y="548" width="140" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="624" y="548" width="140" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="694" y="574" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Set campaign</text>
          <text class="dd-txt-muted" x="694" y="592" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status = exhausted</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Apply targeting rules">
          <rect class="dd-mask" x="472" y="680" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="680" width="188" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="566" y="706" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Apply targeting rules</text>
          <text class="dd-txt-muted" x="566" y="724" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">geo, device, age, interests</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Check frequency caps, Run auction">
          <rect class="dd-mask" x="480" y="804" width="180" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="480" y="804" width="180" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="570" y="830" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Check frequency caps</text>
          <text class="dd-txt-muted" x="570" y="848" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">freq_cap not exceeded?</text>
          <rect class="dd-mask" x="484" y="928" width="168" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="484" y="928" width="168" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="568" y="954" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Run auction</text>
          <text class="dd-txt-muted" x="568" y="972" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Score = predicted_ctr x</text>
          <text class="dd-txt-muted" x="568" y="985" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">effective_bid</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Winner pays second-price, Return winning creative">
          <rect class="dd-mask" x="464" y="1064" width="212" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="464" y="1064" width="212" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="570" y="1090" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Winner pays second-price</text>
          <text class="dd-txt-muted" x="570" y="1108" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">just enough to beat runner-up</text>
          <rect class="dd-mask" x="460" y="1188" width="216" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="460" y="1188" width="216" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="568" y="1214" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return winning creative</text>
          <text class="dd-txt-muted" x="568" y="1232" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">to publisher with tracking pixel</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Tracking pixel fires">
          <rect class="dd-mask" x="480" y="1312" width="180" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="480" y="1312" width="180" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="570" y="1338" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tracking pixel fires</text>
          <text class="dd-txt-muted" x="570" y="1356" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">on page load</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Log impression_events, Atomic increment">
          <rect class="dd-mask" x="472" y="1436" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="472" y="1436" width="188" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="566" y="1462" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Log impression_events</text>
          <text class="dd-txt-muted" x="566" y="1480" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">to ClickHouse</text>
          <rect class="dd-mask" x="480" y="1560" width="172" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="480" y="1560" width="172" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="566" y="1586" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Atomic increment</text>
          <text class="dd-txt-muted" x="566" y="1604" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">budget_counters in Redis</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Update user freq_caps">
          <rect class="dd-mask" x="472" y="1684" width="188" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="472" y="1684" width="188" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="566" y="1710" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update user freq_caps</text>
          <text class="dd-txt-muted" x="566" y="1728" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">in Redis</text>
        </g>
        <line class="dd-rule" x1="40" y1="1776" x2="1096" y2="1776" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1792" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1804" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1812" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="1804" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1812" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="270" y="1804" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="1812" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="380" y="1804" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="400" y="1812" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

**Q: Why separate ClickHouse and Postgres?**
Postgres handles the relational campaign configuration (hundreds of rows, complex relationships). ClickHouse handles billions of event rows with columnar compression and fast aggregations. Using Postgres for events would collapse under the write volume; using ClickHouse for campaign config would be awkward for transactional updates.

**Q: Why second-price auction instead of first-price?**
Second-price auctions encourage bidders to bid their true value (it is the dominant strategy). First-price auctions incentivize bid shading, which is harder to optimize. Google and most exchanges have moved to first-price auctions for transparency, but the data model supports both -- it is the auction logic, not the schema, that determines pricing.

**Q: How do you prevent budget overspend?**
Redis atomic counters are checked before each auction. If incrementing spend would exceed the daily budget, the campaign is excluded from the auction. Because Redis operations are atomic, concurrent auctions cannot both read "under budget" and both increment past the limit. A small overspend margin (e.g., 1%) is acceptable in practice.

**Q: How do you handle frequency capping at scale?**
Each user's freq_caps in Redis is a hash map of campaign_id to impression count. The frequency window is enforced by TTL on the hash field or by including a time bucket in the key. At 100K auctions/second, this must be sub-millisecond, which is why Redis (not a database) is essential.
