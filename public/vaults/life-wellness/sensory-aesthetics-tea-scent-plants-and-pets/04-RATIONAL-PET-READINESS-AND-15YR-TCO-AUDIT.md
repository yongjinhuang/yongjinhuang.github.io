# Rational Pre-Adoption Pet Readiness, Toxic Blacklists & 15-Year TCO Audit

> **Core Thesis**: Watching cat reels or golden-retriever videos at midnight shows you `15 seconds` of dopamine—not the **`5,500 consecutive days`** of scooping litter, `06:30` rainy-morning walks, `RMB 15,000` geriatric vet ICU bills, holiday boarding logistics, or **`4–7 month` international rabies-titer quarantine paperwork** when flying between Shanghai and Morocco/Europe. True love for animals starts with a **brutally honest pre-adoption engineering audit**: if you pass every gate, a pet brings extraordinary warmth; if one gate fails, waiting is an act of kindness.

---

## 1. The 5 Non-Negotiable Pre-Adoption Go / No-Go Gates (`领养/购宠前五道一票否决关`)

```html preview title="The 5 Non-Negotiable Pre-Adoption Go / No-Go Gates"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The 5 Non-Negotiable Pre-Adoption Go / No-Go Gates</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>The 5 Non-Negotiable Pre-Adoption Go / No-Go Gates</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 912" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-rational-pet-readiness-and-15yr-t-0-title 04-rational-pet-readiness-and-15yr-t-0-desc">
        <title id="04-rational-pet-readiness-and-15yr-t-0-title">The 5 Non-Negotiable Pre-Adoption Go / No-Go Gates</title>
        <desc id="04-rational-pet-readiness-and-15yr-t-0-desc">1. The 5 Non-Negotiable Pre-Adoption Go / No-Go Gates (领养/：Architecture图，展示 Considering a Cat or Dog, 1. Both Partners Test Negative for Fel d 1 / Can f 1 Specific IgE + Spend 2h in Cat/Dog Home?, HOLD: Never Gamble With</desc>
        <defs>
          <pattern id="04-rational-pet-readiness-and-15yr-t-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-rational-pet-readiness-and-15yr-t-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-rational-pet-readiness-and-15yr-t-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-rational-pet-readiness-and-15yr-t-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-rational-pet-readiness-and-15yr-t-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-rational-pet-readiness-and-15yr-t-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 462,104 V 124 H 466 V 168" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-rational-pet-readiness-and-15yr-t-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 498,268 V 280 Q 498,288 506,288 H 716 Q 724,288 724,296 V 640 Q 724,648 716,648 H 336 Q 328,648 328,656 V 756" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-rational-pet-readiness-and-15yr-t-0-arrow)"/>
        <path class="dd-line-muted" d="M 426,268 V 296 Q 426,304 434,304 H 448 Q 456,304 456,312 V 348" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-rational-pet-readiness-and-15yr-t-0-arrow)"/>
        <path class="dd-line-muted" d="M 493,448 V 460 Q 493,468 501,468 H 732 Q 740,468 740,476 V 656 Q 740,664 732,664 H 389 Q 381,664 381,672 V 756" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-rational-pet-readiness-and-15yr-t-0-arrow)"/>
        <path class="dd-line-muted" d="M 419,448 V 476 Q 419,484 427,484 H 462 Q 470,484 470,492 V 528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-rational-pet-readiness-and-15yr-t-0-arrow)"/>
        <path class="dd-line-muted" d="M 437,628 V 672 Q 437,680 429,680 H 387 a 6,6 0 0,0 -12,0 H 334 a 6,6 0 0,0 -12,0 H 283 Q 275,680 275,688 V 756" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-rational-pet-readiness-and-15yr-t-0-arrow)"/>
        <path class="dd-line-muted" d="M 503,628 V 688 Q 503,696 511,696 H 584 Q 592,696 592,704 V 740" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-rational-pet-readiness-and-15yr-t-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 462,104 V 124 H 466 V 168"/>
        <rect class="dd-mask" x="476" y="655" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="526" y="664" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ALLERGIC / ASTH…</text>
        <rect class="dd-mask" x="464" y="320" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="484" y="329" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CLEAR</text>
        <rect class="dd-mask" x="548" y="671" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="560" y="680" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="428" y="465" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="444" y="474" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="322" y="661" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="356" y="670" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UNRESOLVED</text>
        <rect class="dd-mask" x="498" y="703" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="548" y="712" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SOLID PLAN + RM…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Considering a Cat or Dog">
          <rect class="dd-mask" x="356" y="48" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="48" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Considering a Cat or Dog</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 1. Both Partners Test Negative">
          <rect class="dd-mask" x="348" y="168" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="348" y="168" width="228" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="356" y="174" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="376" y="183" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="462" y="207" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Both Partners Test</text>
          <text class="dd-txt-ink" x="462" y="222" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Negative</text>
          <text class="dd-txt-muted" x="462" y="240" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">for Fel d 1 / Can f 1 Specific IgE ·</text>
          <text class="dd-txt-muted" x="462" y="253" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ Spend 2h in Cat/Dog Home?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 2. High-Rise Window Mesh Installed">
          <rect class="dd-mask" x="344" y="348" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="348" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="352" y="354" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="372" y="363" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="460" y="387" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. High-Rise Window Mesh</text>
          <text class="dd-txt-ink" x="460" y="402" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Installed</text>
          <text class="dd-txt-muted" x="460" y="420" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(304 Stainless Steel &lt;= 2.5cm Grid) ·</text>
          <text class="dd-txt-muted" x="460" y="433" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ Landlord Written OK?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 3. Travel &amp; Relocation Horizon:">
          <rect class="dd-mask" x="356" y="528" width="212" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="528" width="212" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="364" y="534" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="384" y="543" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="462" y="567" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. Travel &amp; Relocation</text>
          <text class="dd-txt-ink" x="462" y="582" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Horizon:</text>
          <text class="dd-txt-muted" x="462" y="600" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Who Cares During 2-Wk Overseas</text>
          <text class="dd-txt-muted" x="462" y="613" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Trips · or Future Country Move?</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: HOLD: Never Gamble With, Green Light: Responsible Adoption">
          <rect class="dd-mask" x="216" y="756" width="224" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="216" y="756" width="224" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="328" y="782" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HOLD: Never Gamble With</text>
          <text class="dd-txt-muted" x="328" y="800" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Chronic Asthma or Forced Rehoming</text>
          <rect class="dd-mask" x="480" y="740" width="224" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="480" y="740" width="224" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="592" y="766" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Green Light: Responsible</text>
          <text class="dd-txt-ink" x="592" y="781" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Adoption</text>
          <text class="dd-txt-muted" x="592" y="799" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Shanghai Vet Prep + Puppy/Kitten</text>
          <text class="dd-txt-muted" x="592" y="812" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Vaccine SOP)</text>
        </g>
        <line class="dd-rule" x1="40" y1="860" x2="920" y2="860" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="876" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="888" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="896" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="888" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="896" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Gate 1: Hospital Allergen `IgE` Blood Test FIRST (`先去华山/五官科查过敏原，绝不先抱回家试错`)
- Roughly `10%–15%` of adults carry latent sensitization to cat salivary/sebaceous protein **`Fel d 1`** (much smaller airborne particles `2.5 μm` that stick to walls for months!) or dog dander **`Can f 1`**.
- Before adopting, **both you and your partner** should spend `2 full hours` inside a friend's multi-cat/dog apartment (not just an airy café) AND, if either of you has allergic rhinitis (`过敏性鼻炎`), run a `RMB 200` **Serum Specific IgE test (`血清特异性 IgE 猫毛/狗上皮筛查`)**. Rehoming an attached animal 3 months later breaks everyone's heart.

### Gate 2: Shanghai High-Rise Window & Balcony Mesh (`高空封窗铁律："高楼综合征"零容忍`)
- Cats do NOT have "nine lives" from the 18th floor—when a sparrow or dragonfly darts past an open Shanghai casement window (`外开窗`), feline predatory reflex overrides height perception (`坠楼骨折/内出血率极高`).
- **Before the cat crosses your threshold**: Install **`304` stainless-steel security mesh (`金刚网纱窗 / 不锈钢网格 <= 2.5 cm x 2.5 cm`, metal-locked—NEVER rely on flimsy nylon bug screens or plastic zip-ties that cats chew/claw through!)** on every openable window and balcony gap.

### Gate 3: Daily Time Physics (Cat vs. Dog Reality Check for Busy Engineers)
- **Indoor Cat (`猫`)**: Solitary territorial hunter—tolerates `9-to-7` office days well *if* enriched with vertical cat trees (`猫爬架垂直动线`), window bird-watching perches, `20 mins` evening wand-toy hunting (`逗猫棒捕猎放电 -> 喂食 -> 舔毛睡觉` natural cycle), and clean `N + 1` open large litter boxes (`猫砂盆数量 = 猫数 + 1`).
- **Dog (`狗`)**: Social pack mammal (`上海养犬管理条例` requires **Official Municipal Dog License `上海市养犬登记证` + annual rabies vaccination + leash `<= 1.5–2m` outdoors**, strictly `1 dog per household` in Shanghai, with banned breed list enforced!). Requires **`2` outdoor walks EVERY single day (`morning 30 min + evening 45 min`), `365 days/year`**, rain, `39°C` heatwave, or production outage!

---

## 2. Lethal Household Blacklist Around Cats & Dogs (`居家致命毒物一票清零清单`)

Audit your apartment room-by-room **before Day 1**:

| Poison Category | Specific Lethal Items (`绝对不能出现在有宠家庭`) | Biological Mechanism |
| :--- | :--- | :--- |
| **1. Botanical Killer #1 (`百合科植物`)** | **ALL True Lilies & Daylilies (`香水百合、水仙、郁金香、铃兰、风信子`)** — **100% BANNED IN CAT HOMES!** | Chewing one leaf, licking **2 grains of lily pollen** off fur, or drinking vase water causes **irreversible acute kidney necrosis in cats within `36–72 hours`**! |
| **2. Kitchen & Desk Poisons** | **Xylitol (`木糖醇无糖口香糖`), Dark Chocolate/Cocoa (`可可碱`), Grapes & Raisins (`葡萄/葡萄干`), Onions/Garlic/Chives (`洋葱大葱韭菜`), Macadamia nuts** | Xylitol causes catastrophic canine hypoglycemia & liver failure in `30 mins`; grapes trigger canine acute renal failure; *Allium* species lyse feline/canine red blood cells (`溶血性贫血`). |
| **3. Human OTC Painkillers (`人类感冒止痛药`)** | **Acetaminophen (`对乙酰氨基酚 / 泰诺 / 感康`) & Ibuprofen (`布洛芬`)** — Lock inside sealed drawers! | **`1/4` of a single Tylenol tablet kills an adult cat** (`高铁血红蛋白血症`—"chocolate blood" asphyxiation, because cats lack glucuronidation enzymes)! |
| **4. Essential Oils & Bug Killers** | **Tea Tree (`茶树精油`), Eucalyptus (`尤加利`), Peppermint, Pine/Phenols (`滴露含对氯间二甲苯酚 PCMX`—dilute strictly & rinse dry, or switch to pet-safe quaternary ammonium/hypochlorous acid `次氯酸`), High-conc Permethrin (`氯菊酯驱蚊液`—toxic to cats!)** | Feline liver lacks `UGT1A6`; micro-droplets from ultrasonic essential-oil diffusers settle on fur and are licked directly into the liver. |
| **5. Linear Foreign Bodies (`线性异物吞食`)** | Dental floss (`用完的带肉味牙线—必须进带盖垃圾桶!`), sewing thread, gift ribbons, hair ties (`发圈`), foam earplugs | Sawtooth intestinal plication (`肠道切割套叠穿孔`—`RMB 12,000+` emergency laparotomy!). |

---

## 3. Realistic 15-Year Shanghai TCO Math (`养宠十五年真实账本`)

| Cost Tier (`Shanghai 2026+ Prices`) | Healthy Indoor Cat (`15-Year Span`) | Medium Indoor Dog (`13–15 Year Span`) |
| :--- | :--- | :--- |
| **Year-1 Setup & Medical (`猫三联/犬四联 + 狂犬 + 绝育 + 封窗装备`)** | `RMB 4,500 – 7,500` (Spay/Neuter w/ pre-op bloodwork & gas anesthesia `呼吸麻醉绝育`: `RMB 1,200–2,500`) | `RMB 6,000 – 10,000` (incl. `上海市养犬登记证` + vaccines + spay/neuter) |
| **Monthly Consumables (`高肉主食粮/罐头 + 低尘猫砂 + 内外驱虫大宠爱/福来恩`)** | `RMB 450 – 750 / mo` (`RMB 6,500 / yr`) | `RMB 700 – 1,300 / mo` (`RMB 11,000 / yr` incl. grooming `洗澡美容` + heartworm/tick prevention) |
| **Holiday Trusted In-Home Sitting / Boarding (`春节/出国 15 天上门喂猫或寄养`)** | `RMB 1,200 – 2,000 / yr` (Cats prefer **verified in-home drop-in visits + cameras** over cage boarding stress `防应激闭尿`!) | `RMB 2,500 – 4,500 / yr` (Boutique cageless dog hotel) |
| **Lifetime Vet Reserve (`洗牙 + 10岁后慢性肾病/心脏体检与急诊基金`)** | **`RMB 25,000 – 45,000` dedicated buffer** (or Alipay/众安 Pet Medical Insurance `宠物医保 ~RMB 400–800/yr` bought while young!) | **`RMB 35,000 – 60,000` dedicated buffer** |
| **15-Year Cumulative Total (`RMB`)** | **`~RMB 135,000 – 180,000`** | **`~RMB 195,000 – 260,000`** |

---

## 4. Cross-Border Horizon: Flying a Pet Out of / Back Into China (`跨国携宠检疫时间轴`)

If you and your partner may spend extended time in **Morocco, Europe (`EU`), or North America** in the next decade, never wait until `2 weeks` before departure—international pet biosecurity runs on **multi-month serological clocks**:

1. **ISO `11784/11785` 15-Digit Microchip (`注射国际通用 15 位电子芯片`)**: Must be implanted **ON OR BEFORE** the date of the official rabies vaccination (`芯片注射日期必须早于或等于狂犬疫苗接种日`, at designated Shanghai Customs animal health clinics such as **Shenpu Pet Hospital `申普宠物医院海关指定点`**).
2. **Rabies Neutralizing Antibody Titration Test (`狂犬病血清抗体滴度检测 RNATT >= 0.5 IU/mL`)**:
   - Drawn `>= 30 days` after rabies shot and sent to an EU/WOAH-accredited reference lab (`长春军事兽医研究所` or accredited EU lab).
   - **CRITICAL LEAD TIME**: Entering the **EU** (and **returning to Mainland China quarantine-free `免隔离入境上海浦东/虹桥`!**) requires a mandatory **`3-month (90-day)` waiting period AFTER the blood-draw date** before travel (`采血日起满 3 个月方可免隔离飞欧/返华`, whereas lacking a valid accredited titer report + chip forces `30 days` of airport quarantine upon re-entering China!). *(Morocco's ONSSA likewise requires ISO microchip, valid rabies vaccination + titer/official veterinary export health certificate issued within days of departure by China Customs `海关动物卫生证书`).*
   - **Rule of Thumb**: Start cross-border pet paperwork **`5–6 full months` before any international move**!
