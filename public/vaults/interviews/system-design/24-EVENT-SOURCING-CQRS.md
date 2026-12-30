# Design an Event Sourcing & CQRS System

---

## 1. Requirements Clarification

### Functional Requirements

| #   | Requirement                                      | Notes                                          |
| --- | ------------------------------------------------ | ---------------------------------------------- |
| 1   | Accept commands that mutate aggregate state      | CreateOrder, AddItem, PayOrder, CancelOrder    |
| 2   | Persist every state change as an immutable event | Append-only event log                          |
| 3   | Reconstruct current state by replaying events    | No mutable state stored directly               |
| 4   | Serve queries from read-optimized projections    | Separate query side (CQRS)                     |
| 5   | Support event replay to rebuild any projection   | Historical and new projections                 |
| 6   | Enforce aggregate-level optimistic concurrency   | Version number per aggregate                   |
| 7   | Publish events to downstream consumers           | Event streaming / pub-sub                      |
| 8   | Support snapshot optimization                    | Avoid replaying all events on large aggregates |
| 9   | Coordinate distributed transactions via Sagas    | Long-running process managers                  |
| 10  | Support event schema evolution                   | Backward-compatible event versioning           |

### Non-Functional Requirements

| #   | Requirement                    | Target                                     |
| --- | ------------------------------ | ------------------------------------------ |
| 1   | Write latency (event append)   | < 10ms p99                                 |
| 2   | Read latency (projected views) | < 50ms p99                                 |
| 3   | Event throughput               | 100,000 events/sec                         |
| 4   | Durability                     | Zero event loss (at-least-once delivery)   |
| 5   | Write-side consistency         | Strong (linearizable per aggregate)        |
| 6   | Read-side consistency          | Eventual (acceptable read lag < 1s)        |
| 7   | Availability                   | 99.99% uptime                              |
| 8   | Scalability                    | Horizontal scaling on read side            |
| 9   | Auditability                   | Full history preserved indefinitely        |
| 10  | Idempotency                    | Exactly-once event processing on read side |

### Out of Scope

- Cross-aggregate transactions (use Sagas instead)
- Real-time UI push notifications (separate concern)
- Multi-region active-active writes (covered in scaling section)

---

### Scale Estimation

```
Assumptions:
  - 10M active users/day
  - Average 50 commands/user/day
  - Each event payload: ~1 KB average

Daily event volume:
  10M * 50 = 500M events/day
  500M / 86,400s = ~5,800 events/sec (average)
  Peak factor 17x -> ~100,000 events/sec (peak)

Storage growth:
  500M events/day * 1KB = 500 GB/day
  1 year = 500 GB * 365 = ~180 TB/year
  With 3x replication = ~540 TB/year

Snapshot optimization:
  Snapshot every 100 events
  Snapshot size: ~5KB
  500M / 100 = 5M snapshots/day = 25 GB/day

Read model (projected views):
  100 aggregate types * avg 10M active aggregates = 1B rows
  Average read model row: 2KB -> ~2 TB for active read models

Network bandwidth (event publishing):
  100,000 events/sec * 1KB = ~100 MB/s outbound to consumers
```

---

## 2. API Design

### Command API (Write Side)

All commands go through the Command Service. Each command targets a specific aggregate instance.

```
POST /commands/orders
Content-Type: application/json

{
  "commandType": "CreateOrder",
  "aggregateId": "order-uuid-1234",       // optional: server generates if absent
  "expectedVersion": -1,                  // -1 means aggregate must not exist
  "payload": {
    "customerId": "cust-5678",
    "currency": "USD"
  },
  "metadata": {
    "correlationId": "req-abc",
    "causationId": null,
    "userId": "user-999",
    "timestamp": "2024-01-15T10:30:00Z"
  }
}

Response 202 Accepted:
{
  "aggregateId": "order-uuid-1234",
  "newVersion": 0,
  "eventId": "evt-aaa111"
}

Response 409 Conflict (optimistic concurrency violation):
{
  "error": "CONCURRENCY_CONFLICT",
  "currentVersion": 3,
  "expectedVersion": 2
}
```

```
POST /commands/orders/{aggregateId}/items
{
  "commandType": "AddItem",
  "expectedVersion": 0,
  "payload": {
    "productId": "prod-xyz",
    "quantity": 2,
    "unitPrice": 29.99
  }
}
```

```
POST /commands/orders/{aggregateId}/payment
{
  "commandType": "PayOrder",
  "expectedVersion": 3,
  "payload": {
    "paymentMethod": "CREDIT_CARD",
    "transactionId": "txn-888"
  }
}
```

```
DELETE /commands/orders/{aggregateId}
{
  "commandType": "CancelOrder",
  "expectedVersion": 4,
  "payload": {
    "reason": "CustomerRequest"
  }
}
```

### Query API (Read Side)

Queries hit the read model directly. No event reconstruction at query time.

```
GET /queries/orders/{orderId}
Response 200:
{
  "orderId": "order-uuid-1234",
  "customerId": "cust-5678",
  "status": "PAID",
  "items": [...],
  "total": 59.98,
  "createdAt": "2024-01-15T10:30:00Z",
  "paidAt": "2024-01-15T10:35:00Z",
  "_version": 4,
  "_lastEventId": "evt-bbb222"
}
```

```
GET /queries/orders?customerId=cust-5678&status=PAID&page=1&limit=20
Response 200:
{
  "data": [...],
  "meta": { "total": 42, "page": 1, "limit": 20 }
}
```

```
GET /queries/orders/{orderId}/history
Response 200:
{
  "aggregateId": "order-uuid-1234",
  "events": [
    { "version": 0, "type": "OrderCreated", "timestamp": "...", "payload": {...} },
    { "version": 1, "type": "ItemAdded", "timestamp": "...", "payload": {...} },
    { "version": 2, "type": "ItemAdded", "timestamp": "...", "payload": {...} },
    { "version": 3, "type": "OrderPaid", "timestamp": "...", "payload": {...} }
  ]
}
```

```
GET /queries/projections/{projectionName}/status
Response 200:
{
  "projectionName": "OrderSummaryProjection",
  "status": "RUNNING",
  "lastProcessedEventId": "evt-bbb222",
  "lastProcessedPosition": 98450231,
  "lag": 12,
  "lagMs": 450
}
```

---

## 3. Data Model

### Event Store Schema

```sql
-- Core event store table (append-only, NEVER update or delete)
CREATE TABLE events (
    -- Unique event identifier (UUID v4 or ULID)
    event_id        UUID            NOT NULL,

    -- Aggregate identity
    aggregate_type  VARCHAR(100)    NOT NULL,  -- e.g., 'Order', 'Account'
    aggregate_id    UUID            NOT NULL,

    -- Sequence within this aggregate (0-based, monotonically increasing)
    version         BIGINT          NOT NULL,

    -- Event type name (used for deserialization)
    event_type      VARCHAR(200)    NOT NULL,  -- e.g., 'OrderCreated', 'ItemAdded'

    -- Schema version for upcasting
    event_schema_version INT        NOT NULL DEFAULT 1,

    -- Event payload (JSON or binary)
    payload         JSONB           NOT NULL,

    -- Cross-cutting metadata
    metadata        JSONB           NOT NULL,
    -- metadata includes: correlationId, causationId, userId, ipAddress

    -- Global ordering position (assigned by event store, monotonically increasing)
    global_position BIGSERIAL       NOT NULL,

    -- Wall clock time (informational only, not used for ordering)
    occurred_at     TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    -- Ensure exactly one event per aggregate version (prevents duplicates)
    CONSTRAINT pk_events PRIMARY KEY (event_id),
    CONSTRAINT uq_aggregate_version UNIQUE (aggregate_type, aggregate_id, version)
);

-- Efficient replay by aggregate
CREATE INDEX idx_events_aggregate
    ON events (aggregate_type, aggregate_id, version ASC);

-- Global ordered replay for projections
CREATE INDEX idx_events_global_position
    ON events (global_position ASC);

-- Efficient lookup by event type (for selective projections)
CREATE INDEX idx_events_type
    ON events (event_type, global_position ASC);
```

### Snapshot Schema

```sql
-- Snapshots for aggregate state optimization
CREATE TABLE snapshots (
    snapshot_id     UUID            NOT NULL DEFAULT gen_random_uuid(),
    aggregate_type  VARCHAR(100)    NOT NULL,
    aggregate_id    UUID            NOT NULL,

    -- The version number this snapshot represents
    version         BIGINT          NOT NULL,

    -- Serialized aggregate state
    state           JSONB           NOT NULL,

    -- Snapshot schema version for migration
    state_schema_version INT        NOT NULL DEFAULT 1,

    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    CONSTRAINT pk_snapshots PRIMARY KEY (snapshot_id),
    CONSTRAINT uq_snapshot_version UNIQUE (aggregate_type, aggregate_id, version)
);

-- Get latest snapshot for an aggregate
CREATE INDEX idx_snapshots_aggregate_version
    ON snapshots (aggregate_type, aggregate_id, version DESC);
```

### Read Model Projection Schema (Order Summary Example)

```sql
-- Order summary read model (built by projection, optimized for queries)
CREATE TABLE order_summary (
    order_id        UUID            PRIMARY KEY,
    customer_id     UUID            NOT NULL,
    status          VARCHAR(50)     NOT NULL,  -- CREATED, CONFIRMED, PAID, CANCELLED
    item_count      INT             NOT NULL DEFAULT 0,
    total_amount    DECIMAL(12,2)   NOT NULL DEFAULT 0,
    currency        CHAR(3)         NOT NULL,
    created_at      TIMESTAMPTZ,
    confirmed_at    TIMESTAMPTZ,
    paid_at         TIMESTAMPTZ,
    cancelled_at    TIMESTAMPTZ,
    cancellation_reason VARCHAR(500),

    -- Track which event version built this projection
    last_event_version BIGINT       NOT NULL,
    last_event_id   UUID            NOT NULL,

    -- Global position of last processed event (for lag tracking)
    checkpoint_position BIGINT      NOT NULL
);

CREATE INDEX idx_order_summary_customer
    ON order_summary (customer_id, created_at DESC);

CREATE INDEX idx_order_summary_status
    ON order_summary (status, created_at DESC);

-- Order items read model (denormalized for query performance)
CREATE TABLE order_items (
    order_id        UUID            NOT NULL,
    line_item_id    UUID            NOT NULL,
    product_id      UUID            NOT NULL,
    product_name    VARCHAR(500),
    quantity        INT             NOT NULL,
    unit_price      DECIMAL(10,2)   NOT NULL,
    line_total      DECIMAL(12,2)   NOT NULL,
    CONSTRAINT pk_order_items PRIMARY KEY (order_id, line_item_id)
);

-- Projection checkpoint tracking
CREATE TABLE projection_checkpoints (
    projection_name     VARCHAR(200)    PRIMARY KEY,
    last_position       BIGINT          NOT NULL DEFAULT 0,
    last_event_id       UUID,
    status              VARCHAR(50)     NOT NULL DEFAULT 'RUNNING',
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);
```

