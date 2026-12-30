# CPU/GPU Programming: From Zero to Expert

## Why This Guide Exists

CPU and GPU programming is the foundation of high-performance computing. From video games to AI training, from scientific simulations to cryptocurrency mining, understanding how to write code that fully exploits hardware is one of the most valuable skills in software engineering. This guide takes you from having zero hardware programming experience to understanding and writing production-grade parallel code that squeezes every ounce of performance from modern processors.

---

## The Hardware Programming Landscape

```html preview title="The Hardware Programming Landscape"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Hardware Programming Landscape</title>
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
      max-width: 1252px;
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
    svg { display: block; width: 100%; min-width: 1252px; }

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
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>The Hardware Programming Landscape</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1252 432" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-roadmap-0-0-title 00-roadmap-0-0-desc">
        <title id="00-roadmap-0-0-title">The Hardware Programming Landscape</title>
        <desc id="00-roadmap-0-0-desc">Architecture diagram for The Hardware Programming Landscape illustrating relationships across HIGH-PERFORMANCE COMPUTING Scientific simulation, Weather/climate, Molecular dynamics, CFD, Particle physics, AI / DEEP LEARNI</desc>
        <defs>
          <pattern id="00-roadmap-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-roadmap-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-roadmap-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-roadmap-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-roadmap-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-roadmap-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="1108" height="316" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CPU / GPU PROGRAMMING…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: HIGH-PERFORMANCE COMPUTING, AI / DEEP LEARNING, GRAPHICS / GAMING">
          <rect class="dd-mask" x="88" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="76" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="204" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HIGH-PERFORMANCE COMPUTING</text>
          <text class="dd-txt-muted" x="204" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Scientific simulation,</text>
          <text class="dd-txt-muted" x="204" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Weather/climate, Molecular dynamics…</text>
          <text class="dd-wm-accent" x="312" y="154" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="372" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="76" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AI / DEEP LEARNING</text>
          <text class="dd-txt-muted" x="488" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Training (PyTorch/TF), Inference</text>
          <text class="dd-txt-muted" x="488" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">engines, Custom CUDA kernels, Tensor…</text>
          <rect class="dd-mask" x="656" y="76" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="76" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="768" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GRAPHICS / GAMING</text>
          <text class="dd-txt-muted" x="768" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Real-time rendering, Ray tracing,</text>
          <text class="dd-txt-muted" x="768" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Shaders, Vulkan / DirectX / Metal</text>
          <rect class="dd-mask" x="932" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="932" y="76" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="940" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="954" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1048" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FINANCE / CRYPTO</text>
          <text class="dd-txt-muted" x="1048" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Monte Carlo options pricing, Risk</text>
          <text class="dd-txt-muted" x="1048" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">simulation, Low-latency HFT, Cryptog…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: SYSTEMS / EMBEDDED, DATA ENGINEERING">
          <rect class="dd-mask" x="368" y="264" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="264" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="270" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="279" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="484" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SYSTEMS / EMBEDDED</text>
          <text class="dd-txt-muted" x="484" y="321" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">OS kernels, Drivers, FPGA</text>
          <text class="dd-txt-muted" x="484" y="334" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">programming, Embedded real-time DSP</text>
          <rect class="dd-mask" x="652" y="264" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="652" y="264" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="660" y="270" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="674" y="279" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="768" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DATA ENGINEERING</text>
          <text class="dd-txt-muted" x="768" y="321" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">GPU-accelerated analytics</text>
          <text class="dd-txt-muted" x="768" y="334" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(RAPIDS/cuDF), Apache Arrow/DataFusi…</text>
        </g>
        <line class="dd-rule" x1="40" y1="380" x2="1212" y2="380" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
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

---

## Learning Path Overview

### Phase 1: Hardware Foundations (Chapters 01-02)

**Goal**: Understand how CPUs actually work at the hardware level, and learn to write code that works _with_ the hardware instead of against it.

```
01-COMPUTER-ARCHITECTURE          02-CPU-OPTIMIZATION
+---------------------------+     +---------------------------+
| Von Neumann Architecture   |     | SIMD / Vectorization       |
| Instruction Pipeline       |     | Cache-Friendly Code        |
| Cache Hierarchy (L1/L2/L3) |     | Branch Prediction          |
| Branch Prediction           |     | Memory Alignment           |
| Out-of-Order Execution     |     | Compiler Optimizations     |
| Memory Hierarchy            |     | Profiling-Guided Tuning    |
+---------------------------+     +---------------------------+
```

You cannot write fast code without understanding:

- **How** the CPU executes instructions (pipelining, superscalar, out-of-order)
- **Where** data lives (registers, L1/L2/L3 cache, RAM, disk)
- **Why** certain access patterns are 100x faster than others (cache lines, prefetching)
- **What** the compiler does and doesn't optimize for you

### Phase 2: GPU Foundations (Chapters 03-04)

**Goal**: Understand the GPU execution model and write your first CUDA programs.

```
03-GPU-ARCHITECTURE               04-CUDA-FUNDAMENTALS
+---------------------------+     +---------------------------+
| SIMT Execution Model       |     | Kernels, Threads, Blocks   |
| Streaming Multiprocessors  |     | Thread Indexing             |
| Warp Scheduling             |     | Device Memory Management   |
| GPU Memory Hierarchy       |     | Error Handling              |
| CPU vs GPU Tradeoffs       |     | Basic Parallel Patterns    |
| GPU Hardware Generations   |     | Host-Device Data Transfer  |
+---------------------------+     +---------------------------+
```

### Phase 3: Mastering GPU Programming (Chapters 05-07)

**Goal**: Write efficient GPU code by understanding advanced CUDA features, parallel algorithm design, and memory optimization.

```
05-CUDA-ADVANCED                  06-PARALLEL-ALGORITHMS
+---------------------------+     +---------------------------+
| Shared Memory              |     | Parallel Reduction         |
| CUDA Streams & Events     |     | Prefix Sum (Scan)          |
| Unified Memory             |     | Parallel Sort              |
| Cooperative Groups         |     | Histogram                  |
| Dynamic Parallelism        |     | Stencil Computations       |
| Warp-Level Primitives      |     | Map-Reduce on GPU          |
+---------------------------+     +---------------------------+

