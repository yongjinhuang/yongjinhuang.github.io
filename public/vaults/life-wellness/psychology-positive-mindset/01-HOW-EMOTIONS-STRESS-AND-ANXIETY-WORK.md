# How the Brain Handles Stress, Anxiety, Dopamine & Burnout

## 1. The Dual-Pathway Threat Architecture: Amygdala vs. Prefrontal Cortex

When you experience sudden panic before an executive presentation, or find yourself unable to write a simple function during a layoff rumor, nothing is "broken" in your intelligence. You are experiencing a predictable hardware priority interrupt between two evolutionary subsystems with radically different latencies and design goals.

### Fast Subcortical Interrupt vs. Slow Executive Controller

1. **The Amygdala Complex (Basolateral + Central Nuclei — ~12–20 ms latency)**:
   - Designed to keep a mammal alive on the savanna. It optimizes for **zero false negatives** (mistaking a stick for a snake costs 5 kcal of adrenaline; mistaking a snake for a stick costs your life).
   - Receives raw, low-resolution sensory and associative inputs directly from the thalamus before conscious awareness forms.
   - Triggers the **Sympathetic-Adreno-Medullary (SAM)** axis (epinephrine/norepinephrine surge within seconds: heart rate up, pupils dilate, blood shunted from gut to skeletal muscle) and the slower **Hypothalamic-Pituitary-Adrenal (HPA)** axis (cortisol peak ~15–25 minutes later).

2. **The Prefrontal Cortex (dlPFC & vmPFC — ~250–500 ms latency)**:
   - Houses working memory, probabilistic reasoning, long-term simulation, nuance, impulse inhibition, and emotional down-regulation.
   - Connects back to the amygdala via inhibitory GABAergic interneurons (especially from the ventromedial PFC) to send the "all-clear" signal once context is evaluated.
   - **High metabolic fragility**: The PFC requires an exact neurochemical "Goldilocks" window of norepinephrine and dopamine (the **Yerkes-Dodson inverted-U curve**). Too little arousal = brain fog; moderate arousal = flow state; excessive catecholamine/cortisol flood = **PFC functional shutdown**.