### Concrete Event Examples

```json
// Event 1: OrderCreated (version 0)
{
  "event_id": "evt-aaa111",
  "aggregate_type": "Order",
  "aggregate_id": "order-uuid-1234",
  "version": 0,
  "event_type": "OrderCreated",
  "event_schema_version": 1,
  "payload": {
    "customerId": "cust-5678",
    "currency": "USD"
  },
  "metadata": {
    "correlationId": "req-abc",
    "causationId": null,
    "userId": "user-999"
  },
  "global_position": 98450001,
  "occurred_at": "2024-01-15T10:30:00Z"
}

// Event 2: ItemAdded (version 1)
{
  "event_id": "evt-bbb222",
  "aggregate_type": "Order",
  "aggregate_id": "order-uuid-1234",
  "version": 1,
  "event_type": "ItemAdded",
  "event_schema_version": 1,
  "payload": {
    "lineItemId": "item-001",
    "productId": "prod-xyz",
    "quantity": 2,
    "unitPrice": 29.99
  },
  "metadata": { "correlationId": "req-def", "causationId": "evt-aaa111", "userId": "user-999" },
  "global_position": 98450002,
  "occurred_at": "2024-01-15T10:31:00Z"
}

// Event 3: ItemAdded (version 2)
{
  "event_id": "evt-ccc333",
  "aggregate_type": "Order",
  "aggregate_id": "order-uuid-1234",
  "version": 2,
  "event_type": "ItemAdded",
  "event_schema_version": 1,
  "payload": {
    "lineItemId": "item-002",
    "productId": "prod-abc",
    "quantity": 1,
    "unitPrice": 49.99
  },
  "metadata": { "correlationId": "req-ghi", "causationId": "evt-aaa111", "userId": "user-999" },
  "global_position": 98450003,
  "occurred_at": "2024-01-15T10:32:00Z"
}

// Event 4: OrderPaid (version 3)
{
  "event_id": "evt-ddd444",
  "aggregate_type": "Order",
  "aggregate_id": "order-uuid-1234",
  "version": 3,
  "event_type": "OrderPaid",
  "event_schema_version": 1,
  "payload": {
    "paymentMethod": "CREDIT_CARD",
    "transactionId": "txn-888",
    "amountPaid": 109.97
  },
  "metadata": { "correlationId": "req-jkl", "causationId": "evt-ccc333", "userId": "user-999" },
  "global_position": 98450010,
  "occurred_at": "2024-01-15T10:35:00Z"
}
```

---

## 4. High-Level Architecture

### Overall System Architecture

