# 32+ Personal Wealth Engineering: Sleeping Soundly While Compounding Global Purchasing Power (32岁个人财富工程：睡得踏实的全球购买力复利系统)

By age 32, a capable software engineer has usually mastered fault-tolerant systems at work: you never deploy single-node databases without backups, never run production servers at `99%` memory utilization without circuit breakers, and never bet company uptime on unverified vendor promises. Yet after logging off at `21:30`, surprisingly many high-earning engineers run **catastrophically fragile personal balance sheets**.

Across China's major tech hubs, count how many talented thirty-something engineers have worked sixty-hour weeks for eight straight years — earning cumulative pre-tax compensation above `RMB 4,500,000` — only to look at their accounts at 35 and realize **half a decade of life energy vanished** into three recurring traps: chasing A-share thematic fund peaks (`山顶重仓赛道基`), blowing up offshore margin or crypto perpetual contracts (`美股期权/币圈高倍合约归零`), or locking six family wallets into a single illiquid apartment right before a demographic repricing cycle (`六个钱包高位满杠杆买房`).

Personal wealth engineering is **not** about staring at candlestick charts at `02:00 AM` or beating Wall Street quant desks from your bedroom. It is the craft of converting peak-decade engineering human capital (`30–42岁黄金职场现金流`) into **globally diversified, low-drawdown, inflation-resilient purchasing power** — engineered so cleanly that you sleep eight hours through recessions, layoffs, and currency cycles without ever checking an app in panic.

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
        <desc id="00-readme-0-0-desc">Architecture diagram for Curriculum Architecture &amp; Learning Path illustrating relationships across 00: Personal Wealth Engineering Foundation Why Engineers Lose Years of Work, Net-Worth Formula, Savings vs Return Crossov</desc>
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
        <path class="dd-line-muted" d="M 517,148 V 176 Q 517,184 525,184 H 608 Q 616,184 616,192 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 348,328 V 340 Q 348,348 356,348 H 439 Q 447,348 447,356 V 408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 620,328 V 356 Q 620,364 612,364 H 529 Q 521,364 521,372 V 408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 443,148 V 160 Q 443,168 435,168 H 352 Q 344,168 344,176 V 228"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: 00: Personal Wealth Engineering Foundation">
          <rect class="dd-mask" x="364" y="48" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="48" width="232" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="63" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">00: Personal Wealth</text>
          <text class="dd-txt-ink" x="480" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Engineering Foundation</text>
          <text class="dd-txt-muted" x="480" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Why Engineers Lose Years of Work,</text>
          <text class="dd-txt-muted" x="480" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Net-Worth Formula, Savings vs Return…</text>
          <text class="dd-wm-accent" x="588" y="142" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 01: The 4-Bucket Portfolio and Global Index ETFs, 02: Rent vs Buy Mathe">
          <rect class="dd-mask" x="228" y="228" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="228" y="228" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="236" y="234" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="250" y="243" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="344" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">01: The 4-Bucket Portfolio</text>
          <text class="dd-txt-ink" x="344" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">and Global Index ETFs</text>
          <text class="dd-txt-muted" x="344" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Liquid Cash, Short Bonds, Global</text>
          <text class="dd-txt-muted" x="344" y="313" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Equity Core via QDII vs IBKR or UCIT…</text>
          <rect class="dd-mask" x="500" y="228" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="228" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="234" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="243" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="616" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">02: Rent vs Buy Mathematical</text>
          <text class="dd-txt-ink" x="616" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Model in 2027 China</text>
          <text class="dd-txt-muted" x="616" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">1.5% to 2.0% Rental Yield vs Global</text>
          <text class="dd-txt-muted" x="616" y="313" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Opportunity Cost, Sunk Taxes, Reloca…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 03: Shanghai Tax, Provident Fund, and Anti-Ruin Laws">
          <rect class="dd-mask" x="364" y="408" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="364" y="408" width="232" height="100" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="372" y="414" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="388" y="423" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">03: Shanghai Tax, Provident</text>
          <text class="dd-txt-ink" x="480" y="462" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fund, and Anti-Ruin Laws</text>
          <text class="dd-txt-muted" x="480" y="480" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">IIT Deductions, Bonus Cliffs,</text>
          <text class="dd-txt-muted" x="480" y="493" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Personal Pension Bracket Math, Month…</text>
        </g>
        <line class="dd-rule" x1="40" y1="540" x2="920" y2="540" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="556" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="568" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="576" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="160" y="568" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="576" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="270" y="568" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="576" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="385" y="568" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="576" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

