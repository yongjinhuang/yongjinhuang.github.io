# Bulletproof Distributed Consistency, Financial Ledgers & Idempotency

In distributed billing, AI credit metering, marketplace payouts, and order fulfillment, "99.99% accurate" means silently losing or fabricating money every single day. The hardest bugs in distributed systems do not come from full node crashes—they come from **partial failures, GC/network pauses, client timeouts with blind retries, and concurrent race conditions**. This guide provides production-ready schemas, concurrency protocols, and Go/SQL implementations for building zero-drift state machines.

> **Navigation**: [00-README.md](00-README.md) | Prev: [01-POSTGRESQL-MVCC-WAL-AND-PGVECTOR.md](01-POSTGRESQL-MVCC-WAL-AND-PGVECTOR.md) | Next: [03-GO-PYTHON-RUNTIME-PROFILING-EBPF.md](03-GO-PYTHON-RUNTIME-PROFILING-EBPF.md)

---

## 1. Double-Entry Immutable Ledger Schema for Billing & Wallets

Never build a wallet, AI token credit system, or payment ledger around `UPDATE wallets SET balance = balance - 500 WHERE user_id = 42`. In-place balance mutation fails every serious engineering and financial invariant:
1. **Zero Audit Trail**: When a customer disputes a balance discrepancy, there is no mathematical chain proving how the current number was derived.
2. **Silent Money Creation/Destruction**: Updating one user's row without symmetrically crediting/debiting a counterparty (platform revenue, escrow, Stripe clearing account) hides partial-update bugs.
3. **IEEE-754 Float Corruption**: Storing `0.10 + 0.20` in `FLOAT` / `DOUBLE PRECISION` yields `0.30000000000000004`. Store all monetary and token quantities as **signed 64-bit integer minor units** (`BIGINT`: cents for USD, micro-dollars $10^{-6}$ for LLM token billing) or fixed-point `NUMERIC(28, 8)`.

### The Double-Entry Accounting Invariant
Every financial event is recorded as an **immutable `journal_entry`** containing two or more **`ledger_postings`** whose signed amounts sum strictly to zero across the same currency:

$$\sum_{i=1}^{k} \text{posting\_amount}_i = 0$$

Money is never created out of thin air; when a user deposits USD 50.00 (`5000` cents), the `stripe_clearing` asset account changes by `-5000` (or debit/credit convention) and `user_wallet:42` liability account changes by `+5000`.

### Production PostgreSQL Schema & Deadlock-Free Transfer
To give reads $O(1)$ latency without summing millions of historical postings on every request, materialize `posted_balance` and `pending_balance` on `ledger_accounts` **only inside the exact same ACID transaction** that inserts the immutable `ledger_postings`.

```sql
CREATE TYPE account_category AS ENUM ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE');

CREATE TABLE ledger_accounts (
    account_id      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    external_key    text NOT NULL UNIQUE,           -- e.g. 'wallet:user_42:usd', 'rev:llm_tokens:usd'
    currency        char(3) NOT NULL,               -- ISO-4217 'USD' or 'TOK'
    category        account_category NOT NULL,
    allow_negative  boolean NOT NULL DEFAULT false, -- true ONLY for external clearing/omnibus accounts
    posted_balance  bigint  NOT NULL DEFAULT 0,     -- Signed minor units (e.g. micro-USD)
    pending_balance bigint  NOT NULL DEFAULT 0,     -- In-flight holds / authorizations
    version         bigint  NOT NULL DEFAULT 0,
    created_at      timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT chk_non_negative_balance CHECK (
        allow_negative OR (posted_balance - pending_balance >= 0)
    )
);

CREATE TABLE journal_entries (
    entry_id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    idempotency_key text NOT NULL UNIQUE,           -- Prevents duplicate financial execution
    reference_type  text NOT NULL,                  -- 'INVOICE_CHARGE', 'TOP_UP', 'REFUND'
    reference_id    text NOT NULL,
    metadata        jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ledger_postings (
    posting_id      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    entry_id        bigint NOT NULL REFERENCES journal_entries(entry_id),
    account_id      bigint NOT NULL REFERENCES ledger_accounts(account_id),
    amount          bigint NOT NULL CHECK (amount <> 0), -- Signed: -debit / +credit
    running_balance bigint NOT NULL,                     -- Exact post-tx snapshot for instant audit
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_postings_account_created ON ledger_postings (account_id, posting_id DESC);
```