```html preview title="Fast Subcortical Interrupt vs. Slow Executive Controller"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Fast Subcortical Interrupt vs. Slow Executive Controller</title>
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
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>Fast Subcortical Interrupt vs. Slow Executive Controller</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1204" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-how-emotions-stress-and-anxiety-w-0-title 01-how-emotions-stress-and-anxiety-w-0-desc">
        <title id="01-how-emotions-stress-and-anxiety-w-0-title">Fast Subcortical Interrupt vs. Slow Executive Controller</title>
        <desc id="01-how-emotions-stress-and-anxiety-w-0-desc">Architecture diagram for Fast Subcortical Interrupt vs. Slow Executive Controller illustrating relationships across External Stressor or Internal Ambiguous Thought, Thalamus (Sensory and Associative Router), Amygdala Fas</desc>
        <defs>
          <pattern id="01-how-emotions-stress-and-anxiety-w-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-how-emotions-stress-and-anxiety-w-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-how-emotions-stress-and-anxiety-w-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-how-emotions-stress-and-anxiety-w-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-how-emotions-stress-and-anxiety-w-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-how-emotions-stress-and-anxiety-w-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,108 V 128 H 484 V 172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-how-emotions-stress-and-anxiety-w-0-arrow)"/>
        <path class="dd-line-accent" d="M 514,232 V 244 Q 514,252 522,252 H 732 Q 740,252 740,260 V 400 Q 740,408 732,408 H 539 Q 531,408 531,416 V 484" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-how-emotions-stress-and-anxiety-w-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 446,232 V 260 Q 446,268 454,268 H 480 Q 488,268 488,276 V 312" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-how-emotions-stress-and-anxiety-w-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,544 V 556 Q 472,564 480,564 H 484 Q 492,564 492,572 V 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-how-emotions-stress-and-anxiety-w-0-arrow)"/>
        <path class="dd-line-muted" d="M 468,388 V 420 Q 468,424 472,424 H 472 Q 476,424 476,428 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-how-emotions-stress-and-anxiety-w-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,684 V 748" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-how-emotions-stress-and-anxiety-w-0-arrow)"/>
        <path class="dd-line-muted" d="M 453,816 V 828 Q 453,836 445,836 H 356 Q 348,836 348,844 V 912" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-how-emotions-stress-and-anxiety-w-0-arrow)"/>
        <path class="dd-line-muted" d="M 507,816 V 844 Q 507,852 515,852 H 635 Q 643,852 643,860 V 912" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-how-emotions-stress-and-anxiety-w-0-arrow)"/>
        <path class="dd-line-muted" d="M 573,912 V 876 Q 573,868 565,868 H 354 a 6,6 0 0,0 -12,0 H 228 Q 220,868 220,860 V 448 Q 220,440 228,440 H 413 Q 421,440 421,448 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-how-emotions-stress-and-anxiety-w-0-arrow)"/>
        <path class="dd-line-muted" d="M 608,984 V 996 Q 608,1004 600,1004 H 486 Q 478,1004 478,1012 V 1048" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-how-emotions-stress-and-anxiety-w-0-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 514,232 V 244 Q 514,252 522,252 H 732 Q 740,252 740,260 V 400 Q 740,408 732,408 H 539 Q 531,408 531,416 V 484"/>
        <rect class="dd-mask" x="579" y="259" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="627" y="268" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RAW FAST SIGNAL</text>
        <rect class="dd-mask" x="496" y="284" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="546" y="293" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HIGH-RES CONTEX…</text>
        <rect class="dd-mask" x="484" y="448" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="534" y="457" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GABAERGIC TOP-D…</text>
        <rect class="dd-mask" x="350" y="843" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="400" y="852" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES (ACUTE STRE…</text>
        <rect class="dd-mask" x="525" y="833" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="575" y="842" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (WEEKS OF OP…</text>
        <rect class="dd-mask" x="228" y="648" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="278" y="657" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEAKENS PFC BRA…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: External Stressor or">
          <rect class="dd-mask" x="388" y="48" width="184" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="388" y="48" width="184" height="60" rx="20" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">External Stressor or</text>
          <text class="dd-txt-muted" x="480" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Internal Ambiguous Thought</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Thalamus">
          <rect class="dd-mask" x="372" y="172" width="216" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="172" width="216" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="198" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Thalamus</text>
          <text class="dd-txt-muted" x="480" y="216" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Sensory and Associative Router)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Prefrontal Cortex Slow Path (~350 ms)">
          <rect class="dd-mask" x="364" y="312" width="232" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="312" width="232" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="339" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Prefrontal Cortex Slow Path</text>
          <text class="dd-txt-ink" x="480" y="354" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(~350 ms)</text>
          <text class="dd-txt-muted" x="480" y="372" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Context, Nuance, Working Memory)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Amygdala Fast Path (~15 ms)">
          <rect class="dd-mask" x="364" y="484" width="232" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="484" width="232" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="510" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Amygdala Fast Path (~15 ms)</text>
          <text class="dd-txt-muted" x="480" y="528" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Threat Detection and Alarm)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Sympathetic Surge + HPA Axis">
          <rect class="dd-mask" x="368" y="608" width="224" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="608" width="224" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="635" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sympathetic Surge + HPA</text>
          <text class="dd-txt-ink" x="480" y="650" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Axis</text>
          <text class="dd-txt-muted" x="480" y="668" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Adrenaline and Cortisol Release)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Stressor Resolved +">
          <rect class="dd-mask" x="392" y="748" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="748" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="754" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="420" y="763" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="785" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stressor Resolved +</text>
          <text class="dd-txt-muted" x="480" y="803" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Parasympathetic Recovery?</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Hippocampus + vmPFC Brake, Chronic Stress Remodeling">
          <rect class="dd-mask" x="240" y="912" width="216" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="240" y="912" width="216" height="72" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="348" y="938" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hippocampus + vmPFC Brake</text>
          <text class="dd-txt-muted" x="348" y="956" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Cortisol Cleared, Baseline</text>
          <text class="dd-txt-muted" x="348" y="969" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Restored)</text>
          <rect class="dd-mask" x="496" y="912" width="224" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="912" width="224" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="608" y="938" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Chronic Stress Remodeling</text>
          <text class="dd-txt-muted" x="608" y="956" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(PFC Dendritic Atrophy + Amygdala</text>
          <text class="dd-txt-muted" x="608" y="969" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Hypertrophy)</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Cognitive Symptoms:">
          <rect class="dd-mask" x="376" y="1048" width="204" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1048" width="204" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="1074" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cognitive Symptoms:</text>
          <text class="dd-txt-muted" x="478" y="1092" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Binary Thinking, Irritability,</text>
          <text class="dd-txt-muted" x="478" y="1105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Rumination</text>
        </g>
        <line class="dd-rule" x1="40" y1="1152" x2="920" y2="1152" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1168" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-external" x="40" y="1180" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1188" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-backend" x="160" y="1180" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="1188" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="275" y="1180" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1188" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="395" y="1180" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="1188" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### What Chronic Unresolved Stress Does to Brain Structure

Neurobiologist Robert Sapolsky and Yale researcher Amy Arnsten documented what happens when the HPA axis stays elevated for weeks or months (chronic work pressure, financial dread, relationship conflict, sleep debt):

- **Prefrontal & Hippocampal Dendritic Retraction**: Sustained high cortisol literally prunes synaptic spines in the dorsolateral PFC and hippocampus. Working memory capacity shrinks from ~4–5 chunks to 1–2 chunks; nuance disappears; you become forgetful and indecisive.
- **Basolateral Amygdala Hypertrophy**: At the exact same time, chronic cortisol *grows* new dendritic branches inside the amygdala! Your threat detector increases its gain—neutral Slack messages read like personal attacks, and minor bugs feel like career-ending disasters.
- **Shift from Goal-Directed to Habitual Circuitry**: Under chronic stress, control shifts from the flexible PFC-caudate system to the rigid sensorimotor putamen. You automatically fall back onto entrenched coping habits (late-night scrolling, comfort eating, snapping at loved ones) even when you consciously hate doing them.

> **Engineering Takeaway**: When you are chronically stressed, your brain's hardware has temporarily lowered its executive bandwidth and raised its alarm sensitivity. Trying to make irreversible life decisions in this state is like running latency benchmarks on a thermally throttled CPU. Cool the hardware first ([02-CBT-ACT-AND-STOIC-MENTAL-MODELS.md](02-CBT-ACT-AND-STOIC-MENTAL-MODELS.md)).

---

## 2. Why Uncertainty Triggers Rumination (精神内耗的底层机制)

Many high-IQ engineers handle clear emergencies remarkably well—if production crashes at 3 PM, you calmly read logs, roll back, and patch the bug. Yet an *ambiguous* situation ("Will AI replace my role in 3 years?", "Did the hiring committee like my answer?", "Should I move cities?") can trap you in 72 hours of exhausting mental spinning.

### Fear vs. Anxiety: Present Signal vs. Unbounded Search Space

- **Fear** is a response to a **clear, present, localized threat**. It mobilizes immediate directional action (fight, flee, fix). Once action executes, the loop closes.
- **Anxiety** is a response to a **diffuse, future, uncertain threat**. Because the threat has not materialized yet, no physical action can immediately resolve it.

Modern computational neuroscience models the brain as a **Bayesian predictive engine** (Karl Friston's Free Energy Principle) whose primary mandate is minimizing **prediction error** (surprise). Uncertainty represents high entropy—an unresolved `Promise` that neither resolves nor rejects.

### Why Smart Analytical Minds Ruminate Worse

When your amygdala pings the PFC with an unspecific feeling of dread (*"Something feels unsafe"*), your analytical mind treats that feeling like a compiler error and launches a background worker thread to "solve" the future:

1. Because critical variables are unknowable (macroeconomy, someone else's private thoughts), the simulation **cannot converge**.
2. To compensate for missing inputs, the amygdala injects worst-case priors (*"Assume layoff + assume 12 months unemployed + assume social ruin"*).
3. Simulated catastrophe triggers *fresh* cortisol and adrenaline in the body—your hypothalamus cannot distinguish a vividly imagined disaster from a physical one!
4. The fresh bodily adrenaline convinces your PFC: *"See? I feel terrified, so the danger must be imminent—keep simulating!"*

This closed positive-feedback loop is **rumination (精神内耗)**: 100% CPU utilization, high thermal dissipation, zero state mutation in the external world.

### The Clinical Threat Equation

Cognitive models of anxiety summarize perceived stress load with four variables:

$$\text{Anxiety Load} = \frac{\text{Perceived Probability} \times \text{Perceived Awfulness}}{\text{Perceived Coping Efficacy} + \text{External Rescue / Safety Net}}$$

Anxious minds try to reduce $\text{Anxiety Load}$ exclusively by driving $\text{Perceived Probability} \to 0$ (seeking reassurance, refreshing news, over-analyzing). Because real life never offers $0\%$ risk, reassurance-seeking always fails.

**High-resilience minds attack the other three terms**:
- Deflate **Perceived Awfulness** (*"Even if X happens, it is an inconvenience and a pivot, not the end of my life"*).
- Increase **Perceived Coping Efficacy** (*"I have learned hard stacks before; I can adapt, cut burn rate, and rebuild"*).
- **Strengthen Safety Nets** (emergency cash buffer, transferable skills, trusted relationships).

### Breaking the 4-Step Rumination Loop in Real Time

When you catch yourself running an uncomputable future simulation for more than **10 minutes**, distinguish **Productive Planning** from **Pathological Rumination** with three binary checks:

| Question | Productive Engineering Planning | Pathological Rumination (精神内耗) |
| :--- | :--- | :--- |
| **1. Does this produce a concrete calendar action within 48 hours?** | Yes (e.g., *"Update resume section B tonight at 20:00"*) | No—just replaying hypothetical humiliation or doom |
| **2. Are the inputs knowable right now?** | Yes, or gatherable via a concrete experiment | No—guessing macro markets or unexpressed thoughts of others |
| **3. How does my body feel after 15 minutes?** | Clearer, calmer, narrower problem scope | Tighter chest, more exhausted, wider catastrophic scope |

**The Scheduled Worry Window Protocol (Clinical CBT Technique)**:
If your brain refuses to drop an uncertain topic during work or at midnight, do not yell *"Stop thinking about it!"* Instead, keep a `worry-parking-lot.md` note, write one bullet summarizing the fear, and schedule a **strict 15-minute Worry & Contingency Window at 17:30 tomorrow**. Eighty percent of midnight "emergencies" look routine when inspected at 17:30 in daylight.

---

## 3. Dopamine Dynamics: Why Doomscrolling Destroys Motivation

A widespread pop-science myth claims dopamine is the "pleasure molecule." Neuroscientist Wolfram Schultz and Stanford psychiatrist Anna Lembke (*Dopamine Nation*) clarify that **dopamine is the molecule of anticipation, craving, pursuit, and reward-prediction error**—not quiet contentment.

### Tonic Baseline vs. Phasic Spikes

Your mesolimbic dopamine pathway operates on two levels simultaneously:

1. **Tonic Dopamine (The Wave Pool Water Level)**: The steady, background trickle of dopamine circulating in your synapses. **Tonic baseline determines your subjective drive, energy, focus, and willingness to exert effort.**
2. **Phasic Dopamine (The Waves)**: Rapid transient bursts above baseline triggered by novelty, unexpected rewards, social validation, sugar, nicotine, or algorithmic hooks.

### The Opponent-Process Pleasure-Pain Balance

To preserve homeostasis, the brain pairs every high-amplitude, low-effort phasic spike with an **opponent downward deflection** (mediated by dynorphin and kappa-opioid receptors, plus D2 receptor downregulation):

```html preview title="The Opponent-Process Pleasure-Pain Balance"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Opponent-Process Pleasure-Pain Balance</title>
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
      max-width: 1560px;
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
    svg { display: block; width: 100%; min-width: 1560px; }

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
    <h1>The Opponent-Process Pleasure-Pain Balance</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1560 384" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-how-emotions-stress-and-anxiety-w-1-title 01-how-emotions-stress-and-anxiety-w-1-desc">
        <title id="01-how-emotions-stress-and-anxiety-w-1-title">The Opponent-Process Pleasure-Pain Balance</title>
        <desc id="01-how-emotions-stress-and-anxiety-w-1-desc">Architecture diagram for The Opponent-Process Pleasure-Pain Balance illustrating relationships across Cheap High-Spike Input (Short Videos, Outrage Feeds, Late-Night Binging), Massive Phasic Dopamine Spike (Zero Effort R</desc>
        <defs>
          <pattern id="01-how-emotions-stress-and-anxiety-w-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-how-emotions-stress-and-anxiety-w-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-how-emotions-stress-and-anxiety-w-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-how-emotions-stress-and-anxiety-w-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-how-emotions-stress-and-anxiety-w-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-how-emotions-stress-and-anxiety-w-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 268,166 H 288 V 170 H 360" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-how-emotions-stress-and-anxiety-w-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 564,162 H 578 Q 584,162 584,168 V 168 Q 584,174 590,174 H 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-how-emotions-stress-and-anxiety-w-1-arrow)"/>
        <path class="dd-line-muted" d="M 868,158 H 880 Q 888,158 888,166 V 170 Q 888,178 896,178 H 960" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-how-emotions-stress-and-anxiety-w-1-arrow)"/>
        <path class="dd-line-muted" d="M 1184,154 H 1196 Q 1204,154 1204,162 V 169 Q 1204,177 1212,177 H 1276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-how-emotions-stress-and-anxiety-w-1-arrow)"/>
        <path class="dd-line-muted" d="M 1276,155 H 1228 Q 1220,155 1220,147 V 104 Q 1220,96 1212,96 H 32 Q 24,96 24,104 V 158 Q 24,166 32,166 H 68" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-how-emotions-stress-and-anxiety-w-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 268,166 H 288 V 170 H 360"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Cheap High-Spike Input">
          <rect class="dd-mask" x="68" y="124" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="68" y="124" width="200" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="76" y="130" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="92" y="139" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="168" y="163" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cheap High-Spike Input</text>
          <text class="dd-txt-muted" x="168" y="181" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Short Videos, Outrage Feeds,</text>
          <text class="dd-txt-muted" x="168" y="194" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Late-Night Binging)</text>
          <text class="dd-wm-accent" x="260" y="202" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Massive Phasic Dopamine Spike">
          <rect class="dd-mask" x="360" y="124" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="124" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="368" y="130" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="382" y="139" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="462" y="162" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Massive Phasic Dopamine</text>
          <text class="dd-txt-ink" x="462" y="177" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Spike</text>
          <text class="dd-txt-muted" x="462" y="195" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Zero Effort Required)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Homeostatic Counter-Push">
          <rect class="dd-mask" x="656" y="124" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="124" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="130" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="139" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="762" y="163" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Homeostatic Counter-Push</text>
          <text class="dd-txt-muted" x="762" y="181" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Dynorphin Release + Receptor</text>
          <text class="dd-txt-muted" x="762" y="194" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Downregulation)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Tonic Baseline Drops Below Normal">
          <rect class="dd-mask" x="960" y="116" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="960" y="116" width="224" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="968" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="982" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="1072" y="155" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tonic Baseline Drops Below</text>
          <text class="dd-txt-ink" x="1072" y="170" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Normal</text>
          <text class="dd-txt-muted" x="1072" y="188" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Restlessness, Brain Fog,</text>
          <text class="dd-txt-muted" x="1072" y="201" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Irritability)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Craving for Next Cheap Hit">
          <rect class="dd-mask" x="1276" y="128" width="228" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1276" y="128" width="228" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1284" y="134" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1298" y="143" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1390" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Craving for Next Cheap Hit</text>
          <text class="dd-txt-muted" x="1390" y="187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Normal Work and Life Feel Boring)</text>
        </g>
        <line class="dd-rule" x1="40" y1="332" x2="1520" y2="332" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="348" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="360" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="360" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### Why Algorithmic Short Video Is Uniquely Depleting

