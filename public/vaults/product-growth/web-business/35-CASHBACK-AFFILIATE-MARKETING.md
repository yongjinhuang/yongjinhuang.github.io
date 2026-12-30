# Cashback, Affiliate Attribution & Deal Aggregation

## What Is It?

A cashback and affiliate marketing platform is a multi-sided performance marketing marketplace connecting shoppers, publishers (cashback portals, coupon browser extensions, deal communities, and review sites), affiliate networks, and online merchants. Think Rakuten, PayPal Honey, TopCashback, Capital One Shopping, ShopBack, RetailMeNot, or Slickdeals. Unlike display advertising where brands pay for impressions (CPM) or clicks (CPC), affiliate marketing runs on **Cost Per Acquisition (CPA)** or **Cost Per Sale (CPS)**: the merchant only pays commission when a tracked user completes a qualifying purchase.

A cashback platform shares that affiliate commission directly with the shopper. If Nike pays an affiliate publisher 10% commission on a $100 pair of shoes ($10), a cashback portal might keep $3 as platform revenue and credit $7 to the shopper's cashback wallet. As an engineer, you are building a cross-domain attribution tracker operating across thousands of merchant checkouts you do not control, an asynchronous multi-network ingestion pipeline, a double-entry ledger holding funds across 30-to-120-day return windows, a browser extension rules engine, and a fraud prevention layer defending against coupon hijacking and return-after-payout abuse.

## Why Should You Care?

Affiliate attribution and cashback systems power a huge share of e-commerce customer acquisition, yet they operate under a uniquely hostile constraint: **you have zero server-side control over the merchant's checkout page**. Once a user clicks an outbound link or activates your extension, they leave your domain. You rely on HTTP 302 redirects, first-party cookies stored by merchant landing scripts, mobile deep-link routers, and delayed server-to-server (S2S) postbacks or batch CSV settlements from intermediary affiliate networks.

If tracking fails, users buy items and never receive promised cashback — destroying trust and flooding support with "Missing Cashback" claims. If your ledger state machine is flawed, you will pay out real cash for orders users subsequently returned to the merchant. Understanding click attribution, SKU commission tiering, Stand-Down compliance, and delayed financial settlement is essential for building growth engines, creator commerce, card-linked offers, or loyalty ecosystems.

## How It Works (The Business Flow)

### The Four-Party Value Chain

Very few cashback platforms integrate directly with 5,000 individual merchants. Instead, the ecosystem relies on **Affiliate Network Aggregators** sitting between merchants and publishers:

1. **Shopper**: Seeks the lowest net price via promo codes and percentage cashback.
2. **Publisher (Cashback Portal / Deal Aggregator / Influencer)**: Drives high-intent traffic to merchants and assigns each outbound click a unique tracking identifier (`SubID` / `ClickID`).
3. **Affiliate Network Aggregator (Impact, CJ Affiliate, Rakuten Advertising, Awin, Partnerize, ShareASale)**: Provides tracking infrastructure, standardizes contracts, collects gross commissions from merchants, takes a network override fee (10–20% of commission), and disburses net commissions to publishers.
4. **Merchant (Retailer / Brand)**: Integrates the network's conversion script or Server-to-Server (S2S) Orders API into checkout, validates returns/cancellations, and funds monthly commission invoices.

### Click Generation, SubID Minting & Outbound Redirect

When a logged-in shopper clicks "Shop Now — 8% Cashback" on a portal or clicks "Activate Cashback" in a browser extension:

