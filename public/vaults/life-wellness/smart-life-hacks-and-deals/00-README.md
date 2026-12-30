# Asymmetric Spending & Insider Life Hacks: Cutting Invisible Markups by 50% While Upgrading Quality of Life (反信息差与高杠杆消费工程学)

Most intelligent engineers fall into one of two broken financial extremes:

1. **Passive Overpaying (`信息差冤大头`)**: Working 60 hours a week to earn high compensation, then casually handing back `25%–50%` of post-tax disposable income to dynamic pricing algorithms (`大数据杀熟`), opaque OTA markups, retail rack rates, and silent auto-renewing subscriptions—convincing themselves that *"paying full retail saves time."*
2. **Exhausting Stinginess (`低时薪抠门内耗`)**: Spending 40 minutes forwarding spam links in WeChat groups to shave RMB 2.30 off paper towels, booking miserable 5:15 AM budget red-eye flights with 28-inch seat pitch that wreck two days of sleep, or eating low-grade takeout to save RMB 15.

**Asymmetric Optimization (`非对称消费工程学`)** rejects both extremes. The goal is **never** to downgrade your quality of life—it is to **strip out pure information-asymmetry markups while simultaneously upgrading the physical experience**: paying standard flexible hotel rates while getting free `USD 100` dining credits and breakfast for two via luxury agency channels (`FHR / 八大洲`), flying widebody business class on miles sweet spots instead of overpaying for last-minute economy, sitting in 12306 Quiet Car `F` window seats while redeeming `5%` free rail points, and walking through zero-queue bank CIP airport security lanes for free.

---

## Curriculum Architecture & Learning Path

