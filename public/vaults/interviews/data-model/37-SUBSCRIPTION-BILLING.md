# Data Model: Subscription & Billing (Stripe Billing)

A subscription billing system must handle recurring charges, usage-based metering, prorations when plans change mid-cycle, and dunning (retry logic for failed payments). The data model separates the catalog (plans and prices) from the subscription lifecycle (subscriptions, invoices, payments) to support flexible pricing models while keeping billing logic deterministic and auditable.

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
      max-width: 1316px;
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
    svg { display: block; width: 100%; min-width: 1316px; }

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
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1316 744" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-subscription-billing-0-0-title 37-subscription-billing-0-0-desc">
        <title id="37-subscription-billing-0-0-title">High-Level Architecture</title>
        <desc id="37-subscription-billing-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Client App / Dashboard, Admin / Billing Portal, Subscription Service, Billing Engine and 9 related components.</desc>
        <defs>
          <pattern id="37-subscription-billing-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="37-subscription-billing-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="37-subscription-billing-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="37-subscription-billing-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="37-subscription-billing-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#37-subscription-billing-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="524" y="548" width="476" height="128" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="536" y="552" width="76" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="574" y="561" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">DATA STORES</text>
        <path class="dd-line-muted" d="M 217,140 V 168 Q 217,176 225,176 H 638 Q 646,176 646,184 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 434,140 V 184 Q 434,192 442,192 H 640 a 6,6 0 0,1 12,0 H 694 Q 702,192 702,200 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 155,140 V 200 Q 155,208 163,208 H 430 Q 438,208 438,216 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 674,388 V 420 Q 674,428 682,428 H 811 Q 819,428 819,436 V 576" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 430,388 V 436 Q 430,444 438,444 H 590 Q 598,444 598,452 V 584" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1087,388 V 452 Q 1087,460 1079,460 H 825 a 6,6 0 0,0 -12,0 H 658 Q 650,460 650,468 V 584" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1149,388 V 468 Q 1149,476 1141,476 H 933 Q 925,476 925,484 V 576" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 869,388 V 484 Q 869,492 861,492 H 825 a 6,6 0 0,0 -12,0 H 656 a 6,6 0 0,0 -12,0 H 604 a 6,6 0 0,0 -12,0 H 420 Q 412,492 412,500 V 584" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#37-subscription-billing-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 915,388 V 500 Q 915,508 907,508 H 880 Q 872,508 872,516 V 576" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 903,140 V 219 Q 903,224 898,224 H 897 Q 892,224 892,229 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 849,140 V 232 Q 849,240 841,240 H 708 a 6,6 0 0,0 -12,0 H 652 a 6,6 0 0,0 -12,0 H 444 a 6,6 0 0,0 -12,0 H 202 Q 194,240 194,248 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1122,140 V 256 H 1118 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 869,388 V 484 Q 869,492 861,492 H 825 a 6,6 0 0,0 -12,0 H 656 a 6,6 0 0,0 -12,0 H 604 a 6,6 0 0,0 -12,0 H 420 Q 412,492 412,500 V 584"/>
        <rect class="dd-mask" x="820" y="441" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="868" y="450" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AGGREGATE USAGE</text>
        <rect class="dd-mask" x="989" y="457" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1037" y="466" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CREATE INVOICES</text>
        <rect class="dd-mask" x="900" y="268" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="950" y="277" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RETRY FAILED PA…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client App / Dashboard, Admin / Billing Portal, Billing Engine">
          <rect class="dd-mask" x="88" y="76" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="88" y="76" width="196" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="112" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="186" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client App / Dashboard</text>
          <rect class="dd-mask" x="336" y="76" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="336" y="76" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="344" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="358" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="434" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Admin / Billing Portal</text>
          <rect class="dd-mask" x="584" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="584" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="592" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="606" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="660" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Billing Engine</text>
          <rect class="dd-mask" x="788" y="76" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="788" y="76" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="796" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="812" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="876" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dunning / Retry Job</text>
          <rect class="dd-mask" x="1016" y="76" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1016" y="76" width="212" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1024" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1040" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="1122" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Subscription Renewal Job</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Subscription Service, Payment Service, Usage Tracking Service">
          <rect class="dd-mask" x="584" y="324" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="584" y="324" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="592" y="330" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="606" y="339" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="674" y="367" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Subscription Service</text>
          <rect class="dd-mask" x="816" y="324" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="816" y="324" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="824" y="330" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="840" y="339" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="892" y="367" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Service</text>
          <text class="dd-wm-accent" x="960" y="382" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="336" y="324" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="336" y="324" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="344" y="330" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="358" y="339" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="434" y="367" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Usage Tracking Service</text>
          <rect class="dd-mask" x="104" y="324" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="104" y="324" width="180" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="112" y="330" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="126" y="339" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="194" y="361" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notification Service</text>
          <text class="dd-txt-muted" x="194" y="379" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Email / SMS</text>
          <rect class="dd-mask" x="1020" y="324" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1020" y="324" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1028" y="330" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1044" y="339" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="1118" y="367" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Invoice Generation Job</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: PostgreSQL, Usage Events Store, Payment Gateway">
          <rect class="dd-mask" x="760" y="576" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="760" y="576" width="224" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="768" y="582" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="782" y="591" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="872" y="615" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="872" y="633" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">plans, subscriptions, · invoices,</text>
          <text class="dd-txt-muted" x="872" y="646" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">payments</text>
          <rect class="dd-mask" x="540" y="584" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="540" y="584" width="168" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="548" y="590" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="562" y="599" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="624" y="627" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Usage Events Store</text>
          <rect class="dd-mask" x="336" y="584" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="336" y="584" width="152" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="344" y="590" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="360" y="599" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="412" y="621" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Gateway</text>
          <text class="dd-txt-muted" x="412" y="639" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stripe / Braintree</text>
        </g>
        <line class="dd-rule" x1="40" y1="692" x2="1276" y2="692" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="708" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="720" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="728" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="720" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="728" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="265" y="720" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="728" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="720" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="728" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="495" y="720" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="515" y="728" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

