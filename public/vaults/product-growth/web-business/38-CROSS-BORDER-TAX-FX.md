# Cross-Border Commerce, Global Tax/VAT, FX & Customs

## What Is It?

Selling a product or SaaS subscription to a buyer in another country looks deceptively simple: translate the UI, display prices in Euros or Yen, and pass a currency code to Stripe. Beneath the surface, **Cross-Border Commerce, Global Tax/VAT, Foreign Exchange (FX), and Customs** form a web of sovereign tax laws, local payment rails, currency conversion spreads, and physical border clearance protocols that determine whether international expansion is profitable or catastrophic.

When a domestic business sells to a buyer in Germany, Brazil, or Japan, four distinct systems collide:

1. **Indirect Taxation (Sales Tax, VAT, GST)**: Governments require remote sellers to calculate, collect, and remit consumption taxes based on where the *buyer* is located—even if the seller has zero employees or servers in that country.
2. **Acquiring & Local Payment Methods (LPMs)**: Charging a European or Latin American buyer through a US merchant account triggers cross-border interchange penalties (1.5%–2.0%), 15%–30% lower card approval rates, and excludes the 50%+ of global consumers who pay via non-card rails (**PIX** in Brazil, **iDEAL** in the Netherlands, **UPI** in India, **Konbini** in Japan).
3. **Foreign Exchange (FX) Lifecycle**: A transaction moves through Pricing, Authorization, Capture, Settlement, and Refund over days or months. If the buyer pays in EUR (`Presentment Currency`) while the merchant settles in USD (`Settlement Currency`), exchange rate movements during delayed capture or refunds create unhedged FX slippage.
4. **Customs, HS Codes & Landed Cost (Physical Goods)**: Every cross-border parcel requires a **Harmonized System (HS) tariff code**, customs valuation, duty calculation, and a choice between **DDP (Delivered Duty Paid)** and **DDU/DAP (Delivered Duty Unpaid)**—directly determining whether parcels clear customs smoothly or get refused at the doorstep.

## Why Should You Care?

Developers routinely hardcode domestic assumptions into checkout, invoicing, and order state machines that break globally:

1. **Uncollected Sales Tax / VAT comes straight out of your gross revenue (plus 20%–50% penalties)**: If your checkout fails to collect 20% UK VAT or 8.25% Texas Sales Tax after crossing statutory nexus thresholds, you cannot retroactively ask 50,000 customers to pay the tax later. Auditors assess uncollected tax plus interest and penalties directly against your company's bank account.
2. **External Government APIs (like EU VIES) go down constantly**: In B2B SaaS, European companies expect 0% VAT under the **Reverse Charge** mechanism when entering a valid EU VAT ID. However, the European Commission **VIES API** proxies requests in real time to 27 national tax databases—several of which go offline weekly for maintenance. A naive synchronous VIES call without fallback logic breaks B2B checkout across Europe whenever a member state's server times out.
3. **Async Local Payment Methods break synchronous inventory and order state machines**: Credit cards authorize in 2 seconds. Japanese **Konbini** convenience store vouchers and Brazilian **Boleto Bancário** slips take **1 to 5 days** for the buyer to walk into a store and pay cash, while **PIX** QR codes expire in 15–60 minutes. Hard-locking inventory for 5 days lets attackers hoard stock; releasing stock too early causes overselling when the cash payment webhook arrives days later.
4. **DDU shipping and Refund FX slippage silently bleed unit economics**: Shipping physical goods via **DDU (Delivered Duty Unpaid)** causes couriers to demand surprise cash duties plus a $15–$25 carrier advancement fee at the customer's door—leading to 15%–30% parcel refusal rates, two-way shipping losses, and lost chargebacks.

## How It Works (The Business Flow)

### 1. Direct Local Acquiring vs. Merchant of Record (MoR) Flow

Before writing tax or payment code, a business must choose its operating model: build an in-house global stack (**Direct Local Acquiring + Tax Engine**) or offload legal liability to a **Merchant of Record (MoR)** like Paddle, Global-e, Lemon Squeezy, or FastSpring.

