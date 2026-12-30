# Data Model: Message Queue (Kafka)

Kafka is a distributed append-only log that achieves high throughput by treating messages as sequential writes to disk. The data model is fundamentally different from traditional databases: there are no tables with rows, just ordered logs of records partitioned for parallelism. Understanding the data model means understanding topics, partitions, offsets, and consumer groups — the core abstractions that enable Kafka's performance characteristics.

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1252 1200" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="09-message-queue-0-0-title 09-message-queue-0-0-desc">
        <title id="09-message-queue-0-0-title">High-Level Architecture</title>
        <desc id="09-message-queue-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Producer App 1, Producer App 2, Partition 0 Leader, Partition 1 Follower and 11 related components.</desc>
        <defs>
          <pattern id="09-message-queue-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="09-message-queue-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="09-message-queue-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="09-message-queue-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="09-message-queue-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#09-message-queue-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="388" height="108" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="116" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">PRODUCERS</text>
        <path class="dd-line-accent" d="M 164,140 V 172 Q 164,180 172,180 H 1068 Q 1076,180 1076,188 V 420 Q 1076,428 1068,428 H 368 Q 360,428 360,436 V 624" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#09-message-queue-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 368,140 V 188 Q 368,196 376,196 H 1084 Q 1092,196 1092,204 V 436 Q 1092,444 1084,444 H 572 Q 564,444 564,452 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 364,692 V 724 Q 364,728 368,728 H 368 Q 372,728 372,732 V 876" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 399,692 V 736 Q 399,744 407,744 H 564 Q 572,744 572,752 V 876" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 568,692 V 752 Q 568,760 576,760 H 768 Q 776,760 776,768 V 876" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 603,692 V 768 Q 603,776 611,776 H 770 a 6,6 0 0,1 12,0 H 972 Q 980,776 980,784 V 876" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 329,692 V 784 Q 329,792 321,792 H 149 Q 141,792 141,800 V 876" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 533,692 V 800 Q 533,808 525,808 H 378 a 6,6 0 0,0 -12,0 H 195 Q 187,808 187,816 V 876" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 168,944 V 972 Q 168,980 176,980 H 568 Q 576,980 576,988 V 1048" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 753,140 V 204 Q 753,212 761,212 H 1070 a 6,6 0 0,1 12,0 H 1100 Q 1108,212 1108,220 V 452 Q 1108,460 1100,460 H 570 a 6,6 0 0,0 -12,0 H 403 Q 395,460 395,468 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 957,140 V 220 Q 957,228 965,228 H 1070 a 6,6 0 0,1 12,0 H 1086 a 6,6 0 0,1 12,0 H 1116 Q 1124,228 1124,236 V 468 Q 1124,476 1116,476 H 607 Q 599,476 599,484 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 545,392 V 484 Q 545,492 537,492 H 401 a 6,6 0 0,0 -12,0 H 366 a 6,6 0 0,0 -12,0 H 333 Q 325,492 325,500 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 580,392 V 500 Q 580,508 572,508 H 570 a 6,6 0 0,0 -12,0 H 537 Q 529,508 529,516 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 799,140 V 236 Q 799,244 807,244 H 1070 a 6,6 0 0,1 12,0 H 1086 a 6,6 0 0,1 12,0 H 1102 a 6,6 0 0,1 12,0 H 1132 Q 1140,244 1140,252 V 516 Q 1140,524 1132,524 H 788 Q 780,524 780,532 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1003,140 V 252 Q 1003,260 1011,260 H 1070 a 6,6 0 0,1 12,0 H 1086 a 6,6 0 0,1 12,0 H 1102 a 6,6 0 0,1 12,0 H 1118 a 6,6 0 0,1 12,0 H 1148 Q 1156,260 1156,268 V 532 Q 1156,540 1148,540 H 827 Q 819,540 819,548 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 615,392 V 548 Q 615,556 623,556 H 733 Q 741,556 741,564 V 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 164,140 V 172 Q 164,180 172,180 H 1068 Q 1076,180 1076,188 V 420 Q 1076,428 1068,428 H 368 Q 360,428 360,436 V 624"/>
        <rect class="dd-mask" x="594" y="161" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="620" y="170" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PRODUCE</text>
        <rect class="dd-mask" x="704" y="177" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="730" y="186" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PRODUCE</text>
        <rect class="dd-mask" x="380" y="796" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="412" y="805" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REPLICATE</text>
        <rect class="dd-mask" x="454" y="725" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="486" y="734" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REPLICATE</text>
        <rect class="dd-mask" x="640" y="741" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="672" y="750" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REPLICATE</text>
        <rect class="dd-mask" x="760" y="757" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="792" y="766" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REPLICATE</text>
        <rect class="dd-mask" x="702" y="441" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="752" y="450" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CONSUME PARTITI…</text>
        <rect class="dd-mask" x="812" y="457" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="862" y="466" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CONSUME PARTITI…</text>
        <rect class="dd-mask" x="399" y="473" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="435" y="482" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CONSUME ALL</text>
        <rect class="dd-mask" x="588" y="444" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="624" y="453" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CONSUME ALL</text>
        <rect class="dd-mask" x="918" y="505" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="960" y="514" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COMMIT OFFSET</text>
        <rect class="dd-mask" x="946" y="521" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="988" y="530" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COMMIT OFFSET</text>
        <rect class="dd-mask" x="623" y="468" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="665" y="477" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COMMIT OFFSET</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Producer App 1, Producer App 2, KRaft Controller">
          <rect class="dd-mask" x="88" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="112" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="164" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Producer App 1</text>
          <rect class="dd-mask" x="292" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="316" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="368" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Producer App 2</text>
          <rect class="dd-mask" x="496" y="76" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="76" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="518" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="572" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">KRaft Controller</text>
          <text class="dd-txt-muted" x="572" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Metadata</text>
          <rect class="dd-mask" x="700" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="700" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="708" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="724" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="776" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Consumer 1</text>
          <rect class="dd-mask" x="904" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="904" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="912" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="928" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="980" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Consumer 2</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Consumer 3">
          <rect class="dd-mask" x="496" y="328" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="328" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="334" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="520" y="343" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="572" y="371" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Consumer 3</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Partition 0, Partition 1, __consumer_offsets">
          <rect class="dd-mask" x="284" y="624" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="284" y="624" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="292" y="630" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="308" y="639" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="360" y="661" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Partition 0</text>
          <text class="dd-txt-muted" x="360" y="679" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Leader</text>
          <text class="dd-wm-accent" x="428" y="686" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="488" y="624" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="624" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="496" y="630" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="510" y="639" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="564" y="661" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Partition 1</text>
          <text class="dd-txt-muted" x="564" y="679" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Leader</text>
          <rect class="dd-mask" x="692" y="624" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="692" y="624" width="168" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="700" y="630" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="716" y="639" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="776" y="661" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">__consumer_offsets</text>
          <text class="dd-txt-muted" x="776" y="679" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Internal Topic</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Partition 1, Partition 0, Partition 0">
          <rect class="dd-mask" x="700" y="876" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="700" y="876" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="708" y="882" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="722" y="891" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="776" y="913" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Partition 1</text>
          <text class="dd-txt-muted" x="776" y="931" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Follower</text>
          <rect class="dd-mask" x="292" y="876" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="876" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="882" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="891" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="913" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Partition 0</text>
          <text class="dd-txt-muted" x="368" y="931" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Follower</text>
          <rect class="dd-mask" x="496" y="876" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="876" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="882" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="518" y="891" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="572" y="913" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Partition 0</text>
          <text class="dd-txt-muted" x="572" y="931" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Follower</text>
          <rect class="dd-mask" x="904" y="876" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="904" y="876" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="912" y="882" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="926" y="891" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="980" y="913" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Partition 1</text>
          <text class="dd-txt-muted" x="980" y="931" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Follower</text>
          <rect class="dd-mask" x="88" y="876" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="88" y="876" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="96" y="882" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="110" y="891" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="164" y="913" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Log Segments</text>
          <text class="dd-txt-muted" x="164" y="931" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">on Disk</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Index Files">
          <rect class="dd-mask" x="496" y="1048" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="496" y="1048" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="504" y="1054" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="522" y="1063" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="572" y="1085" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Index Files</text>
          <text class="dd-txt-muted" x="572" y="1103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ Time Index</text>
        </g>
        <line class="dd-rule" x1="40" y1="1148" x2="1212" y2="1148" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1164" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1176" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1184" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1176" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1184" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1176" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1184" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