### Deadlock-Proof Multi-Account Atomic Transfer
If Transaction 1 transfers `Account 10 -> Account 20` (locking `10`, then `20`) while Transaction 2 transfers `Account 20 -> Account 10` (locking `20`, then `10`), PostgreSQL hits a classic **AB-BA cycle deadlock**.
- **Rule**: Always acquire row locks in **deterministic canonical order** (`ORDER BY account_id ASC`) using **`FOR NO KEY UPDATE`** (lighter than `FOR UPDATE` because we never modify `account_id`, avoiding unnecessary foreign-key lock contention on child `ledger_postings` inserts!).

```sql
-- Atomic idempotent transfer of 2500 minor units from $2 (sender) to $3 (receiver), key = $1
BEGIN;

-- Step 1: Acquire row locks in strict ascending account_id order (zero AB-BA deadlocks!)
SELECT account_id, posted_balance, pending_balance, allow_negative
FROM ledger_accounts
WHERE account_id IN ($2, $3)
ORDER BY account_id ASC
FOR NO KEY UPDATE;

-- Step 2: Insert journal_entry (fails immediately on UNIQUE idempotency_key if duplicate)
WITH new_entry AS (
    INSERT INTO journal_entries (idempotency_key, reference_type, reference_id)
    VALUES ($1, 'USAGE_DEDUCTION', $4)
    RETURNING entry_id
),
updated_accounts AS (
    -- CHECK constraint chk_non_negative_balance automatically aborts tx if insufficient funds!
    UPDATE ledger_accounts
    SET posted_balance = posted_balance + CASE
            WHEN account_id = $2 THEN -$5::bigint
            WHEN account_id = $3 THEN +$5::bigint
        END,
        version = version + 1
    WHERE account_id IN ($2, $3)
    RETURNING account_id, posted_balance
)
INSERT INTO ledger_postings (entry_id, account_id, amount, running_balance)
SELECT
    ne.entry_id,
    ua.account_id,
    CASE WHEN ua.account_id = $2 THEN -$5::bigint ELSE +$5::bigint END,
    ua.posted_balance
FROM new_entry ne
CROSS JOIN updated_accounts ua;

COMMIT;
```

> **Solving Hot-Account Contention (`> 2,000 TPS` on Platform Revenue Account)**: Every user deduction credits the same `rev:llm_tokens:usd` row, turning that single row lock into a serialization bottleneck (`L = 1`). **Fix**: Split hot omnibus/revenue accounts into $K = 32$ **sharded sub-accounts** (`rev:llm_tokens:usd#00` .. `#31`), routing each transaction to shard `hashtext(idempotency_key) & 31`. Total platform revenue is simply `SUM(posted_balance) WHERE external_key LIKE 'rev:llm_tokens:usd#%'`, raising throughput `32x` linearly!

---

## 2. Concurrency Control: Pessimistic Locks vs. Optimistic CAS vs. `SKIP LOCKED`

Choosing the wrong concurrency primitive either serializes unrelated traffic or triggers retry storms under contention.

