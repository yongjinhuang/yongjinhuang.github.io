# CRM, RevOps & Enterprise CPQ (Lead-to-Cash Systems)

## What Is It?

A **Lead-to-Cash (L2C)** architecture connects a company's customer acquisition engine (**CRM** and **RevOps** automation) with its commercial contracting engine (**CPQ — Configure, Price, Quote**) and downstream billing, provisioning, and ERP ledgers. While a self-serve B2C checkout simply charges a credit card for a fixed monthly plan, enterprise B2B sales involve corporate hierarchies, multi-touch sales cycles, custom-negotiated multi-year ramp contracts, mid-term seat add-ons (**co-terming**), multi-department discount approvals, and bi-directional synchronization between product databases and external CRMs like Salesforce or HubSpot.

From a systems engineering perspective, building RevOps and CPQ infrastructure means designing an event-driven, financially exact state machine where marketing signals, product usage telemetry, sales rep actions, legal redlines, and billing schedules stay strictly consistent without causing infinite webhook sync loops or penny-level proration discrepancies.

## Why Should You Care?

Every B2B SaaS company moving upmarket from self-serve ($20/month) to enterprise contracts ($50,000–$5,000,000/year) hits the same architectural wall: hardcoded Stripe plans cannot model how enterprise buyers purchase software. Procurement teams demand **Multi-Year Ramp Deals** (e.g., 100 seats in Year 1, 250 in Year 2, 500 in Year 3), **Co-Termed Add-Ons** (buying 100 more seats mid-contract that expire on the same day as the master agreement), and custom terms (Net-60, quarterly billing, custom overage rates).

If your engineering team treats CRM sync and CPQ math as an afterthought:
- **Infinite Webhook Echo Loops** between your production database and Salesforce will exhaust API governor limits in minutes and halt operations.
- **Broken Lead-to-Account (L2A) Matching** will route a subsidiary lead from "Instagram LLC" to a junior SDR when a Strategic AE is already negotiating a $2M master agreement with parent company "Meta Platforms, Inc."
- **Naive Proration Math** on mid-contract amendments will miscalculate invoices, corrupt ARR (Annual Recurring Revenue) reporting, and fail financial audits.

## How It Works (The Business Flow)

### End-to-End Lead-to-Cash & PQL Lifecycle

