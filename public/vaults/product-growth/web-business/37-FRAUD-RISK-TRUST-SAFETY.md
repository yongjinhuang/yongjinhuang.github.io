# Fraud Detection, Risk Engines & Chargeback Economics

## What Is It?

Every online business that accepts payments, issues promotional credits, or stores account value operates under constant attack from automated botnets, organized crime rings, and opportunistic consumers. **Fraud Detection, Risk Engines, and Chargeback Economics** encompass the real-time decision pipelines, identity verification protocols, and financial dispute lifecycles that allow a platform to maximize legitimate checkout conversion while keeping fraud losses and card network penalties below existential limits.

To a developer, payment processing looks like a simple API call: send a token to Stripe or Adyen, receive `200 OK`, and ship. In reality, card authorization is **not** final settlement. Card networks (Visa, Mastercard, American Express) grant cardholders the right to dispute transactions up to 120 days (and in some edge cases up to 540 days) after purchase. When a chargeback occurs, the issuing bank forcibly pulls the funds from the merchant's bank account, charges a non-refundable fee ($15–$50), and increments the merchant's network dispute ratio.

Beyond stolen cards, Risk and Trust & Safety systems defend the full user lifecycle: stopping **Account Takeovers (ATO)** from credential stuffing, blocking **Card Testing (BIN attacks)** that rack up thousands in gateway fees in minutes, dismantling **Promo & Referral Abuse Rings** across emulator farms, and deflecting **Friendly Fraud** where real buyers falsely dispute valid charges.

## Why Should You Care?

Engineering bugs usually degrade UX temporarily; risk and fraud failures can **bankrupt a company or permanently revoke its ability to accept credit cards**.

1. **Every fraud loss costs nearly 2x the transaction value**: When a fraudster buys a $100 physical item with a stolen card, you lose the $100 principal, wholesale cost of goods ($60), shipping ($10), non-refundable gateway processing fees (~$3.20), and a $15–$25 chargeback penalty. A single $100 fraudulent order causes ~$190+ in net loss, requiring 19 legitimate orders at a 10% margin just to break even.
2. **Breaching the 0.9% chargeback threshold triggers card network probation**: Visa and Mastercard strictly monitor dispute-to-transaction ratios. Crossing **0.9%** under Visa's VDMP/VAMP rules or **1.0%** under Mastercard's ECM program places your merchant account in monitoring, triggers escalating fines ($50–$100 per dispute), locks 10%–20% of revenue in a 180-day rolling reserve, or terminates your account and places company directors on the **MATCH list** (Terminated Merchant File)—a 5-year global blacklist across all acquiring banks.
3. **False positives silently destroy more revenue than fraud**: Blocking 5% of legitimate customers at checkout ("False Positives" or "Insult Rate") loses the immediate sale and permanently churns 30%–50% of declined buyers. Risk engineering is a precision-recall optimization balancing fraud loss against conversion.
4. **Evidence logging is an architectural requirement**: Winning a friendly fraud dispute under **Visa Compelling Evidence 3.0 (CE 3.0)** requires linking historical undisputed orders to the disputed transaction using cryptographic device fingerprints, IP addresses, and shipping records stored for 365+ days. If engineers don't persist these exact fields at login and checkout, finance cannot win representment.

## How It Works (The Business Flow)

### 1. Real-Time Synchronous vs. Asynchronous Risk Decision Pipeline

A risk engine cannot run slow graph queries on the critical path of checkout without ruining latency. Platforms split evaluation into a **Synchronous Fast Path** (budgeted under 50–100ms) and an **Asynchronous Deep Path** (running over seconds to days).