```html preview title="Curriculum Architecture & Learning Path"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Curriculum Architecture &amp; Learning Path</title>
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
      --motion-total: 1680ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>Curriculum Architecture &amp; Learning Path</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 592" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">Curriculum Architecture &amp; Learning Path</title>
        <desc id="00-readme-0-0-desc">Architecture diagram for Curriculum Architecture &amp; Learning Path illustrating relationships across 00: Asymmetric Spending Framework Hourly-Rate ROI Filter, Anti-Markup Logic and Defeating Dynamic Pricing, 01: Flights, G</desc>
        <defs>
          <pattern id="00-readme-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 443,148 V 160 Q 443,168 435,168 H 352 Q 344,168 344,176 V 228" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 517,148 V 176 Q 517,184 525,184 H 600 Q 608,184 608,192 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 348,328 V 340 Q 348,348 356,348 H 442 Q 450,348 450,356 V 408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 612,328 V 356 Q 612,364 604,364 H 530 Q 522,364 522,372 V 408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 443,148 V 160 Q 443,168 435,168 H 352 Q 344,168 344,176 V 228"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: 00: Asymmetric Spending Framework">
          <rect class="dd-mask" x="364" y="48" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="48" width="232" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="63" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">00: Asymmetric Spending</text>
          <text class="dd-txt-ink" x="480" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Framework</text>
          <text class="dd-txt-muted" x="480" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Hourly-Rate ROI Filter, Anti-Markup</text>
          <text class="dd-txt-muted" x="480" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Logic and Defeating Dynamic Pricing</text>
          <text class="dd-wm-accent" x="588" y="142" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 01: Flights, GDS Buckets, Miles and Lounges, 02: 5-Star Hotels, 12306 R">
          <rect class="dd-mask" x="236" y="228" width="216" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="236" y="228" width="216" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="244" y="234" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="262" y="243" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="344" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">01: Flights, GDS Buckets,</text>
          <text class="dd-txt-ink" x="344" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Miles and Lounges</text>
          <text class="dd-txt-muted" x="344" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Google Flights, Open-Jaw Routes,</text>
          <text class="dd-txt-muted" x="344" y="313" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cathay Sweet Spots and Bank CIP</text>
          <rect class="dd-mask" x="492" y="228" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="492" y="228" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="500" y="234" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="514" y="243" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="608" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">02: 5-Star Hotels, 12306</text>
          <text class="dd-txt-ink" x="608" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rail and Car Rental</text>
          <text class="dd-txt-muted" x="608" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">FHR and Virtuoso Perks, Corporate</text>
          <text class="dd-txt-muted" x="608" y="313" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Rates, 12306 Waitlist and Zero-Trap…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 03: 25 Money-Saving Apps and China Deal Stack">
          <rect class="dd-mask" x="368" y="408" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="408" width="228" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="414" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="392" y="423" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="482" y="447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">03: 25 Money-Saving Apps and</text>
          <text class="dd-txt-ink" x="482" y="462" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">China Deal Stack</text>
          <text class="dd-txt-muted" x="482" y="480" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">JD Price Protection, UnionPay</text>
          <text class="dd-txt-muted" x="482" y="493" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Vouchers, Bank 50%-Off Dining and X…</text>
        </g>
        <line class="dd-rule" x1="40" y1="540" x2="920" y2="540" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="556" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="568" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="576" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="160" y="568" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="576" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="270" y="568" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="576" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

### Clickable Table of Contents & Module Directory

| Module | File | Core Engineering Focus | Tangible Real-World Outcome |
| :--- | :--- | :--- | :--- |
| **00** | [00-README.md](00-README.md) | Hourly-ROI filter formula; algorithmic price discrimination (`大数据杀熟`) mechanics; the 6-step anti-markup protocol; 5 guardrails where you should never cheap out | Build a permanent mental filter that separates high-leverage arbitrage from low-value penny-pinching |
| **01** | [01-CHEAP-FLIGHTS-MILES-AND-AIRPORT-HACKS.md](01-CHEAP-FLIGHTS-MILES-AND-AIRPORT-HACKS.md) | GDS `26`-letter fare buckets; Google Flights + Skyscanner + ITA Matrix -> Official App vs Ctrip; Open-Jaw (`PVG-RBA + CMN-PVG`) & 5th-freedom routes; `航旅纵横`/`飞常准` aircraft forensics; Chinese airline member promo days (`东航18号`/`南航28号`); Cathay Asia Miles sweet spots; bank Platinum VIP lounges & CIP | Cut international & domestic airfare by `25%–55%` while unlocking widebody comfort, lounge meals, and fast-track security |
| **02** | [02-FIVE-STAR-HOTELS-TRAIN-AND-TRAVEL-TRICKS.md](02-FIVE-STAR-HOTELS-TRAIN-AND-TRAVEL-TRICKS.md) | Luxury agency rates (`FHR / Virtuoso / Hyatt Privé / Marriott STARS / Hilton Impresario` via `八大洲`/`游虾`) for free `USD 100` credit + breakfast + upgrade; legitimate MNC corporate rates (`外企协议价`); Google Maps mobile redirect discounts; Marriott/Hyatt status challenges; `12306` official `候补` vs useless OTA `加速包`, `铁路畅行` `5%` free points & Quiet Car `F`-seat | Stay at Park Hyatt, Conrad, Four Seasons & Ritz-Carlton at `35%–60%` net effective discount and master China high-speed rail |
| **03** | [03-HIDDEN-MONEY-SAVING-APPS-AND-CHINA-DEALS.md](03-HIDDEN-MONEY-SAVING-APPS-AND-CHINA-DEALS.md) | 25 high-signal apps in China: `慢慢买` & `什么值得买` price history + 1-click JD `价格保护`; `云闪付` government dining vouchers & `0`-fee credit card repayment; `招行掌上生活`/`交行买单吧` `50%`-off dining; `猫眼`/`淘票票`/`闲鱼` IMAX & coffee arbitrage; `菜鸟` RMB 6 courier shipping; Apple/Spotify/YouTube family plans, `SteamDB` & subscription leak audits | Save RMB `18,000–35,000+` per year on autopilot in under `20 seconds` per transaction |

---

## 1. The Engineer's Hourly-Rate ROI Filter (`反内耗时薪漏斗公式`)

Before adopting any money-saving trick, pass it through a strict **Post-Tax Effective Hourly Yield (`税后等效时薪`)** equation. Notice that saving RMB 1,000 is mathematically superior to earning RMB 1,000 in gross salary—at a `30%–35%` marginal tax + social insurance rate, **saving RMB 1,000 post-tax is equivalent to earning approx. RMB 1,500 pre-tax**:

$$\text{Pre-Tax Equivalent Hourly Yield} = \frac{\Delta S_{\text{cash}} + \Delta V_{\text{perks}}}{(1 - \tau) \times \left(T_{\text{setup}} + N \times T_{\text{exec}}\right)}$$

Where:
- $\Delta S_{\text{cash}}$ = Direct cash saved vs retail baseline (in RMB)
- $\Delta V_{\text{perks}}$ = Genuine cash-equivalent value of unlocked perks you actually value (e.g., hotel breakfast, `USD 100` dining credit, airport lounge meal, free return courier)
- $\tau$ = Your marginal income tax rate (e.g., `0.25` to `0.35`)
- $T_{\text{setup}}$ = One-time configuration time in hours
- $T_{\text{exec}}$ = Per-transaction execution time in hours across $N$ uses

### The 4-Quadrant Optimization Matrix

| Quadrant | Setup & Execution Time | Post-Tax Equivalent Yield | Verdict & Concrete Examples |
| :--- | :--- | :--- | :--- |
| **Q1: Set-Once Infrastructure (`一次性基建复利`)** | `5–15 min` once; `0 sec` thereafter | **Infinite (`RMB 3,000+/hr`)** | **Execute Immediately**: Activating `12306 铁路畅行` (`5%` automatic rail points); binding `云闪付` `0`-fee auto credit card repayment; joining Apple/YouTube/iCloud family group; configuring annual `个人所得税专项附加扣除` |
| **Q2: High-Ticket Travel & Gear Arbitrage (`大额高杠杆套利`)** | `3–10 min` per booking | **`RMB 2,000–12,000/hr`** | **Always Execute**: Booking a 5-star hotel via `八大洲/游虾` (`3 min` -> `USD 100` credit + breakfast + room upgrade = RMB `1,200+` gain); pricing an Open-Jaw flight via Google Flights -> Airline App (`10 min` -> RMB `2,500+` saved); clicking JD `一键价保` during `618/双11` (`15 sec` -> RMB `300–1,200` refunded) |
| **Q3: Zero-Friction Micro-Habits (`顺手20秒习惯`)** | `10–20 sec` while standing in line or at table | **`RMB 600–1,800/hr`** | **Adopt as Reflex**: Checking `大众点评代金券 / 招行饭票` before scanning restaurant QR (`15 sec` -> RMB `30–100` saved); ordering RMB 6 courier pickup via aggregated mini-program (`20 sec` -> RMB `8–12` saved); buying IMAX voucher before walking into cinema (`30 sec` -> RMB `45–70` saved) |
| **Q4: Attention-Trap Penny-Pinching (`低时薪精神内耗`)** | `15–60 min` of cognitive clutter & spam | **Under `RMB 25/hr`** | **Ruthlessly Eliminate**: Spamming Pinduoduo "slash-a-knife (`砍一刀`)" links to friends; watching `30-second` ad videos for RMB `0.05`; driving `12 km` across town for RMB `0.30/L` cheaper gas; stockpiling `5 years` of detergent to hit a `满300减50` threshold |

---

## 2. How Dynamic Pricing & `大数据杀熟` Actually Work Under the Hood

As a software engineer, stop viewing prices on travel apps, ride-hailing apps, and e-commerce platforms as static database rows (`SELECT price FROM products WHERE id = ?`). Modern consumer platforms run **real-time contextual bandit and gradient-boosted Willingness-to-Pay (`WTP`) inference pipelines** designed to capture your consumer surplus (`一级/三级价格歧视`).

```html preview title="How Dynamic Pricing & 大数据杀熟 Actually Work Under the Hoo"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>How Dynamic Pricing &amp; 大数据杀熟 Actually Work Under the Hoo</title>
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
    svg { display: block; width: 100%; min-width: 968px; }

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
    <p class="eyebrow">Sequence · Life Wellness</p>
    <h1>How Dynamic Pricing &amp; 大数据杀熟 Actually Work Under the Hoo</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 968 620" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-1-1-title 00-readme-1-1-desc">
        <title id="00-readme-1-1-title">How Dynamic Pricing &amp; 大数据杀熟 Actually Work Under the Hoo</title>
        <desc id="00-readme-1-1-desc">2. How Dynamic Pricing &amp; 大数据杀熟 Actually Work Under the Hoo：Sequence图，展示 Engineer (iPhone Pro, Loyal VIP Account), OTA Dynamic Pricing Engine, Meta-Search (Google Flights / Google Maps), Official Supplier (Airline / Hotel</desc>
        <defs>
          <pattern id="00-readme-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="132" y1="108" x2="132" y2="544" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="364" y1="108" x2="364" y2="544" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="596" y1="108" x2="596" y2="544" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="828" y1="108" x2="828" y2="544" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Engineer to OTA Dynamic Pricing Engine">
          <line class="dd-line-link" x1="132" y1="152" x2="364" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow-link)"/>
          <rect class="dd-mask" x="186" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="248" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DIRECT APP SEARCH (…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: OTA Dynamic Pricing Engine to OTA Dynamic Pricing Engine">
          <path class="dd-line-muted" d="M 364 200 H 400 V 224 H 366" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
          <rect class="dd-mask" x="408" y="206" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="470" y="215" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SCORE HIGH WTP + LO…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: OTA Dynamic Pricing Engine to Engineer">
          <line class="dd-line-muted" x1="364" y1="256" x2="132" y2="256" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
          <rect class="dd-mask" x="186" y="237" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="248" y="246" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">QUOTE RMB 4,180 (OP…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Engineer to Meta-Search">
          <line class="dd-line-link" x1="132" y1="304" x2="596" y2="304" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow-link)"/>
          <rect class="dd-mask" x="186" y="285" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="248" y="294" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CLEAN ROUTE / HOTEL…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Meta-Search to Official Supplier">
          <line class="dd-line-muted" x1="596" y1="352" x2="828" y2="352" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
          <rect class="dd-mask" x="650" y="333" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="712" y="342" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FETCH RAW GDS BUCKE…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Meta-Search to Engineer">
          <line class="dd-line-muted" x1="596" y1="400" x2="132" y2="400" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
          <rect class="dd-mask" x="186" y="381" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="248" y="390" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REVEAL RMB 3,120 BA…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Engineer to Official Supplier">
          <line class="dd-line-link" x1="132" y1="448" x2="828" y2="448" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow-link)"/>
          <rect class="dd-mask" x="186" y="429" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="248" y="438" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BOOK DIRECT ON AIRL…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Official Supplier to Engineer">
          <line class="dd-line-accent" x1="828" y1="496" x2="132" y2="496" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="186" y="477" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="248" y="486" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ISSUE OFFICIAL TICK…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="184" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="40" y="32" width="184" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="48" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="64" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="132" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Engineer</text>
        <text class="dd-txt-muted" x="132" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">iPhone Pro, Loyal VIP Account</text>
        <rect class="dd-mask" x="280" y="32" width="168" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="280" y="32" width="168" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="288" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="302" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="364" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OTA Dynamic Pricing</text>
        <text class="dd-txt-ink" x="364" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Engine</text>
        <rect class="dd-mask" x="504" y="32" width="184" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="504" y="32" width="184" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="512" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="526" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="596" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Meta-Search</text>
        <text class="dd-txt-muted" x="596" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Google Flights / Google Maps</text>
        <rect class="dd-mask" x="744" y="32" width="168" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="744" y="32" width="168" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="752" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="766" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="828" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Official Supplier</text>
        <text class="dd-txt-muted" x="828" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Airline / Hotel Consortia</text>
        <line class="dd-rule" x1="40" y1="568" x2="928" y2="568" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="584" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="600" x2="68" y2="600" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="603" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="600" x2="212" y2="600" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="603" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="600" x2="352" y2="600" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-1-1-arrow-accent)"/>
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

