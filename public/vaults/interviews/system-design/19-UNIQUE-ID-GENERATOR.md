# Design a Unique ID Generator (Snowflake / ULID)

A unique ID generator produces identifiers that are globally unique, often time-sortable, and
suitable for distributed systems where no single node can coordinate assignment. Systems like
Twitter's Snowflake, Discord's IDs, and MongoDB's ObjectIDs are real-world examples. This is
one of the most nuanced system design problems because correctness guarantees (uniqueness,
monotonicity, clock safety) interact deeply with distributed systems concerns.

---

## Table of Contents

1. [Requirements Clarification](#1-requirements-clarification)
2. [API Design](#2-api-design)
3. [Data Model](#3-data-model)
4. [High-Level Architecture](#4-high-level-architecture)
5. [ID Generation Schemes](#5-id-generation-schemes)
6. [Twitter Snowflake Deep Dive](#6-twitter-snowflake-deep-dive)
7. [UUID Deep Dive](#7-uuid-deep-dive)
8. [ULID and TSID](#8-ulid-and-tsid)
9. [Clock Synchronization and Drift](#9-clock-synchronization-and-drift)
10. [Worker ID Assignment](#10-worker-id-assignment)
11. [Database Auto-Increment and Ticket Servers](#11-database-auto-increment-and-ticket-servers)
12. [Monotonicity and K-Sortability](#12-monotonicity-and-k-sortability)
13. [Collision Probability Math](#13-collision-probability-math)
14. [Scaling Strategy](#14-scaling-strategy)
15. [Trade-offs and Alternatives](#15-trade-offs-and-alternatives)
16. [Common Interview Follow-ups](#16-common-interview-follow-ups)

---

## 1. Requirements Clarification

### 1.1 Functional Requirements

| #   | Requirement         | Details                                                             |
| --- | ------------------- | ------------------------------------------------------------------- |
| F1  | Generate unique IDs | Each generated ID must be globally unique across all nodes          |
| F2  | Time-ordered        | IDs generated later should sort after earlier IDs (k-sortable)      |
| F3  | Numeric             | IDs should fit in a 64-bit integer (compatible with most databases) |
| F4  | High throughput     | Support generating IDs at very high rates per node                  |
| F5  | Low latency         | Generation must be near-instantaneous, no network round-trips       |
| F6  | Decentralized       | No central coordination required at ID generation time              |
| F7  | Embeddable metadata | Extract datacenter, machine, and timestamp from the ID itself       |

### 1.2 Non-Functional Requirements

| #   | Requirement  | Target                                               |
| --- | ------------ | ---------------------------------------------------- |
| NF1 | Throughput   | 100,000+ IDs/second per node                         |
| NF2 | Latency      | p99 < 1 ms for ID generation                         |
| NF3 | Uniqueness   | Zero collisions guaranteed under normal operation    |
| NF4 | Ordering     | Time-sortable (k-sorted) across the cluster          |
| NF5 | Availability | 99.999% (< 5 min downtime/year)                      |
| NF6 | Clock safety | Handle NTP clock drift and backward jumps gracefully |
| NF7 | Compactness  | IDs must fit in 64 bits (long/int64)                 |

### 1.3 Scale Estimation

**Assumptions:**

```
Peak ID generation rate     : 100,000 IDs/sec across the fleet
Number of datacenters       : 4 (us-east, us-west, eu-west, ap-southeast)
Machines per datacenter     : 8 generator nodes
Total generator nodes       : 4 * 8 = 32 nodes
IDs per node per second     : 100,000 / 32 = ~3,125 IDs/sec
IDs per node per ms         : ~3 IDs/ms (well within 12-bit sequence = 4,096/ms)

Bit space exhaustion:
  Snowflake timestamp bits  : 41 bits
  Epoch offset (2010-01-01) : custom epoch
  Max timestamp value       : 2^41 ms = 2,199,023,255,552 ms = ~69.7 years
  Exhaustion year           : 2010 + 69.7 = ~2079

64-bit space (unsigned):
  Max IDs total             : 2^63 - 1 = 9,223,372,036,854,775,807
  At 100K IDs/sec           : 9.2 * 10^18 / 100,000 = 2.9 billion seconds
  That is                   : ~92 years of continuous generation at peak rate
```

**Back-of-Envelope Summary:**

```
+----------------------------------+---------------------+
| Metric                           | Value               |
+----------------------------------+---------------------+
| Peak generation rate             | 100,000 IDs/sec     |
| Per-node peak rate               | 3,125 IDs/sec       |
| Sequence space per ms per node   | 4,096 (12 bits)     |
| Max nodes in Snowflake layout    | 1,024 (10 bits)     |
| Max IDs per ms (all nodes)       | 1,024 * 4,096 = 4M  |
| Timestamp lifespan               | ~69.7 years         |
| ID size                          | 64 bits (8 bytes)   |
+----------------------------------+---------------------+
```

---

## 2. API Design

The ID generator exposes a simple HTTP interface for services that cannot embed the library
directly. High-performance services embed the generator as a library to avoid network overhead.

### 2.1 Generate a Single ID

```
GET /api/v1/id
Authorization: Bearer <service-token>

Response: 200 OK
{
  "id": "1541815603606036480",
  "id_hex": "0x1563A9FE38E40500",
  "timestamp_ms": 1709290800123,
  "datacenter_id": 2,
  "machine_id": 5,
  "sequence": 0,
  "generated_at": "2026-03-01T12:00:00.123Z"
}
```

### 2.2 Generate a Batch of IDs

```
POST /api/v1/ids/batch
Content-Type: application/json
Authorization: Bearer <service-token>

Request Body:
{
  "count": 100,
  "type": "snowflake"
}

Response: 200 OK
{
  "ids": [
    "1541815603606036480",
    "1541815603606036481",
    "1541815603606036482",
    ...
  ],
  "count": 100,
  "generated_at": "2026-03-01T12:00:00.123Z",
  "generator_node": "idgen-dc2-m5"
}
```

### 2.3 Decode an ID (Introspection)

```
GET /api/v1/id/decode/{id}
Authorization: Bearer <service-token>

Response: 200 OK
{
  "id": "1541815603606036480",
  "components": {
    "sign_bit": 0,
    "timestamp_ms": 1709290800123,
    "timestamp_offset_ms": 1247816400123,
    "datacenter_id": 2,
    "machine_id": 5,
    "sequence": 0
  },
  "human_readable": {
    "generated_at": "2026-03-01T12:00:00.123Z",
    "datacenter": "us-east-2",
    "machine": "idgen-dc2-m5",
    "ids_in_same_ms": 1
  }
}
```

### 2.4 Health and Node Info

```
GET /api/v1/health
Authorization: Bearer <service-token>

Response: 200 OK
{
  "status": "healthy",
  "node_id": 45,
  "datacenter_id": 2,
  "machine_id": 5,
  "current_timestamp_ms": 1709290800123,
  "sequence": 37,
  "ids_generated_total": 4827391024,
  "ids_generated_last_sec": 8241,
  "clock_last_synced": "2026-03-01T11:59:00.000Z",
  "ntp_offset_ms": 0.3
}
```

---

## 3. Data Model

### 3.1 Generator Node Registry

Tracks all registered generator nodes and their assigned worker IDs.

```sql
CREATE TABLE id_generator_nodes (
    node_id         INT         PRIMARY KEY,          -- Composite: (datacenter_id << 5) | machine_id
    datacenter_id   SMALLINT    NOT NULL,              -- 0-31 (5 bits)
    machine_id      SMALLINT    NOT NULL,              -- 0-31 (5 bits)
    hostname        VARCHAR(255) NOT NULL,
    ip_address      VARCHAR(45) NOT NULL,
    registered_at   TIMESTAMP   NOT NULL DEFAULT NOW(),
    last_heartbeat  TIMESTAMP   NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'active', -- active | retired | failed
    lease_expires   TIMESTAMP,                         -- For lease-based assignment
    UNIQUE (datacenter_id, machine_id)
);
```

### 3.2 ID Generation Audit Log (Optional)

For debugging and incident investigation; not written in the hot path.

```sql
CREATE TABLE id_generation_events (
    event_id        BIGINT      PRIMARY KEY,
    node_id         INT         NOT NULL,
    generated_id    BIGINT      NOT NULL,
    generated_at_ms BIGINT      NOT NULL,             -- Unix milliseconds
    sequence        INT         NOT NULL,
    batch_size      INT         NOT NULL DEFAULT 1,
    client_service  VARCHAR(255),
    logged_at       TIMESTAMP   NOT NULL DEFAULT NOW()
);

-- Partition by day for retention management
-- Index for lookup by generated_id
CREATE INDEX idx_generated_id ON id_generation_events(generated_id);
```

### 3.3 In-Memory Generator State

The per-node in-memory state maintained by each generator process.

```
+-------------------------------+
| Generator Node State          |
+-------------------------------+
| datacenter_id  : uint8        | -- 5 bits, 0-31
| machine_id     : uint8        | -- 5 bits, 0-31
| last_timestamp : int64        | -- Unix ms of last generated ID
| sequence       : int32        | -- 12 bits, 0-4095
| mutex          : sync.Mutex   | -- Ensures atomicity
+-------------------------------+
```

### 3.4 ZooKeeper / etcd Lease Node Schema

```
/id-generator/
  workers/
    dc1/
      machine-0  -> { "hostname": "idgen-01", "ip": "10.0.1.1", "expires": 1709290860000 }
      machine-1  -> { "hostname": "idgen-02", "ip": "10.0.1.2", "expires": 1709290860000 }
    dc2/
      machine-0  -> { "hostname": "idgen-11", "ip": "10.0.2.1", "expires": 1709290860000 }
  config/
    epoch        -> 1262304000000    -- Custom epoch: 2010-01-01T00:00:00Z in ms
    max_sequence -> 4095
    version      -> "2.1.0"
```

---

## 4. High-Level Architecture

### 4.1 Library-Embedded Generation (Recommended)

```html preview title="1 Library-Embedded Generation (Recommended)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 Library-Embedded Generation (Recommended)</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>1 Library-Embedded Generation (Recommended)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="19-unique-id-generator-0-0-title 19-unique-id-generator-0-0-desc">
        <title id="19-unique-id-generator-0-0-title">1 Library-Embedded Generation (Recommended)</title>
        <desc id="19-unique-id-generator-0-0-desc">Architecture diagram for 4.1 Library-Embedded Generation (Recommended) illustrating relationships across Order Service [Snowflake Lib, node_id=5], User Service [Snowflake Lib, node_id=6], Feed Service [Snowflake Lib, nod</desc>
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
        <rect class="dd-zone" x="136" y="48" width="688" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="148" y="52" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="196" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CLIENT SERVICES</text>
        <path class="dd-line-accent" d="M 215,144 V 172 Q 215,180 223,180 H 281 Q 289,180 289,188 V 328" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#19-unique-id-generator-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 273,144 V 188 Q 273,196 281,196 H 283 a 6,6 0 0,1 12,0 H 551 Q 559,196 559,204 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 451,144 V 204 Q 451,212 443,212 H 348 Q 340,212 340,220 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 509,144 V 220 Q 509,228 517,228 H 553 a 6,6 0 0,1 12,0 H 604 Q 612,228 612,236 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 687,144 V 236 Q 687,244 679,244 H 618 a 6,6 0 0,0 -12,0 H 565 a 6,6 0 0,0 -12,0 H 399 Q 391,244 391,252 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 745,144 V 252 Q 745,260 737,260 H 673 Q 665,260 665,268 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 215,144 V 172 Q 215,180 223,180 H 281 Q 289,180 289,188 V 328"/>
        <rect class="dd-mask" x="297" y="248" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="347" y="257" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COORDINATOR FOR…</text>
        <rect class="dd-mask" x="366" y="177" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="416" y="186" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COORDINATOR FOR…</text>
        <rect class="dd-mask" x="348" y="264" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="398" y="273" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COORDINATOR FOR…</text>
        <rect class="dd-mask" x="510" y="209" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="560" y="218" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COORDINATOR FOR…</text>
        <rect class="dd-mask" x="489" y="225" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="539" y="234" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COORDINATOR FOR…</text>
        <rect class="dd-mask" x="753" y="196" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="803" y="205" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COORDINATOR FOR…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Order Service, User Service, Feed Service">
          <rect class="dd-mask" x="152" y="76" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="152" y="76" width="184" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="160" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="178" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="244" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Service</text>
          <text class="dd-txt-muted" x="244" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[Snowflake Lib, node_id=5]</text>
          <rect class="dd-mask" x="388" y="76" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="388" y="76" width="184" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="396" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="414" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User Service</text>
          <text class="dd-txt-muted" x="480" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[Snowflake Lib, node_id=6]</text>
          <rect class="dd-mask" x="624" y="76" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="624" y="76" width="184" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="632" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="650" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="716" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Feed Service</text>
          <text class="dd-txt-muted" x="716" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">[Snowflake Lib, node_id=7]</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: ZooKeeper Cluster, etcd Cluster (alternative)">
          <rect class="dd-mask" x="232" y="328" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="232" y="328" width="216" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="240" y="334" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="256" y="343" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="340" y="365" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZooKeeper Cluster</text>
          <text class="dd-txt-muted" x="340" y="383" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">/id-gen/workers/dc1/machine-0..1</text>
          <text class="dd-wm-accent" x="440" y="390" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="500" y="328" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="500" y="328" width="224" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="508" y="334" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="522" y="343" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="612" y="365" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">etcd Cluster (alternative)</text>
          <text class="dd-txt-muted" x="612" y="383" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">/id-gen/workers/dc2/machine-0..1</text>
        </g>
        <line class="dd-rule" x1="40" y1="428" x2="920" y2="428" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="444" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="456" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="464" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="456" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="464" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 4.2 Centralized Generator Service (Fallback / HTTP API)

```html preview title="2 Centralized Generator Service (Fallback / HTTP API)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 Centralized Generator Service (Fallback / HTTP API)</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>2 Centralized Generator Service (Fallback / HTTP API)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 672" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="19-unique-id-generator-1-1-title 19-unique-id-generator-1-1-desc">
        <title id="19-unique-id-generator-1-1-title">2 Centralized Generator Service (Fallback / HTTP API)</title>
        <desc id="19-unique-id-generator-1-1-desc">Architecture diagram for 4.2 Centralized Generator Service (Fallback / HTTP API) illustrating relationships across Service A (cannot embed library), Service B (mobile app backend), Service C (lambda func), Load Balancer </desc>
        <defs>
          <pattern id="19-unique-id-generator-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="19-unique-id-generator-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="19-unique-id-generator-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="19-unique-id-generator-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="19-unique-id-generator-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#19-unique-id-generator-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 288,116 V 128 Q 288,136 296,136 H 422 Q 430,136 430,144 V 212" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#19-unique-id-generator-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 484,116 V 149 Q 484,152 481,152 H 481 Q 478,152 478,155 V 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 676,116 V 160 Q 676,168 668,168 H 534 Q 526,168 526,176 V 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 446,276 V 288 Q 446,296 438,296 H 356 Q 348,296 348,304 V 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 510,276 V 304 Q 510,312 518,312 H 604 Q 612,312 612,320 V 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 352,440 V 452 Q 352,460 360,460 H 447 Q 455,460 455,468 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 616,440 V 468 Q 616,476 608,476 H 513 Q 505,476 505,484 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 288,116 V 128 Q 288,136 296,136 H 422 Q 430,136 430,144 V 212"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Service A, Service B, Service C">
          <rect class="dd-mask" x="208" y="48" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="208" y="48" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="216" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="230" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="288" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service A</text>
          <text class="dd-txt-muted" x="288" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(cannot embed library)</text>
          <rect class="dd-mask" x="408" y="48" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="408" y="48" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="416" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="432" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="484" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service B</text>
          <text class="dd-txt-muted" x="484" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(mobile app backend)</text>
          <rect class="dd-mask" x="600" y="48" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="600" y="48" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="608" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="622" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="676" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service C</text>
          <text class="dd-txt-muted" x="676" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(lambda func)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Load Balancer (L4 / L7)">
          <rect class="dd-mask" x="376" y="212" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="376" y="212" width="204" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="384" y="218" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="400" y="227" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="478" y="255" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer (L4 / L7)</text>
          <text class="dd-wm-accent" x="572" y="270" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: ID Generator Node A, ID Generator Node B">
          <rect class="dd-mask" x="236" y="356" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="236" y="356" width="224" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="244" y="362" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="262" y="371" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="348" y="395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ID Generator Node A</text>
          <text class="dd-txt-muted" x="348" y="413" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">dc=1, machine=0 · [Snowflake Lib]</text>
          <text class="dd-txt-muted" x="348" y="426" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">last_ts, sequence=42</text>
          <rect class="dd-mask" x="500" y="356" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="500" y="356" width="224" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="508" y="362" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="526" y="371" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="612" y="395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ID Generator Node B</text>
          <text class="dd-txt-muted" x="612" y="413" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">dc=1, machine=1 · [Snowflake Lib]</text>
          <text class="dd-txt-muted" x="612" y="426" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">last_ts, sequence=7</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: ZooKeeper">
          <rect class="dd-mask" x="400" y="520" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="520" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="526" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="424" y="535" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="480" y="557" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZooKeeper</text>
          <text class="dd-txt-muted" x="480" y="575" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Worker ID Assignment)</text>
        </g>
        <line class="dd-rule" x1="40" y1="620" x2="920" y2="620" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="636" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="648" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="648" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="265" y="648" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="648" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="656" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### 4.3 Multi-Datacenter Deployment

```html preview title="3 Multi-Datacenter Deployment"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>3 Multi-Datacenter Deployment</title>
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
      max-width: 1260px;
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
    svg { display: block; width: 100%; min-width: 1260px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>3 Multi-Datacenter Deployment</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1260 444" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="19-unique-id-generator-2-2-title 19-unique-id-generator-2-2-desc">
        <title id="19-unique-id-generator-2-2-title">3 Multi-Datacenter Deployment</title>
        <desc id="19-unique-id-generator-2-2-desc">Architecture diagram for 4.3 Multi-Datacenter Deployment illustrating relationships across IDGen M0 (dc=0 m=0) | IDGen M1 (dc=0 m=1), ZooKeeper (dc0-zk), IDGen M0 (dc=1 m=0) | IDGen M1 (dc=1 m=1), ZooKeeper (dc1-zk) and </desc>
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
        <rect class="dd-zone" x="72" y="48" width="1116" height="328" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="128" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="148" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">GLOBAL ID GENERATION…</text>
        <path class="dd-line-accent" d="M 204,144 V 172 Q 204,180 212,180 H 292 Q 300,180 300,188 V 296" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#19-unique-id-generator-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 488,144 V 188 Q 488,196 496,196 H 512 Q 520,196 520,204 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 772,144 V 204 Q 772,212 764,212 H 748 Q 740,212 740,220 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 1056,144 V 220 Q 1056,228 1048,228 H 968 Q 960,228 960,236 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 204,144 V 172 Q 204,180 212,180 H 292 Q 300,180 300,188 V 296"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: IDGen M0 (dc=0 m=0) | IDGen M1 (dc=0 m=1), IDGen M0 (dc=1 m=0) | IDGen ">
          <rect class="dd-mask" x="88" y="76" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="76" width="232" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="204" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IDGen M0 (dc=0 m=0) | IDGen</text>
          <text class="dd-txt-ink" x="204" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">M1 (dc=0 m=1)</text>
          <text class="dd-wm-accent" x="312" y="138" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="372" y="76" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="76" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IDGen M0 (dc=1 m=0) | IDGen</text>
          <text class="dd-txt-ink" x="488" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">M1 (dc=1 m=1)</text>
          <rect class="dd-mask" x="656" y="76" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="76" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="772" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IDGen M0 (dc=2 m=0) | IDGen</text>
          <text class="dd-txt-ink" x="772" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">M1 (dc=2 m=1)</text>
          <rect class="dd-mask" x="940" y="76" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="940" y="76" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="948" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="962" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1056" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IDGen M0 (dc=3 m=0) | IDGen</text>
          <text class="dd-txt-ink" x="1056" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">M1 (dc=3 m=1)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: ZooKeeper (dc0-zk), ZooKeeper (dc1-zk), ZooKeeper (dc2-zk)">
          <rect class="dd-mask" x="216" y="296" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="216" y="296" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="224" y="302" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="238" y="311" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="300" y="339" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZooKeeper (dc0-zk)</text>
          <rect class="dd-mask" x="436" y="296" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="436" y="296" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="444" y="302" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="458" y="311" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="520" y="339" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZooKeeper (dc1-zk)</text>
          <rect class="dd-mask" x="656" y="296" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="296" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="302" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="311" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="740" y="339" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZooKeeper (dc2-zk)</text>
          <rect class="dd-mask" x="876" y="296" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="876" y="296" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="884" y="302" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="898" y="311" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="960" y="339" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZooKeeper (dc3-zk)</text>
        </g>
        <line class="dd-rule" x1="40" y1="392" x2="1220" y2="392" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="408" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="420" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="428" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="420" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="428" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

## 5. ID Generation Schemes

### 5.1 Scheme Comparison Table

| Scheme                 | Size    | Format     | Time-Ordered    | Globally Unique     | Coordination          | DB Performance        |
| ---------------------- | ------- | ---------- | --------------- | ------------------- | --------------------- | --------------------- |
| DB Auto-Increment      | 64-bit  | Integer    | Yes (per shard) | No (multi-shard)    | Required              | Excellent             |
| UUID v4                | 128-bit | Hex string | No              | Yes (probabilistic) | None                  | Poor (random inserts) |
| UUID v7                | 128-bit | Hex string | Yes             | Yes (probabilistic) | None                  | Good                  |
| Ticket Server (Flickr) | 64-bit  | Integer    | Partial         | Yes                 | Required (central DB) | Good                  |
| Twitter Snowflake      | 64-bit  | Integer    | Yes (k-sorted)  | Yes (guaranteed)    | Startup only          | Excellent             |
| ULID                   | 128-bit | Base32     | Yes (k-sorted)  | Yes (probabilistic) | None                  | Good                  |
| TSID                   | 64-bit  | Integer    | Yes (k-sorted)  | Yes (guaranteed)    | Startup only          | Excellent             |
| MongoDB ObjectID       | 96-bit  | Hex string | Yes             | Yes (probabilistic) | None                  | Good                  |

### 5.2 Decision Matrix for Interview

```html preview title="2 Decision Matrix for Interview"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 Decision Matrix for Interview</title>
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
      max-width: 1016px;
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
    svg { display: block; width: 100%; min-width: 1016px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>2 Decision Matrix for Interview</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1016 528" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="19-unique-id-generator-3-3-title 19-unique-id-generator-3-3-desc">
        <title id="19-unique-id-generator-3-3-title">2 Decision Matrix for Interview</title>
        <desc id="19-unique-id-generator-3-3-desc">Architecture diagram for 5.2 Decision Matrix for Interview illustrating relationships across Are IDs required to fit in 64 bits?, Is global uniqueness guaranteed required?, Twitter Snowflake or TSID, Database Auto-Increm</desc>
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
        <path class="dd-line-accent" d="M 481,108 V 120 Q 481,128 473,128 H 418 Q 410,128 410,136 V 188" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#19-unique-id-generator-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 382,256 V 268 Q 382,276 374,276 H 180 Q 172,276 172,284 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 438,256 V 284 Q 438,292 430,292 H 430 Q 422,292 422,300 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 535,108 V 136 Q 535,144 543,144 H 608 Q 616,144 616,152 V 188" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 593,256 V 300 Q 593,308 601,308 H 628 Q 636,308 636,316 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 639,256 V 316 Q 639,324 647,324 H 842 Q 850,324 850,332 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-unique-id-generator-3-3-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 481,108 V 120 Q 481,128 473,128 H 418 Q 410,128 410,136 V 188"/>
        <rect class="dd-mask" x="430" y="135" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="446" y="144" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="261" y="257" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="277" y="266" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="430" y="324" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="442" y="333" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="564" y="125" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="576" y="134" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="644" y="336" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="660" y="345" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="732" y="305" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="744" y="314" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Are IDs required to">
          <rect class="dd-mask" x="420" y="48" width="176" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="420" y="48" width="176" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="508" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Are IDs required to</text>
          <text class="dd-txt-muted" x="508" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">fit in 64 bits?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Is global uniqueness, Is time-ordering">
          <rect class="dd-mask" x="320" y="188" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="320" y="188" width="180" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="328" y="194" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="348" y="203" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="410" y="225" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is global uniqueness</text>
          <text class="dd-txt-muted" x="410" y="243" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">guaranteed required?</text>
          <rect class="dd-mask" x="540" y="188" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="540" y="188" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="548" y="194" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="568" y="203" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="616" y="225" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is time-ordering</text>
          <text class="dd-txt-muted" x="616" y="243" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">required?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Twitter Snowflake or TSID, Database Auto-Increment (single shard), ULID">
          <rect class="dd-mask" x="64" y="376" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="64" y="376" width="216" height="56" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="172" y="408" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Twitter Snowflake or TSID</text>
          <rect class="dd-mask" x="320" y="368" width="204" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="320" y="368" width="204" height="76" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="422" y="395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Database Auto-Increment</text>
          <text class="dd-txt-ink" x="422" y="410" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(single shard)</text>
          <text class="dd-txt-muted" x="422" y="428" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or Ticket Server (multi-shard)</text>
          <rect class="dd-mask" x="564" y="376" width="144" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="564" y="376" width="144" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="636" y="408" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ULID or UUID v7</text>
          <rect class="dd-mask" x="748" y="376" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="748" y="376" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="850" y="401" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">UUID v4 (simplest, zero</text>
          <text class="dd-txt-ink" x="850" y="416" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">coordination)</text>
        </g>
        <line class="dd-rule" x1="40" y1="476" x2="976" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="492" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="504" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="504" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="504" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="512" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

---

## 6. Twitter Snowflake Deep Dive

### 6.1 Bit Layout (64-bit Integer)

```
 63      62                  22           17          12          0
  +-------+------------------+------------+-----------+-----------+
  |  Sign |    Timestamp     | Datacenter |  Machine  | Sequence  |
  |  bit  |    (41 bits)     |  (5 bits)  |  (5 bits) | (12 bits) |
  +-------+------------------+------------+-----------+-----------+
     1 bit      41 bits          5 bits      5 bits     12 bits
                                  |               |          |
                         0-31 DCs (32)     0-31 machines  0-4095 per ms
```

**Bit field details:**

```
+-------------+--------+--------------------------------------------------+
| Field       | Bits   | Description                                      |
+-------------+--------+--------------------------------------------------+
| Sign        | 1      | Always 0 (ensures positive signed 64-bit int)    |
| Timestamp   | 41     | Milliseconds since custom epoch (2010-01-01)     |
|             |        | Max: 2^41 ms = 69.7 years                        |
| Datacenter  | 5      | 0-31, identifies the datacenter (32 total)       |
| Machine     | 5      | 0-31, identifies the node within datacenter      |
| Sequence    | 12     | 0-4095, monotonic counter within same millisecond |
+-------------+--------+--------------------------------------------------+

Combined worker bits: 5 + 5 = 10 bits = 1,024 unique nodes total
Sequence per ms:      12 bits = 4,096 IDs per node per millisecond
Peak per node:        4,096,000 IDs/second (theoretical max)
```

### 6.2 Bit Manipulation

```
Custom Epoch (ms since 2010-01-01T00:00:00Z):
  EPOCH = 1262304000000

To generate an ID:
  timestamp_offset = current_time_ms - EPOCH
  id = (timestamp_offset << 22) | (datacenter_id << 17) | (machine_id << 12) | sequence

To extract fields from an ID:
  timestamp_offset = id >> 22
  current_time_ms  = timestamp_offset + EPOCH
  datacenter_id    = (id >> 17) & 0x1F      -- mask 5 bits
  machine_id       = (id >> 12) & 0x1F      -- mask 5 bits
  sequence         = id & 0xFFF             -- mask 12 bits
```

### 6.3 Reference Implementation (Go)

```go
package snowflake

import (
    "errors"
    "sync"
    "time"
)

const (
    epoch         = int64(1262304000000) // 2010-01-01T00:00:00Z in ms
    sequenceBits  = 12
    machineBits   = 5
    datacenterBits= 5
    maxSequence   = -1 ^ (-1 << sequenceBits)   // 4095
    maxMachineID  = -1 ^ (-1 << machineBits)    // 31
    maxDatacenterID = -1 ^ (-1 << datacenterBits) // 31
    machineShift  = sequenceBits                 // 12
    datacenterShift = sequenceBits + machineBits // 17
    timestampShift = datacenterShift + datacenterBits // 22
)

type Generator struct {
    mu           sync.Mutex
    lastTimestamp int64
    sequence     int64
    datacenterID int64
    machineID    int64
}

func NewGenerator(datacenterID, machineID int64) (*Generator, error) {
    if datacenterID < 0 || datacenterID > maxDatacenterID {
        return nil, errors.New("datacenter ID out of range")
    }
    if machineID < 0 || machineID > maxMachineID {
        return nil, errors.New("machine ID out of range")
    }
    return &Generator{
        datacenterID:  datacenterID,
        machineID:     machineID,
        lastTimestamp: -1,
        sequence:      0,
    }, nil
}

func (g *Generator) NextID() (int64, error) {
    g.mu.Lock()
    defer g.mu.Unlock()

    now := currentMillis()

    if now < g.lastTimestamp {
        // Clock moved backward — refuse to generate to avoid duplicates
        drift := g.lastTimestamp - now
        if drift <= 5 {
            // Small drift: wait for clock to catch up
            time.Sleep(time.Duration(drift+1) * time.Millisecond)
            now = currentMillis()
        } else {
            // Large drift: hard error — operator intervention required
            return 0, fmt.Errorf("clock moved backward by %d ms", drift)
        }
    }

    if now == g.lastTimestamp {
        // Same millisecond: increment sequence
        g.sequence = (g.sequence + 1) & maxSequence
        if g.sequence == 0 {
            // Sequence exhausted: wait for next millisecond
            now = g.waitNextMillis(now)
        }
    } else {
        // New millisecond: reset sequence
        g.sequence = 0
    }

    g.lastTimestamp = now

    id := ((now - epoch) << timestampShift) |
          (g.datacenterID << datacenterShift) |
          (g.machineID << machineShift) |
          g.sequence

    return id, nil
}

func (g *Generator) waitNextMillis(lastTs int64) int64 {
    ts := currentMillis()
    for ts <= lastTs {
        ts = currentMillis()
    }
    return ts
}

func currentMillis() int64 {
    return time.Now().UnixNano() / int64(time.Millisecond)
}
```

### 6.4 Sequence Exhaustion Within a Millisecond

```
Timeline within a single millisecond (t = 1709290800123):

ms=1709290800123, seq=0    -> ID: ...123_00_05_0000
ms=1709290800123, seq=1    -> ID: ...123_00_05_0001
ms=1709290800123, seq=2    -> ID: ...123_00_05_0002
...
ms=1709290800123, seq=4094 -> ID: ...123_00_05_4094
ms=1709290800123, seq=4095 -> ID: ...123_00_05_4095  <-- sequence maxed
ms=1709290800123, seq=?    -> WAIT for next millisecond (busy spin)

ms=1709290800124, seq=0    -> ID: ...124_00_05_0000  <-- new ms, reset
ms=1709290800124, seq=1    -> ID: ...124_00_05_0001

Maximum per-node throughput:
  4,096 IDs/ms = 4,096,000 IDs/second (theoretical)
  Practical limit: ~500,000-1,000,000 IDs/sec (system call overhead)
```

---

## 7. UUID Deep Dive

### 7.1 UUID Versions Comparison

| Version | Format         | Timestamp         | Randomness | Time-Ordered | Use Case                     |
| ------- | -------------- | ----------------- | ---------- | ------------ | ---------------------------- |
| v1      | time-based     | 100ns since 1582  | 48-bit MAC | Yes          | Legacy systems               |
| v3      | name-based     | None              | MD5 hash   | No           | Deterministic namespaced IDs |
| v4      | random         | None              | 122 bits   | No           | General purpose, stateless   |
| v5      | name-based     | None              | SHA-1 hash | No           | Deterministic namespaced IDs |
| v6      | reordered v1   | 100ns (reordered) | 48-bit MAC | Yes          | Improved v1                  |
| v7      | Unix timestamp | Unix ms epoch     | 74 bits    | Yes          | Modern, DB-friendly          |

### 7.2 UUID Structure

```
UUID v4 (random):
+----8---+-4--+-4--+-4--+----12----+
|xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx|
+--------+----+----+----+------------+
         |    |    |    |
         |    |    |    +-- 48 bits random
         |    |    +------- 4-bit variant (8,9,a,b)
         |    +------------ 4-bit version (4)
         +----------------- 48 bits random

Total random bits: 122 bits (4 version + 2 variant bits are fixed)
Collision probability: Birthday problem at n=2^61 = 2.3 quintillion IDs

UUID v7 (Unix timestamp + random):
+----8---+-4--+-4--+-4--+----12----+
|tttttttt-tttt-7xxx-yxxx-xxxxxxxxxxxx|
+--------+----+----+----+------------+
         |    |    |    |
         |    |    |    +-- 48 bits random
         |    |    +------- 4-bit variant
         |    +------------ 4-bit version (7)
         +----------------- 48 bits Unix timestamp (ms precision)

Time bits: 48 bits -> millisecond precision until year 10889
Random bits: 74 bits -> high collision resistance
Time-ordered: Yes, lexicographically sortable
```

### 7.3 Why UUID v4 Hurts Database Performance

```
B-Tree Index with Sequential IDs (Snowflake):
+----------+    +----------+    +----------+
|  Page 1  |    |  Page 2  |    |  Page 3  |
| ID 1000  |--->| ID 2000  |--->| ID 3000  |
| ID 1001  |    | ID 2001  |    | ID 3001  |
| ID 1002  |    | ID 2002  |    | ID 3002  |
+----------+    +----------+    +----------+
New ID 3003 -> always appends to the last page -> HOT PAGE
Result: Minimal page splits, good cache locality, fast inserts

B-Tree Index with Random UUID v4:
+----------+    +----------+    +----------+
|  Page 1  |    |  Page 2  |    |  Page 3  |
| 3a8f...  |--->| 7c12...  |--->| f4ab...  |
| 5b22...  |    | 9e77...  |    | b3d1...  |
| 1d94...  |    | 2a63...  |    | e8c9...  |
+----------+    +----------+    +----------+
New ID f1a9... -> must insert into Page 3, splitting if full
New ID 4c33... -> must insert into Page 1, splitting if full
Result: Random page splits across the entire tree
        Buffer pool thrashing (cold pages evicted, then needed again)
        Write amplification from frequent page splits
        INSERT becomes O(log n) with high constant factor

Benchmark (PostgreSQL, 10M rows):
  UUID v4 inserts:      ~35,000 rows/sec
  UUID v7 inserts:      ~85,000 rows/sec
  Snowflake ID inserts: ~120,000 rows/sec
  BIGSERIAL inserts:    ~150,000 rows/sec
```

---

## 8. ULID and TSID

### 8.1 ULID (Universally Unique Lexicographically Sortable Identifier)

```
ULID Structure (128 bits, 26 characters in Crockford Base32):

  01AN4Z07BY      79KA1307SR9X4MV3
  |-----------|   |---------------|
  48-bit timestamp  80-bit random
  Millisecond       Cryptographically
  precision         random

Format: TTTTTTTTTTRRRRRRRRRRRRRRRRR (26 chars)
  T = timestamp chars (10 chars = 48 bits)
  R = random chars    (16 chars = 80 bits)

Example: 01HQWJK3T4XVZGMB5NPYQR78AB

Properties:
  - Lexicographically sortable (same millisecond: random suffix)
  - Case-insensitive (Crockford Base32 avoids ambiguous chars: I, L, O, U)
  - URL-safe
  - 128-bit (2x Snowflake, but string-encoded rather than integer)
  - No worker ID assignment needed
  - Monotonicity within same ms: increment random suffix
```

**ULID Generation in Pseudocode:**

```python
import os
import time

ENCODING = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"  # Crockford Base32

class ULIDGenerator:
    def __init__(self):
        self.last_ms = 0
        self.last_random = 0

    def generate(self):
        now_ms = int(time.time() * 1000)

        if now_ms == self.last_ms:
            # Same millisecond: increment random to guarantee monotonicity
            self.last_random += 1
            if self.last_random >= (1 << 80):
                # Random component overflow: wait for next ms
                while int(time.time() * 1000) == self.last_ms:
                    pass
                now_ms = int(time.time() * 1000)
                self.last_random = int.from_bytes(os.urandom(10), 'big')
        else:
            # New millisecond: fresh random component
            self.last_random = int.from_bytes(os.urandom(10), 'big')

        self.last_ms = now_ms

        return self._encode_timestamp(now_ms) + self._encode_random(self.last_random)

    def _encode_timestamp(self, ms):
        result = []
        for _ in range(10):
            result.append(ENCODING[ms & 0x1F])
            ms >>= 5
        return ''.join(reversed(result))

    def _encode_random(self, rand):
        result = []
        for _ in range(16):
            result.append(ENCODING[rand & 0x1F])
            rand >>= 5
        return ''.join(reversed(result))
```

### 8.2 TSID (Time-Sorted ID)

TSID is a 64-bit ID format similar to Snowflake but without requiring a datacenter bit.
It is commonly used with JVM-based systems via the `f4b6a3/tsid-creator` library.

```
TSID Layout (64 bits):

 63      42                   0
  +-------+-------------------+
  |  Time |   Random / Node   |
  | 42 b  |      22 bits      |
  +-------+-------------------+

Timestamp: 42 bits = milliseconds since 2020-01-01T00:00:00Z
  Max duration: 2^42 ms = ~139 years (until ~2159)
  More future-proof than Snowflake's 41-bit timestamp

Node / Random: 22 bits
  Option A: All random (no worker registration, probabilistic uniqueness)
  Option B: Split into node_id (N bits) + sequence (22-N bits)
    With 10-bit node + 12-bit sequence: identical to Snowflake structure
    With 20-bit node + 2-bit sequence: supports 1M nodes, 4 IDs/ms/node

String encoding: Base32 Crockford (13 chars)
  Example: 0AWE1ZAM2SS0N
```

### 8.3 MongoDB ObjectID (for reference)

```
ObjectID Structure (96 bits = 12 bytes):

+--------+--------+--------+--------+
|4 bytes |3 bytes |2 bytes |3 bytes |
|Unix ts |Machine |PID     |Counter |
|(secs)  |Hash    |        |(random)|
+--------+--------+--------+--------+

Timestamp: 4 bytes = Unix seconds (not milliseconds!)
  - Only second precision; same-second IDs are not ordered by time
  - Exhausts in year 2106

Machine hash: 3 bytes = MD5 of hostname (collision risk for similar hostnames)
PID: 2 bytes = process ID (collides if same machine, multiple processes)
Counter: 3 bytes = monotonic counter (reset per process start)

Weakness: Not truly globally unique in adversarial conditions.
Strength: Zero coordination needed, embeds generation context.
```

---

## 9. Clock Synchronization and Drift

### 9.1 The Clock Problem

```
The Core Problem: Physical Clocks Are Not Perfectly Synchronized

 Node A (fast clock)              Node B (slow clock)
 time=1000 ms                     time=998 ms

 Generate ID at t=1000            Generate ID at t=998

 ID_A = (1000 << 22) | ...        ID_B = (998 << 22) | ...
 ID_A > ID_B

 But ID_A was generated AFTER ID_B!
 K-sort ordering violated.

 Even worse: clock backward jump
 t=1000: Generate ID with timestamp=1000
 t=997 : NTP corrects clock backward by 3ms
 t=997 : Generate ID with timestamp=997

 New ID has LOWER timestamp than previous ID.
 If sequence resets to 0: DUPLICATE possible!
 (same timestamp + same sequence + same node = duplicate)
```

### 9.2 NTP Behavior and Slewing

```
NTP Clock Adjustment Strategies:

1. SLEW (gradual adjustment, safe):
   NTP adjusts clock rate (not jump) by up to 500 ppm
   A 10ms drift takes 20 seconds to correct
   Clock never goes backward
   Linux default: slew for small offsets

2. STEP (instantaneous jump, dangerous for ID gen):
   NTP abruptly sets clock to correct time
   Can jump BACKWARD by any amount
   Triggered when offset > 128ms (ntpd) or > 1s (chronyd)
   Risk: ID generator produces IDs with past timestamps

3. PANIC (reject and stop):
   NTP refuses to adjust if offset > 1000s (default)
   Requires manual intervention

Recommendation for ID generators:
  - Use chrony with makestep disabled after first sync
  - Use SO_TIMESTAMPING for kernel-level time
  - Monitor NTP sync quality (stratum, offset, jitter)
  - Alert if offset > 5ms
```

### 9.3 Clock Drift Mitigation Strategies

```
Strategy 1: Refuse to Generate (Hard Safety)
+-------------------------------------------+
| if current_time < last_timestamp:         |
|   return ERROR("clock moved backward")    |
+-------------------------------------------+
  Pros: Absolute safety guarantee
  Cons: Availability impact during NTP corrections

Strategy 2: Wait-for-Clock (Small Drift)
+-------------------------------------------+
| if current_time < last_timestamp:         |
|   drift = last_timestamp - current_time   |
|   if drift <= THRESHOLD (e.g., 5ms):      |
|     sleep(drift + 1ms)                    |
|     current_time = now()                  |
|   else:                                   |
|     return ERROR("large clock drift")     |
+-------------------------------------------+
  Pros: Transparent to caller for small drifts
  Cons: Adds latency up to threshold duration

Strategy 3: Logical Clock (Always Monotonic)
+-------------------------------------------+
| last_timestamp = max(last_timestamp + 1,  |
|                      current_time)        |
+-------------------------------------------+
  Pros: Always monotonic, never blocks
  Cons: IDs drift from wall clock during corrections
        Sequence may "borrow" future timestamps

Strategy 4: Guard Bits
+-------------------------------------------+
| Dedicate 3 bits to a "guard" counter      |
| Increment guard on each clock reset        |
| Guard bits encode "generation" of node    |
+-------------------------------------------+
  Pros: Survives multiple clock resets
  Cons: Reduces available sequence or machine bits

Production Recommendation (Discord approach):
  1. Small drift (< 5ms): wait-for-clock
  2. Medium drift (5-500ms): log warning, continue with last_timestamp
  3. Large drift (> 500ms): alert on-call, pause generation
  4. Monitor ntpstat, alert if sync lost for > 60s
```

### 9.4 Logical Clocks (Lamport and Hybrid)

```
Lamport Clock (ordering without wall time):
  Each node maintains a counter L
  On send: L = L + 1; attach L to message
  On receive: L = max(L, L_received) + 1
  Guarantees: if A happens-before B, then L(A) < L(B)
  Limitation: L(A) < L(B) does NOT mean A happens-before B

Hybrid Logical Clock (HLC):
  Combines physical time with Lamport counter
  State: (physical_time_ms, logical_counter)

  On send/local event:
    pt = max(wall_clock_ms, physical_time_ms)
    if pt == physical_time_ms:
      logical_counter += 1
    else:
      physical_time_ms = pt
      logical_counter = 0

  On receive(message with (pt_m, lc_m)):
    pt = max(wall_clock_ms, physical_time_ms, pt_m)
    if pt == physical_time_ms == pt_m:
      logical_counter = max(logical_counter, lc_m) + 1
    elif pt == physical_time_ms:
      logical_counter += 1
    elif pt == pt_m:
      logical_counter = lc_m + 1
    else:
      logical_counter = 0
    physical_time_ms = pt

  HLC in IDs:
    - Stays close to wall clock (within epsilon)
    - Strictly monotonic across causally related events
    - Used in CockroachDB for MVCC timestamps
```

---

## 10. Worker ID Assignment

### 10.1 The Worker ID Problem

In Snowflake, each node needs a unique (datacenter_id, machine_id) pair assigned before
it can generate IDs. Without coordination, two nodes might claim the same pair and generate
duplicate IDs. The 10-bit worker space (1,024 nodes) must be managed safely.

### 10.2 ZooKeeper-Based Assignment

```
Startup sequence:

+------------------+          +---------------------+
|   ID Generator   |          |   ZooKeeper Cluster |
|   Node Startup   |          |                     |
+--------+---------+          +----------+----------+
         |                               |
         | 1. List /id-gen/workers/dc0/  |
         |------------------------------>|
         |                               |
         | 2. Find unoccupied machine ID |
         |<------------------------------|
         |                               |
         | 3. Create EPHEMERAL node:     |
         |    /id-gen/workers/dc0/m5     |
         |    with own IP/hostname       |
         |------------------------------>|
         |                               |
         | 4. ZK creates node if unique  |
         |    Returns: OK or CONFLICT    |
         |<------------------------------|
         |                               |
         | If CONFLICT: retry with m6    |
         | If OK: start generating       |

On crash/shutdown:
  - EPHEMERAL ZK node is deleted automatically
  - Machine ID becomes available for reuse
  - Prevents ghost worker IDs

Code sketch:
  func claimWorkerID(zk *ZooKeeper, datacenterID int) (int, error) {
    for machineID := 0; machineID <= 31; machineID++ {
      path := fmt.Sprintf("/id-gen/workers/dc%d/m%d", datacenterID, machineID)
      data := nodeMetadata{Hostname: hostname(), IP: myIP(), StartedAt: time.Now()}
      err := zk.CreateEphemeral(path, marshal(data))
      if err == nil {
        return machineID, nil   // Successfully claimed
      }
      if err != ErrNodeExists {
        return 0, err           // Unexpected error
      }
      // ErrNodeExists: try next machineID
    }
    return 0, errors.New("all machine IDs in use")
  }
```

### 10.3 etcd Lease-Based Assignment

```
etcd uses time-bounded leases instead of ephemeral nodes.

  func claimWithLease(etcd *etcdClient, datacenterID int) (int, context.CancelFunc, error) {
    // Create a 30-second lease
    lease, err := etcd.Grant(ctx, 30)

    for machineID := 0; machineID <= 31; machineID++ {
      key := fmt.Sprintf("/id-gen/workers/dc%d/m%d", datacenterID, machineID)

      // Atomic: only set if key does not exist
      txn := etcd.Txn(ctx).
        If(clientv3.Compare(clientv3.CreateRevision(key), "=", 0)).
        Then(clientv3.OpPut(key, nodeMetadata(), clientv3.WithLease(lease.ID))).
        Commit()

      if txn.Succeeded {
        // Start background goroutine to renew lease every 10 seconds
        cancel := startLeaseRenewal(etcd, lease.ID, 10*time.Second)
        return machineID, cancel, nil
      }
    }
    return 0, nil, errors.New("all machine IDs in use")
  }

Lease renewal failure:
  - etcd lease expires if renewal fails (node crash, network partition)
  - After TTL, the key is deleted automatically
  - Another node can claim the machine ID
  - Gap: the original node may still be generating IDs for up to 30 seconds
    after lease expiry if it is network-partitioned but not crashed.
  - Mitigation: nodes should monitor their own lease status and stop
    generating IDs if lease renewal fails.
```

### 10.4 Environment Variable / Config Map Assignment

For Kubernetes deployments, worker IDs can be assigned via the downward API or ConfigMaps,
avoiding ZooKeeper complexity for small clusters.

```yaml
# Kubernetes StatefulSet: Pod index as machine ID
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: id-generator
spec:
  serviceName: id-generator
  replicas: 8
  template:
    spec:
      containers:
        - name: id-generator
          env:
            - name: POD_INDEX
              valueFrom:
                fieldRef:
                  fieldPath: metadata.annotations['apps.kubernetes.io/pod-index']
            - name: DATACENTER_ID
              value: '2'
            - name: MACHINE_ID
              valueFrom:
                fieldRef:
                  fieldPath: metadata.annotations['apps.kubernetes.io/pod-index']
          # Pod 0 -> machine_id=0, Pod 1 -> machine_id=1, etc.
```

---

## 11. Database Auto-Increment and Ticket Servers

### 11.1 Database Auto-Increment

```
Single-Database Auto-Increment:

+--------+    INSERT    +------------------+
| Client |------------>| Database         |
|        |<------------| (Auto-Increment) |
+--------+  id=100001  | id | data        |
                       |----|-------------|
                       |  1 | ...         |
                       |  2 | ...         |
                       |  3 | ...         |
                       +------------------+

Pros:
  - Simple, built into every RDBMS
  - Perfectly sequential, no gaps (usually)
  - Zero application-level code

Cons:
  - Single point of failure
  - Write bottleneck (all inserts serialize on ID generation)
  - Cannot shard: shard A and shard B both start at 1
  - Reveals business metrics (competitor can deduce order volume from IDs)
  - Cannot generate IDs offline or in application layer

Multi-Shard Auto-Increment (MySQL solution):
  Shard A: auto_increment_increment=2, auto_increment_offset=1 -> 1, 3, 5, 7...
  Shard B: auto_increment_increment=2, auto_increment_offset=2 -> 2, 4, 6, 8...

  With 3 shards (increment=3):
  Shard A: offset=1 -> 1, 4, 7, 10...
  Shard B: offset=2 -> 2, 5, 8, 11...
  Shard C: offset=3 -> 3, 6, 9, 12...

  Problem: Adding a 4th shard requires reconfiguring all shards (disruptive).
  Problem: IDs are not monotonically increasing across shards.
```

### 11.2 Ticket Server (Flickr Approach)

```
Architecture:

+----------+    +----------+    +----------+
| App Srv 1|    | App Srv 2|    | App Srv 3|
+----+-----+    +----+-----+    +----+-----+
     |               |               |
     +---------------+---------------+
                     |
              +------+------+
              | Ticket DB A | (Active)
              |             |
              | REPLACE INTO|
              | Tickets SET |
              | id=LAST_INSERT_ID(id+1) |
              +------+------+
                     |
              +------+------+
              | Ticket DB B | (Standby / Hot failover)
              +------+------+

Flickr's actual SQL trick:
  -- Tickets64 table (one row per entity type)
  CREATE TABLE Tickets64 (
    id        BIGINT(20) UNSIGNED NOT NULL AUTO_INCREMENT,
    stub      CHAR(1)    NOT NULL DEFAULT '',
    PRIMARY KEY (id),
    UNIQUE KEY stub (stub)
  ) ENGINE=MyISAM;

  -- Generate next ID (atomic on MySQL)
  REPLACE INTO Tickets64 (stub) VALUES ('a');
  SELECT LAST_INSERT_ID();

Pros:
  - Simple: standard MySQL, no new infrastructure
  - Sequential IDs (no gaps within a server)
  - Two-server setup provides failover
  - Works for multiple entity types (one table per type)

Cons:
  - Write bottleneck: all ID generation routes through ticket DB
  - Latency: every ID requires a DB round-trip (~1-5ms)
  - Single point of failure (even with hot standby, failover takes seconds)
  - Not time-ordered: ID 1001 may be generated before ID 1000 is written
  - ID exhaustion attack: adversary can drain the sequence by making requests
  - Capacity: a MySQL ticket server handles ~30,000-50,000 IDs/sec max

When to use:
  - Low-throughput systems (< 10,000 IDs/sec)
  - Strict sequential requirement with gaps unacceptable
  - Simpler infrastructure preferred over ZooKeeper/etcd
```

### 11.3 Segment-Based Ticket Server (Optimization)

```
To reduce per-ID database round-trips, fetch segments of IDs in bulk:

+----------+                     +------------------+
| App Srv  |  Fetch segment 1000 | Ticket DB        |
|          |-------------------->| current=50000    |
| In-memory|<--------------------| Returns: [50001, |
| Buffer:  |   [50001..51000]    |  51000]          |
| 50001    |                     | Sets current=    |
| 50002    |                     | 51000            |
| ...      |                     +------------------+
| 51000    |
+----------+

App server uses local buffer; only refetches when segment exhausted.

DB hit frequency: 1 round-trip per 1000 IDs (instead of per ID)
At 100,000 IDs/sec: 100 DB round-trips/sec (very manageable)

Trade-off: Up to 1000 IDs wasted if app server crashes mid-segment.
  Gaps are acceptable in practice (not used for sequential invoices, etc.)
```

---

## 12. Monotonicity and K-Sortability

### 12.1 Definitions

```
Strictly Sequential: IDs form a gapless sequence 1, 2, 3, 4, 5...
  - Requires central coordination
  - Reveals business information
  - Hard to achieve in distributed systems

Monotonic: Each new ID from a given node is greater than the previous
  - Snowflake guarantees this PER NODE
  - Not guaranteed ACROSS nodes (ID from node A may be < ID from node B
    even if generated after, due to clock skew)

K-Sorted: IDs are sortable within some bound K
  - "All IDs generated within K milliseconds will sort correctly"
  - Snowflake with < 1ms clock skew is practically k-sorted for k=1ms
  - With NTP, typical skew is < 10ms, so k=10ms in practice

Globally Ordered: Every ID, regardless of which node generated it,
  sorts in strict generation order.
  - Impossible in distributed systems without coordination (CAP theorem)
  - Requires a Paxos/Raft consensus round per ID (too slow)
```

### 12.2 Monotonicity Guarantees by Scheme

```
+-----------------------+----------+-------------+-------------------+
| Scheme                | Per-Node | Cross-Node  | After Clock Jump  |
|                       | Monotonic| Monotonic   | Monotonic?        |
+-----------------------+----------+-------------+-------------------+
| DB Auto-Increment     | Yes      | Yes         | Yes (DB handles)  |
| Ticket Server         | Yes      | Yes         | Yes               |
| UUID v4               | No       | No          | N/A (no time)     |
| UUID v7               | Yes*     | No          | Yes* (new random) |
| Snowflake (strict)    | Yes      | No          | No (error/wait)   |
| Snowflake (logical)   | Yes      | No          | Yes (borrow ts)   |
| ULID                  | Yes*     | No          | Yes* (increment)  |
+-----------------------+----------+-------------+-------------------+
* Within same millisecond window
```

### 12.3 Database Index Behavior with K-Sorted IDs

```
B-Tree Insertion Pattern with Snowflake IDs:

Time t=0ms: All nodes generate IDs with timestamp=0
  Node 0: IDs 0..4095   (bits: 000_00000_00000_000000000000)
  Node 1: IDs 4096..8191 (bits: 000_00000_00001_000000000000)
  ...
  Node 31: IDs 126976.. (bits: 000_00000_11111_000000000000)

These IDs from the same millisecond have overlapping ranges, but
they are all numerically close to each other and will cluster in
nearby B-Tree pages.

Time t=1ms: New batch of IDs
  All 1ms IDs are greater than all 0ms IDs (timestamp portion dominates)
  B-Tree gets a new "hot zone" at the right edge, but prior pages are cold.

Compared to UUID v4: Cold page reads/writes happen across the entire tree.
Compared to Snowflake: Cold page reads happen only within the last ~10ms window.

Result for B-Tree databases (PostgreSQL, MySQL InnoDB):
  - Write amplification: low (mostly append to right side)
  - Cache efficiency: good (only recent pages are hot)
  - Fragmentation: minimal
  - VACUUM/ANALYZE: less work (sequential deletes/updates cluster)
```

---

## 13. Collision Probability Math

### 13.1 Birthday Problem Basics

```
In a space of N possible values, how many must we generate before
the probability of a collision reaches p?

n ≈ sqrt(2N * ln(1/(1-p)))

For p = 0.5 (50% collision probability):
  n ≈ 1.177 * sqrt(N)
```

### 13.2 UUID v4 Collision Analysis

```
UUID v4 has 122 random bits:
  N = 2^122 = 5.3 * 10^36

For 50% collision probability:
  n ≈ 1.177 * sqrt(2^122)
  n ≈ 1.177 * 2^61
  n ≈ 2.7 * 10^18

At 1 billion UUIDs/sec:
  Time to 50% collision = 2.7 * 10^18 / 10^9 = 2.7 * 10^9 seconds
                        = ~85 years

Practical conclusion: UUID v4 collisions are astronomically unlikely
in real systems (billions of UUIDs generated, not 10^18).

For p = 1 in 1 trillion (10^-12) at 10^9 UUIDs/sec:
  n ≈ sqrt(2 * 5.3*10^36 * 10^-12) ≈ 3.3 * 10^12 UUIDs
  Time = 3.3 * 10^12 / 10^9 = 3,300 seconds = ~55 minutes

Even at extremely high rates, UUID v4 is practically safe.
```

### 13.3 Snowflake Collision Analysis

```
Snowflake guarantees ZERO collisions when:
  1. Worker IDs are unique (guaranteed by ZooKeeper/etcd)
  2. Clock does not move backward (enforced by algorithm)
  3. Sequence space is not exhausted (4,096/ms max)

Conditions for a collision (all must be true simultaneously):
  - Two nodes have the same (datacenter_id, machine_id)     [prevented by coordination]
  - Both generate at the same millisecond                   [common]
  - Both have the same sequence counter                     [prevented by atomicity]

If worker ID uniqueness fails (both nodes claim machine_id=5):
  Same-ms, same-sequence ID probability:
  P(same seq) = 1 / 4096 per ID pair = 0.024%
  At 3,000 IDs/sec per node: ~1 collision per 1.4 seconds

This is why worker ID uniqueness is CRITICAL.

Snowflake sequence overflow risk:
  4,096 IDs/ms per node = 4,096,000 IDs/sec per node
  At 100,000 IDs/sec peak: sequence exhaustion chance = ~2.4%
  (handled by waiting for next millisecond, not a collision risk)
```

### 13.4 64-Bit Space Exhaustion Timeline

```
Snowflake timestamp field: 41 bits
  2^41 milliseconds = 2,199,023,255,552 ms
                    = 2,199,023,255 seconds
                    = 36,650,387 minutes
                    = 610,839 hours
                    = 25,451 days
                    = 69.7 years

With epoch at 2010-01-01:
  Exhaustion date = 2010 + 69.7 = ~2079

After exhaustion:
  - Timestamp wraps to 0 (if unsigned arithmetic used naively)
  - All generated IDs appear to be from 2010
  - Sorting is broken; uniqueness holds if sequence/worker still differ

Mitigation options for post-2079:
  1. Change epoch to current date (requires migrating existing IDs)
  2. Extend to 63-bit integer (keep sign bit = 0) with 42-bit timestamp
  3. Shift to 128-bit IDs (ULID, UUID v7) - 48-bit timestamp exhausts in 2^48 ms = year 10889
  4. Migrate to a new ID scheme proactively (systems rarely live 70 years)

If generating 10K IDs/sec, 64-bit unsigned space (not Snowflake):
  Total space: 2^64 = 1.84 * 10^19
  At 10,000 IDs/sec: 1.84 * 10^19 / 10^4 = 1.84 * 10^15 seconds
                   = 58.4 million years
  The timestamp layout is the binding constraint (69.7 years), not the bit space.
```

---

## 14. Scaling Strategy

### 14.1 Horizontal Scaling

```
Scaling the ID Generator Fleet

+------------------------------+
| Current: 32 nodes (4 DC * 8)|
| Capacity: 4096 IDs/ms/node  |
| = 131,072 IDs/ms fleet-wide |
| = 131 million IDs/sec max   |
+------------------------------+

Adding more nodes:
  1. Provision new VM/container
  2. Node contacts ZooKeeper/etcd at startup
  3. Receives next available (datacenter_id, machine_id) pair
  4. Begins generating immediately
  5. No coordination needed with existing nodes

Removing nodes:
  1. Drain: stop accepting new ID generation requests
  2. Complete in-flight requests
  3. Deregister from ZooKeeper (EPHEMERAL node deleted)
  4. Machine ID becomes available
  5. No impact on other nodes

Bottleneck at > 1,024 nodes:
  - Snowflake's 10 worker bits support 1,024 unique nodes
  - If you need more: increase worker bits by reducing sequence bits
  - Trade-off: fewer IDs per ms per node, more total nodes
  - Alternative: TSID with 20-bit worker space (1,048,576 nodes)
```

### 14.2 Per-Region Sharding

```
Assign datacenter_id ranges by region to simplify management:

+----------------------+----------------------+
| Datacenter ID Range  | Region               |
+----------------------+----------------------+
| 0-7   (8 DCs)       | us-east              |
| 8-15  (8 DCs)       | us-west              |
| 16-23 (8 DCs)       | eu-west              |
| 24-31 (8 DCs)       | ap-southeast         |
+----------------------+----------------------+

Within each datacenter:
  machine_id=0..31 (32 nodes per datacenter)

Each region operates independently.
No cross-region coordination for ID generation.
Regional ZooKeeper manages machine IDs within its datacenter range.
```

### 14.3 High Availability Design

```
+========================================================+
|              ID Generator HA Design                    |
+========================================================+

 Per Node:
 - Process restarts: < 1 second (ZK lease not yet expired)
 - New machine claim: < 100ms (ZK ephemeral create)
 - Impact: brief pause in ID generation from that node

 Load Balancer Health Checks:
 - HTTP GET /health every 5 seconds
 - Remove node from pool if 2 consecutive failures
 - Traffic redistributed to remaining nodes instantly

 ZooKeeper Cluster:
 - 5-node quorum (tolerates 2 failures)
 - Multi-AZ deployment
 - Only consulted at startup (not in hot path)
 - If ZK unavailable: existing nodes keep running; new nodes cannot start

 Graceful degradation:
 - If sequence exhausted: wait up to 1ms (not an error to client)
 - If clock drift < 5ms: wait for clock (not an error)
 - If clock drift 5-500ms: log warning, continue with last timestamp
 - If clock drift > 500ms: return error, trigger alert

 Circuit Breaker for ID Generator Service:
 - If HTTP service unavailable: embedded library fallback
 - Or: pre-provisioned offline cache (pull 10K IDs on startup)
```

### 14.4 Observability and Monitoring

```
Key Metrics to Export:
  - ids_generated_total (counter)
  - ids_generated_per_second (gauge)
  - sequence_per_millisecond_max (histogram)
  - clock_drift_ms (gauge)
  - ntp_sync_offset_ms (gauge)
  - worker_id_claim_duration_seconds (histogram)
  - sequence_exhaustion_events_total (counter)
  - clock_backward_events_total (counter)

Alerts:
  - sequence_exhaustion_events > 0 per minute: generator near capacity
  - clock_backward_events > 0: NTP or VM migration issue
  - ntp_sync_offset_ms > 10: clock sync degraded
  - ids_generated_per_second < expected: generator node down
  - All nodes in datacenter offline: total DC outage
```

---

## 15. Trade-offs and Alternatives

### 15.1 Full Comparison

```
+----------------+----------+----------+--------+----------+--------+----------+
| Approach       | Unique   | Ordered  | 64-bit | Coord.   | Latency| Throughput|
+----------------+----------+----------+--------+----------+--------+----------+
| DB auto-incr   | Yes*     | Yes      | Yes    | Yes/req  | 1-5ms  | ~50K/s   |
| Ticket server  | Yes      | Partial  | Yes    | Yes/req  | 1-5ms  | ~50K/s   |
| UUID v4        | Probable | No       | No     | None     | <0.1ms | >10M/s   |
| UUID v7        | Probable | Yes      | No     | None     | <0.1ms | >10M/s   |
| Snowflake      | Yes**    | Yes      | Yes    | Startup  | <0.1ms | ~4M/s    |
| ULID           | Probable | Yes      | No     | None     | <0.1ms | >5M/s    |
| TSID           | Yes**    | Yes      | Yes    | Startup  | <0.1ms | ~4M/s    |
+----------------+----------+----------+--------+----------+--------+----------+
* Per shard only
** Guaranteed when worker IDs are unique
```

### 15.2 When to Choose Each Approach

```
Choose DB Auto-Increment when:
  - Single database, never needs sharding
  - Strict sequential requirement (audit logs, invoice numbers)
  - Simplicity is paramount

Choose Ticket Server when:
  - Multi-server but low throughput (< 50K IDs/sec)
  - Cannot change database schema to use Snowflake
  - Failover is acceptable (seconds, not ms)

Choose UUID v4 when:
  - Simplest possible implementation
  - IDs are never used in database primary keys
  - Time-ordering not required
  - No ZooKeeper/etcd infrastructure available

Choose UUID v7 when:
  - 128-bit IDs are acceptable
  - Time-ordering required but ZooKeeper not available
  - Modern systems; RFC 9562 compliance desired

Choose Snowflake when:
  - Must fit in 64-bit integer (DB compatibility, storage efficiency)
  - Time-ordering and k-sortability required
  - High throughput required (> 100K IDs/sec)
  - Can provision ZooKeeper or etcd for startup coordination
  - Used by: Twitter, Discord, Instagram, Mastodon

Choose ULID when:
  - 128-bit acceptable but UUID format undesirable
  - Human-readable encoded IDs preferred
  - No coordination infrastructure available
  - Used by: many modern web apps
```

### 15.3 Instagram's Approach

Instagram solved the problem with a Postgres function that avoids external coordination:

```sql
-- Instagram's ID generation function (simplified)
-- Shard ID is assigned per Postgres instance
CREATE OR REPLACE FUNCTION next_id(OUT result BIGINT) AS $$
DECLARE
  our_epoch BIGINT := 1314220021721;  -- Custom epoch ms
  seq_id    BIGINT;
  now_ms    BIGINT;
  shard_id  INT := 5;  -- Hardcoded per DB instance
BEGIN
  SELECT nextval('global_id_sequence') % 1024 INTO seq_id;
  SELECT FLOOR(EXTRACT(EPOCH FROM clock_timestamp()) * 1000) INTO now_ms;

  result := (now_ms - our_epoch) << 23;  -- 41 bits timestamp
  result := result | (shard_id << 10);   -- 13 bits shard
  result := result | (seq_id);           -- 10 bits sequence
END;
$$ LANGUAGE PLPGSQL;
```

Differences from Snowflake: Shard ID hardcoded per database instance, not dynamically
assigned. Simpler but requires manual configuration when adding Postgres shards.

### 15.4 Discord's Snowflake Variation

```
Discord uses a custom Snowflake epoch (2015-01-01T00:00:00Z):

  DISCORD_EPOCH = 1420070400000  -- ms since 2015-01-01

Discord IDs encode:
  42 bits: timestamp (ms since Discord epoch, not 41 bits)
  10 bits: internal worker ID
  12 bits: process increment

With 42-bit timestamp: exhausts in 2^42 ms / 86400000 / 365.25 = 139.5 years
  Exhaustion: ~2154 (much safer margin than Twitter's 2079)

The extra timestamp bit comes at the cost of 1 bit from elsewhere in the layout.
Discord chose to merge datacenter+machine into a single 10-bit "worker ID".
```

---

## 16. Common Interview Follow-ups

### Q1: What happens when a Snowflake node's clock drifts backward?

**Answer:**

The generator detects this in the `if current_time < last_timestamp` check. The standard
approaches are (1) hard error for large drifts (> 5ms) to prevent duplicates, or (2) wait
for the clock to catch up for small drifts (≤ 5ms). The key insight is that Snowflake must
never use a timestamp earlier than the last generated ID's timestamp, because doing so could
produce an ID with the same (timestamp, sequence) as a previously generated ID. The sequence
counter alone is not sufficient: if we reset it to 0 at a past timestamp, we can collide.

### Q2: How would you handle a Snowflake node running for longer than 69.7 years?

**Answer:**

The 41-bit timestamp field exhausts in 69.7 years from the custom epoch. Mitigation
strategies include: (1) choose a recent epoch to push exhaustion as far as possible,
(2) plan a migration to a wider timestamp format (e.g., 42-bit = 139 years, 48-bit = 8,925
years) before exhaustion, (3) use ULID or UUID v7 which have 48-bit timestamps exhausting
in year 10889. In practice, most ID schemes will be replaced long before their timestamp
exhausts, as system architecture evolves on a 5-10 year cycle.

### Q3: Can two Snowflake nodes ever generate the same ID?

**Answer:**

Yes, if their (datacenter_id, machine_id) pair is the same. This is why worker ID
assignment via ZooKeeper or etcd is critical. If ZooKeeper is unavailable at startup,
a new node should fail to start rather than guess a worker ID. There is a brief window
during a network partition when a node might continue generating with an expired lease
while another node claims the same worker ID. This is the primary availability-vs-safety
trade-off in the system.

### Q4: Why not just use UUID v4 everywhere?

**Answer:**

UUID v4 has three main problems: (1) it is 128 bits, requiring two 64-bit integers or
a VARCHAR(36) string in databases, doubling index memory compared to a 64-bit Snowflake
ID; (2) random inserts cause B-Tree page splits across the entire index range, causing
write amplification and poor cache locality compared to time-ordered IDs; (3) you cannot
extract metadata (generation time, node) from the ID itself. For user-facing opaque IDs
where these concerns do not apply, UUID v4 is perfectly valid.

### Q5: How do you ensure monotonicity within the same millisecond?

**Answer:**

Within a single millisecond, the sequence counter (12 bits in standard Snowflake)
increments atomically for each ID generated. The sequence is protected by a mutex (or
atomic compare-and-swap) so that concurrent calls to `NextID()` never see the same
(timestamp, sequence) pair. When the sequence reaches 4,095, the generator busy-waits
for the next millisecond before continuing. This guarantees strict monotonicity from a
single node; across nodes, IDs from the same millisecond are ordered by worker ID,
which may not reflect causal ordering.

### Q6: What is k-sortability and why does it matter for databases?

**Answer:**

K-sortability means that IDs generated within a window of K time units will sort in
approximately the same order as their generation order. Snowflake IDs are k-sorted for
K equal to the maximum clock skew across nodes (typically < 10ms with NTP). This matters
for databases because time-ordered IDs cluster recent data into a narrow range of B-Tree
pages. Queries for recent data (the common case) hit a small number of hot pages, which
stay in the buffer pool. Random UUIDs spread recent data across the entire tree, requiring
many cold page fetches. K-sortability also means index fragmentation is low, and range
scans over time ranges are efficient.

### Q7: What is the maximum throughput of a single Snowflake node?

**Answer:**

Theoretically, a single Snowflake node can generate 4,096 IDs per millisecond = 4,096,000
IDs per second. In practice, system call overhead (getting the current time) and mutex
contention reduce this to approximately 500,000–1,000,000 IDs/second. If higher throughput
is needed from a single process: (1) batch generation (return N IDs at once, increment
sequence by N atomically), (2) use multiple generator goroutines/threads each with their
own machine ID, (3) use lock-free atomic operations instead of a mutex.

### Q8: How would you extract the generation time from a Snowflake ID?

**Answer:**

```python
EPOCH = 1262304000000  # 2010-01-01T00:00:00Z in ms

def decode_snowflake(id: int) -> dict:
    timestamp_ms = (id >> 22) + EPOCH
    datacenter_id = (id >> 17) & 0x1F   # bits 17-21
    machine_id    = (id >> 12) & 0x1F   # bits 12-16
    sequence      = id & 0xFFF           # bits 0-11

    from datetime import datetime, timezone
    generated_at = datetime.fromtimestamp(
        timestamp_ms / 1000,
        tz=timezone.utc
    )

    return {
        "timestamp_ms":   timestamp_ms,
        "generated_at":   generated_at.isoformat(),
        "datacenter_id":  datacenter_id,
        "machine_id":     machine_id,
        "sequence":       sequence,
    }

# Example:
# decode_snowflake(1541815603606036480)
# -> { "timestamp_ms": 1709290800123,
#      "generated_at": "2026-03-01T12:00:00.123Z",
#      "datacenter_id": 2, "machine_id": 5, "sequence": 0 }
```

### Q9: What are the security implications of time-ordered IDs?

**Answer:**

Time-ordered IDs leak creation time to anyone who can observe them. An attacker can
determine: (1) exactly when a record was created, (2) the approximate generation rate
by observing consecutive IDs (Instagram order volume, Twitter tweet rate), (3) the
datacenter and machine that created the record (from Snowflake's bit fields). Mitigations
include: (1) use UUIDs for user-facing IDs and internal Snowflake IDs for database primary
keys, with a mapping layer between them; (2) XOR the Snowflake ID with a per-tenant secret
before exposing externally (preserves ordering within tenant, hides structure); (3) use
HMAC-SHA256 to create an opaque token from the internal ID. Never expose raw Snowflake IDs
in public APIs if the business metrics encoded within them are sensitive.

### Q10: How does Snowflake handle a deployment across 5+ datacenters?

**Answer:**

With 5-bit datacenter IDs, Snowflake supports up to 32 datacenters (2^5 = 32). For 5
datacenters this is straightforward: assign datacenter_id 0-4. For more than 32 datacenters,
options are: (1) steal bits from the machine ID (e.g., 6-bit datacenter + 4-bit machine =
64 DCs, 16 machines per DC, same total 1,024 nodes); (2) switch to TSID with a 20-bit
worker space (1,048,576 unique nodes); (3) move to 128-bit IDs (ULID/UUID v7) which have
no practical worker limit since they use randomness rather than assigned IDs. The bit
layout is a configurable constant in Snowflake; the canonical Twitter layout is one choice,
not the only one.

---

## Summary Cheat Sheet

```
+=========================================================+
|          UNIQUE ID GENERATOR - INTERVIEW CHEAT SHEET    |
+=========================================================+

Snowflake Layout (memorize this!):
  [1 sign][41 timestamp][5 datacenter][5 machine][12 sequence]
  = 64 bits total
  Epoch: custom (e.g., 2010-01-01)
  Timestamp lifespan: 69.7 years
  Max nodes: 1,024 (32 DC x 32 machines)
  Max IDs/ms/node: 4,096

Key Guarantees:
  Uniqueness: guaranteed when worker IDs are unique
  Monotonicity: guaranteed per node (not cross-node)
  K-sortability: guaranteed within clock skew window

Clock Drift Handling:
  Small (< 5ms): wait for clock to catch up
  Large (> 5ms): return error, alert on-call

Worker ID Assignment:
  ZooKeeper: ephemeral node, auto-released on crash
  etcd: time-bounded lease with renewal goroutine
  K8s: StatefulSet pod ordinal (simple, no extra infra)

When to use what:
  64-bit + guaranteed unique + ordered -> Snowflake / TSID
  128-bit + ordered + no coordination  -> ULID / UUID v7
  Simplest possible                    -> UUID v4
  Low-throughput sequential            -> Ticket Server

Collision math (birthday problem):
  UUID v4 (122 random bits): safe for ~2.7 * 10^18 IDs
  Snowflake: zero collisions (by construction, not probability)

64-bit exhaustion at 10K IDs/sec:
  Timestamp constraint: ~69.7 years (binding)
  Total bit space: ~58 million years (not binding)
+=========================================================+
```