07-MEMORY-OPTIMIZATION
+---------------------------+
| Memory Coalescing          |
| Shared Memory Bank Conflicts|
| Texture & Constant Memory  |
| Cache Hierarchy Tuning     |
| Zero-Copy & Pinned Memory  |
| Memory Access Patterns     |
+---------------------------+
```

### Phase 4: Scaling & Portability (Chapters 08-09)

**Goal**: Scale GPU programs across multiple GPUs and across different hardware vendors.

```
08-MULTI-GPU-HPC                  09-HETEROGENEOUS-COMPUTING
+---------------------------+     +---------------------------+
| Multi-GPU Programming      |     | OpenCL                     |
| NCCL Collective Comms     |     | Vulkan Compute Shaders     |
| MPI + CUDA                 |     | SYCL / oneAPI              |
| GPU-Direct RDMA            |     | Apple Metal Compute        |
| SLURM & Job Scheduling    |     | WebGPU                     |
| Cloud GPU Clusters         |     | Portability Strategies     |
+---------------------------+     +---------------------------+
```

### Phase 5: Domain Applications (Chapters 10-12)

**Goal**: Apply CPU/GPU programming to real-world domains: AI, performance engineering, and custom hardware.

```
10-DEEP-LEARNING-HARDWARE        11-PROFILING-DEBUGGING
+---------------------------+     +---------------------------+
| Tensor Core Programming    |     | NVIDIA Nsight Systems      |
| Mixed Precision Training   |     | Nsight Compute             |
| Custom CUDA Kernels for DL |     | perf / VTune               |
| FlashAttention Explained   |     | cuda-memcheck              |
| Quantization & Inference   |     | Roofline Model Analysis    |
| Triton Compiler            |     | Flame Graphs               |
+---------------------------+     +---------------------------+