1. **Snapshot Offer Terms**: Record the exact commission contract active at click time (e.g., "8% Apparel, 3% Sale Items, 0% Gift Cards") so in-flight shoppers are evaluated against the promised rate even if the merchant lowers rates two hours later.
2. **Mint a Unique `ClickID` (`SubID`)**: Generate a high-entropy identifier (UUIDv7 or ULID) and persist an immutable click log entry: `(click_id, user_id, merchant_id, network_id, rate_snapshot_id, client_ip_hash, user_agent, created_at)`.
3. **Construct Network Redirect URL**: Append `click_id` using each network's pass-through parameter — CJ uses `sid`, Impact uses `subId1`, Rakuten uses `u1`, Awin uses `clickref`, and Partnerize uses `pubref`.
4. **Execute Redirect Hop**: The browser follows an HTTP 302 chain: `Cashback Portal -> Affiliate Network Tracker -> Merchant Landing Page`. On the landing page, the merchant's first-party script reads the network parameter (`?irclickid=...` or `?cjevent=...`) and persists it in a first-party cookie or server session alongside the cart.

### Click-to-S2S-Postback Attribution Flow

Because Safari ITP, Firefox ETP, and ad blockers block third-party cookies, production affiliate systems rely on first-party landing parameters paired with **Server-to-Server (S2S) Postbacks**:

```html preview title="Click-to-S2S-Postback Attribution Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Click-to-S2S-Postback Attribution Flow</title>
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
      max-width: 1004px;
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
    svg { display: block; width: 100%; min-width: 1004px; }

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
    <h1>Click-to-S2S-Postback Attribution Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1004 940" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="35-cashback-affiliate-marketing-0-0-title 35-cashback-affiliate-marketing-0-0-desc">
        <title id="35-cashback-affiliate-marketing-0-0-title">Click-to-S2S-Postback Attribution Flow</title>
        <desc id="35-cashback-affiliate-marketing-0-0-desc">Sequence diagram for Click-to-S2S-Postback Attribution Flow illustrating relationships across Shopper, Cashback Platform, Affiliate Network (Impact / CJ / Awin), Merchant Storefront &amp; Order Service.</desc>
        <defs>
          <pattern id="35-cashback-affiliate-marketing-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="35-cashback-affiliate-marketing-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="35-cashback-affiliate-marketing-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="35-cashback-affiliate-marketing-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="35-cashback-affiliate-marketing-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#35-cashback-affiliate-marketing-0-0-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="110" y1="108" x2="110" y2="864" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="312" y1="108" x2="312" y2="864" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="520" y1="108" x2="520" y2="864" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="742" y1="108" x2="742" y2="864" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Shopper to Cashback Platform">
          <line class="dd-line-link" x1="110" y1="152" x2="312" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow-link)"/>
          <rect class="dd-mask" x="153" y="133" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="211" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CLICK &quot;ACTIVATE 8%…</text>
          <path class="dd-line-muted" d="M 312 200 H 348 V 224 H 314" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="356" y="206" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="418" y="215" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MINT SUBID (CLICK_9…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Cashback Platform to Shopper">
          <line class="dd-line-muted" x1="312" y1="256" x2="110" y2="256" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="149" y="237" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="211" y="246" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">302 REDIRECT TO NET…</text>
          <line class="dd-line-link" x1="110" y1="304" x2="520" y2="304" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow-link)"/>
          <rect class="dd-mask" x="163" y="285" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="211" y="294" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FOLLOW REDIRECT</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Affiliate Network to Affiliate Network">
          <path class="dd-line-muted" d="M 520 352 H 556 V 376 H 522" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="564" y="358" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="622" y="367" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MINT NETWORK CLICK…</text>
          <line class="dd-line-muted" x1="520" y1="408" x2="110" y2="408" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="149" y="389" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="211" y="398" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">302 REDIRECT TO MER…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Shopper to Merchant Storefront &amp; Order Service">
          <line class="dd-line-link" x1="110" y1="456" x2="742" y2="456" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow-link)"/>
          <rect class="dd-mask" x="149" y="437" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="211" y="446" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LAND ON PRODUCT PAGE</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Merchant Storefront &amp; Order Service to Merchant Storefront &amp; Order Servi">
          <path class="dd-line-muted" d="M 742 504 H 778 V 528 H 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="786" y="510" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="848" y="519" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PERSIST IRCLICKID=N…</text>
          <line class="dd-line-link" x1="110" y1="560" x2="742" y2="560" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow-link)"/>
          <rect class="dd-mask" x="149" y="541" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="211" y="550" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COMPLETE CHECKOUT (…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Merchant Storefront &amp; Order Service to Affiliate Network">
          <line class="dd-line-muted" x1="742" y1="608" x2="520" y2="608" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="573" y="589" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="631" y="598" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">S2S CONVERSION API…</text>
          <path class="dd-line-muted" d="M 520 656 H 556 V 680 H 522" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="564" y="662" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="622" y="671" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COMPUTE COMMISSION…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Affiliate Network to Cashback Platform">
          <line class="dd-line-muted" x1="520" y1="712" x2="312" y2="712" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="354" y="693" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="416" y="702" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">S2S POSTBACK WEBHOO…</text>
          <path class="dd-line-muted" d="M 312 760 H 348 V 784 H 314" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="356" y="766" width="112" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="412" y="775" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MATCH CLICK_99481…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Cashback Platform to Shopper">
          <line class="dd-line-accent" x1="312" y1="816" x2="110" y2="816" stroke="#bf4520" stroke-width="1.4" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow-accent)"/>
          <rect class="dd-mask" x="149" y="797" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="211" y="806" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUSH NOTIFY: &quot;$16.0…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="140" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="110" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shopper</text>
        <rect class="dd-mask" x="236" y="32" width="152" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="236" y="32" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="244" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="260" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="312" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cashback Platform</text>
        <rect class="dd-mask" x="444" y="32" width="152" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="444" y="32" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="452" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="466" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="520" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Affiliate Network</text>
        <text class="dd-txt-muted" x="520" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Impact / CJ / Awin</text>
        <rect class="dd-mask" x="652" y="32" width="180" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="652" y="32" width="180" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="660" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="678" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
        <text class="dd-txt-ink" x="742" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Merchant Storefront &amp;</text>
        <text class="dd-txt-ink" x="742" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Service</text>
        <line class="dd-rule" x1="40" y1="888" x2="964" y2="888" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="904" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="920" x2="68" y2="920" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="923" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="920" x2="212" y2="920" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
        <text class="dd-txt-muted" x="220" y="923" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="920" x2="352" y2="920" stroke="#bf4520" stroke-width="1.4" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="923" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### Commission Lifecycle State Machine

A tracked purchase is **not** settled cash. Because shoppers cancel orders, return items in a basket, or file chargebacks, every cashback transaction moves through a strict financial state machine over 30 to 120 days:

```html preview title="Commission Lifecycle State Machine"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Commission Lifecycle State Machine</title>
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
    <p class="eyebrow">State Machine · Product Growth</p>
    <h1>Commission Lifecycle State Machine</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 868" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="35-cashback-affiliate-marketing-1-1-title 35-cashback-affiliate-marketing-1-1-desc">
        <title id="35-cashback-affiliate-marketing-1-1-title">Commission Lifecycle State Machine</title>
        <desc id="35-cashback-affiliate-marketing-1-1-desc">State Machine diagram for Commission Lifecycle State Machine illustrating relationships across [start], Clicked, Untracked, Tracked_Pending and 4 related components.</desc>
        <defs>
          <pattern id="35-cashback-affiliate-marketing-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="35-cashback-affiliate-marketing-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="35-cashback-affiliate-marketing-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="35-cashback-affiliate-marketing-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="35-cashback-affiliate-marketing-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#35-cashback-affiliate-marketing-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 472,64 V 128" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 449,192 V 204 Q 449,212 441,212 H 384 Q 376,212 376,220 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 495,192 V 220 Q 495,228 503,228 H 560 Q 568,228 568,236 V 288" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 533,288 V 252 Q 533,244 541,244 H 562 a 6,6 0 0,1 12,0 H 595 Q 603,244 603,252 V 288" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 545,352 V 364 Q 545,372 537,372 H 380 Q 372,372 372,380 V 432" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 591,352 V 380 Q 591,388 583,388 H 580 Q 572,388 572,396 V 432" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 549,496 V 508 Q 549,516 541,516 H 484 Q 476,516 476,524 V 576" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 599,496 V 524 Q 599,532 607,532 H 660 Q 668,532 668,540 V 652 Q 668,660 660,660 H 507 Q 499,660 499,668 V 720" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 468,640 V 669 Q 468,676 461,676 H 460 Q 453,676 453,683 V 720" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 495,192 V 220 Q 495,228 503,228 H 560 Q 568,228 568,236 V 288"/>
        <rect class="dd-mask" x="480" y="90" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="528" y="99" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">USER ACTIVATES…</text>
        <rect class="dd-mask" x="384" y="244" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="434" y="253" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO POSTBACK WIT…</text>
        <rect class="dd-mask" x="482" y="209" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="532" y="218" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">S2S POSTBACK OR…</text>
        <rect class="dd-mask" x="520" y="225" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="568" y="234" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PARTIAL RETURN…</text>
        <rect class="dd-mask" x="408" y="379" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="458" y="388" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ORDER CANCELLED…</text>
        <rect class="dd-mask" x="580" y="404" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="628" y="413" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOCKING WINDOW…</text>
        <rect class="dd-mask" x="462" y="523" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="512" y="532" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">USER CASHES OUT…</text>
        <rect class="dd-mask" x="534" y="667" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="584" y="676" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LATE CHARGEBACK…</text>
        <rect class="dd-mask" x="461" y="692" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="511" y="701" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST-PAYOUT REV…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="472" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Clicked">
          <rect class="dd-mask" x="396" y="128" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="396" y="128" width="152" height="64" rx="8" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="404" y="134" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="422" y="143" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="472" y="171" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Clicked</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Untracked, Tracked_Pending">
          <rect class="dd-mask" x="300" y="288" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="288" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="308" y="294" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="326" y="303" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="376" y="331" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Untracked</text>
          <rect class="dd-mask" x="492" y="288" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="492" y="288" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="500" y="294" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="518" y="303" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="568" y="331" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tracked_Pending</text>
          <text class="dd-wm-accent" x="636" y="346" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Rejected, Confirmed_Payable">
          <rect class="dd-mask" x="296" y="432" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="296" y="432" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="304" y="438" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="322" y="447" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="372" y="475" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rejected</text>
          <rect class="dd-mask" x="488" y="432" width="160" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="432" width="160" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="496" y="438" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="514" y="447" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="568" y="475" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Confirmed_Payable</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Withdrawn">
          <rect class="dd-mask" x="396" y="576" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="576" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="582" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="591" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="472" y="619" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Withdrawn</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Clawback">
          <rect class="dd-mask" x="396" y="720" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="720" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="726" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="735" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="472" y="763" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Clawback</text>
        </g>
        <line class="dd-rule" x1="40" y1="816" x2="920" y2="816" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="832" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="844" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="852" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="844" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="852" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="844" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="852" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

