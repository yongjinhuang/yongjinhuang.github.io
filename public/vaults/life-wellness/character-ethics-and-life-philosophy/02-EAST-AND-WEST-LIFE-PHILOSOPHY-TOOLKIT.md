# Practical Philosophy for Modern Life: Wang Yangming, Zhuangzi, Aristotle & Existentialism

## 1. Why Modern Builders Need Applied Philosophy (Not Ivory-Tower Trivia)

Many engineers treat philosophy as dusty museum history—abstract debates with zero bearing on shipping software, loving a partner, or surviving a chaotic decade. Then real life arrives: a sudden layoff or unfair reorganization, an aging parent's diagnosis, peers racing ahead on artificial status treadmills, or a subtle temptation to compromise your integrity for fast gain.

In those moments, shallow productivity hacks evaporate. What governs your choices is your **operating philosophy**—whether you have consciously chosen a coherent one or unconsciously absorbed consumerism and peer anxiety.

You do not need twenty philosophical systems. Five battle-tested frameworks—two from Chinese thought and three from Western philosophy—cover almost every moral and existential crossroads an adult faces:

```html preview title="Why Modern Builders Need Applied Philosophy"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Why Modern Builders Need Applied Philosophy</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>Why Modern Builders Need Applied Philosophy</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1248 988" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-east-and-west-life-philosophy-too-0-title 02-east-and-west-life-philosophy-too-0-desc">
        <title id="02-east-and-west-life-philosophy-too-0-title">Why Modern Builders Need Applied Philosophy</title>
        <desc id="02-east-and-west-life-philosophy-too-0-desc">Architecture diagram for 1. Why Modern Builders Need Applied Philosophy (Not Ivory illustrating relationships across Real-Life Crossroads or Inner Friction, Knowing what is right, yet hesitating or annoyed by chaos?, Suf</desc>
        <defs>
          <pattern id="02-east-and-west-life-philosophy-too-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-east-and-west-life-philosophy-too-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-east-and-west-life-philosophy-too-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-east-and-west-life-philosophy-too-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-east-and-west-life-philosophy-too-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-east-and-west-life-philosophy-too-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 506,116 V 128 Q 506,136 498,136 H 188 Q 180,136 180,144 V 252" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-east-and-west-life-philosophy-too-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 184,320 V 340 Q 184,348 192,348 H 1088 Q 1096,348 1096,356 V 552 Q 1096,560 1088,560 H 208 Q 200,560 200,568 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-east-and-west-life-philosophy-too-0-arrow)"/>
        <path class="dd-line-muted" d="M 538,116 V 144 Q 538,152 530,152 H 450 Q 442,152 442,160 V 244" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-east-and-west-life-philosophy-too-0-arrow)"/>
        <path class="dd-line-muted" d="M 446,328 V 356 Q 446,364 454,364 H 1104 Q 1112,364 1112,372 V 568 Q 1112,576 1104,576 H 480 Q 472,576 472,584 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-east-and-west-life-philosophy-too-0-arrow)"/>
        <path class="dd-line-muted" d="M 570,116 V 160 Q 570,168 578,168 H 692 Q 700,168 700,176 V 244" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-east-and-west-life-philosophy-too-0-arrow)"/>
        <path class="dd-line-muted" d="M 704,328 V 372 Q 704,380 712,380 H 1090 a 6,6 0 0,1 12,0 H 1120 Q 1128,380 1128,388 V 584 Q 1128,592 1120,592 H 724 Q 716,592 716,600 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-east-and-west-life-philosophy-too-0-arrow)"/>
        <path class="dd-line-muted" d="M 602,116 V 176 Q 602,184 610,184 H 694 a 6,6 0 0,1 12,0 H 956 Q 964,184 964,192 V 244" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-east-and-west-life-philosophy-too-0-arrow)"/>
        <path class="dd-line-muted" d="M 968,328 V 388 Q 968,396 976,396 H 1090 a 6,6 0 0,1 12,0 H 1106 a 6,6 0 0,1 12,0 H 1136 Q 1144,396 1144,404 V 600 Q 1144,608 1136,608 H 958 Q 950,608 950,616 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-east-and-west-life-philosophy-too-0-arrow)"/>
        <path class="dd-line-muted" d="M 634,116 V 192 Q 634,200 642,200 H 694 a 6,6 0 0,1 12,0 H 958 a 6,6 0 0,1 12,0 H 1152 Q 1160,200 1160,208 V 404 Q 1160,412 1152,412 H 1150 a 6,6 0 0,0 -12,0 H 1134 a 6,6 0 0,0 -12,0 H 1118 a 6,6 0 0,0 -12,0 H 1102 a 6,6 0 0,0 -12,0 H 582 Q 574,412 574,420 V 456" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-east-and-west-life-philosophy-too-0-arrow)"/>
        <path class="dd-line-muted" d="M 566,540 V 616 Q 566,624 574,624 H 710 a 6,6 0 0,1 12,0 H 944 a 6,6 0 0,1 12,0 H 1168 Q 1176,624 1176,632 V 768 Q 1176,776 1168,776 H 586 Q 578,776 578,784 V 820" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-east-and-west-life-philosophy-too-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 506,116 V 128 Q 506,136 498,136 H 188 Q 180,136 180,144 V 252"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Real-Life Crossroads or Inner Friction">
          <rect class="dd-mask" x="468" y="48" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="468" y="48" width="204" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="476" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="492" y="63" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="570" y="86" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Real-Life Crossroads or</text>
          <text class="dd-txt-ink" x="570" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Inner Friction</text>
          <text class="dd-wm-accent" x="664" y="110" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Knowing what is right,, Suffocating under peer comparison,, Unsure wher">
          <rect class="dd-mask" x="64" y="252" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="252" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="72" y="258" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="86" y="267" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="180" y="289" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Knowing what is right,</text>
          <text class="dd-txt-muted" x="180" y="307" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">yet hesitating or annoyed by chaos?</text>
          <rect class="dd-mask" x="336" y="244" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="336" y="244" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="344" y="250" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="358" y="259" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="442" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Suffocating under peer</text>
          <text class="dd-txt-ink" x="442" y="297" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">comparison,</text>
          <text class="dd-txt-muted" x="442" y="315" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">rat-race status, or rigid KPIs?</text>
          <rect class="dd-mask" x="588" y="244" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="588" y="244" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="596" y="250" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="610" y="259" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="700" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Unsure where the line sits</text>
          <text class="dd-txt-ink" x="700" y="297" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">between</text>
          <text class="dd-txt-muted" x="700" y="315" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">too soft and too harsh?</text>
          <rect class="dd-mask" x="852" y="244" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="852" y="244" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="860" y="250" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="874" y="259" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="964" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tempted to manipulate, cut</text>
          <text class="dd-txt-ink" x="964" y="297" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">corners,</text>
          <text class="dd-txt-muted" x="964" y="315" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or treat people transactionally?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Facing unfair suffering, loss,">
          <rect class="dd-mask" x="464" y="456" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="464" y="456" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="472" y="462" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="486" y="471" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="570" y="494" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Facing unfair suffering,</text>
          <text class="dd-txt-ink" x="570" y="509" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">loss,</text>
          <text class="dd-txt-muted" x="570" y="527" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or asking: What is the point?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Wang Yangming (王阳明), Zhuangzi (庄子), Aristotle">
          <rect class="dd-mask" x="84" y="668" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="84" y="668" width="232" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="92" y="674" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="106" y="683" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="200" y="707" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Wang Yangming (王阳明)</text>
          <text class="dd-txt-muted" x="200" y="725" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Unity of Knowing and Acting</text>
          <text class="dd-txt-muted" x="200" y="740" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(知行合一) · Polish inside fr…</text>
          <rect class="dd-mask" x="356" y="668" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="668" width="232" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="364" y="674" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="378" y="683" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="707" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Zhuangzi (庄子)</text>
          <text class="dd-txt-muted" x="472" y="725" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Inner Freedom (精神自由) ·</text>
          <text class="dd-txt-muted" x="472" y="740" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Empty Boat and Useless Tree</text>
          <rect class="dd-mask" x="628" y="668" width="176" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="628" y="668" width="176" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="636" y="674" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="650" y="683" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="716" y="707" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Aristotle</text>
          <text class="dd-txt-muted" x="716" y="725" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Virtue Ethics and Habit ·</text>
          <text class="dd-txt-muted" x="716" y="738" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Calibrated Golden Mean</text>
          <rect class="dd-mask" x="844" y="668" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="844" y="668" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="852" y="674" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="866" y="683" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="950" y="707" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Immanuel Kant</text>
          <text class="dd-txt-muted" x="950" y="725" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Respect for Persons · Humans as</text>
          <text class="dd-txt-muted" x="950" y="738" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ends, Never Mere Tools</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Frankl and Camus">
          <rect class="dd-mask" x="468" y="820" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="468" y="820" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="476" y="826" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="490" y="835" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="570" y="859" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Frankl and Camus</text>
          <text class="dd-txt-muted" x="570" y="877" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Existential Agency · Choosing</text>
          <text class="dd-txt-muted" x="570" y="890" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Attitude and Invincible Summer</text>
        </g>
        <line class="dd-rule" x1="40" y1="936" x2="1208" y2="936" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="952" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="964" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="972" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="964" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="972" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

## 2. Wang Yangming (王阳明): *Zhi Xing He Yi* (知行合一) & *Shi Shang Lian* (事上练)

Ming Dynasty philosopher, general, and governor **Wang Yangming (1472–1529)** did not formulate his philosophy in a comfortable university study. After speaking up for imprisoned officials against a corrupt palace eunuch, he was publicly beaten, banished to a malaria-ridden frontier post in Guizhou (*Longchang*), and hunted by assassins. Out of that crucible came **Yangming School of Mind (阳明心学)**—arguably East Asia's sharpest manual for embodied character.

### Three Core Directives for Everyday Life

1. **Innate Moral Knowing (致良知 — *Zhi Liang Zhi*)**: Beneath your ego's clever rationalizations, you already possess an immediate, pre-verbal moral radar (*Liangzhi*). Nobody needs a PhD in ethics to sense when they are being petty to their partner, taking unfair credit, or bullying a courier. Evil and smallness almost always require **rationalization**—talking yourself *out* of what your conscience spotted in the first half-second.
2. **Unity of Knowing and Acting (知行合一 — *Zhi Xing He Yi*)**: Wang Yangming famously argued in *Instructions for Practical Living (传习录)* that someone who claims to "know" filial love or courage while acting selfishly or cowardly **does not actually know it at all**. Just as nobody truly "knows" bitter melon until they bite it, moral truth only exists at the moment of real action:
   - *知是行的主意，行是知的功夫；知是行之始，行是知之成。* (Knowing is the direction of action, and action is the effort of knowing; knowing is the beginning of action, and action is the completion of knowing.)
3. **Polishing on Real Affairs (事上练 — *Shi Shang Lian*)**: One of Wang's students complained that official paperwork and messy human disputes ruined his peaceful meditation. Wang told him directly: **do not flee into quiet caves**. Anyone feels serene sitting alone with tea and lo-fi music. Real cultivation happens *inside* chaotic PR reviews, crying toddlers, flight cancellations, and difficult relatives. When annoyance flares, do not curse the interruption—say quietly: *"Good, here is live resistance for my heart-mind."*

### Pairing Wang Yangming With Mencius & Confucius: Courage and Reciprocity

Two older pillars of classical Chinese philosophy complete Wang Yangming's inner compass:

- **Confucius' Thread of *Shu* (恕 — Empathetic Reciprocity)**: *己所不欲，勿施于人* (*Do not impose on others what you yourself do not desire*)—upgraded with mature perspective-taking: also do not force what *you* love onto others without asking what *they* actually value.
- **Mencius' *Haoran Zhi Qi* (浩然之气 — Vast Moral Courage)**: Where does quiet fearlessness come from when groupthink or authority pressures you to do something shady? Mencius gave the cleanest psychological formula in history: *"If upon self-examination I find that I am not upright, I carry fear even before a humble villager; if upon self-examination I find that I am upright, I will go forward even against thousands and tens of thousands" (自反而缩，虽千万人，吾往矣).* A clean conscience is the ultimate anti-anxiety medication.

---

## 3. Zhuangzi (庄子): Spiritual Freedom (精神自由) & Escaping Status Cages

If Wang Yangming gives you iron moral discipline, **Zhuangzi** saves you from turning rigid, self-important, or crushed by modern status treadmills (*内卷*). Living during China's brutal Warring States era, Zhuangzi watched brilliant people destroy their health and integrity chasing official titles—and responded with humor, perspective, and radical inner freedom.

### Three Parables Every 30-Something Should Carry

- **The Useless Giant Tree (无用之用)**: A carpenter dismisses a massive, gnarled oak tree as "useless" because its twisted timber cannot be sawed into straight planks. That night, the tree appears in his dream: *"Every straight fruit tree and fine lumber tree gets chopped down young. My uselessness to your market is the exact reason I lived for centuries and offer cool shade to travelers."*
  - **Modern Application**: Stop forcing every hobby, evening walk, guitar session, or friendship to justify itself on your resume or bank account. Protect spaces in your week that are gloriously "useless" to capitalism; they keep your spirit alive.
- **The Empty Boat (虚舟)**: If an empty boat drifts across a river and bumps your canoe, even a short-tempered person simply pushes it aside without anger. Yet if a person is sitting inside that boat, you immediately shout and take it personally.
  - **Modern Application**: Ninety percent of rude drivers, grumpy bureaucrats, and prickly internet commenters are essentially **empty boats**—drifting on gusts of their own exhaustion, upbringing, and unprocessed fear. Steer around the collision calmly without letting them rent space in your head.
- **Dragging One's Tail in the Mud (曳尾涂中)**: When two high ministers arrived to offer Zhuangzi the Prime Ministership of Chu, he kept fishing and asked whether the King's sacred dead tortoise—wrapped in silk inside the palace temple—would rather be dead and worshipped on an altar, or alive and wagging its tail in the mud. They answered *"Alive in the mud."* Zhuangzi smiled: *"Go on home then; I will keep wagging my tail in the mud."*
  - **Modern Application**: Audit prestige traps ruthlessly. Never trade your health, integrity, and daily aliveness just to look impressive inside someone else's golden cage.

### The Classic Chinese Synthesis: *Rú-Dào* Complementarity (外儒内道)

Chinese wisdom traditions were never meant to be single-tool dogmas. Mature character pairs **Confucian commitment** with **Daoist spaciousness**:

```html preview title="The Classic Chinese Synthesis: Rú-Dào Complementarity"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Classic Chinese Synthesis: Rú-Dào Complementarity</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="2" data-step-current="2" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>The Classic Chinese Synthesis: Rú-Dào Complementarity</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-east-and-west-life-philosophy-too-1-title 02-east-and-west-life-philosophy-too-1-desc">
        <title id="02-east-and-west-life-philosophy-too-1-title">The Classic Chinese Synthesis: Rú-Dào Complementarity</title>
        <desc id="02-east-and-west-life-philosophy-too-1-desc">The Classic Chinese Synthesis: Rú-Dào Complementarity (外儒内：Architecture图，展示 Confucian and Yangming Pillar (入世) Full Commitment to Duty, Promises, Craft, Family, and Moral Spine, Daoist / Zhuangzi Pillar (出世) Lightness To</desc>
        <defs>
          <pattern id="02-east-and-west-life-philosophy-too-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-east-and-west-life-philosophy-too-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-east-and-west-life-philosophy-too-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-east-and-west-life-philosophy-too-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-east-and-west-life-philosophy-too-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-east-and-west-life-philosophy-too-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 276,98 H 292 Q 300,98 300,106 V 146 Q 300,154 308,154 H 372" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-east-and-west-life-philosophy-too-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 280,234 H 308 Q 316,234 316,226 V 186 Q 316,178 324,178 H 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-east-and-west-life-philosophy-too-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 276,98 H 292 Q 300,98 300,106 V 146 Q 300,154 308,154 H 372"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Confucian and Yangming Pillar (入世), Daoist / Zhuangzi Pillar (出 世)">
          <rect class="dd-mask" x="48" y="48" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="48" width="228" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="162" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Confucian and Yangming</text>
          <text class="dd-txt-ink" x="162" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Pillar (入世)</text>
          <text class="dd-txt-muted" x="162" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Full Commitment to Duty, Promises, ·</text>
          <text class="dd-txt-muted" x="162" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Craft, Family, and Moral Spine</text>
          <rect class="dd-mask" x="48" y="184" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="184" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="190" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="199" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="164" y="223" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Daoist / Zhuangzi Pillar (出</text>
          <text class="dd-txt-ink" x="164" y="238" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">世)</text>
          <text class="dd-txt-muted" x="164" y="256" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Lightness Toward Status Trophies, ·</text>
          <text class="dd-txt-muted" x="164" y="269" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Uncontrollable Outcomes, and Ego Rank</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Grounded Modern Adult">
          <rect class="dd-mask" x="372" y="124" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="372" y="124" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="380" y="130" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="396" y="139" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="488" y="163" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Grounded Modern Adult</text>
          <text class="dd-txt-muted" x="488" y="181" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cares Deeply Without Clinging, ·</text>
          <text class="dd-txt-muted" x="488" y="194" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Works Hard Without Losing Playfulness</text>
          <text class="dd-wm-accent" x="596" y="202" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <line class="dd-rule" x1="40" y1="348" x2="920" y2="348" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="364" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="376" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="384" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="376" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="384" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## 4. Aristotle's Virtue Ethics: Excellence as Habit & The Golden Mean

In ancient Greece, **Aristotle** (*Nicomachean Ethics*) asked a foundational question: *What constitutes a genuinely good, flourishing human life (eudaimonia)?* His answer aligns remarkably with East Asian *Xiushen*:

1. **Virtue Is a Habit, Not a Trait**: As Will Durant summarized Aristotle, *"We are what we repeatedly do. Excellence, then, is not an act, but a habit."* You become courageous by doing courageous acts while afraid; you become temperate by practicing restraint when tempted.
2. **The Doctrine of the Golden Mean**: Moral failure rarely comes from having a bad raw instinct; it comes from **uncalibrated extremes**—either *deficiency* (too little) or *excess* (too much). Practical wisdom (*phronesis*) is knowing how to hit the proportionate middle for the specific context.

### The Aristotelian Golden Mean in Everyday Adult Life

| Life Domain | Vice of Deficiency (Too Little) | The Golden Mean (Calibrated Virtue) | Vice of Excess (Too Much) |
| :--- | :--- | :--- | :--- |
| **Facing Risk & Fear** | **Cowardice**: Hiding from hard talks, career leaps, or moral stands | **Courage**: Acting on principle despite fear after sober risk assessment | **Recklessness**: Blind gambling, impulsive bridges burned for ego |
| **Truth in Speech** | **Deceit / Fawning**: Telling people whatever they want to hear | **Warm Candor**: Speaking truth with care, timing, and good intent | **Brutality**: Using *"I'm just brutally honest"* as an excuse for cruelty |
| **Giving Time & Money** | **Stinginess (吝啬)**: Hoarding resources; petty RMB-level scorekeeping | **Generosity**: Sharing gladly within sustainable means without a ledger | **Profligacy / Martyrdom**: Giving away rent money or burning out to please others |
| **Self-Evaluation** | **Self-Erasure**: Imposter shame; refusing credit you genuinely earned | **Grounded Humility**: Accurate view of both your strengths and blind spots | **Arrogance**: Acting superior; dismissing input from "lesser" titles |
| **Response to Wrongdoing** | **Spinelessness**: Letting bullies mistreat you or your team unchecked | **Righteous Firmness**: Calmly enforcing clear boundaries and consequences | **Vindictive Rage**: Escalating small slights into scorched-earth feuds |
| **Drive & Craft** | **Apathy (摆烂)**: Cynical resignation; refusing to develop your gifts | **Purposeful Craft**: Striving for mastery in service of meaningful work | **Status Obsession**: Sacrificing health, ethics, and loved ones for rank |

---

## 5. Immanuel Kant: Never Treat Humans Merely as Instruments

Modern urban and digital culture constantly nudges us toward **instrumentalizing people**: swiping through dates like consumer catalogs, keeping "friends" warm only for Big Tech referrals, or viewing service workers purely as delivery APIs.

Eighteenth-century philosopher **Immanuel Kant** offered the clearest moral firewall ever written—the **Formula of Humanity**:

> *"Act in such a way that you treat humanity, whether in your own person or in the person of any other, never merely as a means to an end, but always at the same time as an end in itself."*

Notice Kant's precise word **merely** (*bloß als Mittel*). Of course we rely on a chef to cook dinner and an engineer to write code—those are mutually consented roles. What violates human dignity is treating someone **merely** as a tool while disregarding their autonomy, truth, or humanity:

- **In Love and Dating**: Never string someone along for companionship, physical intimacy, or domestic comfort while hiding vital truth that would change their consent (for example, pretending you want commitment when you know you plan to leave). Give them full truth so they can choose freely as an equal adult.
- **In Friendships and Career**: Do not reach out to people *only* when you need an introduction or favor. Check in when you want nothing at all; celebrate their milestones when there is zero upside for your career.
- **Toward Yourself**: Kant explicitly included *"whether in your own person."* Degrading your integrity through lies, destroying your body for vanity metrics, or tolerating chronic disrespect violates your duty to respect the humanity inside yourself too.

---

## 6. Viktor Frankl & Albert Camus: Choosing Meaning When Life Hurts

Easy philosophies work fine when you are healthy, well-paid, and lucky. What about seasons when life is genuinely brutal—grief, chronic illness in the family, broken plans, or existential emptiness?

### Viktor Frankl: The Last of the Human Freedoms

Neurologist and psychiatrist **Viktor Frankl** survived three years in Nazi concentration camps, losing his parents, brother, and pregnant wife. Watching how prisoners responded to identical horror in *Man's Search for Meaning*, he observed that while external circumstances strip away comfort, wealth, and safety, one final sovereignty remains: **the freedom to choose one's attitude in any given set of circumstances**.

Frankl identified three concrete sources of human meaning—none of which require fame or perfection:
1. **By creating a work or doing a deed** (building something useful, solving a real problem with care).
2. **By experiencing something or encountering someone** (loving another person deeply in their uniqueness; pausing to truly witness music, nature, or art).
3. **By the attitude we take toward unavoidable suffering** (bearing hardship with dignity, protecting gentler people around us rather than passing our pain downward).

### Albert Camus: Lucid Joy Without Waiting for a Finish Line

French-Algerian writer **Albert Camus** tackled the modern feeling of **the Absurd**—our deep human hunger for cosmic guarantees colliding with an unpredictable, silent universe. In *The Myth of Sisyphus*, Camus refuses both suicide/despair and comforting illusions. Instead, he imagines Sisyphus walking back down the mountain in full lucidity: *"The struggle itself toward the heights is enough to fill a man's heart. One must imagine Sisyphus happy."*

For a modern builder, Camus cures the **"Once I reach X, then I'll live"** delusion. There is no permanent finish line where dishes stay washed, codebases stay bug-free, and uncertainty disappears. Making morning coffee, writing clean code, lifting weights, laughing over noodles with someone you love, and keeping your character intact in winter—*that daily rhythm itself is the whole point*.

---

## 7. Live Moral Debugging: Applying the Five Lenses to Real 30s Dilemmas

Philosophy earns its keep when multiple emotions collide in real time. See how these lenses combine in three concrete situations:

### Dilemma 1: A Tempting Gray-Zone Shortcut at Work

- **The Setup**: Your service hit an embarrassing data bug affecting a small subset of customers. Nobody outside your squad noticed yet. Silently patching it and burying the incident report saves your team a painful post-mortem right before performance review season.
- **Philosophical Dispatch**:
  - **Wang Yangming (*Liangzhi*)**: Your first-second gut check already knows burying it is dishonest; everything after second two is your ego writing excuses.
  - **Kant**: Hiding material impact from affected users or downstream teams treats them as mere pawns to protect your review score.
  - **Aristotle (Golden Mean)**: Skip both *cowardly concealment* and *theatrical self-flagellation*. Write a calm, factual incident summary, notify affected stakeholders, ship the fix + automated regression test, and move forward with a clean conscience.

### Dilemma 2: Late-Night Status Spiral Over a Peer's Big Exit

- **The Setup**: At 23:00 you see a former classmate announce a major startup acquisition or Staff promotion abroad while you had a frustrating, ordinary Tuesday. Your chest tightens and your current life suddenly looks small.
- **Philosophical Dispatch**:
  - **Zhuangzi (*Sacred Tortoise & Useless Tree*)**: Notice that your mind just collapsed the infinite richness of human life onto a single financial/title axis. You are comparing your full, messy backstage against one curated frame of someone else's highlight reel.
  - **Camus**: Step away from the screen, drink a glass of water, and return to tangible reality—your health, your craft, the people who love you today. Send a sincere congratulation if they are a friend ([01-INTEGRITY-KINDNESS-WITH-SPINE-AND-HUMILITY.md](01-INTEGRITY-KINDNESS-WITH-SPINE-AND-HUMILITY.md)), then go to sleep.

### Dilemma 3: Repeated Friction With an Anxious, Stubborn Aging Parent

- **The Setup**: Your mother or father falls for exaggerated health rumors on short-video apps and lectures you repetitively during dinner. You feel the urge to snap: *"Why do you always believe garbage?!"*
- **Philosophical Dispatch**:
  - **Zhuangzi (*Empty Boat*)**: Their nagging is not calculated malice; it is aging anxiety + shrinking world + clumsy love bumping into your boat.
  - **Wang Yangming (*Shi Shang Lian*)**: Being gentle to polite strangers is easy; keeping warm respect toward repetitive parents *is* the real test of filial character.
  - **Aristotle (Warm Candor)**: Validate their care first (*"I know you're sharing this so I stay healthy"*), gently show them one reliable doctor's explanation without mocking their intelligence, and steer dinner back to shared warmth.

---

## 8. Philosophical Anti-Patterns: Never Twist Wisdom Into Ego Armor

Every great philosophy has a cheap counterfeit version that clever adults use to excuse bad behavior. Audit yourself against these five common misuses:

1. **Weaponizing Zhuangzi to Excuse Lazy Irresponsibility (伪道家摆烂)**
   - *The Misuse*: Quoting *"nothing matters, status is an illusion"* to justify breaking promises to teammates, neglecting your health, or leaving your partner to pay all the bills.
   - *The Correction*: Zhuangzi lets go of **vanity and uncontrollable outcomes**, never basic human trustworthiness. Earn your independence cleanly first so nobody else has to carry your neglected weight.
2. **Weaponizing Wang Yangming or Stoicism to Repress Grief**
   - *The Misuse*: Pretending to be an unfeeling marble statue when someone dies, a relationship ends, or burnout hits—or telling a hurting friend *"Just practice Shi Shang Lian!"*
   - *The Correction*: Even Wang Yangming wept openly for friends and students. Emotional regulation means not letting feelings force you into *cruel or cowardly actions*; it never means amputating natural human tenderness.
3. **Misreading Aristotle's Golden Mean as Spineless Fence-Sitting**
   - *The Misuse*: Assuming the "moderate" answer between truth and a lie is a 50% half-lie, or the "middle ground" on bullying is watching quietly from the sidelines.
   - *The Correction*: Aristotle explicitly wrote in Book II of *Nicomachean Ethics* that actions like betrayal, malice, and theft **have no Golden Mean**—they are wrong at any dosage. Moderation applies to *passions and responses*, never to compromising core integrity.
4. **Turning Kantian Principle Into Cold, Self-Righteous Policing**
   - *The Misuse*: Treating moral rules like a loveless compliance checklist used to lecture partners, look down on imperfect friends, or deliver harsh truths with zero human warmth.
   - *The Correction*: Kant's Formula of Humanity commands honoring the **dignity of real persons**—governing your own integrity strictly while meeting others with respect, never cold superiority.
5. **Twisting Existential Freedom Into Selfish Individualism**
   - *The Misuse*: Treating *"I author my own meaning"* as permission to ghost commitments whenever your mood shifts.
   - *The Correction*: Both Frankl and Camus anchored meaning in **solidarity and responsibility toward concrete human beings**. Freedom without fidelity is just impulse.

| Philosophy | Counterfeit Distortion | Authentic Practice |
| :--- | :--- | :--- |
| **Wang Yangming** | Harsh moral perfectionism and scolding others | Checking your own conscience (*Liangzhi*) first under real pressure |
| **Zhuangzi** | Cynical apathy (*摆烂*) when effort gets hard | Wholehearted craft paired with zero obsession over external applause |
| **Aristotle** | Lukewarm compromise ("splitting the difference" with wrong) | High-courage, context-calibrated judgment (*Phronesis*) |
| **Kant** | Cold, robotic rule-following devoid of warmth | Treating every human—and yourself—with non-negotiable dignity |
| **Frankl / Camus** | Hedonistic *"nothing matters so do whatever"* | Choosing lucid warmth, courage, and contribution without cosmic guarantees |

---

## 9. Quick-Reference Synthesis Across Traditions

| Tradition | Core Concept | 5-Second Field Question | Failure Mode It Prevents |
| :--- | :--- | :--- | :--- |
| **Wang Yangming** | *Zhi Xing He Yi* & *Shi Shang Lian* | *"What does my conscience know right now, and how do I enact it inside this mess?"* | Hypocrisy, procrastination on integrity, fragility under chaos |
| **Zhuangzi** | *Jing Shen Zi You* & *Empty Boat* | *"Am I trapped in a status game or yelling at an empty drifting boat?"* | Rat-race burnout, status envy, taking impersonal friction personally |
| **Aristotle** | *Habitual Excellence* & *Golden Mean* | *"Where is the calibrated middle between spineless and harsh here?"* | People-pleasing ([01-INTEGRITY-KINDNESS-WITH-SPINE-AND-HUMILITY.md](01-INTEGRITY-KINDNESS-WITH-SPINE-AND-HUMILITY.md)) or reckless overreaction |
| **Kant** | *Formula of Humanity* | *"Am I treating this person—or myself—as a full human or a mere tool?"* | Manipulation, selfish dating/networking, self-exploitation |
| **Frankl & Camus** | *Tragic Optimism* & *Invincible Summer* | *"Even if this season is unfair, who do I choose to be inside it today?"* | Cynical nihilism, victimhood, waiting for perfection to enjoy life |

---

## 10. Writing Your Own 5-Line "Pocket Creed" (现代君子座右铭)

During an emotional storm or ethical gray zone, nobody remembers a 300-page treatise. Both Roman Stoics (*hypomnemata*) and Chinese scholars (*座右铭 — desk-side inscriptions*) distilled their philosophy into five or six crisp personal rules they could recall in three seconds.

Use the example below as a starting template, then rewrite any line in your own honest voice:

```markdown
## Personal Operating Creed (Under High Load)
1. **Conscience First (王阳明)**: Trust the first-second gut check of Liangzhi before my ego starts writing clever excuses; treat today's annoyance as live training (事上练).
2. **Light on Status, Heavy on Craft (庄子)**: Pour full care into my work and loved ones, while treating titles, peer flexes, and rude strangers like drifting empty boats.
3. **Warmth With Spine (Aristotle)**: Aim for the calibrated middle—never spineless people-pleasing, never cruel superiority.
4. **Humans Are Never Mere Tools (Kant)**: Speak truth, credit fairly, and never use a partner, friend, or stranger merely as an instrument for my comfort or career.
5. **Lucid Joy Today (Frankl & Camus)**: Stop waiting for a mythical bug-free future to start living; keep my dignity in winter and enjoy tonight's ordinary bowl of noodles.
```

Understanding these five lenses intellectually takes thirty minutes; wiring them into your nervous system takes a repeatable daily loop. Continue to [03-FROM-KNOWING-TO-BECOMING-DAILY-PRACTICE.md](03-FROM-KNOWING-TO-BECOMING-DAILY-PRACTICE.md) (or revisit the baseline audit in [00-README.md](00-README.md)) to turn philosophy into muscle memory.