```html preview title="Overall System Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Overall System Architecture</title>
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
    <h1>Overall System Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 892" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="24-event-sourcing-cqrs-0-0-title 24-event-sourcing-cqrs-0-0-desc">
        <title id="24-event-sourcing-cqrs-0-0-title">Overall System Architecture</title>
        <desc id="24-event-sourcing-cqrs-0-0-desc">Architecture diagram for Overall System Architecture illustrating relationships across Client Apps (Web / Mobile), Command Service (Write Side), Event Store (Append-Only Log) PostgreSQL / EventStoreDB / Apache Kafka, Eve</desc>
        <defs>
          <pattern id="24-event-sourcing-cqrs-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="24-event-sourcing-cqrs-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#24-event-sourcing-cqrs-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 457,136 V 148 Q 457,156 449,156 H 415 Q 407,156 407,164 V 232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 361,232 V 180 Q 361,172 353,172 H 156 Q 148,172 148,164 V 32 Q 148,24 156,24 H 472 Q 480,24 480,32 V 68" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 384,300 V 312 Q 384,320 392,320 H 478 Q 486,320 486,328 V 380" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 490,480 V 493 Q 490,500 483,500 H 483 Q 476,500 476,507 V 544" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#24-event-sourcing-cqrs-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 419,612 V 624 Q 419,632 411,632 H 264 Q 256,632 256,640 V 732" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,612 V 642 Q 472,648 466,648 H 466 Q 460,648 460,654 V 732" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 525,612 V 656 Q 525,664 533,664 H 642 Q 650,664 650,672 V 724" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 503,136 V 180 Q 503,188 511,188 H 568 Q 576,188 576,196 V 232" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 580,300 V 328 Q 580,336 588,336 H 804 Q 812,336 812,344 V 672 Q 812,680 804,680 H 726 Q 718,680 718,688 V 724" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-0-0-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 490,480 V 493 Q 490,500 483,500 H 483 Q 476,500 476,507 V 544"/>
        <rect class="dd-mask" x="415" y="188" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="443" y="197" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COMMANDS</text>
        <rect class="dd-mask" x="274" y="31" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="314" y="40" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">202 ACCEPTED</text>
        <rect class="dd-mask" x="385" y="327" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="435" y="336" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VALIDATE + APPL…</text>
        <rect class="dd-mask" x="484" y="516" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="534" y="525" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EVENTS PUBLISHED</text>
        <rect class="dd-mask" x="514" y="169" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="540" y="178" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">QUERIES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client Apps">
          <rect class="dd-mask" x="404" y="68" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="404" y="68" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="412" y="74" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="428" y="83" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="105" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client Apps</text>
          <text class="dd-txt-muted" x="480" y="123" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Web / Mobile)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Command Service, Query Service">
          <rect class="dd-mask" x="308" y="232" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="232" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="316" y="238" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="330" y="247" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="384" y="269" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Command Service</text>
          <text class="dd-txt-muted" x="384" y="287" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Write Side)</text>
          <rect class="dd-mask" x="500" y="232" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="232" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="238" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="247" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="576" y="269" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query Service</text>
          <text class="dd-txt-muted" x="576" y="287" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Read Side)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Event Store (Append-Only Log)">
          <rect class="dd-mask" x="368" y="380" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="380" width="228" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="386" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="394" y="395" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="482" y="419" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Store (Append-Only</text>
          <text class="dd-txt-ink" x="482" y="434" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Log)</text>
          <text class="dd-txt-muted" x="482" y="452" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL / EventStoreDB / Apache</text>
          <text class="dd-txt-muted" x="482" y="465" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Kafka</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Event Bus / Message Broker">
          <rect class="dd-mask" x="368" y="544" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="368" y="544" width="224" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="376" y="550" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="394" y="559" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="581" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Bus / Message Broker</text>
          <text class="dd-txt-muted" x="480" y="599" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Kafka / RabbitMQ)</text>
          <text class="dd-wm-accent" x="584" y="606" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Projection Builders, Saga Coordinator, Read Models / Projections">
          <rect class="dd-mask" x="168" y="732" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="168" y="732" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="176" y="738" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="190" y="747" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="256" y="769" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Projection Builders</text>
          <text class="dd-txt-muted" x="256" y="787" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Subscriptions)</text>
          <rect class="dd-mask" x="384" y="732" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="732" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="738" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="406" y="747" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="460" y="769" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Saga Coordinator</text>
          <text class="dd-txt-muted" x="460" y="787" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Process Manager)</text>
          <rect class="dd-mask" x="576" y="724" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="576" y="724" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="584" y="730" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="598" y="739" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="684" y="763" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Read Models / Projections</text>
          <text class="dd-txt-muted" x="684" y="781" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(PostgreSQL / Redis /</text>
          <text class="dd-txt-muted" x="684" y="794" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Elasticsearch)</text>
        </g>
        <line class="dd-rule" x1="40" y1="840" x2="920" y2="840" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="856" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="868" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="876" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="868" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="876" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="265" y="868" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="876" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="868" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="876" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Command Processing Flow

```html preview title="Command Processing Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Command Processing Flow</title>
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
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>Command Processing Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 700" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="24-event-sourcing-cqrs-1-1-title 24-event-sourcing-cqrs-1-1-desc">
        <title id="24-event-sourcing-cqrs-1-1-title">Command Processing Flow</title>
        <desc id="24-event-sourcing-cqrs-1-1-desc">Sequence diagram for Command Processing Flow illustrating relationships across Client, Command Service, Event Store, Event Bus.</desc>
        <defs>
          <pattern id="24-event-sourcing-cqrs-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="24-event-sourcing-cqrs-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#24-event-sourcing-cqrs-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="162" y1="92" x2="162" y2="624" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="358" y1="92" x2="358" y2="624" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="554" y1="92" x2="554" y2="624" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="750" y1="92" x2="750" y2="624" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Client to Command Service">
          <line class="dd-line-link" x1="162" y1="136" x2="358" y2="136" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-1-1-arrow-link)"/>
          <rect class="dd-mask" x="212" y="117" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="260" y="126" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /COMMANDS/</text>
          <line class="dd-line-muted" x1="358" y1="184" x2="554" y2="184" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-1-1-arrow)"/>
          <rect class="dd-mask" x="414" y="165" width="84" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="174" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOAD SNAPSHOT</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Event Store to Command Service">
          <line class="dd-line-muted" x1="554" y1="232" x2="358" y2="232" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#24-event-sourcing-cqrs-1-1-arrow)"/>
          <rect class="dd-mask" x="414" y="213" width="84" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="222" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SNAPSHOT V=50</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Command Service to Event Store">
          <line class="dd-line-muted" x1="358" y1="280" x2="554" y2="280" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-1-1-arrow)"/>
          <rect class="dd-mask" x="406" y="261" width="100" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="270" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOAD EVENTS V51+</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Event Store to Command Service">
          <line class="dd-line-muted" x1="554" y1="328" x2="358" y2="328" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#24-event-sourcing-cqrs-1-1-arrow)"/>
          <rect class="dd-mask" x="414" y="309" width="84" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="318" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EVENTS 51..55</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Command Service to Command Service">
          <path class="dd-line-muted" d="M 358 376 H 394 V 400 H 360" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-1-1-arrow)"/>
          <rect class="dd-mask" x="402" y="382" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="464" y="391" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RECONSTRUCT STATE &amp;…</text>
          <line class="dd-line-muted" x1="358" y1="432" x2="554" y2="432" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-1-1-arrow)"/>
          <rect class="dd-mask" x="394" y="413" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="422" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">APPEND EVENT (VERSI…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Event Store to Command Service">
          <line class="dd-line-muted" x1="554" y1="480" x2="358" y2="480" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#24-event-sourcing-cqrs-1-1-arrow)"/>
          <rect class="dd-mask" x="410" y="461" width="92" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="470" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OK, POSITION=N</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Event Store to Event Bus">
          <line class="dd-line-muted" x1="554" y1="528" x2="750" y2="528" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-1-1-arrow)"/>
          <rect class="dd-mask" x="610" y="509" width="84" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="652" y="518" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUBLISH EVENT</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Command Service to Client">
          <line class="dd-line-accent" x1="358" y1="576" x2="162" y2="576" stroke="#bf4520" stroke-width="1.4" marker-end="url(#24-event-sourcing-cqrs-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="198" y="557" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="260" y="566" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">202 ACCEPTED {VERSI…</text>
        </g>
        <rect class="dd-mask" x="92" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="92" y="32" width="140" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="100" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="118" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="162" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client</text>
        <rect class="dd-mask" x="288" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="288" y="32" width="140" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="296" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="312" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="358" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Command Service</text>
        <rect class="dd-mask" x="484" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="484" y="32" width="140" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="492" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="510" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
        <text class="dd-txt-ink" x="554" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Store</text>
        <rect class="dd-mask" x="680" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="680" y="32" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="688" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="706" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
        <text class="dd-txt-ink" x="750" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Bus</text>
        <line class="dd-rule" x1="40" y1="648" x2="920" y2="648" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="664" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="680" x2="68" y2="680" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="683" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="680" x2="212" y2="680" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#24-event-sourcing-cqrs-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="683" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="680" x2="352" y2="680" stroke="#bf4520" stroke-width="1.4" marker-end="url(#24-event-sourcing-cqrs-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="683" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### Read Side / Projection Flow

```html preview title="Read Side / Projection Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Read Side / Projection Flow</title>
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
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>Read Side / Projection Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 604" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="24-event-sourcing-cqrs-2-2-title 24-event-sourcing-cqrs-2-2-desc">
        <title id="24-event-sourcing-cqrs-2-2-title">Read Side / Projection Flow</title>
        <desc id="24-event-sourcing-cqrs-2-2-desc">Sequence diagram for Read Side / Projection Flow illustrating relationships across Event Store, Event Bus, Projection Builder, Read Model DB.</desc>
        <defs>
          <pattern id="24-event-sourcing-cqrs-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="24-event-sourcing-cqrs-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#24-event-sourcing-cqrs-2-2-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="150" y1="92" x2="150" y2="528" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="346" y1="92" x2="346" y2="528" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="552" y1="92" x2="552" y2="528" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="758" y1="92" x2="758" y2="528" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Event Store to Event Bus">
          <line class="dd-line-link" x1="150" y1="136" x2="346" y2="136" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-2-2-arrow-link)"/>
          <rect class="dd-mask" x="216" y="117" width="64" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="248" y="126" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NEW EVENT</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Event Bus to Projection Builder">
          <line class="dd-line-muted" x1="346" y1="184" x2="552" y2="184" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-2-2-arrow)"/>
          <rect class="dd-mask" x="387" y="165" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="449" y="174" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DELIVER TO SUBSCRIB…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Projection Builder to Read Model DB">
          <line class="dd-line-muted" x1="552" y1="232" x2="758" y2="232" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-2-2-arrow)"/>
          <rect class="dd-mask" x="607" y="213" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="655" y="222" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOAD CHECKPOINT</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Read Model DB to Projection Builder">
          <line class="dd-line-muted" x1="758" y1="280" x2="552" y2="280" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#24-event-sourcing-cqrs-2-2-arrow)"/>
          <rect class="dd-mask" x="609" y="261" width="92" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="655" y="270" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POSITION = N-1</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Projection Builder to Projection Builder">
          <path class="dd-line-muted" d="M 552 328 H 588 V 352 H 554" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-2-2-arrow)"/>
          <rect class="dd-mask" x="596" y="334" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="658" y="343" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HANDLE EVENT &amp; UPDA…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Projection Builder to Read Model DB">
          <line class="dd-line-muted" x1="552" y1="384" x2="758" y2="384" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-2-2-arrow)"/>
          <rect class="dd-mask" x="597" y="365" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="655" y="374" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UPSERT ROWS &amp; SAVE…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Read Model DB to Projection Builder">
          <line class="dd-line-muted" x1="758" y1="432" x2="552" y2="432" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#24-event-sourcing-cqrs-2-2-arrow)"/>
          <rect class="dd-mask" x="639" y="413" width="32" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="655" y="422" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ACK</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Projection Builder to Event Bus">
          <line class="dd-line-accent" x1="552" y1="480" x2="346" y2="480" stroke="#bf4520" stroke-width="1.4" marker-end="url(#24-event-sourcing-cqrs-2-2-arrow-accent)"/>
          <rect class="dd-mask" x="415" y="461" width="68" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="449" y="470" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ACK TO BUS</text>
        </g>
        <rect class="dd-mask" x="80" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="80" y="32" width="140" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="88" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="106" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="150" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Store</text>
        <rect class="dd-mask" x="276" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="276" y="32" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="284" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="302" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
        <text class="dd-txt-ink" x="346" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Bus</text>
        <rect class="dd-mask" x="472" y="32" width="160" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="472" y="32" width="160" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="480" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="496" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="552" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Projection Builder</text>
        <rect class="dd-mask" x="688" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="688" y="32" width="140" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="696" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="710" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
        <text class="dd-txt-ink" x="758" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Read Model DB</text>
        <line class="dd-rule" x1="40" y1="552" x2="920" y2="552" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="568" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="584" x2="68" y2="584" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-2-2-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="587" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="584" x2="212" y2="584" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#24-event-sourcing-cqrs-2-2-arrow)"/>
        <text class="dd-txt-muted" x="220" y="587" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="584" x2="352" y2="584" stroke="#bf4520" stroke-width="1.4" marker-end="url(#24-event-sourcing-cqrs-2-2-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="587" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

---

## 5. Deep Dive Sections

### 5.1 Event Sourcing Fundamentals

Event Sourcing is an architectural pattern where the state of an aggregate is derived entirely from a sequence of events, rather than storing the current state directly.

**Core Principle: The Event Log IS the Source of Truth**

```
Traditional CRUD:                    Event Sourcing:
+------------------+                 +----------------------------------+
| orders table     |                 | events table                     |
+------------------+                 +----------------------------------+
| id | status|total|                 | pos | type        | payload      |
|----|-------|-----|                 |-----|-------------|--------------|
| 1  | PAID  |110  |  <-- current    |  1  | OrderCreated| {cust:5678}  |
+------------------+                 |  2  | ItemAdded   | {qty:2,p:30} |
                                     |  3  | ItemAdded   | {qty:1,p:50} |
 History: GONE                       |  4  | OrderPaid   | {txn:888}    |
                                     +----------------------------------+
                                      Current state = REPLAY of events
```

**State Reconstruction Algorithm**

```python
def load_aggregate(aggregate_id: str) -> Order:
    # Step 1: Try to load the latest snapshot
    snapshot = snapshot_store.get_latest(aggregate_id)

    if snapshot:
        # Start from snapshot state
        order = Order.from_snapshot(snapshot.state)
        start_version = snapshot.version + 1
    else:
        # Start from empty state
        order = Order()
        start_version = 0

    # Step 2: Load events after the snapshot version
    events = event_store.load(
        aggregate_id=aggregate_id,
        from_version=start_version
    )

    # Step 3: Apply each event in order
    for event in events:
        order.apply(event)

    return order

class Order:
    def apply(self, event: Event) -> None:
        # Dispatch to the correct event handler
        handler_name = f"on_{event.event_type}"
        handler = getattr(self, handler_name, None)
        if handler:
            handler(event.payload)
        self.version = event.version

    def on_OrderCreated(self, payload):
        self.customer_id = payload['customerId']
        self.currency = payload['currency']
        self.status = 'CREATED'
        self.items = []
        self.total = 0

    def on_ItemAdded(self, payload):
        self.items.append({
            'line_item_id': payload['lineItemId'],
            'product_id': payload['productId'],
            'quantity': payload['quantity'],
            'unit_price': payload['unitPrice']
        })
        self.total += payload['quantity'] * payload['unitPrice']

    def on_OrderPaid(self, payload):
        self.status = 'PAID'
        self.transaction_id = payload['transactionId']
```

**Benefits of Event Sourcing**

```
+----------------------------------+------------------------------------------+
| Benefit                          | Explanation                              |
+----------------------------------+------------------------------------------+
| Complete audit trail             | Every change is recorded with who/when   |
| Time-travel queries              | Reconstruct state at any point in time   |
| Event-driven integration         | Publish events to downstream systems     |
| Debugging by replay              | Reproduce bugs by replaying event stream |
| New projections on demand        | Build new views from historical events   |
| Temporal decoupling              | Consumers process at their own pace      |
+----------------------------------+------------------------------------------+
```

---

### 5.2 CQRS Pattern: Command Side vs Query Side

CQRS (Command Query Responsibility Segregation) separates the write model (commands) from the read model (queries). This allows each side to be optimized independently.

```html preview title="2 CQRS Pattern: Command Side vs Query Side"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 CQRS Pattern: Command Side vs Query Side</title>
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
    <h1>2 CQRS Pattern: Command Side vs Query Side</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 948" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="24-event-sourcing-cqrs-3-3-title 24-event-sourcing-cqrs-3-3-desc">
        <title id="24-event-sourcing-cqrs-3-3-title">2 CQRS Pattern: Command Side vs Query Side</title>
        <desc id="24-event-sourcing-cqrs-3-3-desc">Architecture diagram for 5.2 CQRS Pattern: Command Side vs Query Side illustrating relationships across Command Handlers - Validate input - Load aggregate - Check invariants - Emit events, Event Store (Source of Truth), </desc>
        <defs>
          <pattern id="24-event-sourcing-cqrs-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="24-event-sourcing-cqrs-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#24-event-sourcing-cqrs-3-3-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="348" y="48" width="264" height="300" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="360" y="52" width="124" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="422" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">WRITE SIDE (COMMAND)</text>
        <rect class="dd-zone" x="352" y="408" width="256" height="472" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="364" y="412" width="108" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="418" y="421" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">READ SIDE (QUERY)</text>
        <path class="dd-line-accent" d="M 480,160 V 196 H 484 V 264" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#24-event-sourcing-cqrs-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 476,332 V 362 Q 476,368 482,368 H 482 Q 488,368 488,374 V 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 472,504 V 532 Q 472,540 480,540 H 484 Q 492,540 492,548 V 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 482,676 V 705 Q 482,712 475,712 H 475 Q 468,712 468,719 V 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-3-3-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,160 V 196 H 484 V 264"/>
        <rect class="dd-mask" x="492" y="224" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="516" y="233" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EVENTS</text>
        <rect class="dd-mask" x="496" y="396" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="520" y="405" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EVENTS</text>
        <rect class="dd-mask" x="500" y="568" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="526" y="577" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UPSERTS</text>
        <rect class="dd-mask" x="476" y="740" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="510" y="749" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">READ MODEL</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Command Handlers">
          <rect class="dd-mask" x="364" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="364" y="76" width="232" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="372" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="390" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="480" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Command Handlers</text>
          <text class="dd-txt-muted" x="480" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Validate input · - Load aggregate ·</text>
          <text class="dd-txt-muted" x="480" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Check invariants · - Emit events</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Event Store">
          <rect class="dd-mask" x="404" y="264" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="264" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="270" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="428" y="279" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="301" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Store</text>
          <text class="dd-txt-muted" x="480" y="319" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Source of Truth)</text>
          <text class="dd-wm-accent" x="548" y="326" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Projection Engine">
          <rect class="dd-mask" x="400" y="436" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="436" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="442" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="451" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="473" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Projection Engine</text>
          <text class="dd-txt-muted" x="480" y="491" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Event Handlers)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Read Database">
          <rect class="dd-mask" x="376" y="608" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="376" y="608" width="212" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="384" y="614" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="623" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="482" y="645" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Read Database</text>
          <text class="dd-txt-muted" x="482" y="663" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Denormalized, Query-Optimized)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Query Handlers">
          <rect class="dd-mask" x="368" y="780" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="780" width="224" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="786" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="394" y="795" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="819" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query Handlers</text>
          <text class="dd-txt-muted" x="480" y="837" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- No business logic · - Simple DB</text>
          <text class="dd-txt-muted" x="480" y="850" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">selects · - Cached results</text>
        </g>
        <line class="dd-rule" x1="40" y1="896" x2="920" y2="896" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="912" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="924" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="932" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="924" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="932" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="924" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="932" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="385" y="924" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="932" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