A 45-minute session on Douyin, TikTok, Reels, or infinite news feeds is neurochemically nothing like watching a single 2-hour film:
- It runs a **variable-ratio reinforcement schedule** (the exact slot-machine schedule B.F. Skinner proved creates the highest compulsion and resistance to extinction).
- Every 8–15 seconds forces a context switch + micro-prediction error (*boring -> hilarious -> outrage -> envy -> novelty*).
- **Zero effort precedes the spike**. Evolution wired dopamine to reward effortful foraging; receiving 200 novelty spikes while lying motionless in the dark causes steep tonic depletion afterward.
- Result: **Subclinical Anhedonia**—coding, reading a book, cooking dinner, or talking to a friend now produces too small a phasic signal to register against your downregulated receptors. Everything healthy feels "gray, tedious, and exhausting."

### Effort-First vs. Reward-First Activities

| Activity Category | Effort-to-Spike Profile | Post-Activity Tonic Baseline | Subjective Aftertaste (1 Hour Later) |
| :--- | :--- | :--- | :--- |
| **Algorithmic Short Video / Doomscrolling** | Zero effort -> Rapid jagged spikes | **Sharply depleted (-30%)** | Scattered attention, guilt, hollow restlessness |
| **Dopamine Stacking** (e.g., eating takeout + watching 2x video + checking phone during workout) | Layered artificial spikes | **Depleted (-20%)** | Numbness; inability to enjoy single-channel activities |
| **Zone 2 Run / Strength Training / Cold Water** | High upfront friction -> Gradual catecholamine rise | **Elevated for 2–4 hours (+25%)** | Calm alertness, clear head, earned satisfaction |
| **Deep Work / Cooking / Filming & Editing** | Moderate setup friction -> Flow state | **Sustained healthy baseline (+15%)** | Quiet pride, mental coherence, better sleep |