| Structure            | Purpose                         | Storage                             | Key Characteristic               |
| -------------------- | ------------------------------- | ----------------------------------- | -------------------------------- |
| **topics**           | Logical stream categories       | Broker metadata (ZooKeeper/KRaft)   | Configuration container          |
| **partitions**       | Ordered, append-only logs       | Disk (log segments)                 | Unit of parallelism and ordering |
| **records**          | Individual messages             | Within partition log segments       | Immutable once written           |
| **consumer_groups**  | Coordinate parallel consumption | Internal topic `__consumer_offsets` | Track progress per partition     |
| **consumer_offsets** | Committed read positions        | Internal topic `__consumer_offsets` | Enable resume after crash        |

## Detailed Field Descriptions

### topics

| Field              | Type                                      | Description                                                                                                                                                        |
| ------------------ | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| topic_name         | STRING, PK                                | Logical name (e.g., `user.events`, `order.created`). Naming convention typically uses dots or dashes as namespace separators.                                      |
| partition_count    | INT                                       | Number of partitions. Determines maximum consumer parallelism: you can have at most N consumers (in a group) for N partitions. Cannot be decreased after creation. |
| replication_factor | INT                                       | Number of copies across brokers (typically 3). Ensures durability: the cluster survives `replication_factor - 1` broker failures without data loss.                |
| retention_ms       | BIGINT                                    | How long to keep records (e.g., 604800000 = 7 days). After this, old log segments are deleted. -1 means infinite retention.                                        |
| retention_bytes    | BIGINT                                    | Max bytes per partition before old segments are deleted. -1 means no size limit. Used alongside retention_ms (whichever triggers first).                           |
| cleanup_policy     | ENUM('delete','compact','delete,compact') | `delete`: remove old segments by time/size. `compact`: keep only the latest value per key (like a changelog). `delete,compact`: both.                              |