```html preview title="End-to-End Lead-to-Cash & PQL Lifecycle"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>End-to-End Lead-to-Cash &amp; PQL Lifecycle</title>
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
    <h1>End-to-End Lead-to-Cash &amp; PQL Lifecycle</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 2144" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="39-crm-revops-cpq-0-0-title 39-crm-revops-cpq-0-0-desc">
        <title id="39-crm-revops-cpq-0-0-title">End-to-End Lead-to-Cash &amp; PQL Lifecycle</title>
        <desc id="39-crm-revops-cpq-0-0-desc">Architecture diagram for End-to-End Lead-to-Cash &amp; PQL Lifecycle illustrating relationships across Inbound Form / Signup, Waterfall Enrichment (Clearbit / ZoomInfo / Apollo), Product Telemetry (Warehouse / Reverse ETL), </desc>
        <defs>
          <pattern id="39-crm-revops-cpq-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="39-crm-revops-cpq-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="39-crm-revops-cpq-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="39-crm-revops-cpq-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="39-crm-revops-cpq-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#39-crm-revops-cpq-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="228" y="48" width="484" height="284" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="240" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="306" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">1. CAPTURE &amp; ENRICHME…</text>
        <rect class="dd-zone" x="348" y="408" width="248" height="300" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="360" y="412" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="426" y="421" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">2. L2A HIERARCHY &amp; RO…</text>
        <rect class="dd-zone" x="344" y="768" width="256" height="792" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="356" y="772" width="124" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="418" y="781" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">3. OPPORTUNITY &amp; CPQ</text>
        <rect class="dd-zone" x="224" y="1620" width="496" height="456" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="236" y="1624" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="302" y="1633" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">4. EXECUTION, PROVISI…</text>
        <path class="dd-line-muted" d="M 358,132 V 166 Q 358,172 352,172 H 352 Q 346,172 346,178 V 256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 592,136 V 185 Q 592,188 595,188 H 595 Q 598,188 598,191 V 256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 350,316 V 344 Q 350,352 358,352 H 433 Q 441,352 441,360 V 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 602,316 V 360 Q 602,368 594,368 H 511 Q 503,368 503,376 V 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,512 V 548 H 476 V 616" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 468,692 V 725 Q 468,728 465,728 H 465 Q 462,728 462,731 V 796" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,856 V 892 H 484 V 960" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 465,1020 V 1053 Q 465,1056 468,1056 H 469 Q 472,1056 472,1059 V 1124" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#39-crm-revops-cpq-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 509,1192 V 1220 Q 509,1228 517,1228 H 732 Q 740,1228 740,1236 V 1396 Q 740,1404 732,1404 H 505 Q 497,1404 497,1412 V 1488" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 451,1192 V 1241 Q 451,1244 454,1244 H 455 Q 458,1244 458,1247 V 1312" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 470,1368 V 1413 Q 470,1420 463,1420 H 462 Q 455,1420 455,1427 V 1488" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,1544 V 1580 H 470 V 1648" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 470,1708 V 1812" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 431,1868 V 1896 Q 431,1904 423,1904 H 350 Q 342,1904 342,1912 V 1996" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 493,1868 V 1912 Q 493,1920 501,1920 H 600 Q 608,1920 608,1928 V 1988" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 465,1020 V 1053 Q 465,1056 468,1056 H 469 Q 472,1056 472,1059 V 1124"/>
        <rect class="dd-mask" x="570" y="1385" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="618" y="1394" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">&lt;= 15% &amp; NET-30</text>
        <rect class="dd-mask" x="466" y="1272" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="516" y="1281" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">&gt; 15% OR CUSTOM…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Inbound Form / Signup, Waterfall Enrichment, Product Telemetry">
          <rect class="dd-mask" x="264" y="76" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="264" y="76" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="358" y="108" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Inbound Form / Signup</text>
          <rect class="dd-mask" x="244" y="256" width="204" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="244" y="256" width="204" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="346" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Waterfall Enrichment</text>
          <text class="dd-txt-muted" x="346" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Clearbit / ZoomInfo / Apollo)</text>
          <rect class="dd-mask" x="504" y="76" width="176" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="504" y="76" width="176" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="592" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Product Telemetry</text>
          <text class="dd-txt-muted" x="592" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Warehouse / Reverse ETL)</text>
          <rect class="dd-mask" x="500" y="256" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="256" width="196" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="598" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PQL Scoring Engine</text>
          <text class="dd-txt-muted" x="598" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Workspace Velocity &amp; Gates)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Lead-to-Account (L2A) Matcher">
          <rect class="dd-mask" x="372" y="436" width="200" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="436" width="200" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="463" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Lead-to-Account (L2A)</text>
          <text class="dd-txt-ink" x="472" y="478" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Matcher</text>
          <text class="dd-txt-muted" x="472" y="496" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Domain + D&amp;B DUNS Hierarchy)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Territory &amp; Weighted Round-Robin, CRM Opportunity">
          <rect class="dd-mask" x="364" y="616" width="216" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="616" width="216" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="643" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Territory &amp; Weighted</text>
          <text class="dd-txt-ink" x="472" y="658" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Round-Robin</text>
          <text class="dd-txt-muted" x="472" y="676" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(15-Min Speed-to-Lead SLA Timer)</text>
          <rect class="dd-mask" x="372" y="796" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="796" width="196" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="822" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CRM Opportunity</text>
          <text class="dd-txt-muted" x="470" y="840" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Discovery -&gt; Technical Win)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: CPQ Quote Builder">
          <rect class="dd-mask" x="360" y="960" width="224" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="960" width="224" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="986" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CPQ Quote Builder</text>
          <text class="dd-txt-muted" x="472" y="1004" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Bundles, MDQ Ramp, Co-Term Math)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Approval Matrix, Deal Desk + VP Sales + Legal + CFO">
          <rect class="dd-mask" x="380" y="1124" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="380" y="1124" width="184" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="388" y="1130" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="408" y="1139" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="472" y="1161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Approval Matrix</text>
          <text class="dd-txt-muted" x="472" y="1179" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Discount / Terms / Legal)</text>
          <rect class="dd-mask" x="372" y="1312" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="1312" width="196" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="1337" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Deal Desk + VP Sales +</text>
          <text class="dd-txt-ink" x="470" y="1352" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Legal + CFO</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Auto-Approved">
          <rect class="dd-mask" x="404" y="1488" width="136" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1488" width="136" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="1520" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Auto-Approved</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: E-Signature Execution, Closed-Won Order Event">
          <rect class="dd-mask" x="376" y="1648" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1648" width="188" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="1674" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">E-Signature Execution</text>
          <text class="dd-txt-muted" x="470" y="1692" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(DocuSign / Ironclad)</text>
          <rect class="dd-mask" x="372" y="1812" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="1812" width="196" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="1844" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Closed-Won Order Event</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Entitlement Provisioning, Billing &amp; ERP Sync">
          <rect class="dd-mask" x="240" y="1996" width="212" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="240" y="1996" width="212" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="346" y="2022" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Entitlement Provisioning</text>
          <text class="dd-txt-muted" x="346" y="2040" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Seat Caps, Feature Flags)</text>
          <rect class="dd-mask" x="504" y="1988" width="200" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="1988" width="200" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="604" y="2014" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Billing &amp; ERP Sync</text>
          <text class="dd-txt-muted" x="604" y="2032" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Invoices, RevRec, Commission</text>
          <text class="dd-txt-muted" x="604" y="2045" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Split)</text>
        </g>
        <line class="dd-rule" x1="40" y1="2092" x2="920" y2="2092" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="2108" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="2120" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="2128" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="2120" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="2128" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="2120" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="2128" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 1. Lead Capture & Waterfall Enrichment

When a prospect signs up or submits a "Contact Sales" form, the ingestion service captures first-touch and last-touch attribution (`utm_source`, `utm_campaign`, `gclid`, referrer URL) alongside identity fields. Because long forms destroy conversion rates, modern systems ask only for a work email and run an **asynchronous enrichment waterfall**:
1. **Identity Normalization & Deduplication**: Strip plus-addressing (`alice+test@acme.com` -> `alice@acme.com`), filter consumer domains (`gmail.com`, `yahoo.com`, `qq.com`), and compute an idempotency key on the normalized email.
2. **Multi-Vendor Waterfall**: Query Provider A (Clearbit) with a 1,500ms timeout. If firmographics (`employee_count`, `estimated_arr`, `industry`, `hq_country`, `duns_number`) are missing, fall back to Provider B (ZoomInfo) and Provider C (Apollo).
3. **Domain Caching**: Cache company firmographics by normalized domain (`acme.com`) for 30 days so 50 employees signing up from one enterprise do not trigger 50 redundant API calls.

### 2. Lead-to-Account (L2A) D&B Parent-Child Hierarchy Matching

A raw lead rarely maps 1-to-1 to a CRM Account by email domain alone. Global enterprises operate hundreds of subsidiaries and acquired brands with distinct domains (`youtube.com`, `deepmind.com`, `waymo.com` under Alphabet Inc.; `twitch.tv`, `audible.com` under Amazon).

To prevent channel conflict where multiple reps pitch the same conglomerate independently, the L2A engine resolves the **Dun & Bradstreet (D&B) Corporate Family Tree** using the 9-digit **DUNS Number**:

```
Ultimate Global Parent: Alphabet Inc. (DUNS: 00-123-4567) [Owner: Strategic AE - Global]
 ├── Domestic Parent: Google LLC (DUNS: 00-234-5678) [Owner: Enterprise AE - US West]
 │    └── Branch / Division: Google Cloud EMEA (DUNS: 00-345-6789) [Owner: Enterprise AE - EMEA]
 └── Subsidiary: Looker Data Sciences, Inc. (DUNS: 00-888-9999)
