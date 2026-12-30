# Booking Cheaper Flights, Airline Pricing Mechanics, Miles Sweet Spots & Lounge Perks (机票底层定价、里程甜点与贵宾厅全攻略)

Airfare is the most aggressively yield-managed consumer product on earth. On a single Airbus A350 flying from Shanghai Pudong (`PVG`) to Tokyo (`NRT`) or Paris (`CDG`), two passengers sitting in identical `18-inch` economy seats next to each other frequently paid **RMB 1,650** and **RMB 6,400**—while a software engineer three rows ahead lying flat in Business Class paid **RMB 920–1,650 in taxes + 28,000–88,000 Asia Miles** accumulated passively.

Once you understand how **Global Distribution Systems (`GDS`)**, **fare-bucket inventory waterfalls**, **Open-Jaw routing construction**, and **Chinese bank CIP/lounge ecosystems** work under the hood, you will never pay retail airfare or queue `45 minutes` at airport security again.

> **Navigation**: Back to [00-README.md](00-README.md) | Next: [02-FIVE-STAR-HOTELS-TRAIN-AND-TRAVEL-TRICKS.md](02-FIVE-STAR-HOTELS-TRAIN-AND-TRAVEL-TRICKS.md) | Apps: [03-HIDDEN-MONEY-SAVING-APPS-AND-CHINA-DEALS.md](03-HIDDEN-MONEY-SAVING-APPS-AND-CHINA-DEALS.md)

---

## Table of Contents

