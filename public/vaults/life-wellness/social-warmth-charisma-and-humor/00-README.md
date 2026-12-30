# Authentic Social Magnetism for Introverted Engineers

## 1. Why Technical Competence Hits a Relational Ceiling in Your 30s

For the first decade of an engineering career, life rewards **solo precision**: writing clean systems, debugging gnarly edge cases, and passing objective technical bars. Because those environments score correctness over warmth, many thoughtful engineers quietly absorb two false beliefs about charisma:

1. **The Extrovert Myth**: Believing that charismatic people are loud, fast-talking performers who dominate dinner tables and work a 50-person room effortlessly.
2. **The Slickness Myth**: Equating social skill with performative flattery, fake enthusiasm, or transactional networking (*油腻客套 / 场面话*)—and rejecting social growth altogether in the name of "being authentic."

In your thirties, that mental model quietly becomes a bottleneck. Whether you are leading cross-functional engineering initiatives, dating with intention, traveling across cultures, or trying to build a rich life outside work, **trying to look impressive creates distance, whereas making others feel genuinely seen and lighter creates effortless magnetism.**

Stanford and Harvard behavioral research (Olivia Fox Cabane, Amy Cuddy, Susan Fiske) demonstrates that **authentic charisma has zero correlation with volume or extroversion**. Instead, it is the product of three learnable signals:

$$\text{Authentic Magnetism} = \text{Unrushed Presence} \times (\text{Warmth} + \text{Competence})$$

Notice the multiplication sign: if **Presence** is zero (checking your phone mid-sentence or rehearsing your next smart remark inside your head), both warmth and competence collapse to zero. And inside the parentheses, **Warmth** and **Competence** are not weighted equally in sequence.

---

## 2. The Harvard Warmth-First Model (Amy Cuddy & Susan Fiske)

Across dozens of cultures studied in the **Stereotype Content Model** (Susan Fiske, Amy Cuddy, Peter Glick), every human brain subconsciously evaluates a new person on two evolutionary survival axes—always in strict priority order:

1. **Axis 1 — Warmth ("What are this person's intentions toward me?")**: Are they safe, benevolent, trustworthy, and genuinely glad I am here? Evolutionarily, knowing whether a stranger intends help or harm matters *before* knowing whether they can build a fire. Warmth accounts for roughly **80% of initial interpersonal trust**.
2. **Axis 2 — Competence ("Can this person enact those intentions?")**: Do they possess skill, agency, composure, and follow-through? Competence acts as a **force multiplier** *after* warmth is established.

Engineers routinely invert this order. When nervous at a gathering, dinner, or new team kickoff, we lead with **Competence Armor**—dropping credentials, correcting imprecise facts, or keeping a guarded analytical face so nobody thinks we are naive. Instead of winning respect, leading with competence before warmth triggers defensive guardedness.