```html preview title="Direct Local Acquiring vs. Merchant of Record (MoR) Flo"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Direct Local Acquiring vs. Merchant of Record (MoR) Flo</title>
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
      max-width: 1236px;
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
    svg { display: block; width: 100%; min-width: 1236px; }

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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>Direct Local Acquiring vs. Merchant of Record (MoR) Flo</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1236 1280" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="38-cross-border-tax-fx-0-0-title 38-cross-border-tax-fx-0-0-desc">
        <title id="38-cross-border-tax-fx-0-0-title">Direct Local Acquiring vs. Merchant of Record (MoR) Flo</title>
        <desc id="38-cross-border-tax-fx-0-0-desc">Architecture diagram for 1. Direct Local Acquiring vs. Merchant of Record (MoR) Flo illustrating relationships across Global Buyer Pays €120 (incl. €20 VAT), Your Company (Legal Seller on Receipt &amp; Card Statement), Tax E</desc>
        <defs>
          <pattern id="38-cross-border-tax-fx-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="38-cross-border-tax-fx-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="38-cross-border-tax-fx-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="38-cross-border-tax-fx-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="38-cross-border-tax-fx-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#38-cross-border-tax-fx-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 488,144 V 172 Q 488,180 480,180 H 470 Q 462,180 462,188 V 264" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 429,348 V 376 Q 429,384 421,384 H 208 Q 200,384 200,392 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 495,348 V 393 Q 495,400 488,400 H 487 Q 480,400 480,407 V 524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 484,608 V 644 Q 484,652 492,652 H 1124 Q 1132,652 1132,660 V 848 Q 1132,856 1124,856 H 608 Q 600,856 600,864 V 924" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 604,992 V 1023 Q 604,1028 599,1028 H 599 Q 594,1028 594,1033 V 1096" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 716,144 V 188 Q 716,196 724,196 H 724 Q 732,196 732,204 V 264" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#38-cross-border-tax-fx-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 683,348 V 408 Q 683,416 691,416 H 748 Q 756,416 756,424 V 532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 736,348 V 424 Q 736,432 744,432 H 750 a 6,6 0 0,1 12,0 H 1006 Q 1014,432 1014,440 V 532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 789,348 V 440 Q 789,448 797,448 H 1008 a 6,6 0 0,1 12,0 H 1140 Q 1148,448 1148,456 V 660 Q 1148,668 1140,668 H 1138 a 6,6 0 0,0 -12,0 H 616 Q 608,668 608,676 V 736" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 716,144 V 188 Q 716,196 724,196 H 724 Q 732,196 732,204 V 264"/>
        <rect class="dd-mask" x="470" y="216" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="506" y="225" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1. CHECKOUT</text>
        <rect class="dd-mask" x="264" y="365" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="314" y="374" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2. REAL-TIME RA…</text>
        <rect class="dd-mask" x="488" y="456" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="538" y="465" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">3. LOCAL ACQUIR…</text>
        <rect class="dd-mask" x="758" y="633" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="808" y="642" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4. NET SETTLEME…</text>
        <rect class="dd-mask" x="602" y="1056" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="652" y="1065" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">5. YOU FILE &amp; R…</text>
        <rect class="dd-mask" x="740" y="224" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="790" y="233" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1. BUYS FROM MOR</text>
        <rect class="dd-mask" x="764" y="468" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="814" y="477" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2. MOR OWNS LOC…</text>
        <rect class="dd-mask" x="825" y="413" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="875" y="422" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">3. MOR REMITS €…</text>
        <rect class="dd-mask" x="828" y="649" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="878" y="658" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4. WHOLESALE PA…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Global Buyer, Global Buyer">
          <rect class="dd-mask" x="400" y="76" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="76" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global Buyer</text>
          <text class="dd-txt-muted" x="488" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pays €120 (incl. €20 VAT)</text>
          <rect class="dd-mask" x="628" y="76" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="628" y="76" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="636" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="650" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="716" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global Buyer</text>
          <text class="dd-txt-muted" x="716" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pays €120 (incl. €20 VAT)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Your Company, Merchant of Record (MoR)">
          <rect class="dd-mask" x="356" y="264" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="356" y="264" width="212" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="364" y="270" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="382" y="279" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="462" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Your Company</text>
          <text class="dd-txt-muted" x="462" y="321" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Legal Seller on Receipt &amp; Card</text>
          <text class="dd-txt-muted" x="462" y="334" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Statement)</text>
          <rect class="dd-mask" x="620" y="264" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="620" y="264" width="224" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="628" y="270" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="644" y="279" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="732" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Merchant of Record (MoR)</text>
          <text class="dd-txt-muted" x="732" y="321" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Legal Seller on Card Statement &amp;</text>
          <text class="dd-txt-muted" x="732" y="334" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Invoice)</text>
          <text class="dd-wm-accent" x="836" y="342" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Tax Engine (Stripe Tax / Avalara), Global PSP (Adyen / Stripe), MoR Loc">
          <rect class="dd-mask" x="88" y="516" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="88" y="516" width="224" height="100" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="96" y="522" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="110" y="531" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="200" y="555" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tax Engine (Stripe Tax /</text>
          <text class="dd-txt-ink" x="200" y="570" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Avalara)</text>
          <text class="dd-txt-muted" x="200" y="588" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Geocodes Address + Validates VIES</text>
          <text class="dd-txt-muted" x="200" y="601" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">VAT ID</text>
          <rect class="dd-mask" x="364" y="524" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="364" y="524" width="232" height="84" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="372" y="530" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="386" y="539" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="480" y="563" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global PSP (Adyen / Stripe)</text>
          <text class="dd-txt-muted" x="480" y="581" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Routes to Local EU/UK/BR Acquiring</text>
          <text class="dd-txt-muted" x="480" y="594" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Entity</text>
          <rect class="dd-mask" x="648" y="532" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="648" y="532" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="656" y="538" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="670" y="547" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="756" y="570" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MoR Local Acquirers &amp; Tax</text>
          <text class="dd-txt-ink" x="756" y="585" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Registrations</text>
          <rect class="dd-mask" x="916" y="532" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="916" y="532" width="196" height="64" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="924" y="538" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="940" y="547" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="1014" y="575" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global Tax Authorities</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Your Company">
          <rect class="dd-mask" x="500" y="736" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="736" width="200" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="742" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="751" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="600" y="775" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Your Company</text>
          <text class="dd-txt-muted" x="600" y="793" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Zero Tax Filings, Zero Local</text>
          <text class="dd-txt-muted" x="600" y="806" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Entities)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Your Multi-Currency Treasury">
          <rect class="dd-mask" x="512" y="924" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="512" y="924" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="520" y="930" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="534" y="939" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="600" y="962" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Your Multi-Currency</text>
          <text class="dd-txt-ink" x="600" y="977" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Treasury</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: US States / EU OSS / UK HMRC">
          <rect class="dd-mask" x="496" y="1096" width="204" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="496" y="1096" width="204" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="504" y="1102" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="522" y="1111" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="598" y="1135" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">US States / EU OSS / UK</text>
          <text class="dd-txt-ink" x="598" y="1150" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HMRC</text>
          <text class="dd-txt-muted" x="598" y="1168" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(You Bear Audit &amp; Penalty</text>
          <text class="dd-txt-muted" x="598" y="1181" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Liability!)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1228" x2="1196" y2="1228" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1244" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1256" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1264" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="1256" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1264" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="1256" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1264" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="385" y="1256" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1264" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-security" x="505" y="1256" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="525" y="1264" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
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

- **Merchant of Record (Paddle / Lemon Squeezy for SaaS; Global-e / Passport for E-Commerce)**: The MoR legally buys your product at a wholesale transfer price and immediately resells it to the consumer in its own name (`PADDLE.NET*ACME` on the card statement). The MoR handles all global tax registrations, quarterly VAT filings, VIES checks, local payment methods, and chargebacks. You pay a higher take rate (**5%–8% + $0.50**), but need zero international tax filings.
- **Direct Local Acquiring + Tax Engine**: Once GMV exceeds **$5M–$10M/year**, paying 5%–8% to an MoR exceeds the cost of CPA filings plus **Stripe Tax / Avalara / Vertex** (~2.2%–2.9% processing + ~0.5% tax engine fee). Many companies use a **Hybrid Graduation Strategy**: process directly in top markets (US, UK, EU via OSS) where they own local entities, while routing long-tail countries through an MoR.

### 2. US Economic Nexus (`South Dakota v. Wayfair`) & Rooftop Tax Calculation

Unlike Europe's national VAT rates, the United States has **no federal sales tax**. Instead, it has **13,000+ overlapping tax jurisdictions** across 45 states (plus DC), counties, cities, and special transit districts (the 5 **NOMAD** states—New Hampshire, Oregon, Montana, Alaska, Delaware—have no statewide sales tax, though Alaska permits local city taxes).

- **The `South Dakota v. Wayfair` (2018) Economic Nexus Shift**: Prior to 2018, states could only require sales tax collection if a merchant had **Physical Nexus** (an office, employee, or FBA warehouse in that state). In *Wayfair*, the US Supreme Court ruled that states can enforce **Economic Nexus** based purely on remote sales volume.
- **Standard Threshold ($100,000 or 200 Transactions)**: In most states, crossing **$100,000 in gross revenue OR 200 separate transactions** in a 12-month window (large states like CA, TX, and NY use **$500,000**, and many states have dropped the 200-transaction count) legally requires registering for a state tax permit and collecting sales tax.
- **SaaS Taxability Variance**: US states differ sharply on whether cloud software (SaaS) is taxable:
  - **100% Taxable**: New York, Washington, Pennsylvania, Massachusetts, Ohio.
  - **Partially Taxable**: Texas (**80% of a SaaS invoice is taxable**, 20% is statutorily exempt).
  - **Exempt (Non-Taxable)**: California, Florida, Virginia (when no tangible media is transferred).
- **Why 5-Digit ZIP Codes Fail (Rooftop Geocoding)**: In states like Colorado or Washington, two houses sharing the exact same 5-digit ZIP code (`80111`) can sit in different city or special stadium districts with a **2.5% tax rate difference**. Never use a static `ZIP -> Tax Rate` table; always pass full street address + `ZIP+4` to a real-time tax API for **rooftop-level lat/long geocoding**.

### 3. EU VAT OSS, IOSS & B2B Reverse Charge (With VIES Downtime Fallbacks)

In the EU, UK, Australia, and Japan, consumption tax is levied as **Value-Added Tax (VAT)** or **GST** (19%–27% across the EU: e.g., 19% Germany, 20% France/UK, 25% Sweden, 27% Hungary).

- **Tax-Inclusive vs. Tax-Exclusive Display**: US/Canada prices are displayed **Tax-Exclusive** ($99 on pricing page, tax added at checkout). EU, UK, Australian, and Japanese consumer laws mandate that B2C prices be shown **Tax-Inclusive** upfront.
- **B2C Place of Supply & Two Non-Contradictory Proofs**: For digital services sold to EU consumers, VAT is owed at the **buyer's country rate**. Merchants must collect **two non-contradictory pieces of location evidence** (e.g., `IP Country` + `Card BIN Country` or `Billing Address Country`) to prevent buyers from spoofing low-tax countries.
- **EU VAT OSS (One-Stop Shop)**: Once pan-EU B2C sales exceed **€10,000/year**, you must charge destination VAT rates. Instead of registering in all 27 EU member states, **OSS** (and **Non-Union OSS** for non-EU companies) lets you register in **one EU state** and file a **single quarterly VAT return** covering all 27 countries.
- **B2B Reverse Charge & VIES Downtime Fallbacks**: When selling B2B cross-border to a VAT-registered EU business that supplies a valid VAT ID (e.g., `DE123456789`), you apply **Reverse Charge**: charge **0% VAT** and add the legal note *"Reverse Charge — Article 196 Council Directive 2006/112/EC"* alongside both VAT IDs on the invoice.
  - **Resilient VIES Architecture**: You must verify the buyer's VAT ID via the EU **VIES API** and log the returned `consultationNumber`. Because VIES proxies to 27 national databases that frequently return `MS_UNAVAILABLE` or `TIMEOUT`, implement a **3-tier fallback**:
    1. **Tier 1 (Checksum Regex)**: Validate country prefix and check-digit math locally; reject bad syntax immediately.
    2. **Tier 2 (Cache)**: Reuse verified VIES consultation results cached within the last 7–30 days.
    3. **Tier 3 (Async Queue on `MS_UNAVAILABLE`)**: If syntax is valid but the national database is offline, **do not block B2B checkout**. Provisionally grant 0% Reverse Charge (`vies_status = PENDING_ASYNC_VERIFY`) and retry verification via an exponential-backoff worker over 48 hours.

### 4. HS Codes, De Minimis & DDP vs. DDU Landed Cost Calculation

Every physical SKU crossing a border requires a **Harmonized System (HS) Code**—a 6-digit universal WCO prefix extended to 8–10 digits nationally (10-digit **HTS** in the US, **TARIC** in the EU; e.g., `6109.10` for cotton T-shirts).

- **De Minimis Thresholds** (order value below which duties/taxes are waived):
  - **United States**: **$800 USD** (Section 321—subject to origin-country trade restrictions).
  - **European Union**: **€0 for Import VAT** (every parcel pays VAT!) and **€150 for Customs Duty**. For parcels **≤ €150**, merchants use **IOSS (Import One-Stop Shop)** to collect VAT at checkout for instant green-lane customs clearance.
  - **United Kingdom**: **£135 GBP** (orders ≤ £135 require point-of-sale UK VAT collection by the merchant).
  - **Canada**: **$20 CAD** postal / **$40 CAD** tax (**$150 CAD** duty) via courier.
- **Compound Landed Cost Formula**: Most countries assess duty on **CIF (Cost + Insurance + Freight)**, and then assess **Import VAT on top of CIF + Duty + Clearance Fees** (a compound tax-on-tax):

$$\text{CIF Value} = \text{Item Price} + \text{Shipping} + \text{Insurance}$$

$$\text{Customs Duty} = \text{CIF Value} \times \text{HS Tariff Rate}$$

$$\text{Import VAT} = (\text{CIF Value} + \text{Customs Duty} + \text{Clearance Fee}) \times \text{VAT Rate}$$

$$\text{Total Landed Cost} = \text{CIF Value} + \text{Customs Duty} + \text{Import VAT} + \text{Clearance Fee}$$

- **DDP (Delivered Duty Paid) vs. DDU / DAP (Delivered Duty Unpaid)**: Under **DDU**, you only collect item + shipping at checkout; when DHL/FedEx arrives at the customer's door, the courier demands Import VAT + Duty + a **$15–$25 carrier advancement/brokerage fee**, triggering 20%+ parcel refusals, return freight losses, and chargebacks. Under **DDP**, you collect the full **Landed Cost** at checkout, submit electronic customs invoices (**ETD**), and bill duties to your carrier account so the parcel arrives with zero doorstep fees.

### 5. Local Payment Methods (LPMs) & Asynchronous Expiration

| LPM | Region | Mechanism | Confirmation SLA | Chargeback Risk? | Native Refund Rail? |
| --- | --- | --- | --- | --- | --- |
| **PIX** | Brazil | Instant Central Bank QR / Push | 10 sec – 60 min | **No** (Push) | Yes (Instant return) |
| **iDEAL** | Netherlands | Online Bank Redirect (~70% share) | Immediate (15m timeout) | **No** (Irrevocable) | Yes (SEPA credit) |
| **UPI** | India | Real-Time Mobile Push / Intent | Immediate (5m timeout) | **No** | Yes |
| **Konbini** | Japan | Cash Payment at Convenience Store | **Async: 1 to 7 Days** | **No** (Cash) | **No** (Requires bank wire!) |
| **Boleto** | Brazil | Barcode Cash/Bank Payment Slip | **Async: 1 to 3 Business Days** | **No** | **No** (Collect bank info) |
| **SEPA DD** | Eurozone | Bank Pull (Direct Debit) | **Async: 2 to 5 Business Days** | **Yes!** (8-wk unconditional!) | Yes |

### 6. Authorization-to-Capture-to-Refund FX Slippage Lifecycle

When pricing in local currency (`EUR` presentment) while settling into a `USD` bank account, exchange rate movements between authorization, capture, and refund create unhedged FX slippage:

```html preview title="Authorization-to-Capture-to-Refund FX Slippage Lifecycl"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Authorization-to-Capture-to-Refund FX Slippage Lifecycl</title>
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
    <p class="eyebrow">Sequence · Product Growth</p>
    <h1>Authorization-to-Capture-to-Refund FX Slippage Lifecycl</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 660" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="38-cross-border-tax-fx-1-1-title 38-cross-border-tax-fx-1-1-desc">
        <title id="38-cross-border-tax-fx-1-1-title">Authorization-to-Capture-to-Refund FX Slippage Lifecycl</title>
        <desc id="38-cross-border-tax-fx-1-1-desc">Sequence diagram for 6. Authorization-to-Capture-to-Refund FX Slippage Lifecycl illustrating relationships across French Buyer (EUR Card), Merchant Backend, Global PSP (FX Engine), Merchant USD Bank.</desc>
        <defs>
          <pattern id="38-cross-border-tax-fx-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="38-cross-border-tax-fx-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="38-cross-border-tax-fx-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="38-cross-border-tax-fx-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="38-cross-border-tax-fx-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#38-cross-border-tax-fx-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="154" y1="108" x2="154" y2="584" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="352" y1="108" x2="352" y2="584" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="550" y1="108" x2="550" y2="584" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="752" y1="108" x2="752" y2="584" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: French Buyer to Merchant Backend">
          <line class="dd-line-link" x1="154" y1="152" x2="352" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-1-1-arrow-link)"/>
          <rect class="dd-mask" x="191" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="253" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CHECKOUT €100.00 EUR</text>
          <line class="dd-line-muted" x1="352" y1="200" x2="550" y2="200" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-1-1-arrow)"/>
          <rect class="dd-mask" x="389" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="451" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CREATE PAYMENTINTEN…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Global PSP to Merchant Backend">
          <line class="dd-line-muted" x1="550" y1="248" x2="352" y2="248" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#38-cross-border-tax-fx-1-1-arrow)"/>
          <rect class="dd-mask" x="393" y="229" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="451" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOCKED FX QUOTE ID…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Global PSP to French Buyer">
          <line class="dd-line-accent" x1="550" y1="296" x2="154" y2="296" stroke="#bf4520" stroke-width="1.4" marker-end="url(#38-cross-border-tax-fx-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="191" y="277" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="253" y="286" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HOLD €100.00 EUR ON…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Merchant Backend to Global PSP">
          <line class="dd-line-muted" x1="352" y1="344" x2="550" y2="344" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-1-1-arrow)"/>
          <rect class="dd-mask" x="393" y="325" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="451" y="334" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CAPTURE €100.00 EUR</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Global PSP to Merchant USD Bank">
          <line class="dd-line-muted" x1="550" y1="392" x2="752" y2="392" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-1-1-arrow)"/>
          <rect class="dd-mask" x="593" y="373" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="651" y="382" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SETTLE AT NEW SPOT…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: French Buyer to Merchant Backend">
          <line class="dd-line-link" x1="154" y1="440" x2="352" y2="440" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-1-1-arrow-link)"/>
          <rect class="dd-mask" x="191" y="421" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="253" y="430" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REQ FULL REFUND (€1…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Merchant Backend to Global PSP">
          <line class="dd-line-muted" x1="352" y1="488" x2="550" y2="488" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-1-1-arrow)"/>
          <rect class="dd-mask" x="395" y="469" width="112" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="451" y="478" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REFUND €100.00 EUR</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Global PSP to Merchant USD Bank">
          <line class="dd-line-muted" x1="550" y1="536" x2="752" y2="536" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-1-1-arrow)"/>
          <rect class="dd-mask" x="593" y="517" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="651" y="526" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DEBITS $113.12 USD…</text>
        </g>
        <rect class="dd-mask" x="84" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="84" y="32" width="140" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="92" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="110" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="154" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">French Buyer</text>
        <text class="dd-txt-muted" x="154" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">EUR Card</text>
        <rect class="dd-mask" x="280" y="32" width="144" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="280" y="32" width="144" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="288" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="302" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="352" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Merchant Backend</text>
        <rect class="dd-mask" x="480" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="480" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="488" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="504" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="550" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global PSP</text>
        <text class="dd-txt-muted" x="550" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">FX Engine</text>
        <rect class="dd-mask" x="676" y="32" width="152" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="676" y="32" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="684" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="698" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="752" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Merchant USD Bank</text>
        <line class="dd-rule" x1="40" y1="608" x2="920" y2="608" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="624" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="640" x2="68" y2="640" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="643" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="640" x2="212" y2="640" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#38-cross-border-tax-fx-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="643" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="640" x2="352" y2="640" stroke="#bf4520" stroke-width="1.4" marker-end="url(#38-cross-border-tax-fx-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="643" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

