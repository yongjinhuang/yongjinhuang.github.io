# Adult Stewardship at 32: Protecting Aging Parents & Mastering Real-World Legal & Crisis Guardrails (32岁家庭顶梁柱与成人法律危机护栏)

For most of your twenties, life runs inside a forgiving sandbox. When you catch a fever, switch jobs, rent a room, or scrape a bumper, there is almost always an invisible safety net hovering half a layer above you — parents who still seem invincible in their fifties, campus counselors, or low-stakes personal balance sheets where a mistake costs a month's salary rather than a decade's freedom.

Around age 32, a quiet structural inversion occurs without any ceremonial announcement. Your parents cross into their sixties (`60–70岁窗口期`), where vascular elasticity, bone mineral density, and cognitive fraud-resistance begin diverging sharply depending on upstream care. Simultaneously, your own savings, career equity, and romantic partnership reach meaningful scale. One afternoon — standing in a crowded Grade-3A hospital outpatient hall (`三甲医院门诊大厅`), reading a predatory severance clause, or fielding a panicky phone call at `22:30` — you look around and realize a sobering, liberating truth: **no "more adult" adult is coming to take over the keyboard. You are now the calm pillar of your family (`家庭定海神针`).**

Becoming a true family steward has nothing to do with joyless self-sacrifice, anxious micromanagement, or patriarchal preaching (`爹味控制`). For an engineer, adult stewardship is **High-Availability Family Reliability Engineering (`家庭高可用与容灾工程`)**: systematically eliminating the six or seven catastrophic single points of failure (`单点毁灭性风险`) that wipe out middle-class families overnight, while building the emotional composure (`遇事不慌的情绪托底力`) that lets everyone you love sleep soundly.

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
        <desc id="00-readme-0-0-desc">Architecture diagram for Curriculum Architecture &amp; Learning Path illustrating relationships across 00: Adult Stewardship Architecture Ergodicity Tail-Risk Shield, Crisis Calm Protocol, and Annual Family Audit, 01: Caring Key terms: retroactive, triage.</desc>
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
        <g data-motion-item data-step="1" aria-label="Stage 1: 00: Adult Stewardship Architecture">
          <rect class="dd-mask" x="364" y="48" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="48" width="232" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="63" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">00: Adult Stewardship</text>
          <text class="dd-txt-ink" x="480" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Architecture</text>
          <text class="dd-txt-muted" x="480" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ergodicity Tail-Risk Shield, Crisis</text>
          <text class="dd-txt-muted" x="480" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Calm Protocol, and Annual Family Aud…</text>
          <text class="dd-wm-accent" x="588" y="142" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 01: Caring for 60+ Parents in China, 02: Everyday PRC Civil and Labor L">
          <rect class="dd-mask" x="228" y="228" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="228" y="228" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="236" y="234" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="250" y="243" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="344" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">01: Caring for 60+ Parents</text>
          <text class="dd-txt-ink" x="344" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">in China</text>
          <text class="dd-txt-muted" x="344" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Anti-Fall Bathroom Engineering, 6</text>
          <text class="dd-txt-muted" x="344" y="313" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Core Biomarkers, Vaccines, Grade-3A…</text>
          <rect class="dd-mask" x="500" y="228" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="228" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="234" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="243" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="616" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">02: Everyday PRC Civil and</text>
          <text class="dd-txt-ink" x="616" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Labor Law</text>
          <text class="dd-txt-muted" x="616" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">N / N+1 / 2N Layoff Math, Non-Compete</text>
          <text class="dd-txt-muted" x="616" y="313" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Traps, Sublease Checks, and 12315 Es…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 03: Financial Red Lines and 72h Crisis Readiness">
          <rect class="dd-mask" x="364" y="408" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="408" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="414" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="423" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">03: Financial Red Lines and</text>
          <text class="dd-txt-ink" x="480" y="462" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">72h Crisis Readiness</text>
          <text class="dd-txt-muted" x="480" y="480" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Zero Personal Guarantees, Loan Notes,</text>
          <text class="dd-txt-muted" x="480" y="493" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Car Incident SOP, Fire Kit, and Emer…</text>
        </g>
        <line class="dd-rule" x1="40" y1="540" x2="920" y2="540" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="556" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="568" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="576" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="568" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="576" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