```html preview title="Real-Time Synchronous vs. Asynchronous Risk Decision Pi"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Real-Time Synchronous vs. Asynchronous Risk Decision Pi</title>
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
      max-width: 1228px;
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
    svg { display: block; width: 100%; min-width: 1228px; }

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
    <h1>Real-Time Synchronous vs. Asynchronous Risk Decision Pi</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1228 1776" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-fraud-risk-trust-safety-0-0-title 37-fraud-risk-trust-safety-0-0-desc">
        <title id="37-fraud-risk-trust-safety-0-0-title">Real-Time Synchronous vs. Asynchronous Risk Decision Pi</title>
        <desc id="37-fraud-risk-trust-safety-0-0-desc">Architecture diagram for 1. Real-Time Synchronous vs. Asynchronous Risk Decision Pi illustrating relationships across Web / Mobile Client Device Fingerprint + Behavioral Biometrics, WAF / Edge Rate Limiter JA3/JA4 TLS + </desc>
        <defs>
          <pattern id="37-fraud-risk-trust-safety-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="37-fraud-risk-trust-safety-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="37-fraud-risk-trust-safety-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="37-fraud-risk-trust-safety-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="37-fraud-risk-trust-safety-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#37-fraud-risk-trust-safety-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="188" y="420" width="796" height="704" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="200" y="424" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="266" y="433" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">2. SYNC RISK ENGINE (…</text>
        <rect class="dd-zone" x="304" y="1232" width="796" height="104" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="316" y="1236" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="366" y="1245" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">3. SYNC OUTCOMES</text>
        <path class="dd-line-muted" d="M 730,148 V 176 Q 730,184 722,184 H 596 Q 588,184 588,192 V 284" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 592,344 V 375 Q 592,380 587,380 H 587 Q 582,380 582,385 V 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 578,504 V 532 Q 578,540 570,540 H 562 Q 554,540 554,548 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 545,696 V 724 Q 545,732 537,732 H 324 Q 316,732 316,740 V 848" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 596,696 V 740 Q 596,748 588,748 H 565 Q 557,748 557,756 V 856" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 647,696 V 756 Q 647,764 655,764 H 854 Q 862,764 862,772 V 848" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 320,920 V 952 Q 320,960 328,960 H 554 Q 562,960 562,968 V 1044" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 600,916 V 968 Q 600,976 608,976 H 610 Q 618,976 618,984 V 1044" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 569,1108 V 1136 Q 569,1144 561,1144 H 440 Q 432,1144 432,1152 V 1260" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 603,1108 V 1152 Q 603,1160 611,1160 H 704 Q 712,1160 712,1168 V 1260" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 636,1108 V 1168 Q 636,1176 644,1176 H 706 a 6,6 0 0,1 12,0 H 974 Q 982,1176 982,1184 V 1260" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 536,1108 V 1184 Q 536,1192 528,1192 H 438 a 6,6 0 0,0 -12,0 H 186 Q 178,1192 178,1200 V 1260" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 182,1316 V 1348 Q 182,1356 190,1356 H 566 Q 574,1356 574,1364 V 1440" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 586,1512 V 1540 Q 586,1548 578,1548 H 557 Q 549,1548 549,1556 V 1632" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 716,1320 V 1364 Q 716,1372 724,1372 H 1112 Q 1120,1372 1120,1380 V 1556 Q 1120,1564 1112,1564 H 623 Q 615,1564 615,1572 V 1632" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 419,148 V 192 Q 419,200 427,200 H 582 a 6,6 0 0,1 12,0 H 1128 Q 1136,200 1136,208 V 548 Q 1136,556 1128,556 H 630 Q 622,556 622,564 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 493,148 V 208 Q 493,216 501,216 H 582 a 6,6 0 0,1 12,0 H 1144 Q 1152,216 1152,224 V 772 Q 1152,780 1144,780 H 868 a 6,6 0 0,0 -12,0 H 635 Q 627,780 627,788 V 856" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 320,920 V 952 Q 320,960 328,960 H 554 Q 562,960 562,968 V 1044"/>
        <rect class="dd-mask" x="480" y="1125" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="500" y="1134" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ALLOW</text>
        <rect class="dd-mask" x="626" y="1141" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="658" y="1150" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CHALLENGE</text>
        <rect class="dd-mask" x="789" y="1157" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="809" y="1166" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BLOCK</text>
        <rect class="dd-mask" x="557" y="1584" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="599" y="1593" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RING DETECTED</text>
        <rect class="dd-mask" x="818" y="1545" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="868" y="1554" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HIGH AOV PHYSIC…</text>
        <rect class="dd-mask" x="772" y="197" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="822" y="206" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RETRAIN &amp; CALIB…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Web / Mobile Client, WAF / Edge Rate Limiter, Delayed Ground Truth Labe">
          <rect class="dd-mask" x="624" y="76" width="212" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="624" y="76" width="212" height="72" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="730" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Web / Mobile Client</text>
          <text class="dd-txt-muted" x="730" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Device Fingerprint + Behavioral</text>
          <text class="dd-txt-muted" x="730" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Biometrics</text>
          <rect class="dd-mask" x="472" y="284" width="232" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="472" y="284" width="232" height="60" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="588" y="310" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WAF / Edge Rate Limiter</text>
          <text class="dd-txt-muted" x="588" y="328" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">JA3/JA4 TLS + ASN/Proxy Check + PoW</text>
          <rect class="dd-mask" x="340" y="76" width="232" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="340" y="76" width="232" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="456" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Delayed Ground Truth Labels</text>
          <text class="dd-txt-muted" x="456" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">TC40 / SAFE / RDR / Chargebacks</text>
          <text class="dd-txt-muted" x="456" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(30–90d)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Checkout / Login API Gateway">
          <rect class="dd-mask" x="496" y="448" width="180" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="496" y="448" width="180" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="586" y="473" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Checkout / Login API</text>
          <text class="dd-txt-ink" x="586" y="488" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Gateway</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Low-Latency Feature Store">
          <rect class="dd-mask" x="480" y="624" width="216" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="480" y="624" width="216" height="72" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="588" y="650" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Low-Latency Feature Store</text>
          <text class="dd-txt-muted" x="588" y="668" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Redis Cluster: Sliding Window</text>
          <text class="dd-txt-muted" x="588" y="681" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Velocities</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Deterministic Rules Engine, Champion ML Model, Shadow / Challenger ML M">
          <rect class="dd-mask" x="204" y="848" width="224" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="204" y="848" width="224" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="316" y="874" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Deterministic Rules Engine</text>
          <text class="dd-txt-muted" x="316" y="892" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Hard Blocks, Allowlists, Velocity</text>
          <text class="dd-txt-muted" x="316" y="905" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Caps</text>
          <rect class="dd-mask" x="480" y="856" width="224" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="480" y="856" width="224" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="592" y="882" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Champion ML Model</text>
          <text class="dd-txt-muted" x="592" y="900" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">LightGBM / XGBoost (Score: 0–999)</text>
          <rect class="dd-mask" x="756" y="848" width="212" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="756" y="848" width="212" height="76" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="862" y="875" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shadow / Challenger ML</text>
          <text class="dd-txt-ink" x="862" y="890" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Model</text>
          <text class="dd-txt-muted" x="862" y="908" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Async Log Only (No Live Impact)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Risk Decision Router">
          <rect class="dd-mask" x="496" y="1044" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="496" y="1044" width="180" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="504" y="1050" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="524" y="1059" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="586" y="1087" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Risk Decision Router</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Low Risk (Score &lt; 300), Medium Risk (Score 300–750), High Risk (Score &gt;">
          <rect class="dd-mask" x="320" y="1260" width="224" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="320" y="1260" width="224" height="60" rx="20" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="432" y="1286" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Low Risk (Score &lt; 300)</text>
          <text class="dd-txt-muted" x="432" y="1304" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Frictionless Auth / TRA Exemption</text>
          <rect class="dd-mask" x="596" y="1260" width="232" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="1260" width="232" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="712" y="1286" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Medium Risk (Score 300–750)</text>
          <text class="dd-txt-muted" x="712" y="1304" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Step-Up: 3DS2 Challenge / OTP / Hold</text>
          <rect class="dd-mask" x="880" y="1260" width="204" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="880" y="1260" width="204" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="982" y="1286" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">High Risk (Score &gt; 750)</text>
          <text class="dd-txt-muted" x="982" y="1304" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Hard Decline / Generic Error</text>
          <rect class="dd-mask" x="88" y="1260" width="180" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="1260" width="180" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="178" y="1292" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Stream (Kafka)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Graph &amp; Link Analysis">
          <rect class="dd-mask" x="492" y="1440" width="188" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="492" y="1440" width="188" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="586" y="1466" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Graph &amp; Link Analysis</text>
          <text class="dd-txt-muted" x="586" y="1484" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Sybil Rings, Shared</text>
          <text class="dd-txt-muted" x="586" y="1497" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Device/Card/Address</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Manual Review Queue">
          <rect class="dd-mask" x="480" y="1632" width="212" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="480" y="1632" width="212" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="586" y="1658" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Manual Review Queue</text>
          <text class="dd-txt-muted" x="586" y="1676" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pre-Fulfillment Hold Inspection</text>
        </g>
        <line class="dd-rule" x1="40" y1="1724" x2="1188" y2="1724" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1740" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1752" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1760" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-security" x="150" y="1752" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="170" y="1760" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-backend" x="280" y="1752" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="1760" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="395" y="1752" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="1760" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="505" y="1752" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="525" y="1760" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 2. Device Fingerprinting & Behavioral Biometrics

Fraudsters clear cookies, rotate residential proxy IPs, and spoof `User-Agent` strings. To identify repeat offenders across sessions, client SDKs collect multi-layered telemetry:

- **Hardware & Browser Fingerprinting**: Renders hidden HTML5 Canvas 2D/WebGL scenes, measures `AudioContext` oscillator variations, enumerates system fonts and WebRTC local IPs, and checks `navigator.hardwareConcurrency`, screen dimensions, and timezone mismatches against IP geolocation.
- **Network & TLS Fingerprinting (JA3 / JA4)**: Before parsing HTTP payloads, the edge load balancer inspects TLS ClientHello cipher suites, extensions, and HTTP/2 frame settings. A Python scraper spoofing a Chrome `User-Agent` is immediately exposed by its TLS JA4 hash, while ASN lookups flag datacenter IPs, VPNs, and residential proxy networks.
- **Anti-Detect Browser & Emulator Detection**: Organized fraud rings use anti-detect browsers (Multilogin, Dolphin Anty) or Android emulators (LDPlayer, Nox) that inject noise into Canvas hashes. Risk SDKs (FingerprintJS, Sardine, ThreatMetrix, Forter) detect overridden browser prototypes (`HTMLCanvasElement.prototype.toDataURL`) or mobile gyroscope/accelerometer sensors showing zero natural micro-tremors.
- **Behavioral Biometrics**: Legitimate buyers type card numbers in bursts, hit `Backspace` on typos, move mice in curved trajectories, and hold phones at natural angles. Fraudsters paste stolen PANs (`Ctrl+V` / `paste` event on card inputs) or drive DOM elements via headless scripts (`webdriver=true`, zero mouse duration). Paste detection on the card field combined with a brand-new device ID is one of the strongest fraud signals in e-commerce.

### 3. Rules Engine + Shadow ML Scoring

Mature risk platforms combine deterministic rules with machine learning in a dual-layer architecture:

- **Real-Time Feature Store (Sliding Window Velocities)**: Using Redis sorted sets (`ZSET`) or Flink streaming aggregators, the system computes sub-10ms velocity counters such as `distinct_cards_by_device_1h`, `distinct_accounts_by_ip_24h`, `failed_cvv_by_user_15m`, and `ip_to_billing_zip_distance_km`.
- **Deterministic Rules Engine**: Executes fast, explainable boolean DSL expressions (`IF distinct_cards_by_device_1h > 3 AND ip_country != bin_country THEN BLOCK`). Rules are vital for zero-day attacks: when a novel BIN attack starts at 2:00 AM, an analyst can hot-reload a rule in 30 seconds without waiting weeks for ML retraining.
- **Gradient Boosted Trees & Shadow ML Scoring**: Because fraudsters probe static rule thresholds, ML models (LightGBM, XGBoost, CatBoost over 200+ features) score subtle non-linear interactions (`0–999`). Because a miscalibrated model can accidentally block 20% of legitimate revenue, new models are deployed in **Shadow Mode (Dark Launch)**: they score live production payloads and log predictions to the data warehouse without affecting checkout decisions.
- **Handling 30–90 Day Label Maturity Delay**: Fraud ground truth takes 30–90 days to arrive as chargebacks, and blocked transactions produce no labels (**Reject Inference**). Risk teams use early proxy signals (issuer declines, TC40 notices) and allow a 0.5% random exploration sample ("Control Group") through untouched to measure true false-positive rates.

### 4. 3DS2 Liability Shift & TRA Exemptions

For medium-risk payments—or transactions in Europe/UK governed by PSD2 **Strong Customer Authentication (SCA)**—merchants invoke **EMV 3-D Secure 2 (3DS2)**.

- **Frictionless vs. Challenge Flow**: Legacy 3DS1 redirected buyers to clunky bank popups and killed conversion by 30%. Modern 3DS2 sends 100+ device and order telemetry fields to the issuing bank via the Directory Server. If the issuer trusts the telemetry, it approves silently (**Frictionless Flow**); if suspicious, it triggers a biometric/OTP prompt in the user's banking app (**Challenge Flow**).
- **Liability Shift & ECI Codes**: Passing 3DS2 (Frictionless or Challenge, returning **ECI 05** on Visa or **ECI 02** on Mastercard; or **ECI 06/01** when attempted against a non-enrolled issuer) triggers **Liability Shift**: financial responsibility for fraud chargebacks (e.g., Visa 10.4) moves from the **Merchant** to the **Issuing Bank**. However, 3DS2 does *not* cover non-fraud consumer disputes ("Item Not Received"), and networks revoke liability shift if a merchant's 3DS fraud rate exceeds excessive thresholds.
- **PSD2 SCA & TRA (Transaction Risk Analysis) Exemptions**: To avoid 8%–15% conversion drop from mandatory challenges in Europe, merchants request SCA exemptions:
  - **Low-Value Exemption**: Under **€30** (up to 5 consecutive transactions or €100 cumulative).
  - **MIT (Merchant-Initiated Transactions)**: Recurring subscription renewals referencing the initial 3DS-authenticated `scheme_transaction_id`.
  - **TRA Exemption**: Low-fraud acquirers/merchants can skip SCA challenges up to specific ceilings based on the acquirer's rolling fraud rate: **€100** (if fraud `< 0.13%`), **€250** (`< 0.06%`), or **€500** (`< 0.01%`). Claiming a TRA exemption keeps fraud liability on the merchant.

### 5. Pre-Dispute to Chargeback Representment Flow

When fraud or buyer's remorse slips past checkout, post-transaction dispute defense determines whether the merchant absorbs a minor refund or suffers a network ratio penalty.

```html preview title="Pre-Dispute to Chargeback Representment Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Pre-Dispute to Chargeback Representment Flow</title>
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
    <h1>Pre-Dispute to Chargeback Representment Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1876" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-fraud-risk-trust-safety-1-1-title 37-fraud-risk-trust-safety-1-1-desc">
        <title id="37-fraud-risk-trust-safety-1-1-title">Pre-Dispute to Chargeback Representment Flow</title>
        <desc id="37-fraud-risk-trust-safety-1-1-desc">Architecture diagram for 5. Pre-Dispute to Chargeback Representment Flow illustrating relationships across Cardholder Completes Transaction ($120) Settled at T+1, Cardholder Contacts Issuing Bank 'I don't recognize this </desc>
        <defs>
          <pattern id="37-fraud-risk-trust-safety-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="37-fraud-risk-trust-safety-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="37-fraud-risk-trust-safety-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="37-fraud-risk-trust-safety-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="37-fraud-risk-trust-safety-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#37-fraud-risk-trust-safety-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 482,152 V 185 Q 482,188 479,188 H 479 Q 476,188 476,191 V 256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 488,332 V 360 Q 488,368 480,368 H 480 Q 472,368 472,376 V 436" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 457,504 V 532 Q 457,540 449,540 H 356 Q 348,540 348,548 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 503,504 V 548 Q 503,556 511,556 H 608 Q 616,556 616,564 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 620,684 V 712 Q 620,720 612,720 H 500 Q 492,720 492,728 V 788" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 507,856 V 884 Q 507,892 515,892 H 616 Q 624,892 624,900 V 976" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 461,856 V 900 Q 461,908 453,908 H 348 Q 340,908 340,916 V 976" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 344,1064 V 1092 Q 344,1100 352,1100 H 460 Q 468,1100 468,1108 V 1168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 446,1236 V 1264 Q 446,1272 438,1272 H 344 Q 336,1272 336,1280 V 1364" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 510,1236 V 1280 Q 510,1288 518,1288 H 576 Q 584,1288 584,1296 V 1356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 588,1428 V 1456 Q 588,1464 580,1464 H 493 Q 485,1464 485,1472 V 1532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 453,1600 V 1628 Q 453,1636 445,1636 H 360 Q 352,1636 352,1644 V 1720" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 499,1600 V 1644 Q 499,1652 507,1652 H 620 Q 628,1652 628,1660 V 1720" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 488,332 V 360 Q 488,368 480,368 H 480 Q 472,368 472,376 V 436"/>
        <rect class="dd-mask" x="352" y="521" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="402" y="530" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CUSTOMER RECOGN…</text>
        <rect class="dd-mask" x="510" y="537" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="560" y="546" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PROCEEDS TO FRA…</text>
        <rect class="dd-mask" x="516" y="873" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="566" y="882" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RULE MATCHES: A…</text>
        <rect class="dd-mask" x="350" y="889" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="400" y="898" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO MATCH OR NOT…</text>
        <rect class="dd-mask" x="341" y="1253" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="391" y="1262" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOW VALUE / WEA…</text>
        <rect class="dd-mask" x="497" y="1269" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="547" y="1278" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STRONG EVIDENCE…</text>
        <rect class="dd-mask" x="360" y="1617" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="402" y="1626" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MERCHANT WINS</text>
        <rect class="dd-mask" x="518" y="1633" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="564" y="1642" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MERCHANT LOSES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Cardholder Completes Transaction ($120), Cardholder Contacts Issuing Ba">
          <rect class="dd-mask" x="392" y="76" width="180" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="76" width="180" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="103" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cardholder Completes</text>
          <text class="dd-txt-ink" x="482" y="118" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transaction ($120)</text>
          <text class="dd-txt-muted" x="482" y="136" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Settled at T+1</text>
          <rect class="dd-mask" x="364" y="256" width="232" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="256" width="232" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="283" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cardholder Contacts Issuing</text>
          <text class="dd-txt-ink" x="480" y="298" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Bank</text>
          <text class="dd-txt-muted" x="480" y="316" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;I don&#x27;t recognize this charge&#x27;</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Order Insight /">
          <rect class="dd-mask" x="404" y="436" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="436" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="442" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="432" y="451" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="473" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Insight /</text>
          <text class="dd-txt-muted" x="480" y="491" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Consumer Clarity?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Dispute Aborted at Issuer, Issuer Files Fraud Notice">
          <rect class="dd-mask" x="240" y="624" width="216" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="240" y="624" width="216" height="60" rx="20" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="348" y="650" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dispute Aborted at Issuer</text>
          <text class="dd-txt-muted" x="348" y="668" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">$0 Loss, 0 Ratio Impact</text>
          <rect class="dd-mask" x="508" y="624" width="216" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="624" width="216" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="616" y="650" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Issuer Files Fraud Notice</text>
          <text class="dd-txt-muted" x="616" y="668" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Visa TC40 / Mastercard SAFE</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Verifi RDR or">
          <rect class="dd-mask" x="404" y="788" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="788" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="794" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="432" y="803" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="825" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Verifi RDR or</text>
          <text class="dd-txt-muted" x="480" y="843" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ethoca Alert Active?</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Pre-Dispute Auto-Refund Issued, Formal Chargeback Created (TC15), Evalu">
          <rect class="dd-mask" x="508" y="976" width="232" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="508" y="976" width="232" height="88" rx="20" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="624" y="1002" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pre-Dispute Auto-Refund</text>
          <text class="dd-txt-ink" x="624" y="1017" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Issued</text>
          <text class="dd-txt-muted" x="624" y="1035" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Loss: $120 + $15 Alert Fee · NO</text>
          <text class="dd-txt-muted" x="624" y="1048" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Formal Chargeback (Saves VDMP Ratio)</text>
          <rect class="dd-mask" x="224" y="976" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="224" y="976" width="232" height="88" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="340" y="1002" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Formal Chargeback Created</text>
          <text class="dd-txt-ink" x="340" y="1017" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(TC15)</text>
          <text class="dd-txt-muted" x="340" y="1035" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">$120 Debited + $20 Dispute Fee ·</text>
          <text class="dd-txt-muted" x="340" y="1048" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Counts Against 0.9% VDMP / ECM Ratio!</text>
          <rect class="dd-mask" x="376" y="1168" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1168" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="1174" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="404" y="1183" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="478" y="1205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Evaluate Representment</text>
          <text class="dd-txt-muted" x="478" y="1223" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CE 3.0 Eligible or High Value?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Accept Chargeback, Submit Representment Package">
          <rect class="dd-mask" x="256" y="1364" width="160" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="256" y="1364" width="160" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="336" y="1390" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Accept Chargeback</text>
          <text class="dd-txt-muted" x="336" y="1408" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Close Case</text>
          <rect class="dd-mask" x="468" y="1356" width="232" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="468" y="1356" width="232" height="72" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="584" y="1382" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Submit Representment Package</text>
          <text class="dd-txt-muted" x="584" y="1400" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2+ Historical Undisputed Tx</text>
          <text class="dd-txt-muted" x="584" y="1413" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(120–365d) · Matching IP/Device ID +…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Issuer Reviews">
          <rect class="dd-mask" x="404" y="1532" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1532" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="1538" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="432" y="1547" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="1569" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Issuer Reviews</text>
          <text class="dd-txt-muted" x="480" y="1587" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Evidence</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Funds Re-Credited ($120), Accept Loss or Escalate to">
          <rect class="dd-mask" x="228" y="1720" width="228" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="228" y="1720" width="228" height="72" rx="20" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="342" y="1746" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Funds Re-Credited ($120)</text>
          <text class="dd-txt-muted" x="342" y="1764" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Dispute Still Counted in Ratio ·</text>
          <text class="dd-txt-muted" x="342" y="1777" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Unless Stopped Pre-Dispute via CE 3…</text>
          <rect class="dd-mask" x="508" y="1720" width="224" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="1720" width="224" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="620" y="1746" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Accept Loss or Escalate to</text>
          <text class="dd-txt-muted" x="620" y="1764" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pre-Arbitration / Network</text>
          <text class="dd-txt-muted" x="620" y="1777" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Arbitration ($500+ Fee)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1824" x2="920" y2="1824" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1840" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1852" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1860" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1852" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1860" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="275" y="1852" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1860" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