In affiliate marketing, a network marking a transaction "Approved/Locked" only means the return validation window expired; the merchant still must pay their monthly invoice. Under **Sequential Liability** clauses, if a retailer goes bankrupt before paying the network, the network will not pay the publisher. Mature platforms either wait for cash receipt (`Cleared`) or hold a statistical **Cashback Liability Reserve** to absorb merchant defaults.

### SKU-Level Tiered Commissions & Commissionable Subtotal

Conversion payloads are calculated at the **SKU line-item level** on the **Net Commissionable Subtotal**:

- **Excluded Charges**: Sales tax, VAT/GST, shipping fees, and gift-wrapping are stripped before calculating commission. A $100 jacket with $10 shipping and $9 tax ($119 total) has a $100 commissionable subtotal.
- **Category & SKU Tiers**: A single department store order might include cosmetics (12% commission), a designer handbag (4%), and an Apple iPad (0% excluded brand). The ingestion engine computes cashback per line item.
- **Customer Status Modifiers**: Merchants pay a premium for **New-to-File (NTF)** customers (e.g., 10% for first-time brand buyers vs. 2% for returning customers).
- **FX Conversion**: When a merchant reports in EUR/GBP and the user's wallet is in USD, record the spot FX rate at tracking time for display and reconcile the realized FX rate upon settlement.

