# Don’t Call Us, We’ll Call You: Microkernels, Tapable Hooks & IoC

> [!TIP] Mental Model Thesis
> Monoliths rot because every new feature edits the core; microkernels endure because their core knows **when** milestones happen, never **what** happens inside them. Freeze a tiny lifecycle bus, surrender policy to tapped hooks via **inversion of control**, and ten years of unforeseeable features snap in with **zero diffs** to the kernel.

## The Hollywood Principle: Inverting Who Owns the Loop

When you use a utility library like `lodash` or `date-fns`, **your code** owns the control loop and calls helpers on demand. When you build on Vite, Rollup, Webpack (`Tapable`), ProseMirror/TipTap, Babel, or `pytest` (`pluggy`), the arrow flips upside down.

```html preview title="Caller-Driven Library vs. IoC Microkernel"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Caller-Driven Library vs. IoC Microkernel</title>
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
    svg { display: block; width: 100%; min-width: 920px; }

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
    <p class="eyebrow">CONTROL-FLOW INVERSION · ARCHITECTURE</p>
    <h1>Caller-Driven Library vs. IoC Microkernel</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 920 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="ioc-microkernel-inversion-title ioc-microkernel-inversion-desc">
        <title id="ioc-microkernel-inversion-title">Caller-Driven Library vs. IoC Microkernel</title>
        <desc id="ioc-microkernel-inversion-desc">Comparison between a caller-driven library where the app invokes helpers and an IoC microkernel that invokes tapped plugin hooks.</desc>
        <defs>
          <pattern id="ioc-microkernel-inversion-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="ioc-microkernel-inversion-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="ioc-microkernel-inversion-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="ioc-microkernel-inversion-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="ioc-microkernel-inversion-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#ioc-microkernel-inversion-dots)" opacity="0.55"/>
<rect class="dd-zone" x="24" y="20" width="384" height="256" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
<rect class="dd-mask" x="36" y="24" width="224" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-soft" x="148" y="33" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CALLER-DRIVEN LIBRARY · YOU CALL IT</text>
<rect class="dd-zone" x="432" y="20" width="464" height="256" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
<rect class="dd-mask" x="444" y="24" width="240" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-soft" x="564" y="33" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">IOC MICROKERNEL · IT CALLS YOUR HOOKS</text>
<g data-motion-item data-step="1" aria-label="Step 1: Application loop owns control">
<rect class="dd-mask" x="80" y="64" width="272" height="60" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-input" x="80" y="64" width="272" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
<rect class="dd-tag-soft" x="312" y="72" width="32" height="12" rx="2" fill="none" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
<text class="dd-txt-soft" x="328" y="81" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">APP</text>
<text class="dd-txt-ink" x="216" y="96" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Your Application Loop</text>
<text class="dd-txt-muted" x="216" y="110" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Owns scheduling, state &amp; branching</text>
</g>
<g data-motion-item data-step="2" aria-label="Step 2: Application invokes stateless helpers">
<line class="dd-line-muted" x1="124" y1="124" x2="124" y2="192" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#ioc-microkernel-inversion-arrow)"/>
<line class="dd-line-muted" x1="308" y1="124" x2="308" y2="192" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#ioc-microkernel-inversion-arrow)"/>
<rect class="dd-mask" x="136" y="152" width="48" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-muted" x="160" y="161" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CALLS</text>
<rect class="dd-mask" x="248" y="152" width="48" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-muted" x="272" y="161" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CALLS</text>
<rect class="dd-mask" x="44" y="196" width="160" height="60" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="44" y="196" width="160" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="168" y="204" width="28" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="182" y="213" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">FN</text>
<text class="dd-txt-ink" x="124" y="228" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">parseUrl()</text>
<text class="dd-txt-muted" x="124" y="242" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stateless helper</text>
<rect class="dd-mask" x="228" y="196" width="160" height="60" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="228" y="196" width="160" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="352" y="204" width="28" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="366" y="213" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">FN</text>
<text class="dd-txt-ink" x="308" y="228" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">formatBytes()</text>
<text class="dd-txt-muted" x="308" y="242" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stateless helper</text>
</g>
<g data-motion-item data-step="3" aria-label="Step 3: Immutable kernel owns lifecycle clock">
<rect class="dd-mask" x="488" y="64" width="352" height="60" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-focal" x="488" y="64" width="352" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
<rect class="dd-tag-focal" x="796" y="72" width="36" height="12" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
<text class="dd-txt-accent" x="814" y="81" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">CORE</text>
<text class="dd-txt-ink" x="664" y="96" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Immutable Kernel Lifecycle Bus</text>
<text class="dd-txt-muted" x="664" y="110" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">resolveId → load → transform → emit</text>
</g>
<g data-motion-item data-step="4" aria-label="Step 4: Kernel dispatches passive plugin hooks">
<line class="dd-line-accent" x1="516" y1="124" x2="516" y2="192" stroke="#bf4520" stroke-width="1.2" marker-end="url(#ioc-microkernel-inversion-arrow-accent)"/>
<line class="dd-line-accent" x1="664" y1="124" x2="664" y2="192" stroke="#bf4520" stroke-width="1.2" marker-end="url(#ioc-microkernel-inversion-arrow-accent)"/>
<line class="dd-line-muted" x1="812" y1="124" x2="812" y2="192" stroke="#4f5d75" stroke-width="1" stroke-dasharray="4,3" marker-end="url(#ioc-microkernel-inversion-arrow)"/>
<rect class="dd-mask" x="528" y="152" width="48" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-accent" x="552" y="161" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">HOOK</text>
<rect class="dd-mask" x="676" y="152" width="48" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-accent" x="700" y="161" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">HOOK</text>
<rect class="dd-mask" x="752" y="152" width="48" height="12" rx="2" fill="#f5f5f5"/>
<text class="dd-txt-muted" x="776" y="161" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">TAP</text>
<rect class="dd-mask" x="448" y="196" width="136" height="60" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="448" y="196" width="136" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="540" y="204" width="36" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="558" y="213" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">HOOK</text>
<text class="dd-txt-ink" x="516" y="228" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">MDX Plugin</text>
<text class="dd-txt-muted" x="516" y="242" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">on load()</text>
<rect class="dd-mask" x="596" y="196" width="136" height="60" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="596" y="196" width="136" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="688" y="204" width="36" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="706" y="213" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">HOOK</text>
<text class="dd-txt-ink" x="664" y="228" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">TS Stripper</text>
<text class="dd-txt-muted" x="664" y="242" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">on transform()</text>
<rect class="dd-mask" x="744" y="196" width="136" height="60" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-optional" x="744" y="196" width="136" height="60" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1.2" stroke-dasharray="4,3"/>
<rect class="dd-tag-soft" x="840" y="204" width="32" height="12" rx="2" fill="none" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
<text class="dd-txt-soft" x="856" y="213" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.08em">EXT</text>
<text class="dd-txt-ink" x="812" y="228" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Your Plugin</text>
<text class="dd-txt-muted" x="812" y="242" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">on emit()</text>
</g>
<line class="dd-rule" x1="24" y1="296" x2="896" y2="296" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<text class="dd-txt-soft" x="24" y="316" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em">LEGEND</text>
<rect class="dd-box-input" x="92" y="308" width="16" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
<text class="dd-txt-muted" x="116" y="316" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Caller loop</text>
<rect class="dd-box-backend" x="208" y="308" width="16" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
<text class="dd-txt-muted" x="232" y="316" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stateless fn / built-in hook</text>
<rect class="dd-box-focal" x="424" y="308" width="16" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
<text class="dd-txt-muted" x="448" y="316" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Kernel bus (IoC)</text>
<rect class="dd-box-optional" x="568" y="308" width="16" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
<text class="dd-txt-muted" x="592" y="316" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">User extension hook</text>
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

Unlike [The Concentric Onion](./01-THE-ONION-MIDDLEWARE-AND-INTERCEPTOR-CONTINUATIONS.md)—which wraps one linear corridor around `await next()`—a microkernel **reifies** distinct lifecycle phases (`resolveId`, `load`, `transform`, `renderChunk`). That **orthogonality** lets Vite compile Vue, Svelte, MDX, and WebAssembly despite its core containing zero syntax rules for any of them.

---

## Interactive Patchbay: Snap Plugins Into a Frozen 4-Hook Bus

Toggle the four hardware patch modules ON or OFF below. Watch patch cables snap into the **frozen 14-line kernel bus** while a virtual `@/guide.mdx` module travels across all four stages—completely transforming behavior with `0` edits to kernel source!

```html preview title="Interactive Microkernel Patchbay — 4-Hook Immutable Bus & Snap-In Plugins"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg-shell: #f8fafc;
    --bg-panel: #ffffff;
    --bg-slot: #f1f5f9;
    --fg-main: var(--docs-fg, #1e293b);
    --fg-head: var(--docs-heading, #0f172a);
    --fg-muted: var(--docs-muted, #64748b);
    --line: var(--docs-border, rgba(15, 23, 42, 0.12));
    --p1: #0ea5e9;
    --p2: #8b5cf6;
    --p3: #10b981;
    --p4: #f59e0b;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-shell: #121621;
      --bg-panel: #181e2c;
      --bg-slot: #1f273a;
      --fg-main: var(--docs-fg, #d7dbe6);
      --fg-head: var(--docs-heading, #f3f4f8);
      --fg-muted: var(--docs-muted, #949db0);
      --line: var(--docs-border, rgba(255, 255, 255, 0.11));
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-shell: #121621;
    --bg-panel: #181e2c;
    --bg-slot: #1f273a;
    --fg-main: var(--docs-fg, #d7dbe6);
    --fg-head: var(--docs-heading, #f3f4f8);
    --fg-muted: var(--docs-muted, #949db0);
    --line: var(--docs-border, rgba(255, 255, 255, 0.11));
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    background: transparent;
    color: var(--fg-main);
    padding: 8px;
  }

  .patchbay {
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--bg-shell);
    padding: 13px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .hdr-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
  .kernel-lock {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-family: ui-monospace, "JetBrains Mono", monospace;
    font-size: 11px;
    font-weight: 700;
    padding: 5px 10px;
    border-radius: 999px;
    background: rgba(16, 185, 129, 0.13);
    color: #10b981;
    border: 1px solid rgba(16, 185, 129, 0.35);
  }
  .led {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #10b981;
    box-shadow: 0 0 8px #10b981;
  }
  .pulse-btn {
    appearance: none;
    border: 1px solid var(--line);
    background: var(--bg-panel);
    color: var(--fg-head);
    padding: 5px 11px;
    border-radius: 8px;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .pulse-btn:hover { border-color: #10b981; transform: translateY(-1px); }

  .plugin-rack {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 7px;
  }
  @media (max-width: 660px) {
    .plugin-rack { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  .plug-btn {
    appearance: none;
    text-align: left;
    border: 1px solid var(--line);
    background: var(--bg-panel);
    border-radius: 10px;
    padding: 8px 9px;
    cursor: pointer;
    transition: all 0.16s ease;
    position: relative;
  }
  .plug-btn.off { opacity: 0.48; }
  .plug-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    margin-bottom: 3px;
  }
  .plug-name {
    font-size: 12px;
    font-weight: 700;
    color: var(--fg-head);
  }
  .plug-state {
    font-family: ui-monospace, "JetBrains Mono", monospace;
    font-size: 9.5px;
    font-weight: 700;
    padding: 1px 5px;
    border-radius: 4px;
  }
  .plug-hook {
    font-family: ui-monospace, "JetBrains Mono", monospace;
    font-size: 10px;
    color: var(--fg-muted);
  }

  .bus-box {
    background: var(--bg-panel);
    border: 1px solid var(--line);
    border-radius: 11px;
    padding: 6px 8px;
  }
  .bus-svg {
    width: 100%;
    height: 128px;
    display: block;
  }

  .out-grid {
    display: grid;
    grid-template-columns: 1fr 1.15fr;
    gap: 9px;
  }
  @media (max-width: 660px) {
    .out-grid { grid-template-columns: 1fr; }
  }
  .log-box, .artifact-box {
    border-radius: 10px;
    padding: 9px 11px;
    background: #0d131f;
    border: 1px solid rgba(255, 255, 255, 0.09);
    color: #cbd5e1;
    font-family: ui-monospace, "JetBrains Mono", monospace;
    font-size: 11px;
    line-height: 1.48;
  }
  .box-label {
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #94a3b8;
    margin-bottom: 5px;
    display: flex;
    justify-content: space-between;
  }
  .log-line { margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ok { color: #34d399; }
  .warn { color: #fbbf24; }
  .dim { color: #64748b; }
  pre.art-pre {
    margin: 0;
    white-space: pre-wrap;
    word-break: break-word;
    color: #e2e8f0;
    font-family: inherit;
    font-size: 11px;
  }
</style>
</head>
<body>
<div class="patchbay">
  <div class="hdr-bar">
    <div class="kernel-lock">
      <span class="led"></span>
      <span>KERNEL BUS: 14 LOC FROZEN (0 DIFFS)</span>
    </div>
    <button type="button" class="pulse-btn" id="replayBtn">Send @/guide.mdx Across Bus</button>
  </div>

  <div class="plugin-rack" id="pluginRack"></div>

  <div class="bus-box">
    <svg class="bus-svg" viewBox="0 0 680 128" id="busSvg" aria-label="4-Hook Microkernel Patchbay Bus">
      <!-- Patch cables from top plugin slots into hook stations -->
      <path id="cab-alias" d="M 85 6 C 85 38, 105 38, 105 64" fill="none" stroke="#0ea5e9" stroke-width="2.4" />
      <path id="cab-mdx1"  d="M 255 6 C 255 38, 265 38, 265 64" fill="none" stroke="#8b5cf6" stroke-width="2.4" />
      <path id="cab-mdx2"  d="M 265 6 C 265 34, 425 34, 425 64" fill="none" stroke="#8b5cf6" stroke-width="2" stroke-dasharray="4 3" />
      <path id="cab-ts"    d="M 425 6 C 425 36, 442 36, 442 64" fill="none" stroke="#10b981" stroke-width="2.4" />
      <path id="cab-min"   d="M 595 6 C 595 38, 590 38, 590 64" fill="none" stroke="#f59e0b" stroke-width="2.4" />

      <!-- Main Bus Rail -->
      <line x1="32" y1="84" x2="648" y2="84" stroke="currentColor" stroke-opacity="0.28" stroke-width="4" stroke-linecap="round" />

      <!-- 4 Hook Stations -->
      <g id="st-0">
        <rect x="48" y="64" width="118" height="40" rx="8" fill="var(--bg-slot)" stroke="#0ea5e9" stroke-width="1.8" />
        <text x="107" y="81" text-anchor="middle" font-size="10.5" font-weight="700" fill="currentColor">1. resolveId</text>
        <text x="107" y="95" text-anchor="middle" font-size="8.5" fill="#0ea5e9">bail (first hit)</text>
      </g>
      <g id="st-1">
        <rect x="208" y="64" width="118" height="40" rx="8" fill="var(--bg-slot)" stroke="#8b5cf6" stroke-width="1.8" />
        <text x="267" y="81" text-anchor="middle" font-size="10.5" font-weight="700" fill="currentColor">2. load</text>
        <text x="267" y="95" text-anchor="middle" font-size="8.5" fill="#8b5cf6">bail (virtual/fs)</text>
      </g>
      <g id="st-2">
        <rect x="368" y="64" width="130" height="40" rx="8" fill="var(--bg-slot)" stroke="#10b981" stroke-width="1.8" />
        <text x="433" y="81" text-anchor="middle" font-size="10.5" font-weight="700" fill="currentColor">3. transform</text>
        <text x="433" y="95" text-anchor="middle" font-size="8.5" fill="#10b981">waterfall pipe</text>
      </g>
      <g id="st-3">
        <rect x="530" y="64" width="122" height="40" rx="8" fill="var(--bg-slot)" stroke="#f59e0b" stroke-width="1.8" />
        <text x="591" y="81" text-anchor="middle" font-size="10.5" font-weight="700" fill="currentColor">4. renderChunk</text>
        <text x="591" y="95" text-anchor="middle" font-size="8.5" fill="#f59e0b">waterfall pipe</text>
      </g>

      <!-- Traveling Module Packet -->
      <circle id="modPacket" cx="32" cy="84" r="7" fill="#10b981" />
    </svg>
  </div>

  <div class="out-grid">
    <div class="log-box">
      <div class="box-label"><span>IoC Hook Dispatch Trace</span><span id="activeCount">4/4 tapped</span></div>
      <div id="logLines"></div>
    </div>
    <div class="artifact-box">
      <div class="box-label"><span>Output Chunk Artifact</span><span id="byteBadge">74 B</span></div>
      <pre class="art-pre" id="artPre"></pre>
    </div>
  </div>
</div>

<script>
(function() {
  var PLUGINS = [
    { id: 'alias', name: 'Alias Resolver', hook: 'tap: resolveId', color: '#0ea5e9', on: true },
    { id: 'mdx',   name: 'MDX Loader',     hook: 'tap: load+transform', color: '#8b5cf6', on: true },
    { id: 'ts',    name: 'TS Stripper',    hook: 'tap: transform', color: '#10b981', on: true },
    { id: 'min',   name: 'Terser Minify',  hook: 'tap: renderChunk', color: '#f59e0b', on: true }
  ];

  var rack = document.getElementById('pluginRack');
  var logLines = document.getElementById('logLines');
  var artPre = document.getElementById('artPre');
  var byteBadge = document.getElementById('byteBadge');
  var activeCount = document.getElementById('activeCount');
  var packet = document.getElementById('modPacket');
  var animId = 0;

  function isOn(id) {
    for (var i = 0; i < PLUGINS.length; i++) if (PLUGINS[i].id === id) return PLUGINS[i].on;
    return false;
  }

  function renderRack() {
    rack.innerHTML = '';
    var enabled = 0;
    PLUGINS.forEach(function(p) {
      if (p.on) enabled++;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'plug-btn' + (p.on ? '' : ' off');
      btn.style.borderColor = p.on ? p.color : '';
      btn.innerHTML =
        '<div class="plug-top">' +
          '<span class="plug-name">' + p.name + '</span>' +
          '<span class="plug-state" style="background:' + (p.on ? p.color : 'rgba(148,163,184,0.2)') + ';color:' + (p.on ? '#fff' : 'inherit') + '">' + (p.on ? 'ON' : 'OFF') + '</span>' +
        '</div>' +
        '<div class="plug-hook">' + p.hook + '</div>';
      btn.addEventListener('click', function() {
        p.on = !p.on;
        updateAll(true);
      });
      rack.appendChild(btn);
    });
    activeCount.textContent = enabled + '/4 plugins tapped';
  }

  function setCable(id, active) {
    var el = document.getElementById(id);
    el.setAttribute('stroke-opacity', active ? '0.95' : '0.12');
  }

  function runPipeline() {
    var logs = [];
    var id = '@/guide.mdx';

    if (isOn('alias')) {
      id = '/src/guide.mdx';
      logs.push('<div class="log-line"><span class="ok">[resolveId]</span> Alias → <code>/src/guide.mdx</code> (bail)</div>');
    } else {
      logs.push('<div class="log-line"><span class="warn">[resolveId]</span> No alias plugin; raw <code>@/guide.mdx</code></div>');
    }

    var code;
    if (isOn('mdx')) {
      code = 'export function Guide(props: { title: string }) {\n  return <h1>{props.title ?? "Hello IoC"}</h1>;\n}';
      logs.push('<div class="log-line"><span class="ok">[load]</span> MDX compiled markdown → typed TSX</div>');
    } else {
      code = '# Hello IoC\n\n<!-- Unparsed raw MDX: enable MDX Loader! -->';
      logs.push('<div class="log-line"><span class="warn">[load]</span> Fallback fs.readFile (raw markdown)</div>');
    }

    if (isOn('mdx') && isOn('ts')) {
      code = 'export function Guide(props) {\n  return h("h1", null, props.title ?? "Hello IoC");\n}';
      logs.push('<div class="log-line"><span class="ok">[transform]</span> Waterfall: JSX lowered → TS types stripped</div>');
    } else if (isOn('mdx') && !isOn('ts')) {
      logs.push('<div class="log-line"><span class="warn">[transform]</span> TS Stripper OFF: `: { title: string }` left in JS!</div>');
    } else {
      logs.push('<div class="log-line"><span class="dim">[transform]</span> 0 matching AST transforms ran</div>');
    }

    if (isOn('min') && isOn('mdx') && isOn('ts')) {
      code = 'export const Guide=p=>h("h1",0,p.title??"Hello IoC");';
      logs.push('<div class="log-line"><span class="ok">[renderChunk]</span> Terser compressed ESM chunk (-38%)</div>');
    } else if (isOn('min')) {
      code = code.replace(/\s+/g, ' ').trim();
      logs.push('<div class="log-line"><span class="warn">[renderChunk]</span> Whitespace collapsed on uncompiled source</div>');
    } else {
      logs.push('<div class="log-line"><span class="dim">[renderChunk]</span> Identity pass (unminified output)</div>');
    }

    logLines.innerHTML = logs.join('');
    artPre.textContent = code;
    byteBadge.textContent = code.length + ' B';
  }

  function animatePacket() {
    if (animId) cancelAnimationFrame(animId);
    var t0 = performance.now();
    var dur = 950;
    function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - p, 2.4);
      var x = 32 + (646 - 32) * e;
      packet.setAttribute('cx', x.toFixed(1));
      var col = x < 185 ? '#0ea5e9' : x < 345 ? '#8b5cf6' : x < 515 ? '#10b981' : '#f59e0b';
      packet.setAttribute('fill', col);
      if (p < 1) animId = requestAnimationFrame(step);
    }
    animId = requestAnimationFrame(step);
  }

  function updateAll(animate) {
    renderRack();
    setCable('cab-alias', isOn('alias'));
    setCable('cab-mdx1', isOn('mdx'));
    setCable('cab-mdx2', isOn('mdx'));
    setCable('cab-ts', isOn('ts'));
    setCable('cab-min', isOn('min'));
    runPipeline();
    if (animate) animatePacket();
  }

  document.getElementById('replayBtn').addEventListener('click', function() {
    animatePacket();
  });

  updateAll(true);
})();
</script>
</body>
</html>
```

---

## Three Canonical Hook Dispatch Laws

Every microkernel—whether Webpack's `Tapable`, Rollup's `PluginDriver`, or `pytest`'s `pluggy`—routes plugin return values through three **irreducible** dispatch topologies:

<cards cols="3">
<card title="1. First (Bailout)" icon="bolt" badge="resolveId / load">

Plugins run in order until **one returns a non-null answer**, immediately claiming the module. Ideal for virtual files, path aliases, and cache hits.

</card>
<card title="2. Waterfall (Sequential Pipe)" icon="code" badge="transform / renderChunk">

Plugin $k$'s output becomes Plugin $k+1$'s input (`code₀ → code₁ → code₂`). Order is destiny: MDX must emit JSX before TypeScript strips types.

</card>
<card title="3. Parallel (Broadcast Fan-Out)" icon="globe" badge="buildStart / closeBundle">

Every registered plugin fires concurrently via `Promise.all()`. Return values are ignored; used for telemetry, asset copying, and warm-up caches.

</card>
</cards>

```html preview title="Three Canonical Hook Dispatch Laws"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Three Canonical Hook Dispatch Laws</title>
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
    <p class="eyebrow">State Machine · Mental Model</p>
    <h1>Three Canonical Hook Dispatch Laws</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-plugin-microkernels-hooks-and-inv-0-title 02-plugin-microkernels-hooks-and-inv-0-desc">
        <title id="02-plugin-microkernels-hooks-and-inv-0-title">Three Canonical Hook Dispatch Laws</title>
        <desc id="02-plugin-microkernels-hooks-and-inv-0-desc">State Machine diagram for Three Canonical Hook Dispatch Laws illustrating relationships across [start], FirstBail, WaterfallPipe, ParallelFanOut and 1 related components.</desc>
        <defs>
          <pattern id="02-plugin-microkernels-hooks-and-inv-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-plugin-microkernels-hooks-and-inv-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-plugin-microkernels-hooks-and-inv-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-plugin-microkernels-hooks-and-inv-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-plugin-microkernels-hooks-and-inv-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-plugin-microkernels-hooks-and-inv-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 64,148 H 156" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-plugin-microkernels-hooks-and-inv-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 308,152 H 324 Q 328,152 328,148 V 148 Q 328,144 332,144 H 400" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-plugin-microkernels-hooks-and-inv-0-arrow)"/>
        <path class="dd-line-muted" d="M 552,156 H 564 Q 572,156 572,148 V 148 Q 572,140 580,140 H 644" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-plugin-microkernels-hooks-and-inv-0-arrow)"/>
        <path class="dd-line-muted" d="M 796,160 H 810 Q 816,160 816,154 V 154 Q 816,148 822,148 H 888" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-plugin-microkernels-hooks-and-inv-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 64,148 H 156"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="56" cy="148" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: FirstBail">
          <rect class="dd-mask" x="156" y="116" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="156" y="116" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="164" y="122" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="182" y="131" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="232" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FirstBail</text>
          <text class="dd-wm-accent" x="300" y="174" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: WaterfallPipe">
          <rect class="dd-mask" x="400" y="116" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="116" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="122" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="476" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WaterfallPipe</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: ParallelFanOut">
          <rect class="dd-mask" x="644" y="116" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="644" y="116" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="652" y="122" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="670" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="720" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ParallelFanOut</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Transition">
          <circle class="dd-hollow-tri" cx="896" cy="148" r="8" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <circle class="dd-filled-dia" cx="896" cy="148" r="4.5" fill="#2d3142"/>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="920" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

---

## Under the Hood: A Complete Rollup / Tapable Kernel in 12 Lines

Strip away caching, source-map merging, and worker pools, and the **canonical** plugin microkernel **boils down to** three tiny loops:

<tabs>
<tab title="12-Line Microkernel">

```ts
export interface Plugin {
  name: string;
  resolveId?: (id: string) => string | null;
  transform?: (code: string, id: string) => string | null;
  buildEnd?: () => Promise<void>;
}

export const createKernel = (plugins: Plugin[]) => ({
  resolveFirst: (id: string) =>
    plugins.map((p) => p.resolveId?.(id)).find(Boolean) ?? id,
  runWaterfall: (code: string, id: string) =>
    plugins.reduce((acc, p) => p.transform?.(acc, id) ?? acc, code),
  runParallel: () => Promise.all(plugins.map((p) => p.buildEnd?.())),
});
```

</tab>
<tab title="Vite / Rollup Plugin">

```ts
export function virtualEnvPlugin(env: Record<string, string>): Plugin {
  const VIRTUAL_ID = '\0virtual:env';
  return {
    name: 'virtual-env',
    resolveId: (id) => (id === 'virtual:env' ? VIRTUAL_ID : null), // Bailout!
    transform: (code, id) =>
      id === VIRTUAL_ID ? `export default ${JSON.stringify(env)};` : null,
  };
}
```

</tab>
<tab title="ProseMirror / TipTap Plugin">

```ts
// Rich-text editors use the exact same microkernel!
const readOnlyGuard = new Plugin({
  filterTransaction(tr, state) {
    // Bailout hook: veto any document mutation while locked
    return isLocked(state) && tr.docChanged ? false : true;
  },
});
```

</tab>
</tabs>

---

## Where Microkernels Break in Production

**Inversion of control** buys radical extensibility, but three architectural failure modes can still make builds and editors **grind to a halt**:

- **Hidden Ordering Coupling**: Two plugins claiming to be independent secretly depend on running before one another (`enforce: 'pre' | 'post'`), sparking a **combinatorial explosion** of fragile config orderings.
- **Shared Mutable Context**: When plugins mutate shared AST metadata **out of lockstep** instead of returning fresh values down a waterfall, caching breaks **determinism** and incremental rebuilds go stale.
- **Over-Granular Hook Chat**: Firing JavaScript hooks per AST token across millions of nodes destroys native Rust/Go bundler speed (`Rolldown`, `esbuild`), which is why modern Rust-core kernels expose declarative regex filters (`filter: { id: /\.mdx$/ }`) so the host skips cross-FFI calls unless a plugin truly matches.

Return to [Learn Four Skeletons, X-Ray Four Thousand Libraries](./00-README.md) or continue to [Declarative Schemas, ASTs & Compilers in Disguise](./03-DECLARATIVE-SCHEMAS-ASTS-AND-COMPILERS-IN-DISGUISE.md) and [Pub/Sub, Observables, Streams & Backpressure](./04-PUBSUB-OBSERVABLES-STREAMS-AND-BACKPRESSURE.md).