---

## 4. The 14-Day Dopamine & Reward Sensitivity Reset Protocol

When normal life feels dull and your attention span has fragmented to 30 seconds, willpower lectures fail. Run this structured 14-day neurochemical recalibration:

### Days 1–3: Friction Installation & Withdrawal Stabilization
- **Physical separation**: Charge your phone outside the bedroom every night; buy a cheap dedicated alarm clock or use a smartwatch alarm.
- **Grayscale + App Offloading**: Delete or log out of short-video and infinite-feed apps on your phone (if needed for creator research, restrict strictly to desktop browser during a fixed 30-minute afternoon window).
- **Expect the Days 1–3 Trough**: Restlessness, boredom, and phantom pocket-checking peak in the first 72 hours as dynorphin clears. Label it accurately: *"This discomfort is my D2 receptors upregulating."*

### Days 4–10: Single-Channel Living (De-Stacking)
- **Eliminate Dopamine Stacking**: When eating a meal, just eat and taste the food (no phone). When walking for 15 minutes, leave earbuds out at least once a day so your default mode network (DMN) can process buffered thoughts. When lifting weights, avoid scrolling social feeds between sets.
- **Enforce Effort-Before-Reward Ordering**: Morning light -> Hydration -> 60–90 minutes of deep technical/creative work *before* checking messages, news, or entertainment.