| Mechanism | SQL Idiom | Contention Profile | Best Production Use Case | Fatal Pitfall |
| :--- | :--- | :--- | :--- | :--- |
| **`FOR NO KEY UPDATE`** | `SELECT ... FOR NO KEY UPDATE` | Medium–High contention on non-PK updates | Wallet transfers, inventory deduction, state machine transitions | Holding lock across external HTTP/RPC call freezes DB connection pool! |
| **`FOR UPDATE`** | `SELECT ... FOR UPDATE` | Updates PK/unique key or `DELETE` | Deleting parent record or mutating primary/unique identifier | Blocks concurrent child table `INSERT`s checking foreign keys (`FOR KEY SHARE`)! |
| **Optimistic CAS** | `UPDATE ... SET val=$1, ver=ver+1 WHERE id=$2 AND ver=$3` | Low contention (`< 5%` collision rate) | Collaborative document metadata, user profile settings, long UI read-modify-write | Under high contention (`50` concurrent writers), `49` fail and retry -> $O(N^2)$ wasted work! |
| **`SKIP LOCKED`** | `SELECT ... FOR UPDATE SKIP LOCKED LIMIT 50` | Parallel worker pool pulling from shared queue | Outbox relay workers, background job queues, ticket/seat allocation pools | Never use for point lookups (`WHERE id = 42`); silently returns `0` rows if locked instead of waiting! |
| **`SERIALIZABLE` (SSI)** | `BEGIN ISOLATION LEVEL SERIALIZABLE` | Complex multi-table read-skew invariants | Schedule conflict prevention, medical/compliance rules | Must wrap every transaction in `40001` (`serialization_failure`) client retry loop. |

### High-Throughput Worker Claim Query (`SKIP LOCKED`)
```sql
-- Atomically claim up to 50 ready jobs across N concurrent worker pods with ZERO lock wait
WITH claimed AS (
    SELECT job_id
    FROM background_jobs
    WHERE status = 'PENDING'
      AND run_after <= now()
    ORDER BY priority DESC, run_after ASC
    FOR UPDATE SKIP LOCKED
    LIMIT 50
)
UPDATE background_jobs j
SET status = 'PROCESSING',
    locked_by = $1,
    locked_until = now() + interval '2 minutes',
    attempts = attempts + 1
FROM claimed c
WHERE j.job_id = c.job_id
RETURNING j.*;
```

---

## 3. Eliminating Dual Writes: Transactional Outbox + Logical WAL CDC

A **Dual Write** occurs whenever an application mutates PostgreSQL and publishes to Kafka/RabbitMQ/SQS without an atomic coordinator:
- **Order A (`DB Commit` -> `Kafka Publish`)**: Process OOMKills or Kafka broker times out 1 ms after `COMMIT`. Database shows order `PAID`; fulfillment service never receives the event.
- **Order B (`Kafka Publish` -> `DB Commit`)**: Kafka acks message; Postgres `COMMIT` fails on constraint/deadlock/network drop. Downstream ships physical goods for an order that never existed in the database ("ghost event").

### The Transactional Outbox + CDC Architecture
Write both the domain state mutation and an `outbox_events` record inside **one local PostgreSQL ACID transaction**, then stream committed WAL changes asynchronously to Kafka.