```

The deterministic L2A matching pipeline runs in four prioritized passes:
1. **Exact Domain + Contact Match**: Match against active CRM Contacts and Account `website_domain` arrays.
2. **D&B DUNS Exact Match**: Match enriched `duns_number` to an existing CRM Account's `duns_number`.
3. **D&B Parent Hierarchy Traversal**: If the subsidiary DUNS is absent, traverse upward (`parent_duns` -> `domestic_ultimate_duns` -> `global_ultimate_duns`). Inspect the parent's `account_buying_policy`:
   - **Centralized Buying Policy**: Attach the lead to the Global Parent Account and route to the Global Strategic AE.
   - **Regional / Subsidiary Autonomy Policy**: Auto-create a child Account linked via `parent_account_id` and route to the regional territory owner.
4. **Fuzzy Legal Name + Geo Normalization**: Strip legal suffixes (`Inc.`, `Corp.`, `GmbH`, `Pte. Ltd.`), normalize Unicode, and combine Jaro-Winkler similarity with HQ country/state confirmation.

### 3. Territory & Round-Robin SLA Routing

Once a lead is matched to an Account, the routing state machine assigns an owner:
- **Named Account Override**: If the matched Account (or Ultimate Parent) is on a Strategic Named Account list, assign immediately to the designated AE.
- **Territory Segmentation**: Partition leads by `Geo Region` (AMER, EMEA, APAC) $\times$ `Segment` (SMB: 1–99, Mid-Market: 100–999, Enterprise: 1,000+) $\times$ `Vertical` (Healthcare/FedRAMP).
- **Weighted Round-Robin Queue**: Assign leads using a weighted Deficit Round-Robin algorithm accounting for **Rep Ramp Weight** (`0.5` ramping vs `1.0` full quota), **Calendar/OOO Availability** (skipping reps on PTO or in customer meetings), and **Active Working Caps** (pausing reps with $>25$ unworked `New` leads).
- **Speed-to-Lead SLA Enforcement**: High-intent inbound leads ("Request a Demo") start a **15-minute business-hours SLA timer**:
  - **T + 10 mins** (No outbound call/email logged): Send high-priority Slack escalation alert to the assigned rep.
  - **T + 15 mins** (SLA Breach): Atomically revoke ownership, log an `sla_breach_event`, and re-assign the lead to the next available rep in the pool.

### 4. Product-Qualified Leads (PQLs)

In Product-Led Sales (PLS) companies (Slack, Datadog, Figma), top-converting leads come from self-serve workspaces exhibiting enterprise buying signals inside the product. A **PQL Engine** ingests telemetry (via Kafka or Warehouse Reverse ETL like Census/Hightouch) across three dimensions:
1. **Firmographic Fit**: Is the workspace registered to an enterprise domain (>500 employees, target industry)?
2. **Usage Velocity & Breadth**: Did active seats grow $>40\%$ week-over-week, span $\ge 3$ departments, or surpass $80\%$ of free-tier API/storage quotas?
3. **High-Intent Feature Gate Hits**: Did an admin view Enterprise Pricing 3 times in 48 hours, click the locked **SAML SSO / SCIM** toggle, or try to export an **Audit Log**?

Crossing the composite threshold (`Fit >= 70 AND (Usage >= 80 OR IntentGateHit)`) creates a **PQL Opportunity** in the CRM, injects a JSON snapshot of workspace telemetry (`active_seats`, `top_features`, `quota_pct`) into the AE's CRM view, and suppresses generic marketing drip emails.

### 5. CPQ (Configure-Price-Quote) & Approval Matrices

When an Opportunity moves to proposal stage, reps use a **CPQ Engine** to guarantee structural and financial validity:
- **Configure (Product Dependency Graph)**: Enforces *Requires* rules (`Enterprise Security Add-On` requires `Enterprise Base`), *Excludes* rules (`Self-Hosted` excludes `Managed Cloud`), and *Ratio* rules (1 mandatory `Dedicated TAM` SKU per 500 `Seats`).
- **Price (Price Books & Margin Floors)**: Applies tiered/volume formulas, multi-currency FX price books, and real-time **Gross Margin** checks (subtracting COGS like LLM token costs or dedicated cloud clusters).
- **Quote Approval Matrix**: Evaluates quotes across governance axes before unlocking PDF/DocuSign generation:

| Approval Dimension | Self-Approval (AE) | Manager / Director | Deal Desk + VP Sales | Legal + CFO Sign-Off |
| :--- | :--- | :--- | :--- | :--- |
| **Software Discount %** | $0\% - 15\%$ | $15.01\% - 25\%$ | $25.01\% - 40\%$ | $> 40\%$ or margin floor breach |
| **Payment & Billing Terms** | Annual Upfront, Net-30 | Net-45 | Semi-Annual, Net-60 | Quarterly/Monthly, Net-90+ |
| **Legal / MSA Redlines** | Standard MSA | Minor venue change | Custom SLA credits | Unlimited liability / IP indemnity |
| **Ramp / Termination** | Standard multi-year | Year-1 ramp $\le 20\%$ | Steep multi-year ramp | Convenience termination (opt-out) |

Approvals run as a **Hybrid DAG**: Deal Desk, Legal, and InfoSec evaluate in **parallel**, while VP Sales and CFO approve **sequentially** after Deal Desk clearance. Any edit to quote quantities, discounts, or terms invalidates active sign-offs and resets the DAG.

### 6. Multi-Year Ramp Deals & Mid-Contract Co-Terming Math

Enterprise customers frequently negotiate **Multi-Dimensional Quoting (MDQ) Ramp Deals** with stepped annual quantities, and later execute **Mid-Contract Add-Ons** that must **co-term** (share the exact expiration date) with the master contract.

```html preview title="Year Enterprise Ramp Contract + Month-18 Co-Termed Add-On"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Year Enterprise Ramp Contract + Month-18 Co-Termed Add-On</title>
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
    svg { width: 100%; min-width: 1000px; display: block; }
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
    <p class="eyebrow">ENTERPRISE CPQ · RAMP &amp; CO-TERMING</p>
    <h1>Year Enterprise Ramp Contract + Month-18 Co-Termed Add-On</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1000 424" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="enterprise-ramp-coterm-gantt-title enterprise-ramp-coterm-gantt-desc">
        <title id="enterprise-ramp-coterm-gantt-title">Year Enterprise Ramp Contract + Month-18 Co-Termed Add-On</title>
        <desc id="enterprise-ramp-coterm-gantt-desc">Gantt timeline of a 3-year multi-dimensional quoting ramp deal with a Month-18 prorated seat add-on co-termed to contract expiration.</desc>
        <defs>
          <pattern id="enterprise-ramp-coterm-gantt-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="enterprise-ramp-coterm-gantt-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="enterprise-ramp-coterm-gantt-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="enterprise-ramp-coterm-gantt-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="enterprise-ramp-coterm-gantt-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#enterprise-ramp-coterm-gantt-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="20" y="68" width="960" height="156" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="32" y="88" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="600" letter-spacing="0.16em" fill="#4f5d75">01 · MASTER RAMP (MDQ)</text>
        <rect class="dd-zone" x="20" y="236" width="960" height="116" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="32" y="256" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="600" letter-spacing="0.16em" fill="#bf4520">02 · MID-TERM AMENDMENT (CO-TERMED)</text>
        <line class="dd-rule" x1="256" y1="56" x2="976" y2="56" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="256" y="46" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.08em" fill="#5a6580">2025-01</text>
        <line class="dd-rule" x1="256" y1="56" x2="256" y2="352" stroke="rgba(45,49,66,0.10)" stroke-width="1"/>
        <text class="dd-txt-soft" x="376" y="46" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.08em" fill="#5a6580">2025-07</text>
        <line class="dd-rule" x1="376" y1="56" x2="376" y2="352" stroke="rgba(45,49,66,0.10)" stroke-width="1"/>
        <text class="dd-txt-soft" x="496" y="46" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.08em" fill="#5a6580">2026-01</text>
        <line class="dd-rule" x1="496" y1="56" x2="496" y2="352" stroke="rgba(45,49,66,0.10)" stroke-width="1"/>
        <text class="dd-txt-soft" x="616" y="46" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.08em" fill="#5a6580">2026-07</text>
        <line class="dd-rule" x1="616" y1="56" x2="616" y2="352" stroke="rgba(45,49,66,0.10)" stroke-width="1"/>
        <text class="dd-txt-soft" x="736" y="46" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.08em" fill="#5a6580">2027-01</text>
        <line class="dd-rule" x1="736" y1="56" x2="736" y2="352" stroke="rgba(45,49,66,0.10)" stroke-width="1"/>
        <text class="dd-txt-soft" x="856" y="46" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.08em" fill="#5a6580">2027-07</text>
        <line class="dd-rule" x1="856" y1="56" x2="856" y2="352" stroke="rgba(45,49,66,0.10)" stroke-width="1"/>
        <text class="dd-txt-soft" x="976" y="46" text-anchor="end" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.08em" fill="#5a6580">2027-12</text>
        <line class="dd-rule" x1="976" y1="56" x2="976" y2="352" stroke="rgba(45,49,66,0.10)" stroke-width="1"/>
        <line class="dd-line-accent" x1="616" y1="56" x2="616" y2="352" stroke="#bf4520" stroke-width="1.3" stroke-dasharray="4,3"/>
        <text class="dd-txt-accent" x="616" y="26" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.14em" fill="#bf4520">M18 ADD-ON</text>
        <line class="dd-line-muted" x1="976" y1="56" x2="976" y2="352" stroke="#2d3142" stroke-width="1.3" stroke-dasharray="4,3"/>
        <text class="dd-txt-ink" x="976" y="26" text-anchor="end" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.14em" fill="#2d3142">CO-TERM EXPIRATION</text>
        <text class="dd-txt-ink" x="32" y="114" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#2d3142">Year 1 Ramp</text>
        <text class="dd-txt-muted" x="32" y="128" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">100 seats @ $1,200/yr</text>
        <rect class="dd-mask" x="256" y="104" width="240" height="28" rx="4" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="256" y="104" width="240" height="28" rx="4" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="266" y="122" font-family="'Geist', system-ui, sans-serif" font-size="10" font-weight="600" fill="#2d3142">100 Seats · $120k</text>
        <text class="dd-txt-ink" x="32" y="154" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#2d3142">Year 2 Ramp</text>
        <text class="dd-txt-muted" x="32" y="168" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">250 seats @ $1,140/yr</text>
        <rect class="dd-mask" x="496" y="144" width="240" height="28" rx="4" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="496" y="144" width="240" height="28" rx="4" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="506" y="162" font-family="'Geist', system-ui, sans-serif" font-size="10" font-weight="600" fill="#2d3142">250 Seats · $285k</text>
        <text class="dd-txt-ink" x="32" y="194" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#2d3142">Year 3 Ramp</text>
        <text class="dd-txt-muted" x="32" y="208" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">500 seats @ $1,080/yr</text>
        <rect class="dd-mask" x="736" y="184" width="240" height="28" rx="4" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="736" y="184" width="240" height="28" rx="4" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="746" y="202" font-family="'Geist', system-ui, sans-serif" font-size="10" font-weight="600" fill="#2d3142">500 Seats · $540k</text>
        <text class="dd-txt-ink" x="32" y="282" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#2d3142">Yr 2 Add-On (+100)</text>
        <text class="dd-txt-muted" x="32" y="296" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">Prorated 184/365d</text>
        <rect class="dd-mask" x="616" y="272" width="120" height="28" rx="4" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="616" y="272" width="120" height="28" rx="4" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-accent" x="626" y="290" font-family="'Geist', system-ui, sans-serif" font-size="10" font-weight="600" fill="#bf4520">+100 · 184/365d</text>
        <text class="dd-txt-ink" x="32" y="322" font-family="'Geist', system-ui, sans-serif" font-size="11.5" font-weight="600" fill="#2d3142">Yr 3 Rolled Add-On</text>
        <text class="dd-txt-muted" x="32" y="336" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">+100 seats @ $1,080</text>
        <rect class="dd-mask" x="736" y="312" width="240" height="28" rx="4" fill="#f5f5f5"/>
        <rect class="dd-box-security" x="736" y="312" width="240" height="28" rx="4" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1.2" stroke-dasharray="4,4"/>
        <text class="dd-txt-ink" x="746" y="330" font-family="'Geist', system-ui, sans-serif" font-size="10" font-weight="600" fill="#2d3142">+100 Seats · $108k (600 total)</text>
        <line class="dd-rule" x1="20" y1="376" x2="980" y2="376" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="20" y="404" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="500" letter-spacing="0.18em" fill="#5a6580">LEGEND</text>
        <rect class="dd-box-store" x="100" y="394" width="16" height="12" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="124" y="404" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Master MDQ ramp (Yr 1–2)</text>
        <rect class="dd-box-backend" x="308" y="394" width="16" height="12" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="332" y="404" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Master MDQ final tier (Yr 3)</text>
        <rect class="dd-box-focal" x="536" y="394" width="16" height="12" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="560" y="404" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Mid-term prorated add-on</text>
        <rect class="dd-box-security" x="748" y="394" width="16" height="12" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1.1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="772" y="404" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Co-termed Yr 3 roll-in</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