### The 6 Feature Vectors Platforms Use to Inflate Your Price

1. **Loyalty Tier Inversion (`老用户与高级会员反向溢价`)**: Platforms subsidize *churn-risk* and *new/dormant* accounts with aggressive retention coupons (`回归神券 / 新客立减`), while high-frequency `黑钻 / 超级VIP` accounts have high switching friction (`转换成本高`)—so the coupon allocation model suppresses subsidies on loyal accounts!
2. **Device & Hardware Fingerprinting (`设备画像溢价`)**: User-Agent strings, screen resolution, and hardware identifiers (`iPhone 16/17 Pro Max` or cellular roaming in Tier-1 CBD) correlate strongly with higher conversion at elevated price tiers, altering default sort order (`默认推荐高价房型/专车车型`) and coupon visibility.
3. **Search Urgency & Repetition Signals (`高频搜索与电量焦虑特征`)**: Querying the exact same flight date (`PVG -> TYO` on Oct 1) five times in one evening—or hailing a car at `11:30 PM` in rain—signals inelastic demand. OTAs may display cached higher buckets or trigger urgency banners (`仅剩2张!`) to force immediate checkout.
4. **Channel Attribution Pricing (`入口渠道差异定价`)**: Opening Booking.com, Agoda, or Ctrip *directly* via the home-screen icon means the platform paid **zero customer acquisition cost** for that session, so it quotes standard retail. Clicking into the **exact same hotel room** from a **Google Maps or Google Flights meta-search comparison table** passes an attribution token (`utm_medium=metasearch`) where platforms bid down their own commission by `8%–20%` to win top rank!
5. **Dark-Pattern Bundled Add-Ons (`默认搭售与视觉诱导`)**: Highlighting the `"安心飞 / 极速出票 / 延误礼包"` button in giant orange font while hiding the `"普通预订 (无附加服务)"` link in pale `10px` grey text—silently padding RMB `68–198` per ticket.
6. **Dynamic Currency Conversion (`DCC 动态货币转换汇率暗坑`)**: Overseas POS terminals, PayPal, and cross-border OTAs offer to *"conveniently charge your card in CNY instead of EUR/JPY/USD."* That convenience embeds a **`3.5%–5.5%` predatory FX spread** over Visa/Mastercard/UnionPay wholesale clearing rates.