**Why is partition_count important?** It is the most critical configuration. Too few partitions: throughput bottleneck (each partition is a single ordered stream). Too many: more file handles, longer leader elections, higher end-to-end latency. Rule of thumb: start with `max(expected_throughput_MB / 10, num_consumers)`.

**Why `compact` cleanup policy?** For topics representing state (e.g., user profiles), you only care about the latest value per key. Compaction removes older records with the same key, keeping the topic's size bounded while preserving the current state of every key.

### partitions (Append-Only Log on Disk)

| Field        | Type   | Description                                                                                                                                                                                       |
| ------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| topic        | STRING | Which topic this partition belongs to.                                                                                                                                                            |
| partition_id | INT    | Partition number within the topic (0-indexed).                                                                                                                                                    |
| log_segments | FILE[] | Sequence of segment files on disk (e.g., `00000000000000000000.log`, `00000000000000089312.log`). Each file name is the base offset of the first record in that segment. Typically 1GB each.      |
| index_files  | FILE[] | Sparse offset-to-byte-position index (e.g., `00000000000000000000.index`). Maps every Nth offset to its byte position in the log file. Enables O(1) offset lookup via binary search + small scan. |
| timeindex    | FILE[] | Timestamp-to-offset index. Enables "fetch records from timestamp X" without scanning the entire log. Used for consumer time-based seeking.                                                        |

**Why segment files instead of one big file?** Segmentation enables efficient cleanup: delete or compact old segments without rewriting the active segment. It also keeps file sizes manageable for OS page cache and enables parallel I/O.

