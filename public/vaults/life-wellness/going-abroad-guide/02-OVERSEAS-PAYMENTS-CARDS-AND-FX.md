# Overseas Payments, Credit Cards, Cash and Currency Pitfalls

Inside Mainland China, carrying nothing but a smartphone with WeChat Pay and Alipay works 99.9% of the time. Abroad, **relying solely on WeChat Pay, Alipay, or a domestic single-logo UnionPay (`62` prefix) card is the single fastest way to get stranded** at a subway turnstile, hotel front desk, highway toll booth, or neighborhood restaurant.

This module explains how global payment rails actually clear transactions, which exact cards to apply for in Mainland China (and Hong Kong), how to configure Apple Pay and overseas transit cards, how to defeat predatory POS exchange-rate traps, and how to handle overseas ATM cash and tax refunds without losing 5% to 15% in hidden fees.

---

## 1. Why Alipay & WeChat Pay Fail Outside Tourist Malls

Alipay (`支付宝`, including `Alipay+`) and WeChat Pay (`微信支付`) have expanded impressively into Asian duty-free stores, Japanese convenience stores (`7-Eleven`, `Lawson`, `FamilyMart`), Singapore Changi, and Thai malls. Despite this, they fail across four critical real-world scenarios:

1. **Unattended & Offline Infrastructure (`无人值守终端`)**: London Underground / NYC Subway / Singapore MRT contactless gates, European train ticket kiosks (`SNCF`, `DB`, `Trenitalia`), Japanese local ramen shop ticket machines (`食券机`), unmanned highway tolls, and self-service gas stations **only accept EMV Contactless/Chip cards or local coins/notes**.
2. **Pre-Authorization Deposits (`酒店与租车预授权 Deposit`)**: International hotels (US, Europe, Singapore, Australia) and all car rental counters require a physical **Visa, Mastercard, or Amex** card at check-in to place a temporary pre-authorization hold (`预授权冻结`, typically USD 100 to 500). QR wallets cannot process open-ended credit pre-authorizations.
3. **Merchant Discount Rate (MDR) & Local Habits**: Outside Chinese-tourist shopping districts (`银座`, `新宿`, `奥斯曼大道`), 90%+ of local cafés, bistros, museums, and clinics in Europe, North America, Australia, and rural Japan accept only Visa/Mastercard/Amex or cash.
4. **Online Ride-Hailing & Ticketing**: While Grab in Southeast Asia supports Alipay binding, **Uber, Bolt, Lyft, Trainline, SmartEX, and airline onboard Wi-Fi** overwhelmingly require an international Visa/Mastercard/Apple Pay rail with 3D Secure (`3DS`) authentication.

### The Resilient 4-Layer Payment Architecture

Never travel abroad with a single point of failure. Carry a layered wallet:

```html preview title="The Resilient 4-Layer Payment Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Resilient 4-Layer Payment Architecture</title>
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
      max-width: 1280px;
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
    svg { display: block; width: 100%; min-width: 1280px; }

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
    <p class="eyebrow">Steps · Life Wellness</p>
    <h1>The Resilient 4-Layer Payment Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-overseas-payments-cards-and-fx-0-0-title 02-overseas-payments-cards-and-fx-0-0-desc">
        <title id="02-overseas-payments-cards-and-fx-0-0-title">The Resilient 4-Layer Payment Architecture</title>
        <desc id="02-overseas-payments-cards-and-fx-0-0-desc">Steps diagram for The Resilient 4-Layer Payment Architecture illustrating relationships across Overseas Payment Scenario, Layer 1: Apple Pay / Tap-to-Pay EMV (0% FX Fee Visa or Mastercard), Layer 2: Physical EMV Chip Car</desc>
        <defs>
          <pattern id="02-overseas-payments-cards-and-fx-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-overseas-payments-cards-and-fx-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-overseas-payments-cards-and-fx-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-overseas-payments-cards-and-fx-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-overseas-payments-cards-and-fx-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-overseas-payments-cards-and-fx-0-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Overseas Payment Scenario">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Overseas Payment Scenario</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Layer 1: Apple Pay / Tap-t…">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 1: Apple Pay / Tap-t…</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(0% FX Fee Visa or Mastercard)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Layer 2: Physical EMV Chip…">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 2: Physical EMV Chip…</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Backup Bank Visa + Backup</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Mastercard)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Layer 3: Alipay / WeChat…">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 3: Alipay / WeChat…</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Check Diamond/Black-Gold FX Rate</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">vs Visa)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Layer 4: Local Cash Notes">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 4: Local Cash Notes</text>
          <text class="dd-txt-muted" x="1088" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Withdrawn via Fee-Free</text>
          <text class="dd-txt-muted" x="1088" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">UnionPay/Visa ATM)</text>
        </g>
        <line class="dd-rule" x1="80" y1="476" x2="1200" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="80" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-box-backend" cx="88" cy="518" r="6" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="102" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stage</text>
        <circle class="dd-box-focal" cx="188" cy="518" r="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="202" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Focal transformation</text>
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

## 2. Applying in Mainland China for True Overseas EMV Cards

### Card Hardware & Network Anatomy
- **Avoid Legacy Dual-Logo Magnetic-Stripe Cards (`双标磁条卡`)**: Old cards bearing both `UnionPay + Visa` on one magnetic stripe lack modern EMV chips, cannot tap (`不支持拍卡 Contactless`), and are easily skimmed (`盗刷`) in Southeast Asia and the Americas.
- **What You Actually Need**: A **Chip + Contactless (`芯片 + 水波纹拍卡标志`)** card on the **Visa** or **Mastercard** network:
  - **EMV Contactless (`Tap to Pay / 拍卡`)**: Look for the sideways four-bar radio wave symbol on the card face. In the UK, Australia, Singapore, and Europe, 95% of transactions are completed simply by tapping the card (or Apple Pay) against the reader in 0.5 seconds—your card never leaves your hand!
  - **Zero FX Conversion Fee (`0% 货币转换费 / 免货转`)**: Traditional USD-denominated cards charge a **1.5% currency conversion surcharge** whenever you spend in a non-USD currency (`EUR -> USD (+1.5%) -> CNY`). Always choose **`全币种国际信用卡`** or **`免货币转换费`** products, which convert `JPY / EUR / GBP / THB / AUD` -> `USD` -> `CNY` at pure Visa/Mastercard wholesale network rates with **zero 1.5% markup** and settle directly in RMB (`自动购汇人民币入账`)!

### Recommended Mainland-Issued Card Categories (Credit & Zero-Threshold Debit)

| Card Type | Representative Mainland Products | Best For & Key Advantages |
| :--- | :--- | :--- |
| **Mainstream `0% FX` Credit Cards** | **CMB (`招商银行`)** 全币种国际信用卡 (Visa/MC)<br/>**BOC (`中国银行`)** 卓隽卡系列 (Visa/MC)<br/>**CCB (`建设银行`)** 全球热购卡 (Visa/MC)<br/>**ICBC (`工商银行`)** 星座卡 / 环球旅行全币种 | Zero annual fee (`终身免年费` or waived after 5–6 swipes); `0% FX fee`; automatic RMB billing; frequent **1% to 8% overseas cashback campaigns** (`境外返现`, requires pre-registration in bank app!). |
| **New Dual-Market China Mastercard (`全新中国万事达卡`)** | Issued via **Mastercard NetsUnion (`万事网联`)** by CMB, BOC, ICBC, CCB, CITIC, etc. | Works seamlessly **both inside Mainland China (RMB)** and **globally on Mastercard's EMV contactless network (`0% FX fee` on most tiers)**, with growing native Apple Pay support! |
| **Zero-Threshold Overseas EMV Debit Cards (`无门槛国际借记卡`)** | **BOC `长城跨境通国际借记卡`** (Mastercard / Visa)<br/>**CITIC / CMB International Debit** | **No credit approval required** (even students or freelancers get approved!). Buy 19 foreign currencies (`USD, JPY, EUR, GBP, HKD, SGD, AUD...`) inside the **中国银行 App** at spot `现汇卖出价` whenever rates dip, and spend/withdraw directly from that currency balance abroad with **zero FX spread at swipe time**! |

### Mandatory Pre-Departure Card Setup (Do NOT Skip!)
1. **In-Person Counter Activation (`首卡柜台面签激活`)**: If it is your first credit card with that Mainland bank, regulations require activating it in person at a domestic branch before flying.
2. **Cover the 3-Digit CVV2 Code (`贴上 CVV 安全防窥贴`)**: Anyone who photographs the front 16 digits, expiration date, and back 3-digit CVV2 of your Visa/Mastercard can shop online without your PIN! Memorize or save your CVV2 in a password manager (1Password / Apple Passwords), then **cover the physical 3 digits on the card back with an opaque tamper-evident sticker**.
3. **Configure App Security Switches & PIN**:
   - Open your bank app (`掌上生活` / `中国银行` / `建行生活` / `工银e生活`): verify **`境外交易开关` (`Overseas POS & Online`)** and **`小额免密拍卡`** are turned **ON**, set a sensible single-transaction cap, and submit a **Travel Notice (`出境行程报备`)** so anti-fraud AI does not freeze your card on your first overseas payment.
   - **Understand Overseas PIN vs Signature Rules**: At staffed US restaurants/stores, credit cards run without a PIN (or ask for signature on screen). At **European unmanned train kiosks, toll booths, and UK/Japanese terminals**, the terminal may prompt for an **Offline/Online Chip PIN**—for Mainland credit cards, set/confirm your **6-digit transaction PIN (`交易密码`)** before leaving (if a legacy European kiosk strictly demands 4 digits and rejects 6, press `Enter/Green` blank or switch to Apple Pay / BOC Debit / HK card).

---

## 3. Apple Pay Overseas & Digital Transit Cards

### Why Apple Pay Beats Physical Cards Abroad
When you pay via **Apple Pay**, your iPhone transmits a randomized cryptographic **Device Account Number (`DPAN`)** and dynamic one-time cryptogram rather than your real card number—making card skimming impossible and bypassing physical PIN-pad quirks on European ticket machines.

- **Mainland Cards on Apple Pay**: Historically, pure single-logo Visa/Mastercard cards issued by Mainland banks only bound to UnionPay Apple Pay. Recently, selected Mainland banks (such as **BOC Visa, CMB Visa, ICBC Visa**, and **new `万事网联` Mastercards**) have rolled out international Apple Pay support—test adding your card inside **iPhone `Wallet (钱包)` -> `+`** *before* leaving China!
- **Hong Kong Cards on Apple Pay**: Every Hong Kong bank card (**HSBC One Mastercard Debit, HSBC Pulse/Red, BOCHK Mastercard Debit, ZA Bank Visa**) supports global Apple Pay natively out of the box.

### Pre-Load Local Transit Cards in Apple Wallet Before Takeoff
You do **not** need to queue for paper tickets at Narita, Kansai, or Hong Kong Airport:
1. **Japan (`Suica` / `PASMO` / `ICOCA`)**: Open iPhone **Wallet (`钱包`) -> `+` -> `Transit Card (交通卡)` -> Japan -> `Suica` or `ICOCA`**. Top up JPY 2,000–5,000 directly using a UnionPay debit/credit card or Mastercard in Apple Pay! Enable **Express Transit (`快捷交通卡`)**—walk through JR, Metro, bus, 7-Eleven, and vending machines by tapping the top of your iPhone without waking the screen or using Face ID (works for up to 5 hours even after iPhone battery dies!). *(Note: Android phones purchased outside Japan lack Sony FeliCa `Osaifu-Keitai` licensing and **cannot** add mobile Suica—Android users should pick up a physical `Welcome Suica` / `ICOCA` card or use contactless Visa where supported).*
2. **Hong Kong (`Octopus 八达通`)**: Add **`Octopus` (`旅客八达通` App or Apple Wallet)** directly on iPhone and top up in RMB/HKD.

---

## 4. The #1 POS Rip-Off: NEVER Choose RMB / DCC (`动态货币转换`)

Whenever you insert or tap a non-local Visa/Mastercard at a foreign POS terminal (in Europe, Japan, Thailand, Singapore, UK, Dubai, or duty-free airports) or foreign ATM, the terminal detects your card's home currency (`CNY` or `USD`) and flashes a deceptive prompt:

> *"Choose Currency: **[1] CNY 768.50 (Guaranteed Exchange Rate + 4.5% Markup)** OR **[2] EUR 95.00 (Local Currency)**?"*
> — or on ATMs: *"Continue WITH Conversion"* vs *"Continue WITHOUT Conversion"*

### Iron Law: ALWAYS Choose LOCAL CURRENCY (`永远选当地货币 / Continue WITHOUT Conversion`)!

Choosing `CNY` (or `USD` when in Europe/Japan) activates **Dynamic Currency Conversion (DCC)**. DCC lets the foreign merchant's payment processor convert your bill at an **inflated, predatory exchange rate padding 3.5% to 8.5% pure profit**, AND because the transaction hits your bank already converted into CNY/USD, **your Chinese bank often disqualifies it from overseas FX cashback promotions**!

```html preview title="Iron Law: ALWAYS Choose LOCAL CURRENCY"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Iron Law: ALWAYS Choose LOCAL CURRENCY</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Life Wellness</p>
    <h1>Iron Law: ALWAYS Choose LOCAL CURRENCY</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 620" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-overseas-payments-cards-and-fx-1-1-title 02-overseas-payments-cards-and-fx-1-1-desc">
        <title id="02-overseas-payments-cards-and-fx-1-1-title">Iron Law: ALWAYS Choose LOCAL CURRENCY</title>
        <desc id="02-overseas-payments-cards-and-fx-1-1-desc">Iron Law: ALWAYS Choose LOCAL CURRENCY (永远选当地货币 / Continue：Sequence图，展示 Traveler at Foreign POS (EUR 100 Bill), Merchant POS / Acquirer, Visa / Mastercard Network, Issuing Bank (0% FX Card) 之间的关系与流转。</desc>
        <defs>
          <pattern id="02-overseas-payments-cards-and-fx-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-overseas-payments-cards-and-fx-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-overseas-payments-cards-and-fx-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-overseas-payments-cards-and-fx-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-overseas-payments-cards-and-fx-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-overseas-payments-cards-and-fx-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="156" y1="120" x2="156" y2="544" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="366" y1="120" x2="366" y2="544" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="568" y1="120" x2="568" y2="544" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="770" y1="120" x2="770" y2="544" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <rect class="dd-zone" x="116" y="144" width="694" height="368" rx="4" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <rect class="dd-mask" x="116" y="144" width="44" height="16" rx="2" fill="#f5f5f5" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <text class="dd-txt-muted" x="138" y="155" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.12em">ALT</text>
        <g data-motion-item data-step="1" aria-label="Step 1: Traveler at Foreign POS to Merchant POS / Acquirer">
          <line class="dd-line-link" x1="156" y1="196" x2="366" y2="196" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-overseas-payments-cards-and-fx-1-1-arrow-link)"/>
          <rect class="dd-mask" x="199" y="177" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="261" y="186" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SELECT PAY IN CNY (…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Merchant POS / Acquirer to Issuing Bank">
          <line class="dd-line-muted" x1="366" y1="244" x2="770" y2="244" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-overseas-payments-cards-and-fx-1-1-arrow)"/>
          <rect class="dd-mask" x="405" y="225" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="467" y="234" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CHARGE FIXED CNY 83…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Issuing Bank to Traveler at Foreign POS">
          <line class="dd-line-muted" x1="770" y1="292" x2="156" y2="292" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-overseas-payments-cards-and-fx-1-1-arrow)"/>
          <rect class="dd-mask" x="203" y="273" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="261" y="282" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BILLED CNY 835 (NO…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Traveler at Foreign POS to Merchant POS / Acquirer">
          <line class="dd-line-link" x1="156" y1="340" x2="366" y2="340" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-overseas-payments-cards-and-fx-1-1-arrow-link)"/>
          <rect class="dd-mask" x="199" y="321" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="261" y="330" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SELECT PAY IN EUR (…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Merchant POS / Acquirer to Visa / Mastercard Network">
          <line class="dd-line-muted" x1="366" y1="388" x2="568" y2="388" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-overseas-payments-cards-and-fx-1-1-arrow)"/>
          <rect class="dd-mask" x="405" y="369" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="467" y="378" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CLEAR EUR 100 IN LO…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Visa / Mastercard Network to Issuing Bank">
          <line class="dd-line-muted" x1="568" y1="436" x2="770" y2="436" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-overseas-payments-cards-and-fx-1-1-arrow)"/>
          <rect class="dd-mask" x="607" y="417" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="669" y="426" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CONVERT AT WHOLESAL…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Issuing Bank to Traveler at Foreign POS">
          <line class="dd-line-accent" x1="770" y1="484" x2="156" y2="484" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-overseas-payments-cards-and-fx-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="199" y="465" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="261" y="474" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BILLED CNY 785 (SAV…</text>
        </g>
        <rect class="dd-mask" x="72" y="32" width="168" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="72" y="32" width="168" height="88" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="80" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="96" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="156" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Traveler at Foreign</text>
        <text class="dd-txt-ink" x="156" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">POS</text>
        <text class="dd-txt-muted" x="156" y="99" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">EUR 100 Bill</text>
        <rect class="dd-mask" x="296" y="32" width="140" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="296" y="32" width="140" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="304" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="318" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="366" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Merchant POS /</text>
        <text class="dd-txt-ink" x="366" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Acquirer</text>
        <rect class="dd-mask" x="492" y="32" width="152" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="492" y="32" width="152" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="500" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="514" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="568" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Visa / Mastercard</text>
        <text class="dd-txt-ink" x="568" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Network</text>
        <rect class="dd-mask" x="700" y="32" width="140" height="88" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="700" y="32" width="140" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="708" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="722" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="770" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Issuing Bank</text>
        <text class="dd-txt-muted" x="770" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">0% FX Card</text>
        <line class="dd-rule" x1="40" y1="568" x2="920" y2="568" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="584" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="600" x2="68" y2="600" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-overseas-payments-cards-and-fx-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="603" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="600" x2="212" y2="600" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-overseas-payments-cards-and-fx-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="603" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="600" x2="352" y2="600" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-overseas-payments-cards-and-fx-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="603" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### Exact Cost Comparison Formula
For a local purchase price $P_{\text{local}}$ (say $\text{EUR } 1{,}000$ for a handbag or hotel stay) where the interbank mid-market rate is $R_{\text{mid}}$:

$$
\text{Cost}_{\text{Local Currency}} = P_{\text{local}} \times R_{\text{network}} \times (1 + f_{\text{FX}}) \approx P_{\text{local}} \times R_{\text{mid}} \times 1.003 \quad (\text{when } f_{\text{FX}} = 0\%)
$$

$$
\text{Cost}_{\text{DCC}} = P_{\text{local}} \times R_{\text{mid}} \times (1 + m_{\text{DCC}}) \approx P_{\text{local}} \times R_{\text{mid}} \times (1.04 \text{ to } 1.08)
$$

On a EUR 1,000 purchase, pressing the wrong button costs **CNY 300 to CNY 600 in instant, irreversible FX loss**! If a sneaky cashier presses `CNY` for you without asking and hands you a slip showing `Transaction Currency: CNY` with a checkbox *"I have been offered a choice of currencies"*, **politely refuse to sign and ask them to void and re-run in local currency** (`"Please void and charge in Euros / Yen, no conversion"`).

---

## 5. Overseas Cash & ATM Withdrawal Strategy

Even in cashless countries, **always carry USD 150–300 equivalent in local banknotes** (crucial for Japanese shrines/ramen shops/rural buses, Thai street food, European public toilets, US valet/housekeeping tips, and power/network outages).

### PRC Regulatory Limits You Must Respect (`国家外汇管理局规定`)
1. **Personal FX Purchase Quota (`年度便利化购汇额度`)**: **USD 50,000 equivalent per person per calendar year** across all Mainland banks combined (`购汇` inside banking apps is instant; withdrawing physical foreign banknotes `外币现钞` requires booking 1–2 days ahead in the app).
2. **Overseas ATM Cash Withdrawal Hard Cap (`境外ATM取现硬性红线`)**:
   - Daily cap per card: **CNY 10,000 equivalent**.
   - Annual cap **across ALL bank cards under your PRC ID (`本人名下所有境内银行卡合计`)**: **CNY 100,000 equivalent per calendar year**!
   - **Severe Penalty for Breaching CNY 100,000**: Unlike FX purchase quotas that simply block the excess transaction, **exceeding CNY 100,000 in annual overseas cash withdrawals places your ID on SAFE's suspension list—freezing overseas ATM cash withdrawals across ALL your Mainland cards for BOTH the remainder of the current year AND the entire following calendar year!** Pay large purchases by card swipe, never by draining ATMs.

### How to Withdraw Cash Overseas with Minimum Fees
Every overseas ATM withdrawal involves **two separate potential fees**:
1. **Card Issuer Fee (`发卡行跨境取现手续费`)**: Mainland major banks typically charge `1% + CNY 12` per withdrawal, whereas select regional commercial banks, wealth-tier debit cards (`招行金葵花`, `兴业寰宇人生借记卡` first 3 monthly withdrawals, `恒丰/盛京` verify current schedule), or `中行跨境通` promos waive/reduce issuer fees. (**Never withdraw cash using a Credit Card**—it triggers immediate daily cash-advance interest `取现日息万分之五`!).
2. **Local ATM Operator Surcharge (`当地ATM受理行服务费`)**: Charged by the ATM owner regardless of whether your Chinese bank is "fee-free":
   - **Japan**: Use **7-Eleven (`Seven Bank` ATM)** or **AEON Bank ATM** (supports Chinese UI, UnionPay/Visa/MC; fee ~JPY 110–220).
   - **Thailand**: Almost ALL Thai ATMs charge a mandatory **THB 220 (~CNY 46)** surcharge per foreign card withdrawal -> withdraw THB 10,000–20,000 in **one lump sum** rather than four small withdrawals! (Tip: Purple `SCB` or Yellow `Krungsri` ATMs allow higher single-withdrawal limits up to THB 30,000).
   - **Europe — AVOID `Euronet` ATMs!**: Never touch standalone blue-and-yellow **`Euronet`** ATMs planted on tourist street corners in Prague, Rome, Paris, Barcelona, or Amsterdam—they charge **EUR 4.95 fees PLUS aggressive 13% DCC traps** and force huge minimum dispense amounts (`EUR 200+`). Always walk inside the lobby of a **real retail bank** (`BNP Paribas`, `Société Générale`, `Santander`, `CaixaBank`, `Deutsche Bank`, `UniCredit`).

---

## 6. Legally Opening a Hong Kong Bank Account While Visiting HK

For Mainland engineers and frequent travelers, holding a **personal, legally opened Hong Kong retail bank account** eliminates 100% of overseas payment friction: native Apple Pay Mastercard/Visa, instant multi-currency conversion (`HKD, USD, JPY, EUR, GBP, SGD, AUD`), zero trouble paying overseas cloud/AI tools or airlines, and fee-free global ATM withdrawals at HSBC/BOCHK networks.

### Legal Compliance & Zero-Intermediary Walk-In Protocol
Mainland residents visiting Hong Kong in person are **100% legally permitted** to open Hong Kong retail bank accounts (`中银香港 BOCHK`, `香港汇丰 HSBC One`, and HKMA-licensed virtual banks like `ZA Bank 众安银行` / `Ant Bank 蚂蚁银行`) for **zero intermediary fee (`0元中介费`, never pay CNY 2,000+ to touts!)**:

#### Step 1: Pre-Trip Preparation (T-7 Days Before Entering HK)
1. **Book a Branch Appointment Online (Strongly Recommended)**:
   - **BOCHK (`中银香港`)**: Search WeChat Mini-Program **`中银香港微服务`** -> `预约开立中银香港账户` (releases branch slots ~7–14 days ahead at midnight; pick non-border residential branches like Kwun Tong, Quarry Bay, Tsuen Wan, or North Point if Tsim Sha Tsui/Mong Kok are full).
   - **HSBC HK (`香港汇丰 One`)**: Book via HSBC HK website/WeChat or download the **`HSBC HK`** App before crossing the border; many branches also allow online initiated `HSBC One` onboarding once physically inside Hong Kong (`连接香港本地网络 + NFC 读取港澳通行证芯片`).
2. **Prepare the 4 Mandatory Physical Documents**:
   - Original **`中华人民共和国居民身份证`** (`> 6 months` validity).
   - Original **`往来港澳通行证`** with valid HK endorsement (`签注`) — OR your PRC Passport + international flight ticket if legitimately transiting through HK Airport (`过境香港`).
   - **Hong Kong Immigration Entry Slip (`入境标签小白条` — CRITICAL!)**: When passing through the HK border gate (`落马洲/罗湖/西九龙高铁站/香港机场`), **keep that tiny rectangular thermal paper slip printed by the gate!** Every HK bank scans or photographs it to prove legal physical presence inside Hong Kong.
   - **Mainland Address Proof & Financial Backup (Just in Case)**: Bring a physical credit card paper statement showing your name + residential address (or recent 3-month PDF utility/credit card bill with bank stamp) and open **`个人所得税 App` / 工资流水** in case a branch compliance officer asks for source-of-wealth (`资金来源`) or investment proof (only needed if opening investment sub-accounts; basic savings + Mastercard Debit requires **"旅游消费与储蓄 / Travel & Savings"**!).

#### Step 2: While Physically Standing in Hong Kong
- Switch on **`+86` SMS roaming** AND connect to **local HK mobile data / branch Wi-Fi** (virtual banks like **`ZA Bank 众安银行`** verify GPS + HK IP + HK Immigration record; you can apply in 5 minutes from your hotel bed in Hong Kong!).
- **At BOCHK / HSBC**: Request their multi-currency **Mastercard Debit Card (`中银万事达扣账卡` / `汇丰蓝狮子万事达扣账卡`)**! Unlike credit cards, this debit card approves on the spot, binds directly to **Apple Pay**, charges **`0% FX fee`** across 12 major currencies (spending directly from your HKD/JPY/EUR/USD pockets), and supports free overseas HSBC/BOC ATM cash withdrawals!

#### Step 3: Post-Opening SAFE Compliance & Account Maintenance
- **Cross-Border Funding**: Transfer legally via your Mainland bank (`如中国银行 -> 中银香港「中银快汇」同名跨境汇款`, zero remittance fee on select tiers!) strictly within your **USD 50,000 annual personal FX quota** for truthful personal travel/education/living expenses. **Never use illegal underground money changers (`严禁地下钱庄/私人对敲换汇`).**
- **Prevent Dormant Account Freeze (`防不动户冻结`)**: Make at least 1 small transaction every 3–6 months (e.g., top up Apple Suica/Octopus by HKD 10 or pay iCloud via your HK Mastercard).

---

## 7. Overseas Shopping Tax Refunds (`退税实操与避坑`)

| Dimension | **Europe (Global Blue / Planet)** | **Japan (`Tax-Free` -> Nov 2026 Airport Refund System)** | **Singapore / Korea / Thailand** |
| :--- | :--- | :--- | :--- |
| **VAT / Tax Rate & Net Refund** | Nominal VAT 19%–22%; **actual net refund ~10%–14%** after operator commission tiers. | Consumption tax **10%** (8% food/cosmetics); check store handling fee (`0%` at department stores vs `1.55%` at malls). | SG `eTRS` (~6–7% net on >SGD 100); Korea instant/kiosk (~6–7%); Thailand `P.P.10` (>THB 2,000). |
| **How Validation Works** | Scan digital barcode (`PABLO` in France, `DIVA` in Spain, `OTELLO` in Italy) or get physical Customs stamp at your **LAST EU departure airport** (before checking bags if items are in checked luggage!). | **Major Shift (Effective Nov 1, 2026)**: Japan transitioned from in-store tax-free counter deductions (`密封袋免税`) to the **"Refund Method" (`先付含税价、离境机场海关核验退税`)**—pay tax-inclusive price in store, scan passport at airport customs kiosk before security, and receive refund electronically to card/account! | Automated airport e-kiosks (`eTRS` in Changi before bag drop for checked items, or airside for carry-on luxury watches/jewelry!). |
| **Refund Method Priority** | **1st choice: Credit Card / Alipay digital**.<br/>**Avoid Airport Cash Refund**: Global Blue/Planet cash booths deduct EUR 3–5 *per form* PLUS a terrible **10–15% FX spread**! | Bind **Visa/Mastercard or Alipay/bank account** on Japan's J-TaxFree portal so refund settles automatically once airport customs clears your exit. | **Credit Card or Alipay** at automated airport self-service kiosks (takes 2 minutes). |
| **Fatal Trap to Avoid** | **Downtown Instant Cash Refund (`老佛爷/春天百货市区提前拿现金`)**: Requires credit card guarantee. If airport customs fails to receive your stamped form within 21 days (or queue is too long and you miss stamping), **they claw back the full refund PLUS a 15% penalty!** | **Never re-sell or hand over items inside Japan** before departing! High-value luxury purchases without matching physical goods at airport customs trigger mandatory 10% tax collection + customs record flags. | Keep high-value watches, jewelry, and handbags **in your carry-on (`手提行李`)**—customs officers demand visual serial-number inspection airside! |

---

## 8. FX Rate Comparison & Bank Cashback Stacking (`汇率实测对比与境外返现叠加`)

Travelers frequently ask: *"At a Japanese department store or Singapore mall that supports Visa, UnionPay, Alipay, AND WeChat Pay, which one actually charges the fewest RMB?"*

| Payment Channel | Underlying Exchange Rate Benchmark | Typical Spread Over Mid-Market | When It Wins (`最优刷卡策略`) |
| :--- | :--- | :--- | :--- |
| **Visa / Mastercard (`0% FX Fee` Credit Card)** | Visa / Mastercard wholesale network rate (settled `T+1` or `T+2` 入账日汇率) | `~0.2% – 0.5%` | **Best overall whenever paired with Bank Cashback (`境外刷卡返现 1%–8%`)**! Register in `掌上生活` / `中行缤纷生活` / `建行生活` *before* swiping—net cost beats mid-market by 1%–6%! |
| **BOC `跨境通` / HK Multi-Currency Debit (`提前购汇扣账`)** | Bank `现汇卖出价` locked on the day you converted currency | `~0.15% – 0.35%` | **Best when local currency is rising (`汇率上涨期`)**—lock in cheap `JPY` at `4.6` or `USD` ahead of your trip with zero `T+2` settlement drift! |
| **Alipay (`钻石/铂金会员`) / WeChat Pay** | Partner bank spot FX + Alipay member preferential tier | `~0.3% – 0.7%` (Standard tier `~0.8%+`) | **Best for small convenience-store / drugstore purchases** when store-specific Alipay coupons (`满减红包`) apply and you don't want coin change! |
| **UnionPay (`银联 62 芯片卡`)** | UnionPay daily published FX rate (`当日实时汇率`) | `~0.4% – 0.8%` | Great when `银联国际云闪付「优计划」` merchant QR coupons offer instant `3%–10%` discounts at Matsumoto Kiyoshi, Bic Camera, or King Power. |

> **Pre-Authorization (`预授权`) vs Settlement (`入账清算`) Timing Note**: When you swipe USD 300 at a hotel or restaurant on Monday, you receive an instant SMS (`预授权/消费提醒`), **but Visa/Mastercard clears the actual RMB charge 1 to 3 business days later (`入账日`)** at the settlement day's FX rate. Do not panic if you see two entries temporarily on your unbilled statement (`待入账` vs `已入账`)—only settled items count toward your bill!

---

## 9. Card Skimming Defense & Emergency Fraud (`盗刷拒付`) SOP

Credit card fraud (`境外盗刷`) remains common in **Southeast Asia, North/South America, Southern Europe, and via compromised OTA hotel messaging systems**:

### Three High-Frequency Overseas Fraud Vectors to Block
1. **Card Out-of-Sight Copying (`服务员拿走卡片后台复制磁条/拍照CVV`)**: At restaurants in the US, Thailand, Bali, or Italy, **never let a waiter walk into the back kitchen carrying your physical credit card** if you can pay via **Apple Pay (`拍手机`)** or ask them to bring the wireless handheld POS terminal to your table! Keep your **CVV2 sticker** firmly over the 3-digit security code on the card back.
2. **Gas Pump & Street ATM Skimmers (`加油机与街边ATM读卡器套壳`)**: Before inserting a physical card into any unattended gas pump or street ATM, **grab the plastic card-slot bezel and tug firmly**—criminals glue hollow Bluetooth skimmer overlays right over real card slots! Better yet, tap the **NFC Contactless symbol** on the gas pump instead of inserting the card.
3. **Booking.com / Hotel Chat Phishing (`酒店后台被黑钓鱼链接` — Huge Global Wave!)**: Attackers infect hotel front-desk Windows PCs and send messages *inside the real Booking.com app chat* reading: *"Urgent: Payment verification failed, click this link within 12 hours to re-enter your Visa card or your reservation will be canceled!"* **Rule**: Never enter card details on external links sent via chat—call the hotel front desk directly or verify inside Booking's native reservation billing screen!

### The "Golden 30 Minutes" SOP If You Receive an Unauthorized Swipe SMS (`遭遇盗刷自救四步法`)

If your phone buzzes at 2:00 AM (or while sightseeing in Tokyo) showing **`USD 1,240.00 spent at BestBuy Miami`**:

1. **Step 1 — Prove Physical Card Presence Immediately (`证明人卡同在、异地盗刷` — Crucial Evidence!)**:
   - Before permanently canceling the card, if you are physically standing near a convenience store or ATM, **immediately buy a JPY 100 bottle of water (or insert card to query balance at an ATM) and keep the printed paper receipt**! A timestamped Tokyo chip receipt at `14:05` proves beyond all doubt that your physical chip card was in your hand in Japan when a cloned magnetic stripe was swiped in Miami at `14:02`!
2. **Step 2 — Freeze the Card in App (`一键锁卡 / 挂失止付`)**:
   - Open your banking app -> toggle **`一键锁卡` (`境外锁 / 全部锁`)** immediately so follow-up test charges fail.
3. **Step 3 — Call Issuing Bank Hotline to File Formal Chargeback (`致电银行客服发起拒付调查`)**:
   - State clearly: *"My card is physically in my possession in [City], I just received an unauthorized fraudulent transaction alert (`非本人授权盗刷`), please freeze the card, block settlement if still in pre-authorization, and open a **Visa/Mastercard Chargeback investigation (`拒付调单`)**."*
4. **Step 4 — File Police Report & Upload Proof**:
   - File a quick report at a local police box (or domestic `110` upon return) and submit photos of your **passport entry stamp + intact physical card + local convenience store receipt** to your bank's dispute email. Under Visa/Mastercard **Zero Liability** and Chinese bank card-guard rules, verified counterfeit/unauthorized transactions are reversed without charging you!

Next, proceed to [03-CONNECTIVITY-APPS-TRANSPORT-AND-DRIVING.md](03-CONNECTIVITY-APPS-TRANSPORT-AND-DRIVING.md) to configure dual-SIM roaming + eSIM internet, essential overseas apps, transit IC cards, and the strict legal boundaries of driving abroad with a Chinese license.
