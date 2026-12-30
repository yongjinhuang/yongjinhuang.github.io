# First-Principles Chinese Cooking (中餐烹饪科学体系)

Cooking Chinese food well at home is not an innate artistic talent or decades-long apprenticeship secret. At its physical core, every Chinese dish is a deterministic chemical and thermodynamic pipeline governed by four measurable variables: **thermal flux**, **surface moisture**, **osmotic salinity**, and **protein denaturation time**.

Traditional Chinese recipes fail analytically minded beginners because they rely on non-deterministic heuristics—phrases like `盐少许` (a pinch of salt), `生抽适量` (soy sauce to taste), `油热下锅` (add when oil is hot), and `炒至断生` (fry until just cooked). When an experienced chef says `适量`, their brain is subconsciously computing salt-to-mass ratios and reading visual water-vapor cues. Without those calibrated sensors, a beginner guesses, causing wild variance: rubbery dry pork one night, watery grey vegetables the next, and scorched bitter garlic the third.

This curriculum replaces culinary folklore with reproducible kitchen engineering. Once you understand the underlying physics and standardize ratios to grams, milliliters, and visual temperature milestones, you can execute restaurant-caliber Chinese dishes on a standard home stove in under 25 minutes on a Tuesday evening.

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>Curriculum Architecture &amp; Learning Path</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 756" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">Curriculum Architecture &amp; Learning Path</title>
        <desc id="00-readme-0-0-desc">Architecture diagram for Curriculum Architecture &amp; Learning Path illustrating relationships across 00: First-Principles Framework Heat, Moisture, Salinity and Equipment, 01: Heat, Wok Hei, Knife and Velveting Seasoning, </desc>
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
        <path class="dd-line-muted" d="M 451,148 V 160 Q 451,168 443,168 H 362 Q 354,168 354,176 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 513,148 V 176 Q 513,184 521,184 H 608 Q 616,184 616,192 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 358,328 V 340 Q 358,348 366,348 H 435 Q 443,348 443,356 V 408" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 620,328 V 356 Q 620,364 612,364 H 525 Q 517,364 517,372 V 408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,508 V 528 H 484 V 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 358,328 V 340 Q 358,348 366,348 H 435 Q 443,348 443,356 V 408"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: 00: First-Principles Framework">
          <rect class="dd-mask" x="384" y="48" width="196" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="48" width="196" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="406" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="482" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">00: First-Principles</text>
          <text class="dd-txt-ink" x="482" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Framework</text>
          <text class="dd-txt-muted" x="482" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Heat, Moisture, Salinity and</text>
          <text class="dd-txt-muted" x="482" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Equipment</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 01: Heat, Wok Hei, Knife and Velveting, 02: Minimalist Pantry and Golde">
          <rect class="dd-mask" x="240" y="228" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="240" y="228" width="228" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="248" y="234" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="262" y="243" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="354" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">01: Heat, Wok Hei, Knife and</text>
          <text class="dd-txt-ink" x="354" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Velveting</text>
          <text class="dd-txt-muted" x="354" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Seasoning, Leidenfrost, Fiber Cuts</text>
          <text class="dd-txt-muted" x="354" y="313" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Slurry</text>
          <rect class="dd-mask" x="508" y="228" width="216" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="228" width="216" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="516" y="234" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="530" y="243" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="616" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">02: Minimalist Pantry and</text>
          <text class="dd-txt-ink" x="616" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Golden Sauces</text>
          <text class="dd-txt-muted" x="616" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ingredient Chemistry and 6 Exact</text>
          <text class="dd-txt-muted" x="616" y="313" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Bowl Ratios</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 03: 16 Homestyle Signature Dishes SOP">
          <rect class="dd-mask" x="364" y="408" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="408" width="232" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="414" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="423" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">03: 16 Homestyle Signature</text>
          <text class="dd-txt-ink" x="480" y="462" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dishes SOP</text>
          <text class="dd-txt-muted" x="480" y="480" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Exact Gram Ratios, Thermal Cues and</text>
          <text class="dd-txt-muted" x="480" y="493" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Fixes</text>
          <text class="dd-wm-accent" x="588" y="502" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 04: 25-Min Workday Pipeline and Safety">
          <rect class="dd-mask" x="364" y="572" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="572" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="578" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="587" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="611" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">04: 25-Min Workday Pipeline</text>
          <text class="dd-txt-ink" x="480" y="626" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">and Safety</text>
          <text class="dd-txt-muted" x="480" y="644" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Async Mise en Place, Freezer Prep and</text>
          <text class="dd-txt-muted" x="480" y="657" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Toxicology</text>
        </g>
        <line class="dd-rule" x1="40" y1="704" x2="920" y2="704" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="720" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="732" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="740" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="732" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="740" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="732" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="740" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Module Directory