---

## Table Responsibilities

| Table                  | Purpose                           | Why It Exists                                                                                                             |
| ---------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **plans**              | Product catalog entries           | Represents what the customer is buying; separated from pricing to support multiple price points per plan                  |
| **plan_prices**        | Pricing configurations per plan   | Decouples price from plan so one plan can have monthly/annual pricing, different currencies, and different pricing models |
| **price_tiers**        | Graduated/volume pricing tiers    | Enables per-unit pricing that changes at volume breakpoints (e.g., first 100 API calls at $0.01, next 1000 at $0.005)     |
| **subscriptions**      | Active customer subscriptions     | Tracks the lifecycle of a customer's relationship with a plan, including trials, pausing, and cancellation                |
| **invoices**           | Billing documents for each period | The financial record of what is owed; supports partial payments, credits, and tax calculations                            |
| **invoice_line_items** | Individual charges on an invoice  | Breaks down the invoice into components (base subscription, metered usage, prorations, discounts, tax) for transparency   |
| **payments**           | Payment attempts against invoices | Tracks each attempt to collect payment, enabling retry logic with exponential backoff                                     |
| **usage_events**       | Raw metered usage data points     | Captures granular usage events that are aggregated at billing time into invoice line items                                |

---

## Detailed Field Descriptions

### plans

| Field       | Type     | Description                                                                                     |
| ----------- | -------- | ----------------------------------------------------------------------------------------------- |
| plan_id     | PK, UUID | Unique plan identifier                                                                          |
| name        | VARCHAR  | Display name (e.g., "Starter", "Professional", "Enterprise")                                    |
| description | TEXT     | Plan description shown to customers                                                             |
| is_active   | BOOLEAN  | Whether new subscriptions can select this plan; inactive plans still serve existing subscribers |

### plan_prices

