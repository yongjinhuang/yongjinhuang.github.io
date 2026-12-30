# Customer Data Platforms (CDP), Identity Graphs & Lifecycle Marketing

## What Is It?

A Customer Data Platform (CDP) and Lifecycle Marketing Engine is the central nervous system for user behavior, identity unification, audience segmentation, and automated multi-channel outreach (email, SMS, push notifications, in-app banners, and webhooks). Every time a user browses a pricing page anonymously on mobile web, signs up two days later on desktop, connects their workspace, or abandons a checkout cart, those signals are captured as structured events, stitched into a unified customer profile (the **Identity Graph**), enriched with data-warehouse metrics via **Reverse ETL**, and evaluated against stateful, multi-step **Lifecycle Journey Canvases**.

Unlike traditional web analytics tools (which aggregate anonymous funnels into charts) or traditional CRM systems (which store static contact lists entered by sales reps), a CDP operates on **real-time, individual-level event streams** combined with **historical warehouse state**, turning raw product telemetry into deterministic user actions within milliseconds to minutes.

## Why Should You Care?

Modern B2C and B2B SaaS stacks (Segment, RudderStack, Hightouch, Census, Braze, Iterable, Customer.io) drive activation, conversion, retention, and expansion. Yet this layer is notorious for catastrophic production bugs because it sits at the intersection of event streaming, graph theory, data warehousing, and external messaging gateways:

- **Identity Graph Poisoning**: A bug in how `anonymous_id` and `user_id` merge on shared devices (hospital nurse stations, retail kiosks, university labs) can merge 5,000 distinct humans into one "Super-Node" profile — emailing Patient A's appointment reminder to Patient B.
- **Stale Journey Embarrassment**: A user enters an "Abandoned Cart — Wait 24 Hours — Send 15% Discount" workflow, completes their full-price purchase 10 minutes later, and still receives the 15% discount email the next day because state was evaluated at entry time rather than Just-In-Time (JIT) before dispatch.
- **API Quota Starvation**: A nightly Reverse ETL sync pushes 800,000 updated LTV scores from Snowflake into Salesforce at 8:00 AM, burning 100% of the rolling 24-hour Salesforce API quota and breaking live enterprise checkout and support ticket creation for the rest of the day.
- **Notification Bombardment**: Three teams (Growth, Product Marketing, Billing) launch independent campaigns that simultaneously fire 4 emails, 2 SMS messages, and 3 push notifications to the same user within twenty minutes, triggering immediate unsubscribes and spam complaints.

---

## How It Works (The Business Flow)

### 1. Event Collection, Canonical Taxonomy & Schema Enforcement

A CDP ingests telemetry from mobile SDKs, browser snippets, backend services, and webhooks (Stripe, Shopify, Zendesk) using a strict canonical taxonomy:

| Call Type | Core Purpose | Key Payload Fields | Production Example |
| :--- | :--- | :--- | :--- |
| **`track`** | Records a discrete user action at a specific point in time | `event`, `properties`, `user_id`, `anonymous_id`, `timestamp`, `message_id` | `track("Order Completed", { order_id: "ord_91", revenue: 149.00, currency: "USD" })` |
| **`identify`** | Binds an anonymous session to a known user ID and updates traits | `user_id`, `anonymous_id`, `traits` (`email`, `plan`, `phone`) | `identify("usr_882", { email: "ada@acme.com", plan_tier: "pro" })` |
| **`group`** | Associates a user with an organization, workspace, or B2B account | `user_id`, `group_id`, `traits` (`company_name`, `seats`, `arr`) | `group("org_441", { name: "Acme Corp", arr_cents: 2400000 })` |
| **`page` / `screen`** | Logs navigation views across web URLs or mobile app screens | `name`, `properties` (`url`, `referrer`, `utm_campaign`) | `page("Pricing", { path: "/pricing", utm_source: "google_ads" })` |
| **`alias`** | Explicitly merges two distinct known identities (legacy migration) | `previous_id`, `user_id` | `alias("legacy_uid_104", "usr_882")` |

#### Tracking Plans & Edge Schema Gatekeeping