```html preview title="The Harvard Warmth-First Model"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Harvard Warmth-First Model</title>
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
      max-width: 1160px;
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
    svg { display: block; width: 100%; min-width: 1160px; }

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
    <h1>The Harvard Warmth-First Model</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1160 724" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">The Harvard Warmth-First Model</title>
        <desc id="00-readme-0-0-desc">Architecture diagram for 2. The Harvard Warmth-First Model (Amy Cuddy &amp; Susan Fiske illustrating relationships across First 30 Seconds of Any Interaction Subconscious Nervous-System Scan, Gate 1: Warmth Signal Are your i Key terms: pedantry, at emotional arm's length.</desc>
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
        <path class="dd-line-accent" d="M 580,132 V 149 Q 580,152 577,152 H 577 Q 574,152 574,155 V 196" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 545,280 V 292 Q 545,300 537,300 H 460 Q 452,300 452,308 V 360" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 611,280 V 308 Q 611,316 619,316 H 700 Q 708,316 708,324 V 360" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 418,428 V 440 Q 418,448 410,448 H 184 Q 176,448 176,456 V 540" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 486,428 V 456 Q 486,464 478,464 H 452 Q 444,464 444,472 V 540" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 674,428 V 472 Q 674,480 682,480 H 708 Q 716,480 716,488 V 540" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 742,428 V 488 Q 742,496 750,496 H 976 Q 984,496 984,504 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 580,132 V 149 Q 580,152 577,152 H 577 Q 574,152 574,155 V 196"/>
        <rect class="dd-mask" x="448" y="307" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="498" y="316" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EYE WARMTH, REL…</text>
        <rect class="dd-mask" x="610" y="297" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="660" y="306" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GUARDED FACE, P…</text>
        <rect class="dd-mask" x="247" y="455" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="297" y="464" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CALM CLARITY AN…</text>
        <rect class="dd-mask" x="452" y="496" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="502" y="505" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SUBMISSIVE SELF…</text>
        <rect class="dd-mask" x="724" y="504" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="774" y="513" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SHARP INTELLECT…</text>
        <rect class="dd-mask" x="815" y="477" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="863" y="486" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOW AGENCY AND…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: First 30 Seconds of Any Interaction">
          <rect class="dd-mask" x="472" y="48" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="48" width="216" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="480" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="494" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="580" y="86" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">First 30 Seconds of Any</text>
          <text class="dd-txt-ink" x="580" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Interaction</text>
          <text class="dd-txt-muted" x="580" y="119" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Subconscious Nervous-System Scan</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Gate 1: Warmth Signal">
          <rect class="dd-mask" x="472" y="196" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="472" y="196" width="212" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="480" y="202" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="496" y="211" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="578" y="235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Gate 1: Warmth Signal</text>
          <text class="dd-txt-muted" x="578" y="253" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Are your intentions benevolent,</text>
          <text class="dd-txt-muted" x="578" y="266" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">curious, and safe?</text>
          <text class="dd-wm-accent" x="676" y="274" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Gate 2: Competence Signal, Gate 2: Competence Signal">
          <rect class="dd-mask" x="344" y="360" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="360" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="352" y="366" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="366" y="375" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="452" y="397" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Gate 2: Competence Signal</text>
          <text class="dd-txt-muted" x="452" y="415" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Evaluated under safety)</text>
          <rect class="dd-mask" x="600" y="360" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="600" y="360" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="608" y="366" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="622" y="375" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="708" y="397" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Gate 2: Competence Signal</text>
          <text class="dd-txt-muted" x="708" y="415" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Evaluated under threat)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Warm + Competent: Magnetic Trust, Warm + Low Competence: Benign Pity, C">
          <rect class="dd-mask" x="64" y="540" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="540" width="224" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="72" y="546" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="86" y="555" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="176" y="579" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Warm + Competent: Magnetic</text>
          <text class="dd-txt-ink" x="176" y="594" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Trust</text>
          <text class="dd-txt-muted" x="176" y="612" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Respected ally, sought-after</text>
          <text class="dd-txt-muted" x="176" y="625" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">friend, natural leader</text>
          <rect class="dd-mask" x="328" y="540" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="540" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="336" y="546" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="350" y="555" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="444" y="579" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Warm + Low Competence:</text>
          <text class="dd-txt-ink" x="444" y="594" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Benign Pity</text>
          <text class="dd-txt-muted" x="444" y="612" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Liked superficially, rarely trusted</text>
          <text class="dd-txt-muted" x="444" y="625" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with weight</text>
          <rect class="dd-mask" x="600" y="540" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="600" y="540" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="608" y="546" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="622" y="555" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="716" y="579" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cold + Competent: Defensive</text>
          <text class="dd-txt-ink" x="716" y="594" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Envy</text>
          <text class="dd-txt-muted" x="716" y="612" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Respected on paper, kept at emotional</text>
          <text class="dd-txt-muted" x="716" y="625" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">arm&#x27;s length</text>
          <rect class="dd-mask" x="872" y="548" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="872" y="548" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="880" y="554" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="894" y="563" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="984" y="586" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cold + Low Competence:</text>
          <text class="dd-txt-ink" x="984" y="601" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Disengagement</text>
          <text class="dd-txt-muted" x="984" y="619" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Actively avoided in work and life</text>
        </g>
        <line class="dd-rule" x1="40" y1="672" x2="1120" y2="672" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="688" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="700" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="708" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="700" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="708" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Distinguishing Grounded Magnetism from Common Counterfeits

Warmth does *not* mean spineless people-pleasing (*讨好型人格*). People-pleasing comes from anxiety ("Please approve of me"); authentic warmth comes from inner abundance ("I am secure in myself, so I have full bandwidth to enjoy who you are").

| Dimension | Cold Competence ("Impressive Shield") | Anxious People-Pleasing ("Nice Guy") | Grounded Warmth + Competence |
| :--- | :--- | :--- | :--- |
| **Internal Motive** | *"Don't look foolish; prove I'm smart."* | *"Don't upset anyone; earn approval."* | *"Make this person feel seen while staying myself."* |
| **Nonverbal Baseline** | Crossed arms, blank "debug face," clipped tone | Over-nodding, nervous laughter, rushed speech | Soft eyes, Duchenne smile, slow breathing, open torso |
| **Conversational Reflex** | Corrects details; pivots back to own expertise | Agrees with everything; hides real opinions | Listens for emotion underneath facts; shares real views kindly |
| **Boundaries** | Rigid, dismissive, or aloof | Porous; says yes then stews in silent resentment | Warm tone + clear, guilt-free "no" when needed |
| **Emotional Aftertaste** | *"Smart guy, exhausting or intimidating to talk to."* | *"Polite enough, hard to remember or deeply respect."* | *"I always leave conversations with him feeling lighter and sharper."* |

---

## 3. The "Emotional Aftertaste" Principle (如沐春风的底层逻辑)

In Chinese culture, the highest compliment for a person's presence is **如沐春风**—feeling as if bathed in an unforced spring breeze. Neurobiologically, humans regulate each other's autonomic nervous systems through vocal prosody, micro-expressions, and attentional quality (**limbic resonance**). People rarely remember the cleverness of your third point at dinner; they vividly remember how they felt *about themselves* while talking with you.

Three low-effort habits create an extraordinary emotional aftertaste without requiring a single extroverted performance trick:

1. **Full-Bandwidth Micro-Presence**: Turning your torso and feet toward the speaker, putting your phone completely away (not merely face-down on the table—research shows a visible phone on the table measurably degrades perceived empathy), and pausing 1.5 seconds after they finish speaking before replying. In an attention-starved era, 5 minutes of undivided presence feels rare and magnetic.
2. **Subtracting Conversational Friction (不扫兴 / 不抬杠)**: Notice the engineer reflex to run a code review on casual human speech. If a friend excitedly says, *"Kyoto in autumn was magical—every single street felt 1,000 years old!"*, the friction-adding engineer says, *"Well, technically most of central Kyoto was rebuilt after the Onin War."* The high-warmth engineer smiles and asks, *"Which corner stayed in your memory most vividly?"* Protect people's joy unless factual accuracy actually carries real-world stakes.
3. **Generous Status Elevation**: Instead of competing for the spotlight, spotlight others effortlessly—*"Wait, Ling actually built a home espresso rig from scratch, ask her how she dialed it in"* or giving credit by name when someone is not in the room. Only secure people elevate others freely; therefore, elevating others is the fastest subconscious signal of high status and high warmth simultaneously.

### Somatic Micro-Calibration: Fixing "Resting Debug Face"

Many deep-thinking engineers spend 8 hours a day frowning slightly at monitors in intense concentration. Without realizing it, they carry that exact brow furrow and flat vocal monotone into elevators, coffee lines, and dinner tables—broadcasting unintended coldness. Use these four somatic adjustments before walking into any room:

| Channel | Cold / Guarded Default | Warm + Grounded Calibration | Why It Works Biologically |
| :--- | :--- | :--- | :--- |
| **Eyes & Brow** | Narrowed focus, tight glabella ("debugging frown") | **Soften the outer corners of the eyes** (*Duchenne crinkle*) by picturing greeting an old friend | Activates orbicularis oculi muscles that humans instinctively read as genuine goodwill |
| **Greeting Cadence** | Instant jump to agenda (*"So about that ticket..."*) | **Half-second pause + warm recognition smile** when eyes first meet ("The Delayed Smile") | A smile that blooms *after* seeing *them* feels personal rather than pasted on for everyone |
| **Vocal Prosody** | Flat, clipped, rushed, rising pitch at sentence ends | **Lower breath into diaphragm; slow pace by 15%**; let declarative sentences land gently downward | Signals parasympathetic calm (competence) while resonant chest tone signals safety (warmth) |
| **Torso & Hands** | Crossed arms, hands stuffed deep in pockets, angled toward exit | **Uncrossed torso, visible relaxed hands**, feet pointed toward the conversation circle | Visible hands and open sternum are ancient mammalian non-threat cues |

### Cross-Cultural Warmth Nuances (East Asia vs. Western Contexts)

- **Chinese / East Asian Contexts**: Warmth is heavily communicated through **anticipatory consideration** (*体贴 / 周到*)—noticing someone's empty teacup before they ask, saving the best seat away from the AC draft, remembering dietary restrictions quietly, and avoiding putting anyone on the spot publicly. Overly loud verbal effusion from a near-stranger can read as insincere (*客套*).
- **North American / European Contexts**: Silence or understated reserve is more easily misread as disinterest or aloofness. Warmth requires **explicit verbalization**—smiling at eye contact, voicing enthusiasm aloud (*"It was genuinely great talking with you tonight"*), and asking direct open questions early ([01-DEEP-LISTENING-AND-CONVERSATION-FLOW.md](01-DEEP-LISTENING-AND-CONVERSATION-FLOW.md)).
- **The Universal Bridge**: Across both worlds, **relaxed attentiveness + unhurried voice + remembering small personal details** translates at 100% fidelity without ever feeling fake.

---

## 4. Social Battery Engineering for Introverted Builders

Introversion is not a social defect to "cure"; it is a neurobiological difference in **cortical arousal and sensory bandwidth**. Crowded rooms with competing conversations, loud background bass, and rapid surface-level small talk flood an introvert's working memory with unprocessed noise. Conversely, introverts possess natural superpowers in **1-on-1 depth, observational wit, thoughtful hosting, and loyal long-term friendship**—provided they manage their battery deliberately.

### The Introvert's Social ROI & Energy Portfolio

| Social Format | Battery Drain / Hour | Connection Depth | Optimal Protocol for an Introverted Engineer |
| :--- | :--- | :--- | :--- |
| **30+ Person Loud Mixer / Banquet** | Very High (85–100%) | Very Low | Cap attendance at 60–90 minutes; arrive early before noise peaks; anchor on 2 meaningful 1-on-1 chats, then exit warmly ([01-DEEP-LISTENING-AND-CONVERSATION-FLOW.md](01-DEEP-LISTENING-AND-CONVERSATION-FLOW.md)) |
| **8–12 Person Long-Table Dinner** | Moderate–High (65%) | Low–Moderate | Sit near a corner or mid-edge so you converse with 2–3 neighbors rather than shouting across 10 people |
| **4-Person Meal or Coffee** | Low–Moderate (35%) | Very High | **Golden group size**: supports single-thread shared storytelling where everyone speaks and listens deeply |
| **Side-by-Side Activity (Walk, Hike, Cooking, Board Game)** | Low (20%) | High | Shared physical focus removes continuous eye-contact pressure and lets deeper topics emerge organically ([03-HOSTING-GRATITUDE-AND-ADULT-FRIENDSHIPS.md](03-HOSTING-GRATITUDE-AND-ADULT-FRIENDSHIPS.md)) |
| **1-on-1 Tea / Walk with Close Friend** | Net Restorative | Maximum | Treat as co-regulated nervous-system recovery; schedule at least once every 1–2 weeks |

### Four Rules of Social Battery Hygiene

- **Pre-Allocate the Exit Time Up Front**: Saying *"I'd love to swing by from 7:00 to 8:30—I have an early morning run tomorrow"* removes internal trapped-feeling dread and lets you bring 100% warm energy for those 90 minutes.
- **Give Yourself a Functional Micro-Role**: At parties where standing idle feels awkward, help pour tea/wine, slice fruit, or introduce two guests who share an interest. Having a useful role calms self-consciousness immediately ([03-HOSTING-GRATITUDE-AND-ADULT-FRIENDSHIPS.md](03-HOSTING-GRATITUDE-AND-ADULT-FRIENDSHIPS.md)).
- **Avoid Back-to-Back High-Drain Windows**: Never stack a 4-hour Friday team offsite dinner directly before an all-day Saturday group outing without a quiet morning recovery buffer.
- **Never Confuse Solitude Restoration with Chronic Avoidance**: Taking Sunday afternoon alone after a Saturday dinner is healthy recharging; canceling four invitations in a row to scroll alone in bed is isolation masquerading as introversion.

---

## 5. Curriculum Map & Learning Path

Use the visual map below to navigate directly to the social skill you want to sharpen this week, or read sequentially from `01` to `03` as a complete playbook.

```html preview title="Curriculum Map & Learning Path"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Curriculum Map &amp; Learning Path</title>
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
      max-width: 1460px;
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
    svg { display: block; width: 100%; min-width: 1460px; }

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
    <h1>Curriculum Map &amp; Learning Path</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1460 512" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-1-1-title 00-readme-1-1-desc">
        <title id="00-readme-1-1-title">Curriculum Map &amp; Learning Path</title>
        <desc id="00-readme-1-1-desc">Architecture diagram for 5. Curriculum Map &amp; Learning Path illustrating relationships across 00: Warmth + Competence and Introvert Battery, 01: Deep Listening and Effortless Conversation Flow, 02: Playful Wit, 90s Storie</desc>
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
        <path class="dd-line-accent" d="M 252,82 H 264 Q 272,82 272,90 V 336 Q 272,344 280,344 H 568 Q 576,344 576,336 V 183 Q 576,175 584,175 H 656" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 852,186 H 868 Q 872,186 872,182 V 182 Q 872,178 876,178 H 944" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1124,190 H 1136 Q 1144,190 1144,182 V 178 Q 1144,170 1152,170 H 1216" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 240,182 H 280 Q 288,182 288,190 V 352 Q 288,360 296,360 H 584 Q 592,360 592,352 V 205 Q 592,197 600,197 H 656" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 240,290 H 266 a 6,6 0 0,1 12,0 H 296 Q 304,290 304,298 V 368 Q 304,376 312,376 H 880 Q 888,376 888,368 V 210 Q 888,202 896,202 H 944" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 556,186 H 570 a 6,6 0 0,1 12,0 H 600 Q 608,186 608,194 V 384 Q 608,392 616,392 H 1152 Q 1160,392 1160,384 V 202 Q 1160,194 1168,194 H 1216" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 252,82 H 264 Q 272,82 272,90 V 336 Q 272,344 280,344 H 568 Q 576,344 576,336 V 183 Q 576,175 584,175 H 656"/>
        <rect class="dd-mask" x="422" y="341" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="440" y="350" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">READ</text>
        <rect class="dd-mask" x="578" y="357" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="596" y="366" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">READ</text>
        <rect class="dd-mask" x="866" y="373" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="884" y="382" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">READ</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 00: Warmth + Competence, Stuck in dry Q and A, Stories feel flat or">
          <rect class="dd-mask" x="48" y="48" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="48" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="150" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">00: Warmth + Competence</text>
          <text class="dd-txt-muted" x="150" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Introvert Battery</text>
          <rect class="dd-mask" x="60" y="152" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="60" y="152" width="180" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="68" y="158" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="82" y="167" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="150" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stuck in dry Q and A</text>
          <text class="dd-txt-muted" x="150" y="207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or awkward small talk?</text>
          <rect class="dd-mask" x="56" y="256" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="56" y="256" width="184" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="64" y="262" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="78" y="271" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="148" y="293" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stories feel flat or</text>
          <text class="dd-txt-muted" x="148" y="311" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">unsure how to joke warmly?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Friend circle shrinking">
          <rect class="dd-mask" x="352" y="152" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="152" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="360" y="158" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="374" y="167" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="454" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Friend circle shrinking</text>
          <text class="dd-txt-muted" x="454" y="207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">in your 30s?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 01: Deep Listening and">
          <rect class="dd-mask" x="656" y="148" width="196" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="656" y="148" width="196" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="664" y="154" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="680" y="163" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="754" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">01: Deep Listening and</text>
          <text class="dd-txt-muted" x="754" y="207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Effortless Conversation Flow</text>
          <text class="dd-wm-accent" x="844" y="218" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 02: Playful Wit, 90s Stories">
          <rect class="dd-mask" x="944" y="144" width="180" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="944" y="144" width="180" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="952" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="966" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1034" y="182" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">02: Playful Wit, 90s</text>
          <text class="dd-txt-ink" x="1034" y="197" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stories</text>
          <text class="dd-txt-muted" x="1034" y="215" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Genuine Compliments</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 03: Gracious Hosting, Toasts">
          <rect class="dd-mask" x="1216" y="144" width="188" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1216" y="144" width="188" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1224" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1238" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1310" y="182" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">03: Gracious Hosting,</text>
          <text class="dd-txt-ink" x="1310" y="197" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Toasts</text>
          <text class="dd-txt-muted" x="1310" y="215" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and 30s Adult Friendships</text>
        </g>
        <line class="dd-rule" x1="40" y1="460" x2="1420" y2="460" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="476" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="488" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="496" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="488" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="496" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Complete Folder Index