| Field             | Type       | Description                                                                                      |
| ----------------- | ---------- | ------------------------------------------------------------------------------------------------ |
| price_id          | PK, UUID   | Unique price identifier; this is what the subscription actually references                       |
| plan_id           | FK → plans | Which plan this price belongs to                                                                 |
| billing_interval  | ENUM       | month or year; determines the billing cycle length                                               |
| pricing_model     | ENUM       | flat (fixed price), per_seat (quantity-based), metered (usage-based), tiered (graduated pricing) |
| unit_amount_cents | INT        | Price per unit in the smallest currency unit (cents); for flat pricing, this is the total        |
| currency          | VARCHAR(3) | ISO 4217 currency code                                                                           |
| meter_name        | VARCHAR    | For metered pricing, identifies which usage_events meter to aggregate; null for non-metered      |

### price_tiers

| Field       | Type              | Description                                                                          |
| ----------- | ----------------- | ------------------------------------------------------------------------------------ |
| price_id    | FK, composite PK  | Which price these tiers belong to                                                    |
| tier_start  | INT, composite PK | Start of this tier's range (inclusive)                                               |
| tier_end    | INT               | End of this tier's range (inclusive); null for the final "unlimited" tier            |
| unit_amount | INT               | Per-unit price in this tier (cents)                                                  |
| flat_amount | INT               | Fixed fee added when this tier is reached; enables "platform fee + per-unit" pricing |

### subscriptions

| Field                | Type             | Description                                                                               |
| -------------------- | ---------------- | ----------------------------------------------------------------------------------------- |
| subscription_id      | PK, UUID         | Unique subscription identifier                                                            |
| customer_id          | FK → customers   | Who is subscribed                                                                         |
| plan_id              | FK → plans       | Which plan they chose                                                                     |
| price_id             | FK → plan_prices | Which specific price configuration applies                                                |
| status               | ENUM             | trialing, active, past_due, paused, canceled; drives billing behavior                     |
| quantity             | INT              | Number of seats/units for per_seat pricing; defaults to 1 for flat pricing                |
| trial_end            | TIMESTAMP        | When the trial period ends; null if no trial                                              |
| current_period_start | TIMESTAMP        | Start of the current billing period                                                       |
| current_period_end   | TIMESTAMP        | End of the current billing period; this is when the next invoice is generated             |
| billing_anchor_day   | INT              | Day of month for billing (1-28); ensures consistent billing dates across months           |
| coupon_id            | FK → coupons     | Applied discount; null if none                                                            |
| cancel_at_period_end | BOOLEAN          | If true, subscription will cancel when current_period_end is reached rather than renewing |

### invoices

| Field           | Type               | Description                                                                                             |
| --------------- | ------------------ | ------------------------------------------------------------------------------------------------------- |
| invoice_id      | PK, UUID           | Unique invoice identifier                                                                               |
| subscription_id | FK → subscriptions | Which subscription this invoice is for                                                                  |
| customer_id     | FK → customers     | Bill-to customer (denormalized for query convenience)                                                   |
| status          | ENUM               | draft (being built), open (finalized, awaiting payment), paid, void (canceled), uncollectible (gave up) |
| subtotal        | INT                | Sum of line items before discount and tax (cents)                                                       |
| discount        | INT                | Discount amount from coupon (cents)                                                                     |
| tax             | INT                | Calculated tax amount (cents)                                                                           |
| total           | INT                | subtotal - discount + tax (cents)                                                                       |
| amount_due      | INT                | total minus any credits applied (cents); this is what the payment must cover                            |
| amount_paid     | INT                | Amount actually collected (cents); may differ from amount_due for partial payments                      |
| due_date        | TIMESTAMP          | Payment deadline; overdue invoices trigger dunning                                                      |
| paid_at         | TIMESTAMP          | When payment succeeded; null until paid                                                                 |

### invoice_line_items

| Field       | Type          | Description                                                                                                |
| ----------- | ------------- | ---------------------------------------------------------------------------------------------------------- |
| line_id     | PK, UUID      | Unique line item identifier                                                                                |
| invoice_id  | FK → invoices | Which invoice this line belongs to                                                                         |
| type        | ENUM          | subscription (base charge), metered (usage charge), proration (mid-cycle change adjustment), discount, tax |
| description | TEXT          | Human-readable description (e.g., "Professional plan - March 2026")                                        |
| quantity    | INT           | Number of units (seats, API calls, etc.)                                                                   |
| unit_amount | INT           | Price per unit (cents)                                                                                     |
| amount      | INT           | Total for this line item: quantity \* unit_amount (cents)                                                  |