#### Multi-Year Ramp Metrics & Exact Co-Terming Proration Math
- **Master Ramp Schedule**: Year 1 (`2025`): $100 \times \$1,200 = \$120,000$; Year 2 (`2026`): $250 \times \$1,140 = \$285,000$; Year 3 (`2027`): $500 \times \$1,080 = \$540,000$. **TCV**: $\$945,000$ | **Average ACV**: $\$315,000/\text{yr}$ | **Exit ARR**: $\$540,000$.
- **Month-18 Co-Termed Add-On**: On **July 1, 2026** (`2026-07-01`), the customer adds **100 seats** co-termed to `2027-12-31`:
  - Remaining active days in Year 2 (`2026-07-01` through `2026-12-31` inclusive) = $184\text{ days}$ out of $365\text{ days}$:
    $$\text{Prorated Charge}_{\text{Yr2}} = 100\text{ seats} \times \$1,140 \times \frac{184}{365} = \$57,468.49$$
  - The co-termed +100 seats also propagate into **Year 3** (`2027-01-01` – `2027-12-31`, full 365 days) at the Year 3 contracted rate ($\$1,080/\text{seat/yr}$):
    $$\text{Delta Charge}_{\text{Yr3}} = 100\text{ seats} \times \$1,080 \times \frac{365}{365} = \$108,000.00$$
  - **Total Amendment Order Value**: $\$57,468.49 + \$108,000.00 = \$165,468.49$, raising Year 3 Exit ARR to $600 \times \$1,080 = \$648,000$.