### 6. Visa VDMP / VAMP, Mastercard ECM, Early Fraud Warnings & CE 3.0

- **Visa VDMP / VFMP / VAMP & Mastercard ECM Thresholds**:
  - **Standard Threshold**: **0.9% dispute ratio** and **100+ disputes/month** for Visa VDMP ($\text{Month } T \text{ Disputes} \div \text{Month } T \text{ Settled Transactions}$), or **1.0%–1.5%** and **100+ disputes/month** for Mastercard ECM (using Month $T-1$ sales as denominator). Visa's unified **VAMP** program combines fraud notices (TC40) and non-fraud disputes (TC15) into a single basis-point ratio.
  - **Excessive Threshold**: **1.8% ratio** and **1,000+ disputes/month**, triggering immediate $50–$100 per-dispute fines, rolling reserves, and mandatory account termination (**MATCH list**).
- **Early Fraud Warnings (TC40 / SAFE) & Pre-Dispute Auto-Refund Deflection (Verifi RDR / Ethoca)**:
  - **Visa TC40 & Mastercard SAFE** are non-financial fraud notices emitted when an issuer marks a card stolen, arriving via webhook days before the chargeback. Backend handlers must immediately ban the account, cancel unshipped physical orders, and blocklist the device fingerprint.
  - **Verifi Order Insight & RDR (Rapid Dispute Resolution)** (Visa) and **Ethoca Alerts** (Mastercard) intercept disputes at the issuer inquiry stage. Order Insight shows the bank your receipt, item list, and IP to jog the buyer's memory. If the buyer still disputes, **RDR / Ethoca** automatically refunds the transaction based on merchant rules (e.g., auto-refund disputes `< $150`) for a $15–$25 alert fee—preventing a formal TC15 chargeback from ever hitting your 0.9% VDMP/ECM ratio.
