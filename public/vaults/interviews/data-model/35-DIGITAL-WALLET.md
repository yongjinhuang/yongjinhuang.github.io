# Data Model: Digital Wallet & Ledger (PayPal/Venmo)

A digital wallet system must guarantee that money never appears or disappears -- every debit has a matching credit. The data model is built around double-entry bookkeeping with an append-only ledger, idempotency for safe retries, and optimistic locking to prevent race conditions on balance updates. This is the backbone of any fintech product handling real money.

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
      max-width: 1364px;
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
    svg { display: block; width: 100%; min-width: 1364px; }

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
      <svg viewBox="0 0 1364 1528" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="35-digital-wallet-0-0-title 35-digital-wallet-0-0-desc">
        <title id="35-digital-wallet-0-0-title">High-Level Architecture</title>
        <desc id="35-digital-wallet-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Mobile / Web Client, Load Balancer, API Gateway, Transaction Service and 11 related components.</desc>
        <defs>
          <pattern id="35-digital-wallet-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="35-digital-wallet-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="35-digital-wallet-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="35-digital-wallet-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="35-digital-wallet-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#35-digital-wallet-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="628" y="1348" width="192" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="640" y="1352" width="60" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="670" y="1361" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">EXTERNAL</text>
        <path class="dd-line-muted" d="M 480,140 V 168 Q 480,176 488,176 H 604 Q 612,176 612,184 V 260" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 616,324 V 356 Q 616,360 612,360 H 612 Q 608,360 608,364 V 428" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 620,492 V 520 Q 620,528 612,528 H 612 Q 604,528 604,536 V 596" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#35-digital-wallet-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 647,660 V 688 Q 647,696 655,696 H 1036 Q 1044,696 1044,704 V 844" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1048,908 V 936 Q 1048,944 1056,944 H 1144 Q 1152,944 1152,952 V 1204 Q 1152,1212 1144,1212 H 898 Q 890,1212 890,1220 V 1376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 600,660 V 709 Q 600,712 597,712 H 597 Q 594,712 594,715 V 844" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 624,660 V 720 Q 624,728 632,728 H 820 Q 828,728 828,736 V 844" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 832,908 V 952 Q 832,960 840,960 H 1160 Q 1168,960 1168,968 V 1220 Q 1168,1228 1160,1228 H 926 Q 918,1228 918,1236 V 1376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 577,660 V 736 Q 577,744 569,744 H 376 Q 368,744 368,752 V 844" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 345,908 V 968 Q 345,976 353,976 H 1146 a 6,6 0 0,1 12,0 H 1176 Q 1184,976 1184,984 V 1236 Q 1184,1244 1176,1244 H 954 Q 946,1244 946,1252 V 1376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 391,908 V 984 Q 391,992 399,992 H 1146 a 6,6 0 0,1 12,0 H 1162 a 6,6 0 0,1 12,0 H 1192 Q 1200,992 1200,1000 V 1252 Q 1200,1260 1192,1260 H 952 a 6,6 0 0,0 -12,0 H 924 a 6,6 0 0,0 -12,0 H 896 a 6,6 0 0,0 -12,0 H 732 Q 724,1260 724,1268 V 1376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 553,660 V 752 Q 553,760 545,760 H 374 a 6,6 0 0,0 -12,0 H 172 Q 164,760 164,768 V 844" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 141,908 V 1000 Q 141,1008 149,1008 H 1146 a 6,6 0 0,1 12,0 H 1162 a 6,6 0 0,1 12,0 H 1178 a 6,6 0 0,1 12,0 H 1208 Q 1216,1008 1216,1016 V 1268 Q 1216,1276 1208,1276 H 952 a 6,6 0 0,0 -12,0 H 924 a 6,6 0 0,0 -12,0 H 896 a 6,6 0 0,0 -12,0 H 730 a 6,6 0 0,0 -12,0 H 306 Q 298,1276 298,1284 V 1376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 187,908 V 1016 Q 187,1024 195,1024 H 1146 a 6,6 0 0,1 12,0 H 1162 a 6,6 0 0,1 12,0 H 1178 a 6,6 0 0,1 12,0 H 1194 a 6,6 0 0,1 12,0 H 1224 Q 1232,1024 1232,1032 V 1284 Q 1232,1292 1224,1292 H 952 a 6,6 0 0,0 -12,0 H 924 a 6,6 0 0,0 -12,0 H 896 a 6,6 0 0,0 -12,0 H 730 a 6,6 0 0,0 -12,0 H 524 Q 516,1292 516,1300 V 1376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 730,140 V 184 Q 730,192 738,192 H 1240 Q 1248,192 1248,200 V 1300 Q 1248,1308 1240,1308 H 982 Q 974,1308 974,1316 V 1376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 671,660 V 768 Q 671,776 679,776 H 822 a 6,6 0 0,1 12,0 H 1038 a 6,6 0 0,1 12,0 H 1256 Q 1264,776 1264,784 V 1032 Q 1264,1040 1256,1040 H 1254 a 6,6 0 0,0 -12,0 H 1238 a 6,6 0 0,0 -12,0 H 1222 a 6,6 0 0,0 -12,0 H 1206 a 6,6 0 0,0 -12,0 H 1190 a 6,6 0 0,0 -12,0 H 1174 a 6,6 0 0,0 -12,0 H 1158 a 6,6 0 0,0 -12,0 H 620 Q 612,1040 612,1048 V 1108" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 620,492 V 520 Q 620,528 612,528 H 612 Q 604,528 604,536 V 596"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Mobile / Web Client, Daily Reconciliation Job">
          <rect class="dd-mask" x="392" y="76" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="392" y="76" width="176" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="400" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="416" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mobile / Web Client</text>
          <rect class="dd-mask" x="620" y="76" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="620" y="76" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="628" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="644" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="726" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Daily Reconciliation Job</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Load Balancer">
          <rect class="dd-mask" x="536" y="260" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="536" y="260" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="544" y="266" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="558" y="275" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="612" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: API Gateway">
          <rect class="dd-mask" x="536" y="428" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="536" y="428" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="544" y="434" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="560" y="443" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="612" y="471" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Transaction Service">
          <rect class="dd-mask" x="520" y="596" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="520" y="596" width="176" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="528" y="602" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="544" y="611" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="608" y="639" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transaction Service</text>
          <text class="dd-wm-accent" x="688" y="654" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Wallet Service, Fraud Detection Service, Ledger Service">
          <rect class="dd-mask" x="292" y="844" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="292" y="844" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="300" y="850" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="318" y="859" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="368" y="887" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Wallet Service</text>
          <rect class="dd-mask" x="496" y="844" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="844" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="850" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="518" y="859" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="598" y="887" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fraud Detection Service</text>
          <rect class="dd-mask" x="752" y="844" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="752" y="844" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="760" y="850" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="778" y="859" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="828" y="887" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ledger Service</text>
          <rect class="dd-mask" x="956" y="844" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="956" y="844" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="964" y="850" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="978" y="859" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1044" y="887" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Idempotency Service</text>
          <rect class="dd-mask" x="88" y="844" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="844" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="850" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="114" y="859" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="164" y="887" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka Event Bus</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Audit Log">
          <rect class="dd-mask" x="536" y="1108" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="536" y="1108" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="544" y="1114" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="560" y="1123" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="612" y="1145" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Audit Log</text>
          <text class="dd-txt-muted" x="612" y="1163" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Append-Only</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: PostgreSQL, Payment Processor, Notification Service">
          <rect class="dd-mask" x="856" y="1376" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="856" y="1376" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="864" y="1382" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="878" y="1391" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="932" y="1413" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="932" y="1431" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Wallets + Ledger</text>
          <rect class="dd-mask" x="644" y="1376" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="644" y="1376" width="160" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="652" y="1382" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="666" y="1391" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="724" y="1413" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Processor</text>
          <text class="dd-txt-muted" x="724" y="1431" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stripe / Plaid</text>
          <rect class="dd-mask" x="208" y="1376" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="208" y="1376" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="216" y="1382" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="230" y="1391" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="298" y="1419" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notification Service</text>
          <rect class="dd-mask" x="440" y="1376" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="440" y="1376" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="448" y="1382" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="462" y="1391" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="516" y="1419" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Analytics</text>
        </g>
        <line class="dd-rule" x1="40" y1="1476" x2="1324" y2="1476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1492" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1504" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1504" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1504" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1504" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-external" x="495" y="1504" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="515" y="1512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

