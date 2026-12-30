# Data Model: Unique ID Generator (Snowflake)

A distributed unique ID generator produces globally unique, roughly time-ordered 64-bit integers without central coordination. The data model is minimal by design: the "tables" are mostly the ID bit layout itself and the coordination mechanism that assigns machine identifiers. The key insight is encoding enough information into 64 bits to guarantee uniqueness across thousands of machines generating millions of IDs per second, while maintaining temporal ordering for database index friendliness.

## High-Level Architecture

```html preview title="High-Level Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>High-Level Architecture</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1064" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="19-unique-id-generator-0-0-title 19-unique-id-generator-0-0-desc">
        <title id="19-unique-id-generator-0-0-title">High-Level Architecture</title>
        <desc id="19-unique-id-generator-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Client Service, Load Balancer, Generator Node 1 dc=0, machine=0, Generator Node 2 dc=0, machine=1 and 8 related components.</desc>
        <defs>
          <pattern id="19-unique-id-generator-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="19-unique-id-generator-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="19-unique-id-generator-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="19-unique-id-generator-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="19-unique-id-generator-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#19-unique-id-generator-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 380,140 V 172 Q 380,176 376,176 H 376 Q 372,176 372,180 V 260" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#19-unique-id-generator-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 341,324 V 352 Q 341,360 333,360 H 180 Q 172,360 172,368 V 476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 376,324 V 372 Q 376,376 380,376 H 380 Q 384,376 384,380 V 476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 411,324 V 384 Q 411,392 419,392 H 572 Q 580,392 580,400 V 476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 149,544 V 572 Q 149,580 157,580 H 225 Q 233,580 233,588 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 353,544 V 588 Q 353,596 345,596 H 276 Q 268,596 268,604 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 557,544 V 604 Q 557,612 549,612 H 311 Q 303,612 303,620 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 195,544 V 620 Q 195,628 203,628 H 227 a 6,6 0 0,1 12,0 H 262 a 6,6 0 0,1 12,0 H 297 a 6,6 0 0,1 12,0 H 429 Q 437,628 437,636 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 399,544 V 636 Q 399,644 407,644 H 431 a 6,6 0 0,1 12,0 H 464 Q 472,644 472,652 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 603,544 V 652 Q 603,660 595,660 H 515 Q 507,660 507,668 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 584,140 V 192 H 588 V 260" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 592,324 V 400 Q 592,408 600,408 H 776 Q 784,408 784,416 V 476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 788,540 V 668 Q 788,676 780,676 H 692 Q 684,676 684,684 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 688,808 V 840 Q 688,848 680,848 H 488 Q 480,848 480,856 V 916" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 380,140 V 172 Q 380,176 376,176 H 376 Q 372,176 372,180 V 260"/>
        <rect class="dd-mask" x="380" y="212" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="414" y="221" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REQUEST ID</text>
        <rect class="dd-mask" x="241" y="656" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="291" y="665" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HEARTBEAT + LEA…</text>
        <rect class="dd-mask" x="280" y="609" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="316" y="618" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AUDIT TRAIL</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client Service, 1 bit: sign">
          <rect class="dd-mask" x="304" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="304" y="76" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="312" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="328" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="380" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client Service</text>
          <rect class="dd-mask" x="508" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="516" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="530" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="584" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1 bit: sign</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Load Balancer, 41 bits: timestamp">
          <rect class="dd-mask" x="296" y="260" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="296" y="260" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="304" y="266" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="320" y="275" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="372" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer</text>
          <text class="dd-wm-accent" x="440" y="318" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="500" y="260" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="260" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="266" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="275" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="584" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">41 bits: timestamp</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Generator Node 1, Generator Node 2, Generator Node N">
          <rect class="dd-mask" x="96" y="476" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="96" y="476" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="104" y="482" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="118" y="491" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="172" y="513" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Generator Node 1</text>
          <text class="dd-txt-muted" x="172" y="531" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">dc=0, machine=0</text>
          <rect class="dd-mask" x="300" y="476" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="476" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="308" y="482" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="322" y="491" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="376" y="513" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Generator Node 2</text>
          <text class="dd-txt-muted" x="376" y="531" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">dc=0, machine=1</text>
          <rect class="dd-mask" x="504" y="476" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="476" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="512" y="482" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="526" y="491" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="580" y="513" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Generator Node N</text>
          <text class="dd-txt-muted" x="580" y="531" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">dc=1, machine=0</text>
          <rect class="dd-mask" x="708" y="476" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="708" y="476" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="716" y="482" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="730" y="491" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="784" y="519" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">5 bits: dc_id</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: ZooKeeper / etcd, PostgreSQL, 5 bits: machine_id">
          <rect class="dd-mask" x="192" y="744" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="192" y="744" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="200" y="750" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="214" y="759" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="268" y="781" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZooKeeper / etcd</text>
          <text class="dd-txt-muted" x="268" y="799" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">coordination_leases</text>
          <rect class="dd-mask" x="396" y="744" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="396" y="744" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="404" y="750" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="418" y="759" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="472" y="781" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="472" y="799" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">generator_nodes</text>
          <rect class="dd-mask" x="600" y="744" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="600" y="744" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="608" y="750" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="622" y="759" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="684" y="787" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">5 bits: machine_id</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 12 bits: sequence">
          <rect class="dd-mask" x="400" y="916" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="916" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="922" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="931" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="959" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">12 bits: sequence</text>
        </g>
        <line class="dd-rule" x1="40" y1="1012" x2="920" y2="1012" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1028" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1040" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1048" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1040" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1048" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1040" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1048" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1040" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1048" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

## Table Responsibilities

| Table                   | Purpose                                    | Storage                  | Key Characteristic                                                        |
| ----------------------- | ------------------------------------------ | ------------------------ | ------------------------------------------------------------------------- |
| **generator_nodes**     | Registry of all ID generator instances     | PostgreSQL               | Node lifecycle management and health tracking                             |
| **id_format**           | Bit layout specification for generated IDs | N/A (in-memory constant) | Defines the 64-bit structure: timestamp + datacenter + machine + sequence |
| **coordination_leases** | Distributed lock for machine_id assignment | ZooKeeper / etcd         | Prevents two nodes from claiming the same machine_id                      |

## Detailed Field Descriptions

### generator_nodes

| Field            | Type                               | Description                                                                                                                                                                                                   |
| ---------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| node_id          | BIGINT, PK                         | Auto-incrementing identifier for audit purposes. Not used in ID generation itself.                                                                                                                            |
| datacenter_id    | SMALLINT, NOT NULL                 | 5-bit datacenter identifier (0-31). Allows up to 32 datacenters. Assigned based on the physical/cloud region where the node runs.                                                                             |
| machine_id       | SMALLINT, NOT NULL                 | 5-bit machine identifier within a datacenter (0-31). Combined with datacenter_id, uniquely identifies this generator. The (datacenter_id, machine_id) pair must be globally unique.                           |
| hostname         | VARCHAR(255)                       | Server hostname for operational identification. Used by ops teams to locate a specific generator node.                                                                                                        |
| ip_address       | VARCHAR(45)                        | Server IP address (supports IPv6). Used for health checks and network debugging.                                                                                                                              |
| registered_at    | TIMESTAMP                          | When this node first registered. Useful for capacity planning ("how many generators have we deployed over time?").                                                                                            |
| last_heartbeat   | TIMESTAMP, INDEX                   | Last time this node reported healthy. Nodes that miss heartbeats for >30 seconds are considered dead, and their machine_id can be reassigned. Indexed for the health checker to efficiently find stale nodes. |
| status           | ENUM('active', 'draining', 'dead') | Node lifecycle state. `draining` means the node is shutting down gracefully and will not accept new ID requests. `dead` means the lease has expired.                                                          |
| lease_expires_at | TIMESTAMP                          | When this node's claim on its (datacenter_id, machine_id) expires. The node must renew before expiry or lose its assignment. Prevents permanently reserved but unused machine_ids.                            |

**Why only 5 bits for datacenter and machine?** The Snowflake format has a fixed 64-bit budget. 5 bits per field gives 32 datacenters x 32 machines = 1024 generators. Each generator can produce 4096 IDs per millisecond (12-bit sequence). That is 4 billion IDs per second across the system. For most organizations, this is more than sufficient. If more machines are needed, the bit allocation can be adjusted (e.g., 10 bits for machine = 1024 machines per datacenter).

### id_format (Snowflake 64-bit Layout)

| Field         | Bits | Range       | Description                                                                                                                                                                                          |
| ------------- | ---- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| sign          | 1    | 0           | Always 0 (positive number). Ensures the ID is positive in signed 64-bit integer languages (Java long, Go int64).                                                                                     |
| timestamp_ms  | 41   | 0 to 2^41-1 | Milliseconds since a custom epoch (e.g., 2024-01-01). 41 bits cover ~69 years from the epoch. Using a custom epoch (not Unix epoch 1970) maximizes the usable range.                                 |
| datacenter_id | 5    | 0-31        | Identifies which datacenter generated this ID. Encoded directly from generator_nodes.datacenter_id.                                                                                                  |
| machine_id    | 5    | 0-31        | Identifies which machine within the datacenter. Together with datacenter_id, ensures no two generators produce the same bit pattern.                                                                 |
| sequence      | 12   | 0-4095      | Per-millisecond counter. Incremented for each ID generated within the same millisecond on the same machine. 12 bits allow 4096 IDs per millisecond per machine. Resets to 0 on the next millisecond. |

```html preview title="Snowflake 64-Bit Unique ID Layout"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Snowflake 64-Bit Unique ID Layout</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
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
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1120px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 1120px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">Packet Structure · Snowflake 64-Bit ID</p>
    <h1>Snowflake 64-Bit Unique ID Layout</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1120 416" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="snowflake-64bit-id-title snowflake-64bit-id-desc">
        <title id="snowflake-64bit-id-title">Snowflake 64-Bit Unique ID Layout</title>
        <desc id="snowflake-64bit-id-desc">64-bit fixed-width Snowflake identifier layout: 1-bit sign (0), 41-bit millisecond timestamp, 5-bit datacenter ID, 5-bit machine ID, and 12-bit sequence.</desc>
        <defs>
          <pattern id="snowflake-64bit-id-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="snowflake-64bit-id-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="snowflake-64bit-id-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="snowflake-64bit-id-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="snowflake-64bit-id-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#snowflake-64bit-id-dots)" opacity="0.55"/>
