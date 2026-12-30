# Data Model: Chat System (WhatsApp)

A chat system requires real-time message delivery, offline support, and read receipts at massive scale. The data model splits across PostgreSQL for user/conversation metadata and Cassandra for messages and read status. Cassandra is chosen for messages because chat data is partitioned naturally by conversation, append-heavy, and requires high write throughput across global datacenters.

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
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1164" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-chat-system-0-0-title 03-chat-system-0-0-desc">
        <title id="03-chat-system-0-0-title">High-Level Architecture</title>
        <desc id="03-chat-system-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Client A, Chat Server 1, Client B, Chat Server 2 and 5 related components.</desc>
        <defs>
          <pattern id="03-chat-system-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-chat-system-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-chat-system-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-chat-system-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-chat-system-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-chat-system-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="368" y="988" width="184" height="108" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="380" y="992" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="428" y="1001" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">MESSAGE STORAGE</text>
        <rect class="dd-zone" x="268" y="432" width="184" height="108" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="280" y="436" width="60" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="310" y="445" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">METADATA</text>
        <path class="dd-line-accent" d="M 360,140 V 168 Q 360,176 368,176 H 452 Q 460,176 460,184 V 260" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-chat-system-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 564,140 V 184 Q 564,192 572,192 H 664 Q 672,192 672,200 V 720 Q 672,728 664,728 H 379 Q 371,728 371,736 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 499,324 V 352 Q 499,360 507,360 H 680 Q 688,360 688,368 V 924 Q 688,932 680,932 H 491 Q 483,932 483,940 V 1016" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 348,892 V 940 Q 348,948 356,948 H 429 Q 437,948 437,956 V 1016" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 464,324 V 368 Q 464,376 472,376 H 560 Q 568,376 568,384 V 460" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 560,524 V 552 Q 560,560 552,560 H 464 Q 456,560 456,568 V 628" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 441,692 V 736 Q 441,744 433,744 H 377 a 6,6 0 0,0 -12,0 H 333 Q 325,744 325,752 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 487,692 V 752 Q 487,760 495,760 H 564 Q 572,760 572,768 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 429,324 V 384 Q 429,392 421,392 H 372 Q 364,392 364,400 V 460" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 360,140 V 168 Q 360,176 368,176 H 452 Q 460,176 460,184 V 260"/>
        <rect class="dd-mask" x="378" y="157" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="410" y="166" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBSOCKET</text>
        <rect class="dd-mask" x="680" y="454" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="712" y="463" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBSOCKET</text>
        <rect class="dd-mask" x="696" y="640" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="742" y="649" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WRITE MESSAGES</text>
        <rect class="dd-mask" x="350" y="929" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="392" y="938" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">READ MESSAGES</text>
        <rect class="dd-mask" x="470" y="357" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="516" y="366" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUBLISH EVENTS</text>
        <rect class="dd-mask" x="333" y="725" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="383" y="734" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ROUTE TO RECIPI…</text>
        <rect class="dd-mask" x="488" y="741" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="530" y="750" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OFFLINE USERS</text>
        <rect class="dd-mask" x="321" y="352" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="371" y="361" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">USER/CONVERSATI…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client A, Client B">
          <rect class="dd-mask" x="284" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="284" y="76" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="292" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="308" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="360" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client A</text>
          <rect class="dd-mask" x="488" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="488" y="76" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="496" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="512" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="564" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client B</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Chat Server 1">
          <rect class="dd-mask" x="384" y="260" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="260" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="266" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="406" y="275" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="460" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Chat Server 1</text>
          <text class="dd-wm-accent" x="528" y="318" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Kafka, PostgreSQL">
          <rect class="dd-mask" x="488" y="460" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="460" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="496" y="466" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="514" y="475" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="564" y="503" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka</text>
          <rect class="dd-mask" x="284" y="460" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="284" y="460" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="292" y="466" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="306" y="475" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="360" y="503" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Fan-out Service">
          <rect class="dd-mask" x="384" y="628" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="628" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="634" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="406" y="643" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="460" y="671" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fan-out Service</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Chat Server 2, Push Notification - APNs/FCM">
          <rect class="dd-mask" x="272" y="828" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="828" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="280" y="834" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="294" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="348" y="871" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Chat Server 2</text>
          <rect class="dd-mask" x="476" y="828" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="476" y="828" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="484" y="834" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="498" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="564" y="866" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Push Notification -</text>
          <text class="dd-txt-ink" x="564" y="881" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">APNs/FCM</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Cassandra">
          <rect class="dd-mask" x="384" y="1016" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="384" y="1016" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="392" y="1022" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="406" y="1031" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="460" y="1059" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cassandra</text>
        </g>
        <line class="dd-rule" x1="40" y1="1112" x2="920" y2="1112" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1128" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1140" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1148" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="1140" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1148" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="1140" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="1148" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="385" y="1140" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1148" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

## Table Responsibilities