---

## 3. The 6-Step Anti-Markup Standard Operating Procedure (`反杀熟六步标准协议`)

Whenever a purchase exceeds **RMB 500**, run this `60-second` verification loop before tapping Pay:

1. **Decouple Discovery from Checkout (`搜索与下单分离`)**:
   - Flights -> Discover on **Google Flights / Skyscanner**, verify on **Airline Official App** vs **Ctrip/Trip.com**.
   - Hotels -> Discover on **Google Maps (Mobile)** + **Luxury Agency Mini-Program (`八大洲 / 游虾`)** + **Official Hotel App**, never single-homing on one domestic OTA.
   - Electronics/Goods -> Paste product URL into **`慢慢买` / `什么值得买`** to inspect the `180-day` real low before believing any `"百亿补贴 / 周年庆狂欢"` banner.
2. **Cross-Check Across Account Tiers (`双端/新老号交叉比价`)**:
   - On high-ticket hotel or takeout/ride orders, glance once at a secondary low-frequency account or family member's non-VIP account—if a RMB `150` "dormant user coupon" appears, book there.
3. **Enter OTAs Through Meta-Search Deep Links (`用比价入口倒逼渠道让利`)**:
   - When booking non-chain boutique hotels abroad, tap through **Google Maps -> Hotel Price List (set mobile view)** into Booking/Agoda/Trip.com to capture `"Mobile-Only + Meta-Search"` stacked discounts.
4. **Strip Every Pre-Checked Add-On (`剥离一切默认搭售`)**:
   - Never buy OTA flight delay insurance, VIP train acceleration packs (`12306加速包`), or rental-car third-party counter markups—your bank Platinum credit card often includes **free `2–4 hour` flight delay insurance (`延误险赔付 RMB 300–2,000`)** automatically when you buy the bare ticket with that card!
5. **Always Settle in Local Transaction Currency (`永远选择当地币种入账`)**:
   - Abroad or on foreign websites (`Agoda / Booking / Amazon JP`), always select **Local Currency (`JPY`, `EUR`, `USD`, `MAD`, `HKD`)** paired with a **`0%` Foreign Transaction Fee (`免货币转换费`)** credit card—never `CNY` DCC conversion.
6. **Harvest Post-Purchase Price Drops (`善用买后价保机制`)**:
   - After buying appliances, digital gear, or clothing on JD/Taobao, tap `一键价保` (`1-Click Price Protection`) during major promo peaks (`5月31日晚8点 / 6月17日晚8点 / 10月31日晚8点 / 11月10日晚8点`) to reclaim automatic cash refunds.

---

## 4. Panorama of the Invisible Markup Layers (`八大日常场景隐形溢价全景表`)