| Table                | Purpose                                                  | Why It Exists                                                                                                                      |
| -------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **wallets**          | Represents a money container for a user or system entity | Separates the concept of "who holds money" from the user account; supports multiple wallet types (personal, business, escrow)      |
| **wallet_balances**  | Current balance per wallet per currency                  | Separates balance tracking from wallet metadata; composite PK enables multi-currency support                                       |
| **transactions**     | Records each money movement as a business event          | The user-facing record of what happened; links sender and receiver wallets                                                         |
| **ledger_entries**   | Append-only double-entry bookkeeping records             | The source of truth for all money movement; immutable for audit compliance; every transaction produces balanced debit/credit pairs |
| **payment_methods**  | External funding sources (bank accounts, cards)          | Links wallets to the outside financial system for top-ups and withdrawals                                                          |
| **idempotency_keys** | Prevents duplicate transaction processing                | Critical for distributed systems where retries are inevitable; guarantees exactly-once semantics                                   |
| **audit_log**        | Append-only record of all state changes                  | Regulatory requirement for financial systems; enables forensic investigation                                                       |

---

## Detailed Field Descriptions

### wallets

| Field       | Type       | Description                                                                                                   |
| ----------- | ---------- | ------------------------------------------------------------------------------------------------------------- |
| wallet_id   | PK, UUID   | Unique wallet identifier                                                                                      |
| user_id     | FK → users | The owner of this wallet                                                                                      |
| wallet_type | ENUM       | personal, business, escrow, fee_pool; escrow holds funds during disputes, fee_pool collects platform fees     |
| status      | ENUM       | active, frozen, closed; frozen wallets block all transactions (fraud response)                                |
| kyc_tier    | INT        | 0=unverified, 1=email, 2=ID verified, 3=enhanced due diligence; higher tiers unlock higher transaction limits |
| currency    | VARCHAR(3) | Primary currency (ISO 4217); determines default display currency                                              |
| created_at  | TIMESTAMP  | Wallet creation time                                                                                          |

