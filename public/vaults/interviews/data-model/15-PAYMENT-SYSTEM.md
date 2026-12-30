# Data Model: Payment System (Stripe)

A payment system processes financial transactions between customers and merchants. The data model must guarantee correctness above all else: every cent must be accounted for via double-entry bookkeeping, every operation must be idempotent to handle retries safely, and the system must maintain a complete audit trail. Financial regulations (PCI-DSS, SOX) impose strict requirements on data handling, encryption, and retention.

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
      <svg viewBox="0 0 960 1228" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="15-payment-system-0-0-title 15-payment-system-0-0-desc">
        <title id="15-payment-system-0-0-title">High-Level Architecture</title>
        <desc id="15-payment-system-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Client App, Load Balancer, Payment API Service, PostgreSQL and 4 related components.</desc>
        <defs>
          <pattern id="15-payment-system-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="15-payment-system-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="15-payment-system-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="15-payment-system-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="15-payment-system-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#15-payment-system-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 460,140 V 176 H 464 V 244" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 456,308 V 336 Q 456,344 464,344 H 483 Q 491,344 491,352 V 428" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#15-payment-system-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 468,492 V 520 Q 468,528 476,528 H 656 Q 664,528 664,536 V 940 Q 664,948 656,948 H 562 Q 554,948 554,956 V 1080" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 495,492 V 536 Q 495,544 503,544 H 672 Q 680,544 680,552 V 956 Q 680,964 672,964 H 590 Q 582,964 582,972 V 1080" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 413,492 V 552 Q 413,560 405,560 H 393 Q 385,560 385,568 V 676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 335,676 V 584 Q 335,576 327,576 H 268 Q 260,576 260,568 V 368 Q 260,360 268,360 H 429 Q 437,360 437,368 V 428" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 523,492 V 584 Q 523,592 531,592 H 658 a 6,6 0 0,1 12,0 H 688 Q 696,592 696,600 V 972 Q 696,980 688,980 H 618 Q 610,980 610,988 V 1080" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-0-0-arrow)"/>
        <path class="dd-line-link" d="M 441,492 V 600 Q 441,608 449,608 H 560 Q 568,608 568,616 V 676" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#15-payment-system-0-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 572,740 V 772 Q 572,780 564,780 H 460 Q 452,780 452,788 V 848" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 433,912 V 988 Q 433,996 425,996 H 368 Q 360,996 360,1004 V 1080" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 479,912 V 1004 Q 479,1012 487,1012 H 518 Q 526,1012 526,1020 V 1080" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 456,308 V 336 Q 456,344 464,344 H 483 Q 491,344 491,352 V 428"/>
        <rect class="dd-mask" x="472" y="204" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="514" y="213" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PAYMENTINTENT</text>
        <rect class="dd-mask" x="672" y="732" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="722" y="741" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VALIDATE MERCHA…</text>
        <rect class="dd-mask" x="688" y="748" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="738" y="757" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">IDEMPOTENCY CHE…</text>
        <rect class="dd-mask" x="393" y="612" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="443" y="621" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AUTHORIZE / CAP…</text>
        <rect class="dd-mask" x="268" y="462" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="292" y="471" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RESULT</text>
        <rect class="dd-mask" x="704" y="780" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="754" y="789" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WRITE PAYMENT +…</text>
        <rect class="dd-mask" x="456" y="589" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="504" y="598" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ENQUEUE WEBHOOK</text>
        <rect class="dd-mask" x="441" y="948" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="475" y="957" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST EVENT</text>
        <rect class="dd-mask" x="487" y="968" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="537" y="977" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UPDATE DELIVERY…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client App">
          <rect class="dd-mask" x="384" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="384" y="76" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="392" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="408" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="460" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client App</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Load Balancer">
          <rect class="dd-mask" x="384" y="244" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="244" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="250" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="406" y="259" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="460" y="287" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Payment API Service">
          <rect class="dd-mask" x="376" y="428" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="376" y="428" width="176" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="384" y="434" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="398" y="443" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="464" y="471" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment API Service</text>
          <text class="dd-wm-accent" x="544" y="486" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Payment Processor, Redis Queue">
          <rect class="dd-mask" x="280" y="676" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="280" y="676" width="160" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="288" y="682" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="302" y="691" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="360" y="713" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Processor</text>
          <text class="dd-txt-muted" x="360" y="731" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stripe / Adyen</text>
          <rect class="dd-mask" x="492" y="676" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="492" y="676" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="500" y="682" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="518" y="691" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="568" y="719" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Queue</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Webhook Worker">
          <rect class="dd-mask" x="384" y="848" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="384" y="848" width="152" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="392" y="854" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="408" y="863" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="460" y="891" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Webhook Worker</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: PostgreSQL, Merchant Server">
          <rect class="dd-mask" x="488" y="1080" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="488" y="1080" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="496" y="1086" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="510" y="1095" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="564" y="1123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <rect class="dd-mask" x="284" y="1080" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="284" y="1080" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="292" y="1086" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="306" y="1095" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="360" y="1123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Merchant Server</text>
        </g>
        <line class="dd-rule" x1="40" y1="1176" x2="920" y2="1176" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1192" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1204" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1212" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1204" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1212" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1204" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1212" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="385" y="1204" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1212" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-store" x="505" y="1204" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="525" y="1212" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

## Table Responsibilities

| Table               | Purpose                                 | Storage                  | Key Characteristic                                         |
| ------------------- | --------------------------------------- | ------------------------ | ---------------------------------------------------------- |
| **merchants**       | Business accounts that receive payments | PostgreSQL               | Onboarding, KYC status, payout configuration               |
| **payment_methods** | Tokenized customer payment instruments  | PostgreSQL (encrypted)   | PCI-compliant token storage, never stores raw card numbers |
| **payments**        | Core transaction records                | PostgreSQL               | Idempotent, state-machine driven lifecycle                 |
| **ledger_entries**  | Double-entry bookkeeping log            | PostgreSQL (append-only) | Immutable audit trail, every debit has a matching credit   |
| **refunds**         | Partial or full reversal of payments    | PostgreSQL               | Linked to original payment, creates reverse ledger entries |
| **webhook_events**  | Asynchronous merchant notifications     | PostgreSQL + Redis queue | At-least-once delivery with retry backoff                  |

## Detailed Field Descriptions

### merchants

