# Apache Kafka Deep Dive

Kafka is the dominant event streaming platform, used by LinkedIn (its creator), Netflix, Uber, Airbnb, and thousands of companies. It is not a traditional message queue -- it is a **distributed commit log** that enables event sourcing, stream processing, and real-time data pipelines.

---

## Table of Contents

1. [Core Concepts](#core-concepts)
2. [Architecture](#architecture)
3. [Topics and Partitions](#topics-and-partitions)
4. [Producers](#producers)
5. [Consumer Groups](#consumer-groups)
6. [Replication and ISR](#replication-and-isr)
7. [Exactly-Once Semantics](#exactly-once-semantics)
8. [Log Compaction](#log-compaction)
9. [Kafka Streams](#kafka-streams)
10. [Kafka Connect](#kafka-connect)
11. [KRaft Mode](#kraft-mode)
12. [Performance Tuning](#performance-tuning)
13. [Common Interview Questions](#common-interview-questions)

---

## Core Concepts

```
+--Producer--+     +----Kafka Cluster----+     +--Consumer Group--+
| App writes | --> | Topic: "orders"     | --> | Service A        |
| events     |     | Partition 0: [1][2] |     |  Consumer A1 (P0)|
+------------+     | Partition 1: [3][4] |     |  Consumer A2 (P1)|
                   | Partition 2: [5][6] |     +------------------+
                   +---------------------+     +--Consumer Group--+
                                               | Service B        |
                                               |  Consumer B1(all)|
                                               +------------------+
```

| Concept | Description |
| ------- | ----------- |
| **Topic** | Named feed of messages (like a table) |
| **Partition** | Ordered, immutable sequence of records within a topic |
| **Offset** | Sequential ID of a record within a partition |
| **Broker** | A Kafka server that stores partitions |
| **Producer** | Writes records to topics |
| **Consumer** | Reads records from topics |
| **Consumer Group** | Set of consumers that share the work of reading a topic |

---

## Architecture

```html preview title="Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture</title>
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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-kafka-0-0-title 02-kafka-0-0-desc">
        <title id="02-kafka-0-0-title">Architecture</title>
        <desc id="02-kafka-0-0-desc">Architecture diagram for Architecture illustrating relationships across Broker 1 Topic 'orders': P0 (Leader), P1 (Follower), Broker 2 Topic 'orders': P0 (Follower), P2 (Leader), Broker 3 Topic 'orders': P1 (Leader), P2 (</desc>
        <defs>
          <pattern id="02-kafka-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-kafka-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-kafka-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-kafka-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-kafka-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-kafka-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="88" y="48" width="784" height="364" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="100" y="52" width="128" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="164" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">APACHE KAFKA CLUSTER…</text>
        <path class="dd-line-accent" d="M 425,176 V 204 Q 425,212 417,212 H 218 Q 210,212 210,220 V 312" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-kafka-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 480,176 V 228 H 484 V 312" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-kafka-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 535,176 V 236 Q 535,244 543,244 H 742 Q 750,244 750,252 V 312" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-kafka-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 425,176 V 204 Q 425,212 417,212 H 218 Q 210,212 210,220 V 312"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: KRaft Consensus Controller Quorum (Replaces ZooKeeper)">
          <rect class="dd-mask" x="364" y="76" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="76" width="232" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">KRaft Consensus Controller</text>
          <text class="dd-txt-ink" x="480" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Quorum (Replaces ZooKeeper)</text>
          <text class="dd-txt-muted" x="480" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Manages partition metadata, ISR</text>
          <text class="dd-txt-muted" x="480" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">leader election, cluster config</text>
          <text class="dd-wm-accent" x="588" y="170" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Broker 1, Broker 2, Broker 3">
          <rect class="dd-mask" x="104" y="312" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="104" y="312" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="112" y="318" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="130" y="327" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="210" y="351" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Broker 1</text>
          <text class="dd-txt-muted" x="210" y="369" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Topic &#x27;orders&#x27;: P0 (Leader), P1</text>
          <text class="dd-txt-muted" x="210" y="382" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Follower)</text>
          <rect class="dd-mask" x="368" y="312" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="312" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="318" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="327" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="351" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Broker 2</text>
          <text class="dd-txt-muted" x="480" y="369" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Topic &#x27;orders&#x27;: P0 (Follower), P2</text>
          <text class="dd-txt-muted" x="480" y="382" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Leader)</text>
          <rect class="dd-mask" x="644" y="312" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="644" y="312" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="652" y="318" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="670" y="327" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="750" y="351" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Broker 3</text>
          <text class="dd-txt-muted" x="750" y="369" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Topic &#x27;orders&#x27;: P1 (Leader), P2</text>
          <text class="dd-txt-muted" x="750" y="382" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Follower)</text>
        </g>
        <line class="dd-rule" x1="40" y1="428" x2="920" y2="428" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="444" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="456" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="464" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="456" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="464" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### How Data Flows

```
Producer writes to partition leader:
  Producer -> Broker 1 (P0 Leader) -> append to log -> replicate to Broker 2 (P0 Follower)

Consumer reads from partition leader:
  Consumer -> Broker 1 (P0 Leader) -> read from offset 42

  (Kafka 2.4+: consumers can read from closest replica with rack-aware config)
```

---

## Topics and Partitions

### Partition Strategy

```
Topic: "orders" with 6 partitions

Producer sends: { key: "user-123", value: { order_id: "abc" } }
  -> murmur2("user-123") % 6 = partition 3
  -> All events for user-123 go to partition 3 (strictly ordered per key!)

Producer sends: { key: null, value: { ... } }
  -> Sticky Partitioner (Kafka 2.4+, KIP-480; Adaptive Sticky in 3.3+, KIP-794):
     sticks to ONE partition until its ProducerBatch fills (`batch.size`) or `linger.ms`
     expires, then switches to another partition (far lower latency & fewer small batches
     than pre-2.4 per-record round-robin; still no cross-batch ordering guarantee)
```

### How Many Partitions?

```
Rule of thumb:
  partitions = max(T/P, T/C)

  T = target throughput (MB/s)
  P = throughput per producer partition (~10 MB/s)
  C = throughput per consumer partition (~25 MB/s)

  Example: 100 MB/s target
    Producer: 100/10 = 10 partitions
    Consumer: 100/25 = 4 partitions
    Answer: 10 partitions (take the max)

More partitions:
  + More parallelism (more consumers)
  + Higher throughput
  - More file handles and memory per broker
  - Longer leader election time
  - Higher end-to-end latency

Start with: num_partitions = 2 * expected_consumer_count
```

### Retention

```
# Time-based retention (default: 7 days)
log.retention.hours=168

# Size-based retention
log.retention.bytes=1073741824  # 1 GB per partition

# Compact (keep latest value per key)
log.cleanup.policy=compact
```

---

## Producers

### Key Configuration

| Config | Default | Description |
| ------ | ------- | ----------- |
| `acks` | `all` (Kafka 3.0+) | `0`: fire-and-forget, `1`: leader ACK, `all`: all ISR ACK |
| `retries` | MAX_INT | Number of retries on failure |
| `enable.idempotence` | `true` (3.0+) | Prevents duplicate writes on retry |
| `batch.size` | 16 KB | Max batch size before sending |
| `linger.ms` | 0 | Wait time to fill batch (trade latency for throughput) |
| `compression.type` | none | `gzip`, `snappy`, `lz4`, `zstd` |
| `max.in.flight.requests` | 5 | Max unacked requests per connection |

### Producer Guarantees

```
acks=0:   Fire and forget. Fastest. Messages can be lost.
acks=1:   Leader writes to local log, ACKs. Message lost if leader crashes
          before replication.
acks=all: All ISR replicas ACK. Safest. Combined with min.insync.replicas=2,
          guarantees no data loss even if one broker dies.
```

---

## Consumer Groups

```
Topic: "orders" (4 partitions: P0, P1, P2, P3)

Consumer Group "billing":
  Consumer B1 -> reads P0, P1
  Consumer B2 -> reads P2, P3

Consumer Group "shipping":
  Consumer S1 -> reads P0, P1, P2, P3 (single consumer gets all)

Rules:
  - Each partition assigned to exactly ONE consumer in a group
  - One consumer can read from MULTIPLE partitions
  - Max useful consumers = number of partitions
  - Adding a consumer beyond partition count = idle consumer
```

### Rebalancing

When a consumer joins, leaves, or crashes, partitions are redistributed.

```
Before: B1 -> [P0, P1, P2, P3]   (one consumer, all partitions)
Add B2: B1 -> [P0, P1], B2 -> [P2, P3]   (rebalanced)
B1 dies: B2 -> [P0, P1, P2, P3]   (rebalanced, B2 takes over)
```

| Strategy | How | Trade-off |
| -------- | --- | --------- |
| **Eager** | Revoke all partitions, reassign | Simpler, but causes a "stop-the-world" pause |
| **Cooperative Sticky** | Only move partitions that need to move | Minimal disruption, preferred |

### Offset Management

```
Consumer reads messages -> processes -> commits offset

Auto-commit (default):
  offsets committed every 5 seconds automatically
  Risk: processing may fail after auto-commit -> message lost

Manual commit:
  consumer.commitSync()  -- after successful processing
  Safer: only commit after processing succeeds
```

### Consumer Lag

```
Consumer lag = latest offset - committed offset

Topic "orders" P0:
  Latest offset:    1000
  Committed offset: 950
  Lag: 50 messages

High lag = consumer is falling behind = potential issue
Monitor with: kafka-consumer-groups.sh --describe --group billing
```

### Interactive Partition Log, Cooperative Sticky Rebalance & Lag Visualizer

Scale consumers up or down, switch between `CooperativeStickyAssignor` and `Eager` rebalance protocols, and produce/commit offsets to observe partition assignment invariants, idle consumers (`consumers > partitions`), and consumer lag (`LEO - Committed Offset`).

```html preview title="Kafka Partition Log, Cooperative Sticky Rebalance & Consumer Lag Visualizer"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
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
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto; overflow-x: hidden;
    background: var(--bg); color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
    font-size: 13px; line-height: 1.45;
  }
  .wrap { padding: 12px 14px; display: flex; flex-direction: column; gap: 9px; }
  .toolbar {
    display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between;
    background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 8px 10px;
  }
  .grp { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
  .lbl { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); margin-right: 2px; }
  button {
    font: inherit; font-size: 11.5px; font-weight: 600; padding: 4px 8px;
    border-radius: 6px; cursor: pointer; border: 1px solid var(--border);
    background: var(--panel-alt); color: var(--ink);
  }
  button:hover:not(:disabled) { border-color: var(--accent); }
  button:disabled { opacity: 0.45; cursor: not-allowed; }
  button.active { background: var(--accent); color: #fff; border-color: var(--accent); }
  .grid {
    display: grid; gap: 10px;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr));
  }
  @media (min-width: 740px) {
    .grid { grid-template-columns: minmax(0, 1.52fr) minmax(0, 1fr); }
  }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px;
  }
  .kpis { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
  .kpi {
    background: var(--panel-alt); border: 1px solid var(--border); border-radius: 8px; padding: 6px 8px;
  }
  .kpi-t { font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
  .kpi-v {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13.5px; font-weight: 700; font-variant-numeric: tabular-nums; margin-top: 2px;
  }
  .log-box {
    background: var(--panel-alt); border: 1px solid var(--border); border-radius: 8px;
    padding: 8px 9px; font-size: 11.5px; flex: 1;
  }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; }
  .pill { display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 10.5px; font-weight: 700; }
  .p-good { background: rgba(5,150,105,0.15); color: var(--good); }
  .p-warn { background: rgba(217,119,6,0.16); color: var(--warn); }
  .p-bad { background: rgba(220,38,38,0.16); color: var(--bad); }
</style>
</head>
<body>
<div class="wrap">
  <div class="toolbar">
    <div class="grp">
      <span class="lbl">Partitions:</span>
      <button type="button" data-p="3">3</button>
      <button type="button" data-p="4" class="active">4</button>
      <button type="button" data-p="5">5</button>
      <span class="lbl" style="margin-left:6px">Consumers:</span>
      <button type="button" id="c-dec">&minus;</button>
      <span id="c-val" class="mono" style="font-weight:700;padding:0 4px">2</span>
      <button type="button" id="c-inc">+</button>
    </div>
    <div class="grp">
      <span class="lbl">Assignor:</span>
      <button type="button" data-proto="coop" class="active">Cooperative Sticky</button>
      <button type="button" data-proto="eager">Eager (Stop-World)</button>
    </div>
    <div class="grp">
      <button type="button" id="btn-prod">Produce +6</button>
      <button type="button" id="btn-poll">Poll &amp; Commit</button>
    </div>
  </div>

  <div class="grid">
    <div class="card">
      <svg id="kafka-svg" viewBox="0 0 540 264" width="100%" height="auto" role="img" aria-label="Kafka topic partitions, committed offsets, lag, and consumer group assignments"></svg>
    </div>

    <div class="card">
      <div class="kpis">
        <div class="kpi">
          <div class="kpi-t">Total Group Lag</div>
          <div class="kpi-v" id="kpi-lag">10 msgs</div>
        </div>
        <div class="kpi">
          <div class="kpi-t">Revoked Last Rebalance</div>
          <div class="kpi-v" id="kpi-rev">0 / 4</div>
        </div>
        <div class="kpi">
          <div class="kpi-t">Active / Idle</div>
          <div class="kpi-v" id="kpi-idle">2 active / 0 idle</div>
        </div>
        <div class="kpi">
          <div class="kpi-t">Group Generation</div>
          <div class="kpi-v" id="kpi-gen">Gen #1</div>
        </div>
      </div>
      <div class="log-box" id="rebalance-log"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var COLORS = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#0891b2', '#db2777'];
  var state = {
    P: 4, C: 2, proto: 'coop', gen: 1,
    parts: [
      { committed: 12, leo: 15 },
      { committed: 9, leo: 12 },
      { committed: 14, leo: 16 },
      { committed: 10, leo: 12 },
      { committed: 8, leo: 10 }
    ],
    owners: [0, 0, 1, 1, 0],
    revokedSet: [],
    note: '<span class="pill p-good">STEADY STATE</span> 4 partitions balanced across 2 consumers (<code class="mono">C1: [P0,P1]</code>, <code class="mono">C2: [P2,P3]</code>). Try scaling consumers to 3 or 5!'
  };

  function computeStickyOwners(P, C, prevOwners) {
    var targetBase = Math.floor(P / C);
    var rem = P % C;
    var cap = function(c) { return c < rem ? targetBase + 1 : targetBase; };
    var next = new Array(P).fill(-1);
    var load = new Array(C).fill(0);

    // Keep sticky assignments where consumer still exists and under cap
    for (var p = 0; p < P; p++) {
      var prev = prevOwners[p];
      if (prev >= 0 && prev < C && load[prev] < cap(prev)) {
        next[p] = prev;
        load[prev] += 1;
      }
    }
    // Assign remaining partitions to underloaded consumers
    var ci = 0;
    for (var p2 = 0; p2 < P; p2++) {
      if (next[p2] === -1) {
        while (ci < C && load[ci] >= cap(ci)) ci++;
        next[p2] = ci;
        load[ci] += 1;
      }
    }
    return next;
  }

  function triggerRebalance(reason) {
    var prev = state.owners.slice(0, state.P);
    var next = computeStickyOwners(state.P, state.C, prev);
    state.gen += 1;
    var moved = [];
    for (var p = 0; p < state.P; p++) {
      if (prev[p] !== next[p]) moved.push(p);
    }
    state.owners = next;

    if (state.proto === 'eager') {
      state.revokedSet = [];
      for (var i = 0; i < state.P; i++) state.revokedSet.push(i);
      state.note = '<span class="pill p-bad">EAGER STOP-THE-WORLD</span> ' + reason + ': Coordinator revoked <b>ALL ' + state.P + '/' + state.P + ' partitions</b> across every consumer before reassigning!' +
        (state.C > state.P ? ' <br/><b>Note:</b> <code class="mono">C' + state.C + '</code> is <b>IDLE</b> (<code class="mono">consumers &gt; partitions</code>).' : '');
    } else {
      var revokedOnly = moved.filter(function(p) { return prev[p] < state.C; });
      state.revokedSet = revokedOnly;
      state.note = '<span class="pill p-good">COOPERATIVE STICKY</span> ' + reason + ': Only <b>' + revokedOnly.length + '/' + state.P + '</b> partition(s) revoked; <b>' + (state.P - revokedOnly.length) + ' partition(s)</b> kept streaming with zero pause!' +
        (state.C > state.P ? ' <br/><span class="pill p-warn">IDLE CONSUMER</span> <code class="mono">C' + state.C + '</code> has 0 partitions because max parallelism = ' + state.P + ' partitions.' : '');
    }
    render();
  }

  document.querySelectorAll('[data-p]').forEach(function(b) {
    b.addEventListener('click', function() {
      state.P = Number(b.getAttribute('data-p'));
      document.querySelectorAll('[data-p]').forEach(function(x) { x.classList.toggle('active', x === b); });
      triggerRebalance('Topic partition count = ' + state.P);
    });
  });

  document.getElementById('c-dec').addEventListener('click', function() {
    if (state.C > 1) { state.C -= 1; triggerRebalance('Consumer C' + (state.C + 1) + ' left group'); }
  });
  document.getElementById('c-inc').addEventListener('click', function() {
    if (state.C < 6) { state.C += 1; triggerRebalance('Consumer C' + state.C + ' joined group'); }
  });

  document.querySelectorAll('[data-proto]').forEach(function(b) {
    b.addEventListener('click', function() {
      state.proto = b.getAttribute('data-proto');
      document.querySelectorAll('[data-proto]').forEach(function(x) { x.classList.toggle('active', x === b); });
      triggerRebalance('Switched assignor protocol');
    });
  });

  var stickyCursor = 0;
  document.getElementById('btn-prod').addEventListener('click', function() {
    // Sticky batch of 4 to one partition + 2 to next partition
    var pA = stickyCursor % state.P;
    var pB = (stickyCursor + 1) % state.P;
    stickyCursor = (stickyCursor + 1) % state.P;
    state.parts[pA].leo += 4;
    state.parts[pB].leo += 2;
    state.revokedSet = [];
    state.note = '<span class="pill p-warn">PRODUCED +6</span> Sticky Partitioner appended a 4-record batch to <code class="mono">P' + pA + '</code> and 2 records to <code class="mono">P' + pB + '</code>, advancing Log-End Offset (<code class="mono">LEO</code>).';
    render();
  });

  document.getElementById('btn-poll').addEventListener('click', function() {
    for (var i = 0; i < state.P; i++) {
      state.parts[i].committed = Math.min(state.parts[i].leo, state.parts[i].committed + 3);
    }
    state.revokedSet = [];
    state.note = '<span class="pill p-good">COMMITTED OFFSETS</span> Assigned consumers polled records and committed offsets to <code class="mono">__consumer_offsets</code> (up to +3/partition).';
    render();
  });

  function render() {
    document.getElementById('c-val').textContent = String(state.C);
    document.getElementById('c-dec').disabled = state.C <= 1;
    document.getElementById('c-inc').disabled = state.C >= 6;

    var totalLag = 0;
    for (var i = 0; i < state.P; i++) totalLag += (state.parts[i].leo - state.parts[i].committed);
    var activeC = Math.min(state.P, state.C);
    var idleC = Math.max(0, state.C - state.P);

    var lagEl = document.getElementById('kpi-lag');
    lagEl.textContent = totalLag + ' msgs';
    lagEl.style.color = totalLag > 14 ? 'var(--bad)' : totalLag > 0 ? 'var(--warn)' : 'var(--good)';

    var revEl = document.getElementById('kpi-rev');
    revEl.textContent = state.revokedSet.length + ' / ' + state.P + (state.proto === 'eager' && state.revokedSet.length ? ' (100%)' : '');
    revEl.style.color = state.revokedSet.length === state.P ? 'var(--bad)' : 'var(--good)';

    var idleEl = document.getElementById('kpi-idle');
    idleEl.textContent = activeC + ' active / ' + idleC + ' idle';
    idleEl.style.color = idleC > 0 ? 'var(--warn)' : 'var(--ink)';

    document.getElementById('kpi-gen').textContent = 'Gen #' + state.gen;
    document.getElementById('rebalance-log').innerHTML = state.note;

    // SVG layout
    var svg = '';
    var pGap = Math.floor(228 / state.P);
    var cGap = Math.floor(228 / state.C);

    svg += '<text x="14" y="18" font-size="10.5" font-weight="700" fill="var(--ink)">Topic "orders" Partitions (Committed vs Lag -&gt; LEO)</text>' +
      '<text x="382" y="18" font-size="10.5" font-weight="700" fill="var(--ink)">Group "billing" (' + state.C + ')</text>';

    for (var p = 0; p < state.P; p++) {
      var py = 28 + p * pGap;
      var part = state.parts[p];
      var lag = part.leo - part.committed;
      var owner = state.owners[p];
      var isRev = state.revokedSet.indexOf(p) >= 0;
      var col = COLORS[owner % COLORS.length];

      svg += '<rect x="12" y="' + py + '" width="268" height="36" rx="6" fill="var(--panel-alt)" stroke="' + (isRev ? 'var(--bad)' : col) + '" stroke-width="' + (isRev ? '2' : '1.4') + '"/>' +
        '<text x="20" y="' + (py + 15) + '" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">P' + p + '</text>' +
        '<text x="20" y="' + (py + 29) + '" font-size="9.2" font-family="ui-monospace, monospace" fill="var(--muted)">commit:' + part.committed + ' LEO:' + part.leo + '</text>';

      // Segmented cells (10 slots window ending at LEO)
      var winStart = Math.max(0, part.leo - 10);
      for (var s = 0; s < 10; s++) {
        var off = winStart + s;
        var sx = 126 + s * 13;
        var exists = off < part.leo;
        var isLag = exists && off >= part.committed;
        var cellFill = !exists ? 'transparent' : isLag ? 'rgba(217,119,6,0.38)' : 'rgba(5,150,105,0.32)';
        var cellStroke = !exists ? 'var(--border)' : isLag ? 'var(--warn)' : 'var(--good)';
        svg += '<rect x="' + sx + '" y="' + (py + 8) + '" width="11" height="20" rx="2" fill="' + cellFill + '" stroke="' + cellStroke + '" stroke-width="1"/>';
      }
      svg += '<text x="273" y="' + (py + 22) + '" text-anchor="end" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="' + (lag > 0 ? 'var(--warn)' : 'var(--good)') + '">+' + lag + '</text>';

      // Wire to assigned consumer
      var cy = 28 + owner * cGap + 16;
      svg += '<path d="M 280 ' + (py + 18) + ' C 330 ' + (py + 18) + ', 332 ' + cy + ', 380 ' + cy + '" fill="none" stroke="' + (isRev ? 'var(--bad)' : col) + '" stroke-width="' + (isRev ? '2.2' : '1.8') + '" ' + (isRev ? 'stroke-dasharray="4 3"' : '') + '/>';
    }

    for (var c = 0; c < state.C; c++) {
      var cyBox = 28 + c * cGap;
      var assigned = [];
      for (var pi = 0; pi < state.P; pi++) if (state.owners[pi] === c) assigned.push('P' + pi);
      var idle = assigned.length === 0;
      var cCol = COLORS[c % COLORS.length];
      svg += '<rect x="380" y="' + cyBox + '" width="148" height="32" rx="6" fill="var(--panel-alt)" stroke="' + (idle ? 'var(--warn)' : cCol) + '" stroke-width="1.6" ' + (idle ? 'stroke-dasharray="4 2"' : '') + '/>' +
        '<text x="390" y="' + (cyBox + 14) + '" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace" fill="' + (idle ? 'var(--warn)' : 'var(--ink)') + '">Consumer C' + (c + 1) + '</text>' +
        '<text x="390" y="' + (cyBox + 26) + '" font-size="9.5" font-family="ui-monospace, monospace" fill="' + (idle ? 'var(--warn)' : 'var(--muted)') + '">' + (idle ? 'IDLE (0 partitions)' : 'Owns: ' + assigned.join(', ')) + '</text>';
    }

    document.getElementById('kafka-svg').innerHTML = svg;
  }

  render();
})();
</script>
</body>
</html>
```

---

## Replication and ISR

### In-Sync Replicas (ISR)

```
Partition 0: Leader (Broker 1), Follower (Broker 2), Follower (Broker 3)

ISR = { Broker 1, Broker 2, Broker 3 }  -- all caught up

Broker 3 falls behind by > replica.lag.time.max.ms (30s):
ISR = { Broker 1, Broker 2 }  -- Broker 3 removed from ISR

With acks=all + min.insync.replicas=2:
  - Producer write succeeds if >= 2 ISR replicas ACK
  - If ISR drops below 2: producer gets NotEnoughReplicasException
```

### Leader Election

```
Broker 1 (Leader) crashes:
  1. Controller detects failure (via heartbeat timeout)
  2. Controller selects new leader from ISR (e.g., Broker 2)
  3. Broker 2 becomes leader
  4. Producers and consumers redirected to Broker 2

unclean.leader.election.enable = false (default):
  Only ISR members can become leader (no data loss)

unclean.leader.election.enable = true:
  Any replica can become leader (may lose data, but maintains availability)
```

---

## Exactly-Once Semantics

### Idempotent Producer

```
enable.idempotence = true

Producer assigns sequence number to each message per partition.
Broker deduplicates: if sequence number already seen, discard.

Handles: network retries producing duplicates
Does NOT handle: application-level retries (restart producer)
```

### Transactional Producer

```java
producer.initTransactions();
try {
    producer.beginTransaction();
    producer.send(new ProducerRecord<>("output-topic", key, value));
    producer.sendOffsetsToTransaction(offsets, consumerGroupId);
    producer.commitTransaction();
} catch (Exception e) {
    producer.abortTransaction();
}
```

Atomic write: either ALL messages in the transaction are committed, or NONE.
Combined with `isolation.level = read_committed` on consumers, this provides exactly-once processing within Kafka.

---

## Log Compaction

Instead of deleting old messages by time/size, keep the **latest value for each key**.

```
Before compaction:
  offset 0: key=A, value=1
  offset 1: key=B, value=2
  offset 2: key=A, value=3
  offset 3: key=C, value=4
  offset 4: key=B, value=5

After compaction:
  offset 2: key=A, value=3   (latest for A)
  offset 3: key=C, value=4   (latest for C)
  offset 4: key=B, value=5   (latest for B)
```

Use cases: changelog topics (Kafka Streams state stores), database CDC, configuration.

---

## Kafka Streams

Lightweight stream processing library (not a separate cluster).

```java
StreamsBuilder builder = new StreamsBuilder();

KStream<String, Order> orders = builder.stream("orders");

// Filter, transform, aggregate
KTable<String, Long> orderCounts = orders
    .filter((key, order) -> order.getStatus().equals("completed"))
    .groupByKey()
    .count();

// Write results to output topic
orderCounts.toStream().to("order-counts");
```

| Feature | Kafka Streams | Apache Flink |
| ------- | ------------- | ------------ |
| **Deployment** | Library (runs in your app) | Separate cluster |
| **Complexity** | Simple | Complex |
| **State** | RocksDB (local) | Managed (checkpointed) |
| **Exactly-once** | Yes (within Kafka) | Yes (broader) |
| **Windowing** | Tumbling, hopping, sliding, session | All + custom |
| **Scale** | By partition count | By parallelism config |

---

## Kafka Connect

Pre-built connectors for moving data in/out of Kafka.

```
Source Connectors (into Kafka):
  PostgreSQL (Debezium) -> Kafka
  MySQL (Debezium) -> Kafka
  S3 files -> Kafka
  REST API -> Kafka

Sink Connectors (out of Kafka):
  Kafka -> Elasticsearch
  Kafka -> S3
  Kafka -> PostgreSQL
  Kafka -> Snowflake
```

---

## KRaft Mode

Kafka 3.3+ replaces ZooKeeper with KRaft (Kafka Raft).

| Aspect | ZooKeeper | KRaft |
| ------ | --------- | ----- |
| **Metadata** | External ZooKeeper cluster | Internal Kafka controllers |
| **Operations** | Two systems to manage | Single system |
| **Scalability** | ZK bottleneck at ~200K partitions | Millions of partitions |
| **Recovery** | Slow (full metadata reload) | Fast (incremental) |
| **Status** | Deprecated (removed in Kafka 4.0) | Default since 3.3 |

---

## Performance Tuning

### Producer Tuning

| Goal | Config | Value |
| ---- | ------ | ----- |
| Max throughput | `linger.ms=100`, `batch.size=1MB`, `compression=lz4` | Batch more, compress |
| Min latency | `linger.ms=0`, `acks=1` | Send immediately |
| No data loss | `acks=all`, `min.insync.replicas=2`, `enable.idempotence=true` | Wait for all replicas |

### Consumer Tuning

| Goal | Config | Value |
| ---- | ------ | ----- |
| Max throughput | `fetch.min.bytes=1MB`, `max.poll.records=1000` | Fetch in bulk |
| Min latency | `fetch.min.bytes=1`, `fetch.max.wait.ms=100` | Fetch immediately |
| Avoid rebalance | `session.timeout.ms=45s`, `heartbeat.interval.ms=15s` | Longer timeout |

---

## Common Interview Questions

1. **How does Kafka guarantee ordering?** Ordering is guaranteed within a partition. Use a partition key to route related messages to the same partition. No global ordering across partitions (would require single partition).

2. **What happens when a broker dies?** Controller detects failure, elects new leaders for affected partitions from ISR. Producers and consumers are redirected. With `replication.factor=3` and `min.insync.replicas=2`, no data loss.

3. **Explain consumer groups.** A group of consumers that share the work of reading a topic. Each partition is assigned to one consumer in the group. This provides both pub/sub (multiple groups) and load balancing (within a group).

4. **How does Kafka achieve exactly-once?** Idempotent producer (dedup via sequence numbers) + transactional producer (atomic writes) + `read_committed` consumers. This works within the Kafka ecosystem; between Kafka and external systems, you need idempotent consumers.

5. **What is consumer lag and why does it matter?** The difference between the latest offset and the consumer's committed offset. High lag means the consumer is falling behind. Causes: slow processing, too few consumers, consumer crashes. Monitor and alert on lag.

6. **How do you choose the number of partitions?** Based on target throughput and consumer count. More partitions = more parallelism but more overhead. Cannot decrease partitions (only increase). Start with 2x expected consumer count.

7. **What is log compaction?** Instead of deleting old messages by time, keep the latest value for each key. Used for changelogs, CDC, and maintaining the latest state per entity.

8. **Compare Kafka with RabbitMQ.** Kafka: distributed log, replay, high throughput, stream processing. RabbitMQ: traditional queue, flexible routing, lower latency per message, simpler for task queues. Kafka for events/streaming; RabbitMQ for tasks/commands.
