# RabbitMQ Deep Dive

RabbitMQ is the most widely deployed open-source message broker. It implements AMQP (Advanced Message Queuing Protocol) and offers flexible routing through exchanges and bindings. While Kafka dominates event streaming, RabbitMQ is the go-to for task queues, RPC patterns, and complex message routing.

---

## Table of Contents

1. [AMQP Model](#amqp-model)
2. [Exchanges](#exchanges)
3. [Queues and Bindings](#queues-and-bindings)
4. [Message Acknowledgement](#message-acknowledgement)
5. [Clustering and High Availability](#clustering-and-high-availability)
6. [Quorum Queues vs Classic Mirrored](#quorum-queues-vs-classic-mirrored)
7. [RabbitMQ Streams](#rabbitmq-streams)
8. [Dead Letter Exchanges](#dead-letter-exchanges)
9. [Comparison with Kafka](#comparison-with-kafka)
10. [Common Interview Questions](#common-interview-questions)

---

## AMQP Model

```html preview title="AMQP Model"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AMQP Model</title>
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
    svg { display: block; width: 100%; min-width: 988px; }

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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>AMQP Model</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 988 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-rabbitmq-0-0-title 03-rabbitmq-0-0-desc">
        <title id="03-rabbitmq-0-0-title">AMQP Model</title>
        <desc id="03-rabbitmq-0-0-desc">Architecture diagram for AMQP Model illustrating relationships across Producer, Exchange, Orders Queue, Order Consumer and 2 related components.</desc>
        <defs>
          <pattern id="03-rabbitmq-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-rabbitmq-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-rabbitmq-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-rabbitmq-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-rabbitmq-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-rabbitmq-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 200,148 H 217 Q 220,148 220,151 V 151 Q 220,154 223,154 H 292" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-rabbitmq-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 444,139 H 456 Q 464,139 464,131 V 104 Q 464,96 472,96 H 536" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rabbitmq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 688,100 H 704 Q 708,100 708,96 V 96 Q 708,92 712,92 H 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rabbitmq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 444,161 H 472 Q 480,161 480,169 V 188 Q 480,196 488,196 H 536" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rabbitmq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 688,200 H 720 Q 724,200 724,196 V 196 Q 724,192 728,192 H 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rabbitmq-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 200,148 H 217 Q 220,148 220,151 V 151 Q 220,154 223,154 H 292"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Producer">
          <rect class="dd-mask" x="48" y="116" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="116" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="124" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Producer</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Exchange">
          <rect class="dd-mask" x="292" y="112" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="292" y="112" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="300" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="316" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="368" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Exchange</text>
          <text class="dd-wm-accent" x="436" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Orders Queue, Payments Queue">
          <rect class="dd-mask" x="536" y="64" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="536" y="64" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="544" y="70" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="562" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="612" y="107" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Orders Queue</text>
          <rect class="dd-mask" x="536" y="164" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="536" y="164" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="544" y="170" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="562" y="179" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="612" y="207" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payments Queue</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Order Consumer, Payment Consumer">
          <rect class="dd-mask" x="780" y="64" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="780" y="64" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="788" y="70" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="804" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="856" y="107" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Consumer</text>
          <rect class="dd-mask" x="780" y="164" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="780" y="164" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="788" y="170" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="804" y="179" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="856" y="207" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Consumer</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="948" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Key Concepts

| Concept | Description |
| ------- | ----------- |
| **Connection** | TCP connection between app and RabbitMQ |
| **Channel** | Virtual connection within a connection (multiplexed) |
| **Exchange** | Receives messages and routes to queues based on rules |
| **Queue** | Buffer that stores messages |
| **Binding** | Rule that links an exchange to a queue |
| **Routing Key** | Key attached to message, used by exchange for routing |
| **Virtual Host (vhost)** | Logical grouping (namespace) for isolation |

---

## Exchanges

### Direct Exchange

```
Routing key must EXACTLY match binding key.

Exchange "orders" (direct)
  |
  +-- binding key "create" --> Queue "order-create"
  +-- binding key "cancel" --> Queue "order-cancel"

Message with routing_key="create" -> Queue "order-create"
Message with routing_key="cancel" -> Queue "order-cancel"
Message with routing_key="update" -> dropped (no matching binding)
```

### Topic Exchange

```
Routing key pattern matching with wildcards.
  * = exactly one word
  # = zero or more words

Exchange "events" (topic)
  |
  +-- "order.*"         --> Queue A  (order.created, order.cancelled)
  +-- "*.created"       --> Queue B  (order.created, user.created)
  +-- "payment.#"       --> Queue C  (payment.processed, payment.failed, payment.refund.initiated)

Message "order.created" -> Queue A AND Queue B
Message "payment.refund.initiated" -> Queue C only
```

### Fanout Exchange

```
Broadcasts to ALL bound queues. Ignores routing key.

Exchange "notifications" (fanout)
  |
  +-- Queue "email-service"     (gets ALL messages)
  +-- Queue "push-service"      (gets ALL messages)
  +-- Queue "sms-service"       (gets ALL messages)
```

### Headers Exchange

```
Routes based on message headers (not routing key).

Exchange "import" (headers)
  |
  +-- headers: { format: "json", source: "api" }   --> Queue A
  +-- headers: { format: "csv" }                    --> Queue B

x-match: "all" = ALL headers must match
x-match: "any" = ANY header must match
```

### Exchange Type Summary

| Type | Routing | Use Case |
| ---- | ------- | -------- |
| **Direct** | Exact key match | Task routing by type |
| **Topic** | Pattern matching (* and #) | Event routing with hierarchy |
| **Fanout** | Broadcast to all queues | Notifications, pub/sub |
| **Headers** | Header attribute matching | Complex routing without key |

---

## Queues and Bindings

### Queue Properties

| Property | Description |
| -------- | ----------- |
| **Durable** | Survives broker restart (metadata + messages if persistent) |
| **Exclusive** | Only accessible by declaring connection, deleted when connection closes |
| **Auto-delete** | Deleted when last consumer disconnects |
| **Max length** | Maximum number of messages (oldest dropped or dead-lettered) |
| **Max length bytes** | Maximum total size of messages |
| **TTL** | Message time-to-live (per-queue or per-message) |
| **Priority** | 0-255 priority levels (higher = processed first) |

### Prefetch (QoS)

```
channel.basicQos(prefetchCount=10)

Without prefetch: RabbitMQ sends ALL messages to consumer -> OOM risk
With prefetch=10: Consumer gets max 10 unacked messages at a time

Optimal prefetch depends on:
  - Processing time per message
  - Network latency
  - Desired throughput

Rule of thumb: Start with prefetch=20-50, tune based on monitoring
```

---

## Message Acknowledgement

### Consumer Acknowledgement

```
Auto-ack (acknowledge on delivery):
  Broker sends message -> immediately removed from queue
  Risk: message lost if consumer crashes before processing

Manual ack (acknowledge after processing):
  Broker sends message -> consumer processes -> consumer ACKs
  If consumer crashes before ACK: message redelivered

  channel.basicAck(deliveryTag, multiple=false)   // success
  channel.basicNack(deliveryTag, requeue=true)     // failure, requeue
  channel.basicReject(deliveryTag, requeue=false)  // failure, discard/DLQ
```

### Publisher Confirms

```
Without confirms: Producer sends message, hopes for the best
With confirms: Broker ACKs back to producer when message is persisted

channel.confirmSelect()
channel.basicPublish(exchange, routingKey, props, body)
channel.waitForConfirms()  // blocks until broker ACKs

Or async:
channel.addConfirmListener(
  (deliveryTag, multiple) -> { /* ACK callback */ },
  (deliveryTag, multiple) -> { /* NACK callback - retry! */ }
)
```

---

## Clustering and High Availability

### Clustering

```
+--------+     +--------+     +--------+
| Node 1 | <-> | Node 2 | <-> | Node 3 |
+--------+     +--------+     +--------+

Cluster shares:
  - Exchange and binding metadata (replicated to all nodes)
  - Queue metadata (replicated to all nodes)
  - Queue DATA: depends on queue type (see below)
```

### Classic Mirrored Queues (Removed in RabbitMQ 4.0)

```
Queue mirrored across nodes:
  Node 1: Master queue (receives writes)
  Node 2: Mirror (replicates from master)
  Node 3: Mirror (replicates from master)

Problems:
  - Synchronization is blocking (slow for large queues)
  - Network partition handling is complex (split-brain risk)
  - Performance degrades with more mirrors

DEPRECATED in RabbitMQ 3.9/3.13 and COMPLETELY REMOVED in RabbitMQ 4.0.
Migrate all HA workloads to Quorum Queues or RabbitMQ Streams.
```

---

## Quorum Queues vs Classic Mirrored

Quorum queues are the recommended HA queue type, based on Raft consensus.

| Feature | Quorum Queue | Classic Mirrored | Classic (non-replicated) |
| ------- | ------------ | ---------------- | ------------------------ |
| **Algorithm** | Raft consensus | Custom sync | None |
| **Data safety** | Majority quorum | All mirrors ACK | Single node |
| **Performance** | Good | Degrades with mirrors | Best |
| **Network partition** | Well-defined (leader election) | Split-brain risk | N/A |
| **Poison message** | Built-in delivery limit | No | No |
| **Priority** | Yes (RabbitMQ 4.0+: high vs normal 2:1 fairness; no starvation) | Yes (0–255) | Yes (0–255 via `x-max-priority`) |
| **Storage mode** | Disk-first Raft log | Optional lazy | Disk-backed payloads by default in CQv2 (3.12+) |
| **Status** | Recommended | **Removed in 4.0** | Use for transient / single-node |

### Quorum Queue Internals

```
Quorum queue "orders" (3 replicas):
  Node 1: Leader  (accepts publishes, serves consumers)
  Node 2: Follower (replicates from leader)
  Node 3: Follower (replicates from leader)

Write path:
  Producer -> Leader -> replicate to followers -> majority ACK -> confirm to producer

If leader dies:
  Followers elect new leader (Raft) -> automatic failover
  No data loss (committed = majority acknowledged)
```

---

## RabbitMQ Streams

Introduced in RabbitMQ 3.9 (`x-queue-type: "stream"`), **Streams** model an append-only, Raft-replicated persistent log rather than a destructive FIFO queue:

```
Stream "events" (replicated append-only log):
  Offset: [0] -> [1] -> [2] -> [3] -> [4] ... (retained by time/size policy)
             ^                    ^
             |                    +-- Consumer B (live tailing)
             +-- Consumer A (replaying from offset 0 or timestamp)
```

- **Non-destructive reads & replay:** Consumers attach at `first`, `last`, `next`, a specific numeric offset, or a timestamp without deleting messages for other consumers.
- **High throughput:** Using the native binary RabbitMQ Stream protocol (`port 5552`, OS sendfile zero-copy, sub-entry batching), a single stream achieves **1M+ messages/sec** (consumers can also read via standard AMQP 0-9-1 with `x-stream-offset`, at lower throughput).
- **Super Streams:** Partitioned streams with key-based routing and single-active-consumer ordering guarantees, giving Kafka-like horizontal log scaling inside an existing RabbitMQ cluster.

---

## Dead Letter Exchanges

Messages are dead-lettered when:
1. Consumer rejects with `requeue=false`
2. Message TTL expires
3. Queue max-length exceeded

```
Queue "orders" (with DLX config)
  x-dead-letter-exchange: "dlx"
  x-dead-letter-routing-key: "orders.failed"
       |
       v (on rejection/expiry)
Exchange "dlx" (direct)
  |
  +-- "orders.failed" --> Queue "orders-dlq"
```

### Delayed Retry Pattern

```
Main Queue -> Consumer fails -> DLQ with TTL
                                 |
                                 v (after TTL expires)
                              Retry Exchange -> Main Queue (retry)

Configure:
  DLQ: x-message-ttl=60000 (60 second delay)
       x-dead-letter-exchange="" (default exchange)
       x-dead-letter-routing-key="main-queue"
```

---

## Comparison with Kafka

| Feature | RabbitMQ | Kafka |
| ------- | -------- | ----- |
| **Model** | Message broker (push to consumer; pull/log via Streams) | Distributed log (consumer pulls) |
| **Message lifecycle** | Deleted after ACK (Quorum/Classic); retained in **Streams** | Retained (time/size-based or compacted) |
| **Replay** | No on queues; **Yes on RabbitMQ Streams** (offset/timestamp) | Yes (seek to any offset) |
| **Routing** | Flexible (exchanges, bindings, patterns) | Topic + partition key only |
| **Ordering** | Per-queue (FIFO) | Per-partition |
| **Throughput** | ~50K msg/s per quorum queue; 1M+ msg/s on Streams | ~1M msg/s per topic |
| **Latency** | Lower per-message | Higher (batching) |
| **Consumer model** | Push (prefetch) | Pull (poll) |
| **Stream processing** | No (use external) | Kafka Streams, ksqlDB |
| **Protocol** | AMQP, MQTT, STOMP | Custom (Kafka protocol) |
| **Best for** | Task queues, RPC, complex routing | Event streaming, CDC, replay |

### When to Choose RabbitMQ

- Complex routing requirements (topic exchange patterns)
- Request-reply (RPC) patterns
- Task queues with priority
- Low-latency per-message processing
- Multiple protocol support (AMQP, MQTT, STOMP)
- Simpler operations (no ZooKeeper/KRaft)

### When to Choose Kafka

- Event sourcing and replay
- High-throughput streaming (millions msg/s)
- CDC pipelines (Debezium)
- Stream processing (Kafka Streams, Flink)
- Long-term message retention
- Multiple consumer groups reading same data

---

## Common Interview Questions

1. **Explain the exchange types in RabbitMQ.** Direct: exact routing key match. Topic: pattern matching with wildcards. Fanout: broadcast to all bound queues. Headers: route by message headers.

2. **What are quorum queues?** Raft-based replicated queues that replace classic mirrored queues. Writes require majority acknowledgement. Automatic leader election on failure. Recommended for production.

3. **How does RabbitMQ handle message ordering?** Messages in a single queue are FIFO ordered. With multiple consumers, each consumer gets messages in order, but different consumers process different messages (order preserved per-consumer). Prefetch can affect perceived ordering.

4. **What is the difference between acknowledgement modes?** Auto-ack: message removed on delivery (fast, not safe). Manual ack: consumer explicitly ACKs after processing (safe, slower). Manual with prefetch gives the best balance.

5. **How do you implement delayed retries?** Use dead letter exchanges with TTL. Failed message goes to a DLQ with a TTL. When TTL expires, the DLQ dead-letters back to the main queue. Chain multiple DLQs for exponential backoff.

6. **How do you handle poison messages?** Quorum queues have a built-in delivery limit. After N redeliveries, the message is dead-lettered. For classic queues, track delivery count in headers and reject to DLQ after threshold.

7. **What happens during a network partition?** Depends on partition handling mode. `pause-minority`: minority side pauses (safe). `autoheal`: automatically pick a winner (may lose data). Quorum queues handle partitions via Raft leader election.