### Browser Extension Mechanics: Auto-Activation & Coupon Testing

Browser extensions intercept shoppers who forgot to visit the cashback portal first:

1. **Merchant Domain Matching**: The background service worker syncs a ruleset of merchant domains, URL exclusions (ignoring `/login`, `/account`), and DOM selectors for checkout promo inputs.
2. **Stand-Down Check**: Before showing an "Activate Cashback" banner, the extension inspects navigation history and URL parameters to ensure compliance with network Stand-Down rules.
3. **Automated Coupon Applier**: When the user clicks "Try Codes" at checkout, the content script sequentially tests candidate promo codes against the merchant's cart input or internal XHR endpoint, measures cart price deltas, and re-applies the code that yields the highest net savings.

### Payout Settlement & Gift Card Multiplier Arbitrage

Once funds reach `Confirmed_Payable` and cross the minimum payout threshold ($5–$10), users withdraw via:

- **Direct Cash Rails**: PayPal Payouts, Venmo, ACH, SEPA, or Alipay/WeChat Pay.
- **Gift Card Multiplier Arbitrage**: Platforms buy digital gift cards in bulk from aggregators (Tango Card, Blackhawk, Tillo) at a 5–12% corporate discount. Offering a user a "$53 Amazon/Sephora Gift Card" for $50.00 of payable cashback gives the shopper a 6% bonus while the platform still captures an extra 2–4% margin and avoids ACH/PayPal fees.

## Key Terms You'll Hear

| Term | What It Means |
| --- | --- |
| **SubID / ClickID** | Unique identifier minted by the publisher on every outbound click (`sid`, `u1`, `subId1`, `clickref`) to tie a future conversion back to a specific user. |
| **S2S Postback (Conversion API)** | Server-to-server HTTP webhook fired from merchant to affiliate network (and network to publisher) on purchase, bypassing browser cookie restrictions. |
| **Affiliate Network Aggregator** | Intermediaries like Impact, CJ Affiliate, Rakuten Advertising, Awin, and Partnerize managing tracking, contracts, and billing across merchants and publishers. |
| **Last-Click vs. Multi-Touch** | In **Last-Click** (industry default), the final affiliate touchpoint before checkout wins 100% of commission. In **Multi-Touch**, credit is split across discovery and closing touchpoints. |
| **EPC (Earnings Per Click)** | Revenue metric `(Total Commission / Outbound Clicks) * 100` used to optimize merchant placement and deal ranking. |
| **Clawback / Reversal** | Cancellation or deduction of a previously tracked or paid commission due to product return, order cancellation, or chargeback. |
| **Cashback Liability Reserve** | Restricted balance-sheet reserve held to cover users' unwithdrawn `Available` balances and post-payout clawbacks. |
| **Stand-Down Rule** | Network compliance rule prohibiting browser extensions from popping up or overwriting attribution cookies when another affiliate already referred the session. |
| **Universal Link Deep-Linking** | iOS Universal Links and Android App Links that route mobile clicks into native merchant apps while preserving `ClickID` via a Mobile Measurement Partner (Branch, Button, AppsFlyer). |
| **Locking Window** | Contractual period (30–90 days post-purchase) during which a merchant can amend or reject a pending commission for returns. |
| **New-to-File (NTF)** | A shopper buying from a merchant for the first time, often earning 2x–5x higher commission than returning buyers. |
| **Breakage** | Confirmed cashback earned by users that is never withdrawn due to account abandonment. |