Without schema validation at the ingestion gateway, one frontend deploy that changes `properties.revenue` from numeric `149.00` to string `"$149.00"` breaks warehouse column types in Snowflake/BigQuery or silently causes every `"revenue > 100"` filter in Braze to evaluate to `false`. Production pipelines enforce a versioned **Tracking Plan** (JSON Schema registry) at the edge:

1. **Strict Type & Enum Validation**: Verify required fields, data types, and ISO currency/country codes before forwarding to Kafka/Kinesis.
2. **Dynamic Event Name Cardinality Guard**: Reject anti-patterns where developers embed IDs inside the event name (`track("Clicked_Product_98412")` instead of `track("Product Clicked", { product_id: "98412" })`), preventing millions of polluted warehouse tables.
3. **PII Scrubber & Violation Quarantine**: Scan payloads for unhashed credit cards, SSNs, or raw passwords. Events violating the Tracking Plan route to a **Schema Violation Quarantine Queue (Dead-Letter Topic)** that alerts the owning team and supports replay once patched.

---

### 2. Deterministic vs. Probabilistic Identity Resolution

Before logging in, a user interacts across multiple touchpoints (iPhone webview, work laptop, iOS app), each generating an ephemeral identifier (`anonymous_id`, cookie, IDFA, GAID). **Identity Resolution** stitches these identifiers into a single **Canonical Profile ID (`cdp_profile_id`)**:

- **Deterministic Identity Resolution (High Confidence — Product, CRM & Transactional Messaging)**: Links nodes only when hard authentication proof is observed — such as logging in (`anonymous_id` + authenticated `user_id`), clicking a signed email verification link, or completing checkout with a verified phone number.
- **Probabilistic Identity Resolution (Statistical Confidence — Ad-Tech Retargeting & Household Attribution)**: Infers links using co-location signals (residential IP + User-Agent + behavioral timing + screen entropy).

> **Critical Architectural Rule**: Never pollute your **Deterministic Graph** with probabilistic edges. If two roommates share a home Wi-Fi IP, probabilistic matching may group them into a household cluster for CTV ad targeting, but merging their deterministic CDP profiles leaks order receipts and account notifications between two separate people.

