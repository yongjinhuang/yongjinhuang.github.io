# Delivery & Supply Chain

## What Is It?

Delivery and supply chain is the entire journey that gets a product from a seller to a buyer. In tech, you're building the software that orchestrates this journey: receiving orders from an e-commerce platform, routing them to the right warehouse, coordinating picks and packs, handing parcels off to carriers, tracking them in real-time, and confirming they arrive at the customer's door. It also covers the reverse direction — returns, exchanges, and refunds flowing back upstream.

If e-commerce is about convincing someone to click "Buy Now", supply chain is about making sure that click actually results in a box on their doorstep. The systems behind this are surprisingly complex: warehouse management, transport management, carrier integrations, billing reconciliation, and last-mile delivery operations all need to work together seamlessly.

## Why Should You Care?

Logistics is where digital promises meet physical reality. A beautiful storefront means nothing if orders arrive late, damaged, or not at all. As a developer working in e-commerce or logistics tech, you'll encounter these systems constantly — whether you're integrating with a 3PL provider, building an order tracking page, calculating shipping fees at checkout, or handling the messy edge cases of failed deliveries and COD reconciliation.

Understanding supply chain concepts also makes you a better engineer in cross-functional conversations. When the operations team says "our OTD rate dropped because of a cross-docking bottleneck," you need to know what that means to build the right solution. These aren't just logistics buzzwords — they map directly to database models, state machines, and API contracts in your codebase.

## How It Works (The Business Flow)

### Order Lifecycle

This is the core state machine for a physical delivery:

```html preview title="Order Lifecycle"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Order Lifecycle</title>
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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>Order Lifecycle</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1528" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="21-delivery-supply-chain-0-0-title 21-delivery-supply-chain-0-0-desc">
        <title id="21-delivery-supply-chain-0-0-title">Order Lifecycle</title>
        <desc id="21-delivery-supply-chain-0-0-desc">Architecture diagram for Order Lifecycle illustrating relationships across Order Placed, Warehouse Assigned, Pick &amp; Pack, Carrier Handoff and 10 related components.</desc>
        <defs>
          <pattern id="21-delivery-supply-chain-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="21-delivery-supply-chain-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="21-delivery-supply-chain-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="21-delivery-supply-chain-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="21-delivery-supply-chain-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#21-delivery-supply-chain-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,112 V 132 H 484 V 176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#21-delivery-supply-chain-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 476,240 V 254 Q 476,260 482,260 H 482 Q 488,260 488,266 V 304" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#21-delivery-supply-chain-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 457,368 V 380 Q 457,388 449,388 H 392 Q 384,388 384,396 V 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#21-delivery-supply-chain-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 388,512 V 524 Q 388,532 396,532 H 464 Q 472,532 472,540 V 576" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#21-delivery-supply-chain-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 492,640 V 652 Q 492,660 484,660 H 476 Q 468,660 468,668 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#21-delivery-supply-chain-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 461,768 V 780 Q 461,788 453,788 H 388 Q 380,788 380,796 V 848" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#21-delivery-supply-chain-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 503,368 V 396 Q 503,404 511,404 H 568 Q 576,404 576,412 V 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#21-delivery-supply-chain-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 507,768 V 796 Q 507,804 515,804 H 572 Q 580,804 580,812 V 848" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#21-delivery-supply-chain-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 572,912 V 926 Q 572,932 578,932 H 578 Q 584,932 584,938 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#21-delivery-supply-chain-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 392,912 V 940 Q 392,948 384,948 H 360 Q 352,948 352,956 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#21-delivery-supply-chain-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 356,1056 V 1072 Q 356,1080 364,1080 H 472 Q 480,1080 480,1088 V 1124" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#21-delivery-supply-chain-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,1188 V 1252" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#21-delivery-supply-chain-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,1316 V 1380" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#21-delivery-supply-chain-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 476,240 V 254 Q 476,260 482,260 H 482 Q 488,260 488,266 V 304"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Order Placed, Warehouse Assigned">
          <rect class="dd-mask" x="404" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Placed</text>
          <rect class="dd-mask" x="396" y="176" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="396" y="176" width="168" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="404" y="182" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="422" y="191" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Warehouse Assigned</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Pick &amp; Pack">
          <rect class="dd-mask" x="404" y="304" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="304" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="310" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="428" y="319" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="347" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pick &amp; Pack</text>
          <text class="dd-wm-accent" x="548" y="362" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Carrier Handoff, In Transit, Cancelled">
          <rect class="dd-mask" x="308" y="448" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="448" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="316" y="454" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="330" y="463" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="384" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Carrier Handoff</text>
          <rect class="dd-mask" x="404" y="576" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="576" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="582" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="591" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="619" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">In Transit</text>
          <rect class="dd-mask" x="500" y="448" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="448" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="454" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="463" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="576" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cancelled</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Out for Delivery">
          <rect class="dd-mask" x="404" y="704" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="704" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="710" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="719" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="747" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Out for Delivery</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Delivered, Failed Delivery">
          <rect class="dd-mask" x="308" y="848" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="848" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="316" y="854" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="330" y="863" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="384" y="891" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Delivered</text>
          <rect class="dd-mask" x="500" y="848" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="848" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="854" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="863" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="576" y="891" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Failed Delivery</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Rescheduled / Returned to Sender, Customer Returns, Reverse Pickup">
          <rect class="dd-mask" x="468" y="992" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="468" y="992" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="476" y="998" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="490" y="1007" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="576" y="1030" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rescheduled / Returned to</text>
          <text class="dd-txt-ink" x="576" y="1045" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sender</text>
          <rect class="dd-mask" x="276" y="992" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="276" y="992" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="284" y="998" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="302" y="1007" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="352" y="1035" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Customer Returns</text>
          <rect class="dd-mask" x="404" y="1124" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1124" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="1130" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="1139" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="1167" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reverse Pickup</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Warehouse Receiving">
          <rect class="dd-mask" x="392" y="1252" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="392" y="1252" width="176" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="400" y="1258" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="418" y="1267" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="1295" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Warehouse Receiving</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Refund">
          <rect class="dd-mask" x="404" y="1380" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1380" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="1386" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="1395" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="1423" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Refund</text>
        </g>
        <line class="dd-rule" x1="40" y1="1476" x2="920" y2="1476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1492" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1504" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="1504" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="1504" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-input" x="385" y="1504" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

1. **Order Placed**: The e-commerce system creates an order and sends it to the Order Management System (OMS)
2. **Warehouse Assignment**: OMS determines which warehouse should fulfill the order based on inventory availability, proximity to the customer, and shipping method
3. **Pick & Pack**: Warehouse staff receive a pick list, locate items on shelves, pack them into shipping boxes, and apply the shipping label
4. **Carrier Handoff**: The packed parcel is manifested (registered) with a carrier and given a tracking number (AWB). The carrier scans it at pickup
5. **In Transit**: The parcel moves through the carrier's sorting hubs. Each scan updates the tracking status
6. **Last-Mile Delivery**: A delivery driver takes the parcel from the local hub to the customer's door
7. **Proof of Delivery (POD)**: The driver captures a signature, photo, or OTP confirmation as proof that the package was delivered

### Inbound vs Outbound Logistics

**Inbound logistics** is getting products into the warehouse: supplier shipments arriving, quality inspection, put-away (storing items in designated locations). **Outbound logistics** is getting products out to customers: the pick/pack/ship flow described above.

Both directions need tracking, and both have their own set of documents (purchase orders for inbound, sales orders for outbound) and SLAs.

### Warehouse Management System (WMS)

A WMS controls everything that happens inside the warehouse:

1. **Receiving**: Inbound shipments are scanned, inspected, and recorded. The system updates inventory counts
2. **Put-Away**: Items are assigned storage locations (bin/shelf/zone). A good WMS optimizes placement — fast-moving items go near packing stations
3. **Inventory Tracking**: Real-time stock levels by SKU and location. Supports cycle counts and stock audits
4. **Pick**: When an order comes in, the WMS generates a pick list. Picking strategies include single-order pick, batch pick (multiple orders at once), and zone pick (each picker covers a zone)
5. **Pack**: Items are packed with appropriate materials, weighed, and labeled. The system validates that the right items are in the box
6. **Ship**: The WMS generates the shipping label, records the AWB, and marks the order as shipped

### Transport Management System (TMS)

A TMS handles everything between the warehouse door and the customer's door:

1. **Carrier Selection**: Choose the best carrier based on cost, speed, coverage area, and service level. Many platforms run auctions or use rate cards
2. **Route Optimization**: Plan delivery routes to minimize distance, fuel, and time — especially important for last-mile fleets
3. **Shipment Tracking**: Aggregate tracking updates from multiple carriers into a unified timeline. Normalize status codes across carriers (every carrier has different scan event names)
4. **Exception Management**: Flag shipments that are delayed, stuck, or have delivery issues. Trigger alerts or escalations
5. **Carrier Performance**: Track on-time delivery rates, damage rates, and cost per parcel by carrier to inform future selection

### Last-Mile Delivery

The last mile is the most expensive and complex part of the delivery chain — typically 40-50% of total shipping cost:

1. **Driver Assignment**: Orders are grouped by delivery zone and assigned to drivers based on capacity and route
2. **Delivery Slots**: Customers may choose a preferred time window. The system must manage slot capacity to avoid over-promising
3. **Proof of Delivery**: Captured via photo, e-signature, OTP code, or simply "left at door." This is critical for dispute resolution
4. **Failed Delivery**: Nobody home, wrong address, customer refused. The system must handle retries (usually 2-3 attempts), rescheduling, or return-to-sender
5. **COD Collection**: In COD-heavy markets, the driver collects cash. This creates an additional reconciliation flow (see billing section)

### Reverse Logistics (Returns)

Returns flow backward through the supply chain:

1. Customer initiates a return request (via app, website, or customer service)
2. System generates a return label or schedules a reverse pickup
3. The item is picked up from the customer and transported back to the warehouse
4. Warehouse receives and inspects the item — is it resalable, damaged, or defective?
5. Inventory is updated: resalable items go back to stock, damaged items are written off
6. Refund is processed to the customer

### Billing & Settlement in Supply Chain

Money flows in supply chain are often more complex than the product flows:

1. **Shipping Fee Calculation**: Determined by weight, dimensions, origin, destination, speed, and carrier rate card. Volumetric weight (length x width x height / 5000) often applies if the parcel is large but light
2. **COD Reconciliation**: When the driver collects cash, it must be reconciled: cash collected vs. order value, deposited to the company's bank account, minus the carrier's COD handling fee. This cycle often takes 3-7 days
3. **Carrier Billing**: Carriers invoice based on actual shipment weight, distance, and surcharges (fuel, remote area, weekend delivery). You need to validate carrier invoices against your own shipment records
4. **Settlement Cycles**: Payments between merchants, platforms, and logistics providers settle on fixed cycles (weekly or biweekly). Reconciliation reports match orders, deliveries, returns, and payments

## Key Terms You'll Hear

| Term                  | What It Means                                                                                                              |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **AWB**               | Air Waybill — the unique tracking number assigned to a shipment by the carrier                                             |
| **SKU**               | Stock Keeping Unit — unique identifier for each distinct product or variant                                                |
| **3PL**               | Third-Party Logistics — an external company that handles warehousing, fulfillment, and/or shipping on your behalf          |
| **WMS**               | Warehouse Management System — software that manages warehouse operations (receiving, storage, picking, packing, shipping)  |
| **TMS**               | Transport Management System — software that manages shipment planning, carrier selection, route optimization, and tracking |
| **OMS**               | Order Management System — software that manages the order lifecycle from placement to delivery                             |
| **SLA**               | Service Level Agreement — contractual delivery promises (e.g., deliver within 3 business days)                             |
| **OTD**               | On-Time Delivery — percentage of orders delivered within the promised timeframe                                            |
| **COD**               | Cash on Delivery — customer pays in cash when the parcel arrives. Common in Southeast Asia and the Middle East             |
| **POD**               | Proof of Delivery — evidence that the parcel was delivered (photo, signature, OTP)                                         |
| **Fulfillment Rate**  | Percentage of orders successfully fulfilled and shipped out of total orders received                                       |
| **Cross-Docking**     | Items arrive at a hub and are immediately sorted and loaded onto outbound trucks without being stored in the warehouse     |
| **Reverse Logistics** | The process of moving goods from the customer back to the seller or warehouse (returns, exchanges, recalls)                |
| **Hub-and-Spoke**     | A network model where parcels flow from local spokes to a central hub for sorting, then out to destination spokes          |
| **Dead Stock**        | Inventory that hasn't sold and is unlikely to sell. Costs money to store                                                   |
| **Lead Time**         | The time between placing an order with a supplier and receiving the goods                                                  |
| **Manifest**          | The official list of parcels handed to a carrier in a single batch. Used for handoff reconciliation                        |

## Common Patterns

### Pattern 1: Hub-and-Spoke Network

Parcels are collected from sellers or warehouses (spokes), consolidated at a central sorting hub, then distributed out to destination spokes for last-mile delivery.

**When it's used:** National and regional carrier networks. Nearly all major logistics companies (FedEx, JNE, J&T) use this model.

**Trade-off:** Efficient for long-distance shipping and high volume, but adds transit time. Every hub adds 0.5-1 day to the delivery timeline.

### Pattern 2: Cross-Docking

Instead of storing items in the warehouse, inbound shipments are immediately sorted and loaded onto outbound vehicles. The goods never sit on a shelf.

**When it's used:** Perishable goods, high-velocity items, or when warehouse space is limited. Grocery delivery and fast fashion companies use this heavily.

**Trade-off:** Requires precise timing and coordination. If the outbound truck isn't ready, you have a bottleneck.

### Pattern 3: Multi-Carrier Strategy

Instead of relying on a single carrier, the system selects the best carrier per shipment based on cost, coverage, speed, and performance history.

**When it's used:** Any e-commerce platform at scale. Shopee, Lazada, and Amazon all route shipments across multiple carriers.

**Trade-off:** More complex integration (each carrier has a different API), but reduces cost and risk. If one carrier goes down, others absorb the volume.

### Pattern 4: Distributed Fulfillment

Inventory is spread across multiple warehouses close to customers. Orders are routed to the nearest warehouse with stock.

**When it's used:** Companies offering same-day or next-day delivery. Amazon's fulfillment center network is the textbook example.

**Trade-off:** Higher inventory carrying costs (you need stock in multiple locations), but dramatically faster delivery and lower shipping costs.

### Pattern 5: COD with Carrier Settlement

In COD markets, the carrier collects payment from the customer and remits it to the seller, minus a handling fee, on a settlement cycle.

**When it's used:** Southeast Asia, the Middle East, India, and parts of Latin America where digital payment adoption is still growing.

**Trade-off:** Higher operational cost (cash handling, reconciliation, fraud risk from fake deliveries), but necessary to serve the market. COD orders also have higher return rates.

## Common Pitfalls

1. **Not treating order status as a state machine.** If you allow arbitrary status transitions (e.g., jumping from "Placed" to "Delivered"), you'll end up with inconsistent data and reconciliation nightmares. Define valid transitions and enforce them.

2. **Ignoring carrier API differences.** Every carrier has different status codes, webhook formats, and error handling. "Delivered" in one carrier's API might be "Completed" in another. Build a normalization layer that maps all carrier statuses to your internal status model.

3. **Underestimating failed deliveries.** In some markets, 10-20% of deliveries fail on the first attempt. Your system needs to handle retries, rescheduling, and return-to-sender flows gracefully — not just the happy path.

4. **Calculating shipping fees on the frontend only.** Shipping fee logic (weight tiers, volumetric weight, zone-based pricing, surcharges) must be validated server-side. Customers will find ways to exploit client-side calculations.

5. **Not reconciling COD collections.** If you don't match driver-collected cash against order values daily, discrepancies compound. Build automated reconciliation with exception flagging.

6. **Treating inventory as a single number.** Stock has states: available, reserved, in-transit, damaged, returned-pending-inspection. A single "quantity" field is not enough. Track inventory by state and location.

7. **Skipping idempotency on carrier API calls.** Network failures happen. If your "create shipment" call times out and you retry without idempotency, you end up with duplicate AWBs and double charges.

8. **No fallback for carrier outages.** If your only carrier's API goes down, you can't ship anything. Have a backup carrier integration and automatic failover logic.

## Industry War Stories & Non-Obvious Best Practices

### 1. Carrier DWS (Dimensioning, Weighing, Scanning) Laser Re-Rating & Automated Freight Bill Auditing

**The War Story:** A fast-growing e-commerce brand calculated checkout shipping fees and selected carriers using SKU master-catalog weights and dimensions. Three months later, finance discovered a $180,000 variance between estimated shipping costs in the TMS and the actual monthly EDI 210 / CSV invoices billed by FedEx, UPS, and J&T. Warehouse packers were putting small items into oversized boxes with heavy dunnage (air pillows), and every parcel passed through the carrier's automated sorting hub **DWS (Dimensioning, Weighing, Scanning)** laser tunnels. Whenever the laser-measured **DIM weight** ($\frac{L \times W \times H}{\text{DIM Divisor}}$, e.g., $139\text{ in}^3/\text{lb}$ or $5000\text{ cm}^3/\text{kg}$) exceeded the declared weight, the carrier silently re-rated the shipment into a higher weight tier and tacked on an "Additional Handling / Dimension Discrepancy" penalty fee.

**Non-Obvious Best Practices:**
- **Cartonization Engine at Pack Time:** Never calculate carrier labels from raw item dimensions alone. Run a 3D bin-packing (cartonization) algorithm in the WMS that recommends the smallest viable box code (`BOX-S2`), and record the **selected carton's outer dimensions** plus scale weight at the pack station before calling the carrier label API.
- **Automated Freight Bill Audit & Reconciliation Pipeline:** Ingest carrier billing files (EDI 210 or SFTP CSVs) into an automated audit table keyed by `awb_number`. Compare `manifested_weight`, `manifested_dims`, and `estimated_cost_cents` against `billed_weight`, `laser_dims`, and `billed_cost_cents`:
  - **Auto-Approve:** Variance within tolerance (e.g., $\le \$0.50$ or $\le 2\%$).
  - **Catalog Feedback Loop:** If the same single-item SKU triggers DWS re-rates across $>5$ shipments, automatically flag the SKU in the WMS for physical cubiscan re-measurement—the supplier likely changed packaging.
  - **Dispute Queue:** If a carrier bills a residential surcharge, late-delivery guaranteed service, or extreme DIM spike outside physical box bounds, auto-generate a carrier claim packet with pack-station scale logs and CCTV timestamps before the 15-day carrier dispute window closes.

### 2. Split-Shipment Margin Destruction vs. Zone-Skipping Consolidation

**The War Story:** To maximize conversion, an OMS was configured with a greedy rule: "Always route items to the warehouse that can ship fastest." When a customer ordered a $35 basket containing 3 items ($12, $13, $10) with a "Free Shipping over $30" promotion, none of the regional warehouses held all 3 SKUs. The OMS split the order into 3 separate parcels from 3 different fulfillment centers across the country. Each parcel incurred a $6.50 base carrier minimum fee ($19.50 total shipping cost), wiping out the entire gross margin and losing $9 on the order.

**Non-Obvious Best Practices:**
- **Margin-Aware Order Routing (Multi-Objective Optimization):** Never treat order routing as a pure shortest-distance problem. The OMS allocation solver must evaluate candidate fulfillment plans against a cost function:
  $$\text{Total Cost} = \sum_{\text{shipments}} \text{CarrierRate}(\text{Origin}, \text{Dest}, \text{Weight}) + \text{PickPackCost} + \text{SLA Breach Penalty}$$
  If holding the order for 12 hours to fulfill all 3 items from a single hub (or waiting for an inter-warehouse replenishment transfer) still meets the customer's promised delivery date, consolidate into 1 shipment. If splitting destroys net margin below a configurable floor (e.g., $-\$5$), prefer a single slower warehouse over 3 split shipments.
- **Zone Skipping for High-Density Lanes:** Instead of paying a national parcel carrier to haul individual boxes across 6 shipping zones from a central warehouse, aggregate all parcels destined for a distant metro region onto a single pallet/truckload (FTL/LTL) and line-haul them directly to the carrier's local destination sortation facility (Zone 2 entry). The WMS prints local-zone labels upfront, and tracking stays in a "Linehaul in Transit to Local Hub" status until the carrier's destination induction scan—cutting per-parcel freight costs by 30–45%.

### 3. Reverse Logistics Grading & Instant-Refund-on-First-Carrier-Scan Trust Scoring

**The War Story:** Waiting 7–14 days for a returned parcel to travel back, get unloaded at the return dock, and pass manual QC inspection caused massive customer support ticket volume ("Where is my refund?") and low repeat purchase rates. The team turned on "Instant Refund on Drop-Off" (issuing the refund the moment the carrier emitted the `FIRST_SCAN` webhook at the drop-off counter). Within two weeks, organized fraud rings bought $800 electronics, dropped off return boxes filled with bags of rice or rocks matched to the exact SKU weight, got instant refunds on the first carrier scan, and cashed out before the box ever reached the warehouse.

**Non-Obvious Best Practices:**
- **Risk-Gated Refund Timing Engine:** Decouple the return logistics flow from the financial refund trigger using a real-time **Return Trust Score**:
  - **Tier 1 (High Trust + Low Risk SKU):** Account age $> 180$ days, lifetime return rate $< 8\%$, item value $< \$150$, non-serialized apparel/home goods $\rightarrow$ Trigger refund immediately on carrier `IN_TRANSIT / FIRST_SCAN` webhook.
  - **Tier 2 (Medium Risk):** Hold refund until warehouse dock receiving scan (`RETURN_RECEIVED`), before detailed grading.
  - **Tier 3 (High Risk / Serialized Goods):** New account, high-value electronics, or anomaly detected $\rightarrow$ Require full **RMA Grading & Serial Verification** at the return bench before releasing funds.
- **Explicit Inventory Disposition Sub-Ledgers:** Returned items must never increment `available_to_sell` inventory upon receipt. Route them into a quarantined `returned_pending_grading` state bucket. After bench inspection, transition each unit into a discrete disposition grade:
  - **Grade A (New/Unopened):** Sanitize, repackage, move to `available_to_sell`.
  - **Grade B (Open-Box / Minor Wear):** Generate a secondary SKU suffix (e.g., `SKU-123-OPENBOX`) for outlet/refurbished channels.
  - **Grade C/D (Defective / Fraud / Brick-in-Box):** Move to `vendor_rtv` (Return to Vendor), `liquidation`, or `fraud_evidence_hold` (triggering automated payment chargeback/account ban workflows with pack-bench unbox video).

## Quick Reference

| Stage           | System            | Key Data                                          |
| --------------- | ----------------- | ------------------------------------------------- |
| Order placed    | OMS               | Order ID, items, shipping address, payment status |
| Warehouse ops   | WMS               | SKU, bin location, pick list, pack verification   |
| Carrier handoff | TMS               | AWB, manifest, carrier code, service type         |
| In transit      | TMS + Carrier API | Tracking events, hub scans, ETA                   |
| Last mile       | Driver app        | Route, delivery slot, POD capture                 |
| Delivered       | OMS + TMS         | POD, delivery timestamp, COD amount collected     |
| Returns         | Reverse logistics | Return reason, pickup, inspection result, refund  |

| Metric                      | Target  | Why It Matters                                     |
| --------------------------- | ------- | -------------------------------------------------- |
| On-Time Delivery (OTD)      | > 95%   | Customer satisfaction and SLA compliance           |
| Fulfillment Rate            | > 98%   | Measures warehouse efficiency                      |
| First-Attempt Delivery Rate | > 85%   | Failed attempts are expensive (re-delivery costs)  |
| Return Rate                 | < 5-10% | High returns indicate product or listing issues    |
| COD Reconciliation Accuracy | > 99.5% | Cash leakage erodes margins                        |
| Shipping Cost per Order     | Varies  | Track trend over time — should decrease with scale |