- **Visa Compelling Evidence 3.0 (CE 3.0)**: Overturns Reason Code **10.4 (Other Fraud — Card Absent)** friendly fraud with a deterministic issuer liability shift. You must supply **at least 2 prior undisputed transactions** on the **same card** settled **120 to 365 days before** the disputed transaction, where **at least 2 of 4 core fields** match across all three transactions (`user_id`, `ip_address`, `shipping_address`, `device_id`) AND **at least one matched field is `ip_address` or `device_id`**.

## Key Terms You'll Hear

| Term | What It Means |
| --- | --- |
| **Chargeback (Dispute)** | A forced transaction reversal by the issuing bank that debits the merchant, charges a $15–$50 penalty fee, and increments the network dispute ratio. |
| **Representment** | Fighting a chargeback by submitting structured evidence (delivery confirmation, usage logs, CE 3.0 payload) to the issuer. |
| **Friendly Fraud (First-Party)** | When a legitimate cardholder buys and receives goods/services, then falsely disputes the charge with their bank as "unrecognized" or "not received." |
| **ATO (Account Takeover)** | Attackers hijacking legitimate accounts via credential stuffing, phishing, or session theft to drain balances or spend stored cards. |
| **Card Testing (BIN Attack)** | Bots enumerating thousands of stolen or Luhn-generated PAN/CVV combinations on low-friction checkouts to discover active cards. |
| **Promo / Sybil Abuse** | Fraud rings using Android emulators, SIM farms, and residential proxies to mass-harvest new-user coupons and referral bonuses. |
| **3DS2 & Liability Shift** | EMV 3-D Secure 2 protocol (`ECI 05`/`02`) that shifts financial liability for fraud chargebacks from the merchant to the issuing bank. |
| **TRA Exemption** | PSD2 Transaction Risk Analysis exemption allowing low-fraud acquirers to skip 3DS challenges up to €100/€250/€500 in Europe. |
| **VDMP / VFMP / VAMP / ECM** | Visa and Mastercard monitoring programs; crossing 0.9% (Visa) or 1.0% (Mastercard) triggers fines, reserves, or termination. |
| **TC40 / SAFE** | Non-financial early fraud warnings sent by Visa (TC40) and Mastercard (SAFE) when an issuer flags a transaction as fraudulent. |
| **Verifi RDR / Ethoca** | Pre-dispute deflection networks that auto-refund disputes at the issuer stage before they become formal TC15 chargebacks. |
| **Visa CE 3.0** | Compelling Evidence 3.0 standard requiring 2+ undisputed orders (120–365d old) matching IP or Device ID to defeat 10.4 friendly fraud. |
| **Shadow Mode (Dark Launch)** | Running a candidate ML fraud model on live traffic and logging predictions without blocking or challenging real customers. |
| **MATCH List (TMF)** | Global 5-year acquiring bank blacklist for merchants and directors terminated due to excessive chargebacks. |