```html preview title="The Transactional Outbox + CDC Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Transactional Outbox + CDC Architecture</title>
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
      max-width: 1272px;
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
    svg { display: block; width: 100%; min-width: 1272px; }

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
    <p class="eyebrow">Sequence · Backend Cloud</p>
    <h1>The Transactional Outbox + CDC Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1272 668" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-distributed-consistency-outbox-sa-0-title 02-distributed-consistency-outbox-sa-0-desc">
        <title id="02-distributed-consistency-outbox-sa-0-title">The Transactional Outbox + CDC Architecture</title>
        <desc id="02-distributed-consistency-outbox-sa-0-desc">Sequence diagram for The Transactional Outbox + CDC Architecture illustrating relationships across API Client, Order and Billing Service, PostgreSQL (Heap + Logical WAL), Debezium WAL Relay and 2 related components.</desc>
        <defs>
          <pattern id="02-distributed-consistency-outbox-sa-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-distributed-consistency-outbox-sa-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-distributed-consistency-outbox-sa-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-distributed-consistency-outbox-sa-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-distributed-consistency-outbox-sa-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-distributed-consistency-outbox-sa-0-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="102" y1="108" x2="102" y2="592" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="280" y1="108" x2="280" y2="592" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="462" y1="108" x2="462" y2="592" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="648" y1="108" x2="648" y2="592" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="830" y1="108" x2="830" y2="592" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="1016" y1="108" x2="1016" y2="592" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: API Client to Order and Billing Service">
          <line class="dd-line-link" x1="102" y1="152" x2="280" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-distributed-consistency-outbox-sa-0-arrow-link)"/>
          <rect class="dd-mask" x="129" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="191" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /V1/CHARGES (I…</text>
          <line class="dd-line-muted" x1="280" y1="200" x2="462" y2="200" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-distributed-consistency-outbox-sa-0-arrow)"/>
          <rect class="dd-mask" x="309" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="371" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ATOMIC TX (INSERT P…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: PostgreSQL to Order and Billing Service">
          <line class="dd-line-muted" x1="462" y1="248" x2="280" y2="248" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-distributed-consistency-outbox-sa-0-arrow)"/>
          <rect class="dd-mask" x="309" y="229" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="371" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">200 OK (SINGLE LOCA…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Order and Billing Service to API Client">
          <line class="dd-line-accent" x1="280" y1="296" x2="102" y2="296" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-distributed-consistency-outbox-sa-0-arrow-accent)"/>
          <rect class="dd-mask" x="129" y="277" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="191" y="286" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">200 OK CHARGE SUCCE…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: PostgreSQL to Debezium WAL Relay">
          <line class="dd-line-muted" x1="462" y1="344" x2="648" y2="344" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-distributed-consistency-outbox-sa-0-arrow)"/>
          <rect class="dd-mask" x="493" y="325" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="555" y="334" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOGICAL REPLICATION…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Debezium WAL Relay to Kafka Topic">
          <line class="dd-line-muted" x1="648" y1="392" x2="830" y2="392" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-distributed-consistency-outbox-sa-0-arrow)"/>
          <rect class="dd-mask" x="681" y="373" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="739" y="382" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUBLISH EVENT (KEY…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Kafka Topic to Debezium WAL Relay">
          <line class="dd-line-muted" x1="830" y1="440" x2="648" y2="440" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-distributed-consistency-outbox-sa-0-arrow)"/>
          <rect class="dd-mask" x="677" y="421" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="739" y="430" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BROKER ACK ADVANCES…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Kafka Topic to Downstream Consumer">
          <line class="dd-line-muted" x1="830" y1="488" x2="1016" y2="488" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-distributed-consistency-outbox-sa-0-arrow)"/>
          <rect class="dd-mask" x="861" y="469" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="923" y="478" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AT-LEAST-ONCE DELIV…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Downstream Consumer to Downstream Consumer">
          <path class="dd-line-muted" d="M 1016 536 H 1052 V 560 H 1018" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-distributed-consistency-outbox-sa-0-arrow)"/>
          <rect class="dd-mask" x="1060" y="542" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="1122" y="551" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">INSERT INTO INBOX_P…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="124" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="124" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="102" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Client</text>
        <rect class="dd-mask" x="204" y="32" width="152" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="204" y="32" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="212" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="228" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="280" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order and Billing</text>
        <text class="dd-txt-ink" x="280" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service</text>
        <rect class="dd-mask" x="396" y="32" width="132" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="396" y="32" width="132" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="404" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="418" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
        <text class="dd-txt-ink" x="462" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
        <text class="dd-txt-muted" x="462" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Heap + Logical WAL</text>
        <rect class="dd-mask" x="568" y="32" width="160" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="568" y="32" width="160" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="576" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="594" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
        <text class="dd-txt-ink" x="648" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Debezium WAL Relay</text>
        <rect class="dd-mask" x="768" y="32" width="124" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="768" y="32" width="124" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="776" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="794" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
        <text class="dd-txt-ink" x="830" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka Topic</text>
        <rect class="dd-mask" x="932" y="32" width="168" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="932" y="32" width="168" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="940" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="958" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
        <text class="dd-txt-ink" x="1016" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Downstream Consumer</text>
        <line class="dd-rule" x1="40" y1="616" x2="1232" y2="616" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="632" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="648" x2="68" y2="648" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-distributed-consistency-outbox-sa-0-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="651" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="648" x2="212" y2="648" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-distributed-consistency-outbox-sa-0-arrow)"/>
        <text class="dd-txt-muted" x="220" y="651" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="648" x2="352" y2="648" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-distributed-consistency-outbox-sa-0-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="651" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### Zero-Bloat Outbox Trick: `pg_logical_emit_message` (PostgreSQL 14+)
Standard `outbox_events` tables insert and delete millions of rows per hour, generating heavy MVCC dead-tuple bloat and `autovacuum` pressure (see [01-POSTGRESQL-MVCC-WAL-AND-PGVECTOR.md](01-POSTGRESQL-MVCC-WAL-AND-PGVECTOR.md)).
In PostgreSQL 14+, calling **`SELECT pg_logical_emit_message(true, 'outbox', payload::text)`** inside your `BEGIN ... COMMIT` transaction writes a **transactional message directly into the WAL** without touching any heap table or index!
- If the transaction rolls back, Debezium ignores the WAL message.
- If the transaction commits, Debezium (`pgoutput` plugin) emits the message directly to Kafka with **zero table bloat, zero vacuum overhead, and half the IOPS**.
- *Fallback*: If you do not run logical replication (e.g., restricted environments), use a partitioned `outbox_events` table polled via `FOR UPDATE SKIP LOCKED LIMIT 200` and drop daily partitions (`DROP TABLE outbox_2026_11_24`) instead of running `DELETE`.

---

## 4. Distributed Sagas: Orchestration, Choreography & Isolation Anomalies

Across independent databases or third-party APIs (Stripe, airline GDS, warehouse ERP), Two-Phase Commit (`2PC`/XA) holds locks across network RTTs and turns coordinator failures into global cluster hangs. Use **Sagas**: sequences of local ACID transactions paired with compensating actions.

### Every Saga Has Three Step Types (Order Matters!)
1. **Compensatable Transactions** (run first): Steps that can be cleanly undone via a semantic inverse (`ReserveInventory` $\leftrightarrow$ `ReleaseInventory`, `AuthorizeCard` $\leftrightarrow$ `VoidAuth`).
2. **The Pivot Transaction** (at most **one**, in the middle): The go/no-go commit point (`CapturePayment` or `FinalizeContract`). If the Pivot fails, roll backward; once the Pivot succeeds, the Saga **cannot roll back** and must finish forward!
3. **Retriable Transactions** (run after Pivot): Idempotent steps guaranteed to eventually succeed via exponential backoff (`EmitReceiptEmail`, `ProvisionEntitlements`, `PostAnalytics`).

### Choreography vs. Orchestration

| Criterion | Choreography (Event Pub/Sub) | Orchestration (State Machine / Temporal) |
| :--- | :--- | :--- |
| **Control Flow** | Decentralized: Service A emits `OrderCreated`, B emits `StockReserved`, C emits `CardCharged`. | Centralized: Durable workflow engine (`Temporal`, `Restate`, or Postgres state machine) commands participants via RPC/queues. |
| **Ideal Complexity** | `2 - 3` loosely coupled steps across separate org boundaries. | `4+` steps, branching compensations, timeouts, human-in-the-loop approvals, financial fulfillment. |
| **Cyclic Dependency Risk** | High ("pinball architecture" where nobody knows why an order is stuck at 3 AM). | Low: full Saga execution history, current step, and retry timer live in one inspectable state record. |

### Surviving the "Missing I" in Saga (ACD Without Isolation)
Because Sagas commit local database changes before the global workflow finishes, concurrent transactions can observe intermediate uncommitted workflow state. Guard against all three Saga anomalies:

1. **Lost Updates** (Saga B overwrites an order while Saga A is mid-cancellation):
   - *Countermeasure — Semantic Lock*: Step 1 sets `status = 'APPROVAL_PENDING'` on the domain record. Any concurrent Saga attempting to mutate a row in `*_PENDING` state is rejected or queued until the owning Saga clears the flag.
2. **Dirty Reads** (User spends refunded wallet credit while the original top-up Saga fails and compensates):
   - *Countermeasure — Two-Stage Pending Balance*: Credit `pending_balance` first; promote to spendable `posted_balance` only after the Pivot transaction succeeds.
3. **Premature / Out-of-Order Compensation** (Network delay causes `CancelInventoryReservation` to arrive at the Inventory service *before* the original `ReserveInventory` RPC arrives!):
   - *Countermeasure — Commutative Tombstone*: When `Cancel(saga_id=99)` arrives first and finds no reservation, **do not return `404` and forget it**—insert a row `(saga_id=99, status='CANCELLED')`. When the delayed `Reserve(saga_id=99)` arrives 500 ms later, it hits the existing `CANCELLED` tombstone and immediately returns a safe no-op!

---

## 5. Distributed Locks & Fencing Tokens

Never rely on a TTL-based distributed lock (Redis `SET resource uuid NX PX 10000`, Redlock, or DynamoDB lease) alone for **data correctness**. Lease locks without fencing only optimize efficiency (avoiding duplicate work); they **cannot guarantee mutual exclusion** in asynchronous networks with process pauses.

### The Lease Expiry Race Condition & Monotonic Fencing Solution

```html preview title="The Lease Expiry Race Condition & Monotonic Fencing Soluti"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Lease Expiry Race Condition &amp; Monotonic Fencing Soluti</title>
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
      --motion-total: 3920ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Backend Cloud</p>
    <h1>The Lease Expiry Race Condition &amp; Monotonic Fencing Soluti</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 572" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-distributed-consistency-outbox-sa-1-title 02-distributed-consistency-outbox-sa-1-desc">
        <title id="02-distributed-consistency-outbox-sa-1-title">The Lease Expiry Race Condition &amp; Monotonic Fencing Soluti</title>
        <desc id="02-distributed-consistency-outbox-sa-1-desc">Sequence diagram for The Lease Expiry Race Condition &amp; Monotonic Fencing Soluti illustrating relationships across Worker 1 (GC or Network Stall), etcd or Raft Lock Service, Worker 2, Storage Engine (Fenced).</desc>
        <defs>
          <pattern id="02-distributed-consistency-outbox-sa-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-distributed-consistency-outbox-sa-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-distributed-consistency-outbox-sa-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-distributed-consistency-outbox-sa-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-distributed-consistency-outbox-sa-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-distributed-consistency-outbox-sa-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="110" y1="108" x2="110" y2="496" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="312" y1="108" x2="312" y2="496" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="514" y1="108" x2="514" y2="496" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="710" y1="108" x2="710" y2="496" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Worker 1 to etcd or Raft Lock Service">
          <line class="dd-line-link" x1="110" y1="152" x2="312" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-distributed-consistency-outbox-sa-1-arrow-link)"/>
          <rect class="dd-mask" x="149" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="211" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ACQUIRE LEASE -&gt; GR…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Worker 2 to etcd or Raft Lock Service">
          <line class="dd-line-muted" x1="514" y1="200" x2="312" y2="200" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-distributed-consistency-outbox-sa-1-arrow)"/>
          <rect class="dd-mask" x="351" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="413" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ACQUIRE LEASE -&gt; GR…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Worker 2 to Storage Engine">
          <line class="dd-line-muted" x1="514" y1="248" x2="710" y2="248" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-distributed-consistency-outbox-sa-1-arrow)"/>
          <rect class="dd-mask" x="550" y="229" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="612" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WRITE DATA (TOKEN =…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Storage Engine to Storage Engine">
          <path class="dd-line-muted" d="M 710 296 H 746 V 320 H 712" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-distributed-consistency-outbox-sa-1-arrow)"/>
          <rect class="dd-mask" x="754" y="302" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="816" y="311" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TOKEN 34 EXCEEDS MA…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Storage Engine to Worker 2">
          <line class="dd-line-muted" x1="710" y1="352" x2="514" y2="352" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-distributed-consistency-outbox-sa-1-arrow)"/>
          <rect class="dd-mask" x="588" y="333" width="48" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="612" y="342" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">200 OK</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Worker 1 to Storage Engine">
          <line class="dd-line-link" x1="110" y1="400" x2="710" y2="400" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-distributed-consistency-outbox-sa-1-arrow-link)"/>
          <rect class="dd-mask" x="149" y="381" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="211" y="390" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WRITE STALE DATA (T…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Storage Engine to Worker 1">
          <line class="dd-line-accent" x1="710" y1="448" x2="110" y2="448" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-distributed-consistency-outbox-sa-1-arrow-accent)"/>
          <rect class="dd-mask" x="149" y="429" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="211" y="438" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">409 REJECTED (TOKEN…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="140" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="110" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Worker 1</text>
        <text class="dd-txt-muted" x="110" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">GC or Network Stall</text>
        <rect class="dd-mask" x="236" y="32" width="152" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="236" y="32" width="152" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="244" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="258" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
        <text class="dd-txt-ink" x="312" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">etcd or Raft Lock</text>
        <text class="dd-txt-ink" x="312" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service</text>
        <rect class="dd-mask" x="444" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="444" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="452" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="468" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
        <text class="dd-txt-ink" x="514" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Worker 2</text>
        <rect class="dd-mask" x="640" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="640" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="648" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="664" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="710" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Storage Engine</text>
        <text class="dd-txt-muted" x="710" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Fenced</text>
        <line class="dd-rule" x1="40" y1="520" x2="920" y2="520" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="536" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="552" x2="68" y2="552" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-distributed-consistency-outbox-sa-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="555" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="552" x2="212" y2="552" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-distributed-consistency-outbox-sa-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="555" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="552" x2="352" y2="552" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-distributed-consistency-outbox-sa-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="555" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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