| Field           | Type                                                               | Description                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id              | BIGINT, PK                                                         | Unique merchant identifier.                                                                                                                                    |
| name            | VARCHAR(255), NOT NULL                                             | Business legal name. Used in payment receipts and regulatory filings.                                                                                          |
| email           | VARCHAR(255), UNIQUE                                               | Primary contact email. Used for payout notifications and account recovery.                                                                                     |
| country         | VARCHAR(2)                                                         | ISO country code. Determines applicable tax rules, currency restrictions, and regulatory requirements.                                                         |
| currency        | VARCHAR(3)                                                         | Default settlement currency (e.g., "USD", "EUR"). Payouts are converted to this currency.                                                                      |
| payout_schedule | VARCHAR(20)                                                        | How often the merchant receives payouts ("daily", "weekly", "monthly"). Drives the settlement batch job.                                                       |
| status          | ENUM('pending_verification', 'active', 'suspended', 'deactivated') | KYC/onboarding status. Only `active` merchants can process payments. Suspended merchants' funds are held until review completes.                               |
| api_key_hash    | VARCHAR(128)                                                       | Bcrypt hash of the merchant's API key. The raw key is shown once at creation and never stored. Hashing prevents key theft even if the database is compromised. |

**Why hash the API key instead of encrypting it?** Encryption is reversible; if the encryption key is compromised, all API keys are exposed. Hashing is one-way: we can verify an incoming API key by hashing it and comparing, but we can never recover the original. This follows the same principle as password storage.

### payment_methods

| Field       | Type                                   | Description                                                                                                                                                        |
| ----------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| id          | BIGINT, PK                             | Unique payment method identifier.                                                                                                                                  |
| customer_id | BIGINT, FK -> customers, INDEX         | Which customer owns this payment method. A customer can have multiple cards/bank accounts.                                                                         |
| type        | ENUM('card', 'bank_account', 'wallet') | Payment instrument type. Determines which processor flow to use (card networks vs ACH vs wallet APIs).                                                             |
| token       | VARCHAR(255), UNIQUE                   | Processor-generated token representing the payment method. Replaces the actual card number, enabling charges without handling raw card data (PCI scope reduction). |
| is_default  | BOOLEAN                                | Whether this is the customer's default payment method. Only one per customer should be true.                                                                       |
| last_four   | VARCHAR(4)                             | Last four digits of card/account. Safe to store (not considered sensitive data) and used for display ("Visa ending in 4242").                                      |
| brand       | VARCHAR(20)                            | Card network (Visa, Mastercard, Amex). Determines interchange fees and supported features.                                                                         |
| exp_month   | SMALLINT                               | Card expiration month. Used to proactively notify customers before their card expires, reducing failed payments.                                                   |
| exp_year    | SMALLINT                               | Card expiration year. Combined with exp_month for expiration checks.                                                                                               |

**Why tokenization instead of storing card numbers?** PCI-DSS compliance requires that any system storing card numbers undergoes annual audits costing $50K-$500K. By tokenizing via a PCI-compliant processor (Stripe, Adyen), the card number never touches our database, dramatically reducing compliance scope and cost.

### payments

| Field           | Type                                                                                               | Description                                                                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id              | BIGINT, PK                                                                                         | Unique payment identifier.                                                                                                                                                 |
| merchant_id     | BIGINT, FK -> merchants, INDEX                                                                     | Which merchant receives this payment. Indexed for merchant dashboard queries.                                                                                              |
| customer_id     | BIGINT, FK -> customers, INDEX                                                                     | Which customer is paying. Indexed for customer transaction history.                                                                                                        |
| amount          | BIGINT, NOT NULL                                                                                   | Payment amount in the smallest currency unit (cents for USD, yen for JPY). Using integers avoids floating-point rounding errors that would cause accounting discrepancies. |
| currency        | VARCHAR(3), NOT NULL                                                                               | ISO currency code. Stored per-payment because a merchant may accept multiple currencies.                                                                                   |
| status          | ENUM('pending', 'authorized', 'captured', 'refunded', 'partially_refunded', 'failed', 'cancelled') | Payment lifecycle state. Each transition is validated by a state machine (e.g., only `authorized` can transition to `captured`).                                           |
| idempotency_key | VARCHAR(64), UNIQUE                                                                                | Client-provided key to prevent duplicate charges. If a network timeout causes a retry, the same idempotency_key ensures the payment is processed only once.                |
| processor_id    | VARCHAR(255)                                                                                       | Transaction ID from the external payment processor. Used for reconciliation and dispute resolution.                                                                        |
| amount_captured | BIGINT, DEFAULT 0                                                                                  | How much has been captured (may be less than authorized amount for partial captures).                                                                                      |
| amount_refunded | BIGINT, DEFAULT 0                                                                                  | How much has been refunded. Constraint: `amount_refunded <= amount_captured`.                                                                                              |

**Why store amounts as integers (cents)?** Floating-point arithmetic is inherently imprecise: `0.1 + 0.2 = 0.30000000000000004` in most languages. In a payment system, a rounding error of even one cent across millions of transactions creates real financial discrepancies. Integer arithmetic in the smallest currency unit is exact.

**Why `idempotency_key`?** Network failures are common. If a client sends a payment request and the response is lost, the client retries. Without idempotency, the customer would be charged twice. The unique idempotency_key ensures the second request returns the result of the first without re-processing.

### ledger_entries

| Field         | Type                          | Description                                                                                                                                               |
| ------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id            | BIGINT, PK                    | Unique ledger entry identifier.                                                                                                                           |
| payment_id    | BIGINT, FK -> payments, INDEX | Which payment this entry relates to. A single payment generates multiple balanced ledger entries (`SUM(debit) == SUM(credit)`).                           |
| account_id    | VARCHAR(64), INDEX            | FK -> `accounts.account_id` (e.g., `processor_clearing_asset`, `merchant_payable`, `platform_fee_revenue`). Indexed for per-account statement queries.    |
| entry_type    | ENUM('debit', 'credit')       | Accounting leg direction. Asset accounts increase on `debit`; liability/revenue accounts (`merchant_payable`, `platform_fee_revenue`) increase on `credit`.|
| amount        | BIGINT, NOT NULL              | Entry amount in smallest currency unit (cents). Always positive (`CHECK (amount > 0)`); `entry_type` determines sign.                                     |
| balance_after | BIGINT                        | Account's running balance after this entry, computed while holding a row lock on the parent `accounts` row.                                               |
| created_at    | TIMESTAMP, NOT NULL           | Immutable append timestamp: `ledger_entries` rows are never updated or deleted; reversals append new offsetting entries.                                  |