### wallet_balances

| Field            | Type                     | Description                                                                                        |
| ---------------- | ------------------------ | -------------------------------------------------------------------------------------------------- |
| wallet_id        | FK, composite PK         | Which wallet this balance belongs to                                                               |
| currency         | VARCHAR(3), composite PK | ISO 4217 currency code; composite PK with wallet_id enables multi-currency                         |
| available_amount | DECIMAL(19,4)            | Funds available for immediate use; this is what the user sees                                      |
| pending_amount   | DECIMAL(19,4)            | Funds in transit (e.g., incoming bank transfer not yet cleared)                                    |
| reserved_amount  | DECIMAL(19,4)            | Funds held for pending transactions (e.g., authorized but not captured payments)                   |
| version          | INT                      | Optimistic locking version; UPDATE fails if version changed since read, preventing race conditions |

### transactions

| Field              | Type            | Description                                                                                 |
| ------------------ | --------------- | ------------------------------------------------------------------------------------------- |
| transaction_id     | PK, UUID        | Unique transaction identifier                                                               |
| type               | ENUM            | p2p_transfer, topup, withdrawal, payment, refund, reversal; categorizes the business intent |
| sender_wallet_id   | FK → wallets    | Source of funds; null for top-ups from external sources                                     |
| receiver_wallet_id | FK → wallets    | Destination of funds; null for withdrawals to external accounts                             |
| amount             | DECIMAL(19,4)   | Transaction amount in source currency                                                       |
| currency           | VARCHAR(3)      | Transaction currency                                                                        |
| fx_rate            | DECIMAL(12,8)   | Foreign exchange rate if cross-currency; null for same-currency transactions                |
| status             | ENUM            | pending, completed, failed, reversed; reversed links to a new reversal transaction          |
| idempotency_key    | VARCHAR, UNIQUE | Client-provided key ensuring the same request is not processed twice                        |
| metadata_json      | JSONB           | Flexible field for notes, merchant info, or integration-specific data                       |
| created_at         | TIMESTAMP       | When the transaction was initiated                                                          |

### ledger_entries

| Field           | Type              | Description                                                                          |
| --------------- | ----------------- | ------------------------------------------------------------------------------------ |
| entry_id        | PK, UUID          | Unique ledger entry identifier                                                       |
| transaction_id  | FK → transactions | Links this entry to its parent transaction; every transaction has exactly 2+ entries |
| wallet_id       | FK → wallets      | Which wallet this entry affects                                                      |
| entry_type      | ENUM              | debit or credit; debits decrease balance, credits increase balance                   |
| amount          | DECIMAL(19,4)     | Always positive; the direction is determined by entry_type                           |
| running_balance | DECIMAL(19,4)     | Balance after this entry; enables point-in-time balance queries without scanning     |
| created_at      | TIMESTAMP         | Immutable timestamp; append-only table means no updates or deletes ever              |

### payment_methods

| Field      | Type         | Description                                                                                           |
| ---------- | ------------ | ----------------------------------------------------------------------------------------------------- |
| id         | PK, UUID     | Unique payment method identifier                                                                      |
| wallet_id  | FK → wallets | Which wallet this payment method is attached to                                                       |
| type       | ENUM         | bank_account, card; determines the processing flow for top-ups and withdrawals                        |
| token      | VARCHAR      | Tokenized reference from payment processor; raw PAN/account numbers are never stored (PCI compliance) |
| is_default | BOOLEAN      | Whether this is the default funding source for the wallet                                             |
| last_four  | VARCHAR(4)   | Last four digits of card/account for display purposes only                                            |
| brand      | VARCHAR      | Card brand (visa, mastercard) or bank name for display                                                |

### idempotency_keys

| Field          | Type              | Description                                                                         |
| -------------- | ----------------- | ----------------------------------------------------------------------------------- |
| key            | PK, VARCHAR       | Client-provided idempotency key; primary key for fast lookup                        |
| transaction_id | FK → transactions | The transaction that was created for this key                                       |
| response_json  | JSONB             | Cached response body; returned on duplicate requests without re-processing          |
| created_at     | TIMESTAMP         | When the key was first seen                                                         |
| expires_at     | TIMESTAMP         | 24-hour TTL; keys are cleaned up after expiration to prevent unbounded table growth |