<text x="48" y="36" fill="#5a6580" class="dd-txt-soft" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em">BIT BOUNDARY · 64 BITS TOTAL (BIG-ENDIAN LOGICAL ORDER, 16 PX/BIT)</text>
        <line x1="48" y1="76" x2="1072" y2="76" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.5"/>
        <line x1="48" y1="66" x2="48" y2="86" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.5"/>
        <text x="48" y="60" fill="#2d3142" class="dd-txt-ink" font-size="9.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">0</text>
        <line x1="64" y1="66" x2="64" y2="86" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.5"/>
        <text x="64" y="60" fill="#2d3142" class="dd-txt-ink" font-size="9.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">1</text>
        <line x1="176" y1="70" x2="176" y2="82" stroke="#bfc0c0" class="dd-line-soft" stroke-width="1"/>
        <text x="176" y="60" fill="#5a6580" class="dd-txt-soft" font-size="9.5" font-weight="400" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">8</text>
        <line x1="304" y1="70" x2="304" y2="82" stroke="#bfc0c0" class="dd-line-soft" stroke-width="1"/>
        <text x="304" y="60" fill="#5a6580" class="dd-txt-soft" font-size="9.5" font-weight="400" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">16</text>
        <line x1="432" y1="70" x2="432" y2="82" stroke="#bfc0c0" class="dd-line-soft" stroke-width="1"/>
        <text x="432" y="60" fill="#5a6580" class="dd-txt-soft" font-size="9.5" font-weight="400" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">24</text>
        <line x1="560" y1="70" x2="560" y2="82" stroke="#bfc0c0" class="dd-line-soft" stroke-width="1"/>
        <text x="560" y="60" fill="#5a6580" class="dd-txt-soft" font-size="9.5" font-weight="400" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">32</text>
        <line x1="720" y1="66" x2="720" y2="86" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.5"/>
        <text x="720" y="60" fill="#2d3142" class="dd-txt-ink" font-size="9.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">42</text>
        <line x1="800" y1="66" x2="800" y2="86" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.5"/>
        <text x="800" y="60" fill="#2d3142" class="dd-txt-ink" font-size="9.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">47</text>
        <line x1="880" y1="66" x2="880" y2="86" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.5"/>
        <text x="880" y="60" fill="#2d3142" class="dd-txt-ink" font-size="9.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">52</text>
        <line x1="1072" y1="66" x2="1072" y2="86" stroke="#4f5d75" class="dd-line-muted" stroke-width="1.5"/>
        <text x="1072" y="60" fill="#2d3142" class="dd-txt-ink" font-size="9.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">64</text>
        <rect x="48" y="104" width="16" height="88" fill="#f5f5f5" class="dd-mask"/>
        <rect x="48" y="104" width="16" height="88" fill="rgba(79,93,117,0.10)" stroke="#5a6580" class="dd-box-input" stroke-width="1.5"/>
        <text x="56" y="152" fill="#2d3142" class="dd-txt-ink" font-size="11" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">0</text>
        <rect x="64" y="104" width="656" height="88" fill="#f5f5f5" class="dd-mask"/>
        <rect x="64" y="104" width="656" height="88" fill="rgba(191,69,32,0.08)" stroke="#bf4520" class="dd-box-focal" stroke-width="1.5"/>
        <text x="392" y="144" fill="#bf4520" class="dd-txt-accent" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">timestamp_ms</text>
        <text x="392" y="164" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">bits 1–41 · 41 bits · ~69 years from custom epoch</text>
        <rect x="720" y="104" width="80" height="88" fill="#f5f5f5" class="dd-mask"/>
        <rect x="720" y="104" width="80" height="88" fill="#ffffff" stroke="#2d3142" class="dd-box-backend" stroke-width="1.5"/>
        <text x="760" y="144" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DC ID</text>
        <text x="760" y="164" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">42–46 · 5b</text>
        <rect x="800" y="104" width="80" height="88" fill="#f5f5f5" class="dd-mask"/>
        <rect x="800" y="104" width="80" height="88" fill="#ffffff" stroke="#2d3142" class="dd-box-backend" stroke-width="1.5"/>
        <text x="840" y="144" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Machine</text>
        <text x="840" y="164" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">47–51 · 5b</text>
        <rect x="880" y="104" width="192" height="88" fill="#f5f5f5" class="dd-mask"/>
        <rect x="880" y="104" width="192" height="88" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" class="dd-box-store" stroke-width="1.5"/>
        <text x="976" y="144" fill="#2d3142" class="dd-txt-ink" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">sequence</text>
        <text x="976" y="164" fill="#4f5d75" class="dd-txt-muted" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">bits 52–63 · 12 bits</text>
        <path d="M 56,192 V 212 H 144 V 228" fill="none" stroke="#bfc0c0" class="dd-line-soft" stroke-width="1" stroke-dasharray="3,3"/>
        <rect x="48" y="228" width="192" height="96" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="48" y="228" width="192" height="96" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" class="dd-box-input" stroke-width="1.2"/>
        <text x="60" y="252" fill="#2d3142" class="dd-txt-ink" font-size="11.5" font-weight="600" font-family="'Geist', system-ui, sans-serif">sign (1 bit)</text>
        <text x="60" y="274" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist Mono', ui-monospace, monospace">Range: Always 0</text>
        <text x="60" y="294" fill="#5a6580" class="dd-txt-soft" font-size="9.5" font-family="'Geist Mono', ui-monospace, monospace">Positive int64</text>
        <text x="60" y="312" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace">bit 0</text>
        <path d="M 392,192 V 212 H 352 V 228" fill="none" stroke="#bfc0c0" class="dd-line-soft" stroke-width="1" stroke-dasharray="3,3"/>
        <rect x="256" y="228" width="192" height="96" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="256" y="228" width="192" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" class="dd-box-focal" stroke-width="1.2"/>
        <text x="268" y="252" fill="#bf4520" class="dd-txt-accent" font-size="11.5" font-weight="600" font-family="'Geist', system-ui, sans-serif">timestamp_ms (41 bits)</text>
        <text x="268" y="274" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist Mono', ui-monospace, monospace">Range: 0 to 2^41 - 1</text>
        <text x="268" y="294" fill="#5a6580" class="dd-txt-soft" font-size="9.5" font-family="'Geist Mono', ui-monospace, monospace">ms since epoch</text>
        <text x="268" y="312" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace">bits 1–41</text>
        <path d="M 760,192 V 212 H 560 V 228" fill="none" stroke="#bfc0c0" class="dd-line-soft" stroke-width="1" stroke-dasharray="3,3"/>
        <rect x="464" y="228" width="192" height="96" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="464" y="228" width="192" height="96" rx="6" fill="#ffffff" stroke="#2d3142" class="dd-box-backend" stroke-width="1.2"/>
        <text x="476" y="252" fill="#2d3142" class="dd-txt-ink" font-size="11.5" font-weight="600" font-family="'Geist', system-ui, sans-serif">datacenter_id (5 bits)</text>
        <text x="476" y="274" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist Mono', ui-monospace, monospace">Range: 0 – 31</text>
        <text x="476" y="294" fill="#5a6580" class="dd-txt-soft" font-size="9.5" font-family="'Geist Mono', ui-monospace, monospace">32 datacenters</text>
        <text x="476" y="312" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace">bits 42–46</text>
        <path d="M 840,192 V 212 H 768 V 228" fill="none" stroke="#bfc0c0" class="dd-line-soft" stroke-width="1" stroke-dasharray="3,3"/>
        <rect x="672" y="228" width="192" height="96" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="672" y="228" width="192" height="96" rx="6" fill="#ffffff" stroke="#2d3142" class="dd-box-backend" stroke-width="1.2"/>
        <text x="684" y="252" fill="#2d3142" class="dd-txt-ink" font-size="11.5" font-weight="600" font-family="'Geist', system-ui, sans-serif">machine_id (5 bits)</text>
        <text x="684" y="274" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist Mono', ui-monospace, monospace">Range: 0 – 31</text>
        <text x="684" y="294" fill="#5a6580" class="dd-txt-soft" font-size="9.5" font-family="'Geist Mono', ui-monospace, monospace">32 nodes / DC</text>
        <text x="684" y="312" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace">bits 47–51</text>
        <line x1="976" y1="192" x2="976" y2="228" stroke="#bfc0c0" class="dd-line-soft" stroke-width="1" stroke-dasharray="3,3"/>
        <rect x="880" y="228" width="192" height="96" rx="6" fill="#f5f5f5" class="dd-mask"/>
        <rect x="880" y="228" width="192" height="96" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" class="dd-box-store" stroke-width="1.2"/>
        <text x="892" y="252" fill="#2d3142" class="dd-txt-ink" font-size="11.5" font-weight="600" font-family="'Geist', system-ui, sans-serif">sequence (12 bits)</text>
        <text x="892" y="274" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist Mono', ui-monospace, monospace">Range: 0 – 4,095</text>
        <text x="892" y="294" fill="#5a6580" class="dd-txt-soft" font-size="9.5" font-family="'Geist Mono', ui-monospace, monospace">IDs / ms / node</text>
        <text x="892" y="312" fill="#5a6580" class="dd-txt-soft" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace">bits 52–63</text>
        <line x1="48" y1="352" x2="1072" y2="352" stroke="rgba(45,49,66,0.12)" class="dd-rule" stroke-width="1"/>
        <text x="48" y="376" fill="#4f5d75" class="dd-txt-muted" font-size="8.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect x="132" y="366" width="14" height="12" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" class="dd-box-focal" stroke-width="1.2"/>
        <text x="154" y="376" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist', system-ui, sans-serif">Time-ordered primary field (41b)</text>
        <rect x="376" y="366" width="14" height="12" rx="2" fill="#ffffff" stroke="#2d3142" class="dd-box-backend" stroke-width="1.2"/>
        <text x="398" y="376" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist', system-ui, sans-serif">Generator topology (DC + machine, 10b)</text>
        <rect x="664" y="366" width="14" height="12" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" class="dd-box-store" stroke-width="1.2"/>
        <text x="686" y="376" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist', system-ui, sans-serif">Per-ms counter (12b)</text>
        <rect x="848" y="366" width="14" height="12" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" class="dd-box-input" stroke-width="1.2"/>
        <text x="870" y="376" fill="#4f5d75" class="dd-txt-muted" font-size="9.5" font-family="'Geist', system-ui, sans-serif">Fixed sign bit (1b)</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