| Spending Domain | Naive Retail Path (High Markup) | Insider Asymmetric Path | Typical Savings / Extra Value | Effort |
| :--- | :--- | :--- | :--- | :--- |
| **International Flights** | Round-trip or 2 one-ways searched directly on a single OTA | Google Flights Date Grid + **Open-Jaw multi-city** + Airline App / Cathay Asia Miles sweet spot | **`25%–55%` cash saved** (or Business Class at `40%` of cash fare) | `8 min` |
| **Airport & HSR Transit** | Buying RMB 78 airport noodles + queuing 35 min at security | Free-annual-fee / points-waived **Bank Platinum Card CIP + DragonPass (`龙腾`)** | **RMB `200–400` value/trip** + `30 min` saved | `0 min` (after card setup) |
| **5-Star Luxury Hotels** | Ctrip/Booking prepaid room-only (`裸房无早无积分`) | **`八大洲 / 游虾` (`FHR / Privé / STARS`)** or compliant **MNC Corporate Rate** | **Free `USD 100` dining credit + 2 breakfasts + upgrade + points** (`35%–60%` net value) | `3 min` |
| **High-Speed Rail (`高铁`)** | Buying RMB `30–50` OTA `"VIP 抢票加速包"` with zero rail points | **12306 Native `候补`** (multi-train matrix) + **`铁路畅行` `5%` points** + Quiet Car `DF` seat | **RMB `30–50` saved/trip** + **1 free ticket every 20 rides** | `1 min` |
| **3C Electronics & Appliances** | Buying on impulse at fake crossed-out MSRP | **`慢慢买` 180-day check** + **Gov `国补` (`15%–20%`)** + **JD `一键价保`** | **`15%–35%` saved** (RMB `500–3,000` on laptops/cameras/AC) | `2 min` |
| **Quality Dining & Coffee** | Scanning table WeChat Pay QR directly at menu price | **`云闪付` Municipal Dining Vouchers (`乐品上海`)** or **`招行掌上生活/交行买单吧` `50%`-off** or **Dianping stackable vouchers** | **`15%–50%` off** identical restaurant check | `15 sec` |
| **IMAX Cinema & Local Fun** | Buying RMB `110` IMAX ticket at theater counter or full app price | **`88VIP` Taopiaopiao pass + Bank Cinema Promo** or **`闲鱼` verified instant seat-code booking** | **`40%–60%` off** (RMB `42–55` for flagship Laser IMAX) | `45 sec` |
| **Courier & Digital SaaS** | Retail SF/ZTO mini-program (RMB `14–18`) + solo iCloud/YouTube/Music bills | **Aggregated courier (`菜鸟商家/微快递` RMB `5.5–7`)** + **6-person Family Plan** + quarterly auto-debit audit | **RMB `2,500–4,500/year`** reclaimed with zero UX loss | `15 min/yr` |

---

## 5. Five Retailer Cognitive Traps & How to Inoculate Yourself (`零售商收割中产的五大心理陷阱`)

Beyond algorithmic pricing, merchants engineer checkout flows around five classic behavioral-economics exploits:

### 5.1 Fake MSRP Anchoring (`虚假划线价锚定`)
- **How It Works**: A suitcase or hotel suite displays a crossed-out `"原价 RMB 3,999"` next to `"限时特惠 RMB 1,299"`. Your brain anchors on the `RMB 2,700` "discount" instead of evaluating whether the item's BOM (`物料成本`) and `180-day` market clearing price is actually `RMB 899`.
- **Engineer's Countermeasure**: Ignore every crossed-out number on any screen. Only two numbers are real: **(a) the `180-day` lowest verified transaction price on `慢慢买` / `什么值得买`**, and **(b) the price of the closest competing alternative today**.

### 5.2 The Threshold-Padding Trap (`凑单满减反被套路`)
- **How It Works**: During `618` or `双11`, a `满300减50` (`16.7%` discount) banner tempts you, when buying a `RMB 210` item you actually need, to spend `25 minutes` adding a `RMB 95` gadget you *don't* need so the cart hits `RMB 305 -> RMB 255`. You just paid **RMB 45 more out of pocket** (`255 - 210`) to acquire clutter!
- **Engineer's Countermeasure**: Either pair threshold orders exclusively with **consumables you 100% burn through every quarter** (coffee beans, contact lens solution, Uniqlo crew socks, toothpaste), or use platforms' compliant split-order mechanics rather than keeping unwanted items.

### 5.3 Mental Accounting Distortion (`旅游/节日心理账户失真`)
- **How It Works**: An engineer carefully compares prices to save `RMB 80` on a mechanical keyboard at home, yet while on vacation in Tokyo or Paris shrugs off a `RMB 1,400` flight markup and a `RMB 180` DCC foreign-exchange fee because *"it's all in the vacation bucket anyway."*
- **Engineer's Countermeasure**: Money is `100%` fungible (`货币可替代性`). `RMB 1,500` saved in `4 minutes` via an `八大洲` hotel booking or local-currency card settlement buys **three unforgettable Michelin Bib Gourmand dinners** on that exact same trip!