## Common Patterns

### Pattern 1: Multi-Network Adapter & Unified Ingestion Pipeline

Every network uses different payloads: Impact sends real-time JSON webhooks (`ActionId`, `SubId1`), CJ uses GraphQL/REST Commission Detail APIs (`orderId`, `sid`), and Awin/Rakuten combine S2S pings with daily CSV/SFTP settlement batches. Normalize all inbound feeds through an **Adapter Layer** into a canonical `ConversionEvent` schema keyed idempotently on `(network_id, network_transaction_id, order_id, line_item_seq)`.

### Pattern 2: Snapshot-Isolated Commission Contract Engine

Never compute user cashback using the merchant's *current* commission rate when the S2S webhook arrives hours or days later. During 2-hour "Double Cashback Flash Events" (15% instead of 5%), bind each `click_id` to an immutable `rate_card_version_id` at click time and evaluate incoming conversions against that snapshot.

### Pattern 3: Two-Bucket Double-Entry Cashback Ledger

Never store user balance as a single mutable float column. Use an append-only double-entry ledger with isolated user accounts:
- `USER_PENDING`: Tracks orders inside the merchant return window. Non-withdrawable.
- `USER_AVAILABLE`: Credited via atomic journal transfer (`USER_PENDING -> USER_AVAILABLE`) once locking clears.
- `USER_PAYOUT_HOLD`: Escrows funds while an async PayPal/ACH payout is in flight; rolls back to `USER_AVAILABLE` on rail failure.

### Pattern 4: Hybrid Push-Webhook + Sliding-Window Reconciliation Sweeper

Real-time S2S postbacks power instant user notifications, but webhooks drop during outages and merchants process offline returns via nightly ERP batches. Pair S2S webhooks with a **Sliding-Window Reconciliation Sweeper** that polls trailing 90-day transaction status diffs (`PENDING -> APPROVED`, `PENDING -> DECLINED`, `APPROVED -> AMENDED`) from each network API every 6 hours.

## Industry War Stories & Non-Obvious Best Practices

### 1. Promo-Code Attribution Wipeout (Unapproved Influencer Coupons)

**The Failure Mode**: A shopper clicks through your cashback portal to buy a $300 blender, setting your affiliate `ClickID`. At checkout, the shopper finds an influencer promo code (`FITNESS20`) on TikTok and applies it. The purchase completes, yet your platform receives **$0 commission** (or the pending commission is declined 30 days later), and the user angrily demands their missing cashback.

**Why It Happens**: E-commerce backends and affiliate networks enforce **Promo-Code Attribution (Clickless Tracking)** and **Channel Deduplication**. Codes like `FITNESS20` are bound exclusively to an influencer agency in the merchant's order system. Applying that code at checkout either reassigns 100% of attribution credit to the influencer (overwriting your click cookie) or flags the order as unauthorized coupon + cashback stacking, voiding the affiliate payout.

**The Production Fix**:
- Sync each network's official **Approved Promotional Deals / Coupon Feed API** hourly and whitelist only those codes as "Cashback-Safe."
- In your browser extension, attach a DOM listener to the merchant's promo input field. If the user pastes an external code not in your Approved Vault, display an immediate inline alert: *"Warning: Promo code `FITNESS20` is not approved for cashback and will void your 8% reward."*
- Log applied promo codes in extension checkout telemetry so support tickets automatically identify unapproved coupon wipeouts.

### 2. Browser Extension Last-Click Hijacking & Stand-Down Compliance

**The Failure Mode**: Aggressive browser extensions used to wait until a shopper reached `/checkout`, display a benign modal ("No coupons found, click OK"), and silently trigger a hidden background tab or `iframe` hop through their affiliate link. That overwrite stole `last_click` attribution milliseconds before order submission — wiping out commissions for creators and review sites that referred the shopper, leading to network bans and class-action lawsuits.