**Why timestamp as the most significant bits?** IDs generated later have larger timestamps, making them numerically larger. This means IDs are roughly time-ordered, which is critical for database performance: B-tree indexes perform best with monotonically increasing keys (no random page splits). This is why Snowflake IDs are superior to UUIDs for primary keys in write-heavy databases.

**Why a custom epoch instead of Unix epoch?** Unix epoch (1970-01-01) has already consumed ~54 years of the 69-year range. A custom epoch (e.g., system launch date) pushes the overflow date far into the future. Twitter's Snowflake used a 2010 epoch, giving it until ~2079.

**Why 12 bits for sequence?** 4096 IDs per millisecond per machine = 4M IDs per second per machine. This handles even the most aggressive burst traffic. If a machine exhausts 4096 in a single millisecond (rare), it waits until the next millisecond, introducing at most 1ms of latency.

```html preview title="Interactive 64-Bit Snowflake ID Bit-Packer & B-Tree Locality vs UUIDv4 Lab"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --panel-alt: #f1f5f9;
    --ink: #0f172a; --muted: #475569; --border: #cbd5e1;
    --accent: var(--docs-accent, #2563eb);
    --good: #059669; --warn: #d97706; --bad: #dc2626;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
      --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
      --good: #3fb950; --warn: #d29922; --bad: #f85149;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
    --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
    --good: #3fb950; --warn: #d29922; --bad: #f85149;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto; overflow-x: hidden;
    background: var(--bg); color: var(--ink);
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    font-size: 12px; line-height: 1.38;
  }
  .wrap { padding: 12px; display: flex; flex-direction: column; gap: 9px; }
  .toolbar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 8px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px;
  }
  .sliders, .btns { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  label {
    display: inline-flex; align-items: center; gap: 5px;
    font-weight: 600; font-size: 11.5px; font-variant-numeric: tabular-nums;
  }
  input[type="range"] { width: 72px; accent-color: var(--accent); cursor: pointer; }
  button {
    appearance: none; border: 1px solid var(--border); background: var(--panel);
    color: var(--ink); padding: 5px 9px; border-radius: 6px; font-size: 11.5px;
    font-weight: 600; cursor: pointer; font-variant-numeric: tabular-nums;
  }
  button.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
  button:hover { border-color: var(--accent); }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 9px 10px; display: flex; flex-direction: column; gap: 6px;
  }
  .card-head {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
    gap: 6px; font-size: 11px; font-weight: 700; color: var(--muted);
  }
  .mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-variant-numeric: tabular-nums;
  }
  .id-readout { color: var(--ink); font-size: 12px; font-weight: 700; }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr));
    gap: 9px;
  }
  .metrics {
    display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px;
  }
  .metric {
    padding: 2px 7px; border-radius: 999px; font-size: 10.5px; font-weight: 600;
    background: var(--panel-alt); border: 1px solid var(--border);
  }
  .good-txt { color: var(--good); }
  .bad-txt { color: var(--bad); }
</style>
</head>
<body>
<div class="wrap">
  <div class="toolbar">
    <div class="sliders">
      <label>DC <span class="mono" id="dcVal">03</span>
        <input type="range" id="dcRange" min="0" max="31" value="3" />
      </label>
      <label>Worker <span class="mono" id="wkVal">17</span>
        <input type="range" id="wkRange" min="0" max="31" value="17" />
      </label>
    </div>
    <div class="btns">
      <button class="primary" id="btnMint">Mint Next ID (+seq)</button>
      <button id="btnBurst">Burst 4 IDs (Same ms)</button>
      <button id="btnTick">+1 ms Tick (seq=0)</button>
      <button id="btnReset">Reset</button>
    </div>
  </div>

  <div class="card">
    <div class="card-head">
      <span>64-BIT SNOWFLAKE REGISTER: (ts_ms &lt;&lt; 22) | (dc &lt;&lt; 17) | (worker &lt;&lt; 12) | seq</span>
      <span class="mono id-readout" id="idOut">int64: —</span>
    </div>
    <svg id="bitSvg" viewBox="0 0 760 88" width="100%" height="auto" role="img" aria-label="64-bit Snowflake binary layout"></svg>
  </div>

  <div class="grid">
    <div class="card">
      <div class="card-head">
        <span>SNOWFLAKE PK (8 B) — SEQUENTIAL RIGHTMOST APPEND</span>
        <span class="mono good-txt" id="sfSummary">0 mid-splits</span>
      </div>
      <svg id="sfTreeSvg" viewBox="0 0 360 152" width="100%" height="auto" role="img" aria-label="Snowflake B-tree sequential rightmost leaf append"></svg>
      <div class="metrics mono" id="sfMetrics"></div>
    </div>

    <div class="card">
      <div class="card-head">
        <span>RANDOM UUIDv4 PK (16 B) — SCATTERED PAGE SPLITS</span>
        <span class="mono bad-txt" id="uuSummary">0 mid-splits</span>
      </div>
      <svg id="uuTreeSvg" viewBox="0 0 360 152" width="100%" height="auto" role="img" aria-label="UUIDv4 B-tree random leaf page splits"></svg>
      <div class="metrics mono" id="uuMetrics"></div>
    </div>
  </div>
</div>

<script>
(function () {
  var CUSTOM_EPOCH_DELTA = 91824501120n; // ~2.9 years after 2024-01-01 epoch
  var state = {};

  function reset() {
    state = {
      tsDelta: CUSTOM_EPOCH_DELTA,
      dc: parseInt(document.getElementById('dcRange').value, 10),
      wk: parseInt(document.getElementById('wkRange').value, 10),
      seq: 0,
      inserts: 6,
      // Snowflake leaves: capacity 4 keys/leaf, sequential fill from left to right
      sfLeaves: [4, 2],
      sfRightAlloc: 1,
      // UUIDv4 leaves: random mid-tree splits leave 50%-filled pages
      uuLeaves: [3, 2, 2],
      uuMidSplits: 1,
      uuDirtyPages: 3,
      prng: 1337
    };
  }

  function nextRand(max) {
    state.prng = (state.prng * 1103515245 + 12345) & 0x7fffffff;
    return state.prng % max;
  }

  function currentBigIntId() {
    return (state.tsDelta << 22n) |
           (BigInt(state.dc) << 17n) |
           (BigInt(state.wk) << 12n) |
           BigInt(state.seq);
  }

  function insertOneKey() {
    state.inserts += 1;
    // Snowflake always appends to rightmost leaf
    var lastIdx = state.sfLeaves.length - 1;
    if (state.sfLeaves[lastIdx] < 4) {
      state.sfLeaves[lastIdx] += 1;
    } else {
      if (state.sfLeaves.length >= 5) state.sfLeaves.shift();
      state.sfLeaves.push(1);
      state.sfRightAlloc += 1;
    }
    // UUIDv4 lands in a random leaf; if full (4), triggers a 50/50 mid-tree split (2 + 2 + 1 -> 3 & 2)
    var idx = nextRand(state.uuLeaves.length);
    state.uuDirtyPages += 1;
    if (state.uuLeaves[idx] < 4) {
      state.uuLeaves[idx] += 1;
    } else {
      state.uuMidSplits += 1;
      state.uuLeaves.splice(idx, 1, 3, 2);
      if (state.uuLeaves.length > 5) state.uuLeaves.pop();
    }
  }

  function renderBits() {
    var idVal = currentBigIntId();
    var bin = idVal.toString(2).padStart(64, '0');
    var hex = '0x' + idVal.toString(16).padStart(16, '0');
    document.getElementById('idOut').textContent = 'int64: ' + idVal.toString() + '  (' + hex + ')';

    var out = [];
    var x0 = 8, bw = 11.4, gap = 0.25;
    var segs = [
      { s: 0, e: 0, label: '0', col: 'var(--muted)' },
      { s: 1, e: 41, label: '41b timestamp_ms (' + state.tsDelta.toString() + ' ms)', col: 'var(--accent)' },
      { s: 42, e: 46, label: '5b DC=' + state.dc, col: 'var(--good)' },
      { s: 47, e: 51, label: '5b WK=' + state.wk, col: 'var(--warn)' },
      { s: 52, e: 63, label: '12b seq=' + state.seq, col: 'var(--bad)' }
    ];

    segs.forEach(function (seg) {
      var sx = x0 + seg.s * (bw + gap);
      var sw = (seg.e - seg.s + 1) * (bw + gap) - gap;
      out.push('<line x1="' + sx + '" y1="18" x2="' + (sx + sw) + '" y2="18" stroke="' + seg.col + '" stroke-width="2"/>');
      if (sw > 30) {
        out.push('<text x="' + (sx + sw / 2) + '" y="13" text-anchor="middle" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="' + seg.col + '">' + seg.label + '</text>');
      }
    });

    for (var i = 0; i < 64; i++) {
      var bit = bin[i];
      var col = i === 0 ? 'var(--muted)' : (i <= 41 ? 'var(--accent)' : (i <= 46 ? 'var(--good)' : (i <= 51 ? 'var(--warn)' : 'var(--bad)')));
      var x = x0 + i * (bw + gap);
      var activeBg = bit === '1' ? 'color-mix(in srgb, ' + col + ' 18%, var(--panel))' : 'var(--panel-alt)';
      out.push('<rect x="' + x.toFixed(1) + '" y="24" width="10.6" height="32" rx="2" fill="' + activeBg + '" stroke="' + col + '" stroke-width="0.9"/>');
      out.push('<text x="' + (x + 5.3).toFixed(1) + '" y="44" text-anchor="middle" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">' + bit + '</text>');
    }
    [0, 1, 41, 42, 46, 47, 51, 52, 63].forEach(function (idx) {
      var lx = x0 + idx * (bw + gap) + 5.3;
      out.push('<text x="' + lx.toFixed(1) + '" y="71" text-anchor="middle" font-size="8.5" font-family="ui-monospace, monospace" fill="var(--muted)">' + idx + '</text>');
    });
    out.push('<text x="380" y="84" text-anchor="middle" font-size="9.5" font-family="ui-monospace, monospace" fill="var(--muted)">MSB timestamp bits keep IDs monotonically increasing → 100% sequential B-tree inserts</text>');
    document.getElementById('bitSvg').innerHTML = out.join('');
  }

  function renderTree(svgId, leaves, isSnowflake) {
    var out = [];
    // Root node
    out.push('<rect x="125" y="6" width="110" height="28" rx="5" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.3"/>');
    out.push('<text x="180" y="24" text-anchor="middle" font-size="10" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">B-Tree Root</text>');

    var n = leaves.length;
    var w = 58, gap = 10;
    var totalW = n * w + (n - 1) * gap;
    var startX = (360 - totalW) / 2;

    leaves.forEach(function (fillCount, idx) {
      var lx = startX + idx * (w + gap);
      var isTarget = isSnowflake ? (idx === n - 1) : (fillCount <= 2);
      var stroke = isTarget ? (isSnowflake ? 'var(--good)' : 'var(--bad)') : 'var(--border)';
      out.push('<line x1="180" y1="34" x2="' + (lx + w / 2) + '" y2="62" stroke="' + stroke + '" stroke-width="1.2"/>');
      out.push('<rect x="' + lx + '" y="62" width="' + w + '" height="64" rx="5" fill="var(--panel)" stroke="' + stroke + '" stroke-width="1.4"/>');
      for (var s = 0; s < 4; s++) {
        var sy = 68 + s * 13;
        var filled = s < fillCount;
        var slotFill = filled ? (isSnowflake ? 'var(--good)' : 'var(--warn)') : 'var(--panel-alt)';
        out.push('<rect x="' + (lx + 6) + '" y="' + sy + '" width="' + (w - 12) + '" height="9.5" rx="2" fill="' + slotFill + '" opacity="' + (filled ? '0.82' : '1') + '"/>');
      }
      var pct = Math.round((fillCount / 4) * 100) + '%';
      out.push('<text x="' + (lx + w / 2) + '" y="141" text-anchor="middle" font-size="9" font-weight="700" font-family="ui-monospace, monospace" fill="var(--muted)">P' + (idx + 1) + ':' + pct + '</text>');
    });
    document.getElementById(svgId).innerHTML = out.join('');
  }

  function renderAll() {
    document.getElementById('dcVal').textContent = String(state.dc).padStart(2, '0');
    document.getElementById('wkVal').textContent = String(state.wk).padStart(2, '0');
    renderBits();
    renderTree('sfTreeSvg', state.sfLeaves, true);
    renderTree('uuTreeSvg', state.uuLeaves, false);

    var sfSum = state.sfLeaves.reduce(function (a, b) { return a + b; }, 0);
    var sfFill = Math.round((sfSum / (state.sfLeaves.length * 4)) * 100);
    var uuSum = state.uuLeaves.reduce(function (a, b) { return a + b; }, 0);
    var uuFill = Math.round((uuSum / (state.uuLeaves.length * 4)) * 100);

    document.getElementById('sfSummary').textContent = '0 mid-splits | ' + sfFill + '% fill';
    document.getElementById('uuSummary').textContent = state.uuMidSplits + ' mid-splits | ' + uuFill + '% fill';

    document.getElementById('sfMetrics').innerHTML =
      '<span class="metric">key_bytes: ' + (state.inserts * 8) + ' B</span>' +
      '<span class="metric">hot_buffer_pages: 1 (rightmost)</span>' +
      '<span class="metric">right_allocs: ' + state.sfRightAlloc + '</span>';

    document.getElementById('uuMetrics').innerHTML =
      '<span class="metric">key_bytes: ' + (state.inserts * 16) + ' B (2x)</span>' +
      '<span class="metric">dirty_pages_touched: ' + state.uuDirtyPages + '</span>' +
      '<span class="metric">50%_page_splits: ' + state.uuMidSplits + '</span>';
  }

  document.getElementById('dcRange').addEventListener('input', function (e) {
    state.dc = parseInt(e.target.value, 10);
    renderAll();
  });
  document.getElementById('wkRange').addEventListener('input', function (e) {
    state.wk = parseInt(e.target.value, 10);
    renderAll();
  });
  document.getElementById('btnMint').addEventListener('click', function () {
    state.seq = (state.seq + 1) & 4095;
    if (state.seq === 0) state.tsDelta += 1n;
    insertOneKey();
    renderAll();
  });
  document.getElementById('btnBurst').addEventListener('click', function () {
    for (var i = 0; i < 4; i++) {
      state.seq = (state.seq + 1) & 4095;
      if (state.seq === 0) state.tsDelta += 1n;
      insertOneKey();
    }
    renderAll();
  });
  document.getElementById('btnTick').addEventListener('click', function () {
    state.tsDelta += 1n;
    state.seq = 0;
    insertOneKey();
    renderAll();
  });
  document.getElementById('btnReset').addEventListener('click', function () {
    reset();
    renderAll();
  });

  reset();
  renderAll();
})();
</script>
</body>
</html>
```