| Module | File | Core Engineering Domain | Concrete Real-World Deliverable |
| :--- | :--- | :--- | :--- |
| **00** | [00-README.md](00-README.md) | **Wealth Philosophy & Dynamic Equations**: The 3 engineer wealth graveyards, savings-rate vs. return-rate phase transitions, global purchasing-power sovereignty, and sleep-adjusted returns | Calculate your exact **Runway Months**, **Savings Crossover Threshold**, and set up a **60-Minute Quarterly Wealth Review** |
| **01** | [01-FOUR-BUCKET-PORTFOLIO-AND-GLOBAL-INDEX-ETFS.md](01-FOUR-BUCKET-PORTFOLIO-AND-GLOBAL-INDEX-ETFS.md) | **4-Bucket Allocation & Global Passive Indexing**: Sizing cash, short bonds, global broad indices (`S&P 500`, `Nasdaq-100`, `All-World`) via onshore `QDII` vs. offshore `IBKR / Schwab / UCITS`, and `< 5%` exploration | Construct a **low-fee 4-Bucket IPS (Investment Policy Statement)**, dodge `QDII IOPV` premiums and US `NRA` estate tax traps, and automate `5/25` rebalancing |
| **02** | [02-RENT-VS-BUY-HOUSING-MATH-IN-2027-CHINA.md](02-RENT-VS-BUY-HOUSING-MATH-IN-2027-CHINA.md) | **Tier-1 Housing vs. Global Mobility Math**: Unrecoverable cost equivalence, `1.7%` rental yield vs. `5.5%+` global capital cost, `RMB 7,000,000` Shanghai 10-year simulation, and EU/SG/UAE relocation liquidity | Run any property through the **5-Gate Buy Readiness Filter**, avoid the **5 Toxic Property Types**, or upgrade rental quality at `15%` of ownership cost |
| **03** | [03-SHANGHAI-TAX-HOUSING-FUND-AND-ANTI-RUIN-RULES.md](03-SHANGHAI-TAX-HOUSING-FUND-AND-ANTI-RUIN-RULES.md) | **Shanghai Tax/Provident-Fund Alpha & Anti-Ruin Laws**: `个税专项附加扣除`, bonus tax cliff avoidance, `个人养老金` bracket arbitrage, `上海公积金` `RMB 4,000/mo` rent unlock, and 7 lifetime anti-ruin rules | Unlock **`RMB 50,000–75,000/year`** in risk-free tax + provident-fund cashflow and hard-code **7 permanent anti-ruin circuit breakers** |

### In This Document (`00-README.md`)