| Table                    | Purpose                                  | Storage    | Key Characteristic                                   |
| ------------------------ | ---------------------------------------- | ---------- | ---------------------------------------------------- |
| **users**                | User profiles and authentication         | PostgreSQL | Low-write, frequently joined                         |
| **conversations**        | Conversation metadata (group name, type) | PostgreSQL | Relatively static after creation                     |
| **conversation_members** | Membership and roles in conversations    | PostgreSQL | Updated on join/leave/mute                           |
| **messages**             | Message content and metadata             | Cassandra  | Partitioned by conversation, ordered by time DESC    |
| **message_status**       | Per-user delivery/read receipts          | Cassandra  | Partitioned by (conversation, user) for fast lookups |
| **user_conversations**   | Each user's conversation list (inbox)    | Cassandra  | Partitioned by user, ordered by last activity        |

## Detailed Field Descriptions

### users (PostgreSQL)

| Field          | Type                   | Description                                                                                                                     |
| -------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| user_id        | BIGINT, PK (Snowflake) | Globally unique, time-sortable ID. Snowflake IDs embed timestamp + worker + sequence, avoiding coordination across datacenters. |
| username       | VARCHAR(50), UNIQUE    | Login handle. Unique constraint prevents duplicates.                                                                            |
| display_name   | VARCHAR(100)           | Displayed in chat UI. Can contain spaces and special characters unlike username.                                                |
| email          | VARCHAR(255)           | For account recovery and notifications.                                                                                         |
| phone          | VARCHAR(20), UNIQUE    | Primary identifier for WhatsApp-style systems. Phone verification prevents spam.                                                |
| avatar_url     | VARCHAR(500)           | CDN URL to profile picture. Stored as URL, not blob, to keep the database lean.                                                 |
| public_key     | TEXT                   | End-to-end encryption public key. Each device registers a key; the server never sees plaintext messages.                        |
| status_message | VARCHAR(200)           | "Hey there! I am using WhatsApp" equivalent.                                                                                    |

**Why Snowflake IDs?** Auto-increment IDs require a single coordinator, which is a bottleneck at global scale. Snowflake IDs are generated independently on each server while remaining globally unique and roughly time-ordered.

### conversations (PostgreSQL)