**Why double-entry bookkeeping?** Single-entry systems ("add to merchant balance") can silently create or destroy money if one update fails or fee rounding drifts. Double-entry enforces that every transaction's debits equal its credits (`DEBIT processor_clearing_asset $100.00` == `CREDIT merchant_payable $96.80` + `CREDIT platform_fee_revenue $3.20`). If `SUM(debits) != SUM(credits)` across the ledger, reconciliation detects the discrepancy immediately.

**Why lock the parent `accounts` row (`SELECT ... FOR UPDATE`) when computing `balance_after`?** Computing `balance_after` by locking the "latest `ledger_entries` row" has two fatal concurrency flaws: an account with zero prior entries has no row to lock, and `FOR UPDATE` on an existing immutable row does not block a concurrent transaction from inserting another row derived from the same `balance_after`. Instead, the transaction acquires row-level locks on the parent `accounts` rows in deterministic lexicographical `account_id` order (`SELECT account_id, current_balance FROM accounts WHERE account_id IN (...) ORDER BY account_id FOR UPDATE` to prevent deadlocks), updates `current_balance`, and inserts the `ledger_entries` rows with exact `balance_after` values in one ACID transaction.

```html preview title="Interactive Double-Entry Payment Ledger (DEBIT == CREDIT) & Partial Refund Explorer"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --panel-alt: #f1f5f9;
    --ink: #0f172a; --muted: #475569; --border: #cbd5e1;
    --accent: var(--docs-accent, #2563eb);
    --good: #059669; --warn: #d97706; --bad: #dc2626;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
      --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
      --good: #3fb950; --warn: #d29922; --bad: #f85149;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
    --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
    --good: #3fb950; --warn: #d29922; --bad: #f85149;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto; overflow-x: hidden;
    background: var(--bg); color: var(--ink);
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    font-size: 12.5px; line-height: 1.4;
  }
  .wrap { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .topbar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 8px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px;
  }
  .meta-group { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .chip {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 3px 8px; border-radius: 999px; font-size: 11.5px; font-weight: 600;
    background: var(--panel-alt); border: 1px solid var(--border);
    font-variant-numeric: tabular-nums;
  }
  .chip.good { color: var(--good); border-color: color-mix(in srgb, var(--good) 40%, var(--border)); }
  .chip.warn { color: var(--warn); border-color: color-mix(in srgb, var(--warn) 40%, var(--border)); }
  .controls { display: flex; flex-wrap: wrap; gap: 6px; }
  button {
    appearance: none; border: 1px solid var(--border); background: var(--panel);
    color: var(--ink); padding: 6px 10px; border-radius: 6px; font-size: 11.5px;
    font-weight: 600; cursor: pointer; transition: border-color 0.15s, background 0.15s;
    font-variant-numeric: tabular-nums;
  }
  button.primary {
    background: var(--accent); color: #fff; border-color: var(--accent);
  }
  button:hover:not(:disabled) { border-color: var(--accent); }
  button:disabled { opacity: 0.45; cursor: not-allowed; }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
    gap: 10px; align-items: stretch;
  }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 8px;
  }
  .card-title {
    font-size: 11px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 0.04em; color: var(--muted);
    display: flex; justify-content: space-between; align-items: center;
  }
  .sql-banner {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px; padding: 6px 8px; border-radius: 6px;
    background: var(--panel-alt); border-left: 3px solid var(--accent);
    color: var(--ink); font-variant-numeric: tabular-nums;
  }
  .sql-banner.warn { border-left-color: var(--warn); }
  .sql-banner.bad { border-left-color: var(--bad); }
  table { width: 100%; border-collapse: collapse; font-size: 11.2px; font-variant-numeric: tabular-nums; }
  th {
    text-align: left; padding: 5px 6px; color: var(--muted); font-weight: 600;
    border-bottom: 1px solid var(--border); font-size: 10.5px;
  }
  td { padding: 4.5px 6px; border-bottom: 1px solid color-mix(in srgb, var(--border) 55%, transparent); }
  tr.new-row td { background: color-mix(in srgb, var(--accent) 10%, transparent); }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .num { text-align: right; }
  .tag-dr { color: var(--accent); font-weight: 700; }
  .tag-cr { color: var(--good); font-weight: 700; }
  .empty-note { color: var(--muted); font-style: italic; padding: 18px 8px; text-align: center; }
</style>
</head>
<body>
<div class="wrap">
  <div class="topbar">
    <div class="meta-group">
      <span class="chip mono" id="payState">payment#1042: pending</span>
      <span class="chip mono" id="capRef">captured: $0.00 | refunded: $0.00</span>
      <span class="chip mono" id="idemChip">idem_key: pay_1042_v1 (hits: 0)</span>
    </div>
    <span class="chip good mono" id="invariantBadge">∑DEBIT $0.00 == ∑CREDIT $0.00 (Δ 0¢ PASS)</span>
  </div>

  <div class="controls">
    <button class="primary" id="btnAuth">Authorize $100</button>
    <button id="btnCapture" disabled>Capture $100 (2.9% + $0.30 fee)</button>
    <button id="btnRefund" disabled>Partial Refund $40</button>
    <button id="btnRetry">Duplicate Idempotency-Key Retry</button>
    <button id="btnReset">Reset</button>
  </div>

  <div class="grid">
    <div class="card">
      <div class="card-title">
        <span>ACID Row-Locked Accounts (SELECT ... FOR UPDATE)</span>
        <span class="mono" id="lockOrder">lock order: lexicographical</span>
      </div>
      <svg id="flowSvg" viewBox="0 0 460 228" width="100%" height="auto" role="img" aria-label="Double-entry account balances and money flow diagram">
        <defs>
          <marker id="arrAccent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
          </marker>
          <marker id="arrWarn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--warn)" />
          </marker>
        </defs>
        <!-- Transaction Lock Frame -->
        <rect x="6" y="6" width="448" height="216" rx="8" fill="var(--panel-alt)" stroke="var(--border)" stroke-dasharray="4 3" />
        <text x="16" y="23" font-size="10" font-family="ui-monospace, monospace" fill="var(--muted)">BEGIN; SELECT * FROM accounts WHERE account_id IN (...) ORDER BY account_id FOR UPDATE;</text>

        <!-- Left Box: Processor Clearing Asset -->
        <rect id="boxClearing" x="18" y="42" width="174" height="148" rx="7" fill="var(--panel)" stroke="var(--border)" stroke-width="1.5" />
        <text x="28" y="60" font-size="10" font-weight="700" fill="var(--muted)">ASSET (DEBIT-NORMAL)</text>
        <text x="28" y="76" font-size="11" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">processor_clearing_asset</text>
        <line x1="28" y1="86" x2="182" y2="86" stroke="var(--border)" />
        <text x="28" y="106" font-size="10.5" fill="var(--muted)">Auth Hold (off-ledger):</text>
        <text id="svgHold" x="180" y="106" text-anchor="end" font-size="11" font-weight="700" font-family="ui-monospace, monospace" fill="var(--warn)">$0.00</text>
        <text x="28" y="132" font-size="10.5" fill="var(--muted)">Settled Asset Balance:</text>
        <text id="svgClearingBal" x="180" y="156" text-anchor="end" font-size="18" font-weight="800" font-family="ui-monospace, monospace" fill="var(--ink)">$0.00</text>
        <text id="svgClearingCents" x="180" y="174" text-anchor="end" font-size="10" font-family="ui-monospace, monospace" fill="var(--muted)">0 cents</text>

        <!-- Flow Arrows -->
        <path id="edgeMerchant" d="M 194 92 C 230 92, 232 76, 266 76" fill="none" stroke="var(--border)" stroke-width="2" />
        <text id="lblMerchant" x="230" y="70" text-anchor="middle" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--muted)">net 96.8%</text>

        <path id="edgeFee" d="M 194 142 C 230 142, 232 166, 266 166" fill="none" stroke="var(--border)" stroke-width="2" />
        <text id="lblFee" x="230" y="178" text-anchor="middle" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--muted)">2.9% + 30¢</text>

        <!-- Right Top: Merchant Payable -->
        <rect id="boxMerchant" x="270" y="38" width="172" height="76" rx="7" fill="var(--panel)" stroke="var(--border)" stroke-width="1.5" />
        <text x="280" y="54" font-size="9.5" font-weight="700" fill="var(--muted)">LIABILITY (CREDIT-NORMAL)</text>
        <text x="280" y="69" font-size="11" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">merchant_payable</text>
        <text id="svgMerchantBal" x="432" y="94" text-anchor="end" font-size="15" font-weight="800" font-family="ui-monospace, monospace" fill="var(--good)">$0.00</text>
        <text id="svgMerchantCents" x="432" y="107" text-anchor="end" font-size="9.5" font-family="ui-monospace, monospace" fill="var(--muted)">0 cents</text>

        <!-- Right Bottom: Platform Fee Revenue -->
        <rect id="boxFee" x="270" y="124" width="172" height="76" rx="7" fill="var(--panel)" stroke="var(--border)" stroke-width="1.5" />
        <text x="280" y="140" font-size="9.5" font-weight="700" fill="var(--muted)">REVENUE (CREDIT-NORMAL)</text>
        <text x="280" y="155" font-size="11" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">platform_fee_revenue</text>
        <text id="svgFeeBal" x="432" y="180" text-anchor="end" font-size="15" font-weight="800" font-family="ui-monospace, monospace" fill="var(--good)">$0.00</text>
        <text id="svgFeeCents" x="432" y="193" text-anchor="end" font-size="9.5" font-family="ui-monospace, monospace" fill="var(--muted)">0 cents</text>

        <text x="16" y="213" font-size="10" font-family="ui-monospace, monospace" fill="var(--muted)">Accounting Identity: Asset (Clearing) == Liability (Merchant) + Revenue (Platform Fee)</text>
      </svg>
      <div class="sql-banner" id="sqlLog">Ready: click "Authorize $100" to place a card network hold (status = pending → authorized).</div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>Immutable ledger_entries (Append-Only)</span>
        <span class="mono" id="entryCount">0 rows</span>
      </div>
      <table>
        <thead>
          <tr>
            <th>id</th>
            <th>account_id</th>
            <th>type</th>
            <th class="num">amount</th>
            <th class="num">balance_after</th>
          </tr>
        </thead>
        <tbody id="ledgerBody">
          <tr><td colspan="5" class="empty-note">No ledger_entries written yet. Authorization only places an off-ledger processor hold; settlement entries append at Capture.</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</div>

<script>
(function () {
  var state = {};
  function resetState() {
    state = {
      status: 'pending',
      holdCents: 0,
      capturedCents: 0,
      refundedCents: 0,
      idemKey: 'pay_1042_v1',
      idemHits: 0,
      nextId: 501,
      accounts: {
        merchant_payable: 0,
        platform_fee_revenue: 0,
        processor_clearing_asset: 0
      },
      entries: [],
      highlightBatch: -1,
      batchSeq: 0,
      flowMode: 'none'
    };
  }

  function fmtUsd(cents) {
    var sign = cents < 0 ? '-' : '';
    var abs = Math.abs(cents);
    return sign + '$' + (abs / 100).toFixed(2);
  }

  function setBanner(msg, tone) {
    var el = document.getElementById('sqlLog');
    el.textContent = msg;
    el.className = 'sql-banner' + (tone ? ' ' + tone : '');
  }

  function appendBalancedBatch(legs, activeKey) {
    state.batchSeq += 1;
    var b = state.batchSeq;
    legs.forEach(function (leg) {
      var acct = leg.account;
      var delta = 0;
      if (acct === 'processor_clearing_asset') {
        delta = leg.type === 'debit' ? leg.amount : -leg.amount;
      } else {
        delta = leg.type === 'credit' ? leg.amount : -leg.amount;
      }
      state.accounts[acct] += delta;
      state.entries.push({
        id: state.nextId++,
        account: acct,
        type: leg.type,
        amount: leg.amount,
        balanceAfter: state.accounts[acct],
        batch: b
      });
    });
    state.highlightBatch = b;
    state.idemKey = activeKey;
  }

  function render() {
    document.getElementById('payState').textContent = 'payment#1042: ' + state.status;
    document.getElementById('capRef').textContent =
      'captured: ' + fmtUsd(state.capturedCents) + ' | refunded: ' + fmtUsd(state.refundedCents);
    document.getElementById('idemChip').textContent =
      'idem_key: ' + state.idemKey + ' (retries blocked: ' + state.idemHits + ')';

    var sumDebit = 0, sumCredit = 0;
    state.entries.forEach(function (e) {
      if (e.type === 'debit') sumDebit += e.amount;
      else sumCredit += e.amount;
    });
    var diff = sumDebit - sumCredit;
    var inv = document.getElementById('invariantBadge');
    inv.textContent = '∑DEBIT ' + fmtUsd(sumDebit) + ' == ∑CREDIT ' + fmtUsd(sumCredit) +
      ' (Δ ' + diff + '¢ ' + (diff === 0 ? 'PASS' : 'FAIL') + ')';

    document.getElementById('svgHold').textContent = fmtUsd(state.holdCents);
    document.getElementById('svgClearingBal').textContent = fmtUsd(state.accounts.processor_clearing_asset);
    document.getElementById('svgClearingCents').textContent = state.accounts.processor_clearing_asset + ' cents';
    document.getElementById('svgMerchantBal').textContent = fmtUsd(state.accounts.merchant_payable);
    document.getElementById('svgMerchantCents').textContent = state.accounts.merchant_payable + ' cents';
    document.getElementById('svgFeeBal').textContent = fmtUsd(state.accounts.platform_fee_revenue);
    document.getElementById('svgFeeCents').textContent = state.accounts.platform_fee_revenue + ' cents';

    var edgeM = document.getElementById('edgeMerchant');
    var edgeF = document.getElementById('edgeFee');
    var lblM = document.getElementById('lblMerchant');
    var lblF = document.getElementById('lblFee');
    if (state.flowMode === 'capture') {
      edgeM.setAttribute('d', 'M 194 92 C 230 92, 232 76, 266 76');
      edgeM.setAttribute('stroke', 'var(--accent)');
      edgeM.setAttribute('marker-end', 'url(#arrAccent)');
      edgeF.setAttribute('d', 'M 194 142 C 230 142, 232 166, 266 166');
      edgeF.setAttribute('stroke', 'var(--accent)');
      edgeF.setAttribute('marker-end', 'url(#arrAccent)');
      lblM.textContent = '+9680¢ CR';
      lblF.textContent = '+320¢ CR';
    } else if (state.flowMode === 'refund') {
      edgeM.setAttribute('d', 'M 266 76 C 232 76, 230 92, 196 92');
      edgeM.setAttribute('stroke', 'var(--warn)');
      edgeM.setAttribute('marker-end', 'url(#arrWarn)');
      edgeF.setAttribute('d', 'M 266 166 C 232 166, 230 142, 196 142');
      edgeF.setAttribute('stroke', 'var(--warn)');
      edgeF.setAttribute('marker-end', 'url(#arrWarn)');
      lblM.textContent = '-3884¢ DR';
      lblF.textContent = '-116¢ DR';
    } else {
      edgeM.setAttribute('stroke', 'var(--border)');
      edgeM.removeAttribute('marker-end');
      edgeF.setAttribute('stroke', 'var(--border)');
      edgeF.removeAttribute('marker-end');
      lblM.textContent = 'net 96.8%';
      lblF.textContent = '2.9% + 30¢';
    }

    document.getElementById('btnAuth').disabled = state.status !== 'pending';
    document.getElementById('btnCapture').disabled = state.status !== 'authorized';
    document.getElementById('btnRefund').disabled =
      (state.status !== 'captured' && state.status !== 'partially_refunded');

    document.getElementById('entryCount').textContent = state.entries.length + ' rows';
    var tbody = document.getElementById('ledgerBody');
    if (state.entries.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-note">' +
        (state.status === 'authorized'
          ? 'Authorized $100.00 hold at processor — 0 ledger rows until Capture settles funds.'
          : 'No ledger_entries written yet. Click Authorize $100 to begin.') +
        '</td></tr>';
    } else {
      tbody.innerHTML = state.entries.map(function (e) {
        var cls = e.batch === state.highlightBatch ? ' class="new-row"' : '';
        var tCls = e.type === 'debit' ? 'tag-dr' : 'tag-cr';
        return '<tr' + cls + '>' +
          '<td class="mono">#' + e.id + '</td>' +
          '<td class="mono">' + e.account + '</td>' +
          '<td class="mono ' + tCls + '">' + e.type.toUpperCase() + '</td>' +
          '<td class="mono num">' + e.amount + '¢</td>' +
          '<td class="mono num">' + e.balanceAfter + '¢</td>' +
          '</tr>';
      }).join('');
    }
  }

  document.getElementById('btnAuth').addEventListener('click', function () {
    state.status = 'authorized';
    state.holdCents = 10000;
    state.idemKey = 'auth_1042_v1';
    state.flowMode = 'none';
    setBanner('UPDATE payments SET status = \'authorized\', processor_id = \'ch_99a\' WHERE id = 1042; -- $100 hold placed, 0 ledger rows.');
    render();
  });

  document.getElementById('btnCapture').addEventListener('click', function () {
    state.status = 'captured';
    state.holdCents = 0;
    state.capturedCents = 10000;
    state.flowMode = 'capture';
    appendBalancedBatch([
      { account: 'processor_clearing_asset', type: 'debit', amount: 10000 },
      { account: 'merchant_payable', type: 'credit', amount: 9680 },
      { account: 'platform_fee_revenue', type: 'credit', amount: 320 }
    ], 'cap_1042_v1');
    setBanner('Locked accounts [merchant_payable, platform_fee_revenue, processor_clearing_asset] FOR UPDATE → appended 3 balanced rows (10000¢ DR == 9680¢ + 320¢ CR).');
    render();
  });

  document.getElementById('btnRefund').addEventListener('click', function () {
    if (state.refundedCents + 4000 > state.capturedCents) {
      setBanner('REJECTED by CHECK (amount_refunded <= amount_captured): ' + (state.refundedCents + 4000) + '¢ > 10000¢ captured! Ledger untouched.', 'bad');
      return;
    }
    var n = (state.refundedCents / 4000) + 1;
    state.refundedCents += 4000;
    state.status = state.refundedCents === state.capturedCents ? 'refunded' : 'partially_refunded';
    state.flowMode = 'refund';
    appendBalancedBatch([
      { account: 'merchant_payable', type: 'debit', amount: 3884 },
      { account: 'platform_fee_revenue', type: 'debit', amount: 116 },
      { account: 'processor_clearing_asset', type: 'credit', amount: 4000 }
    ], 'ref_1042_part' + n);
    setBanner('Partial Refund #' + n + ' ($40.00): appended 3 reverse rows (3884¢ DR merchant + 116¢ DR variable 2.9% fee == 4000¢ CR clearing). Fixed 30¢ processor fee retained.');
    render();
  });

  document.getElementById('btnRetry').addEventListener('click', function () {
    state.idemHits += 1;
    state.highlightBatch = -1;
    setBanner('UNIQUE (idempotency_key = \'' + state.idemKey + '\') HIT! Returned cached HTTP 200 payload — 0 duplicate charges, 0 new ledger_entries.', 'warn');
    render();
  });

  document.getElementById('btnReset').addEventListener('click', function () {
    resetState();
    setBanner('Reset complete. Click "Authorize $100" to step through auth → capture → partial refund → idempotency retry.');
    render();
  });

  resetState();
  render();
})();
</script>
</body>
</html>
```