### payments

| Field             | Type                 | Description                                                                  |
| ----------------- | -------------------- | ---------------------------------------------------------------------------- |
| payment_id        | PK, UUID             | Unique payment identifier                                                    |
| invoice_id        | FK → invoices        | Which invoice this payment is for                                            |
| amount            | INT                  | Amount charged (cents)                                                       |
| status            | ENUM                 | pending, succeeded, failed; drives retry logic                               |
| payment_method_id | FK → payment_methods | Which card/bank account was charged                                          |
| idempotency_key   | VARCHAR, UNIQUE      | Prevents double-charging on retries                                          |
| attempt_number    | INT                  | Which attempt this is (1, 2, 3...); used for exponential backoff calculation |
| next_retry_at     | TIMESTAMP            | When to retry if this attempt failed; null on success                        |

### usage_events

| Field           | Type               | Description                                                                                 |
| --------------- | ------------------ | ------------------------------------------------------------------------------------------- |
| event_id        | PK, UUID           | Unique event identifier                                                                     |
| subscription_id | FK → subscriptions | Which subscription generated this usage                                                     |
| meter_name      | VARCHAR            | What was metered (e.g., api_calls, storage_gb, emails_sent); matches plan_prices.meter_name |
| quantity        | INT                | How many units were consumed in this event                                                  |
| timestamp       | TIMESTAMP          | When the usage occurred; used for period-based aggregation                                  |
| idempotency_key | VARCHAR, UNIQUE    | Prevents double-counting usage from retried API calls                                       |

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
      <svg viewBox="0 0 960 1396" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-subscription-billing-1-1-title 37-subscription-billing-1-1-desc">
        <title id="37-subscription-billing-1-1-title">ER Diagram</title>
        <desc id="37-subscription-billing-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across plans, plan_prices, price_tiers, subscriptions and 4 related components.</desc>
        <defs>
          <pattern id="37-subscription-billing-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="37-subscription-billing-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="37-subscription-billing-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="37-subscription-billing-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="37-subscription-billing-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#37-subscription-billing-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 442,180 V 192 Q 442,200 450,200 H 464 Q 472,200 472,208 V 260" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 446,444 V 456 Q 446,464 438,464 H 364 Q 356,464 356,472 V 568" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 502,180 V 208 Q 502,216 510,216 H 696 Q 704,216 704,224 V 472 Q 704,480 696,480 H 626 Q 618,480 618,488 V 540" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 506,444 V 488 Q 506,496 514,496 H 550 Q 558,496 558,504 V 540" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 562,744 V 756 Q 562,764 554,764 H 368 Q 360,764 360,772 V 824" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 622,744 V 772 Q 622,780 614,780 H 596 Q 588,780 588,788 V 840" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 326,1028 V 1040 Q 326,1048 334,1048 H 344 Q 352,1048 352,1056 V 1116" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 386,1028 V 1056 Q 386,1064 394,1064 H 584 Q 592,1064 592,1072 V 1108" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#37-subscription-billing-1-1-arrow)"/>
        <rect class="dd-mask" x="480" y="224" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="530" y="233" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE PLAN, MUL…</text>
        <rect class="dd-mask" x="364" y="510" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="414" y="519" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE PRICE, MU…</text>
        <rect class="dd-mask" x="712" y="342" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="762" y="351" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE PLAN, MAN…</text>
        <rect class="dd-mask" x="514" y="464" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="564" y="473" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE PRICE, MA…</text>
        <rect class="dd-mask" x="411" y="771" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="461" y="780" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE SUBSCRIPT…</text>
        <rect class="dd-mask" x="596" y="804" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="646" y="813" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE SUBSCRIPT…</text>
        <rect class="dd-mask" x="360" y="1076" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="408" y="1085" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE INVOICE,…</text>
        <rect class="dd-mask" x="441" y="1045" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="489" y="1054" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE INVOICE,…</text>
        <rect class="dd-mask" x="376" y="48" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="376" y="48" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="376" y1="92" x2="568" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="388" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="388" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">plans</text>
        <text class="dd-txt-ink" x="388" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID plan_id PK</text>
        <text class="dd-txt-ink" x="388" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="388" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT description</text>
        <text class="dd-txt-ink" x="388" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN is_active</text>
        <rect class="dd-mask" x="376" y="260" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="376" y="260" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="376" y1="304" x2="568" y2="304" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="388" y="275" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="388" y="294" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">plan_prices</text>
        <text class="dd-txt-ink" x="388" y="320" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID price_id PK</text>
        <text class="dd-txt-ink" x="388" y="338" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID plan_id FK</text>
        <text class="dd-txt-ink" x="388" y="356" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM billing_interval</text>
        <text class="dd-txt-ink" x="388" y="374" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM pricing_model</text>
        <text class="dd-txt-ink" x="388" y="392" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT unit_amount_cents</text>
        <text class="dd-txt-ink" x="388" y="410" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR currency</text>
        <text class="dd-txt-ink" x="388" y="428" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR meter_name</text>
        <rect class="dd-mask" x="260" y="568" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="260" y="568" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="260" y1="612" x2="452" y2="612" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="272" y="583" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="272" y="602" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">price_tiers</text>
        <text class="dd-txt-ink" x="272" y="628" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID price_id PK, FK</text>
        <text class="dd-txt-ink" x="272" y="646" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT tier_start PK</text>
        <text class="dd-txt-ink" x="272" y="664" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT tier_end</text>
        <text class="dd-txt-ink" x="272" y="682" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT unit_amount</text>
        <text class="dd-txt-ink" x="272" y="700" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT flat_amount</text>
        <rect class="dd-mask" x="492" y="540" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="492" y="540" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="492" y1="584" x2="684" y2="584" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="504" y="555" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="504" y="574" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">subscriptions</text>
        <text class="dd-txt-ink" x="504" y="600" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID subscription_id PK</text>
        <text class="dd-txt-ink" x="504" y="618" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID customer_id FK</text>
        <text class="dd-txt-ink" x="504" y="636" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID plan_id FK</text>
        <text class="dd-txt-ink" x="504" y="654" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID price_id FK</text>
        <text class="dd-txt-ink" x="504" y="672" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="504" y="690" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT quantity</text>
        <text class="dd-txt-ink" x="504" y="708" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP trial_end</text>
        <text class="dd-txt-ink" x="504" y="726" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="260" y="824" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="260" y="824" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="260" y1="868" x2="452" y2="868" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="272" y="839" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="272" y="858" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">invoices</text>
        <text class="dd-txt-ink" x="272" y="884" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID invoice_id PK</text>
        <text class="dd-txt-ink" x="272" y="902" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID subscription_id FK</text>
        <text class="dd-txt-ink" x="272" y="920" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID customer_id FK</text>
        <text class="dd-txt-ink" x="272" y="938" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="272" y="956" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT subtotal</text>
        <text class="dd-txt-ink" x="272" y="974" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT discount</text>
        <text class="dd-txt-ink" x="272" y="992" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT tax</text>
        <text class="dd-txt-ink" x="272" y="1010" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="492" y="840" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="492" y="840" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="492" y1="884" x2="684" y2="884" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="504" y="855" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="504" y="874" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">usage_events</text>
        <text class="dd-txt-ink" x="504" y="900" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID event_id PK</text>
        <text class="dd-txt-ink" x="504" y="918" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID subscription_id FK</text>
        <text class="dd-txt-ink" x="504" y="936" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR meter_name</text>
        <text class="dd-txt-ink" x="504" y="954" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT quantity</text>
        <text class="dd-txt-ink" x="504" y="972" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP timestamp</text>
        <text class="dd-txt-ink" x="504" y="990" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR idempotency_key UK</text>
        <rect class="dd-mask" x="260" y="1116" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="260" y="1116" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="260" y1="1160" x2="452" y2="1160" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="272" y="1131" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="272" y="1150" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">invoice_line_items</text>
        <text class="dd-txt-ink" x="272" y="1176" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID line_id PK</text>
        <text class="dd-txt-ink" x="272" y="1194" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID invoice_id FK</text>
        <text class="dd-txt-ink" x="272" y="1212" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM type</text>
        <text class="dd-txt-ink" x="272" y="1230" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT description</text>
        <text class="dd-txt-ink" x="272" y="1248" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT quantity</text>
        <text class="dd-txt-ink" x="272" y="1266" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT unit_amount</text>
        <text class="dd-txt-ink" x="272" y="1284" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT amount</text>
        <rect class="dd-mask" x="492" y="1108" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="492" y="1108" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="492" y1="1152" x2="684" y2="1152" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="504" y="1123" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="504" y="1142" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">payments</text>
        <text class="dd-txt-ink" x="504" y="1168" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID payment_id PK</text>
        <text class="dd-txt-ink" x="504" y="1186" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID invoice_id FK</text>
        <text class="dd-txt-ink" x="504" y="1204" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT amount</text>
        <text class="dd-txt-ink" x="504" y="1222" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="504" y="1240" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID payment_method_id FK</text>
        <text class="dd-txt-ink" x="504" y="1258" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR idempotency_key UK</text>
        <text class="dd-txt-ink" x="504" y="1276" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT attempt_number</text>
        <text class="dd-txt-ink" x="504" y="1294" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <line class="dd-rule" x1="40" y1="1344" x2="920" y2="1344" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1360" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1370" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1378" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="1370" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1378" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---