**Why sparse indexes?** A dense index (every offset) would be as large as the data itself. Sparse indexes (every 4KB of data by default) use minimal space while adding at most a small sequential scan after the binary search.

### records

| Field     | Type               | Description                                                                                                                                                                                                          |
| --------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| key       | BYTES, NULLABLE    | Message key. Used for two purposes: (1) partition assignment via `hash(key) % partitions` ensures same-key records go to the same partition (ordering guarantee), (2) log compaction keeps the latest value per key. |
| value     | BYTES              | Message payload. Kafka treats it as opaque bytes. The application chooses serialization (JSON, Avro, Protobuf). Avro with Schema Registry is common for schema evolution.                                            |
| timestamp | BIGINT             | Epoch milliseconds. Either create-time (set by producer) or log-append-time (set by broker). Used for time-based retention and time-index seeking.                                                                   |
| offset    | BIGINT             | Monotonically increasing sequence number within the partition. Auto-assigned by the broker on append. The offset is the record's "address" — consumers track their position by offset.                               |
| headers   | `MAP<STRING, BYTES>` | Optional metadata key-value pairs. Used for tracing (correlation IDs), routing, or content-type hints without parsing the value.                                                                                     |

**Why is the key critical for ordering?** Kafka only guarantees ordering within a partition. If you need all events for user 123 processed in order, hash the user_id as the key. All user-123 events go to the same partition and are consumed in order.

### consumer_groups

| Field                 | Type                             | Description                                                                                                                                                                 |
| --------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| group_id              | STRING                           | Unique name for the consumer group (e.g., `order-processing-service`). Multiple groups can independently consume the same topic.                                            |
| topic                 | STRING                           | Which topic this group consumes. A group can subscribe to multiple topics.                                                                                                  |
| partition_assignments | `MAP<consumer_id, partition_id[]>` | Which consumer in the group reads which partitions. Rebalanced automatically when consumers join or leave. Each partition is assigned to exactly one consumer in the group. |
| committed_offset      | `MAP<partition_id, BIGINT>`        | Last processed offset per partition. Stored in `__consumer_offsets`. On restart, the consumer resumes from this offset.                                                     |

**Why consumer groups?** They enable horizontal scaling of consumption. A topic with 12 partitions can be consumed by 12 consumers in a group, each reading 1 partition. Adding a 13th consumer is pointless (it would be idle). Removing consumers triggers rebalancing so remaining consumers pick up the orphaned partitions.

### consumer_offsets (Internal Topic: `__consumer_offsets`)

| Field     | Type   | Description                                                                 |
| --------- | ------ | --------------------------------------------------------------------------- |
| group_id  | STRING | (Part of composite key) Which consumer group.                               |
| topic     | STRING | (Part of composite key) Which topic.                                        |
| partition | INT    | (Part of composite key) Which partition.                                    |
| offset    | BIGINT | The committed offset. Records at or before this offset have been processed. |
| metadata  | STRING | Optional consumer-provided metadata (e.g., processing state).               |
| timestamp | BIGINT | When the offset was committed. Used for monitoring consumer lag.            |