### 7. Bi-Directional CRM Sync & Loop Prevention

Product databases (PostgreSQL) and CRMs (Salesforce / HubSpot) both mutate shared entities (`Account`, `Contact`, `Entitlement`). Without loop guards, System A updates System B $\rightarrow$ System B fires a webhook to System A $\rightarrow$ System A updates System B in an **infinite webhook storm**.

Production systems prevent sync loops using four mechanisms:
1. **Mutation Origin Tagging & Service-Account Filtering**: Outbound CRM writes use a dedicated integration user and attach `Last_Sync_Tx_Id__c = <uuid>`. The webhook listener drops any event where `LastModifiedById == Integration_User_Id` or `Last_Sync_Tx_Id__c` matches a locally emitted transaction ID.
2. **Field-Level Ownership & Version Clocks**: Partition fields into **Product-Authoritative** (`active_seats`, `api_usage_30d` — one-way App $\rightarrow$ CRM) and **CRM-Authoritative** (`account_owner_id`, `territory` — one-way CRM $\rightarrow$ App). For shared fields (`billing_address`), attach a monotonic `version_seq` or vector clock.
3. **Canonical Hash No-Op Short-Circuit**: Compute a canonical `SHA-256` hash of mapped fields before writing. If `incoming_hash == stored_hash`, return `200 OK` without executing a database write or emitting events.
4. **Governor-Limit Micro-Batching**: Queue outbound mutations in Kafka/Redis, group Contact updates by `ParentAccountId` (preventing Salesforce `UNABLE_TO_LOCK_ROW` contention), sort by ID, and flush via **Salesforce Composite / Bulk API 2.0** every 5–15 seconds.