1. [Why High-Earning Tech Engineers Lose Years of Work: The Three Wealth Graveyards](#1-why-high-earning-tech-engineers-lose-years-of-work-the-three-wealth-graveyards)
2. [The Master Net-Worth Equation: Savings Rate vs. Return Rate Crossover](#2-the-master-net-worth-equation-savings-rate-vs-return-rate-crossover)
3. [Global Purchasing-Power Sovereignty: Escaping Nominal Single-Currency Illusion](#3-global-purchasing-power-sovereignty-escaping-nominal-single-currency-illusion)
4. [Financial Peace of Mind: Sleep-Adjusted Return & The Four True Freedom KPIs](#4-financial-peace-of-mind-sleep-adjusted-return-the-four-true-freedom-kpis)
5. [The 60-Minute Quarterly Wealth Operating Cadence](#5-the-60-minute-quarterly-wealth-operating-cadence)

---

## 1. Why High-Earning Tech Engineers Lose Years of Work: The Three Wealth Graveyards

Engineers suffer from a specific cognitive hazard in financial markets: **high IQ + domain mastery in deterministic code breeds severe overconfidence in stochastic, adversarial markets (`确定性工程思维误入零和博弈市场`)**. Because debugging harder for 40 hours fixes a kernel race condition, engineers subconsciously assume *trading more frequently or reading more macro threads* produces higher investment returns. In reality, three structural traps consume `70%+` of middle-class tech savings:

| Wealth Graveyard | The Psychological Bait | The Mathematical Flaw | Typical Damage (Age 30–38) | Structural Engineering Cure |
| :--- | :--- | :--- | :--- | :--- |
| **1. A-Share Thematic & Star-Manager Chasing (`追涨赛道基与明星主动基金`)** | Buying last year's `+80%` Alipay homepage winner (`2021 新能源/医疗/白酒`, `AI概念微盘`) right after dinner-table FOMO | Mean-reverting valuation multiples (`PE 70x -> 18x`) + `1.2%–1.5%` active fees + behavioral "buy at peak, capitulate at `-50%` trough" (`基民不赚钱效应`) | `3 to 5 years` of net salary savings locked underwater for half a decade | Replace thematic bets with **low-fee global broad-market cap-weighted indices** (`Bucket 3`) + automatic DCA |
| **2. Crypto Perpetuals, 0DTE Options & Margin (`高倍合约/末日期权/融资融券`)** | Impatience with `7%–9%` annual compounding; wanting to turn `RMB 500,000` into `RMB 10,000,000` before age 35 to escape 996 | **Path-dependent volatility drag & absorbing liquidation barriers**: a `3x` leveraged position drops `-90%` in a `-30%` flash wick and requires `+900%` just to recover | `100%` wipeout of liquid principal + chronic insomnia + revenge-trading spiral | Hard **Zero-Leverage Covenant**; isolate all speculative curiosity inside a fenced **`< 5%` spot-only Bucket 4** |
| **3. Peak-Leverage Illiquid Single-City Real Estate (`满杠杆孤注一掷单城房产`)** | Social conditioning (`不买房钱会贬值 / 丈母娘刚需`); extrapolating `2005–2020` urbanization boom linearly into `2027–2040` | `5x` leverage on a **`1.6%` net-yield asset** funded by a **`3.0%` fixed liability**: a `-20%` price normalization wipes out `100%` of a `20%` down payment while mortgage debt stays `100%` nominal | `RMB 1,500,000–3,000,000` equity evaporation + frozen geographic mobility during tech restructurings | Enforce the **5-Gate Rent-vs-Buy Model** ([02-RENT-VS-BUY-HOUSING-MATH-IN-2027-CHINA.md](02-RENT-VS-BUY-HOUSING-MATH-IN-2027-CHINA.md)) before ever signing a deposit |

> **The Asymmetric Effort Paradox**: In software architecture, `10x` effort yields `10x` system quality. In personal investing, once you own a low-cost globally diversified index portfolio, **activity is negatively correlated with net returns**. Your highest-ROI work happens in your career, health, and tax/allocation hygiene — never in intraday order books.

---

## 2. The Master Net-Worth Equation: Savings Rate vs. Return Rate Crossover

Strip away all financial marketing noise and household real net worth evolves according to one discrete-time state equation:

$$W_{t+1} = W_t \cdot (1 + r_{\text{real}, t}) + Y_{\text{net}, t} \cdot s_t - L_{\text{tail}, t}$$

Where:
- $W_t$: Investable net worth at the start of year $t$ (excluding depreciating consumer goods like cars or electronics).
- $r_{\text{real}, t}$: After-tax, after-fee, inflation-adjusted portfolio return in year $t$.
- $Y_{\text{net}, t}$: Post-tax household labor & business cashflow (including unlocked Housing Provident Fund cashflow).
- $s_t \in [0, 1]$: Net household **savings rate** ($s_t = 1 - \frac{\text{Total Living Spend}_t}{Y_{\text{net}, t}}$).
- $L_{\text{tail}, t}$: Uninsured catastrophic tail losses (margin liquidation, telecom/private-credit fraud, uninsured medical/guarantee shocks — engineered toward `0` via insurance and anti-ruin rules).

### The Wealth Crossover Point (`资本驱动临界点`)

Take the ratio of **annual portfolio compounding** to **annual labor savings**:

$$\Lambda_t = \frac{W_t \cdot r_{\text{real}}}{Y_{\text{net}, t} \cdot s_t}$$

Understanding $\Lambda_t$ prevents you from fighting the wrong battle in the wrong decade:

1. **Accumulation Phase ($\Lambda_t < 0.5$, e.g., $W_t = \text{RMB } 600,000$, saving $\text{RMB } 280,000/\text{yr}$)**:
   - Even if you transformed into Warren Buffett and beat the market by `+5%` (`RMB 30,000` extra alpha), **your annual paycheck savings (`RMB 280,000`) still drives `90%` of your wealth velocity**.
   - Obsessing over stock-picking here is catastrophic misallocation of human RAM: spending those 400 hours earning a Staff promotion, building English/global interview readiness, or maintaining a `45%+` painless savings rate compounds lifetime wealth `5x` faster.
2. **Inflection Phase ($0.5 \le \Lambda_t \le 1.5$, typically $\text{RMB } 2,000,000 \text{ to } \text{RMB } 5,000,000$ liquid)**:
   - At $W_t = \text{RMB } 4,000,000$ earning a `6.5%` global nominal return (`RMB 260,000/yr`), **your quiet portfolio works alongside you like an invisible second Senior Engineer who never sleeps, pays zero commute cost, and never gets laid off**.
   - Asset allocation, fee minimization, and drawdown discipline now equal career income in importance.
3. **Compounding Sovereignty Phase ($\Lambda_t > 1.5$, typically $\text{RMB } 6,000,000+$ liquid)**:
   - Sequence-of-returns protection, multi-currency custody safety, and zero tail-risk ruin (`L_tail = 0`) become paramount; work transitions from *survival obligation* to *voluntary craftsmanship*.

### Worked 10-Year Simulation (Age 32 to 42): Three Shanghai Engineers

Assume all three start at age 32 with **`RMB 1,000,000`** initial capital and **`RMB 650,000`** post-tax household cashflow:

| Archetype | Savings Rate $s_t$ (Annual Contribution) | Strategy & Realized Net Return $r$ | Year-5 Liquid Net Worth (Age 37) | Year-10 Liquid Net Worth (Age 42) | Stress & Sleep Cost |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Engineer A: Lifestyle Creep + Thematic Speculator** | `23%` (`RMB 150,000/yr` — luxury auto lease + impulse upgrades) | Chases hot sectors & options; high churn yields **`+1.5%/yr`** net + one `-35%` Year-6 wipeout | `RMB 1,860,000` | **`RMB 2,180,000`** | High anxiety; trapped in toxic orgs to cover fixed monthly burn |
| **Engineer B: Frugal Single-Currency Cash Saver** | `46%` (`RMB 300,000/yr`) | `100%` onshore bank CDs & money market at **`+1.8%/yr`** nominal | `RMB 2,650,000` | **`RMB 4,440,000`** | Calm short-term, but slowly eroded by global healthcare/tuition/FX inflation |
| **Engineer C: Calm Global 4-Bucket Engineer** | `46%` (`RMB 300,000/yr` — joyful core spend, zero status waste) | `15%` cash/short-bond + `80%` global low-cost ETFs + `5%` sandbox at **`+6.8%/yr`** blended | `RMB 3,110,000` | **`RMB 6,070,000`** | **8 hours deep sleep**; `20+ years` of core lean runway by age 42 |

Notice the `RMB 3,890,000` chasm by age 42 between Engineer A and Engineer C — achieved with the **exact same salary** and **less than four hours per year** of portfolio maintenance.

### The Exact Savings-Rate-to-Freedom Curve (`储蓄率决定自由年限精算表`)

Starting from low capital, the number of years $T$ required until your portfolio sustains `100%` of your living expenses at a conservative `3.5%` safe withdrawal rate ($\text{SWR} = 0.035$) and `5.0%` real return ($r = 0.05$) depends **solely on your savings rate $s$** — independent of your absolute salary:

$$T(s) = \frac{\ln\left(1 + \frac{1 - s}{s} \cdot \frac{r}{\text{SWR}}\right)}{\ln(1 + r)}$$

| Net Household Savings Rate $s$ | Share Spent $(1 - s)$ | Years From Zero to Full Lean Freedom | Real-World Shanghai Tech Household Profile (`RMB 650k` Net Cashflow) |
| :--- | :--- | :--- | :--- |
| **`15%`** | `85%` | **`45.3 years`** | Luxury auto loan + high-premium mall lifestyle; chained to paycheck past age 65 |
| **`25%`** | `75%` | **`34.1 years`** | Unbudgeted urban middle-class drift; vulnerable to age-38 industry cyclicality |
| **`35%`** | `65%` | **`26.6 years`** | Solid saver; reaches strong mid-career cushion by late forties |
| **`45%`** | `55%` | **`20.7 years`** | **Sweet Spot (`黄金平衡点`)**: High living quality (`RMB 30k/mo` spend) + full freedom by early fifties (or mid-forties with `RMB 1M` starting base) |
| **`55%`** | `45%` | **`15.9 years`** | Dual-income rational couple (`双职工理性家庭`); work becomes optional within 12–16 years |
| **`65%`** | `35%` | **`11.7 years`** | Peak-comp Staff sprint without lifestyle inflation; rapid **Coast-FI** escape velocity |

> **Key Takeaway**: Lifting your savings rate from `25%` to `45%` — not through miserable penny-pinching on `RMB 25` coffee, but by optimizing **the Big Three (`Housing + Car + Tax/Provident-Fund`)** — buys back **13.4 years of human freedom**.

---

## 3. Global Purchasing-Power Sovereignty: Escaping Nominal Single-Currency Illusion

Many diligent savers measure safety exclusively by whether their nominal RMB account balance ticks up every month (`本币名义本金幻觉`). Yet a modern engineer's real lifetime consumption basket is inherently **globally priced**:
- Imported oncology biologics, medical devices, and international hospital care (`全球定价的前沿医疗与原研药`);
- Apple/NVIDIA silicon, cloud APIs, software tooling, and global travel (`全球硬通货科技消费与旅行`);
- Potential future career chapters in Amsterdam, Munich, Zurich, Singapore, or Dubai — or children's international education (`跨国居住与教育期权`).

If `100%` of your household balance sheet sits in one country's residential concrete and `1.6%`-yielding local deposits, you carry a **100% concentrated macro bet** on a single demographic curve and interest-rate regime. True conservatism is **currency and productive-asset neutrality (`全球生产力中性配置`)**:
1. **Match Liabilities Locally (`短钱本币匹配支出`)**: Hold `12–24 months` of onshore living expenses in instant-liquidity RMB cash and short bonds (`Bucket 1 & 2`) so FX fluctuations never touch your rent, groceries, or parents' medical buffer.
2. **Compound Surplus Globally (`长钱锚定全球头部企业现金流`)**: Route long-horizon surplus (`Bucket 3`) into diversified equity indices across the US, Europe, Japan, and resilient domestic cash-cow leaders — owning a slice of the world's top 1,500 profit-generating enterprises regardless of which flag or currency leads the next decade.

### Holistic Balance-Sheet Audit: Don't Double-Count Human Capital (`人力资本与金融资产去相关性`)

Before choosing currency and sector weights in [01-FOUR-BUCKET-PORTFOLIO-AND-GLOBAL-INDEX-ETFS.md](01-FOUR-BUCKET-PORTFOLIO-AND-GLOBAL-INDEX-ETFS.md), treat your **future 10 years of engineering salary (`人力资本现值`)** as a giant hidden bond/equity position already sitting on your balance sheet:

| Your Current Employment Archetype | Implicit Human-Capital Exposure | Biggest Concentration Blind Spot | Optimal Portfolio Counter-Balance |
| :--- | :--- | :--- | :--- |
| **Domestic Internet / Hardware Firm (`境内大厂/硬科技民企`, paid `100%` RMB)** | `100%` onshore macro + domestic tech cycle | Owning `100%` A-share tech funds + a leveraged Shanghai/Hangzhou apartment = **triple correlation** in a domestic slowdown | Prioritize **global broad indices (`S&P 500 + All-World ex-US`)** via onshore `QDII` or compliant offshore ETFs + robust RMB cash buffer |
| **Foreign MNC China R&D (`外企中国研发中心`, RMB salary + USD `RSUs`)** | `60%` RMB stable salary + `40%` single-stock US tech exposure + HQ headcount risk | Holding `RMB 1,500,000+` of un-diversified employer `RSUs` (`AAPL / MSFT / NVDA / AMZN`) | **Sell vested `RSUs` systematically** upon vesting (`归属即卖`) and rotate into broad global `UCITS / S&P 500 + ex-US` + `18-month` RMB severance runway |
| **Relocation-Bound Engineer (`未来1–3年计划赴欧/新/阿联酋`)** | Transitioning from RMB cashflow to `EUR / CHF / SGD / AED` rent and living deposits | Locking `RMB 2,000,000` into illiquid real estate, 3-year CDs, or non-transferable structured products | Keep `0%` illiquid property; maximize `Bucket 1 & 2` liquid reserves + portable global brokerage (`IBKR`) that seamlessly transfers residency across 30+ countries |

---

## 4. Financial Peace of Mind: Sleep-Adjusted Return & The Four True Freedom KPIs

Quantitative finance defines the Sharpe Ratio as excess return divided by volatility. In real human life, the metric that governs your marriage warmth, engineering creativity, and health is **Sleep-Adjusted Return (`睡眠调整后真实收益`)**:

$$\text{Utility}_{\text{wealth}} = \mathbb{E}[\text{Purchasing Power Growth}] - \lambda \cdot (\text{Nighttime Cortisol} + \text{Forced Liquidation Risk})$$

If an aggressive `100% Nasdaq-100` or crypto portfolio drops `-45%` during the exact quarter your company announces a `20%` layoff — forcing you to panic-sell at the bottom to pay bills — its theoretical `12%` backtested return is worthless to *you*.

```html preview title="Financial Peace of Mind: Sleep-Adjusted Return & The Fo"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Financial Peace of Mind: Sleep-Adjusted Return &amp; The Fo</title>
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
    <h1>Financial Peace of Mind: Sleep-Adjusted Return &amp; The Fo</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-1-1-title 00-readme-1-1-desc">
        <title id="00-readme-1-1-title">Financial Peace of Mind: Sleep-Adjusted Return &amp; The Fo</title>
        <desc id="00-readme-1-1-desc">Steps diagram for 4. Financial Peace of Mind: Sleep-Adjusted Return &amp; The Fo illustrating relationships across Monthly Post-Tax Salary Plus Shanghai Provident Rent Cashflow, Day-1 Automated Pay-Yourself-First Route 40% t</desc>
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
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Monthly Post-Tax Salary">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Monthly Post-Tax Salary</text>
          <text class="dd-txt-muted" x="192" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Plus Shanghai Provident Rent</text>
          <text class="dd-txt-muted" x="192" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cashflow</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Day-1 Automated Pay-Yourse…">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Day-1 Automated Pay-Yourse…</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Route 40% to 50% Savings Before</text>
          <text class="dd-txt-muted" x="416" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Discretionary Spend</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Buckets 1 and 2 Full?">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Buckets 1 and 2 Full?</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Maintain 12-Month RMB Liquid Runway</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">First</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Bucket 3 Automated Global…">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Bucket 3 Automated Global…</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Zero Macro Guessing, Zero Daily App</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Checks</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Compound Career Courage an…">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Compound Career Courage an…</text>
          <text class="dd-txt-muted" x="1088" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Quarterly 15-Min Check Only</text>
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

Track these **Four Freedom KPIs** on a simple 10-row spreadsheet twice a year — ignore neighbor comparisons and social-media net-worth flexing:

| Freedom KPI | Formula | Healthy Benchmark at Age 32–36 | Why It Changes How You Live |
| :--- | :--- | :--- | :--- |
| **1. Liquid Runway Months (`无收入高质量生存月数`)** | $\frac{\text{Bucket 1} + \text{Bucket 2}}{\text{Core Monthly Household Burn}}$ | **`12 to 24 months`** (pure cash + short bonds, zero stock sale needed) | Eliminates fear in HR/manager 1-on-1s; lets you walk away from toxic cultures and negotiate patiently |
| **2. Liquid-to-Net-Worth Ratio (`高流动性资产净值比`)** | $\frac{\text{Cash} + \text{Bonds} + \text{Liquid ETFs}}{\text{Total Net Worth}}$ | **`>= 50%`** (or **`85%–100%`** while renting strategically) | Prevents `"asset-rich, cash-starved"` house-poor paralysis (`纸面千万房产却不敢请假一周`) |
| **3. Crash Sleep-Test Drawdown (`35%股灾最大账面回撤额`)** | $0.35 \times (\text{Bucket 3} + \text{Bucket 4})$ in cold `RMB` | An exact RMB number you can read aloud to your partner **without heart-rate elevation** | Sizing risk in concrete `RMB` (`e.g., RMB 560,000 temporary dip`) rather than abstract `%` stops bottom-tick panic selling |
| **4. Passive Expense Coverage (`被动购买力覆盖率`)** | $\frac{0.035 \times \text{Investable Portfolio}}{\text{Annual Core Living Spend}}$ | **`25%–40%`** by 34 -> **`60%–100%`** (`Coast-FI / Lean-FI`) by 38–42 | Using a conservative `3.5%` safe withdrawal yardstick shows tangibly how many months per year are already funded forever |

### The Four Concrete Milestones of Engineering Financial Freedom (`工程师财务自主四级里程碑`)

Instead of fixating on an arbitrary social-media number like `"RMB 30,000,000"`, measure your progress through four tangible psychological unlocks (calibrated to a rational Shanghai household with **`RMB 240,000/yr` core burn** and **`RMB 360,000/yr` abundant burn**):

1. **Stage 1 — 18-Month Layoff Immunity (`RMB 360,000` in Buckets 1 + 2)**:
   - *Unlock*: You never again tolerate abusive micromanagement, illegal unpaid overtime, or coerced `"personal resignation"` forms (`骗签自愿离职`), because you can calmly job-hunt or rest for a year and a half without selling a single share of stock.
2. **Stage 2 — Coast-FI Escape Velocity (`RMB 2,000,000` in Bucket 3 by Age 32–34)**:
   - *Unlock*: Even if you stopped saving forever at 33 and merely earned enough from consulting, indie software, or a relaxed 40-hour role to cover monthly bills, `RMB 2,000,000` compounding at `5.5%` real grows to **`RMB 6,500,000` in purchasing power by age 55**. Your retirement is already mathematically funded.
3. **Stage 3 — Lean Sovereignty / Survival FI (`RMB 4,500,000` Liquid + Shanghai Provident Unlock)**:
   - *Unlock*: At a conservative `3.5%` safe draw (`RMB 157,500/yr`) plus accumulated pension/provident reserves, `100%` of baseline food, healthcare insurance, and modest housing is covered in perpetuity. Every project you accept from this day forward is voluntary.
4. **Stage 4 — Global Comfortable FI (`RMB 8,500,000 – 10,500,000` Liquid Global Portfolio)**:
   - *Unlock*: Generates **`RMB 300,000 – 367,500/year`** (`USD 42,000 – 51,000/yr`) inflation-indexed forever — funding comfortable family life across Shanghai, Lisbon, Chiang Mai, Osaka, or European university towns with zero principal depletion.

---

## 5. The 60-Minute Quarterly Wealth Operating Cadence

Great personal finance feels **almost boring** (`好的财务系统应当像自来水管道一样无感运行`). Ban financial news feeds and brokerage notifications from your phone lock screen, and run this **four-times-a-year 15-minute checklist** on the first Saturday of January, April, July, and October:

- [ ] **Payday Automation (`Monthly, 3 minutes`)**: On salary arrival day, transfer your fixed savings target immediately to your investment sub-account before discretionary spending expands to fill checking balance; verify automatic Shanghai Provident Fund rent credit arrived ([03-SHANGHAI-TAX-HOUSING-FUND-AND-ANTI-RUIN-RULES.md](03-SHANGHAI-TAX-HOUSING-FUND-AND-ANTI-RUIN-RULES.md)).
- [ ] **Quarterly Snapshot & `5/25` Rebalance (`Jan / Apr / Jul / Oct, 15 minutes`)**: Update one row in your Net-Worth Ledger (`Bucket 1, 2, 3, 4` balances). Check `QDII` ETF `IOPV` premiums (`< 1.0%`), and rebalance **only** if a bucket drifted beyond its `5%` absolute / `25%` relative band ([01-FOUR-BUCKET-PORTFOLIO-AND-GLOBAL-INDEX-ETFS.md](01-FOUR-BUCKET-PORTFOLIO-AND-GLOBAL-INDEX-ETFS.md)).
- [ ] **December Tax & Pension Window (`Dec 10–20, 20 minutes`)**: Audit all eligible `个税专项附加扣除` items for the coming year in the `个人所得税` App, verify marginal tax rate (`>= 20%`), and fund `RMB 12,000` into `个人养老金` if bracket-optimal.
- [ ] **March–June Annual Tax Settlement (`Mar 15–May 31, 15 minutes`)**: Run `综合所得年度汇算`, toggle **Year-End Bonus Separate vs. Combined Tax** both ways to pick the lower tax bill, and declare any applicable overseas investment gains cleanly.

### Copy-Pasteable Template: Quarterly 15-Minute Household Wealth Snapshot (`季度家庭净值体检表`)

Maintain this exact plain-text block in a local encrypted Markdown note — four snapshots per year give you crystal-clear trajectory visibility without daily noise:

```text
========================================================================
HOUSEHOLD WEALTH & FREEDOM SNAPSHOT — 2027-Q[1/2/3/4] (Date: YYYY-MM-DD)
FX Benchmark Used: 1 USD = [7.XX] RMB | Core Monthly Burn: RMB [2X,000]
========================================================================
[BUCKET 1: Instant RMB Cash & Money Market (Target: 6-12 Mo Burn)]
  - CMB / Alipay / T+0 Money Market:       RMB __________
  - Emergency Bank Demand Reserve:         RMB __________
  -> Bucket 1 Subtotal:                    RMB __________ ([__] Months)

[BUCKET 2: Short-Duration Pure Bonds & T-Bills (1-3 Yr Buffer)]
  - Onshore Short Pure Bond Funds:         RMB __________
  - Offshore Short US T-Bills (SGOV/BOXX): RMB __________ (eqv.)
  -> Bucket 2 Subtotal:                    RMB __________ ([__]% Weight)

[BUCKET 3: Global Broad-Market Equity Core (Target: 65%-80% Investable)]
  - US Broad Core (S&P 500 / Nasdaq-100):  RMB __________ (IOPV Prem <1%?)
  - Global ex-US (All-World / Europe/JP):  RMB __________
  - Domestic Low-Vol Dividend + Gold ETF:  RMB __________
  -> Bucket 3 Subtotal:                    RMB __________ ([__]% Weight)

[BUCKET 4: Asymmetric Sandbox (HARD CAP <= 5%, 0x Leverage)]
  - Spot BTC / Individual Conviction Bets: RMB __________ ([__]% <= 5%?)

[TOTAL LIQUID NET WORTH]:                  RMB __________
  - Liquid Runway (B1 + B2 / Burn):        [____] Months (Target >= 15)
  - 35% Equity Crash Test (0.35 * B3+B4):  -RMB _________ (Sleep OK? Y/N)
  - 3.5% Safe Passive Coverage Ratio:      [____]% of Annual Core Spend
  - Rebalance Triggered (>5% Drift)?       [YES / NO] -> Action: ________
========================================================================
```

Next, proceed to **[01-FOUR-BUCKET-PORTFOLIO-AND-GLOBAL-INDEX-ETFS.md](01-FOUR-BUCKET-PORTFOLIO-AND-GLOBAL-INDEX-ETFS.md)** to build the concrete 4-Bucket asset allocation engine, choose exact onshore and offshore tickers, and wire up automatic rebalancing.