**Why store offsets in a Kafka topic?** Kafka avoids external dependencies (like ZooKeeper for offset storage, which was the old approach). Storing offsets in a compacted internal topic leverages Kafka's own replication and durability. The topic is partitioned by group_id hash for scalability.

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
      <svg viewBox="0 0 960 760" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="09-message-queue-1-1-title 09-message-queue-1-1-desc">
        <title id="09-message-queue-1-1-title">ER Diagram</title>
        <desc id="09-message-queue-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across topics, partitions, records, consumer_groups and 1 related components.</desc>
        <defs>
          <pattern id="09-message-queue-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="09-message-queue-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="09-message-queue-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="09-message-queue-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="09-message-queue-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#09-message-queue-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 364,216 V 236 H 368 V 304" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#09-message-queue-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 360,452 V 476 Q 360,484 368,484 H 472 Q 480,484 480,492 V 528" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#09-message-queue-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 596,196 V 252 H 600 V 296" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#09-message-queue-1-1-arrow)"/>
        <rect class="dd-mask" x="376" y="264" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="426" y="273" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE TOPIC HAS…</text>
        <rect class="dd-mask" x="370" y="465" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="420" y="474" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE PARTITION…</text>
        <rect class="dd-mask" x="604" y="218" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="654" y="227" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE GROUP TRA…</text>
        <rect class="dd-mask" x="268" y="48" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="268" y="48" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="268" y1="92" x2="460" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="280" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="280" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">topics</text>
        <text class="dd-txt-ink" x="280" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING topic_name PK</text>
        <text class="dd-txt-ink" x="280" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT partition_count</text>
        <text class="dd-txt-ink" x="280" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT replication_factor</text>
        <text class="dd-txt-ink" x="280" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT retention_ms</text>
        <text class="dd-txt-ink" x="280" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT retention_bytes</text>
        <text class="dd-txt-ink" x="280" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM cleanup_policy</text>
        <rect class="dd-mask" x="268" y="304" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="268" y="304" width="192" height="148" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="268" y1="348" x2="460" y2="348" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="280" y="319" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="280" y="338" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">partitions</text>
        <text class="dd-txt-ink" x="280" y="364" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING topic</text>
        <text class="dd-txt-ink" x="280" y="382" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT partition_id</text>
        <text class="dd-txt-ink" x="280" y="400" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">FILE log_segments</text>
        <text class="dd-txt-ink" x="280" y="418" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">FILE index_files</text>
        <text class="dd-txt-ink" x="280" y="436" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">FILE timeindex</text>
        <rect class="dd-mask" x="384" y="528" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="384" y="528" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="384" y1="572" x2="576" y2="572" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="396" y="543" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="396" y="562" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">records</text>
        <text class="dd-txt-ink" x="396" y="588" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BYTES key</text>
        <text class="dd-txt-ink" x="396" y="606" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BYTES value</text>
        <text class="dd-txt-ink" x="396" y="624" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT timestamp</text>
        <text class="dd-txt-ink" x="396" y="642" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT offset</text>
        <text class="dd-txt-ink" x="396" y="660" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">MAP headers</text>
        <rect class="dd-mask" x="500" y="64" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="500" y="64" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="500" y1="108" x2="692" y2="108" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="512" y="79" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="512" y="98" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">consumer_groups</text>
        <text class="dd-txt-ink" x="512" y="124" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING group_id</text>
        <text class="dd-txt-ink" x="512" y="142" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING topic</text>
        <text class="dd-txt-ink" x="512" y="160" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">MAP partition_assignments</text>
        <text class="dd-txt-ink" x="512" y="178" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">MAP committed_offset</text>
        <rect class="dd-mask" x="500" y="296" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="500" y="296" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="500" y1="340" x2="692" y2="340" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="512" y="311" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="512" y="330" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">consumer_offsets</text>
        <text class="dd-txt-ink" x="512" y="356" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING group_id</text>
        <text class="dd-txt-ink" x="512" y="374" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING topic</text>
        <text class="dd-txt-ink" x="512" y="392" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT partition</text>
        <text class="dd-txt-ink" x="512" y="410" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT offset</text>
        <text class="dd-txt-ink" x="512" y="428" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">STRING metadata</text>
        <text class="dd-txt-ink" x="512" y="446" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT timestamp</text>
        <line class="dd-rule" x1="40" y1="708" x2="920" y2="708" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="724" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="734" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="742" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="734" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="742" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

> **Note:** These are not database tables. Topics/partitions are log files on disk. Consumer offsets are records in a special internal Kafka topic. The "ER diagram" shows logical relationships.


## Data Flow

### Producing a Record