To enforce strict correctness:
1. Acquire leases from a **consensus-backed coordinator** (`etcd` lease `ModRevision`, ZooKeeper `zxid`, or a PostgreSQL `BIGSERIAL` / `epoch` table) that returns a **strictly monotonically increasing `fencing_token`**.
2. Pass `fencing_token` on every mutation to the downstream database or object store (`If-Match` / conditional write):
   ```sql
   UPDATE shard_state
   SET payload = $1, last_fencing_token = $2
   WHERE shard_id = $3 AND $2 >= last_fencing_token;
   -- Check rows_affected == 1; if 0, abort immediately as fenced zombie worker!
   ```

---

## 6. End-to-End Payment & Webhook Idempotency State Machine

Network clients cannot distinguish between "request dropped before reaching server" and "server committed charge, response dropped on the way back." Every state-mutating API (`POST /v1/payments`, `POST /v1/transfers`) and inbound webhook consumer must be strictly idempotent.

### Stripe-Grade Idempotency Rules
1. **Payload Hash Verification**: Compute `SHA-256(method + path + canonical_body)`. If a client retries the same `Idempotency-Key` with a *different* amount or recipient, return **`422 Unprocessable Entity`** immediately.
2. **In-Flight Lease (`locked_until`)**: If Client A sends a concurrent duplicate while the first request is still executing (`status = 'IN_PROGRESS'` and `locked_until > now()`), return **`409 Conflict` (`Retry-After: 1`)** rather than running side effects twice. If the first pod crashed (`locked_until <= now()`), allow the retry to steal the expired lease and resume safely!
3. **Selective Error Caching**: Cache deterministic client errors (`400`, `422`) and `2xx` responses for `24–72 hours`. Do **not** permanently lock keys on transient `503` / network timeout errors—transition back to retryable state.