### refunds

| Field        | Type                                                 | Description                                                                                                                               |
| ------------ | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| id           | BIGINT, PK                                           | Unique refund identifier.                                                                                                                 |
| payment_id   | BIGINT, FK -> payments, INDEX                        | Which payment is being refunded. A payment can have multiple partial refunds as long as total refunded <= amount captured.                |
| amount       | BIGINT, NOT NULL                                     | Refund amount in smallest currency unit. Can be less than the original payment amount (partial refund).                                   |
| status       | ENUM('pending', 'processing', 'succeeded', 'failed') | Refund lifecycle state. Refunds to cards take 5-10 business days; the status tracks this asynchronous process.                            |
| reason       | VARCHAR(255)                                         | Why the refund was issued (e.g., "customer_request", "duplicate", "fraudulent"). Used for fraud analysis and merchant dispute resolution. |
| processor_id | VARCHAR(255)                                         | Refund transaction ID from the payment processor. Used for reconciliation.                                                                |

**Why a separate refunds table instead of negative payments?** Refunds have their own lifecycle (pending -> processing -> succeeded), different from payments. They also need to reference the original payment for validation (total refunds cannot exceed captured amount). A separate table makes this relationship explicit and the state machine independent.

### webhook_events

| Field         | Type                              | Description                                                                                                                    |
| ------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| id            | BIGINT, PK                        | Unique event identifier.                                                                                                       |
| merchant_id   | BIGINT, FK -> merchants, INDEX    | Which merchant should receive this webhook.                                                                                    |
| event_type    | VARCHAR(100), INDEX               | Event category (e.g., "payment.captured", "refund.succeeded", "dispute.created"). Merchants subscribe to specific event types. |
| payload_json  | JSONB                             | Full event payload. JSONB for flexibility since different event types have different payloads.                                 |
| status        | ENUM('pending', 'sent', 'failed') | Delivery status. `failed` means all retry attempts exhausted.                                                                  |
| attempts      | INT, DEFAULT 0                    | Number of delivery attempts. Used with exponential backoff (retry at 1min, 5min, 30min, 2hr, 24hr).                            |
| next_retry_at | TIMESTAMP, NULLABLE               | When to retry delivery. Null if status is `sent` or if max retries exceeded. Indexed for the retry worker to find due events.  |

