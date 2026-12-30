# Database Patterns for Backend Engineers

This guide covers the architectural patterns that come up in system design interviews and production work: how to scale databases, keep them consistent, and evolve schemas safely.

---

## Table of Contents

1. [Connection Pooling](#connection-pooling)
2. [Read Replicas](#read-replicas)
3. [Sharding](#sharding)
4. [CQRS](#cqrs)
5. [Event Sourcing](#event-sourcing)
6. [Change Data Capture (CDC)](#change-data-capture-cdc)
7. [Database Migrations](#database-migrations)
8. [Common Interview Questions](#common-interview-questions)

---

## Connection Pooling

### The Problem

Opening a database connection is expensive (TCP handshake, TLS, authentication, memory allocation). Without pooling, every request creates and destroys a connection.

```
Without Pooling:
  Request 1 --> Open Connection --> Query --> Close Connection
  Request 2 --> Open Connection --> Query --> Close Connection
  Request 3 --> Open Connection --> Query --> Close Connection

With Pooling:
  Pool: [Conn1, Conn2, Conn3]
  Request 1 --> Borrow Conn1 --> Query --> Return Conn1
  Request 2 --> Borrow Conn2 --> Query --> Return Conn2
  Request 3 --> Borrow Conn1 --> Query --> Return Conn1  (reused!)
```

### Pool Sizing

**Formula (from HikariCP):**
```
connections = (core_count * 2) + effective_spindle_count

For SSD: spindle_count ≈ 0
Typical: 4 cores = (4 * 2) + 0 = 8 connections
```

**Key insight:** More connections ≠ better performance. Beyond the optimal point, context switching and lock contention degrade throughput. A pool of 10-20 connections often outperforms 100.

### Pooling Solutions

| Tool | Language | Notes |
| ---- | -------- | ----- |
| **PgBouncer** | Any (external) | Lightweight, production standard for PostgreSQL |
| **pgpool-II** | Any (external) | Pooling + load balancing + replication |
| **HikariCP** | Java | Fastest JVM pool |
| **node-postgres pool** | Node.js | Built-in pooling |
| **ProxySQL** | Any (external) | MySQL connection pooler + query routing |

---

## Read Replicas

### Architecture

```
+------------------+     Replication     +------------------+
| Primary          | ------------------> | Read Replica 1   |
| (reads + writes) |                     | (reads only)     |
+------------------+                     +------------------+
        |                                         ^
        |            Replication          +------------------+
        +------------------------------> | Read Replica 2   |
                                         | (reads only)     |
                                         +------------------+

Application Routes:
  Writes -> Primary
  Reads  -> Replicas (load balanced)
```

### Replication Lag

The time between a write on the primary and the same data appearing on the replica.

```
Timeline:
  t=0ms   User writes to primary
  t=1ms   Write committed on primary
  t=50ms  WAL record sent to replica
  t=55ms  Replica applies the write

  Replication lag = 55ms - 1ms = 54ms
```

### Read-After-Write Consistency

```
Problem:
  1. User updates profile (goes to primary)
  2. User refreshes page (reads from replica)
  3. Old data appears (replica hasn't caught up yet)

Solutions:
  1. Read from primary for recently-written data
  2. Track write timestamp, read from primary if within lag window
  3. Use session-sticky routing (same user -> same replica)
  4. Use synchronous replication (higher latency but consistent)
```

---

## Sharding

### Strategies

```
Horizontal Sharding (by rows):
  Shard 1: users A-M
  Shard 2: users N-Z

Vertical Sharding (by columns/tables):
  Shard 1: users table, auth table
  Shard 2: orders table, payments table

Directory-Based Sharding:
  Lookup table maps key -> shard
  Flexible but adds a hop
```

### Shard Key Selection

| Strategy | How | Pros | Cons |
| -------- | --- | ---- | ---- |
| **Hash-based** | `shard = hash(key) % N` | Even distribution | Cross-shard queries hard, resharding painful |
| **Range-based** | `shard = range(key)` | Range queries efficient | Hotspots on popular ranges |
| **Directory-based** | Lookup table | Flexible | Single point of failure, extra hop |
| **Geo-based** | By region | Data locality, compliance | Uneven load per region |

### Cross-Shard Queries

The hardest part of sharding. A query that touches multiple shards requires scatter-gather:

```
SELECT * FROM orders WHERE total > 100 ORDER BY created_at LIMIT 10;

Without sharding: single query
With sharding:
  1. Send query to all N shards
  2. Each shard returns its top 10
  3. Coordinator merges N × 10 results
  4. Return global top 10

This is why you should design your shard key to match your primary access patterns.
```

### Resharding

Adding or removing shards is operationally complex:

```
Before: 4 shards (hash % 4)
After:  8 shards (hash % 8)

Consistent hashing minimizes data movement:
  - Only ~1/N of keys need to move when adding a shard
  - Use virtual nodes for better distribution
```

---

## CQRS

Command Query Responsibility Segregation: separate the read model from the write model.

```
+-------------------+     Command      +-------------------+
| API / Application | --------------> | Write Model       |
|                   |                  | (normalized,      |
|                   |                  |  optimized for    |
|                   |                  |  writes)          |
|                   |                  +-------------------+
|                   |                          |
|                   |                    Events/CDC
|                   |                          |
|                   |                          v
|                   |     Query        +-------------------+
|                   | <-------------- | Read Model        |
+-------------------+                  | (denormalized,    |
                                       |  optimized for    |
                                       |  reads)           |
                                       +-------------------+
```

### When to Use CQRS

- Read and write patterns are very different
- Read model needs different schema/DB (e.g., Elasticsearch for search, Redis for leaderboards)
- Massive read-to-write ratio (100:1+)
- Complex domain logic on writes, simple reads

### When NOT to Use CQRS

- Simple CRUD applications
- Read and write models are similar
- Strong consistency is required (CQRS introduces eventual consistency)
- Small team (operational complexity not worth it)

---

## Event Sourcing

Instead of storing current state, store a sequence of events that led to the current state.

```
Traditional (state-based):
  Account { id: 1, balance: 150 }

Event Sourcing:
  Event 1: AccountCreated { id: 1, balance: 0 }
  Event 2: MoneyDeposited { id: 1, amount: 200 }
  Event 3: MoneyWithdrawn { id: 1, amount: 50 }

  Current state = replay all events = 0 + 200 - 50 = 150
```

### Benefits

- Complete audit trail (every change is recorded)
- Can rebuild state at any point in time (temporal queries)
- Natural fit for event-driven architectures
- Easy to add new read models (replay events into new projection)

### Challenges

- Event schema evolution (events are immutable)
- Replay performance (millions of events = slow rebuild)
- Snapshots needed for performance (save state periodically)
- Eventually consistent read models
- Complexity for simple CRUD

### Snapshot Pattern

```
Events: E1, E2, ..., E1000, [SNAPSHOT at E1000], E1001, E1002, ...

To rebuild state:
  1. Load most recent snapshot (state at E1000)
  2. Replay only E1001, E1002, ... (not all 1000+ events)
```

---

## Change Data Capture (CDC)

Capture row-level changes from a database and stream them to other systems.

```html preview title="Change Data Capture (CDC)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Change Data Capture (CDC)</title>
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
    <h1>Change Data Capture (CDC)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 440" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="08-database-patterns-0-0-title 08-database-patterns-0-0-desc">
        <title id="08-database-patterns-0-0-title">Change Data Capture (CDC)</title>
        <desc id="08-database-patterns-0-0-desc">Architecture diagram for Change Data Capture (CDC) illustrating relationships across PostgreSQL (Source of Truth), Apache Kafka (Event Stream), Elasticsearch (Search Index), Redis Cache (Cache Invalidation) and 1 related</desc>
        <defs>
          <pattern id="08-database-patterns-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="08-database-patterns-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="08-database-patterns-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="08-database-patterns-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="08-database-patterns-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#08-database-patterns-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 200,186 H 217 Q 220,186 220,183 V 183 Q 220,180 223,180 H 292" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#08-database-patterns-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 444,171 H 456 Q 464,171 464,163 V 90 Q 464,82 472,82 H 556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-database-patterns-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 444,192 H 480 V 196 H 556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-database-patterns-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 444,213 H 488 Q 496,213 496,221 V 282 Q 496,290 504,290 H 544" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-database-patterns-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 200,186 H 217 Q 220,186 220,183 V 183 Q 220,180 223,180 H 292"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: PostgreSQL">
          <rect class="dd-mask" x="48" y="152" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="48" y="152" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="56" y="158" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="70" y="167" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="124" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="124" y="207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Source of Truth)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Apache Kafka">
          <rect class="dd-mask" x="292" y="136" width="152" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="292" y="136" width="152" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="300" y="142" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="318" y="151" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="368" y="187" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Apache Kafka</text>
          <text class="dd-txt-muted" x="368" y="205" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Event Stream)</text>
          <text class="dd-wm-accent" x="436" y="226" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Elasticsearch, Redis Cache, Analytics Warehouse">
          <rect class="dd-mask" x="556" y="48" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="556" y="48" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="564" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="582" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="632" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Elasticsearch</text>
          <text class="dd-txt-muted" x="632" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Search Index)</text>
          <rect class="dd-mask" x="556" y="152" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="556" y="152" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="564" y="158" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="582" y="167" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="632" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Cache</text>
          <text class="dd-txt-muted" x="632" y="207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Cache Invalidation)</text>
          <rect class="dd-mask" x="544" y="256" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="544" y="256" width="176" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="552" y="262" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="570" y="271" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="632" y="293" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Analytics Warehouse</text>
          <text class="dd-txt-muted" x="632" y="311" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Snowflake / ClickHouse)</text>
        </g>
        <line class="dd-rule" x1="40" y1="388" x2="920" y2="388" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="404" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="416" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="424" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="416" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="424" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### How CDC Works

| Method | How | Pros | Cons |
| ------ | --- | ---- | ---- |
| **Log-based** (WAL/binlog) | Read database's replication log | No overhead on source DB, captures all changes | DB-specific, complex setup |
| **Trigger-based** | Database triggers write to change table | Works with any DB | Performance overhead, trigger complexity |
| **Polling** | Periodically query for changes | Simple | Misses deletes, high latency, load on source |
| **Timestamp-based** | Query WHERE updated_at > last_check | Simple | Misses deletes, clock skew issues |

### Debezium

The most popular CDC tool. Reads PostgreSQL WAL or MySQL binlog and streams changes to Kafka.

```json
// Debezium change event
{
  "op": "u",          // c=create, u=update, d=delete
  "before": { "id": 1, "name": "Alice", "email": "old@co.com" },
  "after":  { "id": 1, "name": "Alice", "email": "new@co.com" },
  "source": {
    "connector": "postgresql",
    "db": "mydb",
    "table": "users",
    "lsn": 12345678
  },
  "ts_ms": 1705312200000
}
```

### Transactional Outbox Pattern

Solves: "How do I atomically update the database AND publish an event?"

```
Problem:
  1. Update database (succeeds)
  2. Publish to Kafka (fails)
  Result: inconsistency

Solution (Outbox — Atomic Write Step):
  In the SAME local DB transaction:
    - UPDATE users SET email = 'new@co.com' WHERE id = 1;
    - INSERT INTO outbox (id, aggregate_id, event_type, payload) VALUES (...);

Relay Mechanism A — Log-Tailing CDC (Debezium Outbox Event Router):
  - Debezium tails PostgreSQL WAL / MySQL binlog for INSERTs on `outbox`
  - Streams each event to Kafka WITHOUT querying or updating outbox rows
  - Cleanup: either `DELETE` the outbox row right after `INSERT` in the same TX
    (WAL still records the INSERT!) or drop old time-partitioned outbox tables

Relay Mechanism B — Polling Publisher (when log-based CDC is unavailable):
  - Worker polls `SELECT ... FROM outbox WHERE published_at IS NULL FOR UPDATE SKIP LOCKED`
  - Publishes batch to Kafka, then `UPDATE`s `published_at = NOW()` (or `DELETE`s)
  - Consumers must be idempotent (duplicate delivery if worker crashes after Kafka ACK)
```

---

## Database Migrations

### The Expand-Contract Pattern

Safely change schemas in production without downtime:

```
Phase 1: EXPAND
  - Add new column (nullable or with default)
  - Deploy code that writes to BOTH old and new columns
  - Backfill new column

Phase 2: MIGRATE
  - Deploy code that reads from new column
  - Verify data consistency

Phase 3: CONTRACT
  - Remove old column
  - Remove dual-write code

Example: Renaming a column
  1. ADD new_name column (nullable)
  2. Deploy: write to both old_name and new_name
  3. Backfill: UPDATE SET new_name = old_name WHERE new_name IS NULL
  4. Deploy: read from new_name
  5. DROP old_name column
```

### Migration Best Practices

| Do | Don't |
| -- | ----- |
| Use expand-contract for breaking changes | Drop columns in one step |
| Add columns as nullable or with defaults | Add NOT NULL column without default |
| Create indexes concurrently | Lock table with regular CREATE INDEX |
| Run migrations in transactions (if supported) | Mix DDL and DML in one migration |
| Test migrations on production-size data | Assume dev data reflects production |
| Have a rollback plan | Deploy without rollback path |

### Tools

| Tool | Language | Notes |
| ---- | -------- | ----- |
| **Flyway** | Java | Version-based, SQL or Java migrations |
| **Liquibase** | Java | XML/YAML/JSON/SQL changeset format |
| **Alembic** | Python | SQLAlchemy-based |
| **golang-migrate** | Go | SQL-based, multiple DB support |
| **Prisma Migrate** | Node.js | Schema-first, generates SQL |
| **pg_dump / pg_restore** | Any | PostgreSQL native backup/restore |

---

## Common Interview Questions

1. **How do you handle database connection pooling?** Use an external pooler (PgBouncer for PostgreSQL, ProxySQL for MySQL) or application-level pool (HikariCP for Java). Pool size should be small (formula: cores * 2). Transaction-mode pooling is most efficient.

2. **How do you scale a database that is hitting its limits?** First: optimize queries, add indexes, connection pooling. Then: add read replicas for read scaling. Then: vertical scaling (bigger machine). Finally: horizontal sharding for write scaling. Each step adds complexity.

3. **Explain the transactional outbox pattern.** Write the event to an outbox table in the same database transaction as the business change. A CDC tool (Debezium) reads the outbox and publishes to Kafka. This guarantees atomicity between DB write and event publication.

4. **How do you do zero-downtime database migrations?** Use expand-contract pattern. Never remove columns directly. Add new column (nullable), dual-write, backfill, switch reads, then remove old column. Create indexes concurrently.

5. **What is CQRS and when would you use it?** Separate read and write models. Use when read/write patterns differ significantly, when you need different databases for different access patterns, or when read-to-write ratio is very high.

6. **How does CDC work?** Log-based CDC reads the database's replication log (WAL/binlog) and streams changes to a message broker. No impact on source database performance. Debezium is the most popular tool.

7. **What is the hot partition problem in sharding?** When one shard key value receives disproportionate traffic (celebrity user, popular product). Solutions: add random suffix (write sharding), use composite shard key, or use consistent hashing with virtual nodes.

8. **Explain event sourcing vs traditional CRUD.** CRUD stores current state (UPDATE overwrites). Event sourcing stores the sequence of events that produced the state. Benefits: complete audit trail, temporal queries, replay into new projections. Cost: complexity, eventual consistency, schema evolution.