### Production Go + PostgreSQL Atomic Idempotency Executor

```sql
CREATE TABLE idempotency_keys (
    tenant_id       bigint NOT NULL,
    idempotency_key text   NOT NULL,
    request_hash    bytea  NOT NULL,
    status          text   NOT NULL CHECK (status IN ('IN_PROGRESS', 'COMPLETED')),
    locked_until    timestamptz NOT NULL,
    response_code   int,
    response_body   jsonb,
    created_at      timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (tenant_id, idempotency_key)
);
```

```go
package idempotency

import (
	"bytes"
	"context"
	"crypto/sha256"
	"errors"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrPayloadMismatch  = errors.New("idempotency key reused with different request payload")
	ErrRequestInFlight  = errors.New("concurrent request with same idempotency key in flight")
)

type CachedResponse struct {
	StatusCode int
	BodyJSON   []byte
}

func ExecuteIdempotent(
	ctx context.Context,
	pool *pgxpool.Pool,
	tenantID int64,
	key string,
	rawPayload []byte,
	leaseTTL time.Duration,
	handler func(ctx context.Context) (CachedResponse, error),
) (CachedResponse, error) {
	sum := sha256.Sum256(rawPayload)
	reqHash := sum[:]

	// Phase 1: Atomically insert IN_PROGRESS or steal an expired crash lease
	var (
		storedHash []byte
		status     string
		respCode   *int
		respBody   []byte
		acquired   bool
	)
	const claimSQL = `
		INSERT INTO idempotency_keys (tenant_id, idempotency_key, request_hash, status, locked_until)
		VALUES ($1, $2, $3, 'IN_PROGRESS', now() + $4::interval)
		ON CONFLICT (tenant_id, idempotency_key) DO UPDATE
		SET locked_until = CASE
		        WHEN idempotency_keys.status = 'IN_PROGRESS' AND idempotency_keys.locked_until <= now()
		             AND idempotency_keys.request_hash = EXCLUDED.request_hash
		        THEN now() + $4::interval
		        ELSE idempotency_keys.locked_until
		    END
		RETURNING
		    request_hash,
		    status,
		    response_code,
		    response_body,
		    (xmax = 0 OR idempotency_keys.locked_until = now() + $4::interval) AS acquired;
	`
	err := pool.QueryRow(ctx, claimSQL, tenantID, key, reqHash, leaseTTL.String()).Scan(
		&storedHash, &status, &respCode, &respBody, &acquired,
	)
	if err != nil {
		return CachedResponse{}, err
	}
	if !bytes.Equal(storedHash, reqHash) {
		return CachedResponse{}, ErrPayloadMismatch // HTTP 422 Unprocessable Entity
	}
	if status == "COMPLETED" && respCode != nil {
		return CachedResponse{StatusCode: *respCode, BodyJSON: respBody}, nil
	}
	if !acquired {
		return CachedResponse{}, ErrRequestInFlight // HTTP 409 Conflict + Retry-After: 1
	}

	// Phase 2: Execute business logic (pass a DB tx if mutating local Postgres state)
	res, execErr := handler(ctx)
	if execErr != nil {
		// Release transient failure lease so client retry can re-attempt immediately
		_, _ = pool.Exec(ctx,
			`DELETE FROM idempotency_keys WHERE tenant_id = $1 AND idempotency_key = $2 AND status = 'IN_PROGRESS'`,
			tenantID, key,
		)
		return CachedResponse{}, execErr
	}

	// Phase 3: Persist canonical response for deterministic replay
	_, err = pool.Exec(ctx, `
		UPDATE idempotency_keys
		SET status = 'COMPLETED', response_code = $3, response_body = $4
		WHERE tenant_id = $1 AND idempotency_key = $2`,
		tenantID, key, res.StatusCode, res.BodyJSON,
	)
	return res, err
}
```

> **Production Refinement on Lease Claiming**: In `claimSQL`, distinguish the original winner from a concurrent duplicate in one expression by adding `RETURNING ..., (xmax = 0 OR idempotency_keys.locked_until = now() + $4::interval) AS acquired` (since `now()` evaluates identically to transaction start `transaction_timestamp()` across the statement!). If `acquired == false` and `status == 'IN_PROGRESS'`, immediately return `ErrRequestInFlight` (`HTTP 409`).

### Inbound Webhook Security & Replay Checklist
1. **Verify Raw Bytes Before JSON Parsing**: Compute `HMAC-SHA256(webhook_secret, timestamp + "." + raw_body)` using constant-time comparison (`hmac.Equal` / `hmac.compare_digest`). Re-serializing parsed JSON breaks whitespace/key-order signatures!
2. **Enforce a `300-second` Timestamp Window**: Reject any webhook whose header timestamp deviates from server NTP clock by `> 5 minutes` to block captured-packet replay attacks, while deduplicating `provider_event_id` in an `inbox_events` primary-key table for at least `7 days`.
