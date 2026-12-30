# Chapter 1: Computer Architecture -- How CPUs Actually Work

Every line of code you write eventually becomes a sequence of electrical signals racing through
billions of transistors etched onto a sliver of silicon. Before you can write fast code -- code
that squeezes every ounce of performance from modern hardware -- you need to understand what
happens between pressing "Enter" and seeing a result on screen. This chapter builds that
understanding from the ground up.

We assume zero prior knowledge of hardware. By the end, you will understand the execution model
of a modern CPU well enough to reason about why one piece of code runs 100x faster than another
that produces the identical output.

---

## 1. Von Neumann Architecture

### 1.1 The Big Idea

In 1945, John von Neumann described a computer architecture where **instructions and data share
the same memory**. This single idea shapes virtually every general-purpose computer built since.
Before von Neumann, computers like ENIAC were "programmed" by physically rewiring cables. The
stored-program concept meant you could change what the computer does simply by changing what is
in memory.

A von Neumann machine has four core components:

```html preview title="1 The Big Idea"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 The Big Idea</title>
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
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>1 The Big Idea</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 872" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-computer-architecture-0-0-title 01-computer-architecture-0-0-desc">
        <title id="01-computer-architecture-0-0-title">1 The Big Idea</title>
        <desc id="01-computer-architecture-0-0-desc">Architecture diagram for 1.1 The Big Idea illustrating relationships across Control Unit (CU) Fetches instructions, decodes opcodes, sequences pipeline, Arithmetic Logic Unit (ALU / FPU) Integer math, bitwise ops, compar</desc>
        <defs>
          <pattern id="01-computer-architecture-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-computer-architecture-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-computer-architecture-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-computer-architecture-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-computer-architecture-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-computer-architecture-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="220" y="48" width="504" height="756" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="232" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="298" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">VON NEUMANN ARCHITECT…</text>
        <path class="dd-line-muted" d="M 364,160 V 188 Q 364,196 372,196 H 464 Q 472,196 472,204 V 280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-computer-architecture-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 476,380 V 408 Q 476,416 468,416 H 445 Q 437,416 437,424 V 500" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-computer-architecture-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 596,152 V 204 Q 596,212 604,212 H 736 Q 744,212 744,220 V 424 Q 744,432 736,432 H 515 Q 507,432 507,440 V 500" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-computer-architecture-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 441,584 V 612 Q 441,620 433,620 H 356 Q 348,620 348,628 V 712" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-computer-architecture-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 511,584 V 628 Q 511,636 519,636 H 602 Q 610,636 610,644 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-computer-architecture-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 476,380 V 408 Q 476,416 468,416 H 445 Q 437,416 437,424 V 500"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Control Unit (CU), Register File">
          <rect class="dd-mask" x="264" y="76" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="264" y="76" width="200" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="272" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="286" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="364" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Control Unit (CU)</text>
          <text class="dd-txt-muted" x="364" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Fetches instructions, decodes</text>
          <text class="dd-txt-muted" x="364" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">opcodes, sequences pipeline</text>
          <rect class="dd-mask" x="516" y="84" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="84" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="524" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="538" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="596" y="121" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Register File</text>
          <text class="dd-txt-muted" x="596" y="139" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">R0..R15, SP, PC, FLAGS</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Arithmetic Logic Unit (ALU / FPU)">
          <rect class="dd-mask" x="360" y="280" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="360" y="280" width="224" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="368" y="286" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="386" y="295" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="472" y="319" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Arithmetic Logic Unit (ALU</text>
          <text class="dd-txt-ink" x="472" y="334" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">/ FPU)</text>
          <text class="dd-txt-muted" x="472" y="352" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Integer math, bitwise ops,</text>
          <text class="dd-txt-muted" x="472" y="365" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">comparisons, floating-point</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: System Bus">
          <rect class="dd-mask" x="360" y="500" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="360" y="500" width="224" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="368" y="506" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="386" y="515" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="472" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">System Bus</text>
          <text class="dd-txt-muted" x="472" y="557" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Data Bus + Address Bus + Control</text>
          <text class="dd-txt-muted" x="472" y="570" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Bus)</text>
          <text class="dd-wm-accent" x="576" y="578" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Unified Memory (RAM), I/O Subsystem">
          <rect class="dd-mask" x="236" y="712" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="236" y="712" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="244" y="718" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="258" y="727" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="348" y="749" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Unified Memory (RAM)</text>
          <text class="dd-txt-muted" x="348" y="767" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Instructions &amp; Data live together</text>
          <rect class="dd-mask" x="512" y="704" width="196" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="512" y="704" width="196" height="84" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="520" y="710" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="534" y="719" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="610" y="743" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">I/O Subsystem</text>
          <text class="dd-txt-muted" x="610" y="761" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Disk, Network, GPU, Display,</text>
          <text class="dd-txt-muted" x="610" y="774" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Peripherals</text>
        </g>
        <line class="dd-rule" x1="40" y1="820" x2="920" y2="820" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="836" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="848" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="856" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="848" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="856" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="848" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="856" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="385" y="848" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="856" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

### 1.2 Component-by-Component Breakdown

**Control Unit (CU):**
The "conductor" of the CPU orchestra. It reads the next instruction from memory (using the
Program Counter register), figures out what that instruction means (decoding), and tells every
other component what to do. It does not perform computation itself.

**Arithmetic Logic Unit (ALU):**
The workhorse that performs all computation. It takes two inputs, performs an operation, and
produces an output plus status flags (was the result zero? negative? did it overflow?). Modern
CPUs have multiple ALUs that can work in parallel.

**Registers:**
Tiny, ultra-fast storage locations inside the CPU. A typical x86-64 CPU has 16 general-purpose
registers (RAX, RBX, RCX, RDX, RSI, RDI, RSP, RBP, R8-R15), each holding 64 bits. Accessing
a register takes ~0.3 nanoseconds -- roughly 100x faster than accessing L1 cache and 300x
faster than main memory.

**Memory (RAM):**
The main storage for both instructions and data. Capacities are measured in gigabytes (GB).
Access time is ~100 nanoseconds -- an eternity in CPU time. This gap between CPU speed and
memory speed is called the "memory wall" and is the #1 performance bottleneck in modern
computing.

**Buses:**
The "highways" connecting components. The address bus specifies _where_ to read/write, the
data bus carries _what_ to read/write, and the control bus carries signals like "read" or
"write." Bus width determines how much data can move per cycle.

### 1.3 The Fetch-Decode-Execute Cycle

Every CPU runs an infinite loop:

```html preview title="3 The Fetch-Decode-Execute Cycle"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>3 The Fetch-Decode-Execute Cycle</title>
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
      max-width: 1248px;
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
    svg { display: block; width: 100%; min-width: 1248px; }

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
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>3 The Fetch-Decode-Execute Cycle</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1248 384" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-computer-architecture-1-1-title 01-computer-architecture-1-1-desc">
        <title id="01-computer-architecture-1-1-title">3 The Fetch-Decode-Execute Cycle</title>
        <desc id="01-computer-architecture-1-1-desc">Architecture diagram for 1.3 The Fetch-Decode-Execute Cycle illustrating relationships across 1. FETCH Read instruction at PC, advance PC, 2. DECODE Parse opcode + source/dest operands, 3. EXECUTE Perform ALU / Memory op</desc>
        <defs>
          <pattern id="01-computer-architecture-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-computer-architecture-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-computer-architecture-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-computer-architecture-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-computer-architecture-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-computer-architecture-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 292,166 H 312 V 170 H 384" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-computer-architecture-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 580,162 H 594 Q 600,162 600,168 V 168 Q 600,174 606,174 H 672" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-computer-architecture-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 888,158 H 900 Q 908,158 908,166 V 170 Q 908,178 916,178 H 980" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-computer-architecture-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 980,154 H 932 Q 924,154 924,146 V 112 Q 924,104 916,104 H 32 Q 24,104 24,112 V 158 Q 24,166 32,166 H 68" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-computer-architecture-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 292,166 H 312 V 170 H 384"/>
        <rect class="dd-mask" x="434" y="85" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="474" y="94" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REPEAT CYCLE</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 1. FETCH">
          <rect class="dd-mask" x="68" y="124" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="68" y="124" width="224" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="76" y="130" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="92" y="139" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="180" y="163" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. FETCH</text>
          <text class="dd-txt-muted" x="180" y="181" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Read instruction at PC, · advance</text>
          <text class="dd-txt-muted" x="180" y="194" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PC</text>
          <text class="dd-wm-accent" x="284" y="202" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 2. DECODE">
          <rect class="dd-mask" x="384" y="124" width="196" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="124" width="196" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="130" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="406" y="139" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="482" y="163" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. DECODE</text>
          <text class="dd-txt-muted" x="482" y="181" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Parse opcode + · source/dest</text>
          <text class="dd-txt-muted" x="482" y="194" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">operands</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 3. EXECUTE">
          <rect class="dd-mask" x="672" y="132" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="672" y="132" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="680" y="138" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="694" y="147" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="780" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. EXECUTE</text>
          <text class="dd-txt-muted" x="780" y="187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Perform ALU / Memory · operation</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 4. WRITE BACK">
          <rect class="dd-mask" x="980" y="124" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="980" y="124" width="212" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="988" y="130" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1006" y="139" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="1086" y="163" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4. WRITE BACK</text>
          <text class="dd-txt-muted" x="1086" y="181" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Store result into · destination</text>
          <text class="dd-txt-muted" x="1086" y="194" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">register</text>
        </g>
        <line class="dd-rule" x1="40" y1="332" x2="1208" y2="332" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="348" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="360" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="360" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="360" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

**A concrete example -- adding two numbers in memory:**

Suppose memory looks like this:

```
Address  |  Contents
---------|--------------------
0x1000   |  ADD R1, [0x2000], [0x2004]    <-- instruction
...
0x2000   |  42                             <-- first number
0x2004   |  58                             <-- second number
```

Step by step:

1. **FETCH**: PC = 0x1000. CPU reads the ADD instruction from memory.
2. **DECODE**: CPU recognizes ADD opcode. It needs values from addresses 0x2000 and 0x2004.
3. **EXECUTE**: CPU reads 42 and 58 from memory, sends to ALU. ALU computes 42 + 58 = 100.
4. **WRITE BACK**: Result 100 is stored in register R1. PC advances to next instruction.

### 1.4 The Von Neumann Bottleneck

Because instructions and data share the same memory bus, the CPU cannot fetch an instruction
and load/store data at the same time. This creates a traffic jam called the **von Neumann
bottleneck**. Modern CPUs mitigate this with:

- **Harvard-style split caches**: Separate L1 instruction cache and L1 data cache
- **Prefetching**: Predicting future memory accesses and loading data early
- **Deep pipelines**: Overlapping multiple instructions at different stages
- **Multiple memory channels**: More lanes on the highway

```
    VON NEUMANN BOTTLENECK: One bus, two purposes

    +--------+                   +-----------+
    |  CPU   |<====== BUS =====>|  MEMORY   |
    |        |   Instructions   |           |
    |        |   AND data must  | Instruc-  |
    |        |   share this     | tions &   |
    |        |   single path    | Data      |
    +--------+                   +-----------+

    MODERN MITIGATION: Split L1 cache (Modified Harvard)

    +--------+   +----------+   +-----------+
    |  CPU   |<->| L1-I $   |<--|           |
    |        |   | (instrs) |   |  UNIFIED  |
    |        |   +----------+   |  L2/L3    |<-->  MAIN
    |        |   +----------+   |  CACHE    |      MEMORY
    |        |<->| L1-D $   |<--|           |
    |        |   | (data)   |   |           |
    +--------+   +----------+   +-----------+
```

> **Key Takeaway**
> The von Neumann architecture is simple but creates a fundamental bottleneck: the CPU can
> process data far faster than memory can deliver it. Every optimization technique in this
> chapter -- caching, pipelining, prefetching, out-of-order execution -- exists to hide or
> reduce this memory latency gap.

---

## 2. Instruction Pipeline

### 2.1 Why Pipeline?

Without pipelining, the CPU must finish one instruction completely before starting the next.
If each instruction takes 5 stages and each stage takes 1 clock cycle, a single instruction
takes 5 cycles. Processing 1000 instructions takes 5000 cycles.

With pipelining, the CPU works like an assembly line: while instruction N is in the Execute
stage, instruction N+1 is being Decoded, and instruction N+2 is being Fetched. After the
pipeline is full, one instruction completes every cycle. Those 1000 instructions now take
only ~1004 cycles (5 to fill + 999 more completions).

### 2.2 The Classic 5-Stage Pipeline

```
    THE CLASSIC 5-STAGE RISC PIPELINE
    ==================================

    Stage:    IF        ID        EX       MEM       WB
              (Fetch)   (Decode)  (Exec)   (Memory)  (Write
                                                      Back)

    Cycle 1:  [Instr 1]
    Cycle 2:  [Instr 2] [Instr 1]
    Cycle 3:  [Instr 3] [Instr 2] [Instr 1]
    Cycle 4:  [Instr 4] [Instr 3] [Instr 2] [Instr 1]
    Cycle 5:  [Instr 5] [Instr 4] [Instr 3] [Instr 2] [Instr 1] <-- pipeline full
    Cycle 6:  [Instr 6] [Instr 5] [Instr 4] [Instr 3] [Instr 2]
    Cycle 7:  [Instr 7] [Instr 6] [Instr 5] [Instr 4] [Instr 3]
    ...

    After the pipeline fills (cycle 5), ONE instruction completes EVERY cycle.

    Throughput improvement: 5x (for a 5-stage pipeline)
```

**Stage Details:**