**Command Model (Normalized for Consistency)**

```
  Aggregate root enforces all invariants.
  Complex object graph, but only queried to process commands.
  Strong consistency guaranteed within an aggregate.
```

**Query Model (Denormalized for Performance)**

```
  Flat, query-optimized structures.
  Multiple views of the same data for different use cases.
  Eventual consistency acceptable (read lag typically < 1s).
  Can use different databases per projection:
    - PostgreSQL for relational queries
    - Redis for counters and leaderboards
    - Elasticsearch for full-text search
    - ClickHouse for analytics
```

---

### 5.3 Event Store Design

The event store is the most critical component. It must provide:

```
REQUIREMENTS:
  1. Append-only writes (no update, no delete)
  2. Strong ordering per aggregate (version number)
  3. Global ordering for projection processing
  4. Optimistic concurrency control (version check)
  5. Efficient range reads by aggregate
  6. Global position-based reads for subscriptions

TECHNOLOGIES:
  +---------------------+--------------------------------------------------+
  | EventStoreDB        | Purpose-built, native event sourcing support     |
  | Apache Kafka        | High-throughput, partition-per-aggregate-type    |
  | PostgreSQL          | Reliable, with UNIQUE constraint for concurrency |
  | DynamoDB            | Serverless, conditional writes for concurrency   |
  | Apache Cassandra    | High-write throughput, eventual consistency      |
  +---------------------+--------------------------------------------------+
```

**Optimistic Concurrency with PostgreSQL**

```sql
-- Append event ONLY when current aggregate version == $4 (expected_version).
-- $4 = -1 means stream must not exist yet (first event gets version = 0).
-- Two concurrent writers passing the same expected_version both compute
-- version = $4 + 1, so UNIQUE (aggregate_type, aggregate_id, version)
-- guarantees one commits and the loser fails with a unique-violation / 0 rows.
INSERT INTO events (
    event_id, aggregate_type, aggregate_id,
    version, event_type, payload, metadata
)
SELECT
    $1, $2, $3,
    $4 + 1,
    $5, $6, $7
WHERE (
    SELECT COALESCE(MAX(version), -1)
    FROM events
    WHERE aggregate_type = $2 AND aggregate_id = $3
) = $4
ON CONFLICT ON CONSTRAINT uq_aggregate_version DO NOTHING
RETURNING version, global_position;

-- If 0 rows returned -> expected_version mismatch or concurrent write won -> raise 409 Conflict
```

```python
class PostgresEventStore:
    def __init__(self, pool):
        self.pool = pool

    def append(
        self,
        aggregate_type: str,
        aggregate_id: str,
        events: list[Event],
        expected_version: int,
    ) -> int:
        with self.pool.connection() as conn:
            with conn.transaction():
                # Verify current stream head matches expected_version (-1 for new stream)
                row = conn.execute(
                    """SELECT COALESCE(MAX(version), -1) AS current_version
                       FROM events
                       WHERE aggregate_type = %s AND aggregate_id = %s""",
                    (aggregate_type, aggregate_id),
                ).fetchone()
                current_version = row["current_version"]
                if current_version != expected_version:
                    raise ConcurrencyConflictError(current_version, expected_version)

                next_version = expected_version
                for event in events:
                    next_version += 1
                    try:
                        conn.execute(
                            """INSERT INTO events (
                                   event_id, aggregate_type, aggregate_id,
                                   version, event_type, payload, metadata
                               ) VALUES (%s, %s, %s, %s, %s, %s, %s)""",
                            (
                                event.event_id,
                                aggregate_type,
                                aggregate_id,
                                next_version,
                                event.event_type,
                                json.dumps(event.payload),
                                json.dumps(event.metadata),
                            ),
                        )
                    except UniqueViolation as exc:
                        # uq_aggregate_version (aggregate_type, aggregate_id, version)
                        # caught a concurrent writer racing at the exact same version
                        raise ConcurrencyConflictError(next_version, expected_version) from exc

                return next_version
```

**EventStoreDB Append Pattern**

```csharp
// EventStoreDB native client (C#)
var eventData = new EventData(
    Uuid.NewUuid(),
    "OrderCreated",
    JsonSerializer.SerializeToUtf8Bytes(payload),
    JsonSerializer.SerializeToUtf8Bytes(metadata)
);

// StreamRevision.None = must not exist
// StreamRevision.Any = no concurrency check
// new StreamRevision(5) = expect version 5
await client.AppendToStreamAsync(
    streamName: $"Order-{orderId}",
    expectedRevision: new StreamRevision(expectedVersion),
    events: new[] { eventData }
);
```

---

### 5.4 Aggregate Pattern

An aggregate is a cluster of domain objects that is treated as a single unit. The aggregate root enforces all business invariants.

```
+----------------------------------------+
|         Order Aggregate                |
|                                        |
|  Root: Order                           |
|  +----------------------------------+  |
|  | id: UUID                         |  |
|  | customerId: UUID                  |  |
|  | status: OrderStatus              |  |
|  | items: List<LineItem>            |  |
|  | version: int                     |  |
|  +----------------------------------+  |
|                                        |
|  Children: LineItem[]                  |
|  +----------------------------------+  |
|  | lineItemId: UUID                 |  |
|  | productId: UUID                  |  |
|  | quantity: int                    |  |
|  | unitPrice: decimal               |  |
|  +----------------------------------+  |
|                                        |
|  INVARIANTS:                           |
|  - Cannot add items to PAID order      |
|  - Cannot pay empty order              |
|  - Total must match sum of items       |
|  - Cannot cancel already-paid order   |
+----------------------------------------+
```

**Command Handler + Aggregate Pattern**

```python
class OrderCommandHandler:
    def __init__(self, event_store, snapshot_store):
        self.event_store = event_store
        self.snapshot_store = snapshot_store

    def handle_add_item(self, command: AddItemCommand):
        # 1. Load aggregate (snapshot + events)
        order = self._load_order(command.aggregate_id)

        # 2. Validate expected version (optimistic concurrency)
        if order.version != command.expected_version:
            raise ConcurrencyConflictError(order.version, command.expected_version)

        # 3. Execute business logic (returns events, does not mutate)
        new_events = order.add_item(
            product_id=command.product_id,
            quantity=command.quantity,
            unit_price=command.unit_price
        )

        # 4. Persist events
        self.event_store.append(
            aggregate_id=command.aggregate_id,
            events=new_events,
            expected_version=command.expected_version
        )

        # 5. Maybe create snapshot
        if (order.version + len(new_events)) % SNAPSHOT_FREQUENCY == 0:
            final_state = order.apply_all(new_events)
            self.snapshot_store.save(final_state.to_snapshot())

class Order:
    def add_item(self, product_id, quantity, unit_price) -> List[Event]:
        # Guard: enforce invariants BEFORE emitting event
        if self.status != OrderStatus.CREATED:
            raise InvalidOperationError(
                f"Cannot add items to order in status {self.status}"
            )
        if quantity <= 0:
            raise ValidationError("Quantity must be positive")

        # Return event (do not apply yet)
        return [Event(
            event_type="ItemAdded",
            payload={
                "lineItemId": str(uuid4()),
                "productId": product_id,
                "quantity": quantity,
                "unitPrice": float(unit_price)
            }
        )]
```

---

### 5.5 Projections: Building Read-Optimized Views

A projection is an event handler that consumes the event stream and maintains a read-optimized view.

```python
class OrderSummaryProjection:
    """
    Subscribes to all Order events and maintains the order_summary table.
    Processes events in global_position order.
    """

    HANDLED_EVENTS = {
        'OrderCreated', 'ItemAdded', 'OrderConfirmed',
        'OrderPaid', 'OrderCancelled'
    }

    def __init__(self, db, checkpoint_store):
        self.db = db
        self.checkpoint_store = checkpoint_store

    def run(self):
        checkpoint = self.checkpoint_store.get('OrderSummaryProjection')
        start_position = checkpoint.last_position + 1

        # Subscribe to event stream from checkpoint
        for event in self.event_store.subscribe_from(start_position):
            if event.event_type in self.HANDLED_EVENTS:
                self._handle(event)
            self._save_checkpoint(event.global_position)

    def _handle(self, event: Event):
        handler = getattr(self, f'on_{event.event_type}', None)
        if handler:
            handler(event)

    def on_OrderCreated(self, event):
        self.db.execute("""
            INSERT INTO order_summary
                (order_id, customer_id, status, currency,
                 item_count, total_amount, created_at,
                 last_event_version, last_event_id, checkpoint_position)
            VALUES ($1, $2, 'CREATED', $3, 0, 0, $4, $5, $6, $7)
            ON CONFLICT (order_id) DO NOTHING
        """, [
            event.aggregate_id,
            event.payload['customerId'],
            event.payload['currency'],
            event.occurred_at,
            event.version,
            event.event_id,
            event.global_position
        ])

    def on_ItemAdded(self, event):
        self.db.execute("""
            UPDATE order_summary SET
                item_count = item_count + $2,
                total_amount = total_amount + ($3 * $4),
                last_event_version = $5,
                last_event_id = $6,
                checkpoint_position = $7
            WHERE order_id = $1
        """, [
            event.aggregate_id,
            event.payload['quantity'],
            event.payload['quantity'],
            event.payload['unitPrice'],
            event.version,
            event.event_id,
            event.global_position
        ])

    def on_OrderPaid(self, event):
        self.db.execute("""
            UPDATE order_summary SET
                status = 'PAID',
                paid_at = $2,
                last_event_version = $3,
                last_event_id = $4,
                checkpoint_position = $5
            WHERE order_id = $1
        """, [
            event.aggregate_id,
            event.occurred_at,
            event.version,
            event.event_id,
            event.global_position
        ])
```