### Days 11–14: Re-Sensitization & Sustainable Guardrails
- **Boredom Micro-Reps**: Stand in an elevator or coffee line for 3 minutes without pulling out your phone. Rebuilding tolerance for unstimulated silence restores creative insight and patience.
- **Scheduled High-Quality Leisure**: Replace passive 2-hour midnight scrolling with intentional, bounded enjoyment (watching a great cinema film start-to-finish, cooking a proper meal, playing a sport, shooting street footage).

### Diurnal Neurochemical Timing: Aligning Work & Rest With Cortisol/Adenosine

Many software engineers accidentally manufacture artificial anxiety every afternoon and midnight by fighting their endogenous neurochemical clock:

| Time Window | Healthy Endogenous Profile | Common Engineer Sabotage | High-Resilience Protocol |
| :--- | :--- | :--- | :--- |
| **07:00–09:00** | **Cortisol Awakening Response (CAR)** naturally peaks (+50%) to mobilize focus | Immediate bed-scrolling + drinking coffee on empty stomach before adenosine clears | 10 min outdoor daylight + water first; delay first caffeine **60–90 min** post-wake to prevent 3 PM crash |
| **09:30–12:30** | Peak prefrontal dopamine + norepinephrine bandwidth | Burning peak hours on low-value Slack triage and status meetings | Guard for hardest architecture, coding, interview prep, or hard decisions |
| **14:00–16:00** | Natural post-prandial circadian dip | Chugging 2nd/3rd espresso ($t_{1/2} \approx 5\text{–}7\text{ hours}$), wrecking nocturnal deep sleep | 15-min outdoor walk, NSDR (Non-Sleep Deep Rest), or mechanical low-stakes tasks; **hard caffeine cutoff at 13:30** |
| **22:00–24:00** | Melatonin rises; **PFC executive brake powers down**; limbic sensitivity stays raw | Doomscrolling news, checking work email, auditing life failures in bed | Treat post-22:00 anxious thoughts as **untrusted corrupted telemetry**; dim warm lights, read fiction or rest |