### audit_log

| Field          | Type      | Description                                                       |
| -------------- | --------- | ----------------------------------------------------------------- |
| id             | PK, UUID  | Unique audit entry identifier                                     |
| entity_type    | VARCHAR   | What type of entity changed (wallet, transaction, payment_method) |
| entity_id      | UUID      | The ID of the changed entity                                      |
| action         | VARCHAR   | What happened (create, update, freeze, close)                     |
| actor_id       | UUID      | Who performed the action (user, system, admin)                    |
| old_state_json | JSONB     | Entity state before the change; null for creates                  |
| new_state_json | JSONB     | Entity state after the change; null for deletes                   |
| ip_address     | INET      | IP address of the actor; used for fraud investigation             |
| created_at     | TIMESTAMP | Immutable; append-only table                                      |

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
      <svg viewBox="0 0 960 932" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="35-digital-wallet-1-1-title 35-digital-wallet-1-1-desc">
        <title id="35-digital-wallet-1-1-title">ER Diagram</title>
        <desc id="35-digital-wallet-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across wallets, wallet_balances, transactions, ledger_entries and 3 related components.</desc>
        <defs>
          <pattern id="35-digital-wallet-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="35-digital-wallet-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="35-digital-wallet-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="35-digital-wallet-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="35-digital-wallet-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#35-digital-wallet-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 302,240 V 264 Q 302,272 294,272 H 248 Q 240,272 240,280 V 380" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 338,240 V 280 Q 338,288 346,288 H 464 Q 472,288 472,296 V 364" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 410,240 V 296 Q 410,304 418,304 H 466 a 6,6 0 0,1 12,0 H 812 Q 820,304 820,312 V 580 Q 820,588 812,588 H 394 Q 386,588 386,596 V 664" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 374,240 V 312 Q 374,320 382,320 H 466 a 6,6 0 0,1 12,0 H 696 Q 704,320 704,328 V 372" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 442,568 V 596 Q 442,604 434,604 H 392 a 6,6 0 0,0 -12,0 H 334 Q 326,604 326,612 V 664" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 502,568 V 612 Q 502,620 510,620 H 580 Q 588,620 588,628 V 680" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
        <rect class="dd-mask" x="248" y="320" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="298" y="329" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE WALLET, M…</text>
        <rect class="dd-mask" x="357" y="269" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="405" y="278" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· AS SENDER OR…</text>
        <rect class="dd-mask" x="553" y="595" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="603" y="604" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ALL ENTRIES A…</text>
        <rect class="dd-mask" x="489" y="301" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="539" y="310" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· MULTIPLE FUND…</text>
        <rect class="dd-mask" x="336" y="585" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="384" y="594" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· EACH TXN HAS…</text>
        <rect class="dd-mask" x="495" y="627" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="545" y="636" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE KEY PER T…</text>
        <rect class="dd-mask" x="260" y="56" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="260" y="56" width="192" height="184" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="260" y1="100" x2="452" y2="100" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="272" y="71" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="272" y="90" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">wallets</text>
        <text class="dd-txt-ink" x="272" y="116" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID wallet_id PK</text>
        <text class="dd-txt-ink" x="272" y="134" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id FK</text>
        <text class="dd-txt-ink" x="272" y="152" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM wallet_type</text>
        <text class="dd-txt-ink" x="272" y="170" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="272" y="188" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT kyc_tier</text>
        <text class="dd-txt-ink" x="272" y="206" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR currency</text>
        <text class="dd-txt-ink" x="272" y="224" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP created_at</text>
        <rect class="dd-mask" x="144" y="380" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="144" y="380" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="144" y1="424" x2="336" y2="424" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="156" y="395" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="156" y="414" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">wallet_balances</text>
        <text class="dd-txt-ink" x="156" y="440" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID wallet_id PK, FK</text>
        <text class="dd-txt-ink" x="156" y="458" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR currency PK</text>
        <text class="dd-txt-ink" x="156" y="476" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL available_amount</text>
        <text class="dd-txt-ink" x="156" y="494" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL pending_amount</text>
        <text class="dd-txt-ink" x="156" y="512" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL reserved_amount</text>
        <text class="dd-txt-ink" x="156" y="530" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT version</text>
        <rect class="dd-mask" x="376" y="364" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="376" y="364" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="376" y1="408" x2="568" y2="408" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="388" y="379" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="388" y="398" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">transactions</text>
        <text class="dd-txt-ink" x="388" y="424" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID transaction_id PK</text>
        <text class="dd-txt-ink" x="388" y="442" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM type</text>
        <text class="dd-txt-ink" x="388" y="460" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID sender_wallet_id FK</text>
        <text class="dd-txt-ink" x="388" y="478" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID receiver_wallet_id FK</text>
        <text class="dd-txt-ink" x="388" y="496" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL amount</text>
        <text class="dd-txt-ink" x="388" y="514" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR currency</text>
        <text class="dd-txt-ink" x="388" y="532" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL fx_rate</text>
        <text class="dd-txt-ink" x="388" y="550" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="260" y="664" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="260" y="664" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="260" y1="708" x2="452" y2="708" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="272" y="679" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="272" y="698" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">ledger_entries</text>
        <text class="dd-txt-ink" x="272" y="724" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID entry_id PK</text>
        <text class="dd-txt-ink" x="272" y="742" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID transaction_id FK</text>
        <text class="dd-txt-ink" x="272" y="760" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID wallet_id FK</text>
        <text class="dd-txt-ink" x="272" y="778" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM entry_type</text>
        <text class="dd-txt-ink" x="272" y="796" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL amount</text>
        <text class="dd-txt-ink" x="272" y="814" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL running_balance</text>
        <text class="dd-txt-ink" x="272" y="832" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP created_at</text>
        <rect class="dd-mask" x="608" y="372" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="608" y="372" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="608" y1="416" x2="800" y2="416" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="620" y="387" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="620" y="406" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">payment_methods</text>
        <text class="dd-txt-ink" x="620" y="432" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID id PK</text>
        <text class="dd-txt-ink" x="620" y="450" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID wallet_id FK</text>
        <text class="dd-txt-ink" x="620" y="468" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM type</text>
        <text class="dd-txt-ink" x="620" y="486" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR token</text>
        <text class="dd-txt-ink" x="620" y="504" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN is_default</text>
        <text class="dd-txt-ink" x="620" y="522" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR last_four</text>
        <text class="dd-txt-ink" x="620" y="540" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR brand</text>
        <rect class="dd-mask" x="492" y="680" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="492" y="680" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="492" y1="724" x2="684" y2="724" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="504" y="695" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="504" y="714" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">idempotency_keys</text>
        <text class="dd-txt-ink" x="504" y="740" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR key PK</text>
        <text class="dd-txt-ink" x="504" y="758" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID transaction_id FK</text>
        <text class="dd-txt-ink" x="504" y="776" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB response_json</text>
        <text class="dd-txt-ink" x="504" y="794" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP created_at</text>
        <text class="dd-txt-ink" x="504" y="812" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP expires_at</text>
        <rect class="dd-mask" x="492" y="48" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="492" y="48" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="492" y1="92" x2="684" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="504" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="504" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">audit_log</text>
        <text class="dd-txt-ink" x="504" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID id PK</text>
        <text class="dd-txt-ink" x="504" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR entity_type</text>
        <text class="dd-txt-ink" x="504" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID entity_id</text>
        <text class="dd-txt-ink" x="504" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR action</text>
        <text class="dd-txt-ink" x="504" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID actor_id</text>
        <text class="dd-txt-ink" x="504" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB old_state_json</text>
        <text class="dd-txt-ink" x="504" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB new_state_json</text>
        <text class="dd-txt-ink" x="504" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <line class="dd-rule" x1="40" y1="880" x2="920" y2="880" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="896" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="906" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="914" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="906" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="914" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---