## Common Patterns

### Pattern 1: Defending Against Card Testing (BIN Attacks)

Bots take a stolen card list or a 6/8-digit **BIN prefix** and use the **Luhn algorithm** to test thousands of cards against your checkout. Even when 99% decline, payment gateways charge **$0.05–$0.15 per authorization attempt**, costing tens of thousands of dollars in hours and causing issuers to block your Merchant ID.
- **Defense**: Never allow unauthenticated `PaymentIntent` creation without Proof-of-Work / Cloudflare Turnstile. Enforce Redis sliding-window velocity caps per `user_id` (max 3 declines/15m), `device_id`, and `/24 IPv4` subnet. Add a **BIN Velocity Circuit Breaker** that forces 3DS2 + CAPTCHA if a single BIN sees >20 rapid declines, and cache card token fingerprints locally so hard declines (`stolen_card`, `invalid_account`) are never re-submitted to the card network.

### Pattern 2: Dismantling Promo & Referral Abuse Rings (Sybil Defense)

Organized abuse rings use Android emulators, $0.08 SIM-box OTP numbers, and rotating proxies to harvest "New User $20 Off" and referral bonuses.
- **Defense**: Block VoIP/virtual carriers via telecom lookup APIs and normalize email aliases (`u.s.e.r+1@gmail.com`). Deduplicate eligibility by hardware `device_id` and PSP `card.fingerprint`. Standardize shipping addresses and apply **Jaro-Winkler / Levenshtein fuzzy matching** + geohash clustering to catch mutated apartment strings (`"Apt 4B"` vs `"#4-B"`). Model accounts, devices, cards, and addresses as a graph to block connected Sybil star topologies, and hold referral rewards in **Pending Escrow** until the referee's order ships and clears a 14-day refund window.