| Module | File | Core Engineering Focus | Primary Outcome |
| :--- | :--- | :--- | :--- |
| **00** | [00-README.md](00-README.md) | Thermodynamic state variables, decoding `适量`, core hardware stack | Stop guessing; treat recipes as reproducible systems |
| **01** | [01-HEAT-WOK-HEI-KNIFE-AND-VELVETING.md](01-HEAT-WOK-HEI-KNIFE-AND-VELVETING.md) | Carbon steel seasoning (`开锅`), Leidenfrost non-stick (`热锅凉油`), fiber geometry (`横切牛羊竖切猪`), restaurant velveting (`上浆滑炒`) | Zero-stick searing on bare steel and silky-tender meat every time |
| **02** | [02-PANTRY-AND-GOLDEN-SAUCE-FORMULAS.md](02-PANTRY-AND-GOLDEN-SAUCE-FORMULAS.md) | Pantry chemistry (`生抽/老抽/蚝油/醋/豆瓣酱`), 6 exact bowl sauce formulas (`鱼香/宫保/糖醋/红烧/蒜蓉/凉拌`) | Eliminate clutter; mix foolproof sauces before turning on the stove |
| **03** | [03-SIGNATURE-HOMESTYLE-DISHES-PLAYBOOK.md](03-SIGNATURE-HOMESTYLE-DISHES-PLAYBOOK.md) | Step-by-step SOPs for 16 classic dishes across eggs, stir-fries, braises, greens, soups, and staples | Build an undefeatable repertoire of 16 zero-failure homestyle dishes |
| **04** | [04-WORKDAY-MEAL-PREP-AND-KITCHEN-WORKFLOW.md](04-WORKDAY-MEAL-PREP-AND-KITCHEN-WORKFLOW.md) | CPU-pipelined 25-min dinner workflow, freezer flat-pack prep, and fatal toxin prevention (`米酵菌酸`) | Cook 2 dishes + rice in 25 minutes safely with zero sink backlog |

---

## 1. Why Traditional Recipes Fail on Home Stoves

When you follow a short video or traditional cookbook and the result tastes flat, soggy, or tough, the root cause almost always maps to one of four unstated environmental discrepancies:

1. **Thermal Power Mismatch (BTU Bottleneck)**: A commercial Chinese restaurant wok range delivers $30\text{–}45\text{ kW}$ ($100,000\text{–}150,000\text{ BTU/hr}$). A typical residential gas burner delivers $3.5\text{–}4.5\text{ kW}$ ($12,000\text{–}15,000\text{ BTU/hr}$), and a standard induction hob delivers $2.0\text{–}2.2\text{ kW}$. Dumping $600\text{ g}$ of wet cold ingredients into a home pan collapses pan surface temperature below $100^\circ\text{C}$, turning a stir-fry (`爆炒`) into a grey boil (`水煮`).
2. **Uncontrolled Surface Water**: Water has an enormous latent heat of vaporization ($\Delta H_{\text{vap}} \approx 2,260\text{ J/g}$—more than five times the energy needed to heat liquid water from $0^\circ\text{C}$ to $100^\circ\text{C}$). Every $15\text{ mL}$ (1 tablespoon) of residual wash water clinging to leafy greens or un-blotted meat consumes $33.9\text{ kJ}$ of stove energy just to boil off, pinning surface temperature at $100^\circ\text{C}$ and blocking the Maillard browning window ($140^\circ\text{C}\text{–}165^\circ\text{C}$).
3. **Sequential Seasoning Latency**: In high-heat Chinese stir-frying, the window between optimal tenderness and overcooked toughness is 15 to 25 seconds. Reaching sequentially for soy sauce, vinegar, sugar, salt, and starch while food sits over high heat adds 45 to 60 seconds of uncontrolled thermal exposure.
4. **Salinity Drift**: Soy sauces vary from $1,100\text{ mg}$ to $1,900\text{ mg}$ of sodium per $15\text{ mL}$ tablespoon, and oyster sauce, Pixian doubanjiang (`郫县豆瓣酱`), and salted cooking wine (`加盐料酒`) all inject hidden sodium. Adding salt on top of fermented sauces without calculating total sodium overshoots human palatability thresholds.

---

## 2. The Four State Variables of Every Chinese Dish

Every culinary technique in this vault manipulates four physical state variables.