### 5.4 Decoy Tier Engineering (`诱饵定价模型`)
- **How It Works**: Coffee shops, SaaS tools, popcorn counters, and airline fare families (`Basic Economy` vs `Standard` vs `Flex Plus`) place an intentionally crippled middle or base tier (`RMB 28 Small / RMB 34 Medium / RMB 36 Large`, or `裸票无行李 RMB 1,400 / 含行李不可退 RMB 1,850 / 全退改含选座 RMB 1,920`) solely to herd you into the highest-margin tier.
- **Engineer's Countermeasure**: Evaluate **only the specific attributes you have `> 30%` probability of using**. If your itinerary is locked and you travel carry-on (`7 kg` cabin roller + backpack), paying `RMB 520` extra for flexible refundability has negative expected value:
  $$\mathbb{E}[\text{Flex Add-On}] = P(\text{Cancel}) \times \text{Penalty Saved} - \Delta \text{Fare}$$
  When $P(\text{Cancel}) < 0.10$ and penalty is `RMB 800`, expected value of a `RMB 520` flex add-on is $0.10 \times 800 - 520 = -440\text{ RMB}$!

### 5.5 Sunk-Cost Paid Membership Lock-In (`付费会员沉没成本绑架`)
- **How It Works**: Once you pay for an airline pass, warehouse club card (`Sam's Club / Costco`), or OTA VIP card, you force yourself to buy exclusively from that channel—even when a competitor is `18%` cheaper!
- **Engineer's Countermeasure**: The membership fee paid months ago is a **sunk cost (`沉没成本 = 0` in marginal decisions)**. Every new transaction must still win on **marginal net price today**.

---

## 6. Worked Benchmark: One Year of Asymmetric Optimization (`上海工程师年度实测对照账单`)

To see how these habits compound without sacrificing a single ounce of lifestyle quality, compare two Shanghai software engineers taking **the exact same 9-day overseas trip + 3 domestic weekend trips + identical Shanghai dining/tech/lifestyle** over 12 months:

| Annual Scenario | Retail / Naive Execution | Asymmetric Insider Execution | Net Cash + Perk Gain |
| :--- | :--- | :--- | :--- |
| **9-Day Overseas Vacation (2 Adults)** | Direct OTA round-trip + backtracking train (`RMB 15,600`) | Google Flights **Open-Jaw (`PVG-RBA + CMN-PVG`)** booked on Official Airline App (`RMB 10,400`) | **+RMB `5,200`** |
| **4 Nights Luxury 5-Star Hotels** | OTA prepaid bare room (`4 x RMB 2,400 = RMB 9,600`, no breakfast, no points) | **`八大洲` Stay-4-Pay-3 `FHR/Privé`** (`RMB 7,200` + `USD 100` dining credit + `8` free breakfasts + room upgrade + `12,000` hotel points) | **+RMB `4,800`** (`RMB 2,400` cash + `RMB 2,400` food/points) |
| **6 Round-Trip Domestic Flights + Airport Transit** | Full non-promo fares + 12 airport meals (`RMB 11,800`) | Airline Member Days (`东航18号/南航28号`) + **Bank Platinum CIP & DragonPass Lounge Meals** (`RMB 8,200`) | **+RMB `3,600`** |
| **16 High-Speed Rail Trips (`京沪/江浙沪`)** | Ctrip + `RMB 30` VIP acceleration pack x 10 (`RMB 6,900`) | **12306 Native `候补`** + **`铁路畅行` `5%` free-ticket points** (`RMB 6,100` net) | **+RMB `800`** |
| **Annual Electronics Upgrade (Laptop + Lens + Appliance)** | Launch-week impulse MSRP (`RMB 24,000`) | **`慢慢买` check + Municipal `国补 15%-20%` + JD `一键价保` + Old-Gear Trade-In** (`RMB 18,400`) | **+RMB `5,600`** |
| **52 Weeks Dining, Coffee & IMAX Movies** | Direct table QR scan + retail box office (`RMB 26,000`) | **`云闪付` Gov Dining Vouchers + `招行/交行` `50%`-off + Dianping + `88VIP`/Xianyu IMAX** (`RMB 19,200`) | **+RMB `6,800`** |
| **Subscriptions, Courier & Individual Tax Deductions** | Solo SaaS bills + retail SF Express + missed tax deductions (`RMB 6,400`) | **Family Plans + RMB 6 Aggregated Courier + `个税专项附加扣除` (`RMB 1,500/mo` rent shield)** (`RMB 1,200` net after tax refund) | **+RMB `5,200`** |
| **12-Month Total** | **`RMB 100,300` Outflow** (Standard experience) | **`RMB 70,700` Outflow** (**Upgraded** lounges, 5-star breakfasts, upgrades, Quiet Car) | **+RMB `32,000` Total Gain** (approx. `RMB 45,700` pre-tax salary equivalent!) |

---

## 7. Five Sacred Guardrails: Where You Must NEVER Cheap Out (`绝对不省钱的五条红线`)

True financial intelligence knows exactly where optimization ends and self-sabotage begins:

1. **Never Sacrifice Circadian Sleep or Physical Ergonomics for Travel Savings**:
   - Saving RMB `400` by taking a `01:30 AM` red-eye with a `6-hour` terminal-floor layover destroys `48 hours` of cognitive sharpness and immunity. Pay for civilized `10:00 AM–4:00 PM` departures or redeem miles for flat-bed sleep on overnight intercontinental segments (`> 7 hours`).
