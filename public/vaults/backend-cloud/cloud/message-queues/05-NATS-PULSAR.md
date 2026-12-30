# Modern Messaging: NATS, Pulsar, and Redis Streams

Beyond Kafka and RabbitMQ, a new generation of messaging systems has emerged. NATS offers ultra-lightweight messaging, Pulsar provides multi-tenant streaming with tiered storage, and Redis Streams adds log-based messaging to your existing Redis deployment.

---

## Table of Contents

1. [NATS](#nats)
2. [NATS JetStream](#nats-jetstream)
3. [Apache Pulsar](#apache-pulsar)
4. [Redis Streams](#redis-streams)
5. [Comparison](#comparison)
6. [Common Interview Questions](#common-interview-questions)

---

## NATS

NATS Core is an ultra-lightweight pub/sub messaging system. Written in Go, it focuses on simplicity, performance, and operational ease.

### Architecture

```
+----------------------------------------------------------+
|                    NATS Cluster                           |
|  +--------+     +--------+     +--------+                |
|  | Server |<--->| Server |<--->| Server |  Full mesh     |
|  +--------+     +--------+     +--------+                |
+----------------------------------------------------------+
     ^                 ^                ^
     |                 |                |
+---------+      +---------+      +---------+
| Pub     |      | Sub     |      | Sub     |
| (Go)    |      | (Node)  |      | (Rust)  |
+---------+      +---------+      +---------+
```

### Core Pub/Sub

```
Subject-based addressing:
  "orders.created"       -- specific event
  "orders.*"             -- wildcard: orders.created, orders.cancelled
  "orders.>"             -- deep wildcard: orders.us.east.created

Publish:
  nats.publish("orders.created", data)

Subscribe:
  nats.subscribe("orders.*", (msg) => process(msg))
```

### Key Properties

| Property | Details |
| -------- | ------- |
| **Delivery** | At-most-once (fire-and-forget) |
| **Persistence** | None (messages exist only in transit) |
| **Latency** | Microseconds |
| **Throughput** | Millions of msg/s |
| **Protocol** | Text-based (simple, human-readable) |
| **Binary** | Single binary, zero config to start |
| **Clustering** | Full mesh, auto-discovery |

### Request-Reply Pattern

```
Requester -> NATS -> Responder
          <- reply <-

nats.request("api.users.get", { id: 123 })
  -> response: { name: "Alice" }

Built-in timeout and load balancing across multiple responders.
```

---

## NATS JetStream

JetStream adds persistence, replay, and exactly-once to NATS Core.

```
NATS Core: at-most-once, no persistence
JetStream: at-least-once, persistent, replay from any point

+----------------------------------------------------------+
| JetStream                                                 |
|  +--Stream "ORDERS"------+                                |
|  | Subject: orders.>     |                                |
|  | [msg1][msg2][msg3]..  |  <-- Persistent, replicated   |
|  +-----+---------+-------+                                |
|        |         |                                        |
|  +-----v---+ +---v-------+                                |
|  |Consumer | |Consumer   |                                |
|  |"billing"| |"shipping" |  <-- Independent cursors       |
|  +---------+ +-----------+                                |
+----------------------------------------------------------+
```

### Streams and Consumers

```
Stream: stores messages
  - Retention: limits (time, count, bytes) or interest (delete when all consumers ACK)
  - Replicas: 1-5 for HA
  - Subjects: which NATS subjects to capture

Consumer: reads messages from a stream
  - Durable: survives restart (named, offset tracked)
  - Ephemeral: temporary (deleted on disconnect)
  - Pull: consumer requests messages
  - Push: stream delivers to consumer
  - Ack policy: explicit, none, all
  - Replay: instant or original timing
```

### JetStream vs Kafka

| Feature | JetStream | Kafka |
| ------- | --------- | ----- |
| **Simplicity** | Single binary, built into NATS | Multi-component (brokers, KRaft/ZK) |
| **Protocol** | NATS (text-based) | Kafka protocol (binary) |
| **Multi-tenancy** | Accounts and JetStream domains | Topic ACLs |
| **Stream processing** | No built-in (use external) | Kafka Streams, ksqlDB |
| **Ecosystem** | Growing | Massive (Connect, Schema Registry) |
| **Throughput** | High (~500K msg/s) | Very high (~1M+ msg/s) |
| **Operations** | Minimal | More complex |
| **Best for** | Microservices, edge, IoT | Enterprise streaming, data pipelines |

---

## Apache Pulsar

Apache Pulsar is a distributed messaging and streaming platform with built-in multi-tenancy, tiered storage, and geo-replication.

### Architecture (Separating Compute and Storage)

```html preview title="Architecture (Separating Compute and Storage)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture (Separating Compute and Storage)</title>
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
      --motion-total: 1680ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Architecture (Separating Compute and Storage)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 620" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-nats-pulsar-0-0-title 05-nats-pulsar-0-0-desc">
        <title id="05-nats-pulsar-0-0-title">Architecture (Separating Compute and Storage)</title>
        <desc id="05-nats-pulsar-0-0-desc">Architecture diagram for Architecture (Separating Compute and Storage) illustrating relationships across Stateless Pulsar Brokers (Compute &amp; Pub/Sub Serving) Broker 1 | Broker 2 | Broker 3, Apache BookKeeper Bookies (Dis Key terms: DISAGGREGATED.</desc>
        <defs>
          <pattern id="05-nats-pulsar-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-nats-pulsar-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-nats-pulsar-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-nats-pulsar-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-nats-pulsar-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-nats-pulsar-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="348" y="48" width="264" height="504" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="360" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="426" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">APACHE PULSAR DISAGGR…</text>
        <path class="dd-line-accent" d="M 480,160 V 196 H 484 V 264" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#05-nats-pulsar-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 476,348 V 378 Q 476,384 482,384 H 482 Q 488,384 488,390 V 452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-nats-pulsar-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,160 V 196 H 484 V 264"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Stateless Pulsar Brokers (Compute &amp; Pub/Sub Serving)">
          <rect class="dd-mask" x="364" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="76" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stateless Pulsar Brokers</text>
          <text class="dd-txt-ink" x="480" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Compute &amp; Pub/Sub Serving)</text>
          <text class="dd-txt-muted" x="480" y="147" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Broker 1 | Broker 2 | Broker 3</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Apache BookKeeper Bookies (Distributed Segment Log St…">
          <rect class="dd-mask" x="364" y="264" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="264" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="270" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="279" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="302" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Apache BookKeeper Bookies</text>
          <text class="dd-txt-ink" x="480" y="317" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Distributed Segment Log St…</text>
          <text class="dd-txt-muted" x="480" y="335" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Bookie 1 | Bookie 2 | Bookie 3</text>
          <text class="dd-wm-accent" x="588" y="342" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Tiered Object Storage (S3 / GCS / Azure Blob)">
          <rect class="dd-mask" x="364" y="452" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="452" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="458" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="467" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="490" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tiered Object Storage (S3 /</text>
          <text class="dd-txt-ink" x="480" y="505" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GCS / Azure Blob)</text>
          <text class="dd-txt-muted" x="480" y="523" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cold Historical Segment Offload</text>
        </g>
        <line class="dd-rule" x1="40" y1="568" x2="920" y2="568" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="584" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="596" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="604" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="596" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="604" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

### Key Differentiators

| Feature | Pulsar | Kafka |
| ------- | ------ | ----- |
| **Architecture** | Separate compute (brokers) and storage (BookKeeper) | Brokers = compute + storage |
| **Scaling** | Scale brokers and storage independently | Scale together |
| **Multi-tenancy** | Built-in (tenant/namespace/topic) | Topic-level ACLs |
| **Geo-replication** | Built-in cross-cluster replication | MirrorMaker 2 (operational overhead) |
| **Tiered storage** | Built-in (offload to S3/GCS) | Kafka 3.0+ (limited) |
| **Topic types** | Persistent + Non-persistent | Persistent only |
| **Queuing model** | Shared subscription (like SQS) + Exclusive + Failover | Consumer groups only |
| **Protocol** | Binary (Pulsar protocol) + Kafka-compatible | Kafka protocol |

### Subscription Types

```
Exclusive: One consumer per subscription (like a dedicated reader)
Shared: Multiple consumers, round-robin (like SQS, for parallelism)
Failover: One active consumer, others on standby (HA)
Key_Shared: Keyed distribution (like Kafka consumer groups)
```

### When Pulsar Over Kafka

- Multi-tenant environment (shared cluster, isolated tenants)
- Geo-replication is a first-class requirement
- Need independent storage scaling (long retention + fast reads)
- Need both queuing (shared subscription) and streaming in one system
- Tiered storage for cost-effective long retention

---

## Redis Streams

Redis Streams add a log-based data structure to Redis, enabling simple event streaming without deploying Kafka.

### Key Commands

```redis
-- Produce
XADD orders * user_id 123 product "Widget" total 29.99
-- Returns: "1704067200000-0" (auto-generated ID: timestamp-sequence)

-- Consume (simple read)
XREAD COUNT 10 BLOCK 5000 STREAMS orders 0
-- Reads up to 10 messages, blocks up to 5 seconds if empty

-- Consumer group (like Kafka consumer group)
XGROUP CREATE orders billing $ MKSTREAM
XREADGROUP GROUP billing consumer-1 COUNT 10 BLOCK 5000 STREAMS orders >
-- > means: only new messages (not previously delivered)

-- Acknowledge
XACK orders billing "1704067200000-0"

-- Check pending (unacked) messages
XPENDING orders billing - + 10

-- Claim stuck messages (consumer crash recovery)
XCLAIM orders billing consumer-2 60000 "1704067200000-0"
-- Claim if idle > 60 seconds
```

### When to Use Redis Streams

| Good For | Bad For |
| -------- | ------- |
| Simple event streaming (small scale) | High-throughput streaming (use Kafka) |
| You already use Redis | Long-term message retention |
| Real-time notifications | Complex routing (use RabbitMQ) |
| Activity feeds | Exactly-once processing |
| Task queues with visibility | Multi-datacenter replication |

---

## Comparison

| Feature | NATS Core | JetStream | Pulsar | Redis Streams |
| ------- | --------- | --------- | ------ | ------------- |
| **Delivery** | At-most-once | At-least-once | At-least-once / Effectively-once | At-least-once |
| **Persistence** | No | Yes (replicated) | Yes (BookKeeper) | Yes (Redis persistence) |
| **Ordering** | No | Per-stream | Per-partition | Per-stream |
| **Throughput** | Very high | High | Very high | Moderate |
| **Latency** | Microseconds | Milliseconds | Milliseconds | Microseconds |
| **Operations** | Minimal | Simple | Moderate (BookKeeper) | Simple (Redis) |
| **Multi-tenancy** | Accounts | Accounts | Built-in | N/A |
| **Geo-replication** | Leaf nodes, gateways | Streams across clusters | Built-in | Redis Cluster |
| **Best for** | Microservices, IoT | Simple persistent messaging | Enterprise multi-tenant | Simple streaming, existing Redis |

---

## Common Interview Questions

1. **When would you choose NATS over Kafka?** NATS for lightweight microservices communication where message persistence is not required (request-reply, event notification). JetStream when you want Kafka-like persistence with simpler operations. Kafka for enterprise-grade streaming, large ecosystem, stream processing.

2. **What is Pulsar's key architectural advantage?** Separating compute (brokers) and storage (BookKeeper). This allows independent scaling of each, unlike Kafka where brokers handle both. Adding storage capacity doesn't require rebalancing all data.

3. **How do Redis Streams compare to Kafka?** Redis Streams are simpler, lower latency, and require no additional infrastructure if you already use Redis. But Kafka offers higher throughput, longer retention, better durability, stream processing, and a larger ecosystem.

4. **What is NATS request-reply?** Built-in RPC pattern. Requester publishes to a subject with a reply-to inbox. Responder processes and replies to the inbox. NATS routes the response back. Multiple responders = automatic load balancing.

5. **When would you choose Pulsar over Kafka?** Multi-tenant environments, built-in geo-replication needs, need for both queuing and streaming in one system, or when you need independent storage scaling with tiered storage.