## Data Flow

1. **Catalog Setup**: Admin creates a `plan` and one or more `plan_prices`. For tiered pricing, `price_tiers` are added to the price. The plan/price separation means the same "Professional" plan can have a $29/month price and a $290/year price.

2. **Subscription Creation**: Customer subscribes, creating a `subscriptions` record with status = `trialing` (if trial configured) or `active`. The `current_period_start` and `current_period_end` are set based on `billing_interval`. The `billing_anchor_day` locks the billing date (e.g., always on the 15th).

3. **Usage Tracking**: For metered plans, the application sends `usage_events` throughout the billing period. Each event includes an `idempotency_key` to prevent double-counting from retried API calls. Events are stored raw and aggregated only at invoicing time.

4. **Invoice Generation**: At `current_period_end`, a billing job creates an `invoice` with status = `draft`. It generates `invoice_line_items` for: the base subscription charge, aggregated metered usage (matched by `meter_name`), any prorations from mid-cycle plan changes, applicable discounts, and calculated tax.

5. **Invoice Finalization**: The invoice status moves to `open`, the `amount_due` is calculated, and the invoice becomes immutable. This separation between draft and open ensures all line items are finalized before charging.

6. **Payment Attempt**: A `payments` record is created with `attempt_number = 1`. The payment processor charges the customer's payment method. On success, the invoice status moves to `paid` and `paid_at` is set.