**Why at-least-once delivery with retries?** Merchants depend on webhooks to update their systems (e.g., ship an order after payment.captured). If a webhook fails due to a temporary network issue, the merchant would miss the notification. Retries with exponential backoff ensure delivery while avoiding overwhelming a struggling merchant server.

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
      <svg viewBox="0 0 960 900" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="15-payment-system-1-1-title 15-payment-system-1-1-desc">
        <title id="15-payment-system-1-1-title">ER Diagram</title>
        <desc id="15-payment-system-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across merchants, payments, webhook_events, ledger_entries and 3 related components.</desc>
        <defs>
          <pattern id="15-payment-system-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="15-payment-system-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="15-payment-system-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="15-payment-system-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="15-payment-system-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#15-payment-system-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 334,252 V 264 Q 334,272 326,272 H 256 Q 248,272 248,280 V 348" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#15-payment-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 394,252 V 280 Q 394,288 402,288 H 472 Q 480,288 480,296 V 356" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#15-payment-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 218,552 V 564 Q 218,572 226,572 H 356 Q 364,572 364,580 V 632" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#15-payment-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 278,552 V 580 Q 278,588 286,588 H 358 a 6,6 0 0,1 12,0 H 588 Q 596,588 596,596 V 640" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#15-payment-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 600,180 V 296 Q 600,304 608,304 H 704 Q 712,304 712,312 V 348" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#15-payment-system-1-1-arrow)"/>
        <rect class="dd-mask" x="243" y="279" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="291" y="288" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE MERCHANT…</text>
        <rect class="dd-mask" x="389" y="269" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="437" y="278" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE MERCHANT…</text>
        <rect class="dd-mask" x="241" y="579" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="291" y="588" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE PAYMENT C…</text>
        <rect class="dd-mask" x="387" y="569" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="437" y="578" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE PAYMENT C…</text>
        <rect class="dd-mask" x="608" y="236" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="656" y="245" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE CUSTOMER…</text>
        <rect class="dd-mask" x="268" y="48" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="268" y="48" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="268" y1="92" x2="460" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="280" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="280" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">merchants</text>
        <text class="dd-txt-ink" x="280" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT id PK</text>
        <text class="dd-txt-ink" x="280" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="280" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR email UK</text>
        <text class="dd-txt-ink" x="280" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR country</text>
        <text class="dd-txt-ink" x="280" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR currency</text>
        <text class="dd-txt-ink" x="280" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR payout_schedule</text>
        <text class="dd-txt-ink" x="280" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="280" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="152" y="348" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="152" y="348" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="152" y1="392" x2="344" y2="392" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="164" y="363" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="164" y="382" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">payments</text>
        <text class="dd-txt-ink" x="164" y="408" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT id PK</text>
        <text class="dd-txt-ink" x="164" y="426" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT merchant_id FK</text>
        <text class="dd-txt-ink" x="164" y="444" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT customer_id FK</text>
        <text class="dd-txt-ink" x="164" y="462" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT amount</text>
        <text class="dd-txt-ink" x="164" y="480" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR currency</text>
        <text class="dd-txt-ink" x="164" y="498" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="164" y="516" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR idempotency_key UK</text>
        <text class="dd-txt-ink" x="164" y="534" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="384" y="356" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="384" y="356" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="384" y1="400" x2="576" y2="400" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="396" y="371" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="396" y="390" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">webhook_events</text>
        <text class="dd-txt-ink" x="396" y="416" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT id PK</text>
        <text class="dd-txt-ink" x="396" y="434" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT merchant_id FK</text>
        <text class="dd-txt-ink" x="396" y="452" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR event_type</text>
        <text class="dd-txt-ink" x="396" y="470" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB payload_json</text>
        <text class="dd-txt-ink" x="396" y="488" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="396" y="506" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT attempts</text>
        <text class="dd-txt-ink" x="396" y="524" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP next_retry_at</text>
        <rect class="dd-mask" x="268" y="632" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="268" y="632" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="268" y1="676" x2="460" y2="676" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="280" y="647" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="280" y="666" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">ledger_entries</text>
        <text class="dd-txt-ink" x="280" y="692" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT id PK</text>
        <text class="dd-txt-ink" x="280" y="710" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT payment_id FK</text>
        <text class="dd-txt-ink" x="280" y="728" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR account_id</text>
        <text class="dd-txt-ink" x="280" y="746" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM entry_type</text>
        <text class="dd-txt-ink" x="280" y="764" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT amount</text>
        <text class="dd-txt-ink" x="280" y="782" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT balance_after</text>
        <text class="dd-txt-ink" x="280" y="800" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP created_at</text>
        <rect class="dd-mask" x="500" y="640" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="500" y="640" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="500" y1="684" x2="692" y2="684" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="512" y="655" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="512" y="674" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">refunds</text>
        <text class="dd-txt-ink" x="512" y="700" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT id PK</text>
        <text class="dd-txt-ink" x="512" y="718" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT payment_id FK</text>
        <text class="dd-txt-ink" x="512" y="736" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT amount</text>
        <text class="dd-txt-ink" x="512" y="754" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="512" y="772" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR reason</text>
        <text class="dd-txt-ink" x="512" y="790" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR processor_id</text>
        <rect class="dd-mask" x="500" y="120" width="192" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="500" y="120" width="192" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="500" y1="164" x2="692" y2="164" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="512" y="135" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="512" y="154" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">customers</text>
        <rect class="dd-mask" x="616" y="348" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="616" y="348" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="616" y1="392" x2="808" y2="392" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="628" y="363" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="628" y="382" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">payment_methods</text>
        <text class="dd-txt-ink" x="628" y="408" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT id PK</text>
        <text class="dd-txt-ink" x="628" y="426" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT customer_id FK</text>
        <text class="dd-txt-ink" x="628" y="444" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM type</text>
        <text class="dd-txt-ink" x="628" y="462" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR token UK</text>
        <text class="dd-txt-ink" x="628" y="480" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN is_default</text>
        <text class="dd-txt-ink" x="628" y="498" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR last_four</text>
        <text class="dd-txt-ink" x="628" y="516" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR brand</text>
        <text class="dd-txt-ink" x="628" y="534" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <line class="dd-rule" x1="40" y1="848" x2="920" y2="848" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="864" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="874" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="882" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="874" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="882" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```


## Data Flow

### Processing a Payment (Write Path)

```html preview title="Processing a Payment (Write Path)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Processing a Payment (Write Path)</title>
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
    <h1>Processing a Payment (Write Path)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1508" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="15-payment-system-2-2-title 15-payment-system-2-2-desc">
        <title id="15-payment-system-2-2-title">Processing a Payment (Write Path)</title>
        <desc id="15-payment-system-2-2-desc">Architecture diagram for Processing a Payment (Write Path) illustrating relationships across Client creates PaymentIntent with idempotency_key, Duplicate idempotency_key?, Return existing payment result, Validate merchan</desc>
        <defs>
          <pattern id="15-payment-system-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="15-payment-system-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="15-payment-system-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="15-payment-system-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="15-payment-system-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#15-payment-system-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 482,124 V 141 Q 482,144 479,144 H 479 Q 476,144 476,147 V 188" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#15-payment-system-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 457,256 V 268 Q 457,276 449,276 H 382 Q 374,276 374,284 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 503,256 V 284 Q 503,292 511,292 H 596 Q 604,292 604,300 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 608,392 V 404 Q 608,412 600,412 H 494 Q 486,412 486,420 V 456" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 470,516 V 528 Q 470,536 478,536 H 482 Q 490,536 490,544 V 580" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 466,636 V 653 Q 466,656 469,656 H 470 Q 473,656 473,659 V 700" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 461,764 V 776 Q 461,784 453,784 H 354 Q 346,784 346,792 V 844" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 507,764 V 792 Q 507,800 515,800 H 588 Q 596,800 596,808 V 844" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 600,904 V 916 Q 600,924 592,924 H 488 Q 480,924 480,932 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1028 V 1092" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1180 V 1244" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1304 V 1324 H 478 V 1368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-2-2-arrow)"/>
        <path data-motion-item data-step="1" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 482,124 V 141 Q 482,144 479,144 H 479 Q 476,144 476,147 V 188"/>
        <rect class="dd-mask" x="400" y="283" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="416" y="292" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="542" y="273" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="554" y="282" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="392" y="791" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="404" y="800" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="536" y="781" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="552" y="790" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client creates PaymentIntent, Duplicate">
          <rect class="dd-mask" x="408" y="48" width="148" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="408" y="48" width="148" height="76" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="75" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client creates</text>
          <text class="dd-txt-ink" x="482" y="90" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PaymentIntent</text>
          <text class="dd-txt-muted" x="482" y="108" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with idempotency_key</text>
          <rect class="dd-mask" x="404" y="188" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="188" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="194" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="432" y="203" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="225" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Duplicate</text>
          <text class="dd-txt-muted" x="480" y="243" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">idempotency_key?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Return existing payment result, Validate merchant &amp; payment_method">
          <rect class="dd-mask" x="272" y="336" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="336" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="374" y="361" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return existing payment</text>
          <text class="dd-txt-ink" x="374" y="376" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">result</text>
          <rect class="dd-mask" x="516" y="336" width="176" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="336" width="176" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="604" y="361" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Validate merchant &amp;</text>
          <text class="dd-txt-ink" x="604" y="376" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">payment_method</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: INSERT payment, Send authorization to processor">
          <rect class="dd-mask" x="408" y="456" width="140" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="408" y="456" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="482" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INSERT payment</text>
          <text class="dd-txt-muted" x="478" y="500" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status = pending</text>
          <rect class="dd-mask" x="384" y="580" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="384" y="580" width="188" height="56" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="478" y="605" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Send authorization to</text>
          <text class="dd-txt-ink" x="478" y="620" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">processor</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Approved?">
          <rect class="dd-mask" x="404" y="700" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="700" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="706" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="432" y="715" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="743" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Approved?</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Update status = failed, Update status = authorized">
          <rect class="dd-mask" x="248" y="844" width="196" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="248" y="844" width="196" height="60" rx="20" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="346" y="870" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update status = failed</text>
          <text class="dd-txt-muted" x="346" y="888" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Fire webhook</text>
          <rect class="dd-mask" x="484" y="844" width="224" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="484" y="844" width="224" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="596" y="870" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update status = authorized</text>
          <text class="dd-txt-muted" x="596" y="888" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Store processor_id</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Capture payment, Lock parent accounts FOR UPDATE">
          <rect class="dd-mask" x="408" y="968" width="144" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="408" y="968" width="144" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="994" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Capture payment</text>
          <text class="dd-txt-muted" x="480" y="1012" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status = captured</text>
          <rect class="dd-mask" x="364" y="1092" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="1092" width="232" height="88" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1118" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Lock parent accounts FOR</text>
          <text class="dd-txt-ink" x="480" y="1133" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">UPDATE</text>
          <text class="dd-txt-muted" x="480" y="1151" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Insert balanced ledger_entries: ·</text>
          <text class="dd-txt-muted" x="480" y="1164" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">DEBIT processor_clearing_asset · CRE…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Fire webhook">
          <rect class="dd-mask" x="412" y="1244" width="136" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="412" y="1244" width="136" height="60" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1270" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fire webhook</text>
          <text class="dd-txt-muted" x="480" y="1288" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">payment.captured</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Merchant fulfills order">
          <rect class="dd-mask" x="376" y="1368" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1368" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="1400" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Merchant fulfills order</text>
        </g>
        <line class="dd-rule" x1="40" y1="1456" x2="920" y2="1456" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1472" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1484" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="1484" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="1484" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="1492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="385" y="1484" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="405" y="1492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-external" x="515" y="1484" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="535" y="1492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