12-FPGA-CUSTOM-HARDWARE
+---------------------------+
| FPGA Architecture          |
| Verilog / VHDL Basics      |
| High-Level Synthesis (HLS) |
| FPGA vs GPU vs ASIC        |
| Custom AI Accelerators     |
| RISC-V & Open Hardware     |
+---------------------------+
```

### Phase 6: Practical Mastery (Chapters 13-14)

**Goal**: Master the toolchain and build portfolio projects.

```
13-TOOLS-LANGUAGES                14-PROJECTS-CAREER
+---------------------------+     +---------------------------+
| C for Systems Programming  |     | Matrix Multiply Optimizer  |
| C++ for Performance        |     | Ray Tracer on GPU          |
| Rust for Safe Parallelism  |     | Neural Network from Scratch|
| Assembly Fundamentals      |     | Particle Simulation        |
| Build Systems & Toolchains |     | Career Paths               |
| Linux Kernel Interfaces    |     | Interview Preparation      |
+---------------------------+     +---------------------------+
```

---

## The CPU vs GPU Mental Model

This is the single most important concept to internalize before diving in:

```
CPU: Few powerful cores, optimized for LATENCY
+-------------------------------------------------------+
|  Core 0          Core 1          Core 2     Core 3    |
|  +----------+    +----------+   +--------+  +------+  |
|  | ALU ALU  |    | ALU ALU  |   |ALU ALU |  |ALU   |  |
|  | ALU ALU  |    | ALU ALU  |   |ALU ALU |  |ALU   |  |
|  | Branch   |    | Branch   |   |Branch  |  |Branch|  |
|  | Predict  |    | Predict  |   |Predict |  |Pred  |  |
|  | Out-of-  |    | Out-of-  |   |Out-of- |  |OoO   |  |
|  | Order    |    | Order    |   |Order   |  |      |  |
|  | L1 Cache |    | L1 Cache |   |L1 Cache|  |L1    |  |
|  +----------+    +----------+   +--------+  +------+  |
|                  Large L2/L3 Cache                     |
|                  Sophisticated Control Logic            |
+-------------------------------------------------------+
   4-64 cores  |  High clock speed  |  Complex per-core

GPU: Thousands of simple cores, optimized for THROUGHPUT
+-------------------------------------------------------+
|  SM 0        SM 1        SM 2        ...    SM N      |
|  +------+   +------+    +------+           +------+   |
|  |■■■■■■|   |■■■■■■|   |■■■■■■|           |■■■■■■|   |
|  |■■■■■■|   |■■■■■■|   |■■■■■■|           |■■■■■■|   |
|  |■■■■■■|   |■■■■■■|   |■■■■■■|    ...    |■■■■■■|   |
|  |■■■■■■|   |■■■■■■|   |■■■■■■|           |■■■■■■|   |
|  |Shared |   |Shared |   |Shared |           |Shared |   |
|  |Memory |   |Memory |   |Memory |           |Memory |   |
|  +------+   +------+    +------+           +------+   |
|              High-Bandwidth Memory (HBM)               |
|              Simple Control, Massive Parallelism       |
+-------------------------------------------------------+
   1000s cores  |  Lower clock speed  |  Simple per-core