1. **[00-README.md](00-README.md) — Authentic Social Magnetism for Introverted Engineers (This Guide)**
   - Harvard Warmth-First model, distinguishing grounded warmth from people-pleasing, creating a light emotional aftertaste (*如沐春风*), and managing an introvert's social battery.
2. **[01-DEEP-LISTENING-AND-CONVERSATION-FLOW.md](01-DEEP-LISTENING-AND-CONVERSATION-FLOW.md) — The Art of Deep Listening & Effortless Conversation**
   - Escaping "interview-mode" interrogation and conversational narcissism; Loop-Listening; upgrading dry fact questions to Second-Level Feeling & Meaning questions; graceful group entry/exit scripts; and a lightweight system for remembering names and life details.
3. **[02-HUMOR-STORYTELLING-AND-PLAYFUL-WIT.md](02-HUMOR-STORYTELLING-AND-PLAYFUL-WIT.md) — Everyday Humor, Storytelling & Warm Presence Across Cultures**
   - Why playful self-deprecation (*适度自嘲*) and observational callbacks build instant cross-cultural warmth while sarcasm erodes safety; the **90-Second Dinner Story** arc (`Hook -> Concrete Sensory Moment -> Human Vulnerability -> Crisp Landing`); and delivering specific, zero-creepiness compliments.