### Pattern 3: Stopping Account Takeover (ATO) & Post-Login Drain

Attackers run credential stuffing with breached `email:password` combo lists and immediately buy liquid digital gift cards or change payout bank accounts.
- **Defense**: Evaluate login telemetry for **Impossible Travel** (`velocity > 900 km/h`) and unseen devices to trigger Step-Up Auth (Passkey/TOTP). Enforce **Zero-Trust Session Gating** on high-risk post-login mutations (gift card checkout, email/phone change, payout bank change), and impose a **24–72 hour withdrawal cooling-off period** with an instant *"Freeze Account"* alert sent to the old email/phone whenever credentials change.

### Pattern 4: Adaptive 3DS2 & Dynamic RDR Deflection

Route low-risk transactions (`Score < 250`) through frictionless checkout or **TRA Exemptions**; route medium-risk (`250–700`) through **3DS2** for Liability Shift; and **Hard Block** high-risk (`> 700`) before calling 3DS2 so fraud doesn't pollute your 3DS fraud rate. Simultaneously, adjust **Verifi RDR** auto-refund rules dynamically: auto-refund only `< $50` disputes when your VDMP ratio is `< 0.45%` (fighting larger ones with CE 3.0), and raise RDR auto-refund ceilings to `$500+` if your rolling ratio approaches `0.65%`.