**Why It Happens**: Under Last-Click attribution, whoever writes the affiliate cookie last takes 100% of the payout. Because extensions observe every page load, an unrestrained extension can always hijack the final touchpoint. To prevent this, the IAB and networks (CJ, Impact, Rakuten, Awin) enforce strict **Stand-Down Rules**.

**The Production Fix**:
- Implement a deterministic **Affiliate Traffic Detector & Stand-Down State Machine** in the extension's background service worker.
- Inspect tab navigation chains (`chrome.webNavigation`) for affiliate domains and parameters (`anrdoezrs.net`, `ojrq.net`, `awin1.com`, `irclickid`, `cjevent`, `awc`, `utm_medium=affiliate`).
- When a competing affiliate referral is detected, place that merchant domain into a `STAND_DOWN` lock for the session (30–60 minutes), suppressing auto-activation prompts and background redirects unless the user explicitly clicks the extension toolbar icon.
- Persist signed audit logs of activation triggers (`USER_TOOLBAR_CLICK` vs `ORGANIC_DIRECT_NAV`) to pass network compliance audits.

### 3. Mobile WebView to Native App Universal Link Tracking Loss

**The Failure Mode**: Your desktop web portal tracks 96% of orders, but when mobile users tap "Shop at Nike / Walmart / Sephora" inside your iOS or Android app, **over 40% of mobile purchases fail to track**.

**Why It Happens**: When a mobile user taps an affiliate redirect (`https://www.merchant.com/?irclickid=net_7721`), **iOS Universal Links** or **Android App Links** intercept the URL and launch the merchant's native app directly, bypassing the mobile browser. Unless the merchant's native app integrates a Mobile Measurement Partner (MMP) SDK (Branch, Button, AppsFlyer, Adjust) configured to parse incoming Universal Link parameters and forward `irclickid` to native checkout APIs, the `SubID` is dropped during OS handoff.

**The Production Fix**:
- Route mobile links through a mobile commerce deep-linking router (**Button** or **Branch Affiliate**) that wraps affiliate URLs into MMP-compatible deep links passing `SubID` into the merchant app's native SDK.
- Track a real-time **Native App Attribution Health Ratio** (`mobile_conversion_rate / desktop_conversion_rate`) per merchant.
- For "App-Blind Merchants" whose native apps drop affiliate parameters, keep the session inside an in-app browser (`SFSafariViewController` / `Chrome Custom Tabs`) or show an explicit banner: *"Complete your purchase in this browser window — switching to the merchant's app will disable cashback tracking."*

### 4. Missing-Cashback Ticket Reconciliation & High-Trust Instant Credit Tiers

**The Failure Mode**: Ad blockers, Safari ITP 24-hour/7-day storage purges, and cross-device journeys cause 3–8% of legitimate orders to go untracked. When users file a "Missing Cashback" ticket, affiliate network manual inquiry queues take **45 to 90 days** to resolve, causing high user churn.

**The Production Fix**:
- Build an automated **Missing-Cashback Triage & Instant Credit Engine** evaluating four signals on claim submission:
  1. **Verified Pre-Order Click**: Confirm an outbound `click_id` exists for `(user_id, merchant_id)` within 5 minutes to 24 hours prior to the receipt timestamp.
  2. **Automated Receipt Parsing**: Validate DKIM/SPF signatures on forwarded confirmation emails or OCR uploaded invoices to extract `order_id`, `subtotal`, `timestamp`, and applied promo codes.
  3. **User Trust Tiering**: Score the user based on account age, settled `Confirmed_Payable` history, and prior claim rejection ratio.
  4. **Provisional Goodwill Credit**: For High-Trust users claiming under a cap (e.g., $\le$ $25), **instantly credit their wallet** from a *Goodwill Budget Pool* while submitting the network inquiry asynchronously in the background, recouping the pool when the network settles 60 days later.