## Key Terms You'll Hear

| Term | What It Means |
| --- | --- |
| **MoR (Merchant of Record)** | Legal entity (Paddle, Global-e) that acts as seller on the buyer's receipt, remits global taxes, and absorbs audit/chargeback liability. |
| **Economic Nexus** | Threshold (*South Dakota v. Wayfair*, typically $100k revenue or 200 tx/year) triggering mandatory US state tax registration without physical presence. |
| **VAT OSS / IOSS** | EU **One-Stop Shop** (single quarterly VAT filing for 27 EU states) and **Import One-Stop Shop** (checkout VAT collection for imported goods ≤ €150). |
| **Reverse Charge** | B2B mechanism where a cross-border buyer provides a valid VAT ID (verified via **VIES**), allowing 0% VAT at checkout while the buyer self-assesses VAT. |
| **HS Code (HTS / TARIC)** | 6-to-10-digit customs tariff classification code determining import duty rates for physical products. |
| **De Minimis Threshold** | Order value below which imports enter free of customs duty and/or tax ($800 US, €150 EU duty, £135 UK). |
| **Landed Cost** | Total doorstep cost: $\text{Item} + \text{Shipping} + \text{Insurance (CIF)} + \text{Customs Duty} + \text{Import VAT} + \text{Brokerage Fee}$. |
| **DDP vs. DDU (DAP)** | **Delivered Duty Paid** (duties collected upfront at checkout) vs. **Delivered Duty Unpaid** (courier bills surprised buyer on delivery). |
| **Presentment vs. Settlement** | Currency shown and charged to the buyer (`EUR`) vs. currency deposited into the merchant's bank account (`USD`). |
| **LFL (Like-for-Like Settlement)** | Settling `EUR` charges directly into a `EUR` bank account to eliminate per-transaction PSP FX spreads (1%–2%) and refund FX slippage. |