## Gotchas

- **Blocking Shared CGNAT or Corporate IP Addresses**: Mobile carriers share one public IPv4 address across thousands of phones via CGNAT. Never block by IP alone; combine IP with `device_id`, TLS JA4 hash, and session behavior.
- **Issuing a Manual Refund After a Chargeback Arrives ("Double Refund")**: A chargeback immediately debits your merchant account. If support also clicks "Refund" in your dashboard, the buyer gets paid **twice**! Automatically disable the internal refund button the instant a `chargeback.created` or `rdr.alert` webhook fires.
- **Leaking Risk Rules in Error Messages**: Never return `"Blocked: 4 cards attempted on device"`. Attackers use specific errors to tune their bots. Always return a generic payment decline or delay rejection on promo abuse.
- **Retrying Hard Declines**: Retrying `stolen_card`, `lost_card`, or `invalid_account` triggers $0.10–$1.50 card network misuse fines per attempt. Only retry soft declines (`insufficient_funds`, `issuer_unavailable`).
- **Assuming Winning Representment Removes the Chargeback from Your 0.9% Ratio**: Once a formal TC15 chargeback is filed, it counts against your VDMP/ECM ratio **even if you win representment** (unless resolved pre-dispute via RDR or CE 3.0 Order Insight).
- **Wiping IP and Device Logs Before 365 Days**: Purging `ip_address` or `device_id` after 30 days disqualifies you from **Visa CE 3.0**, which requires matching historical orders **120–365 days old**. Retain fraud telemetry for 13–18 months under GDPR Art. 6(1)(f).