```html preview title="The Four State Variables of Every Chinese Dish"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Four State Variables of Every Chinese Dish</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Life Wellness</p>
    <h1>The Four State Variables of Every Chinese Dish</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-1-1-title 00-readme-1-1-desc">
        <title id="00-readme-1-1-title">The Four State Variables of Every Chinese Dish</title>
        <desc id="00-readme-1-1-desc">Steps diagram for 2. The Four State Variables of Every Chinese Dish illustrating relationships across Raw Ingredients Mass (g) and Geometry (mm), State 1: Moisture Gate Dry Surface or Starch Seal, State 2: Thermal Gate T</desc>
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
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="88" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="272" y="188" width="184" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="456" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="4" data-index="4" data-focal="true" x="640" y="188" width="184" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="640" y1="188" x2="824" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="640" y1="236" x2="824" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="824" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="6" data-index="6" x="1008" y="188" width="184" height="48" fill="rgba(45,49,66,0.09)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Raw Ingredients">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="180" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="180" y1="128" x2="180" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="180" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="180" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="168" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="180" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Raw Ingredients</text>
          <text class="dd-txt-muted" x="180" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Mass (g) and Geometry (mm)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: State 1: Moisture Gate">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="364" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="364" y1="128" x2="364" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="364" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="364" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="352" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="364" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">State 1: Moisture Gate</text>
          <text class="dd-txt-muted" x="364" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Dry Surface or Starch Seal</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: State 2: Thermal Gate">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="548" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="548" y1="128" x2="548" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="548" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="548" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="536" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="548" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">State 2: Thermal Gate</text>
          <text class="dd-txt-muted" x="548" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Target Oil Temp (120C to</text>
          <text class="dd-txt-muted" x="548" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">210C)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: State 3: Reaction Win…">
          <text class="dd-txt-accent" data-role="number" data-step="4" x="732" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-accent" x1="732" y1="128" x2="732" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="732" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="4" data-focal="true" cx="732" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="720" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-accent" x="732" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">State 3: Reaction Win…</text>
          <text class="dd-txt-muted" x="732" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Maillard, Volatiles and</text>
          <text class="dd-txt-muted" x="732" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Denaturation</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: State 4: Osmotic Emul…">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="916" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="916" y1="128" x2="916" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="916" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="916" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="904" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="916" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">State 4: Osmotic Emul…</text>
          <text class="dd-txt-muted" x="916" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">0.9% NaCl Target and Starch</text>
          <text class="dd-txt-muted" x="916" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Glaze</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Plated Dish">
          <text class="dd-txt-muted" data-role="number" data-step="6" x="1100" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">06</text>
          <line class="dd-line-muted" x1="1100" y1="128" x2="1100" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1100" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="6" cx="1100" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1088" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878" /></svg>
          <text class="dd-txt-ink" x="1100" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Plated Dish</text>
          <text class="dd-txt-muted" x="1100" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Residual Carryover (+3C to</text>
          <text class="dd-txt-muted" x="1100" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+5C)</text>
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

### 2.1 State Variable 1: Thermal Flux and Temperature Bands ($T$)

Heat drives two distinct classes of chemical reactions: **internal protein/starch structural changes** ($50^\circ\text{C}\text{–}95^\circ\text{C}$) and **surface flavor generation** ($140^\circ\text{C}\text{–}220^\circ\text{C}$).

| Temperature Band | Physical & Chemical Milestone | Practical Kitchen Application |
| :--- | :--- | :--- |
| **$50^\circ\text{C}\text{–}60^\circ\text{C}$** | Myosin (muscle protein) begins denaturing; collagen begins relaxing | Gentle water-velveting; rare-to-medium steak core |
| **$62^\circ\text{C}\text{–}72^\circ\text{C}$** | Egg proteins coagulate ($62^\circ\text{C}$ white, $68^\circ\text{C}$ yolk); cornstarch/potato starch gelatinizes | Silky scrambled eggs (`滑蛋`), glossy starch thickening (`勾芡`) |
| **$68^\circ\text{C}\text{–}75^\circ\text{C}$** | Actin contracts sharply in lean pork/chicken/shrimp, squeezing out intracellular water | Target pull-temperature for stir-fried pork, chicken breast, fish, and shrimp |
| **$85^\circ\text{C}\text{–}95^\circ\text{C}$** | Collagen triple-helix hydrolyzes into silky liquid gelatin over time ($45\text{–}90\text{ min}$); plant pectin softens | Pork ribs (`红烧排骨`), pork belly (`红烧肉`), clear bone soups |
| **$100^\circ\text{C}$** | Phase transition of liquid water to steam (high heat transfer via steam condensation) | Cantonese steaming (`清蒸鱼`), vegetable blanching (`焯水`) |
| **$110^\circ\text{C}\text{–}130^\circ\text{C}$** | Lipid-soluble aromatics infuse oil without scorching sugars or allicin | Frying `郫县豆瓣酱` for red oil, making golden garlic (`金蒜`), scallion oil (`葱油`) |
| **$140^\circ\text{C}\text{–}165^\circ\text{C}$** | **Maillard Reaction** peak (amino acids + reducing sugars -> hundreds of savory pyrazines/furans) | Searing beef, browning ribs, blistering green peppers (`虎皮青椒`) |
| **$170^\circ\text{C}\text{–}175^\circ\text{C}$** | Sucrose caramelization peak (`枣红色`); turns acrid and bitter above $185^\circ\text{C}$ | Red-braise sugar coloring (`炒糖色`) |
| **$190^\circ\text{C}\text{–}220^\circ\text{C}$** | Leidenfrost vapor cushion on bare steel; flash volatilization of wine/vinegar (`锅边酒/醋`) | Preheating seasoned carbon steel wok (`热锅凉油`), final high-heat wok toss |

### 2.2 State Variable 2: Surface Moisture and Water Activity ($a_w$)

Water is both a heat-transfer medium inside food and the primary enemy of browning on the outside of food.

- **When you want browning and aroma** (searing beef, pan-frying fish, blistering beans): Surface moisture must approach zero. Pat ingredients bone-dry with paper towels, limit batch mass to $\le 250\text{–}300\text{ g}$ on a home stove so evaporated steam escapes faster than it condenses, and salt vegetables *at the very end* so osmotic pressure does not draw cell water into the pan early.
- **When you want tenderness without desiccation** (lean pork loin, chicken breast, shrimp): Coat hydrated meat in a thin starch-and-oil hydrogel barrier (`上浆`). The outer starch gelatinizes instantly upon hitting $130^\circ\text{C}$ oil, trapping intracellular moisture inside while the exterior slides smoothly across the metal.

### 2.3 State Variable 3: Salinity and Umami Synergy

Human taste receptors perceive savory dishes as balanced and deeply flavorful when total sodium chloride ($\text{NaCl}$) concentration falls within **$0.8\%$ to $1.1\%$ of final cooked weight** ($0.6\%$ for light soups, $1.0\%$ for stir-fries, up to $1.2\%$ for concentrated braises eaten over plain rice).

To calculate deterministic seasoning without tasting raw meat, use the **Sodium Equivalency Rule**:

$$\text{Target Dish Salt Equivalent (g)} = \text{Total Ingredient Weight (g)} \times 0.01$$

Convert common Chinese condiments into **Salt Equivalents** before adding table salt:

| Condiment | Standard Volume | Approximate Mass | Sodium (mg) | Equivalent Table Salt ($\text{NaCl}$) |
| :--- | :--- | :--- | :--- | :--- |
| **Table Salt (`食盐`)** | `1 tsp` (level) | `5.0 g` | `1,960 mg` | **`5.0 g` (100% baseline)** |
| **Light Soy Sauce (`生抽`)** | `1 tbsp` (`15 mL`) | `17.5 g` | `1,150–1,350 mg` | **`~3.0 g` salt** |
| **Dark Soy Sauce (`老抽`)** | `1 tsp` (`5 mL`) | `6.0 g` | `400–500 mg` | **`~1.1 g` salt** |
| **Oyster Sauce (`蚝油`)** | `1 tbsp` (`15 mL`) | `19.0 g` | `650–800 mg` | **`~1.8 g` salt** |
| **Pixian Doubanjiang (`郫县豆瓣酱`)** | `1 tbsp` (minced) | `18.0 g` | `1,200–1,400 mg` | **`~3.3 g` salt** |
| **Chicken Bouillon (`鸡精`)** | `0.5 tsp` | `2.5 g` | `450–500 mg` | **`~1.2 g` salt** |

**Worked Engineering Example (`青椒肉丝`, Total Mass = $350\text{ g}$: $200\text{ g}$ pork + $150\text{ g}$ peppers):**
- Target total salt equivalent at $1.0\%$ = **$3.5\text{ g}$ salt equivalent**.
- Pork marinade uses `1 tsp` (`5 mL`) light soy sauce ($\approx 1.0\text{ g}$ salt eq) + `1 g` pinch of salt = **$2.0\text{ g}$**.
- Stir-fry bowl sauce uses `0.5 tbsp` (`7.5 mL`) light soy sauce ($\approx 1.5\text{ g}$ salt eq) + `0.5 tbsp` oyster sauce ($\approx 0.9\text{ g}$ salt eq) = **$2.4\text{ g}$** (slightly higher because ~15% sauce clings to the plate).
- Notice you need **zero extra table salt** at the end—if you blindly added `1 tsp` (`5 g`) of salt on top of the soy and oyster sauce, the dish would jump to $2.4\%$ salinity and become inedibly salty!

**Umami Synergy ($1 + 1 = 8$)**: Free **L-glutamate** (abundant in soy sauce, oyster sauce, tomatoes, fermented black beans, MSG) binds to the T1R1/T1R3 taste receptor. When paired with **5'-ribonucleotides**—specifically **inosinate (IMP)** from pork, chicken, beef, and fish, or **guanylate (GMP)** from dried shiitake mushrooms—allosteric receptor binding amplifies perceived umami intensity up to **7 to 8 times** compared to either compound alone. A tiny `1–2 g` pinch of sugar (`白糖提鲜`, below the sweetness detection threshold) further rounds sharp sodium and acidic edges without making savory dishes taste sweet.

### 2.4 State Variable 4: Thermal Diffusion and Geometry

Heat penetrates solid food via Fourier conduction, where equilibration time scales with the **square of thickness**:

$$t_{\text{cook}} \propto \frac{L^2}{\alpha}$$

where $L$ is the shortest half-thickness of the cut piece and $\alpha$ is thermal diffusivity ($\approx 1.4 \times 10^{-7}\text{ m}^2/\text{s}$ for water-rich meat and vegetables).
- Doubling the thickness of a potato sliver from $2\text{ mm}$ to $4\text{ mm}$ **quadruples** the time required for its core to cook ($4\times$).
- If one bowl contains both $1.5\text{ mm}$ slivers and $5\text{ mm}$ chunks, the thin pieces turn to mush while the thick pieces remain raw. **Consistent knife geometry matters solely because of $L^2$ physics, not visual vanity.**

---

## 3. Decoding Traditional Chinese Culinary Jargon into Engineering Specs

Use this lookup table whenever translating legacy Chinese recipes or family instructions:

| Traditional Term | Literal Meaning | Exact Engineering Specification |
| :--- | :--- | :--- |
| **`少许` (Shǎo xǔ)** | A tiny bit | **`1.0–1.5 g`** (`1/4 tsp`) for dry powders/salt/sugar; **`2.5 mL`** (`1/2 tsp`) for liquids |
| **`适量` (Shì liàng)** | Appropriate amount | Compute via **$1.0\%$ total mass salinity target** minus sodium from soy/pastes |
| **`一勺` (Yī sháo)** | One spoon | **`15 mL` (`1 tbsp`)** in modern recipes; note traditional porcelain soup spoon (`白瓷勺`) holds **`10–12 mL`** |
| **`热锅凉油` (Rè guō liáng yóu)** | Hot wok, cool oil | Heat dry bare steel wok to **$195^\circ\text{C}\text{–}210^\circ\text{C}$** (faint wisps of smoke), swirl in room-temp oil, immediately add protein before oil smokes |
| **`滑炒 / 滑油` (Huá chǎo)** | Slip-frying | Cook starch-velveted meat in generous warm oil (**$120^\circ\text{C}\text{–}140^\circ\text{C}$**, `四成热`) for 20–30s until 80% opaque, then remove |
| **`爆香 / 炝锅` (Bào xiāng)** | Explode fragrance | Fry aromatics (`葱姜蒜/干辣椒/花椒`) in **$130^\circ\text{C}\text{–}150^\circ\text{C}$** oil for 8–15s until fragrant; never brown garlic dark or it turns bitter |
| **`断生` (Duàn shēng)** | Rawness severed | Core reaches **$68^\circ\text{C}\text{–}72^\circ\text{C}$** (meat color just changes from pink to opaque; veg turns bright translucent green while retaining crisp snap) |
| **`冷水焯水` vs `沸水焯水`** | Cold vs boiling blanch | **Cold water start** for raw meat/bones (slowly expels internal blood/myoglobin before surface seals); **Boiling water start** for vegetables/tofu (locks chlorophyll and pectin fast) |
| **`烹入锅边酒/醋`** | Splash wine/vinegar on rim | Pour **`10–15 mL`** liquid in a thin arc along the scorching upper wok wall (**$>200^\circ\text{C}$**), **not** into the wet pool at the bottom, triggering flash azeotropic evaporation |
| **`勾薄芡 / 包汁芡`** | Thin / clinging starch glaze | Stir `5 g` starch + `25 mL` cold water (`1:5` slurry), pour in stages while simmering (**$>75^\circ\text{C}$**) until sauce coats ingredients with zero watery puddle on the plate |
| **`淋明油` (Lín míng yóu)** | Drizzle bright oil | Swirl `5 mL` (`1 tsp`) aromatic oil (`香油/葱油/红油`) off-heat right before plating for mirror gloss and volatile top-notes |

---

## 4. The Five Core Cooking Topologies in Chinese Home Cuisine

Instead of memorizing 500 unrelated recipes, recognize that 95% of Chinese home cooking is an instance of just five structural state machines:

| Topology | Representative Dishes | Heat Profile | Moisture Strategy | Key Success Lever |
| :--- | :--- | :--- | :--- | :--- |
| **1. Flash Stir-Fry (`生炒 / 小炒`)** | `小炒黄牛肉`, `酸辣土豆丝`, `蒜蓉油麦菜` | Maximum stove power ($190^\circ\text{C}+$) for 30–90 seconds | Bone-dry ingredients; late salting | Speed + pre-mixed bowl sauce; zero lingering |
| **2. Velvet-and-Combine (`滑炒 / 碗汁快炒`)** | `青椒肉丝`, `鱼香肉丝`, `宫保鸡丁` | Stage 1: $130^\circ\text{C}$ velvet protein -> pull; Stage 2: $180^\circ\text{C}$ aromatics + veg + combine + glaze | Starch-and-oil hydrogel locks meat juices | Two-stage cooking prevents meat from overcooking while veg softens |
| **3. Red Braise (`红烧 / 焖烧`)** | `红烧排骨`, `红烧肉`, `可乐鸡翅` | Sear -> $170^\circ\text{C}$ caramel -> $92^\circ\text{C}$ gentle covered simmer (45m) -> high-heat glaze reduction | Submerged in hot braising liquid, reduced to an oil-in-syrup emulsion at end | Cold blanch -> hot boiling water -> patience during collagen hydrolysis |
| **4. Steam Condensation (`清蒸`)** | `清蒸鲈鱼`, `蒜蓉粉丝蒸虾`, `水蒸蛋` | Strict $100^\circ\text{C}$ saturated steam, timed to the minute | Sealed vapor chamber | Boiling-water entry (`水开计时`), discard fishy condensate, finish with $190^\circ\text{C}$ sizzling oil |
| **5. Blanch-and-Dress (`白灼 / 凉拌`)** | `白灼西兰花/生菜`, `凉拌木耳黄瓜` | $100^\circ\text{C}$ salted-oil water for 30–90s (or raw crisp prep) | Drained thoroughly; dressed with concentrated emulsion | Sizzling hot oil poured over raw garlic/chili + `2:2:1` soy-vinegar-oil |

---

## 5. Minimalist High-ROI Home Kitchen Hardware Stack

You do not need 15 specialty pans, single-use gadgets, or expensive Damascus knives. A lean, high-performance Chinese kitchen requires exactly six tools:

| Equipment | Exact Specification to Buy | Approx. Cost | Why It Beats Alternatives |
| :--- | :--- | :--- | :--- |
| **1. Primary Wok** | **32 cm Hand-Hammered or Spun Carbon Steel Wok (`无涂层熟铁锅` or `氮化熟铁锅`)**, `1.2–1.5 mm` thickness, flat bottom (`14–16 cm` flat base) if on induction/flat grates, wooden helper handle + domed glass/metal lid | RMB 120 to 300 (USD 25 to 55) | Heats in 30 seconds, indestructible with metal spatulas/bones/clams, naturally non-stick once seasoned, lasts 20+ years. Avoid coated PTFE non-stick woks as your primary stir-fry pan—coatings degrade above $260^\circ\text{C}$ and peel within 12–18 months. |
| **2. Secondary Pan / Pot** | **24 cm Ceramic/PTFE Non-Stick Skillet** (strictly low/medium heat for `煎饺`, `番茄滑蛋`, breakfast eggs) + **20–22 cm Clad Stainless Steel Saucepan / Casserole** (for soups, blanching, acidic tomato/vinegar simmering) | RMB 150 to 350 (USD 30 to 60) | Protects your carbon steel wok's seasoning from prolonged boiling of acidic vinegar/tomato broths and makes zero-oil breakfast eggs effortless. |
| **3. Primary Knife** | **18–20 cm Chinese Slicing Cleaver (`桑刀 / 文武刀`, `1.8–2.2 mm` spine, 300–360 g)** in high-carbon stainless steel (e.g., 9Cr18MoV / VG10, Shibazi `十八子作` or Chopper King) + ceramic honing rod (`1000#`) | RMB 100 to 280 (USD 20 to 50) | Tall rectangular blade acts as both precision slicer (safe flat knuckle guide against the wide blade face) and bench scraper to scoop minced garlic/vegetables straight into the wok in one motion. |
| **4. Dual Cutting Boards** | **Board A (Raw Meat/Fish)**: Dishwasher-safe high-density PP or TPU board (`生食专用`). **Board B (Veg/Cooked/Fruit)**: End-grain wood (`相思木/银杏木`) or distinct-colored TPU board (`熟食果蔬专用`). | RMB 120 to 250 (USD 25 to 45) | Eliminates *Salmonella* / *Campylobacter* cross-contamination between raw poultry/pork and ready-to-eat scallions, cilantro, or cold dishes. |
| **5. Precision Scale & Spoons** | **0.1 g Precision Digital Kitchen Scale** (waterproof silicone mat, up to 3–5 kg) + **Stainless Steel Measuring Spoon Set (`15 mL tbsp` / `5 mL tsp` / `2.5 mL 1/2 tsp`)** | RMB 40 to 80 (USD 10 to 18) | Calibrates your eyes and hands during your first 20 cooks; turns every sauce formula in [02-PANTRY-AND-GOLDEN-SAUCE-FORMULAS.md](02-PANTRY-AND-GOLDEN-SAUCE-FORMULAS.md) into a 100% repeatable operation. |
| **6. Wok Spatula & Spider** | **304 Stainless Steel Rounded Wok Chuan (`圆口锅铲`)** + **16 cm Fine-Mesh Stainless Skimmer/Strainer (`漏勺`)** | RMB 35 to 70 (USD 8 to 15) | Rounded spatula curvature matches the 32 cm wok radius for rapid scooping and scraping fond; wide skimmer rescues blanched vegetables or velveted meat in 2 seconds instead of fishing piece-by-piece with chopsticks (which overcooks the last pieces). |