## Common Patterns

### Pattern 1: Resilient VIES Validation for B2B Reverse Charge

Validate EU VAT numbers with local country regex/checksums first, then check a 7–30 day local cache of verified VIES `consultationNumber` records. If the live VIES API returns `MS_UNAVAILABLE` during a national database outage, provisionally grant 0% Reverse Charge (`PENDING_ASYNC_VERIFY`) so B2B checkout never blocks, and verify asynchronously via a background retry worker.

### Pattern 2: Async Voucher LPMs (Konbini / Boleto) Without Inventory Starvation

Distinguish between **Short-TTL Instant LPMs** (PIX / UPI: 15–30 min expiry with hard Redis TTL inventory lock) and **Multi-Day Cash Vouchers** (Konbini / Boleto: 1–5 day expiry; never hard-lock scarce flash-sale stock on unverified voucher creation, or attackers will lock 100% of inventory for free). Because cash vouchers lack native refund rails, build an automated **Bank Transfer Payout Collection Flow** for refunds.

### Pattern 3: Hedging FX Slippage via Like-for-Like (LFL) Multi-Currency Treasury

Instead of letting your PSP convert every `EUR` charge to `USD` at a 1%–2% spread on capture—and losing another 1%–2% plus spot drift on refunds—route `EUR` payments into a native **`EUR` Like-for-Like settlement balance** (Stripe Multi-Currency, Adyen, Wise, Airwallex). Pay `EUR` refunds and local expenses directly from that `EUR` bucket with **0% FX slippage**, and sweep surplus funds monthly at interbank wholesale rates (0.05%–0.15%).