```html preview title="Producing a Record"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Producing a Record</title>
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
    <h1>Producing a Record</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1652" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="09-message-queue-2-2-title 09-message-queue-2-2-desc">
        <title id="09-message-queue-2-2-title">Producing a Record</title>
        <desc id="09-message-queue-2-2-desc">Architecture diagram for Producing a Record illustrating relationships across Application creates record key: user-123, value: purchase event, Producer serializes key + value e.g. Avro via Schema Registry, Key present?, </desc>
        <defs>
          <pattern id="09-message-queue-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="09-message-queue-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="09-message-queue-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="09-message-queue-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="09-message-queue-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#09-message-queue-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,120 V 140 H 484 V 184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 476,260 V 274 Q 476,280 482,280 H 482 Q 488,280 488,286 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 457,388 V 400 Q 457,408 449,408 H 384 Q 376,408 376,416 V 468" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 503,388 V 416 Q 503,424 511,424 H 608 Q 616,424 616,432 V 468" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 380,528 V 540 Q 380,548 388,548 H 443 Q 451,548 451,556 V 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 620,524 V 556 Q 620,564 612,564 H 521 Q 513,564 513,572 V 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 492,668 V 680 Q 492,688 484,688 H 478 Q 470,688 470,696 V 732" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 466,788 V 805 Q 466,808 469,808 H 470 Q 473,808 473,811 V 852" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,928 V 948 H 482 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,1048 V 1068 H 480 V 1112" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1168 V 1188 H 478 V 1232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 478,1288 V 1308 H 480 V 1352" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#09-message-queue-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 445,1416 V 1428 Q 445,1436 437,1436 H 250 Q 242,1436 242,1444 V 1512" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1416 V 1444 Q 480,1452 488,1452 H 488 Q 496,1452 496,1460 V 1512" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 515,1416 V 1460 Q 515,1468 523,1468 H 718 Q 726,1468 726,1476 V 1512" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-2-2-arrow)"/>
        <path data-motion-item data-step="7" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 478,1288 V 1308 H 480 V 1352"/>
        <rect class="dd-mask" x="388" y="415" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="416" y="424" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NON-NULL</text>
        <rect class="dd-mask" x="542" y="405" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="560" y="414" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NULL</text>
        <rect class="dd-mask" x="320" y="1417" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="344" y="1426" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ACKS=0</text>
        <rect class="dd-mask" x="504" y="1476" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="528" y="1485" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ACKS=1</text>
        <rect class="dd-mask" x="592" y="1449" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="620" y="1458" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ACKS=ALL</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Application creates record, Producer serializes key + value">
          <rect class="dd-mask" x="368" y="48" width="224" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="368" y="48" width="224" height="72" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Application creates record</text>
          <text class="dd-txt-muted" x="480" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">key: user-123, value: purchase</text>
          <text class="dd-txt-muted" x="480" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">event</text>
          <rect class="dd-mask" x="372" y="184" width="216" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="184" width="216" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="211" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Producer serializes key +</text>
          <text class="dd-txt-ink" x="480" y="226" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">value</text>
          <text class="dd-txt-muted" x="480" y="244" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">e.g. Avro via Schema Registry</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Key present?">
          <rect class="dd-mask" x="404" y="324" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="324" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="330" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="432" y="339" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="367" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Key present?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: hash(key) % partition_count, Round-robin across partitions, Add to batc">
          <rect class="dd-mask" x="260" y="468" width="232" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="260" y="468" width="232" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="376" y="494" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">hash(key) % partition_count</text>
          <text class="dd-txt-muted" x="376" y="512" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">e.g. partition 7</text>
          <rect class="dd-mask" x="532" y="468" width="168" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="532" y="468" width="168" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="616" y="493" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Round-robin across</text>
          <text class="dd-txt-ink" x="616" y="508" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">partitions</text>
          <rect class="dd-mask" x="384" y="608" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="608" width="196" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="634" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Add to batch buffer</text>
          <text class="dd-txt-muted" x="482" y="652" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">linger.ms=5, batch.size=16KB</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Batch sent to partition leader broker">
          <rect class="dd-mask" x="376" y="732" width="204" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="732" width="204" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="757" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Batch sent to partition</text>
          <text class="dd-txt-ink" x="478" y="772" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">leader broker</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Leader appends to log segment, Update in-memory index">
          <rect class="dd-mask" x="384" y="852" width="188" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="384" y="852" width="188" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="879" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Leader appends to log</text>
          <text class="dd-txt-ink" x="478" y="894" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">segment</text>
          <text class="dd-txt-muted" x="478" y="912" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Sequential write</text>
          <rect class="dd-mask" x="384" y="992" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="384" y="992" width="196" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="1024" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update in-memory index</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Replicate to ISR followers">
          <rect class="dd-mask" x="368" y="1112" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="1112" width="224" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1144" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Replicate to ISR followers</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Followers write + ACK leader, acks setting?">
          <rect class="dd-mask" x="384" y="1232" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1232" width="188" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="1257" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Followers write + ACK</text>
          <text class="dd-txt-ink" x="478" y="1272" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">leader</text>
          <rect class="dd-mask" x="404" y="1352" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="1352" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="1358" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="432" y="1367" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="1395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">acks setting?</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: No ACK - fire and forget, ACK after leader write, ACK after all ISR wri">
          <rect class="dd-mask" x="136" y="1512" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="136" y="1512" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="242" y="1544" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">No ACK - fire and forget</text>
          <rect class="dd-mask" x="388" y="1512" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="388" y="1512" width="196" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="486" y="1544" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ACK after leader write</text>
          <rect class="dd-mask" x="624" y="1512" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="624" y="1512" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="726" y="1544" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ACK after all ISR write</text>
        </g>
        <line class="dd-rule" x1="40" y1="1600" x2="920" y2="1600" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1616" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1628" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1636" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1628" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1636" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="265" y="1628" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1636" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="1628" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="1636" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Consuming Records

```html preview title="Consuming Records"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Consuming Records</title>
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
    <h1>Consuming Records</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1832" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="09-message-queue-3-3-title 09-message-queue-3-3-desc">
        <title id="09-message-queue-3-3-title">Consuming Records</title>
        <desc id="09-message-queue-3-3-desc">Architecture diagram for Consuming Records illustrating relationships across Consumer polls partition 7 offset = last_committed + 1, Broker locates records on disk, Binary search index file, Seek to byte position in log </desc>
        <defs>
          <pattern id="09-message-queue-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="09-message-queue-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="09-message-queue-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="09-message-queue-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="09-message-queue-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#09-message-queue-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,108 V 128 H 484 V 172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 476,228 V 241 Q 476,248 483,248 H 483 Q 490,248 490,255 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 472,348 V 360 Q 472,368 480,368 H 486 Q 494,368 494,376 V 412" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 487,468 V 480 Q 487,488 479,488 H 476 Q 468,488 468,496 V 532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 480,592 V 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 480,716 V 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 480,836 V 900" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 480,956 V 1020" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 480,1076 V 1096 H 482 V 1140" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 482,1196 V 1216 H 480 V 1260" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#09-message-queue-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 457,1324 V 1336 Q 457,1344 449,1344 H 392 Q 384,1344 384,1352 V 1408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 503,1324 V 1352 Q 503,1360 511,1360 H 572 Q 580,1360 580,1368 V 1404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 557,1468 V 1480 Q 557,1488 549,1488 H 368 Q 360,1488 360,1496 V 1548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 603,1468 V 1496 Q 603,1504 595,1504 H 582 Q 574,1504 574,1512 V 1548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 364,1608 V 1620 Q 364,1628 372,1628 H 435 Q 443,1628 443,1636 V 1688" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 570,1608 V 1636 Q 570,1644 562,1644 H 505 Q 497,1644 497,1652 V 1688" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#09-message-queue-3-3-arrow)"/>
        <path data-motion-item data-step="6" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 482,1196 V 1216 H 480 V 1260"/>
        <rect class="dd-mask" x="404" y="1351" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="420" y="1360" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="530" y="1341" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="542" y="1350" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="422" y="1469" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="458" y="1478" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AUTO-COMMIT</text>
        <rect class="dd-mask" x="582" y="1520" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="624" y="1529" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MANUAL COMMIT</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Consumer polls partition 7, Broker locates records on disk">
          <rect class="dd-mask" x="368" y="48" width="224" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="48" width="224" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Consumer polls partition 7</text>
          <text class="dd-txt-muted" x="480" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">offset = last_committed + 1</text>
          <rect class="dd-mask" x="372" y="172" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="172" width="216" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="197" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Broker locates records on</text>
          <text class="dd-txt-ink" x="480" y="212" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">disk</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Binary search index file, Seek to byte position in log">
          <rect class="dd-mask" x="376" y="292" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="376" y="292" width="212" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="324" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Binary search index file</text>
          <rect class="dd-mask" x="376" y="412" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="376" y="412" width="212" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="437" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Seek to byte position in</text>
          <text class="dd-txt-ink" x="482" y="452" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">log</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Sequential read from disk, Zero-copy transfer">
          <rect class="dd-mask" x="372" y="532" width="216" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="532" width="216" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="558" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sequential read from disk</text>
          <text class="dd-txt-muted" x="480" y="576" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">OS page cache</text>
          <rect class="dd-mask" x="396" y="656" width="168" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="656" width="168" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="682" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Zero-copy transfer</text>
          <text class="dd-txt-muted" x="480" y="700" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">sendfile() syscall</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Consumer receives batch of records">
          <rect class="dd-mask" x="368" y="780" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="780" width="224" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="805" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Consumer receives batch of</text>
          <text class="dd-txt-ink" x="480" y="820" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">records</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Process each record, Deserialize">
          <rect class="dd-mask" x="392" y="900" width="176" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="900" width="176" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="932" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Process each record</text>
          <rect class="dd-mask" x="412" y="1020" width="136" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="1020" width="136" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1052" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Deserialize</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Execute business logic, Error?">
          <rect class="dd-mask" x="384" y="1140" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="384" y="1140" width="196" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="1172" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Execute business logic</text>
          <rect class="dd-mask" x="404" y="1260" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="1260" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="1266" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="432" y="1275" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="1303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Error?</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Dead-letter queue, Commit strategy?, Commit every 5s">
          <rect class="dd-mask" x="304" y="1408" width="160" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="304" y="1408" width="160" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="384" y="1440" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dead-letter queue</text>
          <rect class="dd-mask" x="504" y="1404" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="1404" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="512" y="1410" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="532" y="1419" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="580" y="1447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Commit strategy?</text>
          <rect class="dd-mask" x="288" y="1548" width="144" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="288" y="1548" width="144" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="360" y="1574" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Commit every 5s</text>
          <text class="dd-txt-muted" x="360" y="1592" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">At-least-once</text>
          <rect class="dd-mask" x="472" y="1548" width="204" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="1548" width="204" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="574" y="1574" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Commit after processing</text>
          <text class="dd-txt-muted" x="574" y="1592" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Exactly-once with idempotency</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Offset written to">
          <rect class="dd-mask" x="392" y="1688" width="172" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="1688" width="172" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="1714" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Offset written to</text>
          <text class="dd-txt-muted" x="478" y="1732" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">__consumer_offsets topic</text>
        </g>
        <line class="dd-rule" x1="40" y1="1780" x2="920" y2="1780" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1796" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1808" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1816" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="1808" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1816" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="1808" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1816" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

**Why sequential disk writes?** Kafka's key insight is that sequential disk I/O (100-200 MB/s on spinning disks) approaches network speed and far exceeds random I/O (100-200 IOPS). By only appending to the end of log files, Kafka achieves database-impossible write throughput.

**Why zero-copy?** Traditional data transfer: disk → kernel buffer → user buffer → kernel socket buffer → NIC. Zero-copy (sendfile): disk → kernel buffer → NIC. Eliminating two memory copies and two context switches dramatically improves throughput for large batch reads.

**Why consumer groups instead of traditional message queues?** In a traditional queue, consuming a message deletes it. In Kafka, records are retained for a configurable period and consumers track their own position (offset). This means multiple consumer groups can independently read the same data (e.g., one for real-time processing, one for analytics), and consumers can "rewind" to reprocess old data.