---

## 5. Differential Diagnosis: Tiredness vs. Burnout vs. Anxiety vs. Depression

At 32, misdiagnosing your internal state leads to the **exact wrong intervention**—for example, forcing an exhausted, burned-out nervous system into brutal "discipline challenges," or letting clinical depression deepen through total social isolation.

Use this clinical-functional comparison matrix to identify what is actually happening:

| Diagnostic Axis | Ordinary Physical/Mental Tiredness | Occupational Burnout (WHO ICD-11) | Generalized Anxiety / Hyperarousal | Clinical Depression (MDD Spectrum) |
| :--- | :--- | :--- | :--- | :--- |
| **Core Phenomenology** | Heavy eyelids, slow cognition, muscles/brain want rest, mood remains intact | **3 Pillars**: Energy exhaustion + **Cynicism/detachment** toward work + Feeling ineffective | Wired-and-tired; muscle tension; racing "what-if" thoughts; dread of future errors | **Pervasive anhedonia** (inability to feel pleasure anywhere), emptiness, hopelessness, heavy leaden limbs |
| **Domain Scope** | Global but transient | **Context-specific at first** (flare-ups Sunday night / opening laptop; relief on non-work hobbies) | Triggered by uncertainty across work, finances, health, or approval | **Global across all domains**—even favorite foods, hobbies, and loved ones feel flat or burdensome |
| **Response to a 4-Day Unplugged Vacation** | **80–100% restored** after 2–3 nights of deep sleep | Temporary relief during trip, followed by **immediate dread/nausea** Sunday evening | Mind brings the worry to the beach; checks email secretly; cannot relax | Vacation feels grey and exhausting; guilt about "not enjoying this nice trip" |
| **Typical Sleep Disruption** | Falls asleep fast, sleeps deeply when given time | Unrefreshing sleep; revenge bedtime procrastination (staying up late for "my own time") | **Sleep-onset insomnia** (racing mind takes 60+ min to fall asleep) or 3 AM cortisol jolts | **Early-morning awakening** (e.g., 4 AM with heavy dread) OR hypersomnia (10–12 hrs yet still exhausted) |
| **Internal Inner Voice** | *"I need a good night's sleep."* | *"What's the point? Nobody cares, management is broken, I have nothing left to give."* | *"If I miss a detail, everything will collapse. I have to prepare for every scenario."* | *"I am a burden. Nothing will ever get better. Everything takes impossible effort."* |
| **Correct Primary Intervention** | Sleep banking (8–9h), hydration, 1–2 low-load days | **Workload & boundary redesign**, autonomy restoration, detaching self-worth from job, true deload weeks | Somatic down-regulation, CBT/ACT defusion, reducing caffeine/news, tolerable exposure ([02-CBT-ACT-AND-STOIC-MENTAL-MODELS.md](02-CBT-ACT-AND-STOIC-MENTAL-MODELS.md)) | **Professional evaluation (therapy / medical)** + tiny **Behavioral Activation** (sunlight, 10-min walk, human contact) |
| **Mistake That Makes It Worse** | Masking sleep debt with 400mg late-afternoon caffeine | Taking a 2-day break and returning to the *exact same* 70-hour boundaryless environment | Seeking constant reassurance or avoiding every anxiety-provoking task (shrinks world) | Isolating in a dark bedroom waiting to "feel motivated" before moving or speaking to anyone |