### Pattern 4: Cosmetic Price Books & Tax-Inclusive Margin Absorption

Avoid live spot-converted prices like `€91.43` that hurt conversion and break CDN caching. Maintain regional **Price Books** (`$99 USD`, `€95 EUR`, `£85 GBP`, `¥14,800 JPY`). In tax-inclusive B2C markets (EU/UK), keep the displayed gross price constant (`€95`) and dynamically back-calculate net revenue based on destination VAT (`€95 / 1.19` in Germany vs. `€95 / 1.25` in Sweden).

## Gotchas

- **Charging 100x on Zero-Decimal Currencies (`JPY`, `KRW`, `VND`, `CLP`)**: Gateways expect minor units (`$10.00 USD` = `1000`). Because **Japanese Yen (`JPY`) and Korean Won (`KRW`) are 0-decimal currencies**, passing `amount * 100` for `¥1,000 JPY` charges the buyer **¥100,000 JPY**! Meanwhile, `KWD` and `BHD` are **3-decimal currencies** (`1000` = `1.000 KWD`). Always normalize amounts using an ISO 4217 currency exponent table.
- **Forgetting That Shipping Is Taxable**: In the EU, UK, and most US states (e.g., TX, NY), shipping fees are subject to VAT / Sales Tax at the same rate as the goods in the cart.
- **Assuming SEPA Direct Debit Cannot Be Reversed**: Unlike push rails (`iDEAL`, `PIX`), **SEPA Direct Debit** is a bank pull rail that grants Eurozone consumers an unconditional **8-week (56-day) no-questions-asked refund right** (and 13 months for unauthorized pulls) that merchants cannot fight.
- **Mutating Issued Tax Invoices Instead of Issuing Credit Notes**: EU VAT law prohibits editing or deleting an issued sequential invoice (`INV-2026-00412`) upon refund. Keep original invoices immutable and issue a sequential **Credit Note (`CN-2026-00089`)** referencing the original invoice.