### coordination_leases (ZooKeeper/etcd)

| Field        | Type       | Description                                                                                                                                   |
| ------------ | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| path         | STRING, PK | Hierarchical path: `/id-gen/workers/{datacenter_id}/{machine_id}`. The path structure encodes the (dc, machine) assignment.                   |
| hostname     | STRING     | Which server holds this lease. Used for conflict detection if two servers claim the same path.                                                |
| ip           | STRING     | Lease holder's IP address. Used for health checks.                                                                                            |
| lease_expiry | TIMESTAMP  | When the lease must be renewed. If not renewed, ZooKeeper's ephemeral node is automatically deleted, freeing the machine_id for reassignment. |

**Why ZooKeeper/etcd for coordination?** The most critical invariant is that no two nodes simultaneously use the same (datacenter_id, machine_id). This requires distributed consensus. ZooKeeper provides ephemeral nodes that are automatically deleted when a node's session expires (crashes, network partition). This guarantees machine_id recovery without manual intervention.

**Why not use a database sequence or auto-increment?** A database sequence is a single point of failure and a bottleneck. At 100K+ IDs per second, the sequence table becomes a hot row under contention. Snowflake's design eliminates central coordination entirely: each machine generates IDs independently using only its local clock and its pre-assigned (dc, machine) pair.