**Multiple Projections from Same Event Stream**

```
Event Stream (global order):
  pos=1: OrderCreated (order-A)
  pos=2: ItemAdded (order-A)
  pos=3: OrderCreated (order-B)
  pos=4: OrderPaid (order-A)
  pos=5: ItemAdded (order-B)

Projection 1: OrderSummary       (checkpoint at pos=4)
  +-------------------+
  | order-A: PAID,$60 |
  | order-B: CREATED  |
  +-------------------+

Projection 2: CustomerOrderCount (checkpoint at pos=5)
  +--------------------+
  | cust-X: 2 orders   |
  +--------------------+

Projection 3: Analytics/Revenue  (checkpoint at pos=4)
  +---------------------+
  | Jan-2024: $60       |
  +---------------------+

Each projection has its OWN checkpoint and processes independently.
```

---

### 5.6 Snapshot Optimization

Without snapshots, loading a high-version aggregate requires replaying all events from the beginning.

```
WITHOUT SNAPSHOTS (version=10,000):
  Load 10,000 events from DB -> Apply 10,000 events -> Current state
  Cost: O(N) where N = event count

WITH SNAPSHOTS (snapshot at v=9,900, then 100 more events):
  Load 1 snapshot + 100 events -> Apply 100 events -> Current state
  Cost: O(S) where S = snapshot frequency

SNAPSHOT FREQUENCY OPTIMIZATION:
  +------------------+------------------+------------------+
  | Frequency        | Load time saved  | Storage overhead |
  +------------------+------------------+------------------+
  | Every 10 events  | 90%              | High (many snaps)|
  | Every 100 events | 99%              | Medium           |
  | Every 1000 events| 99.9%            | Low              |
  +------------------+------------------+------------------+
  Recommendation: Every 100-500 events depending on aggregate complexity
```

**Snapshot Creation Strategy**

```python
class SnapshotStrategy:
    SNAPSHOT_THRESHOLD = 100  # Create snapshot every 100 events

    def should_snapshot(self, aggregate: Aggregate) -> bool:
        # Snapshot if version crossed a threshold boundary
        return aggregate.version % self.SNAPSHOT_THRESHOLD == 0

    def create_snapshot(self, aggregate: Aggregate) -> Snapshot:
        return Snapshot(
            aggregate_type=aggregate.__class__.__name__,
            aggregate_id=aggregate.id,
            version=aggregate.version,
            state=aggregate.to_dict(),
            state_schema_version=aggregate.SCHEMA_VERSION
        )

class Order:
    SCHEMA_VERSION = 2  # Increment when state shape changes

    def to_dict(self) -> dict:
        return {
            'customerId': self.customer_id,
            'status': self.status.value,
            'currency': self.currency,
            'items': [item.to_dict() for item in self.items],
            'total': float(self.total)
        }

    @classmethod
    def from_snapshot(cls, snapshot: Snapshot) -> 'Order':
        # Handle schema migrations if snapshot is old version
        state = cls._migrate_snapshot(snapshot.state, snapshot.state_schema_version)
        order = cls()
        order.customer_id = state['customerId']
        order.status = OrderStatus(state['status'])
        order.currency = state['currency']
        order.items = [LineItem.from_dict(i) for i in state['items']]
        order.total = Decimal(str(state['total']))
        order.version = snapshot.version
        return order
```

---

### 5.7 Eventual Consistency: Read Model Lag

The read model lags behind the write model. This is acceptable for most use cases but requires careful handling.

```
Timeline:
  T=0ms:  Command received by Command Service
  T=5ms:  Event appended to Event Store
  T=5ms:  Event published to Kafka
  T=10ms: Projection Builder receives event
  T=15ms: Projection Builder updates Read Model DB
  T=15ms: Read Model is now consistent

  Client reads at T=12ms:
    -> Sees OLD state (read model not yet updated)
    -> This is the "eventual consistency window" (~15ms typical)

STRATEGIES TO HANDLE READ LAG:

1. Read Your Own Writes (RYOW):
   - Return updated state in command response
   - Client uses returned state for immediate feedback
   - Avoids the need to query the read model immediately

2. Optimistic UI:
   - Client applies expected change locally
   - Reconciles when server confirms

3. Versioned reads:
   GET /queries/orders/{id}?minVersion=56
   -> Query service waits until read model version >= 56
   -> Polling or server-sent events to signal readiness

4. Explicit consistency tokens:
   POST /commands/orders -> returns { eventId: "evt-xxx" }
   GET /queries/orders/{id}?afterEvent=evt-xxx
   -> Returns 202 with Retry-After if not yet consistent
```

---

### 5.8 Saga Pattern: Distributed Transaction Coordination

Sagas coordinate multi-step business processes across aggregate boundaries or services using events.

```html preview title="8 Saga Pattern: Distributed Transaction Coordination"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>8 Saga Pattern: Distributed Transaction Coordination</title>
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
    <h1>8 Saga Pattern: Distributed Transaction Coordination</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 748" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="24-event-sourcing-cqrs-4-4-title 24-event-sourcing-cqrs-4-4-desc">
        <title id="24-event-sourcing-cqrs-4-4-title">8 Saga Pattern: Distributed Transaction Coordination</title>
        <desc id="24-event-sourcing-cqrs-4-4-desc">Architecture diagram for 5.8 Saga Pattern: Distributed Transaction Coordination illustrating relationships across OrderCreated, 1. Reserve Inventory, 2. Charge Payment, Compensate: Cancel Order and 3 related components.</desc>
        <defs>
          <pattern id="24-event-sourcing-cqrs-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="24-event-sourcing-cqrs-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#24-event-sourcing-cqrs-4-4-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,112 V 129 Q 480,132 483,132 H 483 Q 486,132 486,135 V 176" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#24-event-sourcing-cqrs-4-4-arrow-accent)"/>
        <path class="dd-line-muted" d="M 454,240 V 252 Q 454,260 446,260 H 392 Q 384,260 384,268 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 510,240 V 268 Q 510,276 518,276 H 572 Q 580,276 580,284 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 359,384 V 404 Q 359,408 363,408 H 364 Q 368,408 368,412 V 468" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 409,384 V 416 Q 409,424 417,424 H 568 Q 576,424 576,432 V 468" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 372,532 V 548 Q 372,556 380,556 H 468 Q 476,556 476,564 V 600" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-4-4-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,112 V 129 Q 480,132 483,132 H 483 Q 486,132 486,135 V 176"/>
        <rect class="dd-mask" x="407" y="267" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="419" y="276" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OK</text>
        <rect class="dd-mask" x="527" y="257" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="545" y="266" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FAIL</text>
        <rect class="dd-mask" x="376" y="432" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="388" y="441" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OK</text>
        <rect class="dd-mask" x="474" y="405" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="492" y="414" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FAIL</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: OrderCreated">
          <rect class="dd-mask" x="404" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OrderCreated</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 1. Reserve Inventory">
          <rect class="dd-mask" x="392" y="176" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="392" y="176" width="180" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="400" y="182" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="416" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="482" y="219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Reserve Inventory</text>
          <text class="dd-wm-accent" x="564" y="234" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 2. Charge Payment, Compensate">
          <rect class="dd-mask" x="304" y="320" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="304" y="320" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="312" y="326" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="326" y="335" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="384" y="363" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. Charge Payment</text>
          <rect class="dd-mask" x="504" y="320" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="320" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="512" y="326" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="526" y="335" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="580" y="357" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Compensate</text>
          <text class="dd-txt-muted" x="580" y="375" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cancel Order</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 3. Ship Order, Compensate">
          <rect class="dd-mask" x="292" y="468" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="468" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="474" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="483" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="511" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. Ship Order</text>
          <rect class="dd-mask" x="484" y="468" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="484" y="468" width="184" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="492" y="474" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="506" y="483" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="576" y="505" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Compensate</text>
          <text class="dd-txt-muted" x="576" y="523" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Refund + Release Inventory</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 4. Complete">
          <rect class="dd-mask" x="404" y="600" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="600" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="606" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="615" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="643" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4. Complete</text>
        </g>
        <line class="dd-rule" x1="40" y1="696" x2="920" y2="696" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="712" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="724" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="732" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="724" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="732" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

**Saga Coordinator Implementation**

```python
class OrderFulfillmentSaga:
    """
    Choreography-based Saga: each service listens for events
    and reacts by publishing commands/events.

    Orchestration-based Saga: central coordinator sends commands.
    """

    class State(Enum):
        STARTED = "STARTED"
        INVENTORY_RESERVED = "INVENTORY_RESERVED"
        PAYMENT_CHARGED = "PAYMENT_CHARGED"
        SHIPPED = "SHIPPED"
        COMPLETED = "COMPLETED"
        COMPENSATING = "COMPENSATING"
        FAILED = "FAILED"

    def handle_order_created(self, event):
        saga = self._create_saga(event.aggregate_id)
        # Send command to inventory service
        self.command_bus.send(ReserveInventoryCommand(
            saga_id=saga.id,
            order_id=event.aggregate_id,
            items=event.payload['items']
        ))
        self._transition(saga, self.State.STARTED)

    def handle_inventory_reserved(self, event):
        saga = self._load_saga(event.payload['sagaId'])
        if saga.state != self.State.STARTED:
            return  # Idempotent: already processed

        self.command_bus.send(ChargePaymentCommand(
            saga_id=saga.id,
            order_id=saga.order_id,
            amount=event.payload['totalAmount']
        ))
        self._transition(saga, self.State.INVENTORY_RESERVED)

    def handle_inventory_reservation_failed(self, event):
        saga = self._load_saga(event.payload['sagaId'])
        # Compensate: cancel the order
        self.command_bus.send(CancelOrderCommand(
            order_id=saga.order_id,
            reason="InventoryUnavailable"
        ))
        self._transition(saga, self.State.FAILED)

    def handle_payment_failed(self, event):
        saga = self._load_saga(event.payload['sagaId'])
        # Compensate: release reserved inventory
        self.command_bus.send(ReleaseInventoryCommand(
            saga_id=saga.id,
            order_id=saga.order_id
        ))
        self._transition(saga, self.State.COMPENSATING)