| Field           | Type                       | Description                                                                                                |
| --------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------- |
| conversation_id | BIGINT, PK                 | Unique conversation identifier.                                                                            |
| type            | ENUM('direct','group')     | Direct messages have exactly 2 members. Groups can have up to 1024. Different UI and business rules apply. |
| name            | VARCHAR(100), NULLABLE     | Group name. Null for direct messages (UI shows the other user's name instead).                             |
| avatar_url      | VARCHAR(500), NULLABLE     | Group avatar. Null for direct messages.                                                                    |
| creator_id      | BIGINT, FK → users.user_id | Who created the conversation. For direct messages, the user who initiated.                                 |

### conversation_members (PostgreSQL)

| Field           | Type                   | Description                                                                                   |
| --------------- | ---------------------- | --------------------------------------------------------------------------------------------- |
| conversation_id | BIGINT, PK (composite) | FK → conversations. Part of composite primary key.                                            |
| user_id         | BIGINT, PK (composite) | FK → users. Together with conversation_id, ensures a user appears only once per conversation. |
| role            | ENUM('admin','member') | Admins can add/remove members, change group settings. Creator is auto-admin.                  |
| nickname        | VARCHAR(100), NULLABLE | Per-group display name override.                                                              |
| joined_at       | TIMESTAMP              | When the user joined. Messages before this time are hidden from the user.                     |
| muted_until     | TIMESTAMP, NULLABLE    | Suppresses push notifications until this time. Null means not muted.                          |

**Why composite PK instead of a surrogate key?** The composite key (conversation_id, user_id) naturally prevents duplicate memberships and serves as the most common lookup pattern.

### messages (Cassandra)

| Field           | Type                                        | Description                                                                                                              |
| --------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| conversation_id | BIGINT, PARTITION KEY                       | All messages for a conversation live on the same Cassandra node. Enables efficient range scans for "load more messages." |
| message_id      | BIGINT, CLUSTERING KEY DESC                 | Snowflake ID, sorted descending. DESC ordering means the latest messages are read first without a full scan.             |
| sender_id       | BIGINT                                      | Who sent the message. Not a FK in Cassandra (no joins), denormalized from users.                                         |
| message_type    | ENUM('text','image','video','file','voice') | Determines how the client renders the message. Media types include a URL in metadata.                                    |
| content         | TEXT                                        | Message text for text messages. For media, this is a caption. Encrypted end-to-end in production.                        |
| metadata        | `MAP<TEXT, TEXT>`                           | Flexible key-value store for media_url, file_size, dimensions, duration, etc. Avoids schema changes for new media types. |
| reply_to_id     | BIGINT, NULLABLE                            | References another message_id for threaded replies. Client fetches the referenced message for preview.                   |
| is_deleted      | BOOLEAN                                     | Soft delete for "delete for everyone." Content is cleared but the tombstone remains so other clients know to remove it.  |
| created_at      | TIMESTAMP                                   | When the message was created. Redundant with Snowflake ID timestamp but useful for TTL and display.                      |

**Why Cassandra for messages?** Messages are partitioned by conversation (natural partition key), append-heavy (writes far exceed updates), and need high availability across regions. Cassandra's log-structured merge tree is optimized for this workload.

**Why DESC clustering?** Users always see the most recent messages first. DESC ordering means "load page 1" reads the first N rows sequentially from disk without scanning past old messages.

```html preview title="Cassandra Wide-Row Partition Explorer: Chat Messages, Read Receipts & Inbox"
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
    font-size: 12.5px; line-height: 1.4;
  }
  .wrap { padding: 12px; display: flex; flex-direction: column; gap: 9px; }
  .bar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 8px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px;
  }
  .controls { display: flex; flex-wrap: wrap; gap: 6px; }
  button {
    appearance: none; border: 1px solid var(--border); background: var(--panel);
    color: var(--ink); padding: 6px 10px; border-radius: 6px; font-size: 11.5px;
    font-weight: 600; cursor: pointer; font-variant-numeric: tabular-nums;
  }
  button.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
  button:hover:not(:disabled) { border-color: var(--accent); }
  .stats { display: flex; flex-wrap: wrap; gap: 6px; }
  .pill {
    padding: 3px 8px; border-radius: 999px; font-size: 11px; font-weight: 600;
    background: var(--panel-alt); border: 1px solid var(--border);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-variant-numeric: tabular-nums;
  }
  .stage {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px;
  }
  .cql {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px; padding: 6px 8px; border-radius: 6px;
    background: var(--panel-alt); border-left: 3px solid var(--accent);
    color: var(--ink); font-variant-numeric: tabular-nums;
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="bar">
    <div class="controls">
      <button class="primary" id="btnSend">Send Message</button>
      <button id="btnRead">Mark Read</button>
      <button id="btnPage">Cursor Page (&lt; message_id)</button>
      <button id="btnReset">Reset</button>
    </div>
    <div class="stats">
      <span class="pill" id="statCells">cells: 5</span>
      <span class="pill" id="statUnread">unread (Bob): 2</span>
      <span class="pill" id="statCursor">cursor: HEAD (LIMIT 3)</span>
    </div>
  </div>

  <div class="stage">
    <svg id="wideRowSvg" viewBox="0 0 760 296" width="100%" height="auto" role="img" aria-label="Cassandra wide-row partitions for messages, message_status, and user_conversations"></svg>
  </div>

  <div class="cql" id="cqlBanner">SELECT * FROM messages WHERE conversation_id = 9042 LIMIT 3; -- Sequential SSTable read from partition head (DESC).</div>
</div>

<script>
(function () {
  var SAMPLE_TEXTS = ['Ship it?', 'LGTM!', 'Merged PR', 'Deploying', 'All green', 'Nice catch'];
  var state = {};

  function init() {
    state = {
      nextSnowflake: 730491825,
      nextTsSec: 48,
      textIdx: 0,
      pageStart: 0,
      pageSize: 3,
      oldTombstoneTs: null,
      messages: [
        { id: 730491824, ts: '10:42:44', text: 'Ready?', status: 'delivered' },
        { id: 730491821, ts: '10:42:31', text: 'Tests pass', status: 'delivered' },
        { id: 730491818, ts: '10:42:19', text: 'Checking CI', status: 'read' },
        { id: 730491814, ts: '10:41:55', text: 'Pushed fix', status: 'read' },
        { id: 730491810, ts: '10:41:12', text: 'Morning!', status: 'read' }
      ],
      otherChats: [
        { convId: 8810, ts: '10:39:05', preview: 'Design sync at 2pm', unread: 0 },
        { convId: 7741, ts: '09:15:22', preview: 'On-call handoff ok', unread: 0 }
      ]
    };
  }

  function unreadCount() {
    var c = 0;
    state.messages.forEach(function (m) { if (m.status !== 'read') c++; });
    return c;
  }

  function renderSvg() {
    var svg = document.getElementById('wideRowSvg');
    var msgs = state.messages.slice(0, 6);
    var unread = unreadCount();
    var pStart = state.pageStart;
    var pEnd = Math.min(msgs.length - 1, pStart + state.pageSize - 1);

    document.getElementById('statCells').textContent = 'partition cells: ' + state.messages.length;
    document.getElementById('statUnread').textContent = 'unread (user 202): ' + unread;
    document.getElementById('statCursor').textContent = pStart === 0
      ? 'cursor: HEAD (LIMIT 3)'
      : 'cursor: msg_id < ' + state.messages[pStart - 1].id;

    var out = [];
    // Row 1: messages wide row
    out.push('<text x="6" y="15" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--muted)">1. messages — PRIMARY KEY ((conversation_id), message_id DESC)  [Immutable payload, zero status-rewrite amplification]</text>');
    out.push('<rect x="6" y="22" width="148" height="62" rx="6" fill="var(--panel-alt)" stroke="var(--accent)" stroke-width="1.5"/>');
    out.push('<text x="14" y="39" font-size="9.5" font-weight="700" fill="var(--accent)">PARTITION KEY</text>');
    out.push('<text x="14" y="55" font-size="11" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">conv_id = 9042</text>');
    out.push('<text x="14" y="72" font-size="9.5" font-family="ui-monospace, monospace" fill="var(--muted)">token: -48190241</text>');

    var cellW = 94, gap = 6, startX = 166;
    if (msgs.length > 0 && pStart < msgs.length) {
      var bx = startX + pStart * (cellW + gap) - 3;
      var bw = (pEnd - pStart + 1) * (cellW + gap) - gap + 6;
      out.push('<rect x="' + bx + '" y="19" width="' + bw + '" height="68" rx="7" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="4 2"/>');
      out.push('<text x="' + (bx + 4) + '" y="97" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--accent)">▲ Sequential Disk Slice (LIMIT 3)</text>');
    }

    msgs.forEach(function (m, i) {
      var x = startX + i * (cellW + gap);
      var inSlice = i >= pStart && i <= pEnd;
      var fill = inSlice ? 'var(--panel)' : 'var(--panel-alt)';
      var stroke = i === 0 ? 'var(--accent)' : 'var(--border)';
      out.push('<rect x="' + x + '" y="23" width="' + cellW + '" height="60" rx="5" fill="' + fill + '" stroke="' + stroke + '"/>');
      out.push('<text x="' + (x + 6) + '" y="38" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">#' + m.id + '</text>');
      out.push('<text x="' + (x + 6) + '" y="53" font-size="10" fill="var(--ink)">"' + m.text + '"</text>');
      out.push('<text x="' + (x + 6) + '" y="71" font-size="9" font-family="ui-monospace, monospace" fill="var(--muted)">' + m.ts + ' DESC</text>');
    });

    // Row 2: message_status wide row
    out.push('<text x="6" y="120" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--muted)">2. message_status — PRIMARY KEY ((conversation_id, user_id), message_id DESC)  [Single-partition receipt scan]</text>');
    out.push('<rect x="6" y="127" width="148" height="54" rx="6" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.5"/>');
    out.push('<text x="14" y="143" font-size="9.5" font-weight="700" fill="var(--muted)">COMPOSITE PK</text>');
    out.push('<text x="14" y="158" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">(9042, user=202)</text>');
    out.push('<text x="14" y="172" font-size="9" font-family="ui-monospace, monospace" fill="var(--muted)">token: +19044812</text>');

    msgs.forEach(function (m, i) {
      var x = startX + i * (cellW + gap);
      var col = m.status === 'read' ? 'var(--good)' : 'var(--warn)';
      out.push('<rect x="' + x + '" y="128" width="' + cellW + '" height="52" rx="5" fill="var(--panel)" stroke="' + col + '"/>');
      out.push('<text x="' + (x + 6) + '" y="145" font-size="9.5" font-family="ui-monospace, monospace" fill="var(--muted)">msg #' + m.id + '</text>');
      out.push('<text x="' + (x + 6) + '" y="166" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace" fill="' + col + '">' + m.status.toUpperCase() + '</text>');
    });

    // Row 3: user_conversations inbox wide row
    out.push('<text x="6" y="208" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--muted)">3. user_conversations — PRIMARY KEY ((user_id), last_message_at DESC, conversation_id)  [Denormalized Inbox]</text>');
    out.push('<rect x="6" y="215" width="148" height="68" rx="6" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.5"/>');
    out.push('<text x="14" y="232" font-size="9.5" font-weight="700" fill="var(--muted)">INBOX PK</text>');
    out.push('<text x="14" y="248" font-size="11" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">user_id = 202</text>');
    out.push('<text x="14" y="266" font-size="9" font-family="ui-monospace, monospace" fill="var(--muted)">1-partition open</text>');

    var headMsg = state.messages[0];
    var inboxCells = [
      {
        ck: '(' + headMsg.ts + ', 9042)',
        preview: headMsg.text,
        unread: unread,
        active: true,
        tombstone: false
      }
    ];
    if (state.oldTombstoneTs) {
      inboxCells.push({
        ck: '(' + state.oldTombstoneTs + ', 9042)',
        preview: 'TOMBSTONE [DEL]',
        unread: 0,
        active: false,
        tombstone: true
      });
    }
    state.otherChats.forEach(function (c) {
      inboxCells.push({
        ck: '(' + c.ts + ', ' + c.convId + ')',
        preview: c.preview,
        unread: c.unread,
        active: false,
        tombstone: false
      });
    });

    inboxCells.slice(0, 3).forEach(function (cell, idx) {
      var w = 186, gx = 10;
      var x = startX + idx * (w + gx);
      var stroke = cell.tombstone ? 'var(--bad)' : (cell.active ? 'var(--accent)' : 'var(--border)');
      var dash = cell.tombstone ? ' stroke-dasharray="4 3"' : '';
      out.push('<rect x="' + x + '" y="215" width="' + w + '" height="68" rx="6" fill="var(--panel)" stroke="' + stroke + '" stroke-width="1.4"' + dash + '/>');
      out.push('<text x="' + (x + 8) + '" y="232" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="' + (cell.tombstone ? 'var(--bad)' : 'var(--ink)') + '">CK ' + cell.ck + '</text>');
      out.push('<text x="' + (x + 8) + '" y="250" font-size="10.5" fill="' + (cell.tombstone ? 'var(--bad)' : 'var(--ink)') + '">' + cell.preview + '</text>');
      var badgeCol = cell.unread > 0 ? 'var(--warn)' : 'var(--good)';
      var subText = cell.tombstone ? 'prior ts cell deleted on move' : ('unread_count: ' + cell.unread);
      out.push('<text x="' + (x + 8) + '" y="270" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="' + (cell.tombstone ? 'var(--muted)' : badgeCol) + '">' + subText + '</text>');
    });

    svg.innerHTML = out.join('');
  }

  document.getElementById('btnSend').addEventListener('click', function () {
    var prevTs = state.messages[0].ts;
    state.nextSnowflake += 4;
    state.nextTsSec = (state.nextTsSec + 3) % 60;
    var secStr = state.nextTsSec < 10 ? '0' + state.nextTsSec : '' + state.nextTsSec;
    var newTs = '10:43:' + secStr;
    var txt = SAMPLE_TEXTS[state.textIdx % SAMPLE_TEXTS.length];
    state.textIdx += 1;
    state.oldTombstoneTs = prevTs;
    state.pageStart = 0;
    state.messages.unshift({ id: state.nextSnowflake, ts: newTs, text: txt, status: 'delivered' });
    if (state.messages.length > 6) state.messages.pop();
    document.getElementById('cqlBanner').textContent =
      'Prepended Snowflake #' + state.nextSnowflake + ' at head of conv 9042; wrote tombstone for old CK (' + prevTs + ', 9042) & upserted (' + newTs + ', 9042) with unread_count = ' + unreadCount() + '.';
    renderSvg();
  });

  document.getElementById('btnRead').addEventListener('click', function () {
    state.messages.forEach(function (m) { m.status = 'read'; });
    document.getElementById('cqlBanner').textContent =
      'Updated message_status partition (9042, 202) → READ and set user_conversations.unread_count = 0. Zero rewrites on messages table!';
    renderSvg();
  });

  document.getElementById('btnPage').addEventListener('click', function () {
    var visibleMax = Math.min(6, state.messages.length);
    if (state.pageStart + state.pageSize >= visibleMax) {
      state.pageStart = 0;
      document.getElementById('cqlBanner').textContent =
        'Wrapped back to partition HEAD: SELECT * FROM messages WHERE conversation_id = 9042 LIMIT 3;';
    } else {
      var cursorId = state.messages[state.pageStart + state.pageSize - 1].id;
      state.pageStart += state.pageSize;
      document.getElementById('cqlBanner').textContent =
        'Keyset cursor seek: SELECT * FROM messages WHERE conversation_id = 9042 AND message_id < ' + cursorId + ' LIMIT 3; -- O(1) SSTable index jump, no OFFSET scan!';
    }
    renderSvg();
  });

  document.getElementById('btnReset').addEventListener('click', function () {
    init();
    document.getElementById('cqlBanner').textContent =
      'SELECT * FROM messages WHERE conversation_id = 9042 LIMIT 3; -- Sequential SSTable read from partition head (DESC).';
    renderSvg();
  });

  init();
  renderSvg();
})();
</script>
</body>
</html>
```

### message_status (Cassandra)

| Field           | Type                              | Description                                                                                                   |
| --------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| conversation_id | BIGINT, PARTITION KEY (composite) | First part of composite partition key.                                                                        |
| user_id         | BIGINT, PARTITION KEY (composite) | Together with conversation_id, partitions status by "which user in which conversation."                       |
| message_id      | BIGINT, CLUSTERING KEY            | Which message this status refers to. Enables range scans: "all unread messages for user X in conversation Y." |
| status          | ENUM('sent','delivered','read')   | Progression: sent → delivered (reached device) → read (user opened). Only moves forward, never backward.      |
| updated_at      | TIMESTAMP                         | When the status last changed. Used for "last seen" indicators.                                                |

**Why partition by (conversation_id, user_id)?** The query "how many unread messages does user X have in conversation Y" needs to scan message_status for that specific partition. This key makes it a single-partition query.

### user_conversations (Cassandra)

| Field                | Type                           | Description                                                                                                                                      |
| -------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| user_id              | BIGINT, PARTITION KEY          | Each user's inbox lives on one partition (`PRIMARY KEY ((user_id), last_message_at, conversation_id)`).                                          |
| last_message_at      | TIMESTAMP, CLUSTERING KEY DESC | Sorts conversations by most recent activity. DESC means opening the app immediately shows the most active chats.                                 |
| conversation_id      | BIGINT, CLUSTERING KEY ASC     | Tie-breaker clustering column ensuring two conversations updated in the same millisecond never overwrite each other.                             |
| last_message_preview | TEXT                           | Truncated preview of the last message (e.g., "Hey, are you coming to..."). Denormalized to avoid fetching the messages table for the inbox view. |
| unread_count         | INT                            | Number of unread messages. Denormalized counter, updated on new message and on read receipt.                                                     |

**Why include `conversation_id` in `PRIMARY KEY ((user_id), last_message_at, conversation_id)`?** Without `conversation_id` in the clustering key, two group chats receiving a message at the exact same `last_message_at` millisecond would share an identical primary key `(user_id, last_message_at)` and silently overwrite one chat in the user's inbox. Because `last_message_at` is a clustering key, bumping a chat to the top deletes its prior `(user_id, old_last_message_at, conversation_id)` cell and inserts the new `(user_id, new_last_message_at, conversation_id)` cell in one batch.

**Why denormalize `last_message_preview` and `unread_count`?** The inbox screen is the most viewed page. Without denormalization, rendering it would require joining conversations → messages → message_status, which is impossible in Cassandra and expensive even in a relational DB at scale.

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
      <svg viewBox="0 0 960 944" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-chat-system-1-1-title 03-chat-system-1-1-desc">
        <title id="03-chat-system-1-1-title">ER Diagram</title>
        <desc id="03-chat-system-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across users, conversation_members, conversations, messages and 2 related components.</desc>
        <defs>
          <pattern id="03-chat-system-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-chat-system-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-chat-system-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-chat-system-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-chat-system-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-chat-system-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 299,252 V 264 Q 299,272 291,272 H 205 Q 197,272 197,280 V 428" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-chat-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 522,224 V 280 Q 522,288 514,288 H 267 Q 259,288 259,296 V 428" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-chat-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 594,224 V 296 Q 594,304 602,304 H 692 Q 700,304 700,312 V 412" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-chat-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 630,224 V 312 Q 630,320 638,320 H 694 a 6,6 0 0,1 12,0 H 808 Q 816,320 816,328 V 628 Q 816,636 808,636 H 472 Q 464,636 464,644 V 712" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-chat-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 389,252 V 328 Q 389,336 397,336 H 694 a 6,6 0 0,1 12,0 H 824 Q 832,336 832,344 V 644 Q 832,652 824,652 H 517 Q 509,652 509,660 V 712" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-chat-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 704,616 V 660 Q 704,668 696,668 H 515 a 6,6 0 0,0 -12,0 H 470 a 6,6 0 0,0 -12,0 H 427 Q 419,668 419,676 V 712" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#03-chat-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 344,252 V 344 Q 344,352 352,352 H 427 Q 435,352 435,360 V 440" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-chat-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 558,224 V 360 Q 558,368 550,368 H 505 Q 497,368 497,376 V 440" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#03-chat-system-1-1-arrow)"/>
        <rect class="dd-mask" x="205" y="344" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="255" y="353" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· JOINS CONVERS…</text>
        <rect class="dd-mask" x="348" y="269" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="390" y="278" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· HAS MEMBERS</text>
        <rect class="dd-mask" x="708" y="352" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="758" y="361" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· PARTITIONED B…</text>
        <rect class="dd-mask" x="590" y="643" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="640" y="652" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· PARTITIONED B…</text>
        <rect class="dd-mask" x="560" y="317" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="610" y="326" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· TRACKS PER-US…</text>
        <rect class="dd-mask" x="512" y="675" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="562" y="684" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· STATUS PER MS…</text>
        <rect class="dd-mask" x="352" y="296" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="402" y="305" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· INBOX PARTITI…</text>
        <rect class="dd-mask" x="566" y="290" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="614" y="299" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· DENORMALIZED…</text>
        <rect class="dd-mask" x="248" y="48" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="248" y="48" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="248" y1="92" x2="440" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="260" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="260" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">users</text>
        <text class="dd-txt-ink" x="260" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT user_id PK</text>
        <text class="dd-txt-ink" x="260" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR username UK</text>
        <text class="dd-txt-ink" x="260" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR display_name</text>
        <text class="dd-txt-ink" x="260" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR email</text>
        <text class="dd-txt-ink" x="260" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR phone UK</text>
        <text class="dd-txt-ink" x="260" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR avatar_url</text>
        <text class="dd-txt-ink" x="260" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT public_key</text>
        <text class="dd-txt-ink" x="260" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="128" y="428" width="200" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="128" y="428" width="200" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="128" y1="472" x2="328" y2="472" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="140" y="443" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="140" y="462" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">conversation_members</text>
        <text class="dd-txt-ink" x="140" y="488" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT conversation_id PK, FK</text>
        <text class="dd-txt-ink" x="140" y="506" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT user_id PK, FK</text>
        <text class="dd-txt-ink" x="140" y="524" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM role</text>
        <text class="dd-txt-ink" x="140" y="542" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR nickname</text>
        <text class="dd-txt-ink" x="140" y="560" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP joined_at</text>
        <text class="dd-txt-ink" x="140" y="578" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP muted_until</text>
        <rect class="dd-mask" x="480" y="76" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="480" y="76" width="192" height="148" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="480" y1="120" x2="672" y2="120" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="492" y="91" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="492" y="110" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">conversations</text>
        <text class="dd-txt-ink" x="492" y="136" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT conversation_id PK</text>
        <text class="dd-txt-ink" x="492" y="154" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM type</text>
        <text class="dd-txt-ink" x="492" y="172" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="492" y="190" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR avatar_url</text>
        <text class="dd-txt-ink" x="492" y="208" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT creator_id FK</text>
        <rect class="dd-mask" x="604" y="412" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="604" y="412" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="604" y1="456" x2="796" y2="456" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="616" y="427" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="616" y="446" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">messages</text>
        <text class="dd-txt-ink" x="616" y="472" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT conversation_id PK</text>
        <text class="dd-txt-ink" x="616" y="490" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT message_id PK</text>
        <text class="dd-txt-ink" x="616" y="508" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT sender_id</text>
        <text class="dd-txt-ink" x="616" y="526" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM message_type</text>
        <text class="dd-txt-ink" x="616" y="544" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT content</text>
        <text class="dd-txt-ink" x="616" y="562" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">MAP metadata</text>
        <text class="dd-txt-ink" x="616" y="580" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT reply_to_id</text>
        <text class="dd-txt-ink" x="616" y="598" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="368" y="712" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="368" y="712" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="756" x2="560" y2="756" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="380" y="727" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="380" y="746" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">message_status</text>
        <text class="dd-txt-ink" x="380" y="772" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT conversation_id PK</text>
        <text class="dd-txt-ink" x="380" y="790" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT user_id PK</text>
        <text class="dd-txt-ink" x="380" y="808" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT message_id PK</text>
        <text class="dd-txt-ink" x="380" y="826" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="380" y="844" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP updated_at</text>
        <rect class="dd-mask" x="368" y="440" width="196" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="368" y="440" width="196" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="484" x2="564" y2="484" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="380" y="455" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="380" y="474" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">user_conversations</text>
        <text class="dd-txt-ink" x="380" y="500" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT user_id PK</text>
        <text class="dd-txt-ink" x="380" y="518" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP last_message_at PK</text>
        <text class="dd-txt-ink" x="380" y="536" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT conversation_id PK</text>
        <text class="dd-txt-ink" x="380" y="554" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT last_message_preview</text>
        <text class="dd-txt-ink" x="380" y="572" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT unread_count</text>
        <line class="dd-rule" x1="40" y1="892" x2="920" y2="892" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="908" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="918" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="926" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="918" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="926" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```


## Data Flow

### Sending a Message

```html preview title="Sending a Message"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sending a Message</title>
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
    <h1>Sending a Message</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1804" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-chat-system-2-2-title 03-chat-system-2-2-desc">
        <title id="03-chat-system-2-2-title">Sending a Message</title>
        <desc id="03-chat-system-2-2-desc">Architecture diagram for Sending a Message illustrating relationships across User A types message, Client encrypts with recipient public key, Send via WebSocket to Chat Server, Generate Snowflake message_id and 13 relate</desc>
        <defs>
          <pattern id="03-chat-system-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-chat-system-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-chat-system-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-chat-system-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-chat-system-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-chat-system-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 482,104 V 124 H 486 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,224 V 241 Q 478,244 475,244 H 475 Q 472,244 472,247 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 490,344 V 356 Q 490,364 482,364 H 476 Q 468,364 468,372 V 408" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 475,464 V 484 H 478 V 528" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-chat-system-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 434,584 V 596 Q 434,604 426,604 H 234 Q 226,604 226,612 V 680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,584 V 613 Q 478,620 471,620 H 471 Q 464,620 464,627 V 680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 522,584 V 628 Q 522,636 530,636 H 710 Q 718,636 718,644 V 680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 230,736 V 748 Q 230,756 238,756 H 486 Q 494,756 494,764 V 800" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,856 V 876 H 480 V 920" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,976 V 1040" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 455,1104 V 1116 Q 455,1124 447,1124 H 368 Q 360,1124 360,1132 V 1184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 364,1240 V 1252 Q 364,1260 372,1260 H 472 Q 480,1260 480,1268 V 1304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 505,1104 V 1132 Q 505,1140 513,1140 H 578 Q 586,1140 586,1148 V 1184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1360 V 1424" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1480 V 1500 H 478 V 1544" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,1600 V 1664" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-2-2-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 475,464 V 484 H 478 V 528"/>
        <rect class="dd-mask" x="392" y="1131" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="408" y="1140" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="534" y="1121" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="546" y="1130" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: User A types message, Client encrypts with recipient public key">
          <rect class="dd-mask" x="392" y="48" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="392" y="48" width="180" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User A types message</text>
          <rect class="dd-mask" x="392" y="168" width="180" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="392" y="168" width="180" height="56" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="193" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client encrypts with</text>
          <text class="dd-txt-ink" x="482" y="208" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">recipient public key</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Send via WebSocket to Chat Server, Generate Snowflake message_id">
          <rect class="dd-mask" x="368" y="288" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="288" width="224" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="313" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Send via WebSocket to Chat</text>
          <text class="dd-txt-ink" x="480" y="328" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Server</text>
          <rect class="dd-mask" x="396" y="408" width="168" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="396" y="408" width="168" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="433" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Generate Snowflake</text>
          <text class="dd-txt-ink" x="480" y="448" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">message_id</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Write to Cassandra in parallel, INSERT into messages, UPDATE user_conve">
          <rect class="dd-mask" x="384" y="528" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="528" width="188" height="56" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="553" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Write to Cassandra in</text>
          <text class="dd-txt-ink" x="478" y="568" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">parallel</text>
          <rect class="dd-mask" x="136" y="680" width="180" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="136" y="680" width="180" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="226" y="712" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INSERT into messages</text>
          <rect class="dd-mask" x="356" y="680" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="356" y="680" width="216" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="464" y="705" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">UPDATE user_conversations</text>
          <text class="dd-txt-ink" x="464" y="720" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">for all members</text>
          <rect class="dd-mask" x="612" y="680" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="612" y="680" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="718" y="705" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INSERT message_status as</text>
          <text class="dd-txt-ink" x="718" y="720" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">sent</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Publish event to Kafka">
          <rect class="dd-mask" x="384" y="800" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="800" width="196" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="832" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Publish event to Kafka</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Fan-out Service reads event, Recipient online?">
          <rect class="dd-mask" x="364" y="920" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="920" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="952" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fan-out Service reads event</text>
          <rect class="dd-mask" x="400" y="1040" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="1040" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="1046" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="428" y="1055" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="1083" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Recipient online?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Route via WebSocket, Update status to delivered, Send push notification">
          <rect class="dd-mask" x="272" y="1184" width="176" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="1184" width="176" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="360" y="1216" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Route via WebSocket</text>
          <rect class="dd-mask" x="368" y="1304" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="1304" width="224" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1336" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update status to delivered</text>
          <rect class="dd-mask" x="488" y="1184" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="1184" width="196" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="586" y="1216" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Send push notification</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: User B opens conversation, Send read receipt via WebSocket">
          <rect class="dd-mask" x="372" y="1424" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="372" y="1424" width="216" height="56" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1456" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User B opens conversation</text>
          <rect class="dd-mask" x="384" y="1544" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1544" width="188" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="1569" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Send read receipt via</text>
          <text class="dd-txt-ink" x="478" y="1584" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WebSocket</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Update status to read + reset unread_count">
          <rect class="dd-mask" x="376" y="1664" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1664" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="1689" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update status to read +</text>
          <text class="dd-txt-ink" x="478" y="1704" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">reset unread_count</text>
        </g>
        <line class="dd-rule" x1="40" y1="1752" x2="920" y2="1752" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1768" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1780" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1788" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1780" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1788" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="265" y="1780" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1788" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="1780" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="1788" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Loading the Inbox

```html preview title="Loading the Inbox"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Loading the Inbox</title>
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
    <h1>Loading the Inbox</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1112" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-chat-system-3-3-title 03-chat-system-3-3-desc">
        <title id="03-chat-system-3-3-title">Loading the Inbox</title>
        <desc id="03-chat-system-3-3-desc">Architecture diagram for Loading the Inbox illustrating relationships across User opens app, Query user_conversations by user_id, Return conversation list with previews + unread counts, User taps a conversation and 4 rel</desc>
        <defs>
          <pattern id="03-chat-system-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-chat-system-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-chat-system-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-chat-system-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-chat-system-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-chat-system-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,112 V 132 H 484 V 176" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-chat-system-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 476,244 V 258 Q 476,264 482,264 H 482 Q 488,264 488,270 V 308" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 472,376 V 388 Q 472,396 480,396 H 484 Q 492,396 492,404 V 440" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 482,504 V 568" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 482,636 V 649 Q 482,656 475,656 H 475 Q 468,656 468,663 V 700" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 480,768 V 832" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 480,896 V 960" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-chat-system-3-3-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,112 V 132 H 484 V 176"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: User opens app">
          <rect class="dd-mask" x="404" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="404" y="48" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="412" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="428" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User opens app</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Query user_conversations by user_id">
          <rect class="dd-mask" x="364" y="176" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="176" width="232" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="182" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="214" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query user_conversations by</text>
          <text class="dd-txt-ink" x="480" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">user_id</text>
          <text class="dd-wm-accent" x="588" y="238" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Return conversation list with previews + unread coun…">
          <rect class="dd-mask" x="364" y="308" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="308" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="314" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="323" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="346" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return conversation list</text>
          <text class="dd-txt-ink" x="480" y="361" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">with previews + unread coun…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: User taps a conversation">
          <rect class="dd-mask" x="376" y="440" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="376" y="440" width="212" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="384" y="446" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="400" y="455" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="482" y="483" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User taps a conversation</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Query messages by conversation_id LIMIT 50">
          <rect class="dd-mask" x="376" y="568" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="568" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="574" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="583" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="482" y="606" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query messages by</text>
          <text class="dd-txt-ink" x="482" y="621" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">conversation_id LIMIT 50</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Display most recent messages">
          <rect class="dd-mask" x="392" y="700" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="392" y="700" width="176" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="400" y="706" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="414" y="715" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="480" y="738" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Display most recent</text>
          <text class="dd-txt-ink" x="480" y="753" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">messages</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: User scrolls up">
          <rect class="dd-mask" x="404" y="832" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="404" y="832" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="412" y="838" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="428" y="847" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="875" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User scrolls up</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Query next page">
          <rect class="dd-mask" x="392" y="960" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="960" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="966" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="414" y="975" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="997" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query next page</text>
          <text class="dd-txt-muted" x="480" y="1015" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">message_id &lt; last_seen_id</text>
        </g>
        <line class="dd-rule" x1="40" y1="1060" x2="920" y2="1060" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1076" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1088" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1096" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="1088" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1096" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="1088" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="1096" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-external" x="385" y="1088" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1096" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

**Why Kafka between Chat Server and Fan-out?** The sending user's Chat Server should not be responsible for delivering to all recipients. Kafka decouples the write path from the delivery path, allowing independent scaling of each. It also provides durability: if the fan-out service crashes, messages are not lost.

**Why separate `messages` from `message_status`?** A message is written once but its status is updated per-recipient (sent → delivered → read). Mixing them would cause write amplification: every status update would rewrite the full message row in Cassandra.