## ER Diagram

```html preview title="ER Diagram"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ER Diagram</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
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
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1000px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 960px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">Data Model · Interviews</p>
    <h1>ER Diagram</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 552" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="19-unique-id-generator-2-2-title 19-unique-id-generator-2-2-desc">
        <title id="19-unique-id-generator-2-2-title">ER Diagram</title>
        <desc id="19-unique-id-generator-2-2-desc">Data Model diagram for ER Diagram illustrating relationships across generator_nodes, coordination_leases, id_format.</desc>
        <defs>
          <pattern id="19-unique-id-generator-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="19-unique-id-generator-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="19-unique-id-generator-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="19-unique-id-generator-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="19-unique-id-generator-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#19-unique-id-generator-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 240,150 H 252 Q 260,150 260,158 V 234 Q 260,242 268,242 H 332" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#19-unique-id-generator-2-2-arrow)"/>
        <rect class="dd-mask" x="48" y="48" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="48" y="48" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="48" y1="92" x2="240" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="60" y="63" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="60" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">generator_nodes</text>
        <text class="dd-txt-ink" x="60" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT node_id PK</text>
        <text class="dd-txt-ink" x="60" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">SMALLINT datacenter_id</text>
        <text class="dd-txt-ink" x="60" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">SMALLINT machine_id</text>
        <text class="dd-txt-ink" x="60" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR hostname</text>
        <text class="dd-txt-ink" x="60" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR ip_address</text>
        <text class="dd-txt-ink" x="60" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP registered_at</text>
        <text class="dd-txt-ink" x="60" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP last_heartbeat</text>
        <text class="dd-txt-ink" x="60" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="332" y="176" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="332" y="176" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="332" y1="220" x2="524" y2="220" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="344" y="191" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="344" y="210" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">coordination_leases</text>
        <text class="dd-txt-ink" x="344" y="236" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING path PK</text>
        <text class="dd-txt-ink" x="344" y="254" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING hostname</text>
        <text class="dd-txt-ink" x="344" y="272" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING ip</text>
        <text class="dd-txt-ink" x="344" y="290" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP lease_expiry</text>
        <rect class="dd-mask" x="48" y="288" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="48" y="288" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="48" y1="332" x2="240" y2="332" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="303" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="60" y="322" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">id_format</text>
        <text class="dd-txt-ink" x="60" y="348" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BITS_1 sign</text>
        <text class="dd-txt-ink" x="60" y="366" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BITS_41 timestamp_ms</text>
        <text class="dd-txt-ink" x="60" y="384" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BITS_5 datacenter_id</text>
        <text class="dd-txt-ink" x="60" y="402" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BITS_5 machine_id</text>
        <text class="dd-txt-ink" x="60" y="420" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BITS_12 sequence</text>
        <line class="dd-rule" x1="40" y1="500" x2="920" y2="500" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="516" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="526" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="534" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="526" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="534" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```