7. **Dunning (Failed Payment)**: If payment fails, the `payments` record is marked `failed` and `next_retry_at` is set using exponential backoff (e.g., 1 day, 3 days, 7 days). The subscription status moves to `past_due`. A new `payments` record is created for each retry.

8. **Dunning Escalation**: After maximum retries (typically 3-4 attempts over 2-3 weeks), the invoice status moves to `uncollectible` and the subscription is canceled. The customer is notified at each stage.

9. **Subscription Renewal**: On successful payment, `current_period_start` and `current_period_end` advance by one billing_interval. The cycle repeats from step 3.

10. **Mid-Cycle Changes**: If a customer upgrades or downgrades mid-cycle, proration `invoice_line_items` are calculated: a credit for the unused portion of the old plan and a charge for the remaining portion of the new plan.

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
      <svg viewBox="0 0 960 2092" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-subscription-billing-2-2-title 37-subscription-billing-2-2-desc">
        <title id="37-subscription-billing-2-2-title">Data Flow</title>
        <desc id="37-subscription-billing-2-2-desc">Architecture diagram for Data Flow illustrating relationships across Customer Subscribes, Create subscription status = trialing or active, Set billing period and anchor day, Metered plan? and 13 related components.</desc>
        <defs>
          <pattern id="37-subscription-billing-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="37-subscription-billing-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="37-subscription-billing-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="37-subscription-billing-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="37-subscription-billing-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#37-subscription-billing-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 488,104 V 121 Q 488,124 491,124 H 491 Q 494,124 494,127 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 498,228 V 241 Q 498,248 491,248 H 491 Q 484,248 484,255 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,352 V 372 H 476 V 416" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 465,480 V 492 Q 465,500 473,500 H 494 Q 502,500 502,508 V 560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 511,480 V 508 Q 511,516 519,516 H 704 Q 712,516 712,524 V 632 Q 712,640 704,640 H 540 Q 532,640 532,648 V 716" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#37-subscription-billing-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 490,620 V 656 H 491 V 716" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 488,772 V 792 H 490 V 836" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 490,896 V 960" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 490,1032 V 1052 H 488 V 1096" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 488,1156 V 1168 Q 488,1176 496,1176 H 506 Q 514,1176 514,1184 V 1236" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 488,1296 V 1360" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 461,1428 V 1440 Q 461,1448 453,1448 H 419 Q 411,1448 411,1456 V 1524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 353,1524 V 1472 Q 353,1464 345,1464 H 276 Q 268,1464 268,1456 V 680 Q 268,672 276,672 H 442 Q 450,672 450,680 V 716" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 507,1428 V 1472 Q 507,1480 515,1480 H 596 Q 604,1480 604,1488 V 1524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 608,1584 V 1596 Q 608,1604 600,1604 H 498 Q 490,1604 490,1612 V 1648" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 490,1704 V 1724 H 488 V 1768" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 473,1836 V 1848 Q 473,1856 465,1856 H 433 Q 425,1856 425,1864 V 1940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 363,1940 V 1880 Q 363,1872 355,1872 H 260 Q 252,1872 252,1864 V 1200 Q 252,1192 260,1192 H 262 a 6,6 0 0,1 12,0 H 462 Q 470,1192 470,1200 V 1236" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 519,1836 V 1880 Q 519,1888 527,1888 H 604 Q 612,1888 612,1896 V 1932" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-subscription-billing-2-2-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 511,480 V 508 Q 511,516 519,516 H 704 Q 712,516 712,524 V 632 Q 712,640 704,640 H 540 Q 532,640 532,648 V 716"/>
        <rect class="dd-mask" x="510" y="524" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="526" y="533" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="600" y="497" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="612" y="506" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="419" y="1480" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="435" y="1489" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="544" y="1461" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="556" y="1470" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="433" y="1892" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="445" y="1901" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="550" y="1869" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="566" y="1878" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Customer Subscribes, Create subscription">
          <rect class="dd-mask" x="400" y="48" width="176" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="400" y="48" width="176" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Customer Subscribes</text>
          <rect class="dd-mask" x="396" y="168" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="168" width="188" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="194" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create subscription</text>
          <text class="dd-txt-muted" x="490" y="212" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status = trialing or active</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Set billing period, Metered plan?">
          <rect class="dd-mask" x="404" y="292" width="168" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="292" width="168" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="318" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Set billing period</text>
          <text class="dd-txt-muted" x="488" y="336" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and anchor day</text>
          <rect class="dd-mask" x="412" y="416" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="416" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="422" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="440" y="431" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="488" y="459" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Metered plan?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Collect usage_events, Wait for period_end">
          <rect class="dd-mask" x="400" y="560" width="180" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="560" width="180" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="586" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collect usage_events</text>
          <text class="dd-txt-muted" x="490" y="604" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">throughout period</text>
          <rect class="dd-mask" x="400" y="716" width="176" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="400" y="716" width="176" height="56" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="748" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Wait for period_end</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Create Invoice, Generate line items:">
          <rect class="dd-mask" x="420" y="836" width="140" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="420" y="836" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="862" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create Invoice</text>
          <text class="dd-txt-muted" x="490" y="880" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status = draft</text>
          <rect class="dd-mask" x="376" y="960" width="228" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="960" width="228" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="986" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Generate line items:</text>
          <text class="dd-txt-muted" x="490" y="1004" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">base charge + usage + · prorations +</text>
          <text class="dd-txt-muted" x="490" y="1017" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">discounts + tax</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Finalize invoice, Attempt Payment">
          <rect class="dd-mask" x="412" y="1096" width="152" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="1096" width="152" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="1122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Finalize invoice</text>
          <text class="dd-txt-muted" x="488" y="1140" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status = open</text>
          <rect class="dd-mask" x="416" y="1236" width="144" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="416" y="1236" width="144" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="1262" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Attempt Payment</text>
          <text class="dd-txt-muted" x="488" y="1280" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">attempt_number = 1</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Payment, Invoice status = paid, Mark payment failed">
          <rect class="dd-mask" x="412" y="1360" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="1360" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="1366" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="440" y="1375" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="488" y="1397" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment</text>
          <text class="dd-txt-muted" x="488" y="1415" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">succeeded?</text>
          <rect class="dd-mask" x="288" y="1524" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="288" y="1524" width="188" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="382" y="1550" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Invoice status = paid</text>
          <text class="dd-txt-muted" x="382" y="1568" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Advance billing period</text>
          <rect class="dd-mask" x="516" y="1524" width="176" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="1524" width="176" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="604" y="1550" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mark payment failed</text>
          <text class="dd-txt-muted" x="604" y="1568" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Set next_retry_at</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Subscription status = past_due, Max retries">
          <rect class="dd-mask" x="396" y="1648" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="1648" width="188" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="1673" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Subscription status =</text>
          <text class="dd-txt-ink" x="490" y="1688" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">past_due</text>
          <rect class="dd-mask" x="412" y="1768" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="1768" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="1774" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="440" y="1783" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="488" y="1805" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Max retries</text>
          <text class="dd-txt-muted" x="488" y="1823" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">reached?</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Wait for next_retry_at, Invoice status = uncollectible">
          <rect class="dd-mask" x="296" y="1940" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="296" y="1940" width="196" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="394" y="1966" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Wait for next_retry_at</text>
          <text class="dd-txt-muted" x="394" y="1984" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Exponential backoff</text>
          <rect class="dd-mask" x="532" y="1932" width="152" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="532" y="1932" width="152" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="608" y="1959" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Invoice status =</text>
          <text class="dd-txt-ink" x="608" y="1974" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">uncollectible</text>
          <text class="dd-txt-muted" x="608" y="1992" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cancel subscription</text>
        </g>
        <line class="dd-rule" x1="40" y1="2040" x2="920" y2="2040" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="2056" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="2068" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="2076" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="2068" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="2076" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="2068" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="2076" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