```

---

### 5.9 Event Schema Evolution: Versioning and Upcasting

Events are immutable. When the schema changes, you must upcast old events to the new format.

```
PROBLEM: Event schema changes over time

  OrderCreated v1 (old):               OrderCreated v2 (new):
  {                                     {
    "customerId": "cust-5678",             "customerId": "cust-5678",
    "currency": "USD"                      "currency": "USD",
  }                                        "deliveryAddress": {     <- NEW FIELD
                                             "street": null,        <- Optional,
                                             "city": null           <- backward compat
                                           }
                                         }

UPCASTER CHAIN:
  Read event from store
        |
        v
  +------------------+
  | Is schema v1?    |--YES--> Upcast to v2 -> Upcast to v3 -> current
  +------------------+
        |
       NO
        v
  +------------------+
  | Is schema v2?    |--YES--> Upcast to v3 -> current
  +------------------+
        |
       NO
        v
  Already current version -> use as-is
```

**Upcaster Implementation**

```python
class EventUpcasterChain:
    """
    Chain of responsibility pattern for event migration.
    Events are upcasted lazily when read, not eagerly rewritten.
    """
    def __init__(self):
        self.upcasters: Dict[str, List[Upcaster]] = {}

    def register(self, event_type: str, from_version: int, upcaster: Callable):
        key = f"{event_type}:v{from_version}"
        self.upcasters.setdefault(key, []).append(upcaster)

    def upcast(self, event: RawEvent) -> Event:
        current_version = event.schema_version
        payload = event.payload

        while True:
            key = f"{event.event_type}:v{current_version}"
            upcasters = self.upcasters.get(key, [])
            if not upcasters:
                break
            for upcaster in upcasters:
                payload = upcaster(payload)
            current_version += 1

        return Event(
            event_id=event.event_id,
            event_type=event.event_type,
            schema_version=current_version,
            payload=payload
        )

# Register upcasters
chain = EventUpcasterChain()

def upcast_order_created_v1_to_v2(payload: dict) -> dict:
    """Add deliveryAddress field (optional, defaults to None)"""
    return {
        **payload,
        "deliveryAddress": payload.get("deliveryAddress", {
            "street": None,
            "city": None,
            "country": None
        })
    }

chain.register("OrderCreated", from_version=1, upcaster=upcast_order_created_v1_to_v2)

def upcast_order_created_v2_to_v3(payload: dict) -> dict:
    """Split name into firstName/lastName"""
    full_name = payload.pop("customerName", "")
    parts = full_name.split(" ", 1)
    return {
        **payload,
        "customerFirstName": parts[0] if parts else "",
        "customerLastName": parts[1] if len(parts) > 1 else ""
    }

chain.register("OrderCreated", from_version=2, upcaster=upcast_order_created_v2_to_v3)
```

**Event Versioning Strategies**

```
STRATEGY 1: Weak Schema (no upcasting needed)
  - All fields optional in event payload
  - Consumers handle missing fields gracefully
  - Simple but can hide mistakes

STRATEGY 2: Upcasting (recommended)
  - Old events are upcasted in memory when read
  - New fields added with default values
  - Old schema versions preserved in storage

STRATEGY 3: Event Migration (expensive)
  - Rewrite old events with new schema
  - Breaks immutability principle
  - Only for critical bug fixes

STRATEGY 4: Parallel Event Types
  - Introduce OrderCreatedV2 event type
  - Both projections handle both types
  - Clean break but code duplication
```

---

### 5.10 Idempotent Event Processing

Exactly-once processing guarantees on the read side.

```
PROBLEM: At-least-once delivery means events may be delivered multiple times.
  Event published at T=0
  Projection processes at T=5ms, crashes before saving checkpoint
  Event redelivered at T=10ms
  Projection processes again -> DUPLICATE!

  If on_ItemAdded increments a counter, we get double increment!

SOLUTION 1: Idempotency via last_event_id

  Before processing event:
    Check if event_id already processed (via last_event_id column)
    If already processed: skip (idempotent)
    If not processed: update read model + update checkpoint atomically

  def handle_event_idempotently(event):
      existing = db.query("SELECT last_event_id FROM order_summary WHERE order_id = ?", [order_id])
      if existing and existing.last_event_id == event.event_id:
          return  # Already processed, skip

      db.execute("UPDATE order_summary SET ..., last_event_id = ? WHERE order_id = ?",
                 [event.event_id, order_id])

SOLUTION 2: Database-level idempotency with UPSERT

  def on_ItemAdded(event):
      # Use the event_id as idempotency key
      db.execute("""
          INSERT INTO order_items (order_id, line_item_id, ...)
          VALUES (?, ?, ...)
          ON CONFLICT (order_id, line_item_id) DO NOTHING
      """, [...])  -- Idempotent: second insert is ignored

SOLUTION 3: Transactional outbox (for event publishing)

  Write side atomically:
    BEGIN TRANSACTION
      INSERT INTO events (...)        -- Append event to event store
      INSERT INTO outbox (event_id)   -- Mark for publishing
    COMMIT

  Outbox poller:
    SELECT * FROM outbox WHERE published = FALSE ORDER BY id
    Publish each event to Kafka
    UPDATE outbox SET published = TRUE WHERE event_id = ?
```

---

### 5.11 Event Replay: Rebuilding Projections

One of the most powerful features of Event Sourcing is the ability to rebuild any projection by replaying events.

```
USE CASES FOR REPLAY:
  1. New projection (e.g., new analytics view from day-one data)
  2. Bug fix in projection code -> rebuild from scratch
  3. Time-travel debugging: what was the state at T=2024-01-01?
  4. A/B testing different projection algorithms
  5. Disaster recovery: rebuild read model from event log

REPLAY STRATEGIES:

STRATEGY A: In-place rebuild (downtime acceptable)
  1. Stop projection consumer
  2. Truncate read model table
  3. Replay all events from position 0
  4. Restart consumer at latest position
  5. Total downtime = replay duration

STRATEGY B: Blue-green projection (zero downtime)
  1. Create new "shadow" projection table
  2. Replay all events into shadow table
  3. Once caught up, atomic swap (RENAME TABLE)
  4. Delete old table
  5. Zero downtime

  +------------------+     replay      +---------------------+
  | order_summary    |  <-- still live | order_summary_new   |
  | (production)     |                 | (shadow, rebuilding)|
  +------------------+                 +---------------------+
          |                                      |
          |     swap when caught up              |
          +<-------------------------------------+

STRATEGY C: Versioned projections
  CREATE TABLE order_summary_v2 (...)  -- new schema
  Replay into v2 while v1 serves traffic
  Switch query service to use v2
  Drop v1

TIME-TRAVEL QUERY:
  def state_at(aggregate_id: str, timestamp: datetime) -> Order:
      events = event_store.load(
          aggregate_id=aggregate_id,
          until_timestamp=timestamp  -- stop replaying at this point
      )
      order = Order()
      for event in events:
          order.apply(event)
      return order