| Module | File | Core Stewardship Domain | Concrete Real-World Deliverable |
| :--- | :--- | :--- | :--- |
| **00** | [00-README.md](00-README.md) | **Philosophy & Reliability Architecture**: Ergodicity vs. absorbing ruin barriers, secondary emotional contagion in crises, the 120-day parent reality math, and annual family audits | Internalize the **10-Minute Calm Pillar SOP** (`定海神针话术`) and run a quarterly 45-minute family risk audit |
| **01** | [01-CARING-FOR-AGING-PARENTS-HEALTH-AND-HEART.md](01-CARING-FOR-AGING-PARENTS-HEALTH-AND-HEART.md) | **Aging Parents Health, Home & Heart**: Preventing hip fractures (`人生最后一次骨折`), managing BP/LDL-C/HbA1c/DEXA/gastroscopy, Shingrix & flu vaccines, `异地就医备案`, anti-scam guardrails, and oral history | Complete a **RMB 800 weekend bathroom anti-fall upgrade**, replace useless VIP checkups with targeted screenings, and record parents' life stories |
| **02** | [02-ADULT-LEGAL-LITERACY-WORK-RENT-AND-CONTRACTS.md](02-ADULT-LEGAL-LITERACY-WORK-RENT-AND-CONTRACTS.md) | **PRC Labor, Lease & Consumer Self-Defense**: `N / N+1 / 2N` severance formulas, spotting `RMB 1,000,000` non-compete traps (`竞业限制违约金`), Tier-1 rental title/`二房东` checks, and `12315 / 12345` escalation | Audit employment and apartment contracts before signing, preserve clean digital paper trails, and negotiate from statutory strength |
| **03** | [03-FINANCIAL-RED-LINES-AND-EMERGENCY-READINESS.md](03-FINANCIAL-RED-LINES-AND-EMERGENCY-READINESS.md) | **Wealth Red Lines & 72-Hour Crisis SOPs**: Refusing `连带责任保证` personal guarantees, ironclad `借条` rules, nominal-director traps, `12123` car accident SOP, high-rise fire survival, and Emergency Binder | Never lose 10 years of savings to a relative's debt, equip a **RMB 500 home fire/72h kit**, and seal a **48-Hour Continuity Envelope** |

### In This Document (`00-README.md`)