### 8. Commission Split Attribution & Clawbacks

A closed enterprise deal credits multiple contributors in an immutable **Commission Split Ledger**:
- **Primary AE**: $100\%$ New Business ACV quota credit ($10\%$ base commission rate, accelerating to $15\%$ above $100\%$ annual quota attainment).
- **SDR / BDR**: Credited on Stage-2 Qualified Pipeline creation plus a $1.5\%$ Closed-Won kicker.
- **Solutions Engineer (SE)**: $2\% - 3\%$ overlay commission tied to technical win verification.
- **Territory / Co-Sell Split**: Split across regional reps (e.g., $60\%$ HQ AE in US / $40\%$ Subsidiary AE in EMEA) approved by Deal Desk prior to close.
- **Ramp Quota Retirement & Clawbacks**: Commissions on multi-year ramps typically pay upfront on Year 1 ACV and vest on Year 2/3 segments upon annual invoicing. If a customer churns or defaults within the **90–180 day Clawback Window**, an offsetting negative debit entry is posted against the rep's next payout cycle.

## Key Terms You'll Hear

| Term | What It Means |
| :--- | :--- |
| **L2C (Lead-to-Cash)** | Architecture linking lead capture, CRM opportunities, CPQ quoting, contract signing, billing, and ERP rev-rec |
| **L2A (Lead-to-Account)** | Matching individual leads to parent or subsidiary Company Accounts using domain and D&B hierarchy data |
| **DUNS Number** | 9-digit Dun & Bradstreet identifier linking corporate subsidiaries to Domestic and Global Ultimate Parents |
| **PQL (Product-Qualified Lead)** | Self-serve workspace whose usage velocity, seat growth, or enterprise feature-gate hits signal sales readiness |
| **CPQ (Configure, Price, Quote)** | Engine enforcing SKU bundle rules, tiered/ramp pricing, margin floors, approval routing, and order forms |
| **MDQ (Multi-Dimensional Quoting)** | Structuring a multi-year quote into annual/quarterly segments with distinct quantities and prices per segment |
| **Co-Terming** | Aligning a mid-contract add-on's end date with the master subscription end date and prorating the partial period |
| **ACV / TCV / ARR** | **ACV**: Annualized Contract Value; **TCV**: Total Contract Value across all years; **ARR**: normalized Annual Recurring Revenue |
| **Deal Desk** | Cross-functional RevOps/Finance governance team reviewing non-standard discounts, payment terms, and ramp deals |
| **Clawback** | Recovering paid sales commissions when a customer defaults or churns within a contractual retention window |