## Data Flow

1. **Initiate Transfer**: User requests a P2P transfer. The client includes an `idempotency_key` with the request.

2. **Idempotency Check**: The system checks `idempotency_keys` for the provided key. If found, the cached `response_json` is returned immediately without processing. This prevents double-charges from network retries.

3. **Fraud Scoring**: The transaction details are evaluated against fraud rules (velocity checks, amount thresholds, device fingerprint). If flagged, the transaction is blocked before any money moves.

4. **Create Transaction**: A `transactions` row is created with status = `pending`. The `idempotency_keys` row is created atomically in the same database transaction.

5. **Double-Entry Ledger**: Two `ledger_entries` are created atomically: a **debit** on the sender's wallet and a **credit** on the receiver's wallet. The amounts are always equal. The `running_balance` on each entry is calculated from the previous entry's running_balance.

6. **Update Balances**: `wallet_balances.available_amount` is decremented for the sender and incremented for the receiver. The `version` column is used for optimistic locking -- if another transaction modified the balance concurrently, the UPDATE fails (version mismatch) and the operation retries.

7. **Complete Transaction**: The `transactions.status` is updated to `completed`. All of steps 5-7 happen within a single database transaction to maintain consistency.

8. **Event Publishing**: A Kafka event is published for downstream consumers (notifications, analytics, tax reporting). The event is published after the DB transaction commits to avoid notifying about uncommitted changes.

9. **Notifications**: Notification service consumes the event and sends push/email to both sender and receiver.

10. **Daily Reconciliation**: A batch job verifies that the sum of all `ledger_entries` across all wallets equals zero (total debits = total credits). Any discrepancy triggers an alert for immediate investigation.