## Quick Reference

```
Risk Engine SLA & Architecture:
  Synchronous Fast Path (< 100ms):
    Edge WAF (JA4 TLS + ASN) → Redis Velocity Features → Rules Engine + Champion GBDT Model
  Decision Tiers:
    Score 0–299   → ALLOW (Frictionless / Request PSD2 TRA Exemption)
    Score 300–749 → CHALLENGE (3DS2 Step-Up / Biometric OTP / Pre-Fulfillment Hold)
    Score 750–999 → BLOCK (Generic Decline / Do Not Call Payment Gateway)
  Asynchronous Deep Path (Seconds to Days):
    Kafka Event Stream → Graph Sybil Clustering → Manual Review Queue → 30-90d Label Feedback

Card Network Monitoring Thresholds:
  Formula: Monthly Chargebacks / Monthly Settled Transactions
  Safe Zone:          < 0.50% (Normal operations)
  Early Warning:      0.65% & 75+ disputes/mo (Remediation plan required)
  Standard Breach:    0.90% & 100+ disputes/mo (Visa VDMP) | 1.0% (Mastercard ECM)
  Excessive Breach:   1.80% & 1,000+ disputes/mo ($50-$100/dispute fines + MATCH risk)

PSD2 SCA & TRA Exemption Tiers (Europe / UK):
  Low-Value Exemption: < €30 (max 5 consecutive or €100 cumulative)
  TRA Ceiling €100:    Acquirer fraud rate < 0.13%
  TRA Ceiling €250:    Acquirer fraud rate < 0.06%
  TRA Ceiling €500:    Acquirer fraud rate < 0.01%

Visa Compelling Evidence 3.0 (CE 3.0) Checklist (Reason Code 10.4):
  [x] Provide 2+ prior undisputed transactions on the SAME card
  [x] Historical transactions settled 120 to 365 days BEFORE the disputed transaction
  [x] Match at least 2 of 4 fields: (1) User ID, (2) IP Address, (3) Shipping Address, (4) Device ID
  [x] MANDATORY: At least 1 matched field MUST be IP Address OR Device ID

Pre-Dispute vs. Formal Chargeback Economics ($100 Order):
  Order Insight Deflection: $0 principal lost  | ~$1-$3 inquiry fee | 0 ratio impact
  Verifi RDR / Ethoca:      $100 auto-refunded | ~$15-$25 alert fee | 0 VDMP CB count
  Formal Chargeback (Lost): $100 debited       | ~$20-$50 CB fee    | +1 VDMP CB count
```