---

## 6. Biological Confounders & Red-Flag Escalation Thresholds

Before concluding that persistent low mood, brain fog, or anxiety is purely psychological, an engineer checks hardware telemetry. Several common physiological conditions in 30-something desk workers mimic psychiatric burnout or depression almost identically:

### Medical Lab & Sleep Checkpoints to Rule Out
1. **Thyroid Panel (`TSH`, `Free T3`, `Free T4`)**: Hypothyroidism causes profound fatigue, low mood, cold intolerance, and cognitive slowing; hyperthyroidism causes racing heart and panic-like anxiety.
2. **Vitamin D (`25-OH Vitamin D`)**: Indoor software engineers frequently test below `20 ng/mL` (severe deficiency), strongly correlated with seasonal low mood, immune dysfunction, and fatigue.
3. **Iron Storage (`Serum Ferritin` + `CBC`) & `Vitamin B12`**: Suboptimal ferritin or B12 impairs dopamine/serotonin synthesis and oxygen transport long before frank anemia appears.
4. **Obstructive Sleep Apnea (OSA) / Upper Airway Resistance**: Even lean East Asian men (due to craniofacial airway geometry) can experience nocturnal micro-arousals that destroy deep slow-wave and REM sleep, leaving morning cortisol sky-high. Warning signs: snoring, dry mouth on waking, morning headaches, unrefreshing 8-hour sleep.