## Quick Reference

```
MoR vs. Direct Tax Stack Decision Matrix:
  GMV < $5M/yr or Lean Eng Team → Merchant of Record (Paddle / Global-e): 5%-8% fee, 0 tax filings
  GMV > $10M/yr + High Volume   → Direct Local Acquiring + Stripe Tax/Avalara + LFL Multi-Currency

Major Global Tax & De Minimis Thresholds:
  US Economic Nexus:  $100,000 revenue OR 200 tx/yr per state ($500k in CA/TX/NY) | Rooftop Geocode
  US De Minimis:      $800 USD (Section 321 customs duty/tax exemption ceiling)
  EU Digital / B2C:   €10,000 pan-EU threshold → File single quarterly return via EU VAT OSS
  EU Physical Import: €0 VAT De Minimis | ≤ €150 Duty-Free & eligible for IOSS point-of-sale VAT
  UK Physical Import: ≤ £135 GBP → Merchant must collect 20% UK VAT at checkout

Compound Landed Cost Formula (Physical Cross-Border DDP):
  1. CIF Value     = Item Price + International Shipping + Insurance
  2. Customs Duty  = CIF Value × HS Code Tariff Rate (%)
  3. Import VAT    = (CIF Value + Customs Duty + Carrier Clearance Fee) × Country VAT Rate (%)
  4. Landed Cost   = CIF Value + Customs Duty + Import VAT + Carrier Clearance Fee

ISO 4217 Currency Minor Unit Exponents (Gateway Integer Serialization):
  0-Decimal (Pass 1000 for 1,000): JPY, KRW, VND, CLP, ISK
  2-Decimal (Pass 1000 for 10.00): USD, EUR, GBP, CAD, AUD, SGD, BRL, CNY, INR
  3-Decimal (Pass 1000 for 1.000): KWD, BHD, OMR, JOD, TND
```