### P2P Transfer Flow

```html preview title="P2P Transfer Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>P2P Transfer Flow</title>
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
    <h1>P2P Transfer Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1672" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="35-digital-wallet-2-2-title 35-digital-wallet-2-2-desc">
        <title id="35-digital-wallet-2-2-title">P2P Transfer Flow</title>
        <desc id="35-digital-wallet-2-2-desc">Architecture diagram for P2P Transfer Flow illustrating relationships across User requests P2P transfer with idempotency_key, Key exists in idempotency_keys?, Return cached response_json, Fraud scoring: velocity, amount,</desc>
        <defs>
          <pattern id="35-digital-wallet-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="35-digital-wallet-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="35-digital-wallet-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="35-digital-wallet-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="35-digital-wallet-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#35-digital-wallet-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 488,108 V 128 H 492 V 172" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#35-digital-wallet-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 465,240 V 252 Q 465,260 457,260 H 392 Q 384,260 384,268 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 511,240 V 268 Q 511,276 519,276 H 618 Q 626,276 626,284 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 630,380 V 392 Q 630,400 622,400 H 492 Q 484,400 484,408 V 444" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 469,508 V 520 Q 469,528 461,528 H 364 Q 356,528 356,536 V 596" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 515,508 V 536 Q 515,544 523,544 H 580 Q 588,544 588,552 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 592,664 V 676 Q 592,684 584,684 H 506 Q 498,684 498,692 V 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,788 V 800 Q 480,808 488,808 H 514 Q 522,808 522,816 V 868" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 502,940 V 952 Q 502,960 494,960 H 484 Q 476,960 476,968 V 1004" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 461,1072 V 1084 Q 461,1092 453,1092 H 435 Q 427,1092 427,1100 V 1168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 361,1168 V 1116 Q 361,1108 353,1108 H 256 Q 248,1108 248,1100 V 832 Q 248,824 256,824 H 450 Q 458,824 458,832 V 868" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 507,1072 V 1116 Q 507,1124 515,1124 H 608 Q 616,1124 616,1132 V 1168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 620,1224 V 1236 Q 620,1244 612,1244 H 503 Q 495,1244 495,1252 V 1288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 490,1344 V 1364 H 488 V 1408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 488,1464 V 1484 H 490 V 1528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-2-2-arrow)"/>
        <path data-motion-item data-step="1" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 488,108 V 128 H 492 V 172"/>
        <rect class="dd-mask" x="408" y="267" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="424" y="276" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="556" y="257" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="568" y="266" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="396" y="535" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="412" y="544" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="540" y="525" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="552" y="534" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="435" y="1124" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="447" y="1133" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="546" y="1105" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="562" y="1114" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: User requests P2P transfer, Key exists in">
          <rect class="dd-mask" x="376" y="48" width="224" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="376" y="48" width="224" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User requests P2P transfer</text>
          <text class="dd-txt-muted" x="488" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with idempotency_key</text>
          <rect class="dd-mask" x="412" y="172" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="412" y="172" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="420" y="178" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="440" y="187" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="488" y="209" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Key exists in</text>
          <text class="dd-txt-muted" x="488" y="227" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">idempotency_keys?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Return cached response_json, Fraud scoring:">
          <rect class="dd-mask" x="268" y="320" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="268" y="320" width="232" height="56" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="384" y="352" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return cached response_json</text>
          <rect class="dd-mask" x="540" y="320" width="172" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="540" y="320" width="172" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="626" y="346" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fraud scoring:</text>
          <text class="dd-txt-muted" x="626" y="364" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">velocity, amount, device</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Flagged?, Block transaction, Create transaction: status=pending">
          <rect class="dd-mask" x="412" y="444" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="444" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="450" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="440" y="459" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="488" y="487" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flagged?</text>
          <rect class="dd-mask" x="276" y="596" width="160" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="276" y="596" width="160" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="356" y="628" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Block transaction</text>
          <rect class="dd-mask" x="476" y="588" width="224" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="476" y="588" width="224" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="588" y="615" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create transaction:</text>
          <text class="dd-txt-ink" x="588" y="630" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">status=pending</text>
          <text class="dd-txt-muted" x="588" y="648" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ idempotency_keys row atomically</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Create ledger_entries:">
          <rect class="dd-mask" x="388" y="728" width="204" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="388" y="728" width="204" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="754" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create ledger_entries:</text>
          <text class="dd-txt-muted" x="490" y="772" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">DEBIT sender + CREDIT receiver</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Update wallet_balances:, Optimistic lock">
          <rect class="dd-mask" x="388" y="868" width="204" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="388" y="868" width="204" height="72" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="894" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update wallet_balances:</text>
          <text class="dd-txt-muted" x="490" y="912" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">decrement sender, increment</text>
          <text class="dd-txt-muted" x="490" y="925" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">receiver</text>
          <rect class="dd-mask" x="412" y="1004" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="1004" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="1010" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="440" y="1019" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="488" y="1041" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Optimistic lock</text>
          <text class="dd-txt-muted" x="488" y="1059" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">version match?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Retry with fresh version, Set transaction status=completed">
          <rect class="dd-mask" x="288" y="1168" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="288" y="1168" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="394" y="1200" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Retry with fresh version</text>
          <rect class="dd-mask" x="540" y="1168" width="152" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="540" y="1168" width="152" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="616" y="1193" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Set transaction</text>
          <text class="dd-txt-ink" x="616" y="1208" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">status=completed</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Commit DB transaction, Publish Kafka event">
          <rect class="dd-mask" x="396" y="1288" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="396" y="1288" width="188" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="1320" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Commit DB transaction</text>
          <rect class="dd-mask" x="400" y="1408" width="176" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="1408" width="176" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="1440" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Publish Kafka event</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Notification service:">
          <rect class="dd-mask" x="396" y="1528" width="188" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="1528" width="188" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="1554" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notification service:</text>
          <text class="dd-txt-muted" x="490" y="1572" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">alert sender + receiver</text>
        </g>
        <line class="dd-rule" x1="40" y1="1620" x2="920" y2="1620" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1636" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1648" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="1648" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="270" y="1648" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="1656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="380" y="1648" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="400" y="1656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### Top-Up and Withdrawal Flow

```html preview title="Top-Up and Withdrawal Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Top-Up and Withdrawal Flow</title>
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
    svg { display: block; width: 100%; min-width: 992px; }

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
    <h1>Top-Up and Withdrawal Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 992 1516" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="35-digital-wallet-3-3-title 35-digital-wallet-3-3-desc">
        <title id="35-digital-wallet-3-3-title">Top-Up and Withdrawal Flow</title>
        <desc id="35-digital-wallet-3-3-desc">Architecture diagram for Top-Up and Withdrawal Flow illustrating relationships across User initiates top-up from payment_method, Charge external source via payment processor, Charge successful?, Create transaction: type=</desc>
        <defs>
          <pattern id="35-digital-wallet-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="35-digital-wallet-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="35-digital-wallet-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="35-digital-wallet-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="35-digital-wallet-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#35-digital-wallet-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 366,136 V 172 H 362 V 256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 358,316 V 344 Q 358,352 366,352 H 380 Q 388,352 388,360 V 436" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#35-digital-wallet-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 370,500 V 528 Q 370,536 362,536 H 180 Q 172,536 172,544 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 176,712 V 740 Q 176,748 184,748 H 368 Q 376,748 376,756 V 832" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 380,908 V 944 H 384 V 1032" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 422,500 V 544 Q 422,552 414,552 H 400 Q 392,552 392,560 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 618,136 V 185 Q 618,188 621,188 H 621 Q 624,188 624,191 V 256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 628,312 V 360 Q 628,368 620,368 H 612 Q 604,368 604,376 V 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 583,500 V 561 Q 583,568 590,568 H 591 Q 598,568 598,575 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 633,500 V 576 Q 633,584 641,584 H 808 Q 816,584 816,592 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 820,712 V 756 Q 820,764 812,764 H 602 Q 594,764 594,772 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 590,900 V 952 Q 590,960 598,960 H 628 Q 636,960 636,968 V 1028" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 609,1092 V 1120 Q 609,1128 601,1128 H 381 Q 373,1128 373,1136 V 1212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 368,1272 V 1300 Q 368,1308 376,1308 H 486 Q 494,1308 494,1316 V 1376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 663,1092 V 1136 Q 663,1144 655,1144 H 648 Q 640,1144 640,1152 V 1212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-3-3-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 358,316 V 344 Q 358,352 366,352 H 380 Q 388,352 388,360 V 436"/>
        <rect class="dd-mask" x="255" y="517" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="271" y="526" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="400" y="596" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="412" y="605" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="606" y="604" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="618" y="613" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="708" y="565" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="724" y="574" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="475" y="1109" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="491" y="1118" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="648" y="1172" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="660" y="1181" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: User initiates top-up, User requests withdrawal">
          <rect class="dd-mask" x="272" y="76" width="188" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="272" y="76" width="188" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="366" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User initiates top-up</text>
          <text class="dd-txt-muted" x="366" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">from payment_method</text>
          <rect class="dd-mask" x="512" y="76" width="212" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="512" y="76" width="212" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="618" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User requests withdrawal</text>
          <text class="dd-txt-muted" x="618" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">to bank account</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Charge external source, Check available_amount &gt;= amount">
          <rect class="dd-mask" x="264" y="256" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="264" y="256" width="196" height="60" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="362" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Charge external source</text>
          <text class="dd-txt-muted" x="362" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">via payment processor</text>
          <rect class="dd-mask" x="512" y="256" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="512" y="256" width="216" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="620" y="281" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Check available_amount &gt;=</text>
          <text class="dd-txt-ink" x="620" y="296" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">amount</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Charge successful?, Sufficient funds?">
          <rect class="dd-mask" x="304" y="436" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="304" y="436" width="168" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="312" y="442" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="332" y="451" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="388" y="479" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Charge successful?</text>
          <rect class="dd-mask" x="524" y="436" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="524" y="436" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="532" y="442" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="552" y="451" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="604" y="479" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sufficient funds?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Create transaction, Transaction failed, Reject">
          <rect class="dd-mask" x="88" y="652" width="168" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="652" width="168" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="172" y="678" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create transaction</text>
          <text class="dd-txt-muted" x="172" y="696" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">type=topup</text>
          <rect class="dd-mask" x="308" y="652" width="168" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="652" width="168" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="392" y="684" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transaction failed</text>
          <rect class="dd-mask" x="528" y="652" width="148" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="652" width="148" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="602" y="678" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reject</text>
          <text class="dd-txt-muted" x="602" y="696" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">insufficient balance</text>
          <rect class="dd-mask" x="728" y="652" width="176" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="728" y="652" width="176" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="816" y="678" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reserve funds:</text>
          <text class="dd-txt-muted" x="816" y="696" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">increment reserved_amount</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Ledger: DEBIT external_source, Initiate bank transfer">
          <rect class="dd-mask" x="300" y="832" width="144" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="300" y="832" width="144" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="372" y="859" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ledger: DEBIT</text>
          <text class="dd-txt-ink" x="372" y="874" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">external_source</text>
          <text class="dd-txt-muted" x="372" y="892" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CREDIT user_wallet</text>
          <rect class="dd-mask" x="496" y="840" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="840" width="196" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="594" y="866" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Initiate bank transfer</text>
          <text class="dd-txt-muted" x="594" y="884" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">via payment processor</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Increment available_amount, Transfer confirmed?">
          <rect class="dd-mask" x="272" y="1032" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="1032" width="224" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="384" y="1064" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Increment available_amount</text>
          <rect class="dd-mask" x="548" y="1028" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="548" y="1028" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="556" y="1034" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="576" y="1043" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="636" y="1071" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transfer confirmed?</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Ledger: DEBIT user_wallet, Release reserved_amount">
          <rect class="dd-mask" x="260" y="1212" width="216" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="260" y="1212" width="216" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="368" y="1238" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ledger: DEBIT user_wallet</text>
          <text class="dd-txt-muted" x="368" y="1256" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CREDIT external_destination</text>
          <rect class="dd-mask" x="528" y="1212" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="1212" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="630" y="1244" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Release reserved_amount</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Decrement available + reserved">
          <rect class="dd-mask" x="400" y="1376" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="1376" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="494" y="1401" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Decrement available +</text>
          <text class="dd-txt-ink" x="494" y="1416" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">reserved</text>
        </g>
        <line class="dd-rule" x1="40" y1="1464" x2="952" y2="1464" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1480" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1492" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1500" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-store" x="150" y="1492" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1500" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-external" x="260" y="1492" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="280" y="1500" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-backend" x="380" y="1492" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="400" y="1500" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="495" y="1492" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="515" y="1500" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