1. [How Airline GDS & 26-Letter Fare Buckets Actually Work](#1-how-airline-gds-26-letter-fare-buckets-actually-work)
2. [The Pro 4-Step Flight Search & Verification Pipeline](#2-the-pro-4-step-flight-search-verification-pipeline)
3. [Open-Jaw Multi-City, Stopovers & 5th-Freedom Luxury Routes](#3-open-jaw-multi-city-stopovers-5th-freedom-luxury-routes)
4. [Chinese Airline Monthly Member Promo Days (`航司会员日日历`)](#4-chinese-airline-monthly-member-promo-days-航司会员日日历)
5. [`航旅纵横` & `飞常准`: Aircraft Hardware, Seat Pitch & Delay Forensics](#5-航旅纵横-飞常准-aircraft-hardware-seat-pitch-delay-forensics)
6. [Airline Miles Valuation & Cathay Asia Miles Sweet Spots](#6-airline-miles-valuation-cathay-asia-miles-sweet-spots)
7. [Chinese Bank Platinum Cards: Free Airport/HSR VIP Lounges & CIP](#7-chinese-bank-platinum-cards-free-airporthsr-vip-lounges-cip)
8. [Worked Case Study & Flight Delay Insurance Stacking (`延误险合规理赔与实操案例`)](#8-worked-case-study-flight-delay-insurance-stacking-延误险合规理赔与实操案例)

---

## 1. How Airline GDS & 26-Letter Fare Buckets Actually Work

Airlines do **not** price seats by physical cabin alone. Every flight's inventory is managed inside a **Global Distribution System** (**Amadeus**, **Sabre**, **Travelport** internationally, and **TravelSky `中航信`** for Chinese carriers), which slices the plane's `300` seats into **up to 26 alphabetical booking classes (`子舱位代码`)**:

| Physical Cabin | Typical GDS Sub-Bucket Letters (High Price -> Deep Promo) | Refund / Change Flexibility | Mileage Accrual Rate |
| :--- | :--- | :--- | :--- |
| **First Class (`头等舱`)** | `F` (Full First) -> `A` (Discounted First) -> `O / Z` (Award First) | Free or minimal fee | `150%–300%` (Award = `0%`) |
| **Business Class (`公务/商务舱`)** | `J, C` (Full Business) -> `D, R, I` (Discounted Promo Business!) -> `U / I` (Award Business) | Moderate fee on `I/R` | `125%–200%` (Award = `0%`) |
| **Premium Economy (`超级经济舱`)** | `W` (Full Prem Econ) -> `P, E, R` (Discounted Prem Econ) | Moderate fee | `100%–110%` |
| **Economy Class (`经济舱`)** | `Y, B, M, H` (`全价/高折扣`) -> `K, L, Q` (`中折扣`) -> `T, V, S, N, G, U` (`特价促销舱`) -> `X` (Award Economy) | `Y/B` flexible; `T/V/S` strict fee or non-refundable | `100%` (`Y/B`) down to `0%–25%` (`T/V/S`) |

### Three Exploitable Mechanics Inside GDS Inventory Engines

1. **The Multi-Passenger Same-Bucket Trap (`多人同行子舱位连坐溢价`)**:
   - **The Bug/Rule in GDS**: All passengers booked on a single Passenger Name Record (`PNR`) **must be booked into the exact same fare-bucket letter**.
   - **Concrete Failure Scenario**: Suppose Economy bucket `V` (`RMB 1,800`) has **`1` seat remaining**, and the next bucket up, `L` (`RMB 2,650`), has `6` seats remaining. If you search for **`2 adults`** together, the GDS skips `V` completely and prices *both* tickets into `L`: `2 x 2,650 = RMB 5,300`!
   - **The Fix**: **Always search for `1 Adult` first** to discover the true floor price! If `1 Adult` quotes `RMB 1,800` and `2 Adults` quotes `RMB 2,650` per person, split into two separate `1-person` bookings (`1,800 + 2,650 = RMB 4,450`, instantly saving **RMB 850**!), then link seats side-by-side during free online check-in on `航旅纵横` or the airline app.
2. **Base Fare vs Carrier-Imposed Surcharge (`票面价 Base Fare + 燃油附加费 YQ/YR + 机场税`)**:
   - Every international ticket obeys:
     $$P_{\text{total}} = F_{\text{base}} + S_{\text{YQ/YR}} + T_{\text{govt/airport}}$$
   - Airline "50%-off promo codes" and member-day discounts **only discount $F_{\text{base}}$ (`票面裸价`)**, never $S_{\text{YQ/YR}}$ (`航司燃油费`) or $T_{\text{govt}}$! On European/Japanese promos where $F_{\text{base}} = \text{RMB } 600$ and $S_{\text{YQ/YR}} + T_{\text{govt}} = \text{RMB } 2,200$, a `"20% off promo"` saves only `RMB 120`, not `RMB 560`. Conversely, carriers with **low or zero `YQ`** (e.g., Singapore Airlines, United, Air China domestic/select routes, Finnair award tickets) give dramatically higher real discounts and mileage value.
3. **Married Segment Pricing (`联程航段倒挂机制`)**:
   - Airlines price **Origin-to-Destination (`O&D`) markets**, not flight distance! Non-stop `HKG -> LHR` on Cathay Pacific has high corporate willingness-to-pay (`RMB 28,000` Business), whereas **`PVG -> HKG -> LHR`** or **`CAN -> HKG -> CDG`** competes against mainland Chinese/Middle Eastern carriers and routinely prices at **`RMB 14,500–17,500` in `I`-class Business**—literally **40% cheaper for flying *more* flights on the exact same long-haul aircraft**!

---

## 2. The Pro 4-Step Flight Search & Verification Pipeline

Never start a flight search inside a domestic OTA app. Use the **Global Meta-Search -> Matrix Forensics -> Direct Official Verification** funnel:

```html preview title="The Pro 4-Step Flight Search & Verification Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Pro 4-Step Flight Search &amp; Verification Pipeline</title>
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
      --motion-total: 2240ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Life Wellness</p>
    <h1>The Pro 4-Step Flight Search &amp; Verification Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-cheap-flights-miles-and-airport-h-0-title 01-cheap-flights-miles-and-airport-h-0-desc">
        <title id="01-cheap-flights-miles-and-airport-h-0-title">The Pro 4-Step Flight Search &amp; Verification Pipeline</title>
        <desc id="01-cheap-flights-miles-and-airport-h-0-desc">2. The Pro 4-Step Flight Search &amp; Verification Pipeline：Steps图，展示 Step 1: Discovery Google Flights Date Grid + Price Graph (or Skyscanner Everywhere for open destinations), Step 2: Deep Routing (Optional) ITA Matrix (mat</desc>
        <defs>
          <pattern id="01-cheap-flights-miles-and-airport-h-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-cheap-flights-miles-and-airport-h-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-cheap-flights-miles-and-airport-h-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-cheap-flights-miles-and-airport-h-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-cheap-flights-miles-and-airport-h-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-cheap-flights-miles-and-airport-h-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="192" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="416" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="640" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="640" y1="188" x2="864" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="640" y1="236" x2="864" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="864" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: : Discovery">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="304" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="304" y1="128" x2="304" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="304" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="304" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="292" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="304" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">: Discovery</text>
          <text class="dd-txt-muted" x="304" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Google Flights Date Grid + Price</text>
          <text class="dd-txt-muted" x="304" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Graph · (or Skyscanner Everywhere…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: : Deep Routing (Optional)">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="528" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="528" y1="128" x2="528" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="528" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="528" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="516" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="528" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">: Deep Routing (Optional)</text>
          <text class="dd-txt-muted" x="528" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ITA Matrix (matrix.itasoftware.com)</text>
          <text class="dd-txt-muted" x="528" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· Inspect exact bucket letter and…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: : Dual Price Verification">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="752" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="752" y1="128" x2="752" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="752" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="752" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="740" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="752" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">: Dual Price Verification</text>
          <text class="dd-txt-muted" x="752" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Compare Official Airline App /</text>
          <text class="dd-txt-muted" x="752" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">WeChat Mini-Program · vs Ctrip and…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: : Post-Issue Audit">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="976" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="976" y1="128" x2="976" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="976" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="976" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="964" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="976" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">: Post-Issue Audit</text>
          <text class="dd-txt-muted" x="976" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Verify 13-digit ETKT number</text>
          <text class="dd-txt-muted" x="976" y="350" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">in Umetrip (航旅纵横) · Sele…</text>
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
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>4</span> of 4</span>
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

### How Each Tool in the Stack Earns Its Place

1. **Google Flights (`google.com/travel/flights`) — Unbeatable Speed & Multi-Airport Matrix**:
   - Enter **up to 5 origin and 5 destination airport codes separated by commas** in a single query! For example: Origin `PVG, SHA, HGH` -> Destination `NRT, HND, KIX, FUK` (all of Japan) or `CDG, LHR, AMS, FRA, MXP` (Europe gateways).
   - Click **Date Grid (`日期网格`)** to see a `7 x 7` heatmap of departure vs return dates—shifting departure from Friday night to Thursday night or Tuesday morning routinely drops international fares by **RMB 1,500–3,500**.
   - Toggle **Track Prices (`追踪价格`)** on 2–3 candidate dates `60–90 days` out; Google emails you the instant an airline revenue-management batch job re-opens cheap `T/V` or `I` sub-buckets!
2. **Skyscanner `"Explore Everywhere"` (`天巡探索任意目的地`) — Fixed-Date Vacation Finder**:
   - When your dates are fixed (e.g., National Day Oct 1–7, Spring Festival, or a sudden 5-day gap between projects) and you just want to escape somewhere cool without paying holiday surge prices, set Origin = `Shanghai (Any)` and Destination = **`Everywhere`**. Skyscanner ranks every country on earth from cheapest to priciest on those exact dates (often surfacing hidden gems like Fukuoka, Jeju, Kota Kinabalu, Tashkent, or Vladivostok at `1/3` the price of Bangkok/Tokyo).
3. **ITA Matrix (`matrix.itasoftware.com`) — Power-User Routing Surgical Scalpel**:
   - Built by MIT computer scientists (acquired by Google), ITA Matrix lets you write explicit routing expressions: e.g., `C:CX+` (Cathay flights only), `/ alliance oneworld` (earn Oneworld status), `/ maxconnect 180` (no layovers over 3 hours), or `/ f bc=i` (search discounted `I`-class Business only), and reveals the exact **Fare Basis Code** and **`YQ` fuel tax breakdown** before you buy.
4. **Checkout Showdown: Official Airline App (`航司官方App`) vs Ctrip / Trip.com (`携程 / Trip国际版`)**:
   - **Default Rule (`80%` of bookings)**: **Book on the Official Airline App / Official Website** whenever the price is within `RMB 50–100` of OTAs. Why?
     - **Official Change/Refund Rules (`严格执行官方客规`)**: Zero extra `"OTA service handling fee"`, instant online rebooking during typhoons/delays (`航变免费改签外航或本航前后航班`), early free seat selection, and occasional **official app exclusive coupons (`App专享直减 RMB 50–200`)**.
   - **When Ctrip or Trip.com (`国际版`) Wins (`20%` of bookings)**:
     - On multi-carrier international itineraries or consolidator private fares (`私有控位运价`), Trip.com (often using HKD/EUR/USD with foreign-card promo codes) or Ctrip bare-fare (`剥离一切保险礼包后的裸票`) can undercut official sites by `RMB 300–900`.
     - **Mandatory Safety Check (`防假出票铁律`)**: Within `2 hours` of paying any OTA, open **`航旅纵横` (Umetrip)** or the operating airline's website and verify that a real **13-digit Electronic Ticket Number (`电子客票号 ETKT`, e.g., `781-xxxxxxxxxx` for China Eastern, `999-` Air China, `784-` China Southern, `160-` Cathay)** matches the **exact cash price (`客票票面价一致，谨防大额差价阴阳票或积分盗刷票`)**! Under CAAC (`中国民航局`) regulations, if a domestic OTA charges higher than the official `行程单` ticket price (`暗加差价`), you are legally entitled to `"退一赔三"`!

---

## 3. Open-Jaw Multi-City, Stopovers & 5th-Freedom Luxury Routes

### 3.1 The Open-Jaw Multi-City Arbitrage (`缺口程 / 开口票神技`)

Beginners make one of two expensive mistakes on multi-city trips (such as visiting Morocco, Europe, or Japan's Kanto-to-Kansai route):
- **Mistake A (Two International One-Ways)**: Booking `PVG -> RBA` (Shanghai to Rabat) as one one-way ticket and `CMN -> PVG` (Casablanca to Shanghai) as a second one-way ticket. Full-service airlines price international one-ways into high business-traveler `Y/B/M` buckets—often costing **`75%–110%` of a round-trip FOR EACH LEG**!
- **Mistake B (Round-Trip + Backtracking)**: Booking `PVG <-> CMN` round-trip, which wastes your precious last vacation day hauling luggage back across the country just to catch your return flight.

**The Pro Solution — Single-Ticket Open-Jaw (`多程 / 缺口程联程票`)**:
Switch the search tab from `"Round-Trip"` to **`"Multi-City" (`多程`)** on Google Flights or the airline's official app (e.g., Air France, Qatar Airways, Etihad, China Eastern) and enter:
- **Flight 1**: `PVG -> RBA` (Shanghai Pudong -> Rabat, or `PVG -> CDG` -> `RBA`)
- *(Surface Sector `地面自理段`: Travel freely overland by Moroccan Al Boraq high-speed rail from Rabat/Tangier down to Casablanca/Marrakech!)*
- **Flight 2**: `CMN -> PVG` (Casablanca -> Shanghai Pudong, e.g., on China Eastern/Shanghai Airlines direct `FM872` or Gulf/European one-stop when within the same alliance/joint-venture!)

So long as the unflown surface gap (`缺口距离`) is shorter than the shortest flown international leg (standard IATA Open-Jaw tariff rule), the GDS prices the entire ticket as **`0.5 x Promo Round-Trip A + 0.5 x Promo Round-Trip B`**! Classic Open-Jaw combinations from Shanghai:
- **Morocco**: `PVG -> RBA` (or `RAK` Marrakech) + `CMN -> PVG`
- **Japan Golden Route (Zero Shinkansen Backtrack, Saves RMB 950/person!)**: `PVG -> TYO (HND/NRT)` + `KIX (Osaka) -> PVG`
- **Europe Twin Gateways**: `PVG -> LHR (London)` -> Eurostar -> `CDG (Paris) -> PVG`, or `PVG -> FCO (Rome)` + `MXP (Milan) -> PVG`

### 3.2 Free Hub Stopover Programs (`白嫖一国两游：中转免费停留与免费五星酒店`)

Turn a tedious `14-hour` intercontinental journey into **two vacations for the price of one** using official airline hub stopover perks:

| Airline & Hub | Official Stopover Program | Insider Perk Unlocked |
| :--- | :--- | :--- |
| **Qatar Airways (`DOH` Doha)** | **Discover Qatar Stopover** | `USD 14–25/night` 4-star and 5-star luxury hotels in Doha for `1–4` nights! |
| **Etihad Airways (`AUH` Abu Dhabi)** | **Abu Dhabi Stopover** | **Up to `2 nights` completely FREE 3/4-star hotel** (or 40% off 5-star beach resorts) when booking via `etihad.com` multi-city! |
| **Turkish Airlines (`IST` Istanbul)** | **Touristanbul / Stopover in Istanbul** | Free guided city tour + meals on `6–24 hr` layovers, OR **1 night (Economy) / 2 nights (Business) FREE 4–5 star Istanbul hotel**! |
| **China Eastern / Air China / Southern (`PVG / PEK / CAN / TFU`)** | **International Transit Hotel (`国际中转免费住宿`)** | Free overnight transit hotel + shuttle on qualifying `6–24 hr` international-to-domestic/international connections (must reserve in airline app `48h+` prior!) |

### 3.3 Fifth-Freedom Luxury Routes (`第五航权神仙航线`)

A **Fifth-Freedom Flight (`第五航权`)** occurs when Airline from Country A gets rights to carry commercial passengers solely between Country B and Country C as a tag-on extension of a long-haul route. Because the airline just wants to fill seats rather than fly half-empty on the tag sector, **prices are often dirt cheap on world-class widebody flagships**:
- **Emirates `HKG <-> BKK` (Hong Kong to Bangkok)**: Fly the iconic **Airbus A380 double-decker** (complete with onboard bar & shower spa in First/Business!) on a `3-hour` hop for approx. `RMB 1,300` Economy or `RMB 3,500` Business!
- **Singapore Airlines `NRT <-> LAX` (Tokyo Narita to Los Angeles)**: World-renowned SQ service across the Pacific, often pricing below US/Japanese carriers.
- **Ethiopian Airlines `NRT <-> ICN` (Tokyo to Seoul)**: Widebody Boeing `787 Dreamliner` with `2 x 23 kg` checked baggage at budget-carrier prices!
- **KLM `SIN <-> DPS` (Singapore to Bali)** & **Scoot / Jetstar / Cathay `TPE <-> NRT/KIX`**.

### 3.4 Skiplagging / Hidden-City Red Lines (`弃程票三大生死铁律`)

Sometimes `A -> B -> C` (`RMB 2,100`) is cheaper than non-stop `A -> B` (`RMB 4,200`). If you ever consider getting off at `B` and abandoning `B -> C` (`弃尾段`):
1. **NEVER Skip the First Leg (`严禁弃前段`)**: If you fail to board Leg 1 (`No-Show`), the GDS **automatically and irrevocably cancels ALL remaining outbound and return legs** on that ticket! Only the *very last* segment of an entire itinerary (one-way, or the final leg of the return journey) is physically skippable.
2. **Carry-On Only (`绝对不能托运行李`)**: Checked bags are tagged through to final city `C` (unless an overnight/customs port forces reclaim).
3. **Never Attach Your Frequent Flyer Number & Never Repeat on One Carrier**: Repeated skiplagging violates Conditions of Carriage and can get your airline mileage account frozen.

---

## 4. Chinese Airline Monthly Member Promo Days (`航司会员日日历`)

Every major Chinese carrier runs a fixed monthly **Member Promo Day (`会员日`)** inside its official App / WeChat Mini-Program featuring `10%–25%` base-fare discount codes, flash domestic promos (`RMB 199–399`), bonus mileage multipliers, and discounted mileage redemptions:

| Airline | Monthly Member Day | App / Program | Best Insider Play |
| :--- | :--- | :--- | :--- |
| **China Eastern (`中国东航 / 上航`)** | **18th of every month (`每月18号`)** | `东方航空` App (`东方万里行`) | Shanghai (`PVG/SHA`) home-base king! Grab `88折–92折` coupons, discounted points tickets, and `京沪/海外` flash packs |
| **China Southern (`中国南航`)** | **28th of every month (`每月28号`)** | `南方航空` App (`明珠俱乐部`) | Strongest nationwide flash sale (`南航会员日国内单程 RMB 200起`, international coupons, `里程5折兑` events) |
| **Air China (`中国国航`)** | **Same Month & Day (`每月同月同日`: Jan 1, Feb 2 ... Nov 11, Dec 12)** | `中国国航` App (`凤凰知音`) | Domestic/European coupons + youth (`青春权益卡`) / student discounts |
| **Hainan Airlines (`海南航空`)** | **8th of every month (`每月8号`)** | `海南航空` App (`金鹏俱乐部`) | Excellent widebody `B787 / A330` Business Class cash promos (`公务舱特惠 RMB 900–1,500` on trunk routes!) |
| **Sichuan Airlines (`四川航空`)** | **19th of every month (`每月19号`)** | `四川航空` App | Legendary onboard food (`喂猪航空`) + Chengdu (`TFU/CTU`) transit promos |
| **XiamenAir (`厦门航空`)** | **9th of every month (`每月9号`)** | `厦门航空` App (`白鹭俱乐部`) | Clean service + Fujian/SE Asia/Australia transit coupons |
| **Juneyao Air (`吉祥航空`)** | **25th of every month (`每月25号`)** | `吉祥航空` App | Shanghai (`PVG/SHA`) second hub; watch for **`B787-9 Dreamliner`** flights to Japan, Helsinki, Athens & domestic trunk routes! |
| **Spring Airlines (`春秋航空`)** | **27th (`每月27号`) / 9th-15th** | `春秋航空` App | Ultra-low-cost Japan/regional hops (`茨城/佐贺/高松/济州`) — **always buy extra luggage allowance inside the App `24h+` before departure** (`柜台现场买行李贵3倍!`) |

---

## 5. `航旅纵横` & `飞常准`: Aircraft Hardware, Seat Pitch & Delay Forensics

Two flights departing `30 minutes` apart at the **exact same RMB 950 ticket price** can differ wildly in physical comfort: one might be a cramped `14-year-old` narrowbody Boeing `737-800` with `30-inch` pitch and no USB port, while the other is a whisper-quiet `2-year-old` **Airbus `A350-900` or Boeing `787-9` widebody** with `32-inch` pitch, higher cabin humidity (`更高客舱气压与湿度，落地不头疼`), `AC/Type-C` fast charging, and giant overhead bins!

Before clicking pay, check **`航旅纵横` (Umetrip)** or **`飞常准` (VariFlight)** in `15 seconds`:

1. **Always Hunt Widebody Aircraft on Domestic Trunk Routes (`干线必挑宽体机`)**:
   - On **`SHA/PVG <-> PEK/PKX` (Shanghai–Beijing)**, **`SHA <-> CAN/SZX` (Guangzhou/Shenzhen)**, **`SHA <-> CTU/TFU` (Chengdu)**, and **`SHA <-> CKG/KMG/SYX`**, filter specifically for **`A350`**, **`B787`**, **`B777`**, **`A330`**, or try COMAC **`C919`** (whose middle seat is intentionally `0.5 inches` wider!). Also: upgrading a domestic widebody to flat-bed Business (`躺平公务舱`) at check-in (`值机升舱`) often costs just `RMB 400–700` extra!
2. **Economy Seat Selection Physics (`经济舱黄金选座法则`)**:
   - On **`A330` (`2-4-2` layout)** and **Embraer `E190` (`2-2` layout)**: Couples/solo travelers get **`2`-seat window pairs with zero middle seat**!
   - On **`B777` (`3-4-3` cramped `17-inch` seats)** vs **`A350` (`3-3-3` generous `18-inch` seats)**: Always pick **`A350`** over `10-abreast B777` on `12-hour` Europe flights!
   - **Emergency Exit Row (`安全出口排`)** gives infinite legroom, *except* verify on `航旅纵横` (`客舱布局图`) that it isn't the **row *in front* of the exit row (`安全出口前一排座椅锁死不可后仰!`)**!
3. **Pre-Emptive Delay Diagnosis via Inbound Aircraft (`查前序航班动态`)**:
   - On travel day, tap **`前序航班` (Previous Flight)** in `航旅纵横`/`飞常准`. If your `18:00` flight's assigned physical tail number (`B-xxxx`) hasn't even taken off from Harbin at `16:30`, your flight is `100%` delayed even if the airport board still lies `"On Time (计划)"`—giving you a `2-hour` head start to relax in the lounge or rebook onto an earlier flight!

---

## 6. Airline Miles Valuation & Cathay Asia Miles Sweet Spots

Evaluate every mileage redemption with the **Net Value per 10,000 Miles (`每万里程等效现金价值`)** formula:

$$V_{10\text{k}} = \frac{P_{\text{cash}} - T_{\text{miles\_tax}}}{M_{\text{redeemed}}} \times 10{,}000$$

- **Floor Benchmark (`回本红线`)**:
  - **Cathay `Asia Miles` (`国泰亚洲万里通`) / `Avios` / `ANA`**: Worth approx. **`RMB 850–1,100` per `10,000` miles**. Never redeem at `RMB 450/10k` on cheap off-peak Economy with high taxes; save them for **holiday peak Economy (`国庆/春节现金暴涨期`)** or **long-haul Business Class (`每万里程用出 RMB 1,600–2,800+`)**!
  - **China Eastern / Southern / Air China (`国内三大航`)**: Worth approx. **`RMB 500–750` per `10,000` kilometers/miles**.

### Top Mileage Sweet Spots for Mainland China Engineers

| Program | Sweet-Spot Route Archetype | Miles Needed (One-Way) | Why It Crushes Cash Fares |
| :--- | :--- | :--- | :--- |
| **Cathay `Asia Miles` (`国泰亚万`)** | **`PVG/SHA -> HKG` or `HKG -> TYO/KIX/ICN/BKK/SIN` (`751–2,750 mi` band)** | `10,000–13,000` Econ; `25,000–32,000` Business | Cathay's `A350/B777 Aria Suite` Business Class + world-famous HKG lounges (**The Pier `玉衡堂` / The Wing `寰宇堂`**)! |
| **Cathay `Asia Miles` (`国泰亚万`)** | **Long-Haul Business (`PVG -> HKG -> Europe / London / Paris / Madrid` or Oneworld `Qatar/Finnair`)** | **`84,000–88,000` Business** | Cash Business is `RMB 22,000–38,000` RT; `88k` miles + reasonable tax yields **`RMB 2,000+` per `10k` miles** on `13-hour` flat beds! |
| **British Airways / Qatar `Avios`** | **Short-Haul Non-Stop (`<= 650 mi` or `<= 1,150 mi`: e.g., `JAL` Japan domestic `HND-CTS/OKA`, `PVG-HKG`)** | **`6,000–11,000` Avios** | Last-minute JAL Tokyo-Sapporo cash tickets cost `RMB 1,800`; Avios locks it at fixed low points with minimal tax! |
| **China Eastern (`东方万里行`)** | **`PVG -> TYO/SEL` or Domestic Holiday Peak (`上海-三亚/哈尔滨/乌鲁木齐/丽江`)** | `12,000–32,000` pts (less `18号` discount!) | Dynamic/standard chart protects you when Spring Festival cash Economy spikes to `RMB 3,200` one-way |

*How to accumulate miles passively in China*: Convert credit card points from **CMB (`招行经典白/百夫长` -> Asia Miles / Eastern / Air China)**, **CITIC / BoCom / HSBC China (`汇丰中国旅行卡`)**, hotel points, and always credit paid Oneworld/SkyTeam/Star Alliance flights to a single core frequent-flyer hub rather than scattering orphan miles across 9 airlines.

---

## 7. Chinese Bank Platinum Cards: Free Airport/HSR VIP Lounges & CIP

You do **not** need a RMB `3,600/year` rigid-fee black card or airline Gold status to skip every security queue and eat hot noodle soup before flights. Understand the **3 distinct lounge/fast-track rails in China**:

```html preview title="Chinese Bank Platinum Cards: Free Airport/HSR VIP Loung"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Chinese Bank Platinum Cards: Free Airport/HSR VIP Loung</title>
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
      --motion-total: 1600ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="2" data-step-current="2" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>Chinese Bank Platinum Cards: Free Airport/HSR VIP Loung</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 432" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-cheap-flights-miles-and-airport-h-1-title 01-cheap-flights-miles-and-airport-h-1-desc">
        <title id="01-cheap-flights-miles-and-airport-h-1-title">Chinese Bank Platinum Cards: Free Airport/HSR VIP Loung</title>
        <desc id="01-cheap-flights-miles-and-airport-h-1-desc">7. Chinese Bank Platinum Cards: Free Airport/HSR VIP Loung：Architecture图，展示 Hold 1-2 Zero-Net-Cost Chinese Platinum Cards (Points-waivable annual fee and UnionPay Platinum), Rail 1: Bank / UnionPay CIP Fast-Track Dedicat</desc>
        <defs>
          <pattern id="01-cheap-flights-miles-and-airport-h-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-cheap-flights-miles-and-airport-h-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-cheap-flights-miles-and-airport-h-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-cheap-flights-miles-and-airport-h-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-cheap-flights-miles-and-airport-h-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-cheap-flights-miles-and-airport-h-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 432,148 V 160 Q 432,168 424,168 H 216 Q 208,168 208,176 V 244" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-cheap-flights-miles-and-airport-h-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 482,148 V 181 Q 482,184 479,184 H 479 Q 476,184 476,187 V 244" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-cheap-flights-miles-and-airport-h-1-arrow)"/>
        <path class="dd-line-muted" d="M 532,148 V 192 Q 532,200 540,200 H 744 Q 752,200 752,208 V 244" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-cheap-flights-miles-and-airport-h-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 432,148 V 160 Q 432,168 424,168 H 216 Q 208,168 208,176 V 244"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Hold 1-2 Zero-Net-Cost Chinese Platinum Cards">
          <rect class="dd-mask" x="376" y="48" width="212" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="376" y="48" width="212" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="384" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="400" y="63" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="482" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hold 1-2 Zero-Net-Cost</text>
          <text class="dd-txt-ink" x="482" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Chinese Platinum Cards</text>
          <text class="dd-txt-muted" x="482" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Points-waivable annual fee and</text>
          <text class="dd-txt-muted" x="482" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">UnionPay Platinum)</text>
          <text class="dd-wm-accent" x="580" y="142" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Rail 1: Bank / UnionPay CIP Fast-Track, Rail 2: Full-Blooded DragonPass">
          <rect class="dd-mask" x="92" y="244" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="92" y="244" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="100" y="250" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="114" y="259" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="208" y="283" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rail 1: Bank / UnionPay CIP</text>
          <text class="dd-txt-ink" x="208" y="298" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fast-Track</text>
          <text class="dd-txt-muted" x="208" y="316" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Dedicated VIP Check-In Counter and</text>
          <text class="dd-txt-muted" x="208" y="329" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">VIP Security Lane · (Saves 25-40 min…</text>
          <rect class="dd-mask" x="364" y="244" width="232" height="104" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="244" width="232" height="104" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="250" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="259" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="480" y="283" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rail 2: Full-Blooded</text>
          <text class="dd-txt-ink" x="480" y="298" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">DragonPass (满血龙腾) / PP</text>
          <text class="dd-txt-muted" x="480" y="316" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Airport and High-Speed Rail</text>
          <text class="dd-txt-muted" x="480" y="331" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">VIP Lounges · Includes Free…</text>
          <rect class="dd-mask" x="636" y="244" width="232" height="104" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="636" y="244" width="232" height="104" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="644" y="250" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="658" y="259" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="752" y="283" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rail 3: Bank / Airport</text>
          <text class="dd-txt-ink" x="752" y="298" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Self-Operated VIP Buildings</text>
          <text class="dd-txt-muted" x="752" y="316" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(贵宾楼全套代办值机托运, 独立安检</text>
          <text class="dd-txt-muted" x="752" y="331" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">, 考斯特小车送登机口)</text>
        </g>
        <line class="dd-rule" x1="40" y1="380" x2="920" y2="380" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="396" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="408" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="408" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>2</span> of 2</span>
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

### High-ROI Chinese Credit Card Lounge Matrix (Verify Current Yearly Terms Before Applying)

| Card / Tier | Annual Fee Waiver Rule (`免年费门槛`) | Key Travel Perks Unlocked | Best Use Case |
| :--- | :--- | :--- | :--- |
| **UnionPay Platinum / Diamond (`各行银联白金/钻石卡通用权益`)** | Many **`0`-annual-fee / swipe-6-times-waived** `"小白金"` qualify! | Via **`云闪付 -> 权益精选`**: **`RMB 1` or `RMB 6.2` Airport CIP** (`快速安检+休息室`, typically `2x` single + `1x` family per year per card!) + **`RMB 1` High-Speed Rail Lounge**! | Lowest-threshold entry! Every engineer should hold at least `1–2` free UnionPay Platinum cards |
| **CMB Classic Platinum (`招行经典白金卡`)** | `10,000` points waive RMB `3,600` fee (Birthday `10x` points = spend RMB `20,000` on birthday!) | **`6x/year` Airport VIP Lounges (`可带1人`)** (many airports include full **`贵宾楼独立安检+小车送机`**!) + `300+100` luxury hotel benefit + mileage exchange + free dental cleaning/checkup + flight delay insurance | Still the undisputed all-around benchmark for high-earning engineers |
| **ABC Essence Platinum (`农行精粹白金卡`)** | Swipe thresholds / points waiver (`首年及次年刷卡或积分免`) | **Unlimited (`无限次`) self-use nationwide Bank Airport VIP Lounges / VIP Buildings (`多地支持全套贵宾楼`)**! | Frequent domestic flyers (`10+` flights/year) |
| **BoCom White Kirin (`交行标准白金卡 白麒麟`)** | Points / new-customer waiver promos | **`6x` Airport Bank VIP + `6x` Worldwide DragonPass (`龙腾`)** + **Up to `3` FREE supplementary cards (`3张免费附属卡给父母伴侣同享贵宾厅!`)** + `2-hour` flight delay insurance | Best card for sharing lounge comfort with parents & partner for free |
| **ICBC Shanghai/Shenzhen Platinum (`工行大白金 / 上海超惠真金`)** | Varies (`超惠真金` tiny swipe waiver in select regions; `大白金` RMB `200k` spend) | ICBC self-operated lounges at **`PVG / SHA / SZX / CAN`** + DragonPass (check whether current year's DragonPass includes **`餐食体验厅`** dining!) | Home-base Shanghai/Shenzhen travelers |
| **CGB Ultimate Platinum (`广发鼎极白金卡` / 高铁白)** | Swipe `48x` or binding WeChat/Alipay (`极易免年费`) | Self-operated **广发机场 & 高铁贵宾厅** (`上海虹桥/广州南/深圳北/北京南/杭州东` High-Speed Rail VIP lounges right above the platforms!) | Frequent `上海虹桥` High-Speed Rail travelers |

### Critical Insider Distinction: "Full-Blooded" vs "Neutered" DragonPass (`满血龙腾 vs 阉割版龙腾`)
- **Full-Blooded DragonPass (`满血版龙腾`, e.g., select ICBC / CITIC / CEB / paid DragonPass)**: Can be swiped at **airport & HSR restaurants (`餐食体验厅`, such as Crystal Jade `翡翠拉面小笼包`, Kangshifu Chef's Table, burger/Cantonese restaurants)** for a **completely free RMB `120–160` hot set meal (`俗称"饭票"`)**!
- **Neutered Bank DragonPass (`阉割版龙腾`, e.g., many entry/mid-tier cards since 2024–2026)**: Restricted strictly to **lounge entry (`仅限休息室，不可刷餐厅吃饭`)**—still great for quiet sofa seating, Wi-Fi, drinks, and hot buffet hours (`饭点热食`), so check `掌上生活/买单吧/云闪付` lounge meal hours before arriving!

---

## 8. Worked Case Study & Flight Delay Insurance Stacking (`延误险合规理赔与实操案例`)

### 8.1 Real-World Pricing Breakdown: Shanghai to Morocco (`PVG-RBA + CMN-PVG`)

Suppose two travelers plan a 10-day spring trip from Shanghai to Rabat (`RBA`), Tangier, Chefchaouen, Marrakech, and Casablanca (`CMN`):

| Booking Strategy | Exact Routing & Channel | Per-Person Cost | Pain Points / Gains |
| :--- | :--- | :--- | :--- |
| **Naive Strategy 1: Two Separate One-Ways** | OTA search `PVG -> RBA` (`RMB 6,900`) + `CMN -> PVG` (`RMB 6,400`) | **`RMB 13,300`** | Priced into high `B/M` one-way fare buckets; massive cash waste |
| **Naive Strategy 2: Round-Trip + Backtrack** | OTA `PVG <-> CMN` (`RMB 7,600`) + `RMB 400` extra hotel/rail backtrack + OTA `RMB 168` insurance bundle | **`RMB 8,168`** | Loses half a vacation day backtracking to Casablanca; zero lounge perks |
| **Insider Strategy A: Open-Jaw Cash Ticket** | Google Flights Multi-City (`PVG -> CDG -> RBA` + `CMN -> CDG -> PVG` on Air France, or `PVG -> DOH -> RBA/CMN` on Qatar) -> Booked on Official Airline App using CMB Platinum Card | **`RMB 5,280`** | **Saves `RMB 2,888–8,020`/person**; lands directly in Rabat and departs Casablanca; free PVG CIP + lounge meal + automatic card delay insurance |
| **Insider Strategy B: Oneworld Asia Miles Business** | Redeem `88,000` Cathay Asia Miles (`PVG -> HKG -> DOH -> CMN` on Cathay + Qatar Qsuite!) | **`88k Miles + RMB 1,650 tax`** | `180-degree` lie-flat double suite (`Qsuite`), world-class Al Mourjan Doha Lounge, zero jet lag |

### 8.2 Automatic Credit Card Flight Delay & Baggage Delay Compensation (`免费航延险羊毛`)

Never pay an OTA `RMB 40–60` for commercial delay insurance before checking the **complimentary Travel Inconvenience Insurance (`航空延误险 / 行李延误险`)** already bundled into your Chinese Platinum credit card when you pay at least `80%–100%` of the ticket (or taxes on a mileage ticket!) with that card:

1. **Arrival Time vs Take-Off Time (`落地延误计算标准`)**:
   - Almost all bank delay policies measure **Actual Landing Time (`轮挡落地时间`) minus Scheduled Landing Time (`计划到达时间`)**, NOT pushback/take-off delay! Even if a plane takes off `2 hours` late, tailwinds can bring it in `1 hour 45 minutes` late (missing a `2-hour` threshold). Always screenshot `航旅纵横` / `飞常准` actual landing timestamps and download the **Official Airline Delay Certificate (`航司官方延误证明 PDF`)** inside the airline's app immediately after landing.
2. **Fixed-Payout vs Ticket-Reimbursement Cards (`定额赔付 vs 报销机票款`)**:
   - Cards like **CMB Classic Platinum / Centurion (`招行经典白`: `3–5 hour` delay reimburses up to `RMB 600–2,000` ticket cost or fixed allowance)**, **BoCom White Kirin (`交行白麒麟`: `2-hour` delay pays up to `RMB 1,000` per segment)**, **CCB Dashanbai (`建行大山白`: `4-hour` delay pays `RMB 1,000`)**, and **CITIC Paid Cards (`中信指定渠道购票 2小时赔 RMB 1,000`)** turn a frustrating thunderstorm delay during Shanghai plum-rain/typhoon season (`6–8月雷雨季`) into a free ticket refund!
3. **Checked Baggage Delay (`行李延误险 — 极少人知道的大羊毛`)**:
   - On international connections (`如欧洲法航/英航转机行李晚到 6–12 小时`), premium Visa Infinite / Mastercard World Elite / Amex / Bank Platinum policies reimburse **`RMB 1,000–4,000` of emergency toiletries, underwear, and clothes (`应急购置必需品发票实报实销`)** as long as you obtain a **PIR (`Property Irregularity Report 行李延误事故单`)** at the airport baggage service desk before exiting customs!