```

---

### 5.12 Comparison: Event Sourcing vs Traditional CRUD

```
+----------------------+---------------------------+---------------------------+
| Dimension            | Traditional CRUD          | Event Sourcing            |
+----------------------+---------------------------+---------------------------+
| Storage model        | Current state only        | Full event history        |
| Storage cost         | Low (current state)       | High (grows with history) |
| Auditability         | Requires audit log tables | Built-in, complete        |
| Time-travel queries  | Impossible (data lost)    | Native support            |
| Query flexibility    | High (SQL joins)          | Limited on write side     |
| Read performance     | Fast (direct query)       | Fast with projections     |
| Write performance    | Fast (single UPDATE)      | Fast (INSERT only)        |
| Complexity           | Low                       | High                      |
| Debugging            | Hard (current state only) | Easy (full event history) |
| Integration          | Point-in-time snapshots   | Event-driven, real-time   |
| Schema migration     | ALTER TABLE               | Event upcasting           |
| Concurrency          | Pessimistic/optimistic    | Optimistic (version)      |
| Business alignment   | Table-centric             | Domain event-centric      |
| Team learning curve  | Low                       | High                      |
+----------------------+---------------------------+---------------------------+
```

---

### 5.13 When NOT to Use Event Sourcing

Event Sourcing adds significant complexity. Avoid it when:

```
RED FLAGS (don't use Event Sourcing):
  1. Simple CRUD applications with no audit requirements
     -> A blog post editor does not need event history

  2. High-frequency state updates without business meaning
     -> GPS location updates every second -> just store last known location

  3. Large object storage
     -> Storing file content as events is impractical

  4. Team unfamiliar with DDD/ES concepts
     -> Learning curve is steep; wrong implementation causes severe bugs

  5. Query-heavy systems with complex joins
     -> Traditional relational DB with good indexes may be simpler

  6. Short-lived data (TTL-based)
     -> Session data, temporary caches -> use Redis

  7. Regulatory requirements to delete data (GDPR)
     -> Immutable log makes right-to-erasure complex
     -> Solution: crypto-shredding (encrypt PII, delete encryption key)

GREENFLAGS (use Event Sourcing):
  1. Audit trail is a business requirement (finance, healthcare, legal)
  2. Complex business workflows with rollback/compensation needs
  3. Event-driven integration between microservices
  4. Need to rebuild projections (analytics, reporting flexibility)
  5. Temporal queries (state at a given point in time)
  6. High write throughput (append-only is fast)
  7. Collaborative editing (operational transforms on events)
```

---

### 5.14 Domain-Driven Design (DDD) Connection

Event Sourcing and CQRS fit naturally within DDD's building blocks.

```
DDD BUILDING BLOCKS MAPPED TO EVENT SOURCING:
+-------------------+------------------------------------------------------+
| DDD Concept       | Event Sourcing Role                                  |
+-------------------+------------------------------------------------------+
| Bounded Context   | Service boundary; has its own event store / schema   |
| Aggregate         | Consistency boundary; emits domain events            |
| Domain Event      | The event stored in the event log                    |
| Value Object      | Immutable data in event payloads                     |
| Repository        | Replaced by event-sourced aggregate repository      |
| Application Svc   | Command handler; orchestrates aggregate + event store|
| Domain Service    | Complex domain logic spanning aggregates             |
| Anti-Corruption   | Translates events between bounded contexts           |
| Layer (ACL)       |                                                      |
+-------------------+------------------------------------------------------+

BOUNDED CONTEXT EXAMPLE:
  Order Bounded Context emits:    -> OrderConfirmed (contains order items)
  Inventory Bounded Context:      <- listens, reserves stock
  Fulfillment Bounded Context:    <- listens to InventoryReserved, ships

  Events crossing context boundaries go through integration events
  (may be renamed/transformed to match each context's ubiquitous language)

  +-------------------+   OrderConfirmed    +---------------------+
  |  Order Context    | ------------------> |  Inventory Context  |
  |                   |                     |  (sees: StockReserve|
  |  Order aggregate  |                     |   Request from Order)|
  +-------------------+                     +---------------------+
                                                     |
                                             StockReserved
                                                     v
                                            +---------------------+
                                            |  Fulfillment Context|
                                            +---------------------+
```

---

## 6. Scaling Strategy

### Event Store Partitioning

```
PARTITIONING STRATEGY FOR KAFKA-BACKED EVENT STORE:

  Partition key = aggregate_id
  -> All events for the same aggregate go to the same partition
  -> Ordering guaranteed within a partition
  -> Different aggregates can be processed in parallel

  +------------------+  Partition 0: order-A, order-D, order-G
  | Kafka Topic:     |  Partition 1: order-B, order-E, order-H
  | "order-events"   |  Partition 2: order-C, order-F, order-I
  +------------------+

  Consumers:
    Projection Builder 0 -> reads partition 0
    Projection Builder 1 -> reads partition 1
    Projection Builder 2 -> reads partition 2

  Scaling: add partitions + projection builder instances
  Limitation: repartitioning requires re-processing (blue-green approach)

EVENTSTORE DB CLUSTERING:
  Leader: handles all writes (append events)
  Followers: replicate events, serve subscription reads
  Read replicas: serve global position subscriptions for projections

  +----------+    Raft consensus    +----------+
  |  Leader  | <------------------> | Follower |
  |  (writes)|                      | (reads)  |
  +----------+                      +----------+
       |                                  |
       | Replication                      |
       v                                  v
  +----------+                      +----------+
  | Follower |                      | Follower |
  | (reads)  |                      | (reads)  |
  +----------+                      +----------+
```

### Read Replica Scaling

```
READ SIDE SCALING:
  Projections write to PostgreSQL primary
  Multiple read replicas serve query traffic

  +------------------+
  | Projection Builder|
  +--------+---------+
           |  WRITE
           v
  +------------------+     Async Replication
  | PostgreSQL Primary| -------------------> +------------------+
  +------------------+                       | Read Replica 1   |
                                             +------------------+
                           Async Replication
                        -------------------> +------------------+
                                             | Read Replica 2   |
                                             +------------------+

  Query Service routes reads to replicas (round-robin or by region)

REDIS CACHE LAYER:
  Frequently accessed aggregates cached in Redis
  Cache key: "order:{order_id}:summary"
  TTL: 60 seconds (acceptable staleness)
  Cache invalidated on projection update

  Query flow:
    1. Check Redis cache -> HIT: return cached
    2. MISS: query PostgreSQL replica
    3. Populate Redis cache
    4. Return result

ELASTICSEARCH FOR FULL-TEXT SEARCH:
  OrderSearchProjection writes to Elasticsearch index
  Supports: full-text search on order notes, customer name
  Scales independently from transactional read models
```

### Write Side Scaling

```
COMMAND SIDE SCALING:
  Stateless command handlers -> horizontally scalable
  Event store is the bottleneck -> optimize it

  +---------------+   +---------------+   +---------------+
  | Command Svc 1 |   | Command Svc 2 |   | Command Svc 3 |
  +-------+-------+   +-------+-------+   +-------+-------+
          |                   |                   |
          +-------------------+-------------------+
                              |
                              v
                   +----------+-----------+
                   |    Event Store       |
                   |  (Leader: all writes)|
                   +----------------------+

  Load balancer distributes commands across Command Service instances.
  Each instance independently loads aggregate, validates, appends event.
  Optimistic concurrency prevents conflicts (retry on 409 Conflict).

SHARDING BY AGGREGATE TYPE:
  OrderEventStore -> handles Order aggregates
  InventoryEventStore -> handles Product/Stock aggregates
  AccountEventStore -> handles Account aggregates

  Each event store can be independently sized and scaled.
```

---

## 7. Real-World Examples

### Banking Ledger (Classic Event Sourcing Use Case)

```
Account Aggregate Events:
  AccountOpened       -> { accountId, customerId, currency, initialBalance }
  MoneyDeposited      -> { amount, transactionId, description }
  MoneyWithdrawn      -> { amount, transactionId, description }
  MoneyTransferred    -> { amount, toAccountId, transactionId }
  AccountFrozen       -> { reason, frozenBy }
  AccountClosed       -> { reason, finalBalance }

Current Balance = SUM of all deposit/transfer-in events
                - SUM of all withdrawal/transfer-out events

CRITICAL PROPERTIES:
  - Cannot delete or modify events (regulatory requirement)
  - Audit trail is complete and immutable
  - Reconstruction at any point in time (for disputes)
  - Snapshots every 1000 events (typical account has many transactions)

COMPLIANCE:
  - Event log satisfies SOX audit requirements
  - No "magic" balance updates; every cent accounted for
  - Regulators can trace any balance to its source events
```

### E-Commerce Order Management

```
Order Lifecycle Events:
  OrderCreated        -> Customer places order
  ItemAdded           -> Line items added to cart
  ItemRemoved         -> Customer removes item
  CouponApplied       -> Discount applied
  OrderConfirmed      -> Inventory reserved, payment authorized
  PaymentCharged      -> Payment captured
  OrderShipped        -> Fulfillment partner shipped order
  ShipmentDelivered   -> Customer received order
  ReturnInitiated     -> Customer started return
  RefundIssued        -> Payment refunded

READ MODELS:
  - OrderSummary: status, total, items (customer portal)
  - OrdersByCustomer: list view (customer history)
  - OrderFulfillmentView: picking list (warehouse)
  - OrderAnalytics: revenue by day (ClickHouse)
  - SupportView: full event history with metadata (support team)
```

### Audit & Compliance System

```
Any business entity that needs full audit trail:
  - User account changes (security audit)
  - HR records (compliance)
  - Medical records (HIPAA)
  - Configuration changes (SOC2)

UserAccountEvents:
  UserRegistered    -> Initial signup
  EmailChanged      -> Audit: who changed it, when, from where
  PasswordChanged   -> Security audit
  RoleGranted       -> Who granted which role
  RoleRevoked       -> Privilege reduction audit
  LoginSucceeded    -> Access audit
  LoginFailed       -> Security incident tracking
  AccountLocked     -> Security response
  AccountDeleted    -> Crypto-shredding: delete encryption key for PII

GDPR / Right to Erasure:
  Solution: Crypto-shredding
  - PII fields in events are encrypted with a per-user key
  - Store encryption key separately (KMS)
  - On deletion request: delete encryption key
  - Events remain (immutable) but PII becomes unreadable gibberish
```

---

## 8. Trade-offs and Anti-patterns

### Trade-offs

```
+---------------------------+---------------------------+---------------------------+
| Concern                   | Benefit                   | Cost                      |
+---------------------------+---------------------------+---------------------------+
| Storage                   | Complete history           | Growing indefinitely      |
| Consistency               | Strong on write side       | Eventual on read side     |
| Queries                   | Flexible (new projections) | Complex projection mgmt   |
| Debugging                 | Full event replay          | Complex tooling needed    |
| Integration               | Event-driven naturally     | Schema evolution burden   |
| Concurrency               | Optimistic locking         | Retry logic required      |
| Team complexity           | DDD alignment              | High learning curve       |
| Testing                   | Deterministic replay       | More test scenarios       |
+---------------------------+---------------------------+---------------------------+
```

### Anti-patterns to Avoid

```
ANTI-PATTERN 1: Storing state changes as events (not domain events)
  BAD: "OrderStatusChangedToPaid"  -- technical mutation, not domain concept
  GOOD: "OrderPaid"                -- business domain event

ANTI-PATTERN 2: Large event payloads
  BAD: Including entire product catalog in ItemAdded event
  GOOD: Include only what changed: productId, quantity, unitPrice
  Rule: Events should contain the minimum data to reconstruct state change

ANTI-PATTERN 3: Querying the event store directly for reads
  BAD: SELECT SUM(payload->>'amount') FROM events WHERE event_type='MoneyDeposited'
  GOOD: Use projections to maintain pre-computed read models
  Reason: Event store is optimized for append/replay, not aggregation queries

ANTI-PATTERN 4: Aggregates spanning multiple aggregate roots
  BAD: OrderAggregate directly modifies InventoryAggregate
  GOOD: OrderAggregate emits OrderConfirmed, Inventory saga handles reservation
  Reason: Cross-aggregate transactions break consistency boundaries

ANTI-PATTERN 5: Putting business logic in projections
  BAD: Projection calculates discount based on complex rules
  GOOD: Discount calculated in aggregate, stored in event payload
  Reason: Projections are dumb event handlers, not business logic

ANTI-PATTERN 6: Not handling projection failures gracefully
  BAD: Projection crashes, loses checkpoint, replays from beginning
  GOOD: Idempotent projection handlers, durable checkpoint storage
  Result: Safe to replay events multiple times

ANTI-PATTERN 7: Ignoring event ordering at global level
  BAD: Two projections consuming Kafka with different partition assignments
  GOOD: Design projections to be order-insensitive within a time window,
        or use a single ordered partition per event type

ANTI-PATTERN 8: Using Event Sourcing without CQRS
  Event-sourced state reconstruction is expensive for reads.
  Always pair with CQRS to maintain separate read models.

ANTI-PATTERN 9: Mutable events ("soft delete")
  BAD: UPDATE events SET payload = '...' WHERE event_id = '...'
  GOOD: Append a correcting event (OrderItemQuantityCorrected)
  Reason: Events are the source of truth; mutating them destroys history

ANTI-PATTERN 10: Aggregate with thousands of events and no snapshots
  BAD: Loading BankAccount with 50,000 transactions replays all 50,000 events
  GOOD: Snapshot every 100 events; load only recent events from snapshot
```

---

## 9. Common Interview Follow-ups

### Q: How do you handle a bug in a projection that corrupted the read model?

```
ANSWER:
  1. Stop the buggy projection consumer
  2. Identify the position where the bug was introduced
  3. Fix the projection code
  4. Create a new "shadow" read model table
  5. Replay all events from position 0 into shadow table
  6. Once shadow catches up with production, atomic swap
  7. Restart consumer pointing to new table

  The beauty of Event Sourcing: the event log is unchanged.
  We can always rebuild any projection from scratch.
```

### Q: How do you implement "read your own writes" consistency?

```
ANSWER:
  Option 1: Return updated state in command response
    Command handler reconstructs final state after event append
    Client uses returned state directly (no query needed)

  Option 2: Consistency token
    Command returns: { eventId: "evt-xxx", position: 98450010 }
    Query: GET /orders/{id}?afterPosition=98450010
    Query service polls until projection checkpoint >= 98450010
    Or use websocket/SSE to notify when ready

  Option 3: Versioned reads
    Client stores last known version from command response
    Query: GET /orders/{id}?minVersion=56
    Query service returns 202 if read model version < 56
    Client retries with exponential backoff
```

### Q: How do you handle the "thundering herd" on aggregate load?

```
ANSWER:
  When many concurrent commands target the same aggregate:
  1. Request coalescing: deduplicate concurrent loads
  2. Aggregate cache: keep recently used aggregates in memory (with TTL)
  3. Command queue per aggregate: serialize commands for hot aggregates
  4. Shard aggregates across command service instances by aggregate_id

  Hot aggregate pattern (e.g., shared shopping cart):
  -> Consider whether it's truly one aggregate or should be split
  -> Use eventual consistency (e.g., inventory uses reservation windows)
```

### Q: How do you deal with GDPR right to erasure with immutable events?

```
ANSWER: Crypto-shredding
  1. Encrypt all PII fields in event payloads using a per-user key
     { "customerName": encrypt("John Doe", key=user_encryption_key) }

  2. Store encryption keys in a separate KMS (key management service)
     Table: user_encryption_keys (user_id, encryption_key, created_at)

  3. On GDPR erasure request:
     DELETE FROM user_encryption_keys WHERE user_id = ?

  4. Old events remain in the event store (immutable) but all PII
     fields are now encrypted with a deleted key -> unreadable gibberish

  5. Read models containing PII are updated normally (delete the rows)

  Alternative: Store PII in a separate "personal data store" keyed by
  userId, reference only userId in events. On erasure, delete PII store.
```

### Q: What's the difference between Event Sourcing and Change Data Capture?

```
ANSWER:
  +------------------+---------------------------+---------------------------+
  | Dimension        | Event Sourcing            | Change Data Capture (CDC) |
  +------------------+---------------------------+---------------------------+
  | Intent           | Domain events as truth    | Technical DB changes      |
  | Granularity      | Business domain events    | Row-level DB changes      |
  | Semantic         | Rich domain meaning       | Low-level (INSERT/UPDATE) |
  | Schema           | Designed for consumers    | Mirrors DB schema         |
  | Storage          | Event store (primary)     | DB is primary, CDC is     |
  |                  |                           | secondary (Debezium)      |
  | Use case         | New systems, DDD          | Legacy migration, replication|
  +------------------+---------------------------+---------------------------+

  CDC (e.g., Debezium) is useful for migrating existing CRUD systems to
  event-driven architecture without full Event Sourcing adoption.
```

### Q: How do you test an Event Sourcing system?

```
ANSWER:
  UNIT TESTS (aggregate behavior):
    Given: [list of past events]
    When: [command]
    Then: [list of new events emitted]

    def test_cannot_pay_empty_order():
        order = Order()
        order.apply(OrderCreated(customerId="cust-1"))
        # No items added

        with pytest.raises(InvalidOperationError):
            order.pay(paymentMethod="CREDIT_CARD")

  PROJECTION TESTS:
    Given: [list of events]
    When: projection processes events
    Then: read model contains expected state

    def test_order_summary_shows_paid_after_payment():
        projection = OrderSummaryProjection(test_db)
        projection.on_OrderCreated(mock_event("OrderCreated", {...}))
        projection.on_OrderPaid(mock_event("OrderPaid", {...}))

        result = test_db.query("SELECT status FROM order_summary WHERE order_id = ?")
        assert result.status == "PAID"

  SAGA TESTS:
    Given: initial saga state
    When: [triggering event]
    Then: [expected command sent] + [new saga state]

  INTEGRATION TESTS:
    Fire command -> verify event appended -> verify projection updated
    Use in-memory or test-scoped event store
```

### Q: How does Axon Framework implement Event Sourcing and CQRS?

```
ANSWER: Axon Framework (Java) provides:

  @Aggregate
  public class OrderAggregate {
      @AggregateIdentifier
      private String orderId;
      private OrderStatus status;

      @CommandHandler
      public OrderAggregate(CreateOrderCommand cmd) {
          // Validate
          // Emit event (Axon handles persistence)
          apply(new OrderCreatedEvent(cmd.getOrderId(), cmd.getCustomerId()));
      }

      @EventSourcingHandler
      public void on(OrderCreatedEvent event) {
          // Apply: update internal state
          this.orderId = event.getOrderId();
          this.status = OrderStatus.CREATED;
      }
  }

  @Component
  public class OrderSummaryProjection {
      @EventHandler
      public void on(OrderCreatedEvent event, @Timestamp Instant timestamp) {
          // Update read model
          repository.save(new OrderSummary(event.getOrderId(), ...));
      }
  }

  Axon handles:
    - Event store (Axon Server or PostgreSQL)
    - Command routing to correct aggregate instance
    - Optimistic locking (version tracking)
    - Snapshot creation
    - Projection subscriptions and checkpointing
    - Saga state machine management
```

### Q: How do you monitor an Event Sourcing system in production?

```
ANSWER: Key metrics to track:

  WRITE SIDE:
    - Command processing latency (p50, p99)
    - Concurrency conflict rate (409 responses)
    - Event append throughput (events/sec)
    - Aggregate load time (snapshot effectiveness)

  EVENT STORE:
    - Event store disk usage growth rate
    - Replication lag (leader to followers)
    - Event append latency

  READ SIDE:
    - Projection lag (current position vs event store head)
    - Projection consumer lag in Kafka terms
    - Read model query latency
    - Cache hit rate (Redis)

  SAGAS:
    - Saga duration (time from start to completion)
    - Compensating transaction rate (failure indicator)
    - Stuck saga count (sagas not progressing)

  ALERTS:
    - Projection lag > 5,000 events -> consumer may be stuck
    - Concurrency conflict rate > 5% -> aggregate hotspot
    - Saga duration > SLA threshold -> investigate compensation
    - Event store disk > 80% capacity -> increase storage
```

---

## 10. Summary Diagram: Full System

```html preview title="Summary Diagram: Full System"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Summary Diagram: Full System</title>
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
    <h1>Summary Diagram: Full System</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1180" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="24-event-sourcing-cqrs-5-5-title 24-event-sourcing-cqrs-5-5-desc">
        <title id="24-event-sourcing-cqrs-5-5-title">Summary Diagram: Full System</title>
        <desc id="24-event-sourcing-cqrs-5-5-desc">Architecture diagram for 10. Summary Diagram: Full System illustrating relationships across Command API (POST /commands/), Command Handler 1. Load agg, 2. Validate, 3. Apply cmd, 4. Emit events, Event Store (Append-Only)</desc>
        <defs>
          <pattern id="24-event-sourcing-cqrs-5-5-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="24-event-sourcing-cqrs-5-5-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-5-5-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-5-5-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="24-event-sourcing-cqrs-5-5-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#24-event-sourcing-cqrs-5-5-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 604,144 V 177 Q 604,180 607,180 H 607 Q 610,180 610,183 V 264" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 614,348 V 376 Q 614,384 606,384 H 480 Q 472,384 472,392 V 468" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-5-5-arrow)"/>
        <path class="dd-line-accent" d="M 476,536 V 568 Q 476,572 472,572 H 472 Q 468,572 468,576 V 640" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#24-event-sourcing-cqrs-5-5-arrow-accent)"/>
        <path class="dd-line-muted" d="M 497,704 V 732 Q 497,740 505,740 H 610 Q 618,740 618,748 V 824" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 364,140 V 188 Q 364,196 356,196 H 338 Q 330,196 330,204 V 272" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 334,340 V 392 Q 334,400 342,400 H 466 a 6,6 0 0,1 12,0 H 736 Q 744,400 744,408 V 936 Q 744,944 736,944 H 515 Q 507,944 507,952 V 1028" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 447,704 V 748 Q 447,756 439,756 H 356 Q 348,756 348,764 V 824" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 352,908 V 952 Q 352,960 360,960 H 445 Q 453,960 453,968 V 1028" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-event-sourcing-cqrs-5-5-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 476,536 V 568 Q 476,572 472,572 H 472 Q 468,572 468,576 V 640"/>
        <rect class="dd-mask" x="476" y="600" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="502" y="609" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUBLISH</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Command API (POST /commands/), Query API (GET /queries/)">
          <rect class="dd-mask" x="524" y="76" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="524" y="76" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="532" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="546" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="604" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Command API (POST</text>
          <text class="dd-txt-ink" x="604" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">/commands/)</text>
          <rect class="dd-mask" x="256" y="76" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="256" y="76" width="216" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="264" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="278" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="364" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query API (GET /queries/)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Command Handler, Query Handler">
          <rect class="dd-mask" x="496" y="264" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="264" width="228" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="270" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="520" y="279" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="610" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Command Handler</text>
          <text class="dd-txt-muted" x="610" y="321" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">1. Load agg, 2. Validate, 3. Apply</text>
          <text class="dd-txt-muted" x="610" y="334" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">cmd, 4. Emit events</text>
          <rect class="dd-mask" x="216" y="272" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="216" y="272" width="228" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="224" y="278" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="242" y="287" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="330" y="309" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query Handler</text>
          <text class="dd-txt-muted" x="330" y="327" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Simple DB reads, no business logic</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Event Store (Append-Only)">
          <rect class="dd-mask" x="364" y="468" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="468" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="474" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="388" y="483" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="472" y="505" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Store (Append-Only)</text>
          <text class="dd-txt-muted" x="472" y="523" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Order events + Snapshots</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Event Bus (Kafka)">
          <rect class="dd-mask" x="392" y="640" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="392" y="640" width="160" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="400" y="646" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="418" y="655" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="472" y="683" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Bus (Kafka)</text>
          <text class="dd-wm-accent" x="544" y="698" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Saga Coordinator, Projection Builder">
          <rect class="dd-mask" x="516" y="824" width="196" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="516" y="824" width="196" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="524" y="830" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="542" y="839" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="614" y="863" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Saga Coordinator</text>
          <text class="dd-txt-muted" x="614" y="881" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">State machine, Compensation,</text>
          <text class="dd-txt-muted" x="614" y="894" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cross-service</text>
          <rect class="dd-mask" x="232" y="824" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="232" y="824" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="240" y="830" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="254" y="839" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="348" y="863" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Projection Builder</text>
          <text class="dd-txt-muted" x="348" y="881" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Subscribes, handles events, updates</text>
          <text class="dd-txt-muted" x="348" y="894" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">DB, checkpoints</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Read Model DB">
          <rect class="dd-mask" x="384" y="1028" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="384" y="1028" width="176" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="392" y="1034" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="406" y="1043" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="472" y="1065" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Read Model DB</text>
          <text class="dd-txt-muted" x="472" y="1083" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(PostgreSQL / Redis / ES)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1128" x2="920" y2="1128" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1144" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1156" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1164" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="1156" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1164" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="1156" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1164" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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