## Common Patterns

### Pattern 1: Exact Co-Terming & Mid-Term Amendment Engine

Never mutate historical order lines in place. Generate an immutable **Amendment Order** containing delta line items calculated in integer cents (`BigInt`) using UTC date arithmetic:

```typescript
interface SubscriptionSegment {
  segmentIndex: number;
  startDate: string;          // YYYY-MM-DD
  endDate: string;            // YYYY-MM-DD (inclusive)
  quantity: number;
  unitAnnualPriceCents: bigint;
}

function daysBetweenInclusive(startIso: string, endIso: string): number {
  const s = Date.UTC(+startIso.slice(0, 4), +startIso.slice(5, 7) - 1, +startIso.slice(8, 10));
  const e = Date.UTC(+endIso.slice(0, 4), +endIso.slice(5, 7) - 1, +endIso.slice(8, 10));
  return Math.round((e - s) / 86_400_000) + 1;
}

export function calculateCoTermAmendment(
  schedule: SubscriptionSegment[],
  amendmentDate: string,
  addedSeats: number
) {
  return schedule
    .filter((seg) => seg.endDate >= amendmentDate)
    .map((seg) => {
      const effectiveStart = amendmentDate > seg.startDate ? amendmentDate : seg.startDate;
      const totalDays = daysBetweenInclusive(seg.startDate, seg.endDate);
      const activeDays = daysBetweenInclusive(effectiveStart, seg.endDate);
      const numerator =
        BigInt(addedSeats) * seg.unitAnnualPriceCents * BigInt(activeDays) +
        BigInt(Math.floor(totalDays / 2));

      return {
        segmentIndex: seg.segmentIndex,
        effectiveStart,
        effectiveEnd: seg.endDate,
        deltaQuantity: addedSeats,
        activeDays,
        totalDays,
        proratedAmountCents: numerator / BigInt(totalDays),
      };
    });
}
```