### Processing a Refund

```html preview title="Processing a Refund"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Processing a Refund</title>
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
    <h1>Processing a Refund</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1120" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="15-payment-system-3-3-title 15-payment-system-3-3-desc">
        <title id="15-payment-system-3-3-title">Processing a Refund</title>
        <desc id="15-payment-system-3-3-desc">Architecture diagram for Processing a Refund illustrating relationships across Merchant requests refund payment_id + amount, payment.status = captured AND refund within limit?, Reject request, INSERT refund status = pend</desc>
        <defs>
          <pattern id="15-payment-system-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="15-payment-system-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="15-payment-system-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="15-payment-system-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="15-payment-system-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#15-payment-system-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 482,108 V 125 Q 482,128 479,128 H 479 Q 476,128 476,131 V 172" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#15-payment-system-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 446,240 V 252 Q 446,260 438,260 H 398 Q 390,260 390,268 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 514,240 V 268 Q 514,276 522,276 H 560 Q 568,276 568,284 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 572,380 V 392 Q 572,400 564,400 H 494 Q 486,400 486,408 V 444" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 490,500 V 512 Q 490,520 482,520 H 480 Q 472,520 472,528 V 564" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 468,620 V 635 Q 468,640 473,640 H 473 Q 478,640 478,645 V 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 478,760 V 780 H 480 V 824" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 480,912 V 976" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-payment-system-3-3-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 482,108 V 125 Q 482,128 479,128 H 479 Q 476,128 476,131 V 172"/>
        <rect class="dd-mask" x="398" y="284" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="410" y="293" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="525" y="257" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="541" y="266" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Merchant requests refund">
          <rect class="dd-mask" x="376" y="48" width="212" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="376" y="48" width="212" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Merchant requests refund</text>
          <text class="dd-txt-muted" x="482" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">payment_id + amount</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: payment.status = captured">
          <rect class="dd-mask" x="372" y="172" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="372" y="172" width="216" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="380" y="178" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="400" y="187" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="209" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">payment.status = captured</text>
          <text class="dd-txt-muted" x="480" y="227" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">AND refund within limit?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Reject request, INSERT refund">
          <rect class="dd-mask" x="320" y="320" width="140" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="320" y="320" width="140" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="390" y="352" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reject request</text>
          <rect class="dd-mask" x="500" y="320" width="136" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="320" width="136" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="568" y="346" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INSERT refund</text>
          <text class="dd-txt-muted" x="568" y="364" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status = pending</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Send refund to processor">
          <rect class="dd-mask" x="376" y="444" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="444" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="476" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Send refund to processor</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Processor confirms">
          <rect class="dd-mask" x="396" y="564" width="168" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="564" width="168" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="596" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Processor confirms</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Update refund status = succeeded">
          <rect class="dd-mask" x="376" y="684" width="204" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="684" width="204" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="711" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update refund status =</text>
          <text class="dd-txt-ink" x="478" y="726" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">succeeded</text>
          <text class="dd-txt-muted" x="478" y="744" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Update payment.amount_refunded</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Lock parent accounts FOR UPDATE">
          <rect class="dd-mask" x="364" y="824" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="824" width="232" height="88" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="850" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Lock parent accounts FOR</text>
          <text class="dd-txt-ink" x="480" y="865" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">UPDATE</text>
          <text class="dd-txt-muted" x="480" y="883" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Insert reverse ledger_entries: ·</text>
          <text class="dd-txt-muted" x="480" y="896" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">DEBIT merchant_payable · DEBIT platf…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Fire webhook">
          <rect class="dd-mask" x="412" y="976" width="136" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="412" y="976" width="136" height="60" rx="20" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1002" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fire webhook</text>
          <text class="dd-txt-muted" x="480" y="1020" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">refund.succeeded</text>
        </g>
        <line class="dd-rule" x1="40" y1="1068" x2="920" y2="1068" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1084" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1096" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1104" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="1096" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1104" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="1096" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="1104" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="385" y="1096" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1104" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-external" x="495" y="1096" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="515" y="1104" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

**Why separate authorize and capture?** Hotels and car rentals authorize a hold amount at booking but capture a different amount at checkout (longer stay, damage, etc.). Separating these steps enables this common business pattern. For simple e-commerce, authorization and capture can happen in a single step.

**Why create ledger entries atomically in a database transaction?** If the debit succeeds but the credit fails (e.g., due to a crash), money disappears. Wrapping all ledger entries in a single database transaction ensures atomicity: either all entries are written or none are. This is the most critical invariant in the entire system.