1. [The Ergodicity Law of Family Ruin: Why Defense Beats Upside](#1-the-ergodicity-law-of-family-ruin-why-defense-beats-upside)
2. [Emotional Stewardship Under Fire: Killing Secondary Crisis Contagion](#2-emotional-stewardship-under-fire-killing-secondary-crisis-contagion)
3. [The Golden Decade Math: Seeing 60-to-72-Year-Old Parents Clearly](#3-the-golden-decade-math-seeing-60-to-72-year-old-parents-clearly)
4. [Healthy Boundaries vs. Enmeshment: Guiding Without Controlling](#4-healthy-boundaries-vs-enmeshment-guiding-without-controlling)
5. [The Annual Family & Legal Reliability Audit Calendar](#5-the-annual-family-legal-reliability-audit-calendar)

---

## 1. The Ergodicity Law of Family Ruin: Why Defense Beats Upside

Most ambitious thirty-somethings spend `98%` of their cognitive bandwidth optimizing **upside throughput** — Staff-level promotions, equity packages, side-project revenue, and portfolio returns — while spending `0%` hardening **downside absorbing barriers (`破产吸收壁`)**.

Physicist Ole Peters and risk theorist Nassim Nicholas Taleb point out that a real human family does not live across an ensemble average of 1,000 parallel universes; it lives along **one single sequential time-series path (`非遍历性时间序列`)**. Along a sequential multiplicative path, multiplying any cumulative state by zero permanently terminates compounding regardless of how brilliant the preceding ten years were:

$$W_T = W_0 \prod_{t=1}^{T} (1 + r_t) \cdot \mathbb{I}(\text{No Absorbing Ruin at } t)$$

In urban Chinese middle-class life, dramatic ruin almost never comes from choosing the wrong index fund or missing a `15%` raise. It comes from **six well-documented, completely preventable tail-risk traps**:

| Catastrophic Tail Event | Typical Unprepared Cost | Upstream Engineering Guardrail (Cost & Time) |
| :--- | :--- | :--- |
| **1. Nighttime Bathroom Fall -> Geriatric Hip Fracture (`高龄髋部骨折`)** | `20%–30%` 1-year mortality if bedridden; RMB 80,000–200,000 surgery/rehab + years of round-the-clock nursing burnout | Drilled `304` stainless grab bars + `2700K` motion nightlights + TPE drainage mats + DEXA bone scan (**RMB 800, 1 Saturday** — see [01-CARING-FOR-AGING-PARENTS-HEALTH-AND-HEART.md](01-CARING-FOR-AGING-PARENTS-HEALTH-AND-HEART.md)) |
| **2. Silent Vascular / GI Neglect (`脑卒中/心梗/中晚期消化道肿瘤`)** | Sudden stroke hemiplegia or late-stage diagnosis after years of normal "basic blood routines" | Home upper-arm BP `< 135/85`, strict `LDL-C` control, carotid ultrasound, low-dose chest CT, and 1 sedated gastro-colonoscopy at 55–60 (**1 annual planned morning**) |
| **3. Signing Joint-Liability Guarantee (`连带责任保证担保`)** | Court freezes your salary card, seizes apartment equity, and imposes `限高令` travel bans for a relative's failed business | Absolute zero-exception refusal rule + face-saving mortgage/compliance script (**RMB 0, 15 seconds** — see [03-FINANCIAL-RED-LINES-AND-EMERGENCY-READINESS.md](03-FINANCIAL-RED-LINES-AND-EMERGENCY-READINESS.md)) |
| **4. Predatory Non-Compete or Coerced "Personal Resignation" (`竞业违约金/骗签离职`)** | Forfeiting RMB 150,000–400,000 statutory `N+1` severance or facing a RMB 1,000,000 non-compete clawback lawsuit | Pre-signing clause audit + demanding stamped *Non-Compete Waiver Notice* at exit + never signing false resignation reasons (**30 min review** — see [02-ADULT-LEGAL-LITERACY-WORK-RENT-AND-CONTRACTS.md](02-ADULT-LEGAL-LITERACY-WORK-RENT-AND-CONTRACTS.md)) |
| **5. Telecom / AI-Clone / Uninsured Third-Party Crash (`电诈盗刷/豪车全责`)** | Parents' pension account drained via screen-share scam; or a `RMB 1,500,000` injury/luxury-car liability claim with bare-minimum auto insurance | Family verbal safe-word + `RMB 5,000` daily transfer limit on pension card + `RMB 3,000,000–5,000,000` auto Third-Party Liability coverage (`三者险`) |
| **6. High-Rise Smoke Inhalation or Incapacitation Lockout (`浓烟中毒/突发失能信息孤岛`)** | Fatal stairwell smoke inhalation during building fire; or family locked out of insurance policies and accounts during a 72h ICU stay | Bedside `TZL30` smoke hoods + kitchen fire blanket + sealed Emergency Continuity Envelope (`家庭应急锦囊`, **RMB 500, 2 hours**) |

> **The Steward's Leverage Ratio**: Spending **two focused weekends once** to install these six circuit breakers buys more expected lifetime peace and net-worth survival than a thousand hours of late-night financial anxiety.

### Worked 10-Year Trajectory Comparison: Unshielded vs. Stewarded Engineer

Consider two 32-year-old Staff/Senior software engineers in Shanghai, both earning `RMB 800,000` pre-tax with `RMB 1,200,000` liquid savings:

- **Engineer A (Pure Upside Optimizer, Zero Guardrails)**:
  - Skips bathroom retrofits and targeted checkups for hometown parents; signs HR's standard onboarding packet blindly; co-signs a cousin's `RMB 800,000` supply-chain loan out of holiday table pressure.
  - At age 35, Mother slips at `03:30 AM` fracturing her femoral neck (`RMB 140,000` surgery + 9 months of career distraction and nursing stress). At age 37, the cousin defaults (`RMB 650,000` frozen directly from Engineer A's salary account). At age 38, during an org re-org, A panics under HR background-check threats and signs a `"personal resignation"` form, forfeiting `RMB 260,000` in tax-free `N+1` severance.
  - **Net 10-year result**: Over `RMB 1,050,000` in uncompensated wealth destruction plus chronic family trauma.
- **Engineer B (Fault-Tolerant Family Steward)**:
  - Spends `RMB 800` on drilled bathroom grab bars + nightlights, books parents' `DEXA` + gastro-colonoscopy (catching and removing one benign `8 mm` colon polyp cleanly), declines the cousin's guarantee in 15 seconds using the mortgage-covenant script, and negotiates an uncapped `N+2` (`RMB 330,000` tax-free) + stamped non-compete waiver during the same re-org.
  - **Net 10-year result**: Zero absorbing barrier hits; uninterrupted compounding of health, career, and family serenity.

### The Family Commercial Insurance Matrix (`只买高杠杆纯保障，绝不碰返还分红坑`)

Public medical insurance (`国家基本医保`) covers the **floor (`保基本`)**, capping out or excluding many imported oncology targeted therapies (`院外靶向药`), ICU self-pay consumables, and proton-heavy-ion treatments. Build a **pure-protection commercial shield** for under `RMB 6,000–9,000/year` total across the whole family — and **never buy overpriced "return-of-premium / bundled dividend life policies (`返还型/捆绑分红型重疾险`)"**:

| Family Member | Must-Have Pure Policies (Priority Order) | Annual Cost Benchmark & Underwriting Notes |
| :--- | :--- | :--- |
| **You & Partner (Breadwinners, Age 32)** | **(1) Million-RMB Medical Insurance (`百万医疗险`, 20-year guaranteed renewal `保证续保20年`, covering outside-hospital cancer drugs `院外特药`)**; **(2) Term Life Insurance (`定期寿险`, `RMB 2,000,000–3,000,000` coverage to age 60 — covers mortgage + parents if the unthinkable happens)**; **(3) Comprehensive Accident Insurance (`综合意外险`, `RMB 1,000,000`, zero deductible medical)** | Approx. `RMB 400` (Medical) + `RMB 1,800–2,500` (Term Life) + `RMB 290` (Accident) per adult; **strictly follow Truthful Health Disclosure (`如实健康告知`)** — never hide pre-existing nodules, or insurers will deny claims after two years! |
| **Parents (Age 60–70)** | **(1) Comprehensive Senior Accident Insurance (`中老年综合意外险`, covering fracture/fall outpatient & inpatient `含意外医疗0免赔+医保外用药+骨折津贴`)**; **(2) Million-RMB Medical (`百万医疗险` if healthy) OR Cancer-Specific Medical (`防癌医疗险` — accepts hypertension, diabetes & coronary heart disease!) + Municipal Inclusive Medical (`各地政府惠民保`, e.g., `沪惠保`, zero health underwriting!)** | Approx. `RMB 300–500` (Senior Accident) + `RMB 150–200` (`惠民保`) + `RMB 1,200–2,200` (Medical / Cancer Medical) per parent; **avoid Senior Critical Illness (`60岁以上重疾险保费倒挂`, paying RMB 80,000 premium for RMB 100,000 payout!)** |

---

## 2. Emotional Stewardship Under Fire: Killing Secondary Crisis Contagion

Watch two families handle the exact same unexpected shock — a father's CT scan showing a `9 mm` pulmonary ground-glass nodule, a mother losing RMB 6,000 to a fake health lecture, or a rear-end collision on an elevated highway in pouring rain.

- **Unstewarded Family (Double-Fault Cascade)**: Within 90 seconds, fear mutates into **accusatory rage (`恐惧转化为指责`)**: *"Why didn't you watch the road?!"*, *"I told you ten times those supplements are scams — why do you never listen?!"*, *"What if it's cancer?!"* Cortisol floods every nervous system in the room. Nobody can read fine print or talk clearly to doctors, and worse: **your parents learn that telling you bad news results in being scolded**, so next time they feel chest tightness at `02:00 AM`, they hide it "so we don't trouble the kids (`别给孩子添乱`)."
- **Stewarded Family (Fault-Isolated Recovery)**: You absorb the initial emotional voltage spike like a surge protector (`浪涌保护器`), drop the room's heart rate within sixty seconds, separate **human safety** from **solvable logistics**, and convert panic into an ordered checklist.

```html preview title="Emotional Stewardship Under Fire: Killing Secondary Cri"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Emotional Stewardship Under Fire: Killing Secondary Cri</title>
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
    <h1>Emotional Stewardship Under Fire: Killing Secondary Cri</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-1-1-title 00-readme-1-1-desc">
        <title id="00-readme-1-1-title">Emotional Stewardship Under Fire: Killing Secondary Cri</title>
        <desc id="00-readme-1-1-desc">Steps diagram for 2. Emotional Stewardship Under Fire: Killing Secondary Cri illustrating relationships across Unexpected Crisis Call Medical Alert, Scam, Car Crash, or Layoff Notice, Minutes 0 to 2: Physiological Brake </desc>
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
        <g data-motion-item data-step="1" aria-label="Step 1: Unexpected Crisis Call">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Unexpected Crisis Call</text>
          <text class="dd-txt-muted" x="192" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Medical Alert, Scam, Car Crash, or</text>
          <text class="dd-txt-muted" x="192" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Layoff Notice</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Minutes 0 to 2: Physiologi…">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Minutes 0 to 2: Physiologi…</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Double-Inhale Long-Exhale Sigh ·</text>
          <text class="dd-txt-muted" x="416" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Drop Voice Volume 20% and Speed 30%</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Minutes 2 to 5: Blame-Zero…">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Minutes 2 to 5: Blame-Zero…</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Confirm Physical Safety First ·</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Explicitly Remove Shame and Retroa…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Minutes 5 to 15: Written T…">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Minutes 5 to 15: Written T…</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Open Notes App, Capture Facts and</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Timestamps · Assign One Concrete M…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Calm Parallel Execution">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Calm Parallel Execution</text>
          <text class="dd-txt-muted" x="1088" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Engage Doctor, 12123, Lawyer, or</text>
          <text class="dd-txt-muted" x="1088" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Bank Freeze · Debrief Lessons Only…</text>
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

### Four Verbatim "Calm Pillar" Scripts (`高情商定心丸标准话术`)

Memorize the cadence of these four responses BEFORE you ever need them — in an adrenaline spike, you do not rise to the occasion; you fall to your pre-rehearsed scripts:

1. **When a parent calls anxious about an abnormal checkup report (`体检报告异常指标恐慌`)**:
   - *Never say*: *"Why didn't you exercise like I told you?! Send it fast, let me Baidu it!"*
   - *Say slowly and warmly*: **"爸/妈，别慌，体检的意义就是在还没症状的时候早点发现小苗头，查出来反而是好事。您先把报告原图拍给我，今晚正常吃饭睡觉，千万别自己刷短视频吓自己。我明早帮您挂周四瑞金/中山医院专病门诊的号，咱们让专业主任看一眼最准。"** *(Dad/Mom, don't worry — the whole point of screening is catching tiny signals early, so finding it now is actually good news. Snap a clear photo of the full page for me, eat dinner and sleep normally tonight, and don't scare yourself on short videos. Tomorrow morning I'll book Thursday's specialist clinic so a senior doctor gives us an exact reading.)*
2. **When a parent confesses they were scammed out of money (`父母遭遇诈骗自责隐瞒`)**:
   - *Never say*: *"How could you fall for such an obvious trick?!"*
   - *Say immediately*: **"妈，人平平安安最重要，钱咱们挣得回来！现在的骗子都是几十个人的专业心理学团队加AI配音，连很多年轻工程师都中招，真不怪您。咱们现在分秒必争做两件事：先把这张卡挂失止付、截图保留聊天转账记录，我陪您去派出所报案做笔录，剩下的交给我。"** *(Mom, your safety matters above all else — money can always be earned back! Today's scam rings use professional psychology scripts and AI voice cloning that trick young engineers too; it is genuinely not your fault. Let's move fast on two steps right now: freeze the card and screenshot all transfer records, and I'll go with you to the police station to file the stop-payment report.)*
3. **When your partner accidentally scratches the car or breaks something expensive (`伴侣意外剐蹭或失误`)**:
   - *Say within 3 seconds*: **"你人没撞着吧？安全带勒疼没有？只要人一点事没有，铁皮和漆就是买保险来修的。你先打开双闪站到路边安全护栏里面，别站在车流里，把位置发我，剩下的12123和保险流程我教你一步步点。"** *(Are you unhurt? Did the seatbelt bruise you? As long as you are completely fine, sheet metal and paint are literally what insurance exists to fix. Turn on hazard lights, step behind the guardrail out of traffic, drop me a pin, and I'll walk you through 12123 step by step.)*
4. **When sudden company restructuring or an aggressive HR meeting hits (`突发职场裁员谈话`)**:
   - *Internal & external script*: **"I hear the company's proposal. Because this involves formal legal rights and compensation calculations, I won't sign any documents on the spot today. Please send the written termination proposal and calculation breakdown to my email; I will review it carefully and reply within 48 hours."** *(Never sign under artificial countdown pressure; silence and calm note-taking terrify bad-faith negotiators.)*

---

## 3. The Golden Decade Math: Seeing 60-to-72-Year-Old Parents Clearly

When you live and work in a Tier-1 city apart from your hometown, chronological years create a dangerous optical illusion (`时间错觉`). You think: *"My parents are 62; life expectancy in urban China is nearly 80, so we still have 18 years."*

Run the actual **high-vitality contact-day math (`高质量相聚天数精算`)**:

- **The Mobility Cliff (`73–75岁活力拐点`)**: Geriatric epidemiology distinguishes *lifespan* from **active travel-and-dining healthspan (`健康自理与远行窗口期`)**. Between ages **60 and 72**, well-managed parents can still walk `10,000` steps under autumn plane trees, fly with you to Kyoto, Yunnan, or Qingdao, savor crispy roast duck without dysphagia, and laugh late over tea. Past 75, knee osteoarthritis, stamina limits, and travel insurance restrictions narrow their physical radius rapidly.
- **Counting Shared Days**: Suppose your parents have `12` Golden-Decade years ahead (`ages 62 to 74`), and you only go home for `6` effective days at Spring Festival (`扣除走亲戚应酬`) plus `4` days at National Day:

$$\text{Remaining Golden-Decade Days Together} = 12 \text{ years} \times 10 \text{ days/year} = 120 \text{ days}$$

One hundred and twenty days is **four calendar months** — and if half of those hours are spent staring at Slack/WeChat in your childhood bedroom while your mother washes dishes alone in the kitchen, effective face-to-face connection drops below **300 hours**.

### Three High-ROI Shifts That Triple Shared Life Memory
1. **Add One Annual 3-to-4-Day Off-Peak Trip (`每年一次错峰小旅行`)**: Instead of fighting Golden Week crowds, take `2` days of annual leave attached to a weekend in April or November. Bring your parents to Shanghai for a curated checkup + Bund river walk + nice dinner, or meet them 90 minutes away by HSR (Suzhou, Hangzhou, Yangzhou, Xiamen). Four unhurried days exploring a new place together creates more episodic memory for them than five hectic Spring Festivals.
2. **Shift Video Calls from "Interrogation" to "Shared Scenes" (`把查户口式通话变成场景共享`)**: Instead of a dry Sunday duty call (*"Have you eaten? Yes. Everything fine? Yes. Bye"*), prop your phone up on Sunday evening while chopping vegetables or making coffee (`15 minutes`), show them the sunset on your walk, or send 3 photos mid-week of what you cooked. Parents don't crave grand speeches — they crave **visual proof that your everyday life is warm and healthy**.
3. **Give Experiences & Ergonomic Relief, Not Just Cash Envelopes**: Parents often hoard red-envelope cash (`舍不得花你的红包`) while sleeping on a sagging 18-year-old spring mattress, squinting through scratched reading glasses, or enduring rotting molars. Directly buy and schedule the **dental implant/cleaning, progressive lenses (`渐进多焦点眼镜`), firm-support latex/pocket-spring mattress, robotic vacuum (`上下水扫拖一体机`), or Shingrix vaccine appointment**.

---

## 4. Healthy Boundaries vs. Enmeshment: Guiding Without Controlling

Becoming the family pillar requires walking a razor-sharp boundary in East Asian family dynamics: **maximum reliability on life-and-death guardrails; gentle autonomy on harmless lifestyle preferences (`大事守底线，小事给自由`)**.

| Dimension | Enmeshed / Preachy Control (`孝顺焦虑与控制欲` — Breeds Friction) | Mature Adult Stewardship (`成熟托底与边界感` — Breeds Trust) |
| :--- | :--- | :--- |
| **Parents' Daily Habits** | Scolding Mom for keeping leftover vegetables 12 hours or saving cardboard boxes; lecturing Dad daily like a toddler | Enforcing non-negotiable red lines (daily BP pill, grab bars, zero wire-transfer scams) while smiling warmly at harmless frugal quirks |
| **Generational Worldview Differences** | Arguing for 2 hours at the dinner table trying to "correct" their 1960s views on marriage, career stability, or consumption | Listening for the **loving fear underneath their outdated advice** (*"They want to know I'll be safe"*), reassuring the emotion, and living your own chosen life calmly |
| **Partner vs. Origin Family (`伴侣与原生家庭边界`)** | Acting as a passive messenger (`传声筒`: *"My mom said..."*) or letting either side take blame | Applying the **Shield & Credit Rule (`好事归对方，边界自己扛`)**: handle friction with your own parents yourself; attribute thoughtful gifts to your partner! |

### Three High-Friction Generational Moments & Warm Deflection Scripts

1. **When Frugal Parents Refuse Air Conditioning in `38°C` Heat or Heating in `2°C` Cold (`省电费硬扛酷暑严寒`)**:
   - Extreme indoor heat causes silent geriatric heatstroke (`热射病`), and freezing `5°C` bedrooms spike morning blood pressure by `20–30 mmHg`, triggering winter strokes!
   - *Never lecture*: *"Stop being so stingy over RMB 200 of electricity!"*
   - *Action + Script*: Bind their State Grid (`网上国网 App -> 户号绑定`) directly to your own auto-pay, prepay `RMB 1,500` into their electricity balance before June and November, and say with a smile: **"妈，我们公司发了年度家庭绿色补贴电卡，已经直接充进咱家国家电网户头1500块了，过期不用就作废清零！您和爸夏天26度、冬天暖气尽管全天开着。"** *(A harmless white lie about "expiring company utility credits" unlocks instant guilt-free comfort for frugal parents!)*
2. **When Relatives Push Marriage, Fertility, or Career Comparisons at Holiday Dinners (`春节催婚催生与亲戚攀比`)**:
   - *Never get defensive or argue logic for an hour.* Use the **Warm Acknowledge + Topic Pivot (`温和接球+反客为主关心对方`)**:
   - *Script*: **"谢谢三姨惦记！感情和组建家庭这事急不得，我一直认真放在心上，有好消息一定第一个给您发喜糖。对了三姨，您去年说的膝盖今年冬天还酸吗？表弟今年工作忙不忙？"** *(Validate their care in 5 seconds, give zero debate hooks, and redirect the spotlight onto their health or their own kids — works `100%` of the time.)*
3. **When Parents Feel "Useless" or Afraid of Becoming a Burden (`父母退休后的失落感与怕拖累心理`)**:
   - Aging parents secretly dread becoming obsolete (`无用感`). Intentionally **ask for their expertise** on things they genuinely know better than you:
   - *Examples*: *"Dad, how do you judge whether winter bamboo shoots or rib cuts at the market are fresh?"*, *"Mom, my braised pork still doesn't get your glossy caramel color — walk me through when you add rock sugar?"*
   - Letting parents contribute small, dignified wisdom keeps their sense of agency (`自我效能感`) vibrant well into their seventies.

### Five Everyday Micro-Habits of a Reliable Family Steward

- **Keep a Dedicated `"Family Admin"` Folder in Cloud Notes / NAS**:
  - Store high-res scans of parents' ID cards (with watermark when used), household register (`户口本`), marriage certificates, property deeds, vaccination records, and chronological PDF checkup reports (`YYYY-MM-Hospital-Parent.pdf`).
- **Set Two Silent Recurring Reminders Before Peak Weather Shifts**:
  - **October 25 (`霜降前`)**: Remind parents that sharp autumn cold fronts constrict peripheral arteries — check morning BP daily and wear a warm vest when stepping out before `08:00`.
  - **June 20 (`入梅/高温前`)**: Clear refrigerator leftovers rule (`绿叶菜绝不过夜，泡发木耳银耳绝不超过4小时防米酵菌酸中毒!`) — *Burkholderia gladioli* (`米酵菌酸`, heat-stable toxin in overnight soaked wood-ear mushrooms or wet rice noodles) has **zero antidote** and `40%+` fatality; teach this one kitchen microbiology rule clearly!
- **Never Deliver Hard News Late at Night (`坏消息不过夜不睡前说`)**:
  - Unless an immediate action is required tonight, never call parents after `20:30` with stressful updates — let them sleep peacefully and discuss solutions at `10:00 AM` with a finished plan already in hand.

---

## 5. The Annual Family & Legal Reliability Audit Calendar

Put four recurring `45-minute` blocks on your calendar once a year so stewardship runs on quiet cron jobs rather than emergency paging:

| Quarter | Scheduled Maintenance Window | 45-Minute Action Checklist |
| :--- | :--- | :--- |
| **Q1 (Spring Festival Home Visit)** | Physical Apartment Safety & Oral Archive | Inspect bathroom grab bars, anti-slip mats, and motion nightlights; photograph **every medication box** parents currently take; test smoke/gas alarms; record one 20-minute childhood/family voice memo |
| **Q2 (April–May Checkup Season)** | Biomarkers, Insurance & Cross-Province Filing | Book parents' targeted annual screening (`BP, LDL-C, HbA1c, UACR, low-dose chest CT, carotid ultrasound`); verify `百万医疗险 / 惠民保` & your own term life/accident auto-renewal; check `国家医保服务平台` family binding |
| **Q3 (July–August Mid-Year Review)** | Legal, Lease & Digital Hygiene | Back up tax/social-insurance records (`个人所得税 / 社保缴费明细`); check apartment lease renewal window (`60 days prior`); verify auto `三者险 >= RMB 3,000,000`; rotate/charge 72h emergency power bank & check pharmacy expiry dates |
| **Q4 (Oct–Nov Pre-Winter Shield)** | Winter Vascular & Vaccine Protection | Escort parents for annual **quadrivalent flu shot** (and Shingrix / pneumococcal if due); remind morning warm-up & blood-pressure monitoring before cold snaps (`寒潮晨峰心脑血管防护`); refresh sealed Emergency Continuity Envelope |

### The 20-Point Family Stewardship Self-Audit (`家庭容灾成熟度20项自检清单`)

Copy this checklist into your personal notes once a year and track your score from `0/20` toward `20/20`:

```text
[FAMILY STEWARDSHIP READINESS AUDIT — TARGET: 18+/20]

A. AGING PARENTS HOME & MEDICAL SHIELD (6 pts)
[ ] 1. Bathroom has drilled 304 stainless grab bars + TPE drainage anti-slip mats (zero suction cups)
[ ] 2. Bedroom-to-toilet path has 2700K motion-sensing nightlights + Three 30-Seconds habit taught
[ ] 3. Validated upper-arm BP cuff at home; parents' BP (<135/85), LDL-C, and HbA1c logged this year
[ ] 4. Parents have completed low-dose chest CT, DEXA bone scan, and baseline painless gastro-colonoscopy
[ ] 5. Flu shot updated this autumn + Recombinant Shingles (Shingrix) vaccine scheduled/completed
[ ] 6. Cross-province medical insurance Family Account (国家医保服务平台亲情账户) bound on your phone

B. SCAM, INSURANCE & EMOTIONAL WARMTH (4 pts)
[ ] 7. Family verbal safe-word agreed for any urgent >RMB 2,000 transfer; stranger FaceTime disabled
[ ] 8. Parents' daily debit card capped at RMB 5,000/day; core pension principal isolated offline
[ ] 9. Senior Accident + Medical/Inclusive Insurance (百万医疗/防癌医疗+惠民保) active with truthful disclosure
[ ] 10. At least 1 oral-history audio/video recording and 1 unhurried trip/checkup planned this year

C. WORKPLACE & HOUSING LEGAL SHIELD (5 pts)
[ ] 11. Personal copies of labor contract, 12-month IIT tax record, and social-insurance ledger backed up
[ ] 12. Non-compete agreement audited (know exact cap, base, and exit written-waiver requirement)
[ ] 13. Zero personal indie code or side-project commits ever touched employer laptop/VPN/cloud
[ ] 14. Apartment lease verified against owner deed / authorized Master Lease; 4K move-in video archived
[ ] 15. Breadwinner Million-RMB Medical + Term Life (定期寿险) + Comprehensive Accident policies active

D. WEALTH RED LINES & 72-HOUR CRISIS READINESS (5 pts)
[ ] 16. Zero third-party loan guarantees (连带担保) or nominal legal-rep/shareholder roles under your ID
[ ] 17. Auto Commercial Third-Party Liability >= RMB 3,000,000 + Non-Formulary Drug Rider active
[ ] 18. Bedside TZL30 smoke respirators + kitchen fire blanket + water-mist extinguisher installed
[ ] 19. 72-hour emergency water, power bank, flashlight radio, trauma meds, and RMB 2,000 cash stocked
[ ] 20. iPhone Medical ID + Digital Legacy Contact + Sealed Family Continuity Envelope ready in drawer
```

---

## Next Step in the Curriculum

Start with the highest-leverage human domain first: open [01-CARING-FOR-AGING-PARENTS-HEALTH-AND-HEART.md](01-CARING-FOR-AGING-PARENTS-HEALTH-AND-HEART.md) to engineer a fall-proof home for your parents, master their six life-saving medical indicators, navigate Grade-3A hospitals effortlessly, and build shame-free scam immunity.