4. **[03-HOSTING-GRATITUDE-AND-ADULT-FRIENDSHIPS.md](03-HOSTING-GRATITUDE-AND-ADULT-FRIENDSHIPS.md) — Hosting Graciously, Expressing Gratitude & Building High-Character Adult Friendships in Your 30s**
   - Low-stress blueprint for hosting 4–6 friends over dinner, coffee, or games; the 45-second toast structure; replacing silent East Asian stoicism with explicit appreciation; and maintaining 3–5 lifelong friendships across cities and decades.

---

## 6. Real-World Scenarios: Upgrading Cold Competence to Magnetic Warmth

Seeing concrete side-by-side upgrades makes the Harvard Warmth + Competence balance tangible in daily engineering and personal life:

### Scenario 1: Pushing Back in an Architecture or Design Review
- **Cold Competence**: *"This caching design won't scale past 10k RPS. You missed cache-stampede locking on line 42."* (Technically accurate; triggers ego defense in front of peers.)
- **Submissive Nice**: *"Looks totally fine to me, whatever you think is best!"* (Warmth without competence; ships an outage.)
- **Warmth + Competence**: *"The separation between read and write paths here is super clean. One edge case let's stress-test together: if a hot key expires at 10k RPS, how do we want to guard against a stampede—request coalescing or jittered TTLs?"*