■ = one CUDA core (or shader processor)
```

**When to use which:**

| Workload                    | Best On | Why                                  |
| --------------------------- | ------- | ------------------------------------ |
| Sequential logic, branching | CPU     | Branch prediction, low latency       |
| Matrix multiplication       | GPU     | Embarrassingly parallel              |
| OS kernel, file I/O         | CPU     | Complex control flow                 |
| Image/video processing      | GPU     | Same operation on millions of pixels |
| Database queries (OLTP)     | CPU     | Random access, complex logic         |
| Machine learning training   | GPU     | Massive parallel linear algebra      |
| Web server request handling | CPU     | I/O-bound, complex routing           |
| Scientific simulation       | GPU     | Regular grid computations            |

---

## Key Metrics You'll Learn to Optimize

```
+-------------------------------------------------------------------+
|                    PERFORMANCE METRICS                              |
+-------------------------------------------------------------------+
|                                                                   |
|  LATENCY              THROUGHPUT            BANDWIDTH              |
|  Time for ONE         Operations per        Data moved per        |
|  operation            second                second                |
|                                                                   |
|  CPU L1 hit: ~1ns     CPU: ~100 GFLOPS     DDR5: ~50 GB/s       |
|  CPU L2 hit: ~5ns     GPU: ~30 TFLOPS      HBM3: ~3 TB/s        |
|  CPU L3 hit: ~20ns    (FP32)               PCIe 5: ~64 GB/s      |
|  RAM:       ~100ns                          NVLink: ~900 GB/s     |
|  SSD:       ~100μs                                                |
|  HDD:       ~10ms                                                  |
|                                                                   |
|  OCCUPANCY            ARITHMETIC            CACHE HIT             |
|  % of GPU             INTENSITY             RATE                   |
|  warps active         FLOPs per byte        % data found          |
|                       of memory accessed    in cache               |
|                                                                   |
|  Target: >50%         Compute-bound: >10    L1: >95%              |
|                       Memory-bound: <2      L2: >80%              |
|                                                                   |
+-------------------------------------------------------------------+
```

---

## Recommended Resources

### Books

| Book                                             | Author               | Focus                         |
| ------------------------------------------------ | -------------------- | ----------------------------- |
| _Computer Organization & Design_                 | Patterson & Hennessy | CPU architecture fundamentals |
| _Computer Architecture: A Quantitative Approach_ | Hennessy & Patterson | Advanced CPU architecture     |
| _Programming Massively Parallel Processors_      | Kirk & Hwu           | CUDA and GPU programming      |
| _CUDA by Example_                                | Sanders & Kandrot    | Hands-on CUDA introduction    |
| _The Art of Multiprocessor Programming_          | Herlihy & Shavit     | Concurrent algorithms         |
| _Is Parallel Programming Hard?_                  | Paul McKenney        | Linux kernel parallelism      |
| _What Every Programmer Should Know About Memory_ | Ulrich Drepper       | Memory systems deep dive      |

### Online Resources

| Resource                                    | Type              | Level         |
| ------------------------------------------- | ----------------- | ------------- |
| NVIDIA CUDA Documentation                   | Official docs     | All           |
| GTC (GPU Technology Conference) talks       | Video lectures    | Intermediate+ |
| Godbolt Compiler Explorer                   | Tool              | All           |
| NVIDIA Nsight tutorials                     | Performance tools | Intermediate  |
| MIT 6.172 (Performance Engineering)         | Course            | Intermediate  |
| CMU 15-418 (Parallel Computer Architecture) | Course            | Advanced      |
| Stanford CS149 (Parallel Computing)         | Course            | Intermediate  |

---

## What Makes This Field Hard

1. **Hardware complexity** - Modern CPUs have 10+ pipeline stages, multiple cache levels, branch predictors, prefetchers, and out-of-order execution units all operating simultaneously
2. **Invisible performance cliffs** - A single misaligned memory access or branch misprediction can cause a 10-100x slowdown that is invisible in the source code
3. **Parallel thinking** - Humans think sequentially; reasoning about thousands of concurrent threads requires rewiring your mental model
4. **Measurement discipline** - "Premature optimization is the root of all evil" - you must profile before optimizing, and micro-benchmarks often lie
5. **Hardware diversity** - Code optimized for one GPU generation may be suboptimal on the next; portability requires abstraction that often costs performance
6. **Debugging difficulty** - Race conditions, deadlocks, and non-deterministic behavior make parallel bugs extraordinarily hard to reproduce and fix
7. **Diminishing returns** - The last 10% of performance often requires 10x the engineering effort
8. **Rapidly evolving landscape** - New hardware (Tensor Cores, TPUs, NPUs) and programming models (Triton, SYCL, WebGPU) emerge constantly

The rest of this guide will teach you how to navigate each of these challenges, starting from the very basics of how a CPU works.