- **Why separate plans from plan_prices?** A single plan like "Professional" may have monthly ($29/mo) and annual ($290/yr) pricing, different currencies, and different pricing models (flat for small teams, per-seat for enterprises). Separating them avoids plan duplication.

- **Why price_tiers as a separate table?** Graduated pricing is inherently tabular (ranges with rates). Embedding tiers as JSON in plan_prices would make it hard to query and validate. A normalized table with composite PK (price_id + tier_start) enforces non-overlapping ranges at the schema level.

- **Why billing_anchor_day on subscriptions?** Without it, a customer who subscribes on March 31 would have inconsistent billing dates (no Feb 31, Apr 31). The anchor day (capped at 28) ensures predictable billing. This also enables prorating correctly when customers change plans.

- **Why store raw usage_events instead of pre-aggregating?** Raw events provide auditability -- customers can dispute charges and see exactly what generated them. Pre-aggregation would be lossy. Aggregation happens once at invoice time and the result is stored in invoice_line_items.

- **Why idempotency_key on both payments and usage_events?** Network failures cause retries. Without idempotency, a retry could double-charge a customer (payments) or double-count their usage (usage_events). The UNIQUE constraint guarantees exactly-once processing.

- **Why attempt_number and next_retry_at on payments?** Dunning requires exponential backoff -- hammering a declined card every hour annoys the bank and the customer. Tracking attempt_number enables calculating the next retry interval (e.g., 2^attempt_number days). This is a business-critical recovery mechanism since most failed payments eventually succeed with retries.

- **Why invoice status draft before open?** Complex invoices (metered usage + prorations + tax) may take time to assemble. The draft state prevents premature payment attempts on incomplete invoices. Once finalized as open, the invoice is immutable.