### Objective Thresholds for Seeking Professional Support

Self-directed mental models in this vault are powerful preventative and mild-to-moderate tools—they are **not** substitutes for clinical care when neurochemistry or trauma crosses clinical thresholds. Book a licensed psychotherapist (CBT/ACT-trained) or physician promptly if **any** of the following hold true:

- **The 2-Week Functional Rule**: Persistent depressed mood, complete loss of interest/pleasure (anhedonia), or uncontrollable daily panic/anxiety lasting **more than 14 consecutive days** despite basic sleep recovery.
- **Impaired Core Functioning**: Inability to work, eat normally (unintended weight loss/gain >5%), maintain basic hygiene, or leave home.
- **Panic Attacks or Somatic Chest Symptoms**: Recurrent sudden surges of terror, chest tightness, shortness of breath, or dizziness (rule out cardiac/medical causes first, then treat panic loop clinically—CBT for panic has >80% efficacy).
- **Compulsive Numbing**: Relying daily on alcohol, sedatives, gambling, or destructive behaviors to fall asleep or numb emotional pain.
- **Self-Harm or Hopelessness Ideation**: Any thoughts that life is not worth living or wishing not to wake up—treat this as a **Severity-0 medical emergency**, contact a trusted person and clinical crisis/medical professional immediately, never try to "tough it out" solo.

---

## Next Step in the Curriculum

Now that you understand the hardware mechanics of stress, rumination, and dopamine, proceed to **[02-CBT-ACT-AND-STOIC-MENTAL-MODELS.md](02-CBT-ACT-AND-STOIC-MENTAL-MODELS.md)** to learn concrete 60-second to 10-minute protocols for interrupting panic, debugging distorted thoughts, and regaining calm agency on difficult days.