### 5. Affiliate Self-Referral & Return-After-Payout Fraud

**The Failure Mode**: Fraud rings open hundreds of sockpuppet accounts to abuse "Refer a Friend — Get $30 when they spend $50" promos, or buy refundable travel/electronics with a 30-day affiliate lock window, cash out on Day 31, and return the item in-store on Day 35 where offline returns fail to trigger S2S clawbacks.

**The Production Fix**:
- **Consumption-Date Locking for Travel**: For hotels, flights, and events, never start the lock timer on `booking_date`; hold cashback in `Tracked_Pending` until `checkout_or_event_date + 14 days`.
- **Dynamic Category Hold Extensions**: Override short network auto-lock windows (30 days) in your internal ledger to match the merchant's actual consumer return policy (60–90 days, especially during Q4 holiday windows).
- **Payout Instrument & Graph Deduplication**: Enforce a lifetime 1-to-1 binding between a withdrawal instrument (PayPal email, bank account hash, Venmo handle) and a single user ID, and run graph clustering across `(device_fingerprint, ip_subnet, shipping_address_hash, card_bin_last4)` before unlocking referral bounties.

## Gotchas

- **Ad blockers block affiliate redirect domains**: Blocklists (EasyList, Pi-hole) block domains like `dpbolvw.net` and `tkqlhce.com`, causing `ERR_BLOCKED_BY_CLIENT` errors on click. Detect blocked redirects and guide users to allowlist your bounce domain or use your mobile app.
- **Gift card payment exclusions**: Most merchants pay 0% when buying gift cards and also pay 0% on orders *paid for* with a gift card or store credit. Surface these exclusions clearly before redirect.
- **Multi-shipment webhooks dropping line items**: Retailers like Amazon and Target fire S2S webhooks **upon shipment**, not checkout. A single `order_id` split into 3 shipments sends 3 webhooks days apart. Never key idempotency on `order_id` alone; always use `(network_id, network_tx_id, line_item_id)`.
- **Tax classification (Rebates vs. Bounties)**: In the US, percentage cashback on a purchase is a **non-taxable price adjustment**, whereas referral/signup bonuses are **taxable income** requiring W-9 collection and 1099-MISC reporting at $\ge$ $600/year. Tag every ledger entry with `REBATE_NON_TAXABLE` vs `BOUNTY_TAXABLE`.

## Quick Reference

```text
Four-Party Ecosystem:
  Shopper -> Publisher (Cashback Portal / Extension) -> Affiliate Network -> Merchant

Core Attribution Identifiers:
  Portal ClickID (SubID) <---> Network ClickID (irclickid / cjevent / awc) <---> Merchant OrderID

Network Pass-Through Parameter Names:
  Impact: subId1, subId2 | CJ: sid | Rakuten: u1 | Awin: clickref | Partnerize: pubref

Commission Lifecycle State Machine:
  Clicked -> Tracked_Pending -> Confirmed_Payable -> Withdrawn
          \-> Untracked (Missing Claim)
                             \-> Amended (Partial Return)
                             \-> Rejected (Cancelled / Unapproved Coupon)
                                                  \-> Clawback (Post-Payout Reversal)

Cashback Calculation Formula:
  Commissionable_Subtotal = Gross_Order_Total - Tax - Shipping - Gift_Wrap - Excluded_SKUs
  Gross_Commission        = SUM(Line_Item_Subtotal * Category_Rate * Customer_Tier_Multiplier)
  User_Cashback           = Gross_Commission * User_Share_Ratio (from Click-Time Rate Snapshot)

Double-Entry User Ledger Buckets:
  USER_PENDING      -> Tracked orders still inside merchant return/lock window
  USER_AVAILABLE    -> Cleared & funded rewards ready for withdrawal
  USER_PAYOUT_HOLD  -> Locked during in-flight PayPal / ACH / Gift Card redemption
```