**Why it works:** UTC date-only math eliminates Daylight Saving Time (23h/25h) errors, handles 366-day leap years per segment, and propagates co-termed seats across both the active partial segment and future ramp segments.

**Trade-off:** Enterprise buyers sometimes request a **30/360 day-count convention** so a July 1st mid-year add-on bills at $180/360 = 50.00\%$ instead of $184/365 = 50.41\%$. Support a `day_count_convention` enum (`ACTUAL_ACTUAL` vs. `THIRTY_360`) on the quote.

### Pattern 2: Idempotent Bi-Directional CRM Sync Ledger

Track sync state per entity to guarantee zero webhook echo loops:

```sql
CREATE TABLE crm_sync_ledger (
  entity_type          VARCHAR(32) NOT NULL,  -- 'ACCOUNT', 'CONTACT', 'ENTITLEMENT'
  internal_entity_id   UUID NOT NULL,
  crm_external_id      CHAR(18) NOT NULL,     -- 18-char Case-Safe Salesforce ID
  payload_sha256       CHAR(64) NOT NULL,     -- Canonical hash of mapped fields
  last_mutation_origin VARCHAR(16) NOT NULL,  -- 'APP' or 'CRM'
  last_sync_tx_id      UUID NOT NULL,
  version_seq          BIGINT NOT NULL DEFAULT 1,
  PRIMARY KEY (entity_type, internal_entity_id)
);
```

When an inbound CRM webhook arrives, drop it immediately if `event.Last_Sync_Tx_Id__c == last_sync_tx_id` (self-echo) or `sha256(mapped_fields) == payload_sha256` (no-op). Otherwise, commit the update with `last_mutation_origin = 'CRM'`, which the outbound worker ignores.

## Common Pitfalls

- **Storing 15-character Case-Sensitive Salesforce IDs**: Legacy Salesforce APIs emit 15-char IDs (`0015g00000XyZ1a`) that collide in case-insensitive SQL joins. Always normalize to the **18-character Case-Safe ID**.
- **Provisioning on raw Opportunity stage changes**: Reps flip Opportunities to `Closed-Won` before Legal countersigns. Trigger provisioning and commissions only from a signed, Deal Desk-verified CPQ Order event.
- **Overwriting Strategic Account owners during L2A automation**: Never let an automated round-robin workflow reassign a parent Account that has `ownership_locked = true` or an active open Opportunity.
- **Ignoring Salesforce `UNABLE_TO_LOCK_ROW` contention**: Updating multiple Contacts under the same parent Account concurrently locks the parent Account row. Group Contact batch updates by `AccountId` and sort by `Id`.
- **Mixing One-Time Services into ARR**: Including a $\$25,000$ implementation SOW in `ARR` corrupts valuation metrics and overpays AE recurring commission rates. Tag every SKU with `revenue_type = 'RECURRING' | 'USAGE' | 'ONE_TIME'`.

## Quick Reference

| Architectural Layer | Recommended Implementation |
| :--- | :--- |
| **Lead Enrichment** | Capture UTMs + work email; deduplicate idempotently; async waterfall (Clearbit $\rightarrow$ ZoomInfo) cached by domain |
| **L2A Hierarchy** | Match exact domain $\rightarrow$ 9-digit DUNS $\rightarrow$ traverse Parent/Ultimate DUNS tree $\rightarrow$ Centralized vs. Regional routing |
| **SLA Lead Routing** | Named-account check $\rightarrow$ Territory rules $\rightarrow$ Calendar-aware weighted round-robin $\rightarrow$ 15-min SLA timer with auto-reroute |
| **PQL Scoring** | Combine Firmographic Fit + Workspace Usage Velocity + Feature-Gate hits; push JSON context via Reverse ETL |
| **CPQ & Approvals** | Product dependency DAG + Margin floor validator + Hybrid parallel/sequential approval matrix (reset on quote edit) |
| **Ramp & Co-Term** | Model MDQ segments explicitly; integer-cent proration across active days in current segment + future ramp propagation |
| **Bi-Dir CRM Sync** | 18-char Salesforce IDs, `last_sync_tx_id` echo suppression, canonical `SHA-256` diffing, Parent-grouped Bulk API 2.0 |
| **Commissions** | Immutable split ledger (AE / SDR / SE / Partner), segment-aware ramp vesting, and automated 90–180 day clawbacks |