## Data Flow

### Node Startup (Registration)

```html preview title="Node Startup (Registration)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Node Startup (Registration)</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Node Startup (Registration)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1072" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="19-unique-id-generator-3-3-title 19-unique-id-generator-3-3-desc">
        <title id="19-unique-id-generator-3-3-title">Node Startup (Registration)</title>
        <desc id="19-unique-id-generator-3-3-desc">Architecture diagram for Node Startup (Registration) illustrating relationships across ID generator service starts, Read datacenter_id from environment config, Try creating ephemeral node /id-gen/workers/dc_id/machine_id</desc>
        <defs>
          <pattern id="19-unique-id-generator-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="19-unique-id-generator-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="19-unique-id-generator-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="19-unique-id-generator-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="19-unique-id-generator-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#19-unique-id-generator-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,104 V 124 H 484 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 476,228 V 242 Q 476,248 482,248 H 482 Q 488,248 488,254 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 472,352 V 364 Q 472,372 480,372 H 484 Q 492,372 492,380 V 416" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#19-unique-id-generator-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 457,480 V 492 Q 457,500 449,500 H 378 Q 370,500 370,508 V 560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 503,480 V 508 Q 503,516 511,516 H 596 Q 604,516 604,524 V 560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 374,620 V 632 Q 374,640 382,640 H 460 Q 468,640 468,648 V 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 480,744 V 764 H 478 V 808" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 478,868 V 888 H 480 V 932" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 472,352 V 364 Q 472,372 480,372 H 484 Q 492,372 492,380 V 416"/>
        <rect class="dd-mask" x="398" y="507" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="414" y="516" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="504" y="497" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="554" y="506" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (ALL 32 TAKE…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: ID generator service starts">
          <rect class="dd-mask" x="364" y="48" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="48" width="232" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ID generator service starts</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Read datacenter_id">
          <rect class="dd-mask" x="396" y="168" width="168" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="168" width="168" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="194" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Read datacenter_id</text>
          <text class="dd-txt-muted" x="480" y="212" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">from environment config</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Try creating ephemeral node">
          <rect class="dd-mask" x="364" y="292" width="232" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="292" width="232" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="318" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Try creating ephemeral node</text>
          <text class="dd-txt-muted" x="480" y="336" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">/id-gen/workers/dc_id/machine_id</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Lease acquired?">
          <rect class="dd-mask" x="404" y="416" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="416" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="422" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="432" y="431" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="459" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Lease acquired?</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Store dc_id + machine_id, FATAL: Cannot start">
          <rect class="dd-mask" x="264" y="560" width="212" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="264" y="560" width="212" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="370" y="586" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Store dc_id + machine_id</text>
          <text class="dd-txt-muted" x="370" y="604" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">in memory</text>
          <rect class="dd-mask" x="516" y="560" width="176" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="560" width="176" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="604" y="586" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FATAL: Cannot start</text>
          <text class="dd-txt-muted" x="604" y="604" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Alert ops</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: INSERT into generator_nodes">
          <rect class="dd-mask" x="364" y="684" width="232" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="364" y="684" width="232" height="60" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="480" y="710" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INSERT into generator_nodes</text>
          <text class="dd-txt-muted" x="480" y="728" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">for audit trail</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Start heartbeat loop:">
          <rect class="dd-mask" x="384" y="808" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="808" width="188" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="834" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Start heartbeat loop:</text>
          <text class="dd-txt-muted" x="478" y="852" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Renew lease every 10s</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Node ready to generate IDs">
          <rect class="dd-mask" x="368" y="932" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="932" width="224" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="964" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Node ready to generate IDs</text>
        </g>
        <line class="dd-rule" x1="40" y1="1020" x2="920" y2="1020" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1036" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1048" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1048" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1048" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-optional" x="385" y="1048" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="405" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

### ID Generation (Hot Path)

```html preview title="ID Generation (Hot Path)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ID Generation (Hot Path)</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>ID Generation (Hot Path)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1196" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="19-unique-id-generator-4-4-title 19-unique-id-generator-4-4-desc">
        <title id="19-unique-id-generator-4-4-title">ID Generation (Hot Path)</title>
        <desc id="19-unique-id-generator-4-4-desc">Architecture diagram for ID Generation (Hot Path) illustrating relationships across Client requests new unique ID, Read current clock timestamp_ms, Same millisecond as last?, Increment sequence counter and 7 related comp</desc>
        <defs>
          <pattern id="19-unique-id-generator-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="19-unique-id-generator-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="19-unique-id-generator-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="19-unique-id-generator-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="19-unique-id-generator-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#19-unique-id-generator-4-4-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,104 V 116 Q 480,124 488,124 H 498 Q 506,124 506,132 V 184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 484,244 V 260 Q 484,264 480,264 H 480 Q 476,264 476,268 V 308" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 457,376 V 388 Q 457,396 449,396 H 384 Q 376,396 376,404 V 456" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 503,376 V 404 Q 503,412 511,412 H 606 Q 614,412 614,420 V 456" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 380,512 V 528 Q 380,536 388,536 H 480 Q 488,536 488,544 V 596" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 465,660 V 672 Q 465,680 457,680 H 409 Q 401,680 401,688 V 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 327,780 V 704 Q 327,696 319,696 H 236 Q 228,696 228,688 V 148 Q 228,140 236,140 H 446 Q 454,140 454,148 V 184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-4-4-arrow)"/>
        <path class="dd-line-accent" d="M 511,660 V 704 Q 511,712 519,712 H 577 Q 585,712 585,720 V 772" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#19-unique-id-generator-4-4-arrow-accent)"/>
        <path class="dd-line-muted" d="M 618,516 V 544 Q 618,552 626,552 H 720 Q 728,552 728,560 V 720 Q 728,728 720,728 H 651 Q 643,728 643,736 V 772" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 589,840 V 852 Q 589,860 581,860 H 354 Q 346,860 346,868 V 928" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 647,840 V 868 Q 647,876 639,876 H 584 Q 576,876 576,884 V 920" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 580,992 V 1004 Q 580,1012 572,1012 H 480 Q 472,1012 472,1020 V 1056" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-4-4-arrow)"/>
        <path data-motion-item data-step="6" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 511,660 V 704 Q 511,712 519,712 H 577 Q 585,712 585,720 V 772"/>
        <rect class="dd-mask" x="400" y="403" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="416" y="412" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="546" y="393" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="558" y="402" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="409" y="724" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="425" y="733" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="536" y="693" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="548" y="702" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="452" y="841" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="468" y="850" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="600" y="857" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="612" y="866" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client requests new unique ID">
          <rect class="dd-mask" x="368" y="48" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="368" y="48" width="224" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client requests new unique</text>
          <text class="dd-txt-ink" x="480" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ID</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Read current clock">
          <rect class="dd-mask" x="396" y="184" width="168" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="184" width="168" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="210" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Read current clock</text>
          <text class="dd-txt-muted" x="480" y="228" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">timestamp_ms</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Same millisecond">
          <rect class="dd-mask" x="404" y="308" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="308" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="314" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="432" y="323" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="345" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Same millisecond</text>
          <text class="dd-txt-muted" x="480" y="363" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">as last?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Increment sequence counter, Reset sequence = 0">
          <rect class="dd-mask" x="264" y="456" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="264" y="456" width="224" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="376" y="488" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Increment sequence counter</text>
          <rect class="dd-mask" x="528" y="456" width="172" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="456" width="172" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="614" y="482" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reset sequence = 0</text>
          <text class="dd-txt-muted" x="614" y="500" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Update last_timestamp_ms</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: sequence &gt; 4095?">
          <rect class="dd-mask" x="404" y="596" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="596" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="602" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="432" y="611" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="639" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">sequence &gt; 4095?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Wait until next millisecond, Clock regression?">
          <rect class="dd-mask" x="248" y="780" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="248" y="780" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="364" y="812" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Wait until next millisecond</text>
          <rect class="dd-mask" x="520" y="772" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="520" y="772" width="188" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="528" y="778" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="548" y="787" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="614" y="809" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Clock regression?</text>
          <text class="dd-txt-muted" x="614" y="827" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">timestamp &lt; last_timestamp?</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: REJECT, Compose 64-bit ID:">
          <rect class="dd-mask" x="272" y="928" width="148" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="928" width="148" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="346" y="954" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">REJECT</text>
          <text class="dd-txt-muted" x="346" y="972" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">clock went backwards</text>
          <rect class="dd-mask" x="460" y="920" width="232" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="460" y="920" width="232" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="576" y="946" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Compose 64-bit ID:</text>
          <text class="dd-txt-muted" x="576" y="964" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(timestamp &lt;&lt; 22) | · (dc_id &lt;&lt; 17) |</text>
          <text class="dd-txt-muted" x="576" y="977" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· (machine_id &lt;&lt; 12) | · sequence</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Return ID to client">
          <rect class="dd-mask" x="392" y="1056" width="176" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="392" y="1056" width="176" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1088" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return ID to client</text>
        </g>
        <line class="dd-rule" x1="40" y1="1144" x2="920" y2="1144" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1160" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1172" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1180" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1172" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1180" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1172" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1180" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Node Shutdown / Failure