| Stage              | Abbreviation | What Happens                                                       |
| ------------------ | ------------ | ------------------------------------------------------------------ |
| Instruction Fetch  | IF           | Read instruction from I-cache at address in PC. Increment PC.      |
| Instruction Decode | ID           | Decode opcode. Read source registers from register file.           |
| Execute            | EX           | ALU performs the operation (add, subtract, compare, address calc). |
| Memory Access      | MEM          | Load: read data from D-cache. Store: write data to D-cache.        |
| Write Back         | WB           | Write result back to destination register.                         |

### 2.3 Pipeline Hazards

Pipelines do not always flow smoothly. Three types of problems -- called **hazards** -- can
force the pipeline to stall (insert "bubbles") or flush (throw away work).

#### 2.3.1 Data Hazards (Read-After-Write)

When an instruction needs a result that has not yet been written back:

```
    DATA HAZARD: Read-After-Write (RAW)
    ====================================

    Instruction 1:   ADD  R1, R2, R3      ; R1 = R2 + R3
    Instruction 2:   SUB  R4, R1, R5      ; R4 = R1 - R5  (needs R1!)

    Pipeline view (NO forwarding):

              IF    ID    EX    MEM   WB
    ADD R1:   [IF]  [ID]  [EX]  [MEM] [WB]  <-- R1 written here (cycle 5)
    SUB R4:         [IF]  [ID]  ????         <-- needs R1 in cycle 3!
                                ^
                                |
                           STALL: R1 not ready yet
                           Must insert 2 bubble cycles

    With FORWARDING (data bypassing):

              IF    ID    EX    MEM   WB
    ADD R1:   [IF]  [ID]  [EX]  [MEM] [WB]
    SUB R4:         [IF]  [ID]  [EX]  [MEM] [WB]
                                 ^
                                 |
                    Result forwarded directly from ADD's EX
                    output to SUB's EX input -- NO stall!
```

**Forwarding (bypassing)** adds extra wiring that routes results from one stage's output
directly to another stage's input, skipping the write-back and read stages. This eliminates
most data hazards.

**Load-use hazard** -- one case forwarding cannot fully solve:

```
    LOAD-USE HAZARD (requires 1-cycle stall even with forwarding)
    ==============================================================

    LDR  R1, [R2]       ; R1 = Memory[R2]  (result available after MEM)
    ADD  R3, R1, R4     ; R3 = R1 + R4     (needs R1 in EX stage)

              IF    ID    EX    MEM   WB
    LDR R1:   [IF]  [ID]  [EX]  [MEM] [WB]
    ADD R3:         [IF]  [ID]  STALL [EX]  [MEM] [WB]
                                  ^
                                  |
                    Data not available until end of MEM stage
                    Must stall 1 cycle, then forward from MEM
```

The compiler can help by reordering instructions to fill that 1-cycle "load delay slot" with
a useful instruction that does not depend on the loaded value.

#### 2.3.2 Control Hazards (Branches)

When the CPU encounters a branch (if/else, loop, function call), it does not know the next
instruction address until the branch condition is evaluated:

```
    CONTROL HAZARD: Branch causes pipeline flush
    =============================================

    100:  CMP  R1, R2          ; compare R1 and R2
    104:  BEQ  target          ; branch to 'target' if equal
    108:  ADD  R3, R4, R5      ; next sequential instruction
    10C:  SUB  R6, R7, R8
    ...
    200:  target: MUL R9, R10, R11

              IF     ID     EX     MEM    WB
    CMP:      [IF]   [ID]   [EX]   [MEM]  [WB]
    BEQ:             [IF]   [ID]   [EX]         <-- branch resolved here
    ADD:                    [IF]   [FLUSH]       <-- wrong path! discard
    SUB:                           [FLUSH]       <-- wrong path! discard
    MUL (target):                  [IF]   [ID]   [EX]  ...

    Branch penalty: 2 wasted cycles (fetched wrong instructions)
    In a 20-stage pipeline: penalty can be 15+ cycles!
```

Solutions:

- **Branch prediction**: Guess which way the branch goes (see Section 5)
- **Delayed branching**: Fill the delay slot with a useful instruction (MIPS approach)
- **Predicated execution**: Execute both paths, discard wrong one (ARM conditional execution)

#### 2.3.3 Structural Hazards

When two instructions need the same hardware unit at the same time:

```
    STRUCTURAL HAZARD
    =================

    Example: Single-ported memory (can do only 1 access per cycle)

    Instruction 1 is in MEM stage (loading data from memory)
    Instruction 4 is in IF stage  (fetching instruction from memory)
    Both need memory access in the same cycle!

              IF    ID    EX    MEM   WB
    Instr 1:                    [MEM]        <-- accessing memory
    Instr 4:  [IF]                           <-- also needs memory!
              ^                   ^
              |                   |
              +---- CONFLICT -----+

    Solution: Separate instruction cache and data cache (Modified Harvard)
              Multiple execution units (integer ALU, FP ALU, load/store unit)
```

### 2.4 Pipeline Depth in Modern CPUs

Modern CPUs use much deeper pipelines than the classic 5 stages:

```
    PIPELINE DEPTH EVOLUTION
    ========================

    Processor            Year    Pipeline Stages
    -----------------------------------------------
    MIPS R2000           1985          5
    Intel Pentium        1993          5
    Intel Pentium III    1999         10
    Intel Pentium 4      2000         20
    Intel Pentium 4 (Prescott) 2004   31  <-- too deep! misprediction costly
    Intel Core (Conroe)  2006         14
    Intel Skylake        2015         14-19
    Apple M1             2020         ~16
    AMD Zen 4            2022         ~19
```

Deeper pipelines allow higher clock speeds (each stage does less work, so it completes
faster) but increase the penalty for mispredictions and stalls. Modern designs settle on
14-20 stages as a sweet spot.

> **Key Takeaway**
> Pipelining is the single most important technique for CPU throughput. A 5-stage pipeline
> can achieve up to 5x speedup over unpipelined execution. But pipeline hazards -- data
> dependencies, branches, and resource conflicts -- are real performance killers that the
> CPU must constantly work around. Understanding these hazards explains why seemingly
> innocent code changes can have dramatic performance effects.

---

## 3. Superscalar and Out-of-Order Execution

### 3.1 Superscalar: Multiple Instructions Per Cycle

A pipelined CPU still processes at most one instruction per clock cycle per pipeline. A
**superscalar** CPU has multiple execution units and can issue _several_ instructions per
cycle, achieving an Instructions Per Cycle (IPC) greater than 1.

```
    SCALAR vs. SUPERSCALAR EXECUTION
    =================================

    SCALAR (1 instruction/cycle):

    Cycle:    1     2     3     4     5     6     7     8
    Pipe A:  [I1]  [I2]  [I3]  [I4]  [I5]  [I6]  [I7]  [I8]

    8 instructions in 8 cycles  -->  IPC = 1.0

    SUPERSCALAR (4-wide):

    Cycle:    1         2         3         4
    Pipe A:  [I1]      [I5]
    Pipe B:  [I2]      [I6]
    Pipe C:  [I3]      [I7]
    Pipe D:  [I4]      [I8]

    8 instructions in 2 cycles  -->  IPC = 4.0 (theoretical max)
    Real-world IPC: 2-6 for modern CPUs (limited by dependencies)
```

**Modern CPU execution width:**

| CPU                          | Issue Width       | Peak IPC |
| ---------------------------- | ----------------- | -------- |
| Intel Skylake                | 4 micro-ops/cycle | ~4       |
| Intel Golden Cove (12th gen) | 6 micro-ops/cycle | ~6       |
| AMD Zen 4                    | 6 micro-ops/cycle | ~6       |
| Apple M1 (Firestorm)         | 8 micro-ops/cycle | ~8       |
| Apple M3 (Performance)       | 9 micro-ops/cycle | ~9       |

### 3.2 In-Order vs. Out-of-Order Execution

In-order CPUs execute instructions in the exact sequence the programmer wrote them. If
instruction 3 is stalled waiting for data, instructions 4, 5, 6... all wait too, even if
they are independent and could execute immediately.

Out-of-order (OoO) CPUs detect which instructions are independent and execute them as soon
as their inputs are ready, regardless of program order. This dramatically increases IPC.

```
    IN-ORDER vs. OUT-OF-ORDER EXECUTION
    =====================================

    Program:
        I1:  LOAD  R1, [addr1]      ; cache miss! ~100 cycles
        I2:  ADD   R2, R1, R3       ; depends on I1
        I3:  MUL   R4, R5, R6       ; independent of I1, I2
        I4:  ADD   R7, R5, R8       ; independent of I1, I2
        I5:  SUB   R9, R4, R7       ; depends on I3, I4

    IN-ORDER:
    Cycle 1:     I1 starts (cache miss, stalls ~100 cycles)
    Cycle 2-100: STALL STALL STALL... waiting for I1
    Cycle 101:   I2 executes (R1 now available)
    Cycle 102:   I3 executes
    Cycle 103:   I4 executes
    Cycle 104:   I5 executes
    Total: ~104 cycles

    OUT-OF-ORDER:
    Cycle 1:     I1 starts (cache miss)
    Cycle 2:     I3 executes (independent! why wait?)
    Cycle 3:     I4 executes (also independent!)
    ...
    Cycle 100:   I1 completes (data arrives from memory)
    Cycle 101:   I2 executes (R1 now ready)
    Cycle 102:   I5 executes (R4, R7 already ready)
    Total: ~102 cycles  (I3, I4 executed "for free" during the stall)
```

### 3.3 The Out-of-Order Engine: How It Works

The OoO execution engine is one of the most complex pieces of hardware ever built. Here is
a simplified view of its major components:

```html preview title="The Out-of-Order (OoO) CPU Execution Engine"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Out-of-Order (OoO) CPU Execution Engine</title>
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
      max-width: 1020px;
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
    svg { display: block; width: 100%; min-width: 1020px; }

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
    <p class="eyebrow">COMPUTER ARCHITECTURE · OUT-OF-ORDER EXECUTION</p>
    <h1>The Out-of-Order (OoO) CPU Execution Engine</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1020 760" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="ooo-cpu-engine-title ooo-cpu-engine-desc">
        <title id="ooo-cpu-engine-title">The Out-of-Order (OoO) CPU Execution Engine</title>
        <desc id="ooo-cpu-engine-desc">Seven-stage CPU out-of-order pipeline from in-order Fetch/Decode and Register Rename through ROB, Reservation Stations, five parallel execution units, Common Data Bus broadcast, and in-order Retire/Commit.</desc>
        <defs>
          <pattern id="ooo-cpu-engine-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="ooo-cpu-engine-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="ooo-cpu-engine-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="ooo-cpu-engine-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="ooo-cpu-engine-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#ooo-cpu-engine-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="180" y="16" width="560" height="176" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <rect class="dd-mask" x="192" y="20" width="120" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="200" y="30" fill="#5a6580" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em">IN-ORDER FRONT-END</text>
        <rect class="dd-zone" x="28" y="212" width="964" height="396" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <rect class="dd-mask" x="40" y="216" width="184" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="48" y="226" fill="#5a6580" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em">OUT-OF-ORDER EXECUTION ENGINE</text>
        <g data-motion-item data-step="1" aria-label="Step 1: Instruction Fetch and Decode">
          <rect class="dd-mask" x="260" y="48" width="400" height="48" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="260" y="48" width="400" height="48" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
          <rect class="dd-tag-soft" x="612" y="56" width="40" height="14" rx="2" fill="none" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="632" y="66" fill="#5a6580" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">FETCH</text>
          <text class="dd-txt-ink" x="460" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Instruction Fetch &amp; Decode</text>
          <text class="dd-txt-soft" x="460" y="84" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Decodes macro-ops into micro-ops (uOps)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Register Rename (RAT)">
          <line class="dd-line-muted" x1="460" y1="96" x2="460" y2="124" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#ooo-cpu-engine-arrow)"/>
          <rect class="dd-mask" x="220" y="124" width="480" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="220" y="124" width="480" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
          <rect class="dd-tag-ink" x="644" y="132" width="48" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="668" y="142" fill="#2d3142" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">RENAME</text>
          <text class="dd-txt-ink" x="460" y="148" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Register Rename (RAT)</text>
          <text class="dd-txt-soft" x="460" y="164" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Maps arch regs to physical regs · eliminates WAR &amp; WAW hazards</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Reorder Buffer (ROB)">
          <line class="dd-line-muted" x1="460" y1="180" x2="460" y2="244" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#ooo-cpu-engine-arrow)"/>
          <rect class="dd-mask" x="240" y="244" width="440" height="52" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="240" y="244" width="440" height="52" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
          <rect class="dd-tag-muted" x="624" y="252" width="48" height="14" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="648" y="262" fill="#4f5d75" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">BUFFER</text>
          <text class="dd-txt-ink" x="460" y="266" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reorder Buffer (ROB)</text>
          <text class="dd-txt-soft" x="460" y="282" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Tracks all in-flight instructions in program order</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Reservation Stations (RS)">
          <line class="dd-line-accent" x1="460" y1="296" x2="460" y2="324" stroke="#bf4520" stroke-width="1.2" marker-end="url(#ooo-cpu-engine-arrow-accent)"/>
          <rect class="dd-mask" x="240" y="324" width="440" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="240" y="324" width="440" height="56" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <rect class="dd-tag-focal" x="632" y="332" width="40" height="14" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="652" y="342" fill="#bf4520" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">ISSUE</text>
          <text class="dd-txt-accent" x="460" y="348" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reservation Stations (RS)</text>
          <text class="dd-txt-soft" x="460" y="364" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Wait until source operands are ready, then dispatch out-of-order</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Parallel Execution Units">
          <path class="dd-line-muted" d="M 300,380 V 388 Q 300,396 292,396 H 132 Q 124,396 124,404 V 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#ooo-cpu-engine-arrow)"/>
          <path class="dd-line-muted" d="M 380,380 V 404 Q 380,412 372,412 H 300 Q 292,412 292,420 V 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#ooo-cpu-engine-arrow)"/>
          <line class="dd-line-muted" x1="460" y1="380" x2="460" y2="436" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#ooo-cpu-engine-arrow)"/>
          <path class="dd-line-muted" d="M 540,380 V 404 Q 540,412 548,412 H 620 Q 628,412 628,420 V 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#ooo-cpu-engine-arrow)"/>
          <path class="dd-line-muted" d="M 620,380 V 388 Q 620,396 628,396 H 788 Q 796,396 796,404 V 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#ooo-cpu-engine-arrow)"/>
          <rect class="dd-mask" x="52" y="436" width="144" height="52" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="52" y="436" width="144" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
          <text class="dd-txt-ink" x="124" y="458" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ALU 1</text>
          <text class="dd-txt-soft" x="124" y="474" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Integer ops</text>
          <rect class="dd-mask" x="220" y="436" width="144" height="52" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="220" y="436" width="144" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
          <text class="dd-txt-ink" x="292" y="458" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ALU 2</text>
          <text class="dd-txt-soft" x="292" y="474" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Integer / branch</text>
          <rect class="dd-mask" x="388" y="436" width="144" height="52" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="388" y="436" width="144" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
          <text class="dd-txt-ink" x="460" y="458" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FPU / SIMD</text>
          <text class="dd-txt-soft" x="460" y="474" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Vector &amp; FP</text>
          <rect class="dd-mask" x="556" y="436" width="144" height="52" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="556" y="436" width="144" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
          <text class="dd-txt-ink" x="628" y="458" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Unit</text>
          <text class="dd-txt-soft" x="628" y="474" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Memory read</text>
          <rect class="dd-mask" x="724" y="436" width="144" height="52" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="724" y="436" width="144" height="52" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
          <text class="dd-txt-ink" x="796" y="458" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Store Unit</text>
          <text class="dd-txt-soft" x="796" y="474" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Memory write</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Common Data Bus (CDB)">
          <path class="dd-line-accent" d="M 124,488 V 520 Q 124,528 132,528 H 292 Q 300,528 300,536 V 544" fill="none" stroke="#bf4520" stroke-width="1.2" marker-end="url(#ooo-cpu-engine-arrow-accent)"/>
          <path class="dd-line-accent" d="M 292,488 V 504 Q 292,512 300,512 H 372 Q 380,512 380,520 V 544" fill="none" stroke="#bf4520" stroke-width="1.2" marker-end="url(#ooo-cpu-engine-arrow-accent)"/>
          <line class="dd-line-accent" x1="460" y1="488" x2="460" y2="544" stroke="#bf4520" stroke-width="1.2" marker-end="url(#ooo-cpu-engine-arrow-accent)"/>
          <path class="dd-line-accent" d="M 628,488 V 504 Q 628,512 620,512 H 548 Q 540,512 540,520 V 544" fill="none" stroke="#bf4520" stroke-width="1.2" marker-end="url(#ooo-cpu-engine-arrow-accent)"/>
          <path class="dd-line-accent" d="M 796,488 V 520 Q 796,528 788,528 H 628 Q 620,528 620,536 V 544" fill="none" stroke="#bf4520" stroke-width="1.2" marker-end="url(#ooo-cpu-engine-arrow-accent)"/>
          <path class="dd-line-accent" d="M 680,572 H 920 Q 928,572 928,564 V 360 Q 928,352 920,352 H 680" fill="none" stroke="#bf4520" stroke-width="1" stroke-dasharray="4,3" marker-end="url(#ooo-cpu-engine-arrow-accent)"/>
          <rect class="dd-mask" x="896" y="456" width="64" height="16" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="928" y="467" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.08em" text-anchor="middle">BROADCAST</text>
          <rect class="dd-mask" x="240" y="544" width="440" height="52" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="240" y="544" width="440" height="52" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <rect class="dd-tag-focal" x="640" y="552" width="32" height="14" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="656" y="562" fill="#bf4520" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">BUS</text>
          <text class="dd-txt-accent" x="460" y="566" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Common Data Bus (CDB)</text>
          <text class="dd-txt-soft" x="460" y="582" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Broadcasts completed results to waiting RS entries &amp; ROB</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: In-Order Retire and Commit">
          <line class="dd-line-muted" x1="460" y1="596" x2="460" y2="636" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#ooo-cpu-engine-arrow)"/>
          <rect class="dd-mask" x="220" y="636" width="480" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="220" y="636" width="480" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
          <rect class="dd-tag-muted" x="644" y="644" width="48" height="14" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="668" y="654" fill="#4f5d75" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.10em" text-anchor="middle">COMMIT</text>
          <text class="dd-txt-ink" x="460" y="660" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Retire / Commit (In Program Order)</text>
          <text class="dd-txt-soft" x="460" y="676" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Commits architectural state strictly from ROB head</text>
        </g>
        <line class="dd-rule" x1="28" y1="712" x2="992" y2="712" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="28" y="738" fill="#5a6580" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em">LEGEND</text>
        <rect class="dd-box-input" x="104" y="728" width="16" height="12" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="128" y="738" fill="#4f5d75" font-size="10" font-family="'Geist', system-ui, sans-serif">Front-end input</text>
        <rect class="dd-box-backend" x="256" y="728" width="16" height="12" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="280" y="738" fill="#4f5d75" font-size="10" font-family="'Geist', system-ui, sans-serif">Rename / Execution</text>
        <rect class="dd-box-store" x="432" y="728" width="16" height="12" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="456" y="738" fill="#4f5d75" font-size="10" font-family="'Geist', system-ui, sans-serif">Ordered state (ROB / Commit)</text>
        <rect class="dd-box-focal" x="664" y="728" width="16" height="12" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="688" y="738" fill="#4f5d75" font-size="10" font-family="'Geist', system-ui, sans-serif">OoO hub (RS / CDB)</text>
        <line class="dd-line-accent" x1="836" y1="734" x2="858" y2="734" stroke="#bf4520" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="866" y="738" fill="#4f5d75" font-size="10" font-family="'Geist', system-ui, sans-serif">CDB wakeup</text>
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

### 3.4 Register Renaming

Consider this code:

```asm
    I1:  ADD  R1, R2, R3      ; R1 = R2 + R3
    I2:  SUB  R4, R1, R5      ; R4 = R1 - R5  (true dependency on I1)
    I3:  MUL  R1, R6, R7      ; R1 = R6 * R7  (reuses R1 -- false dependency!)
    I4:  ADD  R8, R1, R9      ; R8 = R1 + R9  (depends on I3's R1)
```

Without renaming, I3 cannot execute until I2 reads R1 (otherwise I3 would overwrite I1's
result before I2 uses it). This is a **Write-After-Read (WAR)** hazard -- a _false_
dependency because I3 is using R1 for a completely unrelated purpose.

```
    REGISTER RENAMING ELIMINATES FALSE DEPENDENCIES
    ================================================

    Architectural registers:  R1, R2, R3, ...  (what the programmer sees)
    Physical registers:       P1, P2, P3, ...  (what the hardware has, many more)

    Before renaming:
        I1:  ADD  R1, R2, R3      WAR
        I2:  SUB  R4, R1, R5      ^---- I3 must wait for I2 to read R1
        I3:  MUL  R1, R6, R7      |
        I4:  ADD  R8, R1, R9      true dep on I3

    After renaming (R1 -> P10 for I1, R1 -> P17 for I3):
        I1:  ADD  P10, P2, P3     \
        I2:  SUB  P4, P10, P5      |-- I1/I2 chain
        I3:  MUL  P17, P6, P7     \
        I4:  ADD  P8, P17, P9      |-- I3/I4 chain (INDEPENDENT!)

    Now I3 can execute IN PARALLEL with I1 because they write different
    physical registers. The false dependency is gone.

    Modern CPUs have 180-300+ physical registers mapped to 16 architectural ones.
```

### 3.5 Reservation Stations and the Reorder Buffer

**Reservation Stations (RS):**
Each execution unit has a queue of waiting instructions. An instruction enters a reservation
station after decode/rename. It waits there, watching the Common Data Bus (CDB) for its
missing operands. The moment all operands arrive, the instruction is dispatched to the
execution unit. This is called **Tomasulo's algorithm** (first implemented in IBM System/360
Model 91, 1967).

**Reorder Buffer (ROB):**
Even though instructions execute out of order, they must _retire_ (commit their results) in
program order. Why? Because of exceptions and interrupts. If instruction 50 causes a page
fault, the CPU must be able to say "everything before 50 completed, nothing after 50 has
taken effect." The ROB is a circular buffer that tracks every in-flight instruction and
commits them in order.

```
    REORDER BUFFER (ROB) - Circular queue
    ======================================

    Head (next to retire)                    Tail (newest entry)
      |                                         |
      v                                         v
    +------+------+------+------+------+------+------+
    | I12  | I13  | I14  | I15  | I16  | I17  | I18  |
    | DONE | DONE | EXEC | WAIT | DONE | EXEC | WAIT |
    +------+------+------+------+------+------+------+
      ^                           ^
      |                           |
      Can retire I12, I13         I16 is done but CANNOT retire yet
      (both complete, in order)   because I14, I15 haven't finished.
                                  Must wait for in-order retirement.

    ROB sizes in modern CPUs:
    - Intel Skylake:     224 entries
    - Intel Golden Cove: 512 entries
    - AMD Zen 4:         320 entries
    - Apple M1:          630 entries (!)
```

### 3.6 Instruction-Level Parallelism (ILP)

ILP is the degree to which instructions in a program can execute simultaneously. It is
limited by:

1. **True data dependencies** (RAW): Instruction B needs the result of instruction A
2. **Control dependencies**: Branches that have not been resolved
3. **Memory dependencies**: Loads/stores to the same address
4. **Resource limitations**: Finite execution units, ROB entries, RS entries

Compilers and CPUs work together to maximize ILP:

- **Compiler**: Instruction scheduling, loop unrolling, software pipelining
- **CPU hardware**: Register renaming, OoO execution, speculative execution

The theoretical ILP in most programs is 2-5 instructions per cycle. Achieving more requires
techniques like VLIW (Very Long Instruction Word) or SIMD (discussed in Section 7).

> **Key Takeaway**
> Modern CPUs do not execute your code in the order you wrote it. The out-of-order engine
> identifies independent instructions and executes them in parallel across multiple execution
> units. Register renaming eliminates false dependencies, reservation stations handle
> scheduling, and the reorder buffer ensures correct program behavior despite out-of-order
> execution. Understanding this machinery explains why instruction mix and data dependencies
> have such a profound impact on performance.

---

## 4. Cache Hierarchy

### 4.1 The Memory Speed Gap

The CPU processes data at ~4 GHz (one operation every 0.25 nanoseconds). Main memory (DRAM)
responds in ~100 nanoseconds. That is a 400x speed gap. Without caches, the CPU would spend
99.75% of its time waiting for memory. Caches bridge this gap.

```html preview title="1 The Memory Speed Gap"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 The Memory Speed Gap</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Frontier Tech</p>
    <h1>1 The Memory Speed Gap</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-computer-architecture-3-3-title 01-computer-architecture-3-3-desc">
        <title id="01-computer-architecture-3-3-title">1 The Memory Speed Gap</title>
        <desc id="01-computer-architecture-3-3-desc">Steps diagram for 4.1 The Memory Speed Gap illustrating relationships across Registers (Per Core) ~0.3 ns (1 cycle) | ~1 KB, L1 Cache (Per Core: 32KB I$ + 32KB D$) ~1 ns (4 cycles) | ~64 KB, L2 Cache (Per Core) ~3-5 ns (</desc>
        <defs>
          <pattern id="01-computer-architecture-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-computer-architecture-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-computer-architecture-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-computer-architecture-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-computer-architecture-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-computer-architecture-3-3-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="240" y="188" width="160" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="400" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="4" data-index="4" data-focal="true" x="560" y="188" width="160" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="560" y1="188" x2="720" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="560" y1="236" x2="720" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="720" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="6" data-index="6" x="880" y="188" width="160" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="7" data-index="7" x="1040" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Registers (Per Co…">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="160" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="160" y1="128" x2="160" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="160" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="160" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="148" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="160" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Registers (Per Co…</text>
          <text class="dd-txt-muted" x="160" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">~0.3 ns (1 cycle) | ~1</text>
          <text class="dd-txt-muted" x="160" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">KB</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: L1 Cache (Per Cor…">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="320" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="320" y1="128" x2="320" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="320" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="320" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="308" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="320" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">L1 Cache (Per Cor…</text>
          <text class="dd-txt-muted" x="320" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">~1 ns (4 cycles) | ~64</text>
          <text class="dd-txt-muted" x="320" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">KB</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: L2 Cache (Per Cor…">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="480" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="480" y1="128" x2="480" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="480" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="480" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="468" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="480" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">L2 Cache (Per Cor…</text>
          <text class="dd-txt-muted" x="480" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">~3-5 ns (12 cycles) |</text>
          <text class="dd-txt-muted" x="480" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">256 KB - 1 MB</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: L3 Cache / LLC (S…">
          <text class="dd-txt-accent" data-role="number" data-step="4" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="4" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">L3 Cache / LLC (S…</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">~10-30 ns (40 cycles) |</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">8 - 64 MB</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Main Memory (DRAM)">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="800" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="800" y1="128" x2="800" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="800" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="800" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="788" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="800" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Main Memory (DRAM)</text>
          <text class="dd-txt-muted" x="800" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">~100 ns (400 cycles) |</text>
          <text class="dd-txt-muted" x="800" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">16 - 512 GB</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: NVMe SSD">
          <text class="dd-txt-muted" data-role="number" data-step="6" x="960" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">06</text>
          <line class="dd-line-muted" x1="960" y1="128" x2="960" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="960" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="6" cx="960" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="948" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878" /></svg>
          <text class="dd-txt-ink" x="960" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">NVMe SSD</text>
          <text class="dd-txt-muted" x="960" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">~100 us (400K cycles) |</text>
          <text class="dd-txt-muted" x="960" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">1 - 8 TB</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Hard Disk">
          <text class="dd-txt-muted" data-role="number" data-step="7" x="1120" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">07</text>
          <line class="dd-line-muted" x1="1120" y1="128" x2="1120" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1120" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="7" cx="1120" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1108" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 17h-8l-3.5 -5h-6.5" /><path d="M21 7h-8l-3.495 5" /><path d="M18 10l3 -3l-3 -3" /><path d="M18 20l3 -3l-3 -3" /></svg>
          <text class="dd-txt-ink" x="1120" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hard Disk</text>
          <text class="dd-txt-muted" x="1120" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">~10 ms (40M cycles) | 1</text>
          <text class="dd-txt-muted" x="1120" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- 20 TB</text>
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

### 4.2 Latency Numbers Every Programmer Should Know

```
    LATENCY NUMBERS (approximate, modern hardware ~2024)
    =====================================================

    Operation                          Time        CPU Cycles
    -------------------------------------------------------
    Register access                    0.3 ns           1
    L1 cache hit                       1 ns             4
    L2 cache hit                       3-5 ns          12-20
    L3 cache hit                       10-30 ns        40-120
    Main memory (DRAM)                 80-120 ns       300-500
    NVMe SSD random read               20-100 us       80K-400K
    SATA SSD random read               50-200 us       200K-800K
    HDD random seek                    5-10 ms         20M-40M
    Network (same datacenter)          0.5 ms          2M
    Network (cross-continent)          50-150 ms       200M-600M

    TO PUT THIS IN PERSPECTIVE (1 cycle = 1 second):
    Register access           =  1 second
    L1 cache hit              =  4 seconds
    L2 cache hit              =  15 seconds
    L3 cache hit              =  1 minute
    Main memory               =  6 minutes
    SSD read                  =  3-5 days
    HDD seek                  =  3-6 months
    Network (same DC)         =  23 days
    Network (cross-continent) =  5-20 years
```

### 4.3 Cache Lines: The Unit of Transfer

Caches do not operate on individual bytes. They operate on **cache lines** (also called
cache blocks), typically 64 bytes on x86.

```
    CACHE LINE (64 bytes on x86)
    ============================

    When you access byte at address 0x1000, the cache loads the
    ENTIRE 64-byte block containing that address:

    Loaded cache line:
    +--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+
    |  bytes at addresses 0x0FC0 through 0x0FFF       |
    +--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+
    (64 bytes = 16 integers or 8 doubles)

    This is why SEQUENTIAL access is fast (spatial locality):

    int array[1000];
    for (int i = 0; i < 1000; i++)
        sum += array[i];   // First access loads 16 ints into cache
                            // Next 15 accesses are FREE (already in cache line)

    And RANDOM access is slow:

    for (int i = 0; i < 1000; i++)
        sum += array[random()];  // Each access likely loads a NEW cache line
                                  // 63 of the 64 loaded bytes are wasted!
```

### 4.4 Cache Associativity

When a cache line is loaded, where does it go in the cache? There are three strategies:

```
    CACHE ASSOCIATIVITY
    ===================

    DIRECT-MAPPED CACHE (1-way associative):
    Each memory address maps to exactly ONE cache location.
    Fast to look up, but causes "conflict misses."

    Memory addresses:     Cache (8 slots):
    0x0000  ----+         +--------+
    0x0800  ----|-------> | Slot 0 |   0x0000 and 0x0800 BOTH map
    0x1000  ----+    +--> | Slot 1 |   to slot 0! If you alternate
    0x1800  ---------|    | Slot 2 |   between them, every access
                     |    | Slot 3 |   is a miss (thrashing).
                     |    | Slot 4 |
                     |    | Slot 5 |
                     |    | Slot 6 |
                     +--> | Slot 7 |
                          +--------+

    FULLY-ASSOCIATIVE CACHE:
    A cache line can go ANYWHERE in the cache.
    No conflict misses, but slow to search (must check every slot).

    Memory address 0x1234 --> can go in ANY of the 8 slots
    Must search all 8 slots on every access (parallel comparators needed)

    SET-ASSOCIATIVE CACHE (N-way):
    Compromise. Cache is divided into sets. Each address maps to one SET,
    but can go in any of the N WAYS within that set.

    4-way set-associative cache (4 sets, 4 ways):

                    Way 0    Way 1    Way 2    Way 3
                  +--------+--------+--------+--------+
    Set 0:        | line   | line   | line   | line   |
                  +--------+--------+--------+--------+
    Set 1:        | line   | line   | line   | line   |
                  +--------+--------+--------+--------+
    Set 2:        | line   | line   | line   | line   |
                  +--------+--------+--------+--------+
    Set 3:        | line   | line   | line   | line   |
                  +--------+--------+--------+--------+

    Address 0x1234 maps to Set (0x1234 / 64) % 4 = Set X
    Within Set X, it can go in any of the 4 ways.
    On lookup, only 4 comparisons needed (not the whole cache).
```

**Modern CPU cache associativity:**

| Cache Level         | Typical Size  | Associativity | Line Size |
| ------------------- | ------------- | ------------- | --------- |
| L1-I (instructions) | 32-64 KB      | 8-way         | 64 B      |
| L1-D (data)         | 32-64 KB      | 8-12 way      | 64 B      |
| L2                  | 256 KB - 2 MB | 4-16 way      | 64 B      |
| L3                  | 8-64 MB       | 12-16 way     | 64 B      |

### 4.5 Cache Replacement Policies

When a cache set is full and a new line must be loaded, which existing line gets evicted?

- **LRU (Least Recently Used)**: Evict the line that has not been accessed for the longest
  time. Most common for L1/L2. Expensive to implement exactly for high associativity.
- **Pseudo-LRU**: Approximation of LRU using a tree of bits. Used in many real designs.
- **Random**: Surprisingly competitive with LRU for large caches.
- **RRIP (Re-Reference Interval Prediction)**: Predicts how far in the future a line will
  be reused. Used in Intel L3 caches.

### 4.6 Inclusion and Exclusion Policies

How do the cache levels relate to each other?

```
    CACHE INCLUSION POLICIES
    ========================

    INCLUSIVE (Intel traditional):
    Everything in L1 is also in L2 is also in L3.
    + Simpler coherence (snoop only L3 for external requests)
    - Wastes space (duplicate copies eat capacity)

    +--------+
    |  L1    |  All L1 data also present in L2 and L3
    +---+----+
        |
    +---v----+
    |  L2    |  All L2 data also present in L3
    +---+----+
        |
    +---v----+
    |  L3    |  Superset of L1 + L2
    +--------+

    EXCLUSIVE (AMD traditional):
    A cache line exists in ONLY ONE level at a time.
    + Maximum effective capacity (L1 + L2 + L3, no duplication)
    - More complex coherence and data movement

    +--------+
    |  L1    |  Data here is NOT in L2 or L3
    +---+----+
        |
    +---v----+
    |  L2    |  Data here is NOT in L1 or L3
    +---+----+
        |
    +---v----+
    |  L3    |  Data here is NOT in L1 or L2
    +--------+

    NON-INCLUSIVE, NON-EXCLUSIVE (NINE) -- Modern Intel:
    No strict policy. A line may or may not exist in multiple levels.
    Practical compromise used in recent Intel server chips.
```

### 4.7 Cache Coherence: The MESI Protocol

In a multicore CPU, each core has its own L1/L2 caches. When core 0 writes to address X,
core 1's cached copy of X becomes stale. Cache coherence protocols ensure all cores see a
consistent view of memory.

**MESI** is the most common protocol. Each cache line is in one of four states:

```
    MESI PROTOCOL: Four States Per Cache Line
    ==========================================

    +------------+--------------------------------------------------+
    | State      | Meaning                                          |
    +------------+--------------------------------------------------+
    | Modified   | Line is dirty (written to). Only copy.           |
    |   (M)      | Must write back to memory before sharing.        |
    +------------+--------------------------------------------------+
    | Exclusive  | Line is clean (matches memory). Only copy.       |
    |   (E)      | Can transition to Modified without bus traffic.  |
    +------------+--------------------------------------------------+
    | Shared     | Line is clean. May exist in other caches too.    |
    |   (S)      | Must invalidate others before writing.           |
    +------------+--------------------------------------------------+
    | Invalid    | Line is not valid. Must fetch from memory/other  |
    |   (I)      | cache on next access.                            |
    +------------+--------------------------------------------------+

    STATE TRANSITIONS:

              +-------- BusRd (other core reads) --------+
              |                                           |
              v                                           |
    +----+   read    +----+  write   +----+              |
    | I  |---------->| E  |--------->| M  |              |
    +----+           +----+          +----+              |
      ^                |               |                  |
      |                | BusRd         | BusRd            |
      |                v               v                  |
      |              +----+          +----+              |
      +--BusRdX------| S  |<--------| S  |<-- (writeback|
         (other      +----+          +----+    + share)  |
          writes)      |                                  |
                       | write (BusRdX = invalidate      |
                       | other copies, transition to M)  |
                       +----------------------------------+
```

**MESI in action -- two cores sharing data:**

```
    SCENARIO: Core 0 and Core 1 both work with variable X
    ======================================================

    Step 1: Core 0 reads X (cache miss)
    Core 0: [X = 42, state = E]    Core 1: [-, state = I]
    (Exclusive because no other core has it)

    Step 2: Core 1 reads X (snoop hit in Core 0)
    Core 0: [X = 42, state = S]    Core 1: [X = 42, state = S]
    (Both Shared now)

    Step 3: Core 0 writes X = 99
    Core 0: [X = 99, state = M]    Core 1: [X = 42, state = I]
    (Core 0 sends invalidation, Core 1's copy is now Invalid)

    Step 4: Core 1 reads X (miss, must get from Core 0)
    Core 0: [X = 99, state = S]    Core 1: [X = 99, state = S]
    (Core 0 writes back to memory and transitions to Shared)
```

**False sharing** -- a critical performance pitfall:

```
    FALSE SHARING
    =============

    Two variables on the SAME cache line, accessed by DIFFERENT cores:

    struct Counters {
        int core0_count;   // offset 0   \
        int core1_count;   // offset 4    |-- same 64-byte cache line!
    };                                   /

    Core 0 increments core0_count  --> invalidates Core 1's cache line
    Core 1 increments core1_count  --> invalidates Core 0's cache line
    Back and forth, every single increment causes a cache miss!

    FIX: Pad to separate cache lines (64 bytes apart):

    struct Counters {
        alignas(64) int core0_count;   // own cache line
        alignas(64) int core1_count;   // own cache line
    };
```

### 4.8 Cache Performance Metrics

Three types of cache misses (the "Three Cs"):

| Miss Type             | Cause                              | Mitigation                      |
| --------------------- | ---------------------------------- | ------------------------------- |
| **Compulsory** (cold) | First access to a block            | Prefetching                     |
| **Capacity**          | Cache too small for working set    | Larger cache, better algorithms |
| **Conflict**          | Multiple addresses map to same set | Higher associativity            |

A fourth "C" for multicore:
| **Coherence** | Another core invalidated the line | Reduce sharing, padding |

> **Key Takeaway**
> The cache hierarchy is the most important hardware feature for software performance.
> Sequential memory access patterns, compact data structures, and avoiding false sharing
> can yield 10-100x performance improvements. Memorize the latency numbers -- they are the
> foundation of all performance reasoning.

---

## 5. Branch Prediction

### 5.1 Why Branch Prediction Matters

Modern CPUs have 14-20 pipeline stages. A branch instruction (if/else, loop condition,
switch, virtual function call) creates uncertainty about the next instruction to fetch.
Without prediction, the CPU must stall until the branch is resolved, wasting 15+ cycles
every time. Since roughly 20% of all instructions are branches, that would be catastrophic.

```
    THE BRANCH PREDICTION PROBLEM
    ==============================

    Code:
        if (x > 0) {
            a = b + c;    // path A (taken)
        } else {
            a = b - c;    // path B (not taken)
        }

    The CPU must decide: fetch path A or path B?
    It does not KNOW the answer until the comparison executes,
    which is many pipeline stages away.

    Without prediction:
    Cycles: [CMP] [STALL] [STALL] ... [STALL] [RESOLVED] [FETCH correct path]
            |<--------- 15+ wasted cycles --------->|

    With prediction (correct guess):
    Cycles: [CMP] [FETCH predicted path] [EXEC] [VERIFY: correct!]
            |<-- no penalty, full speed! -->|

    With prediction (wrong guess):
    Cycles: [CMP] [FETCH wrong] [EXEC wrong] ... [RESOLVE: WRONG! FLUSH!]
            |<-------- ~15 cycle penalty ------->| [FETCH correct path]
```

### 5.2 Static Branch Prediction

The simplest strategies, requiring no runtime information:

```
    STATIC PREDICTION STRATEGIES
    ============================

    1. ALWAYS PREDICT NOT TAKEN
       Simplest hardware. Fetch the next sequential instruction.
       ~60% accuracy (branches are taken ~60% of the time).

    2. ALWAYS PREDICT TAKEN
       ~60% accuracy for general code.

    3. BACKWARD TAKEN, FORWARD NOT TAKEN (BTFNT)
       - Backward branches (loops) --> predict TAKEN (loop continues)
       - Forward branches (if/else) --> predict NOT TAKEN
       ~65% accuracy. Used in early MIPS and SPARC processors.

       for (int i = 0; i < N; i++) {
           // backward branch at bottom of loop --> predict TAKEN
           // correct for all iterations except the last one
       }

       if (rare_error) {
           // forward branch --> predict NOT TAKEN
           // correct if errors are rare
           handle_error();
       }
```

### 5.3 Dynamic Branch Prediction

Modern CPUs use hardware tables that learn from past behavior:

#### 5.3.1 1-Bit Predictor

```
    1-BIT PREDICTOR
    ================

    For each branch, store 1 bit: was it taken last time?
    Predict: same as last time.

    Problem with loops: WRONG twice per loop execution

    Loop: for (i = 0; i < 4; i++) { ... }

    Iteration:  1    2    3    4    exit
    Actual:     T    T    T    T    NT
    Predict:    NT   T    T    T    T
    Result:     MISS HIT  HIT  HIT  MISS

    2 misses per loop invocation. For short loops, this is terrible.
```

#### 5.3.2 2-Bit Saturating Counter

```
    2-BIT SATURATING COUNTER
    =========================

    Uses 2 bits = 4 states. Must mispredict TWICE to change prediction.

    +-----+         +-----+         +-----+         +-----+
    |  00 |--Taken->|  01 |--Taken->|  10 |--Taken->|  11 |
    |Str. |         |Weak |         |Weak |         |Str. |
    |Not  |<-!Taken-|Not  |<-!Taken-|Taken|<-!Taken-|Taken|
    |Taken|         |Taken|         |     |         |     |
    +-----+         +-----+         +-----+         +-----+

    Predict NOT TAKEN              Predict TAKEN
    if state = 00 or 01           if state = 10 or 11

    Loop example (loop of 4):
    Iteration:  1    2    3    4    exit | 1    2    3    4    exit
    Actual:     T    T    T    T    NT  | T    T    T    T    NT
    State:      00   01   10   11   10  | 11   11   11   11   10
    Predict:    NT   NT   T    T    T   | T    T    T    T    T
    Result:     MISS MISS HIT  HIT  MISS| HIT  HIT  HIT  HIT  MISS

    After warmup: only 1 miss per loop (the exit), not 2!
```

#### 5.3.3 Two-Level Adaptive Predictor

```
    TWO-LEVEL ADAPTIVE PREDICTOR (correlated branches)
    ===================================================

    Key insight: Branch behavior often CORRELATES with recent history.

    Example:
        if (x == 0)           // Branch A
            ...
        if (x > 0)            // Branch B  (if A was taken, B is NOT taken!)

    GLOBAL HISTORY REGISTER (GHR): Shift register of last N branch outcomes
    PATTERN HISTORY TABLE (PHT): Array of 2-bit counters indexed by history

    GHR: [T, NT, T, T, NT, T, T, NT]  (last 8 branch outcomes)
         = binary 10110110 = index 182

    PHT[182] = 2-bit counter --> predicts next branch

    +--------+         +---------+
    |  GHR   |-------->|  PHT    |
    | (8-bit |  index  |  [256]  |-------> Prediction
    | shift  |         | 2-bit   |         (T or NT)
    | reg.)  |         | counters|
    +--------+         +---------+

    Modern CPUs use TAGE (TAgged GEometric history length) predictors
    that combine multiple history lengths to capture both short and
    long-range patterns. Accuracy: 95-97%.
```

### 5.4 Branch Target Buffer (BTB)

Prediction accuracy is not enough -- the CPU also needs to know _where_ a taken branch goes.
The Branch Target Buffer stores the target address of recently taken branches.

```
    BRANCH TARGET BUFFER (BTB)
    ===========================

    +-------------------+-------------------+-------------------+
    | Branch PC (tag)   | Target Address    | Prediction Bits   |
    +-------------------+-------------------+-------------------+
    | 0x00401230        | 0x00401300        | 11 (Strong Taken) |
    | 0x00401280        | 0x00401100        | 10 (Weak Taken)   |
    | 0x004012F0        | 0x00401400        | 11 (Strong Taken) |
    | ...               | ...               | ...               |
    +-------------------+-------------------+-------------------+

    Flow:
    1. PC enters BTB lookup (in IF stage, before decode!)
    2. If HIT and prediction = Taken:
       Next PC = Target Address (start fetching from target)
    3. If MISS or prediction = Not Taken:
       Next PC = PC + instruction_size (continue sequentially)
    4. When branch resolves (EX stage), update BTB entry
```

### 5.5 Speculative Execution

When the branch predictor says "this branch is taken, jump to address X," the CPU does not
just start fetching -- it actually _executes_ the predicted instructions, modifying registers
(via the rename table) and issuing memory operations. This is **speculative execution**.

If the prediction was correct, the speculative results are committed (retired from the ROB)
and no time was wasted. If wrong, all speculative results are thrown away -- the ROB is
flushed back to the branch point, and execution restarts on the correct path.

```
    SPECULATIVE EXECUTION
    =====================

    Timeline (correct prediction):

    Branch predicted TAKEN at cycle 5
    Cycle 5-20:  Execute 15 instructions speculatively on taken path
    Cycle 20:    Branch resolves --> prediction was CORRECT
    Cycle 20+:   Speculative instructions retired normally
    Penalty: 0 cycles

    Timeline (misprediction):

    Branch predicted TAKEN at cycle 5
    Cycle 5-20:  Execute 15 instructions speculatively on taken path
    Cycle 20:    Branch resolves --> prediction was WRONG!
    Cycle 20:    FLUSH pipeline. Discard all 15 speculative instructions.
    Cycle 21:    Start fetching from correct path
    Penalty: ~15-20 cycles (all speculative work wasted)
```

### 5.6 Writing Branch-Prediction-Friendly Code

```c
// BAD: Unpredictable branches (random pattern)
for (int i = 0; i < N; i++) {
    if (data[i] < threshold)    // 50/50 random --> ~50% misprediction
        sum += data[i];
}

// BETTER: Sort the data first (makes branch predictable)
std::sort(data, data + N);
for (int i = 0; i < N; i++) {
    if (data[i] < threshold)    // first half: always true, second half: always false
        sum += data[i];         // predictor learns pattern --> ~0% misprediction
}

// BEST: Eliminate the branch entirely (branchless code)
for (int i = 0; i < N; i++) {
    sum += (data[i] < threshold) ? data[i] : 0;  // conditional move, no branch
}
// Compiler may use CMOV instruction (branchless)
```

> **Key Takeaway**
> Branch prediction accuracy on modern CPUs exceeds 95%, but the remaining 5% of
> mispredictions can dominate execution time because each misprediction wastes 15-20 cycles.
> Predictable patterns (loops, sorted data) are fast. Random patterns (hash lookups,
> pointer chasing through random data) are slow. Eliminating branches entirely via
> branchless code is sometimes the best optimization.

---

## 6. Virtual Memory

### 6.1 What Problem Does Virtual Memory Solve?

Without virtual memory, every program would need to manage physical memory addresses directly.
Program A might use addresses 0x0000-0xFFFF, and Program B might need the same range --
crash! Virtual memory gives each process its own private address space, mapped by hardware
to physical RAM.

```
    VIRTUAL MEMORY: Each process sees its own private address space
    ================================================================

    Process A's view:           Physical RAM:         Process B's view:
    +----------------+                                +----------------+
    | 0xFFFF...      |          +-----------+         | 0xFFFF...      |
    | Stack          |---+      |           |    +--->| Stack          |
    +----------------+   |      |  Frame 7  |<---+    +----------------+
    |                |   +----->|  Frame 6  |         |                |
    | Heap           |---+      |  Frame 5  |<--+     | Heap           |---+
    +----------------+   |      |  Frame 4  |   |     +----------------+   |
    | .data          |   +----->|  Frame 3  |   |     | .data          |   |
    +----------------+          |  Frame 2  |<--+     +----------------+   |
    | .text (code)   |------+   |  Frame 1  |         | .text (code)   |   |
    +----------------+      +-->|  Frame 0  |<--------+----------------+   |
    | 0x0000...      |          +-----------+         | 0x0000...      |   |
    +----------------+          (scattered!)          +----------------+   |
                                                                           |
    Note: Process A's contiguous heap maps to scattered physical frames.   |
    Process B's heap maps to completely different frames. --------<--------+
    Neither process can see the other's memory.
```

### 6.2 Pages and Page Tables

Virtual memory divides the address space into fixed-size **pages** (typically 4 KB on x86).
Physical memory is divided into **frames** of the same size. A **page table** maps virtual
page numbers to physical frame numbers.

```
    PAGE TABLE TRANSLATION
    ======================

    Virtual Address: 0x00007F3A B004 2ABC
                     |         |         |
                     +----+----+----+----+
                          |              |
                    Virtual Page    Page Offset
                    Number (VPN)    (12 bits for 4KB pages)

    Page Table Entry (PTE):
    +-------+---+---+---+---+---+-------+---------------------------+
    | NX    | G | D | A | U | W | Rsvd  | Physical Frame Number     |
    | (1b)  |(1)|(1)|(1)|(1)|(1)| (6b)  | (40 bits)                 |
    +-------+---+---+---+---+---+-------+---------------------------+

    Bits:
    NX = No-Execute (prevents code execution from data pages)
    G  = Global (shared across all processes, e.g., kernel pages)
    D  = Dirty (page has been written to)
    A  = Accessed (page has been read or written)
    U  = User (accessible from user mode, not just kernel)
    W  = Writable (0 = read-only)
    PFN = Physical Frame Number (the translation)
```

### 6.3 Multi-Level Page Tables

A single flat page table for a 48-bit virtual address space would require 512 GB of memory
just for the table itself. The solution is a multi-level (hierarchical) page table where
large unused regions do not need table entries at all.

```
    x86-64 FOUR-LEVEL PAGE TABLE (48-bit virtual address)
    =====================================================

    Virtual Address (48 bits used, 64-bit canonical):
    +--------+--------+--------+--------+----------+
    | PML4   | PDPT   | PD     | PT     | Offset   |
    | (9 bit)| (9 bit)| (9 bit)| (9 bit)| (12 bit) |
    +---+----+---+----+---+----+---+----+-----+----+
        |        |        |        |          |
        v        v        v        v          v
    +------+ +------+ +------+ +------+  Physical
    | PML4 | | PDPT | | Page | | Page |  Frame +
    |Table |-|Table |-| Dir  |-|Table |-  Offset
    | (512 | | (512 | | (512 | | (512 |  = Physical
    |entry)| |entry)| |entry)| |entry)|  Address
    +------+ +------+ +------+ +------+

    CR3 register points to the base of the PML4 table.

    Each table has 512 entries (9 bits of index).
    9 + 9 + 9 + 9 + 12 = 48 bits of virtual address.

    Walking the page table requires 4 memory accesses!
    (This is why the TLB exists -- see next section)

    x86-64 5-LEVEL PAGING (Intel Ice Lake+):
    Adds a 5th level (PML5) for 57-bit virtual address space (128 PB).
    Used by servers with very large memory configurations.
```

### 6.4 The Translation Lookaside Buffer (TLB)

Walking a 4-level page table for every memory access would add ~400 ns of latency (4 memory
accesses at 100 ns each). The TLB is a small, very fast cache of recent virtual-to-physical
translations.

```
    TLB (Translation Lookaside Buffer)
    ===================================

    +-------------------+-------------------+---+---+---+
    | Virtual Page Num  | Physical Frame Num| V | D | A |
    +-------------------+-------------------+---+---+---+
    | 0x7F3AB004        | 0x1A3F00          | 1 | 0 | 1 |
    | 0x7F3AB005        | 0x002300          | 1 | 1 | 1 |
    | 0x55AA10C2        | 0x8F1200          | 1 | 0 | 1 |
    | ...               | ...               |   |   |   |
    +-------------------+-------------------+---+---+---+

    TLB HIT (1-2 cycles):
    Virtual addr --> TLB lookup --> Physical frame found --> Access memory

    TLB MISS (hundreds of cycles):
    Virtual addr --> TLB lookup --> MISS! --> Walk page table (4 memory
    accesses) --> Load translation into TLB --> Retry access

    Typical TLB sizes:
    +----------+--------+---------+--------------+
    | Level    | Entries| Assoc.  | Page Sizes   |
    +----------+--------+---------+--------------+
    | L1 ITLB  | 64-128 | 4-8 way| 4KB          |
    | L1 DTLB  | 64-96  | 4-way  | 4KB          |
    | L2 TLB   | 1024-  | 6-12   | 4KB, 2MB     |
    |           | 2048   | way    |              |
    +----------+--------+---------+--------------+

    Coverage (L1 DTLB, 64 entries, 4KB pages):
    64 * 4KB = 256 KB of memory addressable without TLB miss
    With 2MB huge pages: 64 * 2MB = 128 MB !
```

### 6.5 Page Faults

A page fault occurs when the CPU accesses a virtual page that is not currently in physical
memory. The OS must handle it:

```html preview title="5 Page Faults"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>5 Page Faults</title>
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
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>5 Page Faults</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1124" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-computer-architecture-4-4-title 01-computer-architecture-4-4-desc">
        <title id="01-computer-architecture-4-4-title">5 Page Faults</title>
        <desc id="01-computer-architecture-4-4-desc">Architecture diagram for 6.5 Page Faults illustrating relationships across 1. CPU Accesses Virtual Address (PTE Present = 0), 2. CPU Raises Page Fault Exception -&gt; OS Handler, Is Virtual Address Valid for This Process (V</desc>
        <defs>
          <pattern id="01-computer-architecture-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-computer-architecture-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-computer-architecture-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-computer-architecture-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-computer-architecture-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-computer-architecture-4-4-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 472,104 V 121 Q 472,124 469,124 H 469 Q 466,124 466,127 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-computer-architecture-4-4-arrow)"/>
        <path class="dd-line-accent" d="M 478,224 V 236 Q 478,244 470,244 H 470 Q 462,244 462,252 V 288" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-computer-architecture-4-4-arrow-accent)"/>
        <path class="dd-line-muted" d="M 437,356 V 368 Q 437,376 429,376 H 372 Q 364,376 364,384 V 444" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-computer-architecture-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 503,356 V 384 Q 503,392 511,392 H 596 Q 604,392 604,400 V 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-computer-architecture-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 577,504 V 516 Q 577,524 569,524 H 490 Q 482,524 482,532 V 584" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-computer-architecture-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 458,644 V 659 Q 458,664 453,664 H 452 Q 447,664 447,669 V 724" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-computer-architecture-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 631,504 V 532 Q 631,540 639,540 H 704 Q 712,540 712,548 V 672 Q 712,680 704,680 H 517 Q 509,680 509,688 V 724" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-computer-architecture-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 475,800 V 820 H 470 V 864" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-computer-architecture-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 470,920 V 940 H 472 V 984" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-computer-architecture-4-4-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 478,224 V 236 Q 478,244 470,244 H 470 Q 462,244 462,252 V 288"/>
        <rect class="dd-mask" x="388" y="383" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="400" y="392" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="538" y="373" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="554" y="382" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="518" y="531" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="530" y="540" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="594" y="661" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="610" y="670" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 1. CPU Accesses Virtual Address (PTE Present = 0)">
          <rect class="dd-mask" x="364" y="48" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="48" width="216" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. CPU Accesses Virtual</text>
          <text class="dd-txt-ink" x="472" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Address (PTE Present = 0)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 2. CPU Raises Page Fault Exception -&gt; OS Handler">
          <rect class="dd-mask" x="364" y="168" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="168" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="193" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. CPU Raises Page Fault</text>
          <text class="dd-txt-ink" x="470" y="208" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Exception -&gt; OS Handler</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Is Virtual Address Valid">
          <rect class="dd-mask" x="364" y="288" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="288" width="212" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="294" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="392" y="303" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="470" y="325" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is Virtual Address Valid</text>
          <text class="dd-txt-muted" x="470" y="343" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">for This Process (VMA)?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Send SIGSEGV (Segmentation Fault), Free Physical Frame Available?">
          <rect class="dd-mask" x="252" y="444" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="252" y="444" width="224" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="364" y="469" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Send SIGSEGV (Segmentation</text>
          <text class="dd-txt-ink" x="364" y="484" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fault)</text>
          <rect class="dd-mask" x="516" y="436" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="436" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="524" y="442" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="544" y="451" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="604" y="474" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Free Physical Frame</text>
          <text class="dd-txt-ink" x="604" y="489" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Available?</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Evict Page (LRU/Clock)">
          <rect class="dd-mask" x="372" y="584" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="584" width="196" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="610" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Evict Page (LRU/Clock)</text>
          <text class="dd-txt-muted" x="470" y="628" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Write to swap if dirty</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Load Page from Backing Store">
          <rect class="dd-mask" x="372" y="724" width="196" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="724" width="196" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="751" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Page from Backing</text>
          <text class="dd-txt-ink" x="470" y="766" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Store</text>
          <text class="dd-txt-muted" x="470" y="784" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Swap / File / Demand-Zero)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Update PTE (Present = 1, PFN) &amp; Flush TLB">
          <rect class="dd-mask" x="364" y="864" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="864" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="889" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update PTE (Present = 1,</text>
          <text class="dd-txt-ink" x="470" y="904" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PFN) &amp; Flush TLB</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Restart Faulting Instruction">
          <rect class="dd-mask" x="396" y="984" width="152" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="984" width="152" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="1009" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Restart Faulting</text>
          <text class="dd-txt-ink" x="472" y="1024" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Instruction</text>
        </g>
        <line class="dd-rule" x1="40" y1="1072" x2="920" y2="1072" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1088" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1100" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1108" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1100" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1108" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1100" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1108" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### 6.6 Huge Pages (Large Pages)

Standard 4 KB pages mean a 1 GB working set needs 262,144 page table entries. TLB coverage
is limited. **Huge pages** (2 MB or 1 GB on x86) dramatically reduce TLB pressure:

```
    HUGE PAGES: Fewer TLB entries, more coverage
    =============================================

    4 KB pages:    1 GB working set = 262,144 pages = 262,144 TLB entries needed
    2 MB pages:    1 GB working set = 512 pages     = 512 TLB entries needed
    1 GB pages:    1 GB working set = 1 page        = 1 TLB entry needed!

    Linux usage:
    // Transparent Huge Pages (THP) -- automatic
    // The kernel merges contiguous 4KB pages into 2MB pages when possible

    // Explicit huge pages via mmap:
    void *ptr = mmap(NULL, size,
                     PROT_READ | PROT_WRITE,
                     MAP_PRIVATE | MAP_ANONYMOUS | MAP_HUGETLB,
                     -1, 0);

    // Or via madvise:
    madvise(ptr, size, MADV_HUGEPAGE);

    Tradeoffs:
    + Fewer TLB misses (huge performance win for large datasets)
    + Less page table memory
    - Internal fragmentation (allocating 2MB even if you need 8KB)
    - Harder to find contiguous physical memory
    - Longer page fault handling time
```

### 6.7 NUMA (Non-Uniform Memory Access)

In multi-socket servers, each CPU socket has its own local memory. Accessing another
socket's memory is slower (takes a hop across the interconnect).

```
    NUMA ARCHITECTURE (2-socket server)
    ====================================

    +----------------------------------+     +----------------------------------+
    |          SOCKET 0                |     |          SOCKET 1                |
    |                                  |     |                                  |
    |  +------+  +------+  +------+   |     |  +------+  +------+  +------+   |
    |  |Core 0|  |Core 1|  |Core 2|   |     |  |Core 4|  |Core 5|  |Core 6|   |
    |  +------+  +------+  +------+   |     |  +------+  +------+  +------+   |
    |  +------+  +------+  +------+   |     |  +------+  +------+  +------+   |
    |  |Core 3|  |  IMC |  |  L3  |   |     |  |Core 7|  |  IMC |  |  L3  |   |
    |  +------+  +------+  +------+   |     |  +------+  +------+  +------+   |
    |               |                  |     |               |                  |
    |          +----+-----+            |     |          +----+-----+            |
    |          | LOCAL     |            |     |          | LOCAL     |            |
    |          | MEMORY    |            |     |          | MEMORY    |            |
    |          | (32 GB)   |            |     |          | (32 GB)   |            |
    |          +-----------+            |     |          +-----------+            |
    |                                  |     |                                  |
    +----------------+-----------------+     +----------------+-----------------+
                     |          INTERCONNECT (QPI/UPI)        |
                     +========================================+

    Access latencies:
    +----------------------------+------------+
    | Access Type                | Latency    |
    +----------------------------+------------+
    | Local memory (same socket) | ~80 ns     |
    | Remote memory (other sock) | ~140 ns    |
    +----------------------------+------------+

    Remote access is ~1.5-2x slower!

    NUMA-aware programming:
    // Linux: pin thread to a specific NUMA node
    numactl --cpunodebind=0 --membind=0 ./my_program

    // In code:
    #include <numa.h>
    void *ptr = numa_alloc_onnode(size, node_id);
```

> **Key Takeaway**
> Virtual memory provides process isolation and the illusion of a large contiguous address
> space, but at a cost: every memory access requires an address translation. The TLB caches
> translations to keep this fast. For large working sets, huge pages are essential to avoid
> TLB thrashing. On multi-socket systems, NUMA awareness can mean the difference between
> 80 ns and 140 ns memory access -- a 75% penalty for getting it wrong.

---

## 7. Modern CPU Features

### 7.1 Simultaneous Multithreading (SMT) / Hyper-Threading

A single CPU core has many execution units, but one thread rarely keeps them all busy (due
to cache misses, dependencies, branch mispredictions). SMT runs two (or more) hardware
threads on one core, sharing execution units.

```
    SIMULTANEOUS MULTITHREADING (SMT / Hyper-Threading)
    ====================================================

    WITHOUT SMT (single thread per core):

    Execution Units:  ALU1  ALU2  FPU   LOAD  STORE
    Cycle 1:          [I1]  [  ]  [  ]  [I2]  [  ]    <-- 2/5 units busy
    Cycle 2:          [  ]  [  ]  [I3]  [  ]  [  ]    <-- 1/5 units busy
    Cycle 3:          [I4]  [I5]  [  ]  [  ]  [  ]    <-- 2/5 units busy
    Average utilization: ~33%

    WITH SMT (2 threads per core):

    Execution Units:  ALU1  ALU2  FPU   LOAD  STORE
    Cycle 1:          [A1]  [B1]  [B2]  [A2]  [B3]    <-- 5/5 busy!
    Cycle 2:          [B4]  [A3]  [A4]  [B5]  [A5]    <-- 5/5 busy!
    Cycle 3:          [A6]  [A7]  [B6]  [B7]  [A8]    <-- 5/5 busy!
    Average utilization: ~80-90%

    Thread A and Thread B SHARE:
    - Execution units (ALU, FPU, load/store)
    - Caches (L1, L2)
    - Branch predictor entries
    - TLB entries

    Thread A and Thread B have SEPARATE:
    - Architectural register sets
    - Program counters
    - Return address stacks
    - Some predictor state

    Typical SMT performance gain: 20-30% total throughput increase
    (NOT 2x, because threads compete for shared resources)

    SMT implementations:
    +---------------------+-------------------+
    | Vendor              | Threads per core  |
    +---------------------+-------------------+
    | Intel (Hyper-Thread)| 2 (most models)   |
    | AMD (SMT)           | 2                 |
    | IBM POWER10         | 4 or 8            |
    | Sun/Oracle SPARC T5 | 8                 |
    | Apple M-series      | 0 (no SMT!)       |
    +---------------------+-------------------+
```

### 7.2 SIMD: Single Instruction, Multiple Data

Instead of operating on one number at a time, SIMD instructions operate on a _vector_ of
numbers simultaneously.

```
    SCALAR vs. SIMD ADDITION
    ========================

    SCALAR (one add at a time):
    A[0] + B[0] = C[0]    cycle 1
    A[1] + B[1] = C[1]    cycle 2
    A[2] + B[2] = C[2]    cycle 3
    A[3] + B[3] = C[3]    cycle 4

    SIMD (four adds at once, SSE with 128-bit registers):
    +--------+--------+--------+--------+
    | A[0]   | A[1]   | A[2]   | A[3]   |   128-bit register
    +--------+--------+--------+--------+
        +        +        +        +
    +--------+--------+--------+--------+
    | B[0]   | B[1]   | B[2]   | B[3]   |   128-bit register
    +--------+--------+--------+--------+
        =        =        =        =
    +--------+--------+--------+--------+
    | C[0]   | C[1]   | C[2]   | C[3]   |   128-bit register
    +--------+--------+--------+--------+

    One instruction, one cycle, FOUR results!
```

**x86 SIMD instruction set evolution:**

```
    SIMD EVOLUTION ON x86
    =====================

    +----------+------+-------------+----------------------------------+
    | Name     | Year | Width       | Key Features                     |
    +----------+------+-------------+----------------------------------+
    | MMX      | 1997 | 64-bit      | Integer only, shared FP regs     |
    | SSE      | 1999 | 128-bit     | 4x float, new XMM registers      |
    | SSE2     | 2001 | 128-bit     | 2x double, integer on XMM        |
    | SSE3     | 2004 | 128-bit     | Horizontal ops, complex math     |
    | SSE4     | 2006 | 128-bit     | String ops, dot product           |
    | AVX      | 2011 | 256-bit     | 8x float, 4x double, YMM regs   |
    | AVX2     | 2013 | 256-bit     | Integer on 256-bit, FMA, gather  |
    | AVX-512  | 2017 | 512-bit     | 16x float, 8x double, mask regs |
    | AMX      | 2023 | Tile-based  | Matrix multiply (AI workloads)   |
    +----------+------+-------------+----------------------------------+

    Register widths:
    XMM0-XMM15:   128-bit  (SSE)
    YMM0-YMM15:   256-bit  (AVX, lower 128 = XMM)
    ZMM0-ZMM31:   512-bit  (AVX-512, lower 256 = YMM)

    +----+----+----+----+----+----+----+----+----+----+----+----+----+----+----+----+
    |                              ZMM0 (512-bit)                                   |
    |                   +----+----+----+----+----+----+----+----+                    |
    |                   |         YMM0 (256-bit)             |                      |
    |                   |    +----+----+----+----+           |                      |
    |                   |    |  XMM0 (128-bit)  |           |                      |
    +----+----+----+----+----+----+----+----+----+----+----+----+----+----+----+----+
```

**SIMD code example (C with intrinsics):**

```c
#include <immintrin.h>

// Add two arrays of 8 floats using AVX
void add_arrays_avx(float *a, float *b, float *c, int n) {
    for (int i = 0; i < n; i += 8) {
        __m256 va = _mm256_load_ps(&a[i]);   // load 8 floats from a
        __m256 vb = _mm256_load_ps(&b[i]);   // load 8 floats from b
        __m256 vc = _mm256_add_ps(va, vb);   // add 8 pairs at once
        _mm256_store_ps(&c[i], vc);          // store 8 results to c
    }
}

// Without SIMD (scalar):
void add_arrays_scalar(float *a, float *b, float *c, int n) {
    for (int i = 0; i < n; i++) {
        c[i] = a[i] + b[i];                 // one at a time
    }
}

// AVX version: ~8x throughput improvement for this operation
```

### 7.3 Hardware Prefetching

The CPU automatically detects sequential and strided access patterns and fetches cache lines
before they are needed:

```
    HARDWARE PREFETCHING
    ====================

    Sequential access pattern detected:
    Access: [Line 0] [Line 1] [Line 2] [Line 3] ...
    Prefetch:                           ^-- Hardware starts prefetching
                                            Line 4, 5, 6 ahead of time

    Stride pattern detected:
    Access: [Line 0] [Line 8] [Line 16] [Line 24] ...
    Prefetch:                            ^-- Detects stride of 8 lines
                                             Prefetches Line 32, 40, etc.

    Prefetchers in a modern CPU (Intel):
    +---------------------+----------------------------------+
    | Prefetcher          | What it detects                  |
    +---------------------+----------------------------------+
    | L1 Streamer         | Sequential/strided in L1-D       |
    | L1 IP-based         | Per-instruction access patterns  |
    | L2 Streamer         | Sequential streams into L2       |
    | L2 Adjacent Line    | Prefetches next cache line       |
    +---------------------+----------------------------------+

    Software prefetch hints:
    __builtin_prefetch(&data[i + 64], 0, 3);  // GCC
    _mm_prefetch(&data[i + 64], _MM_HINT_T0); // SSE intrinsic

    // Arguments: address, read(0)/write(1), temporal locality (0=none, 3=high)
```

### 7.4 Memory Ordering and Barriers

Modern CPUs reorder memory operations for performance. On x86, the model is relatively
strong (Total Store Ordering), but other architectures (ARM, RISC-V) have weaker models.

```
    MEMORY ORDERING MODELS
    ======================

    What the programmer wrote:     What the CPU might actually do:

    Store A = 1                    Store B = 2   (reordered!)
    Store B = 2                    Store A = 1
    Load  X = C                    Load  X = C
    Load  Y = D                    Load  Y = D   (loads not reordered on x86)

    x86 (TSO - Total Store Ordering):
    - Loads are NOT reordered with other loads     (Load-Load: ordered)
    - Stores are NOT reordered with other stores   (Store-Store: ordered)
    - Loads are NOT reordered with older stores     (Load after Store: ordered)
    - Stores CAN be reordered with older loads     (Store after Load: may reorder!)
    - Summary: Only Store-Load reordering is allowed

    ARM / RISC-V (Weak ordering):
    - ALL reorderings are possible unless you use explicit barriers
    - Load-Load, Load-Store, Store-Load, Store-Store all can reorder

    MEMORY BARRIERS (FENCES):

    x86:
    MFENCE  -- full fence (prevents all reordering across the fence)
    SFENCE  -- store fence (orders stores only)
    LFENCE  -- load fence (orders loads only, also serializes execution)

    ARM:
    DMB     -- data memory barrier
    DSB     -- data synchronization barrier
    ISB     -- instruction synchronization barrier

    C/C++ atomic operations:
    std::atomic<int> x;
    x.store(42, std::memory_order_release);    // all prior writes visible
    int val = x.load(std::memory_order_acquire); // all subsequent reads see latest
    std::atomic_thread_fence(std::memory_order_seq_cst); // full fence
```

### 7.5 Modern CPU Core: Putting It All Together

```
    MODERN CPU CORE (simplified block diagram)
    ===========================================

    +------------------------------------------------------------------+
    |                         FRONT END                                 |
    |  +------------+   +------------+   +-------------+               |
    |  | Branch     |-->| Instruction|-->| Instruction  |              |
    |  | Predictor  |   | Fetch Unit |   | Decode       |              |
    |  | (TAGE+)    |   | (L1-I $)   |   | (4-6 wide)   |              |
    |  +------------+   +------------+   +------+-------+              |
    |                                           |                      |
    |                                    +------v-------+              |
    |                                    | Micro-op     |              |
    |                                    | Queue/Cache  |              |
    |                                    +------+-------+              |
    +------------------------------------------------------------------+
                                                |
    +------------------------------------------------------------------+
    |                       EXECUTION ENGINE                            |
    |  +-------------+   +------------------+                          |
    |  | Register    |-->| Reorder Buffer   |                          |
    |  | Rename (RAT)|   | (224-630 entries)|                          |
    |  +-------------+   +--------+---------+                          |
    |                             |                                    |
    |  +----------+----------+----------+----------+----------+        |
    |  |   RS 0   |   RS 1   |   RS 2   |   RS 3   |   RS 4   |       |
    |  +----+-----+----+-----+----+-----+----+-----+----+-----+       |
    |       |          |          |          |          |               |
    |  +----v---+ +----v---+ +----v---+ +----v---+ +----v---+          |
    |  | INT    | | INT    | | FP/VEC | | LOAD   | | STORE  |          |
    |  | ALU 0  | | ALU 1  | | UNIT   | | UNIT   | | UNIT   |          |
    |  | +MUL   | | +DIV   | | +SIMD  | | (2-3   | | (1-2   |          |
    |  +--------+ +--------+ +--------+ | ports)  | | ports) |          |
    |                                   +--------+ +--------+          |
    +------------------------------------------------------------------+
                                                |
    +------------------------------------------------------------------+
    |                        MEMORY SUBSYSTEM                           |
    |  +--------+     +--------+     +---------+                       |
    |  | L1-D $ |---->| L2 $   |---->| L3 $    |----> DRAM             |
    |  | 32-48KB|     |256KB-  |     | 8-64 MB |     (Memory           |
    |  | 4-5 cyc|     | 2MB    |     | 30-50   |      Controller)      |
    |  |        |     |12 cyc  |     | cyc     |                       |
    |  +--------+     +--------+     +---------+                       |
    |  +--------+     +--------+                                       |
    |  | L1 DTLB|     | L2 TLB |                                       |
    |  | 64-96  |     | 1024-  |                                       |
    |  | entries|     | 2048   |                                       |
    |  +--------+     +--------+                                       |
    +------------------------------------------------------------------+
```

> **Key Takeaway**
> Modern CPUs are massively parallel machines at the instruction level. SMT squeezes more
> utilization from execution units. SIMD processes 4-16 data elements per instruction.
> Hardware prefetching hides memory latency for predictable patterns. Memory ordering rules
> ensure correct multithreaded behavior but vary dramatically between x86 and ARM -- code
> that works on x86 may break on ARM due to weaker ordering guarantees.

---

## 8. x86 vs. ARM vs. RISC-V: ISA Comparison

### 8.1 CISC vs. RISC Philosophy

The two fundamental approaches to instruction set design:

```
    CISC vs. RISC PHILOSOPHY
    ========================

    CISC (Complex Instruction Set Computer):
    "Give the programmer powerful, complex instructions"

    + Fewer instructions needed per program (higher code density)
    + Complex operations in a single instruction (e.g., REP MOVSB)
    - Variable-length instructions (hard to decode in parallel)
    - Complex instructions take many cycles
    - Modern CISC CPUs decode to micro-ops internally (RISC-like core)

    Example: x86 "REP MOVSB" -- copies a block of memory in one instruction
    (internally, the CPU breaks this into many micro-operations)

    RISC (Reduced Instruction Set Computer):
    "Keep instructions simple and uniform"

    + Fixed-length instructions (easy to decode in parallel)
    + Simple instructions complete in 1 cycle
    + Easier to pipeline and optimize
    - More instructions needed per program (lower code density)
    - Load/store architecture (cannot operate directly on memory)

    Example: ARM -- to add a value in memory to a register:
    LDR  R1, [R2]      ; load from memory into register
    ADD  R0, R0, R1    ; add registers
    (Two simple instructions instead of one complex one)
```

### 8.2 x86 / x86-64 (Intel, AMD)

```
    x86-64 ARCHITECTURE OVERVIEW
    ============================

    History:
    1978: Intel 8086 (16-bit)
    1985: Intel 80386 (32-bit, "IA-32")
    2003: AMD64 / x86-64 (64-bit, by AMD!)
    2024: Intel APX (extended registers, new features)

    Key characteristics:
    - CISC design (variable-length instructions, 1-15 bytes)
    - Internally decoded to micro-ops (RISC-like execution)
    - 16 general-purpose registers (RAX-R15), 64-bit
    - Rich SIMD: SSE, AVX, AVX2, AVX-512
    - Backward compatible back to 1978 (can still run 8086 code!)
    - Complex addressing modes: [base + index*scale + displacement]

    Registers:
    +--------+--------+--------+--------+
    | 64-bit | 32-bit | 16-bit | 8-bit  |
    +--------+--------+--------+--------+
    | RAX    | EAX    | AX     | AL, AH |
    | RBX    | EBX    | BX     | BL, BH |
    | RCX    | ECX    | CX     | CL, CH |
    | RDX    | EDX    | DX     | DL, DH |
    | RSI    | ESI    | SI     | SIL    |
    | RDI    | EDI    | DI     | DIL    |
    | RSP    | ESP    | SP     | SPL    |
    | RBP    | EBP    | BP     | BPL    |
    | R8-R15 | R8D..  | R8W..  | R8B..  |
    +--------+--------+--------+--------+

    Instruction encoding (variable length, 1-15 bytes):
    +--------+--------+--------+--------+-----+-----+----------+
    | Prefix | REX    | Opcode | ModR/M | SIB | Disp| Immediate|
    | (opt)  | (opt)  | 1-3B   | (opt)  |(opt)|(opt)| (opt)    |
    +--------+--------+--------+--------+-----+-----+----------+

    Strengths:
    - Massive software ecosystem (Windows, Linux, most server software)
    - Highest single-thread performance (Intel/AMD compete fiercely)
    - Richest SIMD support (AVX-512)
    - Excellent backward compatibility

    Weaknesses:
    - High power consumption (complex decoder, compatibility baggage)
    - Variable-length instructions complicate parallel decode
    - Patent/licensing complexity
```

### 8.3 ARM (Arm Holdings)

```
    ARM ARCHITECTURE OVERVIEW
    =========================

    History:
    1985: ARM1 (Acorn RISC Machine)
    1990: ARM Ltd. founded (licensing model)
    2011: ARMv8-A (64-bit, "AArch64")
    2021: ARMv9 (SVE2, security extensions)
    2020: Apple M1 proves ARM can match/beat x86 performance

    Key characteristics:
    - RISC design (fixed 32-bit instructions in AArch64)
    - Load/store architecture (no memory operands in ALU instructions)
    - 31 general-purpose registers (X0-X30), 64-bit
    - Conditional execution (predicated instructions)
    - NEON (128-bit SIMD) + SVE/SVE2 (scalable vector, 128-2048 bit)
    - Licensing model: Arm designs, others manufacture

    Registers:
    +--------+--------+----------------------------------+
    | 64-bit | 32-bit | Purpose                          |
    +--------+--------+----------------------------------+
    | X0-X7  | W0-W7  | Arguments and return values      |
    | X8     | W8     | Indirect result location          |
    | X9-X15 | W9-W15 | Temporary (caller-saved)          |
    | X16-X17|W16-W17 | Intra-procedure call scratch     |
    | X18    | W18    | Platform register                 |
    | X19-X28|W19-W28 | Callee-saved                     |
    | X29    | W29    | Frame pointer                     |
    | X30    | W30    | Link register (return address)    |
    | SP     | WSP    | Stack pointer                     |
    | XZR    | WZR    | Zero register (reads as 0)        |
    | PC     | --     | Program counter (not GP register) |
    +--------+--------+----------------------------------+

    Instruction encoding (fixed 32-bit):
    +--------+--------+--------+--------+
    |  31-28 |  27-25 |  24-21 |  20-0  |
    | Cond   | Op     | Opcode | Operands|
    +--------+--------+--------+--------+
    Every instruction is exactly 4 bytes. Easy to decode in parallel.

    Strengths:
    - Excellent performance per watt (dominates mobile, growing in servers)
    - Clean ISA design (no legacy baggage)
    - Fixed-length instructions enable wide decode
    - SVE: vector-length-agnostic SIMD (code works on any vector width)
    - Apple Silicon: M1/M2/M3/M4 prove desktop/laptop viability

    Weaknesses:
    - Smaller server software ecosystem (growing rapidly)
    - Lower code density than x86 for some workloads
    - Weak memory ordering (harder to write correct concurrent code)
    - Licensing fragmentation (many different implementations)
```

### 8.4 RISC-V (Open Standard)

```
    RISC-V ARCHITECTURE OVERVIEW
    ============================

    History:
    2010: Created at UC Berkeley
    2015: RISC-V Foundation established
    2019: Ratified base ISA specifications
    2024: Growing commercial adoption (SiFive, StarFive, Qualcomm)

    Key characteristics:
    - Open-source ISA (no licensing fees, anyone can implement)
    - Modular design: base ISA + optional extensions
    - Clean-slate RISC design (no backward compatibility burden)
    - 32 general-purpose registers (x0-x31), x0 hardwired to 0
    - Fixed 32-bit base instructions + 16-bit compressed extension (C)
    - Vector extension (V): similar to ARM SVE, length-agnostic

    Base ISA variants:
    +--------+----------------------------------+
    | Name   | Description                      |
    +--------+----------------------------------+
    | RV32I  | 32-bit base integer              |
    | RV64I  | 64-bit base integer              |
    | RV128I | 128-bit base integer (draft)     |
    +--------+----------------------------------+

    Standard extensions:
    +------+----------------------------------+
    | Ext  | Description                      |
    +------+----------------------------------+
    | M    | Integer multiply/divide          |
    | A    | Atomic operations                |
    | F    | Single-precision floating point  |
    | D    | Double-precision floating point  |
    | C    | Compressed (16-bit) instructions |
    | V    | Vector (scalable SIMD)           |
    | B    | Bit manipulation                 |
    | H    | Hypervisor                       |
    +------+----------------------------------+

    "RV64GC" = RV64I + M + A + F + D + C (General purpose + Compressed)
    This is the "standard" configuration for Linux-capable RISC-V chips.

    Registers:
    +--------+--------+----------------------------------+
    | Name   | ABI    | Purpose                          |
    +--------+--------+----------------------------------+
    | x0     | zero   | Hardwired zero                   |
    | x1     | ra     | Return address                   |
    | x2     | sp     | Stack pointer                    |
    | x3     | gp     | Global pointer                   |
    | x4     | tp     | Thread pointer                   |
    | x5-x7  | t0-t2  | Temporaries                      |
    | x8     | s0/fp  | Saved register / Frame pointer   |
    | x9     | s1     | Saved register                   |
    | x10-x11| a0-a1  | Arguments / Return values        |
    | x12-x17| a2-a7  | Arguments                        |
    | x18-x27| s2-s11 | Saved registers                  |
    | x28-x31| t3-t6  | Temporaries                      |
    +--------+--------+----------------------------------+

    Strengths:
    - Completely open (no patents, no licensing fees)
    - Clean, modern design (learned from 40 years of ISA history)
    - Highly modular (customize for your use case)
    - Growing ecosystem (Linux, GCC, LLVM, QEMU all support it)
    - Ideal for embedded, IoT, education, and custom accelerators

    Weaknesses:
    - No high-performance implementations yet matching Apple/Intel/AMD
    - Fragmentation risk (too many optional extensions)
    - Immature software ecosystem compared to x86/ARM
    - Specification still evolving in some areas
```

### 8.5 Head-to-Head Comparison

```
    ISA COMPARISON TABLE
    ====================

    +---------------------+-----------------+-----------------+-----------------+
    | Feature             | x86-64          | ARM (AArch64)   | RISC-V (RV64)   |
    +---------------------+-----------------+-----------------+-----------------+
    | Type                | CISC            | RISC            | RISC            |
    | Instruction length  | 1-15 bytes      | 4 bytes (fixed) | 4B (+ 2B compr.)|
    | GP Registers        | 16              | 31              | 31 (+ zero reg)  |
    | SIMD Registers      | 32 (ZMM 512b)  | 32 (128b NEON)  | 32 (V ext, var.) |
    | Addressing modes    | Complex         | Simple          | Simple          |
    | Condition codes     | FLAGS register  | NZCV flags      | No flags!       |
    | Branch approach     | Compare + Jump  | Compare + Jump  | Compare + Branch|
    | Licensing           | Intel/AMD only  | Arm licenses    | Open (free!)    |
    | Decode complexity   | Very High       | Low             | Low             |
    | Code density        | Good            | Good            | Good (with C)   |
    | Memory ordering     | Strong (TSO)    | Weak            | Weak (RVWMO)    |
    | Endianness          | Little          | Bi (usually LE) | Little          |
    | Peak perf (2024)    | Very High       | Very High       | Moderate        |
    | Power efficiency    | Moderate        | Excellent       | Good            |
    +---------------------+-----------------+-----------------+-----------------+
```

### 8.6 The Current Landscape (2024-2025)

```
    WHERE EACH ISA DOMINATES
    ========================

    +------------------+----------------------------------------------------+
    | Segment          | Dominant ISA | Notes                               |
    +------------------+--------------+-------------------------------------+
    | Smartphones      | ARM          | 99%+ share, Snapdragon/Exynos/etc. |
    | Tablets           | ARM          | Apple iPad, Android tablets         |
    | Laptops          | x86 + ARM    | x86 still leads, Apple M-series    |
    |                  |              | growing, Snapdragon X Elite         |
    | Desktops         | x86          | Gaming, workstations               |
    | Servers          | x86 + ARM    | x86 dominates, ARM growing fast    |
    |                  |              | (AWS Graviton, Ampere, NVIDIA Grace)|
    | Supercomputers   | x86 + ARM    | Fugaku (ARM), most others x86+GPU |
    | Embedded/IoT     | ARM + RISC-V | ARM dominates, RISC-V growing fast |
    | AI Accelerators  | Custom       | Custom ISAs (TPU, etc.) + ARM host |
    | Networking       | ARM + RISC-V | RISC-V gaining in SmartNICs        |
    | Automotive       | ARM + RISC-V | RISC-V mandated by some OEMs       |
    +------------------+--------------+-------------------------------------+

    Key trends:
    1. ARM is eating into x86 server market (AWS Graviton offers 40% better
       price-performance for many workloads)
    2. Apple proved ARM can match x86 at the high end with M-series chips
    3. RISC-V is the fastest-growing ISA in embedded/IoT
    4. x86 remains king for legacy software compatibility and peak ST perf
    5. Heterogeneous computing (CPU+GPU+accelerator) matters more than ISA
```

> **Key Takeaway**
> The CISC vs. RISC debate is largely academic in 2025. Modern x86 CPUs decode CISC
> instructions into RISC-like micro-ops internally, so both approaches converge at the
> execution level. What matters in practice is the implementation quality (Apple M-series,
> Intel, AMD), the software ecosystem, and power efficiency requirements. RISC-V is the
> exciting newcomer -- open-source, modular, and growing fast, but not yet competitive
> at the high-performance end. For CPU/GPU programming, understanding the memory model
> differences (strong x86 TSO vs. weak ARM/RISC-V ordering) is more important than the
> ISA itself.

---

## Summary: The Full Picture

```html preview title="Summary: The Full Picture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Summary: The Full Picture</title>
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
    <p class="eyebrow">Steps · Frontier Tech</p>
    <h1>Summary: The Full Picture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-computer-architecture-5-5-title 01-computer-architecture-5-5-desc">
        <title id="01-computer-architecture-5-5-title">Summary: The Full Picture</title>
        <desc id="01-computer-architecture-5-5-desc">Steps diagram for Summary: The Full Picture illustrating relationships across C / C++ / Rust Source Code, Compiler -&gt; Machine Code (x86-64 / ARM64 / RISC-V), 1. FRONT END Branch Predictor (TAGE) -&gt; Instruction Fetch (L1-</desc>
        <defs>
          <pattern id="01-computer-architecture-5-5-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-computer-architecture-5-5-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-computer-architecture-5-5-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-computer-architecture-5-5-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-computer-architecture-5-5-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-computer-architecture-5-5-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: C / C++ / Rust Source Code">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">C / C++ / Rust Source Code</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Compiler -&gt; Machine Code…">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Compiler -&gt; Machine Code…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: FRONT END">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FRONT END</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Branch Predictor (TAGE) -&gt;</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Instruction Fetch (L1-I$) -&gt; Decod…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: OUT-OF-ORDER ENGINE">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OUT-OF-ORDER ENGINE</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Register Rename (RAT) -&gt;</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Reservation Stations -&gt; Execution…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: MEMORY SUBSYSTEM">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MEMORY SUBSYSTEM</text>
          <text class="dd-txt-muted" x="1088" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">L1-D$ (1ns) -&gt; L2$ (5ns) -&gt; L3$</text>
          <text class="dd-txt-muted" x="1088" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(20ns) -&gt; DRAM (100ns) · + TLB Vir…</text>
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

Every optimization technique we will study in the rest of this guide -- SIMD vectorization,
cache-friendly data layouts, lock-free programming, GPU offloading -- exploits one or more
of these architectural features. The hardware _wants_ to run your code fast; you just need
to write code that works _with_ the architecture instead of against it.

---

## Common Interview Questions

### Fundamentals

**Q1: Explain the fetch-decode-execute cycle.**
A: The CPU repeatedly (1) fetches the instruction at the address in the Program Counter from
memory, (2) decodes the instruction to determine the operation and operands, (3) executes
the operation in the ALU, and (4) writes the result back to a register or memory. The PC
is then advanced to the next instruction and the cycle repeats.

**Q2: What is the von Neumann bottleneck? How do modern CPUs mitigate it?**
A: Instructions and data share the same memory bus, so the CPU cannot fetch an instruction
and access data simultaneously. Modern CPUs mitigate this with separate L1 instruction and
data caches (Modified Harvard architecture), multi-level cache hierarchies, hardware
prefetching, and out-of-order execution to overlap computation with memory access.

### Pipelining

**Q3: What is a pipeline hazard? Name all three types and one solution for each.**
A: (1) Data hazard (RAW dependency): solved by forwarding/bypassing. (2) Control hazard
(branch): solved by branch prediction. (3) Structural hazard (resource conflict): solved by
duplicating hardware resources (e.g., separate I-cache and D-cache).

**Q4: Why did Intel reduce pipeline depth from 31 stages (Prescott) to 14 stages (Core)?**
A: Deeper pipelines increase branch misprediction penalty (more stages to flush) and power
consumption (more pipeline registers). The 31-stage Pentium 4 Prescott suffered from both,
making it power-hungry with poor real-world performance despite high clock speeds. The
shorter pipeline of Intel Core traded clock speed for better IPC and power efficiency.

### Caches

**Q5: A programmer reports that their array processing code runs 10x slower when they change**
**the array stride from 1 to 16. Explain why.**
A: With stride 1, sequential access exploits spatial locality -- one cache line load (64
bytes) provides 16 consecutive int accesses. With stride 16, each access lands on a different
cache line, wasting 60 of the 64 bytes loaded. Additionally, the hardware prefetcher detects
sequential patterns easily but may struggle with large strides, causing more cache misses.

**Q6: What is false sharing? How do you fix it?**
A: False sharing occurs when two threads on different cores modify different variables that
happen to reside on the same cache line. Each write invalidates the other core's cache line,
causing constant cache misses despite no true data sharing. Fix by padding variables to
separate cache lines (use `alignas(64)` in C++ or `__attribute__((aligned(64)))` in GCC).

**Q7: Explain the MESI protocol. What happens when Core 0 writes to a cache line that Core 1**
**has in Shared state?**
A: MESI has four states: Modified, Exclusive, Shared, Invalid. When Core 0 writes to a
Shared line, it sends an invalidation message on the bus. Core 1's copy transitions to
Invalid. Core 0's copy transitions to Modified. If Core 1 later reads the line, it must
obtain the updated data from Core 0 (which writes back and both transition to Shared).

### Branch Prediction

**Q8: Why is sorted data faster to process than unsorted data when using conditional branches?**
A: With sorted data, branch outcomes form a predictable pattern (e.g., all true then all
false). The 2-bit saturating counter branch predictor learns this pattern and achieves nearly
100% accuracy. With unsorted data, branch outcomes appear random, and the predictor
achieves only ~50% accuracy. Each misprediction costs 15-20 cycles of pipeline flush and
restart, devastating throughput.

**Q9: What is speculative execution? What security implications does it have?**
A: The CPU executes instructions along the predicted branch path before knowing if the
prediction is correct. If wrong, results are discarded. Security implication: Spectre and
Meltdown attacks exploit speculative execution to leak data through cache side channels.
Speculated memory reads leave traces in the cache that can be measured even after the
speculation is rolled back, allowing attackers to read memory they should not have access to.

### Virtual Memory

**Q10: Why are huge pages beneficial for database workloads?**
A: Databases typically have large working sets (tens of GB). With 4 KB pages, a 10 GB
working set requires 2.6 million TLB entries, far exceeding TLB capacity (typically
1024-2048 entries at L2 TLB), causing frequent TLB misses. Each TLB miss requires a 4-level
page table walk (~400 ns). With 2 MB huge pages, the same working set needs only 5120 TLB
entries, dramatically reducing misses. With 1 GB huge pages, only 10 entries are needed.

**Q11: What is NUMA? Why does it matter for performance?**
A: NUMA (Non-Uniform Memory Access) means that in multi-socket systems, memory access time
depends on which socket the memory is physically attached to. Local memory access (~80 ns)
is ~1.7x faster than remote access (~140 ns). NUMA-aware programs allocate memory on the
same node as the thread that will access it, using APIs like `numactl` or `numa_alloc_onnode`.

### Architecture Comparison

**Q12: What is the key difference between x86 and ARM memory ordering models?**
A: x86 uses TSO (Total Store Ordering), which only allows Store-Load reordering. This means
most single-threaded lock-free algorithms "just work" on x86. ARM uses a weak memory model
where all four types of reordering (Load-Load, Load-Store, Store-Load, Store-Store) are
possible. Code that is correct on x86 may have race conditions on ARM unless explicit memory
barriers (DMB/DSB) or C++ atomic operations with appropriate memory orderings are used.

**Q13: How does a CISC (x86) CPU achieve comparable pipeline efficiency to a RISC (ARM) CPU**
**despite having variable-length instructions?**
A: Modern x86 CPUs use a "crack" or "decode" stage that translates variable-length CISC
instructions into fixed-length micro-ops (uops) internally. These micro-ops are then
processed by a RISC-like out-of-order execution engine. Additionally, x86 CPUs use a
micro-op cache (Intel DSQ/uop cache) that stores previously decoded micro-ops, bypassing
the complex decode stage on repeated execution (loops). This makes the steady-state execution
efficiency comparable to RISC designs.

---

## What is Next?

In **Chapter 02: CPU Optimization**, we will apply everything from this chapter to write
code that exploits the hardware. You will learn to:

- Use SIMD intrinsics for 4-16x throughput on data-parallel operations
- Structure data for cache-friendly access patterns
- Write branchless code that avoids misprediction penalties
- Align memory for optimal cache line and SIMD usage
- Use compiler flags and profile-guided optimization
- Measure and reason about performance with hardware counters

The architecture knowledge from this chapter is not abstract trivia -- it is the foundation
for every performance decision you will make as a CPU/GPU programmer.