- **Why double-entry bookkeeping (ledger_entries)?** Single-entry systems (just updating balances) make it impossible to trace where money went when something goes wrong. Double-entry ensures every debit has a matching credit, and the system can be fully reconstructed from the ledger alone.

- **Why is ledger_entries append-only?** Financial records must be immutable for regulatory compliance. If a mistake is made, a new correcting entry is created (reversal), never an update. This also enables simple point-in-time balance queries using running_balance.

- **Why optimistic locking on wallet_balances?** Pessimistic locks (SELECT FOR UPDATE) create contention hotspots on popular wallets. Optimistic locking with a version column allows concurrent reads and only fails on write conflicts, which are retried. This scales much better for high-volume wallets.

- **Why separate available/pending/reserved amounts?** A single balance field would be ambiguous. Available is what can be spent now. Pending is incoming money not yet confirmed. Reserved is committed to in-flight transactions. The invariant is: actual_balance = available + pending + reserved.

- **Why idempotency_keys as a separate table?** Idempotency is not optional in financial systems -- network failures, timeouts, and retries are guaranteed to happen. A dedicated table with TTL keeps the main transaction table clean while guaranteeing exactly-once processing.

- **Why DECIMAL(19,4) for amounts?** Floating-point arithmetic causes rounding errors that are unacceptable in finance. DECIMAL provides exact precision. 19 digits handle amounts up to quadrillions; 4 decimal places handle sub-cent calculations for FX and fee splitting.

- **Why escrow and fee_pool wallet types?** Platform fees and disputed funds need to be held somewhere accountable. Dedicated system wallets make the money flow visible in the ledger rather than hidden in application logic.