```html preview title="Node Shutdown / Failure"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Node Shutdown / Failure</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Node Shutdown / Failure</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 912" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="19-unique-id-generator-5-5-title 19-unique-id-generator-5-5-desc">
        <title id="19-unique-id-generator-5-5-title">Node Shutdown / Failure</title>
        <desc id="19-unique-id-generator-5-5-desc">Architecture diagram for Node Shutdown / Failure illustrating relationships across Graceful shutdown, Set status = draining, Stop accepting ID requests, Release coordination_lease Delete ZooKeeper node and 7 related comp</desc>
        <defs>
          <pattern id="19-unique-id-generator-5-5-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="19-unique-id-generator-5-5-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="19-unique-id-generator-5-5-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="19-unique-id-generator-5-5-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="19-unique-id-generator-5-5-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#19-unique-id-generator-5-5-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 352,112 V 129 Q 352,132 349,132 H 349 Q 346,132 346,135 V 192" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#19-unique-id-generator-5-5-arrow-accent)"/>
        <path class="dd-line-muted" d="M 358,256 V 272 Q 358,280 350,280 H 348 Q 340,280 340,288 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 336,404 V 416 Q 336,424 344,424 H 360 Q 368,424 368,432 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 372,552 V 567 Q 372,572 367,572 H 367 Q 362,572 362,577 V 632" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 580,112 V 142 Q 580,148 586,148 H 586 Q 592,148 592,154 V 192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 596,260 V 288 Q 596,296 604,296 H 604 Q 612,296 612,304 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 616,404 V 435 Q 616,440 611,440 H 611 Q 606,440 606,445 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 602,552 V 588 H 599 V 632" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 609,700 V 712 Q 609,720 601,720 H 490 Q 482,720 482,728 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-5-5-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 352,112 V 129 Q 352,132 349,132 H 349 Q 346,132 346,135 V 192"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Graceful shutdown, Crash / network partition">
          <rect class="dd-mask" x="272" y="48" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="48" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="280" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="294" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="352" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Graceful shutdown</text>
          <rect class="dd-mask" x="472" y="48" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="48" width="216" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="480" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="494" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="580" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Crash / network partition</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Set status = draining, ZooKeeper session timeout">
          <rect class="dd-mask" x="256" y="192" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="256" y="192" width="188" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="264" y="198" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="280" y="207" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="350" y="235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Set status = draining</text>
          <text class="dd-wm-accent" x="436" y="250" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="484" y="192" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="484" y="192" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="492" y="198" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="506" y="207" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="592" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZooKeeper session timeout</text>
          <text class="dd-txt-muted" x="592" y="247" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">~30 seconds</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Stop accepting ID requests, Ephemeral node auto-deleted">
          <rect class="dd-mask" x="232" y="340" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="232" y="340" width="224" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="240" y="346" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="258" y="355" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="344" y="383" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stop accepting ID requests</text>
          <rect class="dd-mask" x="496" y="340" width="232" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="340" width="232" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="346" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="518" y="355" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="612" y="383" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ephemeral node auto-deleted</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Release coordination_lease, machine_id available">
          <rect class="dd-mask" x="256" y="484" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="256" y="484" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="264" y="490" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="278" y="499" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="521" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Release coordination_lease</text>
          <text class="dd-txt-muted" x="368" y="539" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Delete ZooKeeper node</text>
          <rect class="dd-mask" x="520" y="484" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="520" y="484" width="180" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="528" y="490" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="542" y="499" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="610" y="521" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">machine_id available</text>
          <text class="dd-txt-muted" x="610" y="539" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">for replacement node</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Update generator_nodes:, Health checker detects">
          <rect class="dd-mask" x="260" y="632" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="260" y="632" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="268" y="638" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="282" y="647" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="362" y="669" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update generator_nodes:</text>
          <text class="dd-txt-muted" x="362" y="687" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status = dead</text>
          <rect class="dd-mask" x="504" y="632" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="632" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="512" y="638" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="526" y="647" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="602" y="669" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Health checker detects</text>
          <text class="dd-txt-muted" x="602" y="687" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">stale heartbeat</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Update status = dead">
          <rect class="dd-mask" x="392" y="764" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="764" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="770" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="414" y="779" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="482" y="807" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update status = dead</text>
        </g>
        <line class="dd-rule" x1="40" y1="860" x2="920" y2="860" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="876" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="888" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="896" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="888" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="896" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-input" x="275" y="888" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="896" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

**Why reject on clock regression instead of compensating?** If the system clock jumps backward (NTP correction, VM migration), generating IDs with the old timestamp would produce IDs that collide with previously generated IDs (same timestamp + same dc + same machine + potentially same sequence). Rejecting is the safe choice. The generator becomes temporarily unavailable (typically <1 second for NTP adjustments), which is far better than producing duplicate IDs.

**Why not just use UUIDs?** UUIDs (128-bit) are universally unique but have major drawbacks: they are 2x larger (wastes memory and storage), not time-ordered (causes random B-tree page splits, degrading write performance), and not sortable by creation time. Snowflake IDs fit in a 64-bit integer, are time-ordered, and are just as unique in practice (given the coordination guarantees).