---

## 6. How to Progress Through This Curriculum (4-Week Ramp-Up)

Do not attempt to cook complex multi-stage banquet dishes on day one. Build muscle memory in layers:

1. **Week 1 — Calibrate Hardware & Pantry**: Season your carbon steel wok and master `热锅凉油` + `上浆` using [01-HEAT-WOK-HEI-KNIFE-AND-VELVETING.md](01-HEAT-WOK-HEI-KNIFE-AND-VELVETING.md). Audit your condiments and stock the 10-bottle minimalist pantry in [02-PANTRY-AND-GOLDEN-SAUCE-FORMULAS.md](02-PANTRY-AND-GOLDEN-SAUCE-FORMULAS.md). Cook `番茄滑蛋`, `蒜蓉油麦菜`, and `葱油拌面`.
2. **Week 2 — Master Muscle-Fiber Cuts & Bowl-Sauce Stir-Fries**: Practice slicing pork parallel/slight-bias and beef $90^\circ$ perpendicular. Pre-mix bowl sauces before turning on the burner. Execute `青椒肉丝`, `酸辣土豆丝`, `鱼香肉丝`, and `宫保鸡丁` from [03-SIGNATURE-HOMESTYLE-DISHES-PLAYBOOK.md](03-SIGNATURE-HOMESTYLE-DISHES-PLAYBOOK.md).
3. **Week 3 — Master Emulsions, Steaming & Collagen Braises**: Learn 3-stage starch thickening on `麻婆豆腐`, exact timed steaming on `清蒸鲈鱼`, and `水油法炒糖色` on `红烧排骨` / `可乐鸡翅`.
4. **Week 4 — Automate the 25-Minute Workday Pipeline**: Implement Sunday 45-minute flat-pack freezer prep and run the parallelized 25-minute `一荤一素一饭` weekday schedule + food safety protocols in [04-WORKDAY-MEAL-PREP-AND-KITCHEN-WORKFLOW.md](04-WORKDAY-MEAL-PREP-AND-KITCHEN-WORKFLOW.md).