### Scenario 2: Meeting a Friend's Partner or Non-Tech Guest at Dinner
- **Cold Competence**: Spending 25 minutes talking shop about distributed consensus and company stock refreshers with your fellow engineer while the non-tech partner checks their phone silently.
- **Warmth + Competence**: Catching the drift within 90 seconds, smiling warmly toward the non-tech guest, and bridging: *"Okay, we're officially banning database talk for the rest of dinner—Jia, Wei mentioned you curate art exhibitions, what's the coolest project you've worked on this year?"* ([01-DEEP-LISTENING-AND-CONVERSATION-FLOW.md](01-DEEP-LISTENING-AND-CONVERSATION-FLOW.md))

### Scenario 3: Running 7 Minutes Late to Coffee or Dinner
- **Low-Warmth Defensiveness**: *"Sorry, Line 2 was delayed and traffic was crazy."* (Centers excuses; shifts focus onto yourself.)
- **Over-Apologetic Panic**: Apologizing six times throughout the first 20 minutes, forcing your friend to comfort *you*.
- **Warmth + Competence**: Texting 15 minutes *before* the meeting time with an exact ETA, then upon arriving, smiling warmly and flipping the focus to gratitude: *"Thank you for your patience waiting—really glad to see you! Did you already spot what looks good on the menu?"* (Gratitude for someone's patience leaves a far warmer emotional aftertaste than repetitive guilt.)

### Scenario 4: Receiving Unexpected Help from a Service Worker or Colleague
- **Default Autopilot**: Quick nod without looking up from your phone: *"Thanks."*
- **Grounded Magnetism**: Pausing 2 seconds, making genuine eye contact, using a specific observation: *"Thank you for tracking down that adapter right before closing—you genuinely saved my morning presentation tomorrow."* ([02-HUMOR-STORYTELLING-AND-PLAYFUL-WIT.md](02-HUMOR-STORYTELLING-AND-PLAYFUL-WIT.md))

---

## 7. Four Engineer Anti-Patterns to Retire Permanently

1. **Unsolicited Debugging of Feelings**: When a friend or partner vents about an exhausting week, jumping within 12 seconds into *"Here are the three things you should tell your manager"* makes them feel unheard and subtly lectured. Always ask inwardly (or aloud): *"Does this moment call for resonance first, or troubleshooting?"* Ninety percent of the time, resonance comes first ([01-DEEP-LISTENING-AND-CONVERSATION-FLOW.md](01-DEEP-LISTENING-AND-CONVERSATION-FLOW.md)).
2. **Irony Poisoning & Cynical Detachment**: Using dry sarcasm or acting perpetually unimpressed to protect yourself from looking earnest. Cynicism looks clever at 21 and emotionally stunted at 32. Sincere enthusiasm about good food, craft, nature, or other people's wins is deeply attractive in adults.
3. **Keeping Warm Thoughts Locked in RAM**: Thinking *"I really admire how calm Sam stayed during that outage"* or *"That dinner Alex cooked meant a lot to me"*—and never saying a word aloud. Unspoken gratitude has zero relational surface area ([03-HOSTING-GRATITUDE-AND-ADULT-FRIENDSHIPS.md](03-HOSTING-GRATITUDE-AND-ADULT-FRIENDSHIPS.md)).
4. **Waiting Passively to Be Invited**: Assuming adult friendships will self-assemble the way college dorm friendships did. After 30, the person who sends the concrete message (*"Grabbing pour-over Saturday at 10:30 AM near Xuhui / SOMA—want to join?"*) becomes the gravitational center of a high-quality circle.

---

## 8. Quick-Start Self-Audit & Evidence-Based Shelf

Rate yourself honestly from `1` (rarely true) to `5` (natural habit), and pick **one** target module to practice over the next 14 days:

| Dimension | Behavioral Indicator | Score (`1–5`) | Primary Module |
| :--- | :--- | :--- | :--- |
| **1. First-60s Warmth** | My default Resting Face, posture, and greeting signal relaxed gladness rather than guarded evaluation. | `___ / 5` | [00-README.md](00-README.md) |
| **2. Deep Listening** | People open up to me easily because I follow emotional threads instead of firing rapid checklist questions. | `___ / 5` | [01-DEEP-LISTENING-AND-CONVERSATION-FLOW.md](01-DEEP-LISTENING-AND-CONVERSATION-FLOW.md) |
| **3. Playful Lightness** | I can laugh warmly at my own foibles and tell a vivid 90-second story without rambling into technical weeds. | `___ / 5` | [02-HUMOR-STORYTELLING-AND-PLAYFUL-WIT.md](02-HUMOR-STORYTELLING-AND-PLAYFUL-WIT.md) |
| **4. Explicit Warmth** | When I admire or appreciate someone, I voice a specific, sincere compliment or thank-you within 24 hours. | `___ / 5` | [02-HUMOR-STORYTELLING-AND-PLAYFUL-WIT.md](02-HUMOR-STORYTELLING-AND-PLAYFUL-WIT.md) & [03-HOSTING-GRATITUDE-AND-ADULT-FRIENDSHIPS.md](03-HOSTING-GRATITUDE-AND-ADULT-FRIENDSHIPS.md) |
| **5. Relational Initiative** | I proactively initiate small gatherings or check-ins with my core 3–5 friends every month. | `___ / 5` | [03-HOSTING-GRATITUDE-AND-ADULT-FRIENDSHIPS.md](03-HOSTING-GRATITUDE-AND-ADULT-FRIENDSHIPS.md) |

### Copy-Pasteable Weekly Social Battery & Warmth Check-In

Drop this 2-minute reflection into your Sunday review note:

```markdown
## Weekly Relational & Social Battery Check — YYYY-MM-DD
- **Current Social Battery (1-10) & Recovery Needed**:
- **Most Energizing Conversation This Week (Who & Why)**:
- **One Unspoken Appreciation I Will Send Right Now (30s text)**:
- **One Low-Friction Coffee / Meal / Walk to Initiate Next Week**:
- **Habit Focus for Next 7 Days (Presence / Loop-Listening / Story / Hosting)**:
```

### The 60-Second Doorway Reset (Before Entering Any Room or Call)

Whenever you transition straight from deep coding into a dinner, date, or team social, run this four-step state switch before opening the door:

1. **Phone Away**: Silence notifications and slide the phone into a jacket or bag pocket—never enter holding it in your hand.
2. **Exhale Twice as Long as You Inhale**: Drop your shoulders away from your ears and unclench your jaw to clear residual debugging tension.
3. **Flip the Spotlight Outward**: Replace the anxious internal question (*"How am I coming across?"*) with a curious external mission (*"Who in this room has an interesting story tonight, and how can I make two people feel glad they came?"*).
4. **Warmth First**: Greet the first person you see—including the barista, host, or security guard—with unhurried eye contact and genuine warmth. How you treat people who offer you zero career leverage is your truest baseline of character.

### High-Signal Reading Shelf

1. **Amy Cuddy** — *Presence* & Harvard Stereotype Content papers with **Susan Fiske** (empirical mechanics of Warmth + Competence).
2. **Olivia Fox Cabane** — *The Charisma Myth* (practical breakdown of presence, warmth, and power for analytical professionals).
3. **David Brooks** — *How to Know a Person* (the art of seeing others deeply and asking questions that illuminate).
4. **Dale Carnegie** — *How to Win Friends and Influence People* (timeless when practiced from genuine curiosity rather than salesmanship).
5. **Marisa G. Franco** — *Platonic: How the Science of Attachment Can Help You Make—and Keep—Friends* (evidence-based adult friendship architecture).