2. **Never Touch Black-Market "Stolen Card / Hacked Account" Bookings (`远离黑产盗刷代订`)**:
   - On Xianyu or Telegram, if someone offers `"5折代订全球五星酒店/国际商务舱"` requiring *only your name* with unusually cheap prices (`远低于协议价和里程成本`), **90% of those are credit-card fraud (`盗刷外卡`) or stolen mileage accounts (`盗号黑分`)**. You risk being detained by local police at hotel check-in, blacklisted permanently by Marriott/Hyatt/Cathay, or stranded mid-journey when the airline cancels the fraudulent ticket! Stick strictly to **official channels (`八大洲/游虾`, your own compliant corporate badge, or your own miles)**—only use Xianyu for low-risk, instantly verifiable local coupons (cinema codes, coffee pickup codes).
3. **Never Gamble on Unregulated Transport or Cut-Rate Travel Insurance**:
   - Never take unlicensed airport `"黑车"` or skip comprehensive overseas medical/evacuation insurance (`申根/美日高额医疗险仅需 RMB 80–200`)—one overseas ER visit without insurance costs USD `5,000–30,000`.
4. **Never Let Coupons Dictate What You Eat, Buy, or Experience**:
   - **Correct order**: Decide *first* what you genuinely want to eat, buy, or where you want to travel -> *then* check for `20 seconds` whether an asymmetric channel prices that exact choice `30%` lower.
   - **Broken order**: Eating mediocre mall chain food you don't even crave just because you have a `50%-off` coupon (`为了醋包一顿饺子`).
5. **Never Bring Optimization Friction Into Warm Human Moments**:
   - On a romantic date, family celebration, or hosting close friends from out of town, never hold up the table for `5 minutes` troubleshooting three coupon codes at the cashier. Pre-buy a clean `大众点评` or `掌上生活` voucher quietly before dessert arrives—or just tap Apple Pay smoothly and move on. Generosity with people you love has infinite ROI; save your ruthless optimization for faceless pricing algorithms.

---

## 8. Your 30-Minute One-Time Setup Sprint (`半小时一次性基建清单`)

Complete these 7 setup actions once on a Sunday afternoon to unlock `80%` of the entire curriculum:

- [ ] **Rail**: Open `铁路12306` App -> `铁路会员` -> Activate **`铁路畅行`** (verify face once at any station gate/machine if first time) so every HSR ticket automatically banks `5%` free-ticket points ([Module 02](02-FIVE-STAR-HOTELS-TRAIN-AND-TRAVEL-TRICKS.md)).
- [ ] **Hotels**: Add WeChat mini-programs **`八大洲旅游`** and **`游虾旅行`** to favorites so you can check `FHR / Privé / STARS` `USD 100`-credit rates in `15 seconds` before ever booking a 5-star hotel ([Module 02](02-FIVE-STAR-HOTELS-TRAIN-AND-TRAVEL-TRICKS.md)).
- [ ] **Flights & Lounges**: Install **`航旅纵横` (Umetrip)**, register **Cathay Pacific `Asia Miles` (`国泰会员`)** + **`东航`/`南航`** accounts, and inspect your wallet for at least one **UnionPay Platinum (`银联白金`) / Bank Platinum card** with CIP & lounge access ([Module 01](01-CHEAP-FLIGHTS-MILES-AND-AIRPORT-HACKS.md)).
- [ ] **Payments**: Install **`云闪付` (UnionPay App)**, bind your main credit cards for **`0`-fee monthly repayment**, and bookmark your city's government dining voucher portal ([Module 03](03-HIDDEN-MONEY-SAVING-APPS-AND-CHINA-DEALS.md)).
- [ ] **Price History**: Install **`什么值得买`** and bookmark **`慢慢买` (`manmanbuy.com` / mini-program)** for instant `180-day` price-curve checks ([Module 03](03-HIDDEN-MONEY-SAVING-APPS-AND-CHINA-DEALS.md)).
- [ ] **Subscription Audit**: Open `iPhone Settings -> Apple Account -> Subscriptions`, `WeChat -> 服务 -> 钱包 -> 支付设置 -> 自动续费`, and `Alipay -> 设置 -> 支付设置 -> 免密支付/自动扣款`—cancel every zombie recurring charge right now ([Module 03](03-HIDDEN-MONEY-SAVING-APPS-AND-CHINA-DEALS.md)).
- [ ] **Tax Shield**: Every December, verify all eligible **`个人所得税` Special Additional Deductions (`专项附加扣除`: rent, elder care, continuing education)** in the official `个人所得税` App ([Module 03](03-HIDDEN-MONEY-SAVING-APPS-AND-CHINA-DEALS.md)).

---

## 9. Minimalist 3-Card Wallet Architecture (`不折腾的三卡极简支付底座`)

You do **not** need a binder of `15` credit cards to capture `95%` of travel, lounge, dining, and overseas FX benefits. Run a clean **3-Card Separation of Concerns**:

| Card Slot | Role in Your System | Ideal Card Profile | Zero-Maintenance Rule |
| :--- | :--- | :--- | :--- |
| **Slot 1: Domestic Flagship Platinum (`境内主刷权益卡`)** | Accumulate airline miles (`亚万 / 东航 / 国航`), unlock `6x+` Airport VIP Lounges / CIP, and provide automatic `2–4 hr` flight delay insurance | **CMB Classic Platinum (`招行经典白`)**, **BoCom White Kirin (`交行白麒麟`)**, or **ABC Essence Platinum (`农行精粹白`)** + UnionPay `62` Platinum | Bind to WeChat Pay / Alipay / `云闪付` default; waive annual fee via birthday multi-points or standard swipe count |
| **Slot 2: Zero-FX-Fee Overseas Chip-and-PIN Card (`境外0货转外币实体卡`)** | Pay overseas hotels (`FHR/Privé` front desk), car rental deposits, Apple Pay transit abroad, and foreign SaaS/AI subscriptions in native currency (`JPY / EUR / USD / MAD`) | **BOC Visa/Mastercard (`中行卓隽卡` with `8%–10%` cross-border cashback)**, **CMB Mastercard/Visa All-Currency (`全币种免货转`)**, or **ICBC Constellation (`工行宇宙星座/环球旅行`)** | Must have **`0%` Foreign Transaction Fee (`免1.5%货币转换费`)**, physical EMV chip + contactless tap, and auto-repay in RMB (`自动购汇还款`) |
| **Slot 3: Low-Limit Online / Trial Isolation Card (`线上试用与海淘风控隔离卡`)** | Sign up for SaaS free trials, Steam/digital storefronts, or unfamiliar overseas booking sites without exposing your primary card number | Any `0`-annual-fee virtual or secondary dual-currency credit card with bank-app **1-tap overseas online lock (`境外无卡交易锁`)** | Keep single-transaction cap at `USD 50` except during active checkout—renders card-skimming breaches `100%` harmless |

### Three Core Payment Routing Rules (`支付结算三条铁律`)
1. **Never Keep Excess Idle Cash on Non-Interest-Bearing Payment Sub-Wallets (`零钱通/余额宝外不留大额活期`)**: Route daily spending onto your Slot 1 Platinum card (`最长 50–56 天免息期`), earn miles/points on the spend, keep liquid cash earning money-market yield (`货币基金/现金管理理财`), and auto-repay at `0` fee via `云闪付` on the statement due date.
2. **Claim Card-Network Promotions Once Before Overseas Trips (`出境前3分钟报名卡组织返现`)**: Before flying abroad, open **`云闪付 -> 权益精选 -> 境外返现`**, **Mastercard `万事达消费大挑战`**, **Visa `V享臻选`**, and your issuing bank's cross-border tab—registering your card number once unlocks `1%–10%` automatic statement credits that stack seamlessly with duty-free tax refunds (`退税`)!
3. **Treat Points & Miles as Depreciating Currency (`积分里程不囤积原则`)**: Airline and hotel loyalty programs devalue award charts every `24–36 months` (`积分通胀贬值`). Earn strategically, then **burn decisively (`好钢用在刀刃上，早兑早享受`)** on your next big trip!

---

## 10. High-Leverage Consumer Escalation & Refund Rights (`零内耗合规维权与退赔通道`)

Even with optimal booking hygiene, airlines cancel flights, OTAs play games with ticket rules, or couriers damage parcels. Never waste `45 minutes` arguing with tier-1 call-center scripts that lack refund authority—route disputes directly to the **official regulatory supervisor** where merchants face mandatory response SLAs:

| Dispute Scenario | Skip Tier-1 Debate | Escalate Directly To (`官方高权限通道`) | Statutory Leverage & Typical Outcome |
| :--- | :--- | :--- | :--- |
| **OTA Ticket Price Mismatch (`机票暗加差价 / 阴阳行程单`) or Refused Flight-Change Refund (`航变拒不免费退改`)** | Endless OTA in-app chat loops | **`12326` CAAC Civil Aviation Service Portal (`中国民航局消费者事务中心 App / 微信小程序`)** | Airlines & licensed domestic OTAs must respond within strict CAAC SLAs; hidden OTA fare padding violates CAAC ticket-transparency rules (`退差价或退一赔三`), and airline-initiated schedule changes (`航司原因时刻变更/取消`) entitle you to **100% zero-fee full refund (`非自愿全退`)** |
| **E-Commerce Fake Promo, Refused Warranty, or Offline Price Gouging (`虚假促销 / 拒不三包 / 酒店到店毁约涨价`)** | Arguing with store clerks | **`全国12315平台` WeChat/Alipay Mini-Program** (file against the merchant's registered corporate entity on the invoice/license!) | Local Market Supervision Administration (`市场监管局`) assigns a formal case officer within `3–7` business days; `90%+` of clear-evidence disputes settle rapidly |
| **Lost, Crushed, or Stalled Express Parcel (`快递丢件 / 暴力破损拒赔`)** | Local courier branch phone line | **`国家邮政局申诉网站` / WeChat `"邮政业消费者申诉"` (`12305`)** | Courier headquarters (`顺丰/三通一达/德邦总部专员`) face regulatory KPI penalties on unresolved `12305` tickets and typically settle full declared value within `24–48 hours` |
| **Overseas Merchant Non-Delivery or Unauthorized Subscription Renewal (`境外盗刷 / 商户跑路拒退`)** | Unanswered overseas support emails | **Issuing Bank Credit Card `Chargeback` (`信用卡国际组织拒付争议申请`)** | Visa, Mastercard, and UnionPay network rules allow cardholders to file formal `Goods/Services Not Provided` or `Unauthorized Transaction` chargebacks within `60–120 days` of billing |