```html preview title="Deterministic vs. Probabilistic Identity Resolution"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Deterministic vs. Probabilistic Identity Resolution</title>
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
      --motion-total: 2800ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>Deterministic vs. Probabilistic Identity Resolution</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1136 1028" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="42-cdp-marketing-automation-0-0-title 42-cdp-marketing-automation-0-0-desc">
        <title id="42-cdp-marketing-automation-0-0-title">Deterministic vs. Probabilistic Identity Resolution</title>
        <desc id="42-cdp-marketing-automation-0-0-desc">Architecture diagram for 2. Deterministic vs. Probabilistic Identity Resolution illustrating relationships across Mobile Web Visit anon_id: anon_A1, Signup &amp; Login anon_id: anon_A1 user_id: usr_900 email: alex@io.dev, De</desc>
        <defs>
          <pattern id="42-cdp-marketing-automation-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="42-cdp-marketing-automation-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="42-cdp-marketing-automation-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="42-cdp-marketing-automation-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="42-cdp-marketing-automation-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#42-cdp-marketing-automation-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="972" height="116" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">1. RAW IDENTIFIER STR…</text>
        <path class="dd-line-accent" d="M 164,144 V 176 Q 164,184 172,184 H 510 Q 518,184 518,192 V 300" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#42-cdp-marketing-automation-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 408,148 V 192 Q 408,200 416,200 H 512 a 6,6 0 0,1 12,0 H 538 Q 546,200 546,208 V 300" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 664,148 V 208 Q 664,216 656,216 H 582 Q 574,216 574,224 V 300" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 916,148 V 224 Q 916,232 908,232 H 610 Q 602,232 602,240 V 300" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 537,368 V 396 Q 537,404 545,404 H 552 Q 560,404 560,412 V 488" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 583,368 V 412 Q 583,420 591,420 H 1056 Q 1064,420 1064,428 V 584 Q 1064,592 1056,592 H 739 Q 731,592 731,600 V 692" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 586,556 V 600 Q 586,608 594,608 H 661 Q 669,608 669,616 V 692" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 534,556 V 616 Q 534,624 526,624 H 440 Q 432,624 432,632 V 692" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 436,764 V 792 Q 436,800 444,800 H 546 Q 554,800 554,808 V 868" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 164,144 V 176 Q 164,184 172,184 H 510 Q 518,184 518,192 V 300"/>
        <rect class="dd-mask" x="568" y="440" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="596" y="449" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VALID ID</text>
        <rect class="dd-mask" x="774" y="401" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="824" y="410" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">&#x27;NULL&#x27; / &#x27;GUEST…</text>
        <rect class="dd-mask" x="677" y="644" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="727" y="653" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DEG(ANON_KIOSK)…</text>
        <rect class="dd-mask" x="433" y="605" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="483" y="614" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WITHIN SAFE DEG…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Mobile Web Visit, Signup &amp; Login, Desktop Checkout">
          <rect class="dd-mask" x="88" y="84" width="152" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="88" y="84" width="152" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="164" y="110" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mobile Web Visit</text>
          <text class="dd-txt-muted" x="164" y="128" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">anon_id: anon_A1</text>
          <rect class="dd-mask" x="292" y="76" width="232" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="292" y="76" width="232" height="72" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="408" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Signup &amp; Login</text>
          <text class="dd-txt-muted" x="408" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">anon_id: anon_A1 · user_id: usr_900 ·</text>
          <text class="dd-txt-muted" x="408" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">email: alex@io.dev</text>
          <rect class="dd-mask" x="576" y="76" width="176" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="576" y="76" width="176" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="664" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Desktop Checkout</text>
          <text class="dd-txt-muted" x="664" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">anon_id: anon_B2 · email:</text>
          <text class="dd-txt-muted" x="664" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">alex@io.dev</text>
          <rect class="dd-mask" x="804" y="76" width="224" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="804" y="76" width="224" height="72" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="916" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shared Kiosk Login!</text>
          <text class="dd-txt-muted" x="916" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">anon_id: anon_KIOSK · 47 distinct</text>
          <text class="dd-txt-muted" x="916" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">user_ids</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Sentinel / Null">
          <rect class="dd-mask" x="484" y="300" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="484" y="300" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="492" y="306" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="512" y="315" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="560" y="337" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sentinel / Null</text>
          <text class="dd-txt-muted" x="560" y="355" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Denylist Check</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Max-Degree Check">
          <rect class="dd-mask" x="476" y="488" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="476" y="488" width="168" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="484" y="494" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="504" y="503" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="560" y="525" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Max-Degree Check</text>
          <text class="dd-txt-muted" x="560" y="543" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">deg(node) &lt;= Threshold?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Quarantine Edge, Canonical Profile: prof_77f9">
          <rect class="dd-mask" x="600" y="692" width="200" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="600" y="692" width="200" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="700" y="718" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Quarantine Edge</text>
          <text class="dd-txt-muted" x="700" y="736" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Keep Profiles Separate · Emit</text>
          <text class="dd-txt-muted" x="700" y="749" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Alert: Super-Node Risk</text>
          <rect class="dd-mask" x="316" y="692" width="232" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="316" y="692" width="232" height="72" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="432" y="718" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Canonical Profile: prof_77f9</text>
          <text class="dd-txt-muted" x="432" y="736" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">├── user_id: usr_900 · ├── email:</text>
          <text class="dd-txt-muted" x="432" y="749" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">alex@io.dev · ├── anon_id: anon_A1…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Immutable Identity Edge Ledger">
          <rect class="dd-mask" x="456" y="868" width="204" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="456" y="868" width="204" height="76" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="558" y="895" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Immutable Identity Edge</text>
          <text class="dd-txt-ink" x="558" y="910" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ledger</text>
          <text class="dd-txt-muted" x="558" y="928" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&amp; Retroactive Event Re-Keying</text>
        </g>
        <line class="dd-rule" x1="40" y1="976" x2="1096" y2="976" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="992" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1004" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1012" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-store" x="150" y="1004" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1012" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="260" y="1004" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="280" y="1012" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="375" y="1004" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="1012" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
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

### 3. Warehouse-Native Reverse ETL & Diff Calculation

Modern stacks use a **Composable / Warehouse-Native CDP** pattern: raw events land in Snowflake, BigQuery, or Databricks, where data teams join product telemetry with Stripe billing ledgers, ERP inventory, and ML models (`churn_probability_score`, `ltv_12m`, `seat_utilization_pct`). **Reverse ETL** syncs those computed warehouse columns back into operational tools (Salesforce, HubSpot, Braze, Intercom).

1. **Snapshot Differencing (State Diffing)**: A warehouse query over 20 million users may run every 15 minutes, but only 4,200 users had their `churn_probability_score` change since the last sync. Reverse ETL maintains a `_sync_snapshot_previous` table in the warehouse, computes a row hash (`SHA256(col_1 || col_2 || ...)`), and emits only `INSERT`, `UPDATE`, and `DELETE` deltas via `EXCEPT` or hash comparison.
2. **Downstream Rate-Limit Pacing & Quota Partitioning**: Operational CRMs like Salesforce enforce strict 24-hour rolling API call limits. Production Reverse ETL routers switch to **Bulk API / Batch Upsert** endpoints (200–10,000 records per call) and enforce a **Quota Budget Reserve** (pausing background syncs if total org API usage exceeds 70% of the daily rolling limit).
3. **Ordering & Row-Level Quarantine**: Each mutation carries a monotonic `sync_version` so retries never overwrite newer values. If 3 rows in a 200-row batch fail validation, the engine commits the 197 successful rows in its snapshot and routes the 3 failures to a dead-letter table.

---

### 4. Stateful Lifecycle Journey Canvases & Just-In-Time (JIT) Re-Evaluation

A Lifecycle Journey Canvas is a long-running, stateful **Directed Acyclic Graph (DAG)** state machine instantiated per user across Delay/Wait nodes, Conditional Splits, A/B randomizers, and Action nodes.

```html preview title="Stateful Lifecycle Journey Canvases & Just-In-Time"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Stateful Lifecycle Journey Canvases &amp; Just-In-Time</title>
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
      max-width: 1264px;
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
    svg { display: block; width: 100%; min-width: 1264px; }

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
    <h1>Stateful Lifecycle Journey Canvases &amp; Just-In-Time</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1264 856" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="42-cdp-marketing-automation-1-1-title 42-cdp-marketing-automation-1-1-desc">
        <title id="42-cdp-marketing-automation-1-1-title">Stateful Lifecycle Journey Canvases &amp; Just-In-Time</title>
        <desc id="42-cdp-marketing-automation-1-1-desc">Sequence diagram for 4. Stateful Lifecycle Journey Canvases &amp; Just-In-Time (JIT illustrating relationships across Product / Order Service, Event Stream &amp; CDP Store, Journey State Machine (Timer Queue), Just-In-Time (JIT)</desc>
        <defs>
          <pattern id="42-cdp-marketing-automation-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="42-cdp-marketing-automation-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="42-cdp-marketing-automation-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="42-cdp-marketing-automation-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="42-cdp-marketing-automation-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#42-cdp-marketing-automation-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="108" y1="108" x2="108" y2="780" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="296" y1="108" x2="296" y2="780" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="506" y1="108" x2="506" y2="780" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="716" y1="108" x2="716" y2="780" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="922" y1="108" x2="922" y2="780" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="1128" y1="108" x2="1128" y2="780" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <rect class="dd-zone" x="68" y="132" width="1100" height="616" rx="4" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <rect class="dd-mask" x="68" y="132" width="44" height="16" rx="2" fill="#f5f5f5" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <text class="dd-txt-muted" x="90" y="143" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.12em">ALT</text>
        <g data-motion-item data-step="1" aria-label="Step 1: Product / Order Service to Event Stream &amp; CDP Store">
          <line class="dd-line-link" x1="108" y1="184" x2="296" y2="184" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-1-1-arrow-link)"/>
          <rect class="dd-mask" x="140" y="165" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="202" y="174" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TRACK(&quot;CART ABANDON…</text>
          <line class="dd-line-muted" x1="296" y1="232" x2="506" y2="232" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="339" y="213" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="401" y="222" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TRIGGER JOURNEY ENT…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Product / Order Service to Event Stream &amp; CDP Store">
          <line class="dd-line-link" x1="108" y1="280" x2="296" y2="280" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-1-1-arrow-link)"/>
          <rect class="dd-mask" x="140" y="261" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="202" y="270" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AT T + 45M: TRACK(&quot;…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Event Stream &amp; CDP Store to Event Stream &amp; CDP Store">
          <path class="dd-line-muted" d="M 296 328 H 332 V 352 H 298" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="340" y="334" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="402" y="343" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UPDATE PROFILE TRAI…</text>
          <line class="dd-line-muted" x1="506" y1="384" x2="716" y2="384" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="549" y="365" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="611" y="374" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REQ PRE-SEND VALIDA…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Just-In-Time (JIT) Gatekeeper to Event Stream &amp; CDP Store">
          <line class="dd-line-muted" x1="716" y1="432" x2="296" y2="432" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="343" y="413" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="401" y="422" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FETCH LIVE PROFILE…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Event Stream &amp; CDP Store to Just-In-Time (JIT) Gatekeeper">
          <line class="dd-line-muted" x1="296" y1="480" x2="716" y2="480" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="339" y="461" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="401" y="470" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EXIT CONDITION TRUE…</text>
          <line class="dd-line-muted" x1="716" y1="528" x2="506" y2="528" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="553" y="509" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="611" y="518" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ABORT &amp; TRANSITION…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Event Stream &amp; CDP Store to Just-In-Time (JIT) Gatekeeper">
          <line class="dd-line-muted" x1="296" y1="576" x2="716" y2="576" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="339" y="557" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="401" y="566" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ELIGIBLE (CART STIL…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Just-In-Time (JIT) Gatekeeper to Global Frequency Cap">
          <line class="dd-line-muted" x1="716" y1="624" x2="922" y2="624" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="757" y="605" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="819" y="614" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ATOMIC CHECK &amp; INCR…</text>
          <line class="dd-line-muted" x1="922" y1="672" x2="716" y2="672" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="757" y="653" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="819" y="662" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ALLOWED (1/2 SMS TO…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Just-In-Time (JIT) Gatekeeper to Email / SMS / Push Provider">
          <line class="dd-line-accent" x1="716" y1="720" x2="1128" y2="720" stroke="#bf4520" stroke-width="1.4" marker-end="url(#42-cdp-marketing-automation-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="757" y="701" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="819" y="710" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DISPATCH SMS (IDEMP…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="136" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="136" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="108" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Product / Order</text>
        <text class="dd-txt-ink" x="108" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service</text>
        <rect class="dd-mask" x="216" y="32" width="160" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="216" y="32" width="160" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="224" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="242" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
        <text class="dd-txt-ink" x="296" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Stream &amp; CDP</text>
        <text class="dd-txt-ink" x="296" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Store</text>
        <rect class="dd-mask" x="416" y="32" width="180" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="416" y="32" width="180" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="424" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="442" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
        <text class="dd-txt-ink" x="506" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Journey State Machine</text>
        <text class="dd-txt-muted" x="506" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Timer Queue</text>
        <rect class="dd-mask" x="636" y="32" width="160" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="636" y="32" width="160" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="644" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="658" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="716" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Just-In-Time (JIT)</text>
        <text class="dd-txt-ink" x="716" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Gatekeeper</text>
        <rect class="dd-mask" x="836" y="32" width="172" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="836" y="32" width="172" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="844" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="862" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
        <text class="dd-txt-ink" x="922" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global Frequency Cap</text>
        <text class="dd-txt-muted" x="922" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Redis</text>
        <rect class="dd-mask" x="1048" y="32" width="160" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="1048" y="32" width="160" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="1056" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="1070" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="1128" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Email / SMS / Push</text>
        <text class="dd-txt-ink" x="1128" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Provider</text>
        <line class="dd-rule" x1="40" y1="804" x2="1224" y2="804" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="820" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="836" x2="68" y2="836" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="839" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="836" x2="212" y2="836" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="839" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="836" x2="352" y2="836" stroke="#bf4520" stroke-width="1.4" marker-end="url(#42-cdp-marketing-automation-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="839" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

## Key Terms You'll Hear

| Term | What It Means |
| :--- | :--- |
| **Tracking Plan** | A JSON Schema contract defining every valid event name, property key, data type, and PII classification allowed into the CDP |
| **Deterministic Stitching** | Merging two identity nodes only when backed by verified authentication proof (login binding `anonymous_id` to `user_id`) |
| **Probabilistic Stitching** | Inferring identity or household clusters using statistical signals (IP, User-Agent, device fingerprint) |
| **Super-Node / Hairball Cluster** | A corrupted identity graph component created when a shared device, kiosk, or sentinel value (`"null"`) merges hundreds of unrelated users |
| **Reverse ETL** | Extracting modeled tables from a Cloud Data Warehouse and syncing only changed deltas into operational SaaS tools (CRM, ESP, Ads) |
| **Snapshot Differencing** | Comparing current warehouse query results against the previous sync's snapshot table to emit minimal `INSERT` / `UPDATE` / `DELETE` deltas |
| **Computed Trait / SQL Trait** | A profile attribute calculated dynamically over historical events (`orders_last_30_days`, `is_power_user`) |
| **Journey Canvas (Lifecycle DAG)** | A stateful workflow engine moving individual users through time delays, conditional branches, and messaging actions |
| **Exit Criteria** | Global conditions (`Order Completed`, `Subscription Cancelled`, `Support Ticket Escalated`) that pull an in-flight user out of a Journey |
| **Just-In-Time (JIT) Evaluation** | Re-fetching live user traits, consent status, and exit conditions at the exact millisecond a message is about to send |
| **Global Frequency Capping** | A centralized rate limiter across all campaigns and channels ensuring a user receives at most $N$ non-transactional messages per window |
| **Quiet Hours / Send-Time Hold** | Suppressing promotional notifications during the recipient's local night hours (9 PM – 8 AM) and holding or dropping them by TTL |
| **Suppression List** | The authoritative denylist of hard bounces, spam complaints (`FBL`), unsubscribes, and GDPR erasure requests blocking outreach |

---

## Common Patterns

### Pattern 1: Immutable Identity Edge Ledger (Non-Destructive Graph Merging)

Never destructively overwrite `user_id` on historical raw event rows when two profiles merge. If you mutate 10 million historical rows in place to change `profile_id = P_2` into `profile_id = P_1`, and later discover the merge was caused by a shared conference-room iPad or an SDK bug, **you cannot unmerge them** because the original lineage was destroyed.
- Store all raw behavioral events append-only with their original observed `(source_id, anonymous_id, observed_user_id)`.
- Maintain an **Identity Edge Ledger** (`edge_id`, `node_a`, `node_b`, `link_reason`, `created_at`, `revoked_at`) and a materialized **Identity Mapping Table** (`identifier -> canonical_profile_id, graph_version`).
- To unmerge a poisoned cluster, mark the bad edge `revoked_at = NOW()` and recompute connected components for the affected subgraph.

### Pattern 2: Hybrid Real-Time Stream + Warehouse Batch Segmentation

- **Fast-Path Streaming Segments (<2s latency)**: Powered by Flink / Kafka Streams + Redis/RocksDB state stores for transactional triggers, onboarding nudges, and instant paywall conversion flows.
- **Deep-Path Warehouse Segments (15–60m cadence)**: Powered by Snowflake/BigQuery + Reverse ETL for multi-table cohorts joining product telemetry with Stripe invoices, Zendesk CSAT scores, and ML churn models.

### Pattern 3: Cascading Multi-Channel Fallback with Open Receipts

Instead of blasting Push, Email, and SMS simultaneously, orchestrate a **Cascading Channel Escalation**: send an In-App/Push notification first (zero marginal cost) -> wait 2 hours listening for `Push Opened` -> fall back to Email if unopened -> dispatch paid SMS ($0.01–$0.05/segment) after 24 hours only if `predicted_cart_value > $150`.

---

## Gotchas & Edge Cases

- **Passing `"null"`, `"undefined"`, `"guest"`, or `""` to `identify()`**: JavaScript SDK bugs often stringify `null` or `undefined` when an unauthenticated user visits a page, calling `identify("undefined")`. Without an edge denylist (`"null"`, `"undefined"`, `"none"`, `"anonymous"`, `"guest"`, `"0"`, `"false"`, `"test@test.com"`), every unauthenticated visitor merges into one massive `"undefined"` profile within minutes.
- **Bot & Link-Scanner Prefetch False Triggers**: Corporate email security gateways (Mimecast, Proofpoint) and Apple Mail Privacy Protection automatically fetch tracking pixels and click every URL milliseconds after delivery. Filter out scanner User-Agents and sub-second post-delivery clicks before branching Journeys on `Email Opened` or `Link Clicked`.
- **Journey Version Drift for In-Flight Users**: If 40,000 users sit inside a 7-day `Wait` node of Journey `v1`, and a marketer edits the canvas to delete that node in `v2`, mutating the DAG in place causes state pointer exceptions when timers wake up. Treat Journey versions as immutable: let in-flight users finish draining through `v1` while new entries enter `v2`.
- **Timezone & Flash-Sale Quiet-Hours Expiration**: If a "Midnight Flash Sale — Ends in 3 Hours!" message is queued at 10:30 PM into a Quiet Hours Hold Queue until 8:00 AM, the user receives an expired promo at breakfast. Every queued message must carry an explicit `expires_at` (TTL) timestamp; if `wake_time > expires_at`, drop the message.

---

## Industry War Stories & Non-Obvious Best Practices

### 1. The "Shared Kiosk / Nurse-Station Super-Node" Profile Merge Explosion

One of the most destructive CDP incidents occurs when an Identity Graph performs unconstrained transitive closure on `device_id` / `anonymous_id` ↔ `user_id` links:

1. A hospital floor uses a shared desktop browser at the nurse station, an airline uses a shared check-in kiosk, or an office QA team logs into 60 customer accounts from one browser without clearing storage.
2. All sessions share a single first-party cookie `anonymous_id = anon_shared_99`.
3. Nurse 1 (`u_101`) logs in → Graph links `anon_shared_99 ↔ u_101`. Nurse 1 logs out, **but the frontend fails to call `analytics.reset()` to rotate `anonymous_id`**.
4. Nurse 2 (`u_102`) logs in on the same browser → Graph links `anon_shared_99 ↔ u_102`.
5. By transitive closure (`u_101 ↔ anon_shared_99 ↔ u_102`), the CDP merges Nurse 1 and Nurse 2 into a single Canonical Profile. Within weeks, a snowballing **Hairball Super-Node** absorbs 4,000+ distinct accounts, timing out database queries and sending Nurse 1's personal account alerts to Nurse 400's email address.

| Defense Layer | Mechanism & Threshold | Behavior on Violation |
| :--- | :--- | :--- |
| **1. Client Logout Rotation** | Mandatory `analytics.reset()` hooked into auth logout / session switch | Generates a brand-new `anonymous_id` UUID and clears local trait cache on sign-out |
| **2. Sentinel Denylist** | Reject `user_id` / `email` matching `^(null\|undefined\|none\|guest\|admin\|test\|0\|-1)$` | Drops the identity link at ingestion while still recording the raw anonymous event |
| **3. Max-Degree Edge Cap** | Enforce `max_users_per_anon_id = 3`, `max_emails_per_profile = 3`, `max_nodes_per_cluster = 50` | Quarantines the over-connected `anon_id` as a **"Shared Device Node"** — stops transitive merges |
| **4. Primary Key Exclusivity** | Never merge two profiles that possess *different* immutable primary keys (`u_101` vs `u_102`) via a shared `anonymous_id` | Reassigns `anon_id` to the newly logged-in `u_102` for future events **without** merging `u_101` and `u_102` |

---

### 2. Wait-Step Stale State & Just-In-Time (JIT) Pre-Send Re-Verification

Pre-computing the target payload when a user enters a workflow and pushing `(send_at: T + 3 days, to: "user@acme.com", template: "winback_20pct")` into a delayed queue fails whenever the user renews at full price, opens an angry P1 support ticket, or requests GDPR erasure during those 72 hours.

1. **Store Only Pointer State in Timer Queues**: Delayed queues store only `(journey_instance_id, profile_id, current_node_id, wake_timestamp)` — never pre-rendered message bodies or cached email addresses.
2. **Pre-Send Live Gate Evaluation**: At the exact instant the worker dequeues a timer, it executes a synchronous **JIT Check Pipeline** against the live profile store: verify `marketing_opt_in == true` and `email NOT IN global_suppression_list`, re-evaluate Journey Exit Criteria (`has_completed_checkout == false AND open_p1_support_tickets == 0 AND item_in_stock == true`), and hydrate template variables from live state.

---

### 3. Atomic Global Cross-Channel Frequency Capping

An active user who triggers three product events in one afternoon can match four separate Journeys and two promotional blasts simultaneously. Every outbound dispatch must pass through a centralized **Outreach Policy Engine** backed by atomic Redis sliding-window counters (executed inside a single Redis Lua script):

```text
KEYS[1] = "fcap:global:24h:{profile_id}"       -- Max 2 marketing touches across ALL channels per 24h
KEYS[2] = "fcap:channel:email:7d:{profile_id}" -- Max 4 marketing emails per rolling 7 days
KEYS[3] = "fcap:channel:sms:7d:{profile_id}"   -- Max 1 marketing SMS per rolling 7 days
KEYS[4] = "fcap:dedup:msg:{idempotency_key}"   -- Exact dispatch deduplication lock
```

| Priority Tier | Message Examples | Frequency Cap Behavior | Quiet Hours Behavior |
| :--- | :--- | :--- | :--- |
| **P0: Critical Transactional & Security** | Password reset, 2FA OTP, payment receipt, fraud alert | **Bypasses all caps** (does not increment marketing counters) | **Sent immediately 24/7** |
| **P1: High-Intent User-Triggered Lifecycle** | Abandoned checkout reminder, trial-expiring warning | Checked against **Relaxed Cap** (reserves 1 dedicated slot above P2 broadcasts) | Held until 8:00 AM local time if `expires_at` permits |
| **P2: Scheduled Promotional Broadcast** | Weekly newsletter, feature announcement, seasonal sale blast | Strictly blocked if user hit `24h` or `7d` cap; **dropped or deferred** | Held until local morning window or dropped if TTL expires |

---

## Quick Reference

| Decision Area | Recommended Production Pattern |
| :--- | :--- |
| **Event Ingestion Contract** | Canonical `track` / `identify` / `group` API guarded by a JSON Schema Tracking Plan at the edge; route violations to a replayable quarantine topic |
| **Identity Graph Storage** | Append-only **Identity Edge Ledger** + materialized `identifier -> canonical_profile_id` lookup table; never overwrite `user_id` on historical raw events |
| **Super-Node Protection** | Denylist sentinel strings (`"null"`, `"undefined"`, `"guest"`), enforce max-degree caps (`<= 3` users per `anon_id`), and never merge two distinct `user_id`s via a shared cookie |
| **Reverse ETL Syncing** | Warehouse snapshot table differencing (`SHA256` row hash comparison) + CRM Bulk/Batch API + daily API quota circuit breaker (pause at 70% org quota) |
| **Journey Wait Nodes** | Persist only `(instance_id, profile_id, node_id, wake_at)` in timer store; run **JIT Re-Evaluation** of exit criteria, stock, and suppression list before send |
| **Cross-Channel Capping** | Redis Lua sliding-window counters per `profile_id` (Global 24h + Per-Channel 7d) with `P0 Transactional` bypass and `P1 Lifecycle > P2 Broadcast` prioritization |
