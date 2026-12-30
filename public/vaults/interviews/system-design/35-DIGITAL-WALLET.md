# Design a Digital Wallet & Ledger System (PayPal / Venmo / Apple Pay)

---

## 1. Requirements Clarification

### Functional Requirements

| #   | Requirement         | Description                                                                       |
| --- | ------------------- | --------------------------------------------------------------------------------- |
| 1   | Wallet Creation     | Every user gets a wallet on registration; supports personal and business accounts |
| 2   | Top-up / Deposit    | Fund wallet from linked bank (ACH), debit card push, or wire transfer             |
| 3   | P2P Transfer        | Send money instantly to another wallet user by email/phone/username               |
| 4   | Withdraw            | Pull funds from wallet to linked bank account (ACH or wire)                       |
| 5   | Payment             | Pay merchants; wallet is debited, merchant wallet or bank is credited             |
| 6   | Transaction History | Paginated, filterable ledger of all wallet events                                 |
| 7   | Balance Inquiry     | Real-time available balance and pending/reserved amounts                          |
| 8   | Refunds & Reversals | Reverse or partially refund completed transactions                                |
| 9   | Multi-currency      | Hold and convert between currencies; display in user's preferred currency         |
| 10  | Recurring Payments  | Schedule recurring transfers and standing orders                                  |
| 11  | Escrow              | Hold funds in escrow for marketplace transactions, release on condition           |
| 12  | Notifications       | Push/email/SMS alerts for every wallet event                                      |

### Non-Functional Requirements

| #   | Requirement      | Target                                                            |
| --- | ---------------- | ----------------------------------------------------------------- |
| 1   | Transfer latency | < 500ms end-to-end for P2P (p99)                                  |
| 2   | Balance accuracy | 100% — zero tolerance for errors                                  |
| 3   | Availability     | 99.999% (< 5.26 minutes downtime/year)                            |
| 4   | Throughput       | 5,000 TPS sustained; 20,000 TPS peak                              |
| 5   | Durability       | Zero transaction loss — write-ahead log + synchronous replication |
| 6   | Audit            | Complete, immutable history for every state change                |
| 7   | Consistency      | Strong consistency for all balance mutations                      |
| 8   | Idempotency      | Exactly-once semantics for every operation                        |
| 9   | Compliance       | KYC/AML, PCI-DSS, SOX audit trail, GDPR                           |
| 10  | Encryption       | All PII and financial data encrypted at rest and in transit       |

### Scale Estimation

```
Wallets:               100,000,000 (100M users)
Active wallets/day:     20,000,000 (20% DAU)
Transactions/day:       50,000,000 (50M)
Daily volume:          $10,000,000,000 ($10B)
Average transaction:   $200

Peak TPS (8-hour day, 3x average):
  50M / 86,400s = ~578 TPS average
  Peak (3x)     = ~1,734 TPS
  Flash events  = ~20,000 TPS (PayDay, Black Friday)

Ledger entries (2 per transaction — debit + credit):
  50M * 2 = 100M ledger rows/day

Storage:
  Wallet record:       ~500 bytes  → 100M * 500B = 50 GB
  Transaction record:  ~2 KB       → 50M/day * 2KB = 100 GB/day
  Ledger entry:        ~500 bytes  → 100M/day * 500B = 50 GB/day
  Audit log:           ~1 KB       → 200M/day * 1KB = 200 GB/day

  5-year retention:    (100 + 50 + 200) GB * 365 * 5 = ~632 TB raw
  After compression:   ~150 TB (4:1 compression on structured data)

Cache (hot wallets):
  Top 1M wallets * 200 bytes = 200 MB — fits in single Redis node
  Balance cache TTL: 1 second (near-real-time reads)
```

---

## 2. API Design

### Wallet API

```
GET    /v1/wallets/me                           Get my wallet info and balances
GET    /v1/wallets/{walletId}                   Get wallet by ID (admin / KYC service)
POST   /v1/wallets                              Create wallet (called internally on user registration)
PATCH  /v1/wallets/{walletId}/status            Freeze / unfreeze wallet (compliance)
```

**GET /v1/wallets/me Response:**

```json
{
  "walletId": "wlt_a1b2c3d4",
  "userId": "usr_x9y8z7w6",
  "status": "active",
  "balances": [
    {
      "currency": "USD",
      "available": "1250.00",
      "pending": "50.00",
      "reserved": "0.00",
      "total": "1300.00"
    }
  ],
  "kycTier": 2,
  "dailyLimits": {
    "send": { "limit": "10000.00", "used": "200.00", "currency": "USD" },
    "withdraw": { "limit": "5000.00", "used": "0.00", "currency": "USD" }
  },
  "createdAt": "2023-01-15T10:00:00Z"
}
```

### Transfer API

```
POST   /v1/transfers                            Initiate P2P transfer
GET    /v1/transfers/{transferId}               Get transfer status
POST   /v1/transfers/{transferId}/cancel        Cancel pending transfer
POST   /v1/transfers/{transferId}/reverse       Reverse completed transfer
```

**POST /v1/transfers Request:**

```json
{
  "idempotencyKey": "idem_550e8400-e29b-41d4-a716-446655440000",
  "fromWalletId": "wlt_a1b2c3d4",
  "toWalletId": "wlt_e5f6g7h8",
  "amount": "50.00",
  "currency": "USD",
  "description": "Dinner split",
  "metadata": {
    "note": "Thai food last night",
    "tags": ["food", "split"]
  }
}
```

**POST /v1/transfers Response (201 Created):**

```json
{
  "transferId": "txn_7a8b9c0d",
  "status": "completed",
  "fromWalletId": "wlt_a1b2c3d4",
  "toWalletId": "wlt_e5f6g7h8",
  "amount": "50.00",
  "currency": "USD",
  "ledgerEntries": [
    {
      "entryId": "led_001",
      "accountId": "wlt_a1b2c3d4",
      "type": "debit",
      "amount": "50.00"
    },
    {
      "entryId": "led_002",
      "accountId": "wlt_e5f6g7h8",
      "type": "credit",
      "amount": "50.00"
    }
  ],
  "completedAt": "2024-03-01T14:23:01.234Z",
  "idempotencyKey": "idem_550e8400-e29b-41d4-a716-446655440000"
}
```

### Top-up and Withdrawal API

```
POST   /v1/topups                               Fund wallet from bank or card
GET    /v1/topups/{topupId}                     Get top-up status
POST   /v1/withdrawals                          Withdraw to linked bank
GET    /v1/withdrawals/{withdrawalId}           Get withdrawal status
```

**POST /v1/topups Request:**

```json
{
  "idempotencyKey": "idem_abc123",
  "walletId": "wlt_a1b2c3d4",
  "amount": "500.00",
  "currency": "USD",
  "fundingSource": {
    "type": "debit_card",
    "paymentMethodId": "pm_visa_4242"
  }
}
```

### Ledger API

```
GET    /v1/ledger?walletId=&currency=&from=&to=&page=&limit=
GET    /v1/ledger/{entryId}
```

**GET /v1/ledger Response:**

```json
{
  "entries": [
    {
      "entryId": "led_001",
      "transactionId": "txn_7a8b9c0d",
      "walletId": "wlt_a1b2c3d4",
      "type": "debit",
      "amount": "50.00",
      "currency": "USD",
      "balanceBefore": "1300.00",
      "balanceAfter": "1250.00",
      "description": "P2P transfer to @alice",
      "createdAt": "2024-03-01T14:23:01.234Z"
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 1450 }
}
```

---

## 3. Data Model

### Wallets Table

```sql
CREATE TABLE wallets (
    wallet_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL UNIQUE,
    wallet_type     VARCHAR(20) NOT NULL,  -- 'personal','business','escrow','platform','fee_pool'
    status          VARCHAR(20) NOT NULL DEFAULT 'active',
                    -- 'active','frozen','suspended','closed'
    kyc_tier        SMALLINT NOT NULL DEFAULT 0,  -- 0=unverified, 1=basic, 2=standard, 3=enhanced
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_wallet_type CHECK (
        wallet_type IN ('personal','business','escrow','platform','fee_pool')
    )
);

CREATE INDEX idx_wallets_user_id ON wallets(user_id);
CREATE INDEX idx_wallets_status  ON wallets(status);
```

### Wallet Balances Table (Materialized, Append-Only Updates)

```sql
CREATE TABLE wallet_balances (
    balance_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id       UUID NOT NULL REFERENCES wallets(wallet_id),
    currency        CHAR(3) NOT NULL,           -- ISO 4217 e.g. 'USD','EUR'
    available       NUMERIC(20, 8) NOT NULL DEFAULT 0,
    pending         NUMERIC(20, 8) NOT NULL DEFAULT 0,
    reserved        NUMERIC(20, 8) NOT NULL DEFAULT 0,
    version         BIGINT NOT NULL DEFAULT 0,  -- optimistic lock version
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT pk_wallet_balance UNIQUE (wallet_id, currency),
    CONSTRAINT non_negative_available CHECK (available >= 0),
    CONSTRAINT non_negative_pending   CHECK (pending >= 0),
    CONSTRAINT non_negative_reserved  CHECK (reserved >= 0)
);

CREATE INDEX idx_wallet_balances_wallet ON wallet_balances(wallet_id);
```

### Transactions Table

```sql
CREATE TABLE transactions (
    transaction_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    idempotency_key     VARCHAR(255) NOT NULL UNIQUE,
    transaction_type    VARCHAR(30) NOT NULL,
                        -- 'p2p_transfer','topup','withdrawal','payment','refund','reversal','fee'
    status              VARCHAR(20) NOT NULL DEFAULT 'initiated',
                        -- 'initiated','pending','authorized','settled','completed','failed','reversed'
    from_wallet_id      UUID REFERENCES wallets(wallet_id),
    to_wallet_id        UUID REFERENCES wallets(wallet_id),
    amount              NUMERIC(20, 8) NOT NULL,
    currency            CHAR(3) NOT NULL,
    exchange_rate       NUMERIC(20, 8),          -- if cross-currency
    base_currency       CHAR(3),                 -- original currency before FX
    base_amount         NUMERIC(20, 8),          -- original amount before FX
    fee_amount          NUMERIC(20, 8) NOT NULL DEFAULT 0,
    description         TEXT,
    reference_id        UUID,                    -- linked transaction (reversal points to original)
    failure_reason      TEXT,
    metadata            JSONB,
    risk_score          SMALLINT,                -- 0-100, from fraud engine
    initiated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    authorized_at       TIMESTAMPTZ,
    settled_at          TIMESTAMPTZ,
    completed_at        TIMESTAMPTZ,
    failed_at           TIMESTAMPTZ,
    expires_at          TIMESTAMPTZ,             -- for pending authorizations

    CONSTRAINT valid_amount CHECK (amount > 0),
    CONSTRAINT valid_fee    CHECK (fee_amount >= 0)
);

CREATE INDEX idx_txn_idempotency    ON transactions(idempotency_key);
CREATE INDEX idx_txn_from_wallet    ON transactions(from_wallet_id, initiated_at DESC);
CREATE INDEX idx_txn_to_wallet      ON transactions(to_wallet_id, initiated_at DESC);
CREATE INDEX idx_txn_status         ON transactions(status) WHERE status NOT IN ('completed','failed');
CREATE INDEX idx_txn_reference      ON transactions(reference_id);
```

### Ledger Entries Table (Double-Entry Bookkeeping)

```sql
CREATE TABLE ledger_entries (
    entry_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id      UUID NOT NULL REFERENCES transactions(transaction_id),
    wallet_id           UUID NOT NULL REFERENCES wallets(wallet_id),
    account_type        VARCHAR(30) NOT NULL,   -- 'wallet','escrow','fee_pool','platform'
    entry_type          VARCHAR(10) NOT NULL,   -- 'debit' or 'credit'
    amount              NUMERIC(20, 8) NOT NULL,
    currency            CHAR(3) NOT NULL,
    balance_before      NUMERIC(20, 8) NOT NULL,
    balance_after       NUMERIC(20, 8) NOT NULL,
    description         TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_entry_type CHECK (entry_type IN ('debit','credit')),
    CONSTRAINT valid_amount     CHECK (amount > 0),
    CONSTRAINT balance_after_check CHECK (
        (entry_type = 'debit'  AND balance_after = balance_before - amount) OR
        (entry_type = 'credit' AND balance_after = balance_before + amount)
    )
);

-- Immutable: no UPDATE or DELETE allowed (enforced by DB trigger or row-level policy)
CREATE INDEX idx_ledger_transaction ON ledger_entries(transaction_id);
CREATE INDEX idx_ledger_wallet_time ON ledger_entries(wallet_id, created_at DESC);
CREATE INDEX idx_ledger_currency    ON ledger_entries(currency, created_at DESC);
```

### Idempotency Keys Table

```sql
CREATE TABLE idempotency_keys (
    idempotency_key     VARCHAR(255) PRIMARY KEY,
    user_id             UUID NOT NULL,
    endpoint            VARCHAR(100) NOT NULL,
    request_hash        CHAR(64) NOT NULL,      -- SHA-256 of request body
    response_status     SMALLINT,
    response_body       JSONB,
    transaction_id      UUID,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at          TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '24 hours'
);

CREATE INDEX idx_idem_user ON idempotency_keys(user_id);
```

### Audit Log Table (Immutable Append-Only)

```sql
CREATE TABLE audit_log (
    log_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type     VARCHAR(50) NOT NULL,   -- 'transaction','wallet','ledger_entry','user'
    entity_id       UUID NOT NULL,
    action          VARCHAR(50) NOT NULL,   -- 'created','status_changed','frozen','reversed'
    actor_id        UUID,                   -- user or service that triggered
    actor_type      VARCHAR(20),            -- 'user','service','admin','compliance'
    old_state       JSONB,
    new_state       JSONB,
    ip_address      INET,
    user_agent      TEXT,
    request_id      UUID,
    occurred_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Partition by month for retention management
CREATE INDEX idx_audit_entity    ON audit_log(entity_type, entity_id, occurred_at DESC);
CREATE INDEX idx_audit_actor     ON audit_log(actor_id, occurred_at DESC);
CREATE INDEX idx_audit_occurred  ON audit_log(occurred_at DESC);
```

### Payment Methods Table (Bank Links, Cards)

```sql
CREATE TABLE payment_methods (
    method_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL,
    method_type     VARCHAR(20) NOT NULL,  -- 'bank_account','debit_card','credit_card'
    status          VARCHAR(20) NOT NULL DEFAULT 'pending_verification',
    token           VARCHAR(255) NOT NULL UNIQUE,  -- vault token, never raw PAN
    last_four       CHAR(4),
    bank_name       VARCHAR(100),
    routing_number  VARCHAR(9),            -- encrypted at rest
    is_default      BOOLEAN NOT NULL DEFAULT FALSE,
    verified_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_pm_user ON payment_methods(user_id);
```

---

## 4. High-Level Architecture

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
      max-width: 1460px;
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
    svg { display: block; width: 100%; min-width: 1460px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1460 1260" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="35-digital-wallet-0-0-title 35-digital-wallet-0-0-desc">
        <title id="35-digital-wallet-0-0-title">High-Level Architecture</title>
        <desc id="35-digital-wallet-0-0-desc">Architecture diagram for 4. High-Level Architecture illustrating relationships across Mobile App, Web Client, Merchant SDK, API Gateway (Auth, TLS, Rate Limit) and 13 related components.</desc>
        <defs>
          <pattern id="35-digital-wallet-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="35-digital-wallet-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="35-digital-wallet-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="35-digital-wallet-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="35-digital-wallet-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#35-digital-wallet-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 500,112 V 124 Q 500,132 508,132 H 645 Q 653,132 653,140 V 208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 696,112 V 148 H 692 V 208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 884,112 V 156 Q 884,164 876,164 H 739 Q 731,164 731,172 V 208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 649,276 V 288 Q 649,296 641,296 H 488 Q 480,296 480,304 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 688,276 V 312 H 684 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 727,276 V 320 Q 727,328 735,328 H 894 Q 902,328 902,336 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 484,440 V 452 Q 484,460 492,460 H 649 Q 657,460 657,468 V 536" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#35-digital-wallet-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 680,440 V 468 Q 680,476 688,476 H 696 Q 704,476 704,484 V 536" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 906,440 V 484 Q 906,492 898,492 H 759 Q 751,492 751,500 V 536" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 625,620 V 632 Q 625,640 617,640 H 188 Q 180,640 180,648 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 652,620 V 648 Q 652,656 644,656 H 452 Q 444,656 444,664 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 679,620 V 664 Q 679,672 687,672 H 700 Q 708,672 708,680 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 705,620 V 680 Q 705,688 713,688 H 954 Q 962,688 962,696 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 732,620 V 696 Q 732,704 740,704 H 956 a 6,6 0 0,1 12,0 H 1204 Q 1212,704 1212,712 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 759,620 V 712 Q 759,720 767,720 H 956 a 6,6 0 0,1 12,0 H 1206 a 6,6 0 0,1 12,0 H 1336 Q 1344,720 1344,728 V 844 Q 1344,852 1336,852 H 708 Q 700,852 700,860 V 944" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1163,832 V 860 Q 1163,868 1171,868 H 1352 Q 1360,868 1360,876 V 1024 Q 1360,1032 1352,1032 H 458 Q 450,1032 450,1040 V 1108" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1216,832 V 876 Q 1216,884 1224,884 H 1368 Q 1376,884 1376,892 V 1040 Q 1376,1048 1368,1048 H 682 Q 674,1048 674,1056 V 1108" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1269,832 V 892 Q 1269,900 1277,900 H 1354 a 6,6 0 0,1 12,0 H 1384 Q 1392,900 1392,908 V 1056 Q 1392,1064 1384,1064 H 930 Q 922,1064 922,1072 V 1108" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-0-0-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 484,440 V 452 Q 484,460 492,460 H 649 Q 657,460 657,468 V 536"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Mobile App, Web Client, Merchant SDK">
          <rect class="dd-mask" x="424" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="424" y="48" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="432" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="448" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="500" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mobile App</text>
          <rect class="dd-mask" x="616" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="616" y="48" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="624" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="640" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="692" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Web Client</text>
          <rect class="dd-mask" x="808" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="808" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="816" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="830" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="884" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Merchant SDK</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: API Gateway">
          <rect class="dd-mask" x="608" y="208" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="608" y="208" width="168" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="616" y="214" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="632" y="223" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="692" y="245" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
          <text class="dd-txt-muted" x="692" y="263" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Auth, TLS, Rate Limit)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Wallet Service, Transfer Service, Topup/Withdraw Service">
          <rect class="dd-mask" x="388" y="372" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="388" y="372" width="184" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="396" y="378" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="414" y="387" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="409" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Wallet Service</text>
          <text class="dd-txt-muted" x="480" y="427" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(balance read, KYC checks)</text>
          <rect class="dd-mask" x="612" y="372" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="612" y="372" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="620" y="378" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="634" y="387" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="688" y="409" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transfer Service</text>
          <text class="dd-txt-muted" x="688" y="427" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(P2P, payments)</text>
          <rect class="dd-mask" x="804" y="372" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="804" y="372" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="812" y="378" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="826" y="387" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="902" y="409" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Topup/Withdraw Service</text>
          <text class="dd-txt-muted" x="902" y="427" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(ACH, cards)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Ledger Service">
          <rect class="dd-mask" x="592" y="536" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="592" y="536" width="200" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="600" y="542" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="616" y="551" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="692" y="575" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ledger Service</text>
          <text class="dd-txt-muted" x="692" y="593" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(double-entry writes, balance</text>
          <text class="dd-txt-muted" x="692" y="606" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">mutations, idempotency)</text>
          <text class="dd-wm-accent" x="784" y="614" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Primary DB (PostgreSQL sync repl), Read Replica (PostgreSQL), Ledger Ar">
          <rect class="dd-mask" x="64" y="764" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="64" y="764" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="72" y="770" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="86" y="779" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="180" y="802" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Primary DB (PostgreSQL sync</text>
          <text class="dd-txt-ink" x="180" y="817" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">repl)</text>
          <rect class="dd-mask" x="336" y="764" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="336" y="764" width="216" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="344" y="770" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="358" y="779" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="444" y="807" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Read Replica (PostgreSQL)</text>
          <rect class="dd-mask" x="592" y="764" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="592" y="764" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="600" y="770" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="618" y="779" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="708" y="802" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ledger Archive (S3/Parquet,</text>
          <text class="dd-txt-ink" x="708" y="817" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">7-yr retain)</text>
          <rect class="dd-mask" x="864" y="764" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="864" y="764" width="196" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="872" y="770" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="890" y="779" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="962" y="802" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Cluster (balance</text>
          <text class="dd-txt-ink" x="962" y="817" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">cache, idempotency)</text>
          <rect class="dd-mask" x="1100" y="764" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="1100" y="764" width="224" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="1108" y="770" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1126" y="779" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="1212" y="802" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka Cluster (txn &amp; audit</text>
          <text class="dd-txt-ink" x="1212" y="817" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">events)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Fraud Engine (ML, velocity, device fp)">
          <rect class="dd-mask" x="576" y="944" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="576" y="944" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="584" y="950" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="598" y="959" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="692" y="982" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fraud Engine (ML, velocity,</text>
          <text class="dd-txt-ink" x="692" y="997" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">device fp)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Notification Service, Reconciliation Service (daily batch), Compliance ">
          <rect class="dd-mask" x="360" y="1108" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="1108" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="368" y="1114" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="382" y="1123" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="450" y="1151" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notification Service</text>
          <rect class="dd-mask" x="580" y="1108" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="580" y="1108" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="588" y="1114" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="602" y="1123" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="678" y="1146" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reconciliation Service</text>
          <text class="dd-txt-ink" x="678" y="1161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(daily batch)</text>
          <rect class="dd-mask" x="816" y="1108" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="816" y="1108" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="824" y="1114" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="838" y="1123" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="922" y="1146" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Compliance Service (KYC,</text>
          <text class="dd-txt-ink" x="922" y="1161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AML, SAR)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1208" x2="1420" y2="1208" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1224" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1236" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1236" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="265" y="1236" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="285" y="1244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-store" x="395" y="1236" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="1244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="505" y="1236" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="525" y="1244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Transfer Flow Sequence

```html preview title="Transfer Flow Sequence"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Transfer Flow Sequence</title>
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
    <h1>Transfer Flow Sequence</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 804" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="35-digital-wallet-1-1-title 35-digital-wallet-1-1-desc">
        <title id="35-digital-wallet-1-1-title">Transfer Flow Sequence</title>
        <desc id="35-digital-wallet-1-1-desc">Sequence diagram for Transfer Flow Sequence illustrating relationships across Client, API Gateway, Transfer Svc, Ledger Svc and 1 related components.</desc>
        <defs>
          <pattern id="35-digital-wallet-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="35-digital-wallet-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="35-digital-wallet-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="35-digital-wallet-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="35-digital-wallet-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#35-digital-wallet-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="110" y1="92" x2="110" y2="728" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="290" y1="92" x2="290" y2="728" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="470" y1="92" x2="470" y2="728" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="650" y1="92" x2="650" y2="728" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="830" y1="92" x2="830" y2="728" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Client to API Gateway">
          <line class="dd-line-link" x1="110" y1="136" x2="290" y2="136" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#35-digital-wallet-1-1-arrow-link)"/>
          <rect class="dd-mask" x="152" y="117" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="200" y="126" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /TRANSFERS</text>
          <line class="dd-line-muted" x1="290" y1="184" x2="470" y2="184" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
          <rect class="dd-mask" x="318" y="165" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="380" y="174" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AUTH + RATE LIMIT C…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Transfer Svc to Ledger Svc">
          <line class="dd-line-muted" x1="470" y1="232" x2="650" y2="232" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
          <rect class="dd-mask" x="506" y="213" width="108" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="560" y="222" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">IDEMPOTENCY CHECK</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Ledger Svc to Database">
          <line class="dd-line-muted" x1="650" y1="280" x2="830" y2="280" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
          <rect class="dd-mask" x="682" y="261" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="740" y="270" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SELECT IDEMPOTENCY…</text>
          <path class="dd-line-muted" d="M 470 328 H 506 V 352 H 472" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
          <rect class="dd-mask" x="514" y="334" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="572" y="343" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FRAUD ENGINE SCORE…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Transfer Svc to Ledger Svc">
          <line class="dd-line-muted" x1="470" y1="384" x2="650" y2="384" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
          <rect class="dd-mask" x="504" y="365" width="112" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="560" y="374" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BEGIN TRANSFER TXN</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Ledger Svc to Database">
          <line class="dd-line-muted" x1="650" y1="432" x2="830" y2="432" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
          <rect class="dd-mask" x="678" y="413" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="740" y="422" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BEGIN -&gt; SELECT FOR…</text>
          <line class="dd-line-muted" x1="830" y1="480" x2="650" y2="480" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
          <rect class="dd-mask" x="708" y="461" width="64" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="740" y="470" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COMMITTED</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Ledger Svc to Transfer Svc">
          <line class="dd-line-muted" x1="650" y1="528" x2="470" y2="528" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
          <rect class="dd-mask" x="528" y="509" width="64" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="560" y="518" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COMMITTED</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Transfer Svc to Transfer Svc">
          <path class="dd-line-muted" d="M 470 576 H 506 V 600 H 472" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
          <rect class="dd-mask" x="514" y="582" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="576" y="591" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUBLISH EVENT TO KA…</text>
          <line class="dd-line-muted" x1="470" y1="632" x2="290" y2="632" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
          <rect class="dd-mask" x="344" y="613" width="72" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="380" y="622" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">201 CREATED</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: API Gateway to Client">
          <line class="dd-line-accent" x1="290" y1="680" x2="110" y2="680" stroke="#bf4520" stroke-width="1.4" marker-end="url(#35-digital-wallet-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="160" y="661" width="80" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="200" y="670" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">201 RESPONSE</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="140" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="110" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client</text>
        <rect class="dd-mask" x="220" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="220" y="32" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="228" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="244" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="290" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
        <rect class="dd-mask" x="400" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="400" y="32" width="140" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="408" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="424" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="470" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transfer Svc</text>
        <rect class="dd-mask" x="580" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="580" y="32" width="140" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="588" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="606" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
        <text class="dd-txt-ink" x="650" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ledger Svc</text>
        <rect class="dd-mask" x="760" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="760" y="32" width="140" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="768" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="782" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
        <text class="dd-txt-ink" x="830" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Database</text>
        <line class="dd-rule" x1="40" y1="752" x2="920" y2="752" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="768" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="784" x2="68" y2="784" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#35-digital-wallet-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="787" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="784" x2="212" y2="784" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#35-digital-wallet-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="787" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="784" x2="352" y2="784" stroke="#bf4520" stroke-width="1.4" marker-end="url(#35-digital-wallet-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="787" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

## 5. Deep Dive: Double-Entry Bookkeeping

Every financial movement creates exactly two ledger entries: one debit and one credit of equal magnitude. The system is always balanced — the sum of all debits equals the sum of all credits across all accounts.

```
Account Types and Normal Balances (Platform Balance-Sheet Perspective):
+---------------------------+--------------------+---------------------------------------+
| Account Type              | Normal Balance     | Example                               |
+---------------------------+--------------------+---------------------------------------+
| Safeguarding Bank Account | Debit (asset)      | Partner FBO cash holding $500M        |
| Card / ACH Clearing       | Debit (asset)      | In-flight processor receivables $12M  |
| User Wallet               | Credit (liability) | Platform owes Alice $1,000            |
| Merchant Wallet           | Credit (liability) | Platform owes Shop $5,000             |
| Escrow Account            | Credit (liability) | Marketplace buyer hold $200           |
| Suspense                  | Credit (liability) | Unmatched incoming funds $0           |
| Platform Revenue          | Credit (revenue)   | Recognized platform earnings $50K     |
| Fee Pool                  | Credit (revenue)   | Collected transaction fees $2K        |
+---------------------------+--------------------+---------------------------------------+

Wallet Top-Up: Alice funds $500 from Bank/Card
+-----+---------------------------+---------+---------+
| Seq | Account                   | Debit   | Credit  |
+-----+---------------------------+---------+---------+
|  1  | Safeguarding Bank Account | $500.00 |         |  <- debit increases cash asset
|  2  | Alice's Wallet            |         | $500.00 |  <- credit increases wallet liability
+-----+---------------------------+---------+---------+

P2P Transfer: Alice sends $50 to Bob
+-----+------------------+--------+--------+
| Seq | Account          | Debit  | Credit |
+-----+------------------+--------+--------+
|  1  | Alice's Wallet   | $50.00 |        |  <- debit reduces Alice's wallet liability
|  2  | Bob's Wallet     |        | $50.00 |  <- credit increases Bob's wallet liability
+-----+------------------+--------+--------+
     Sum of Debits = Sum of Credits = $50 (BALANCED)

Transfer with Fee: Alice pays $100 to merchant, $1.50 fee
+-----+-------------------+---------+---------+
| Seq | Account           | Debit   | Credit  |
+-----+-------------------+---------+---------+
|  1  | Alice's Wallet    | $101.50 |         |
|  2  | Merchant Wallet   |         | $100.00 |
|  3  | Fee Pool          |         |   $1.50 |
+-----+-------------------+---------+---------+
     Sum Debits = $101.50  Sum Credits = $101.50 (BALANCED)
```

### Ledger Integrity Invariants

```sql
-- Invariant: every transaction must balance (checked by reconciliation job)
SELECT
    transaction_id,
    SUM(CASE WHEN entry_type = 'debit'  THEN amount ELSE 0 END) AS total_debits,
    SUM(CASE WHEN entry_type = 'credit' THEN amount ELSE 0 END) AS total_credits,
    SUM(CASE WHEN entry_type = 'debit'  THEN amount ELSE 0 END) -
    SUM(CASE WHEN entry_type = 'credit' THEN amount ELSE 0 END) AS imbalance
FROM ledger_entries
GROUP BY transaction_id
HAVING SUM(CASE WHEN entry_type = 'debit'  THEN amount ELSE 0 END) <>
       SUM(CASE WHEN entry_type = 'credit' THEN amount ELSE 0 END);
-- Expected result: ZERO rows (no imbalanced transactions)
```

---

## 6. Deep Dive: Balance Model — Stored vs. Computed

```
Option A: Stored Balance (Materialized)
+------------------------------------+   +------------------------------------+
|  wallet_balances row               |   | + Fast O(1) balance reads          |
|  wallet_id | currency | available  |   | + Supports high TPS                |
|  wlt_001   | USD      | 1250.00   |   | - Must update atomically with entry |
+------------------------------------+   | - Risk of drift if bug in update   |
                                         | - Requires optimistic locking       |
                                         +------------------------------------+

Option B: Computed Balance (Sum of Ledger)
+------------------------------------+   +------------------------------------+
|  SELECT SUM(credit) - SUM(debit)   |   | + Always authoritative             |
|  FROM ledger_entries               |   | + No drift possible                |
|  WHERE wallet_id = 'wlt_001'       |   | - O(n) scan — too slow at scale    |
+------------------------------------+   | - Cannot shard easily              |
                                         | - Cannot support 5K TPS reads      |
                                         +------------------------------------+

Chosen Approach: Hybrid (Stored + Periodic Verification)
+------------------------------------------------------------------+
| Runtime: Use stored balance for reads and writes                 |
|   - Atomic update: UPDATE wallet_balances ... WHERE version = n  |
|   - If version mismatch -> retry (optimistic lock)               |
|                                                                  |
| Nightly: Reconcile stored balance against ledger sum             |
|   - SELECT wallet_id, SUM() FROM ledger_entries GROUP BY wallet  |
|   - Compare against wallet_balances.available                    |
|   - Alert and auto-correct discrepancies (never silently fix)    |
+------------------------------------------------------------------+
```

---

## 7. Deep Dive: Transaction Lifecycle

```
                         INITIATED
                             |
                      fraud_score < threshold?
                     /                        \
                   YES                         NO
                    |                           |
                PENDING                      FAILED
                    |                       (fraud_reject)
          sufficient balance?
         /                   \
       YES                    NO
        |                      |
   AUTHORIZED               FAILED
        |                  (insufficient_funds)
   payment_method
    confirmed?
   /          \
 YES           NO
  |             |
SETTLED       FAILED
  |          (auth_declined)
  |
all_parties_cleared?
  /         \
YES          NO
 |            |
COMPLETED    PENDING
             (ACH_delay)
              |
         bank_confirms?
        /            \
      YES              NO
       |                |
   COMPLETED          FAILED
                    (bank_reject)

State Machine transitions (valid paths):
initiated   -> pending, authorized, failed
pending     -> authorized, failed
authorized  -> settled, failed
settled     -> completed, reversed
completed   -> reversed (within reversal window)
reversed    -> (terminal)
failed      -> (terminal, retry creates new transaction)
```

---

## 8. Deep Dive: P2P Transfers and Funding Sources

### Instant Balance Transfer (Both Wallets Funded)

```
Alice (funded wallet) ---[$50]--> Bob (wallet)

Steps (single DB transaction, < 100ms):
1. Lock Alice's wallet_balance row (SELECT FOR UPDATE)
2. Lock Bob's wallet_balance row (SELECT FOR UPDATE) [always lock lower wallet_id first to prevent deadlock]
3. Check Alice.available >= 50.00
4. INSERT transaction record (status='authorized')
5. INSERT ledger_entry: Alice DEBIT $50, balance_before/after captured
6. INSERT ledger_entry: Bob CREDIT $50, balance_before/after captured
7. UPDATE Alice.available = available - 50, version++
8. UPDATE Bob.available = available + 50, version++
9. UPDATE transaction status = 'completed'
10. COMMIT

Total time: ~50ms for DB round trips
```

### ACH-Funded Transfer (Bank → Wallet → Recipient)

```
Alice (low balance) + Bank Account ---[$500]--> Bob

Day 0:
  Alice initiates $500 transfer
  System creates ACH pull request for $500 from Alice's bank
  Alice's wallet.pending += $500 (reserved, not available)
  Transfer sits in status='pending'
  Bob sees "pending $500" in his feed

Day 2 (ACH settles):
  Bank confirms $500 cleared
  Alice's wallet.pending -= $500, available += $500 (briefly)
  Atomic transfer: Alice -$500, Bob +$500
  Status = 'completed'

ACH Timeline:
  Standard: 2-3 business days
  Same-day ACH (NACHA): by 5pm ET
  Instant via debit card push (Visa Direct / MC Send): < 30 minutes
```

---

## 9. Deep Dive: Top-up and Withdrawal

### Top-up Flow

```
1. Debit Card Push (Visa Direct / MC Send) — Fastest
   Client selects debit card -> API tokenizes card -> Vault returns token
   Transfer Service -> Card Processor (acquire) -> Issuer authorization
   On success: wallet.available += amount, create ledger entries
   Time to fund: < 30 minutes
   Fee: ~1.5% interchange

2. ACH Bank Transfer (Pull) — Standard
   User links bank (Plaid OAuth or micro-deposits)
   ACH pull initiated via banking rails (FedACH / NACHA)
   Funds held in suspense account until settlement
   Day 0: wallet.pending += amount
   Day 2: ACH settles, move from suspense to wallet.available
   Time: 2-3 business days
   Fee: ~$0.25-1.00 flat

3. Wire Transfer — Large Amounts
   Bank initiates wire to our bank account
   Treasury team matches incoming wire to wallet (reference number)
   Manual or automated matching via reference code
   Time: same day (domestic), 1-2 days (international SWIFT)
   Fee: $15-30 flat

Top-up State Flow:
  CREATED -> PROCESSING -> PENDING -> SETTLED -> COMPLETED
                       \-> FAILED (NSF, declined, bank error)
```

### Withdrawal Flow

```
Withdrawal: Wallet -> Bank (ACH Push)
  User requests withdrawal
  Fraud check: unusual amount, new bank, velocity
  Hold funds: wallet.available -= amount, reserved += amount
  Queue ACH push to user's bank (Originating Depository Financial Institution)
  Status: PENDING -> PROCESSING -> SETTLED -> COMPLETED
  On failure (invalid routing): return funds to available

Same-day vs standard:
  Standard ACH push: T+1 to T+2 business days
  Same-day ACH: submitted before 2:45 PM ET cutoff, credited by 5 PM
  Fee: free to user (cost to platform: ~$0.25)

Bank Account Linking Verification:
  Option A: Micro-deposits (1-3 days)
    Platform sends 2 small deposits ($0.01-$0.99)
    User confirms both amounts
    Bank account status: verified

  Option B: Plaid OAuth instant verification
    User logs into bank via OAuth in-app
    Plaid returns account/routing after consent
    Instant — no micro-deposits
    Fee: ~$0.50-2.00 per link
```

---

## 10. Deep Dive: Idempotency and Exactly-Once Semantics

```
The Problem: Network timeout after DB commit
  Client sends POST /transfers
  Server processes, commits to DB, sends response
  Network drops response before client receives it
  Client retries -> duplicate transfer?

Solution: Idempotency Key

Request Header: Idempotency-Key: idem_550e8400-e29b-41d4-a716-446655440000

Server Algorithm:
+------------------------------------------------------------------------+
| 1. Extract idempotency key from header                                 |
| 2. Compute SHA-256 of request body                                     |
| 3. SELECT * FROM idempotency_keys WHERE key = ?                        |
|    a. NOT FOUND: proceed with processing (INSERT key first, in_flight) |
|    b. FOUND + same body hash + completed: return cached response       |
|    c. FOUND + different body hash: return 422 (conflicting request)    |
|    d. FOUND + in_flight: return 409 (request in progress, retry later) |
| 4. Process transaction                                                  |
| 5. UPDATE idempotency_keys SET response = ?, status = 'completed'     |
|    WHERE key = ?                                                        |
+------------------------------------------------------------------------+

Key properties:
  - Keys are scoped per user (user_id + key = unique pair)
  - Keys expire after 24 hours
  - In-flight protection prevents concurrent duplicate requests
  - Response is cached exactly once per key

Redis-based lock for in-flight protection:
  SET "idem:{key}" "processing" EX 30 NX
  If SET returns nil -> another request is processing this key
  After commit -> update Postgres + release Redis lock
```

---

## 11. Deep Dive: Concurrency Control

### Optimistic Locking for Balance Updates

```sql
-- Read balance with version
SELECT available, version
FROM wallet_balances
WHERE wallet_id = 'wlt_001' AND currency = 'USD';
-- Returns: available=1000.00, version=42

-- Update with version check (optimistic lock)
UPDATE wallet_balances
SET
    available = available - 50.00,
    version   = version + 1,
    updated_at = NOW()
WHERE
    wallet_id = 'wlt_001'
    AND currency = 'USD'
    AND version = 42              -- if version changed, UPDATE affects 0 rows
    AND available >= 50.00;       -- prevent going negative

-- Check rows affected
-- 1 row: success
-- 0 rows: conflict (retry up to 3x with exponential backoff)
```

### Pessimistic Locking (SELECT FOR UPDATE) — Used for P2P

```sql
-- In transfer service, inside serializable transaction:
BEGIN;

-- Lock both wallets in deterministic order (lower UUID first) to prevent deadlock
SELECT available, version
FROM wallet_balances
WHERE wallet_id IN ('wlt_001', 'wlt_002') AND currency = 'USD'
ORDER BY wallet_id
FOR UPDATE;                 -- row-level locks acquired

-- Validate
-- ... checks ...

-- Write both in same transaction
UPDATE wallet_balances SET available = available - 50 WHERE wallet_id = 'wlt_001';
UPDATE wallet_balances SET available = available + 50 WHERE wallet_id = 'wlt_002';

COMMIT;
```

### Deadlock Prevention

```
Rule: Always acquire wallet locks in ascending wallet_id order
  Transfer A: wlt_001 -> wlt_002 acquires lock on wlt_001 first, then wlt_002
  Transfer B: wlt_002 -> wlt_001 acquires lock on wlt_001 first (blocks), then wlt_002
  No circular wait -> no deadlock

Database isolation level: REPEATABLE READ (default for PostgreSQL)
For critical transfers: SERIALIZABLE isolation
  - Detects write-write conflicts that REPEATABLE READ misses
  - Serialization failure -> application retries with new transaction
```

---

## 12. Deep Dive: Distributed Transactions (Cross-Shard)

### The Problem

```
Alice's wallet is on Shard A (partitioned by user_id)
Bob's wallet is on Shard B

A single ACID transaction cannot span two database shards.
Options:
  1. Two-Phase Commit (2PC) — strong consistency, low availability
  2. Saga Pattern — eventual consistency, high availability
  3. Single-shard routing — put both on same shard
```

### Option 1: Two-Phase Commit (2PC)

```
Coordinator          Shard A (Alice)      Shard B (Bob)
     |                     |                   |
     |-- PREPARE --------> |                   |
     |-- PREPARE -----------------------> |    |
     |<-- PREPARED -------- |                  |
     |<-- PREPARED ---------------------- |    |
     |-- COMMIT ---------> |                   |
     |-- COMMIT -----------------------> |    |
     |<-- ACK ------------ |                  |
     |<-- ACK ---------------------- |        |

Problems:
  - Coordinator is SPOF (blocking protocol)
  - If coordinator crashes after PREPARE but before COMMIT: shards block indefinitely
  - High latency: 2 network round trips minimum
  - Not supported by most horizontally scalable DBs
```

### Option 2: Saga Pattern (Chosen Approach)

```
Choreography-based Saga for P2P Transfer:

Step 1: Debit Alice (Shard A)
  BEGIN on Shard A
    Lock Alice's balance
    Check sufficient funds
    Debit Alice: available -= 50
    INSERT saga_step: {txn_id, step='debit_sender', status='completed'}
  COMMIT Shard A

  Publish event: "sender_debited" to Kafka

Step 2: Credit Bob (Shard B) — triggered by Kafka consumer
  BEGIN on Shard B
    Credit Bob: available += 50
    INSERT saga_step: {txn_id, step='credit_receiver', status='completed'}
  COMMIT Shard B

  Publish event: "transfer_completed"

Compensation (if Step 2 fails after Step 1):
  Consume "credit_failed" event
  BEGIN on Shard A
    Refund Alice: available += 50
    UPDATE saga_step: step='debit_sender', status='compensated'
  COMMIT Shard A
  Mark transaction FAILED with reason

+-------------------------------------------------------------+
| Saga Steps Table                                            |
| saga_id | txn_id | step             | status | created_at  |
| uuid    | uuid   | 'debit_sender'   | done   | 2024-...    |
| uuid    | uuid   | 'credit_receiver'| done   | 2024-...    |
+-------------------------------------------------------------+
```

### Avoiding Cross-Shard (Platform-Level Wallet)

```
Alternative to saga: route all transfers through platform wallet

Alice (Shard A)  ->  Platform Wallet (Shard P)  ->  Bob (Shard B)

Step 1: BEGIN on Shard A — debit Alice $50, credit Platform $50. COMMIT.
Step 2: BEGIN on Shard B — debit Platform $50, credit Bob $50. COMMIT.

Platform wallet = internal clearing account
  - Each step is single-shard (simple ACID)
  - Platform wallet balance stays near zero (equal debits and credits)
  - Failure of Step 2 leaves Platform wallet with +$50, compensate by refunding Alice
  - Simpler than Saga but introduces platform as intermediary
```

---

## 13. Deep Dive: Reconciliation

```
Reconciliation runs nightly at 02:00 UTC

Internal Ledger Reconciliation:
+------------------------------------------------------------------+
| For each wallet:                                                 |
|   computed_balance = SELECT SUM(credit_amount) - SUM(debit_amt) |
|                      FROM ledger_entries WHERE wallet_id = ?    |
|   stored_balance = SELECT available FROM wallet_balances WHERE  |
|                    wallet_id = ?                                |
|   if abs(computed - stored) > $0.01:                            |
|     INSERT discrepancy_report                                    |
|     alert on-call engineer                                      |
|     DO NOT auto-correct (requires human review)                 |
+------------------------------------------------------------------+

Bank Statement Reconciliation:
+------------------------------------------------------------------+
| Bank sends MT940 / BAI2 statement daily                         |
| Reconciliation service:                                          |
|   1. Parse bank file, extract all credits/debits                |
|   2. Match each bank line to internal ACH record                |
|   3. For matched: mark settlement = confirmed                   |
|   4. For unmatched internal records:                            |
|      -> bank hasn't settled yet (check next day)               |
|      -> after 3 days: flag as EXCEPTION, escalate              |
|   5. For unmatched bank items:                                  |
|      -> unexpected credit: park in suspense account            |
|      -> unexpected debit: possible unauthorized, freeze + alert|
+------------------------------------------------------------------+

Reconciliation Report Schema:
  - run_id, run_date, status
  - total_wallets_checked, discrepancies_found
  - bank_credits_matched, bank_credits_unmatched
  - bank_debits_matched, bank_debits_unmatched
  - exception_list (wallet_id, expected, actual, delta)
```

---

## 14. Deep Dive: Fraud Detection

```
Multi-Layer Fraud Defense:

Layer 1: Rule-Based (Synchronous, < 10ms)
+-------------------------------------------+
| Velocity checks (Redis counters):          |
|   - Transactions in last 1 hour > 10      |
|   - Amount in last 24 hours > $5,000      |
|   - Failed login attempts > 5             |
|   - Unique recipients in last day > 20    |
|                                            |
| Hard Rules (instant reject):               |
|   - Sanctioned country IP                 |
|   - Known fraudulent device fingerprint   |
|   - Transaction to own wallet             |
|   - Duplicate amount + recipient < 10s    |
+-------------------------------------------+

Layer 2: ML Scoring (Synchronous, < 50ms)
+-------------------------------------------+
| Features:                                  |
|   - User behavior graph (graph embedding) |
|   - Transaction amount vs. user history   |
|   - Geo-velocity (NYC to London in 30min?)|
|   - Device trust score                    |
|   - Time-of-day anomaly                   |
|   - Network analysis (fraud ring detect)  |
|                                            |
| Model: Gradient boosting + neural net     |
| Score: 0-100 (100 = highest risk)         |
|   0-30:   AUTO APPROVE                    |
|  30-70:   STEP-UP AUTH (2FA, selfie)      |
|  70-90:   MANUAL REVIEW                   |
|  90-100:  AUTO REJECT                     |
+-------------------------------------------+

Layer 3: Post-Transaction (Async, ongoing)
+-------------------------------------------+
| Stream transaction events to Flink job     |
| Pattern detection:                         |
|   - Structuring (multiple txns just below |
|     $10K threshold -> SAR trigger)        |
|   - Rapid transfer chains (layering)      |
|   - Smurfing (splitting among accounts)   |
| Actions: freeze wallet, escalate to AML   |
+-------------------------------------------+

Device Fingerprinting:
  Browser: canvas fingerprint, font enumeration, WebGL
  Mobile: device ID, hardware attestation (SafetyNet/DeviceCheck)
  Signals: screen resolution, timezone, installed apps (subset)
  Stored: FingerprintJS hash -> device trust score in Redis
```

---

## 15. Deep Dive: KYC/AML Compliance

```
KYC Tiers and Limits:

+--------+------------------------+----------------+-------------------------+
| Tier   | Requirements           | Daily Send     | Annual Volume           |
+--------+------------------------+----------------+-------------------------+
| 0      | Email verified only    | $500           | $3,000                  |
| 1      | Name + DOB + address   | $2,500         | $15,000                 |
| 2      | + Government ID scan   | $10,000        | $50,000                 |
| 3      | + Selfie liveness      | $50,000        | Unlimited               |
| Biz    | + EIN + articles       | $250,000       | Unlimited               |
+--------+------------------------+----------------+-------------------------+

KYC Flow:
  User submits ID (front/back photo) + selfie
  -> OCR extract: name, DOB, ID number, expiry
  -> Liveness check (anti-spoofing, blink/turn detection)
  -> OFAC / Sanctions list check (PEP, SDN)
  -> Identity verification vendor (Jumio, Onfido, Persona)
  -> Risk classification (low/medium/high)
  -> Update kyc_tier in wallet

AML Transaction Monitoring:
  CTR: Currency Transaction Report (>$10,000 cash equivalent)
  SAR: Suspicious Activity Report
    - Structuring patterns
    - Unusual geography
    - High-risk counterparties
    - Rapid fund movement

  SAR filing workflow:
    ML model flags transaction -> compliance queue
    Compliance officer reviews (5-business-day window)
    If confirmed suspicious: file SAR with FinCEN within 30 days
    Tipping off prohibition: cannot tell customer about SAR

Regulatory Holds:
  types: 'suspicious_activity', 'court_order', 'ofac_match', 'chargebacks'
  wallet.status -> 'frozen'
  All outbound transactions rejected
  Inbound transactions accepted but held
  Release: compliance officer action or court order lift
```

---

## 16. Deep Dive: Multi-Currency Support

```
Currency Architecture:

+------------------------------------------------------------------+
|  Wallet can hold multiple currency sub-balances                  |
|  wallet_balances: (wallet_id='wlt_001', currency='USD', ...)    |
|  wallet_balances: (wallet_id='wlt_001', currency='EUR', ...)    |
|  wallet_balances: (wallet_id='wlt_001', currency='GBP', ...)    |
+------------------------------------------------------------------+

Exchange Rate Service:
  - Fetches rates from multiple providers (ECB, Bloomberg, XE)
  - Aggregates and normalizes to USD base
  - Publishes to Redis with TTL = 60 seconds
  - Rates stored in exchange_rates table with timestamp
  - For historical transactions: rate locked at transaction_time

FX Conversion at Transaction Time:
  User sends 50 EUR to user who holds USD

  1. Fetch EUR/USD rate: 1.08 (spread included: 1.08 * 0.995 = 1.074)
  2. Convert: 50 EUR * 1.074 = $53.70 USD
  3. Ledger entry:
     Debit  Alice EUR wallet:  50.00 EUR
     Credit Bob   USD wallet: $53.70 USD
     Credit Platform FX margin: $0.27 (the 0.5% spread)
  4. Store exchange_rate, base_currency, base_amount in transaction

FX Margin as Revenue:
  Platform applies 0.5-2.5% spread on top of mid-market rate
  This appears as credit to fee_pool account in ledger
  Fully transparent in user receipt (optional disclosure)

Currency-specific precision:
  USD: 2 decimal places (cents)
  JPY: 0 decimal places (no subunit)
  BTC: 8 decimal places (satoshis)
  Store all amounts as NUMERIC(20,8) to handle crypto
```

---

## 17. Deep Dive: Encryption and Tokenization

```
Data Security Layers:

1. PAN Tokenization (Card Numbers)
   Raw PAN (4111 1111 1111 1111) is NEVER stored in our DB
   On capture:
     Raw PAN -> PCI Vault (external: Stripe, Braintree, or in-house HSM)
     Vault returns: Token (pm_abc123xyz)
     We store token; vault handles PAN

   Benefits:
     - DB breach doesn't expose card numbers
     - Token is useless outside vault context
     - Reduces PCI-DSS scope

2. Database Encryption (At Rest)
   AES-256 for sensitive columns (SSN, bank account number, DOB)
   Column-level encryption with separate key per tenant
   Keys stored in HSM (Hardware Security Module)
   Key rotation: annually, without re-encryption (envelope encryption)

   Envelope encryption:
     Data Encryption Key (DEK) encrypts the data
     Key Encryption Key (KEK) in HSM encrypts the DEK
     Rotate KEK without changing DEK: just re-encrypt DEK with new KEK

3. Transport Security (In Transit)
   TLS 1.3 everywhere (client->API, service->service, service->DB)
   Certificate pinning in mobile apps
   mTLS between internal services

4. HSM Key Management
   +------------------------------------------+
   | HSM (FIPS 140-2 Level 3 certified)       |
   |   - Root CA keys                          |
   |   - KEK keys (never leave HSM)            |
   |   - Signing keys (audit log integrity)    |
   +------------------------------------------+

   HSM cluster: active-active with hardware failover
   Audit log of all key operations

5. Audit Log Integrity
   Each audit entry includes HMAC-SHA256
   Key: per-day HMAC key derived from root key in HSM
   Verification: nightly job checks all entries of previous day
   Tamper evidence: any modification invalidates HMAC chain
```

---

## 18. Deep Dive: Audit Trail

```
Immutable Audit Requirements:
  Who: actor_id, actor_type (user/service/admin)
  What: action, entity_type, entity_id, old_state, new_state
  When: occurred_at (microsecond precision)
  Where: ip_address, user_agent, request_id
  Why: linked to compliance event or user action

Implementation:
  1. Application writes to audit_log table (append-only)
  2. DB trigger prevents UPDATE/DELETE on audit_log:

     CREATE OR REPLACE FUNCTION prevent_audit_modification()
     RETURNS TRIGGER AS $$
     BEGIN
       RAISE EXCEPTION 'audit_log is immutable';
     END;
     $$ LANGUAGE plpgsql;

     CREATE TRIGGER immutable_audit
     BEFORE UPDATE OR DELETE ON audit_log
     FOR EACH ROW EXECUTE FUNCTION prevent_audit_modification();

  3. Kafka stream: audit events also published to "audit" topic
  4. S3 archive: Kafka consumer writes to S3 (Parquet) every hour
  5. WORM storage: S3 Object Lock (compliance mode, 7-year retention)
  6. HMAC chain: each S3 file's hash included in next file header

Audit for Every Transaction State Change:
  initiated   -> audit: {action:'txn_created', new_state:{status:'initiated', amount:50}}
  authorized  -> audit: {action:'txn_authorized', old:{status:'initiated'}, new:{status:'authorized'}}
  completed   -> audit: {action:'txn_completed', old:{status:'authorized'}, new:{status:'completed'}}
  reversed    -> audit: {action:'txn_reversed', old:{status:'completed'}, new:{status:'reversed'}, actor_type:'user'}

Regulatory Reporting (SAR/CTR):
  FinCEN BSA E-Filing: automated XML generation from audit events
  Retention: 5 years minimum (FINCEN), 7 years (IRS)
  eDiscovery: audit log queryable by entity_id, actor_id, date range
```

---

## 19. Scaling Strategy

### Database Sharding

```
Sharding by wallet_id (consistent hashing):
  32 logical shards -> 4 physical shard groups (8 logical each)
  Each shard group: 1 primary + 2 synchronous replicas

  Shard selection: shard_id = consistent_hash(wallet_id) % 32

  Challenge: P2P transfer touches 2 shards
  Solution: Saga pattern (see Section 12)

  Cross-shard queries (balance reporting, reconciliation):
  - Scatter-gather: query all shards in parallel, aggregate
  - Or: dedicated OLAP replica (real-time CDC to columnar store)

Shard Map:
  +----------+-------------+-------------+
  | Shard    | Range       | DB Cluster  |
  +----------+-------------+-------------+
  | 0-7      | 0x00-0x1F   | Cluster A   |
  | 8-15     | 0x20-0x3F   | Cluster B   |
  | 16-23    | 0x40-0x5F   | Cluster C   |
  | 24-31    | 0x60-0x7F   | Cluster D   |
  +----------+-------------+-------------+
```

### Caching Strategy

```
Redis Cluster (3 masters, 3 replicas):

  Balance Cache:
    Key:   balance:{wallet_id}:{currency}
    Value: {available, pending, reserved, version}
    TTL:   1 second (aggressive invalidation)
    Write-through: update cache + DB in same request
    On cache miss: read DB, populate cache

  Idempotency Cache:
    Key:   idem:{idempotency_key}
    Value: response body (gzip compressed)
    TTL:   24 hours (matches DB expiry)

  Fraud/Rate Limit Counters:
    Key:   velocity:{user_id}:{window}
    Type:  Redis sorted set (sliding window)
    TTL:   1 hour for per-hour counters

  Exchange Rates:
    Key:   rate:{from}:{to}
    Value: rate, spread, timestamp
    TTL:   60 seconds
```

### Message Queue (Kafka)

```
Topics:
  wallet.transactions      (partitioned by from_wallet_id, 64 partitions)
  wallet.ledger-entries    (partitioned by wallet_id, 64 partitions)
  wallet.audit-events      (partitioned by entity_id, 32 partitions)
  wallet.notifications     (partitioned by user_id, 32 partitions)
  wallet.reconciliation    (single partition, ordered)
  wallet.fraud-signals     (partitioned by user_id)

Consumer Groups:
  notification-service     -> wallet.transactions (send push/email)
  fraud-engine             -> wallet.transactions (real-time scoring)
  audit-archiver           -> wallet.audit-events (write to S3)
  reconciliation-svc       -> wallet.ledger-entries (daily reconcile)
  analytics-pipeline       -> all topics -> Flink -> OLAP
```

### Read Scaling

```
Read Replicas:
  - 2 synchronous replicas per shard (RPO = 0)
  - Balance reads: prefer primary (strong consistency) or
    cached value (< 1 second stale acceptable for display)
  - Transaction history reads: replicas OK (eventual consistency)
  - Compliance reads: always primary (no stale data allowed)

CQRS Pattern:
  Commands (writes): routed to primary DB
  Queries (reads): routed to read replica or cache

  Read model: denormalized view for transaction history
    - Maintained by Kafka consumer
    - Stored in read-optimized store (Elasticsearch for search,
      PostgreSQL replica for structured queries)
```

---

## 20. Trade-offs

| Decision              | Chosen Approach                                      | Alternative                  | Reason                                                                                   |
| --------------------- | ---------------------------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------- |
| Balance model         | Stored + nightly verification                        | Computed from ledger         | O(1) reads at 5K TPS; drift caught by reconciliation                                     |
| Cross-shard transfers | Saga pattern                                         | 2PC                          | Saga: higher availability, tolerate coordinator failure; 2PC blocks on failure           |
| Concurrency control   | Optimistic locking (OCC) + SELECT FOR UPDATE for P2P | Pure OCC                     | P2P must be atomic across two rows; OCC for single-row updates (top-up)                  |
| Idempotency store     | Postgres table + Redis in-flight                     | Redis only                   | Postgres survives Redis restart; Redis prevents in-flight duplicates                     |
| Ledger storage        | Relational (PostgreSQL)                              | Event store (EventStoreDB)   | SQL native for double-entry constraint checking; event sourcing adds complexity          |
| Fraud scoring         | Synchronous ML (< 50ms)                              | Async post-transaction       | Reject fraud before funds move; async scoring misses real-time window                    |
| Exchange rates        | Cached in Redis (60s TTL)                            | Real-time per-call           | 60s stale acceptable; per-call adds latency and cost at 5K TPS                           |
| Bank linking          | Plaid OAuth + micro-deposits fallback                | Direct routing number entry  | Plaid instant and secure; micro-deposits = fallback for Plaid unsupported banks          |
| Audit storage         | Postgres table + S3 WORM                             | Immutable ledger DB (Immudb) | Postgres familiar, triggers enforce immutability; S3 WORM satisfies regulatory retention |
| Shard key             | wallet_id                                            | user_id                      | Same thing in this model; wallet_id groups all a user's currency balances together       |

---

## 21. Common Interview Follow-ups

**Q: How do you ensure the ledger always balances?**

A: Double-entry bookkeeping enforces that every transaction creates equal debits and credits atomically in one DB transaction. A nightly reconciliation job independently sums all debit and credit entries per transaction and alerts on any imbalance. The DB-level `balance_after_check` constraint on `ledger_entries` also catches arithmetic errors at write time. The ledger is append-only (enforced by DB trigger), so entries cannot be silently modified.

**Q: What happens if the system crashes mid-transfer?**

A: The transfer is executed inside a single DB transaction. If the process crashes before `COMMIT`, the transaction is automatically rolled back — no partial state. If it crashes after `COMMIT` but before responding to the client, the client retries with the same idempotency key, finds the completed transaction in the `idempotency_keys` table, and receives the cached response. No duplicate transfer occurs.

**Q: How do you handle the case where Alice's bank ACH fails after her wallet was debited?**

A: The wallet debit and ACH initiation are decoupled. Alice's wallet.pending increases when the ACH is initiated (funds not available to spend). Only after ACH confirms settlement does pending convert to available. If ACH fails (NSF, account closed), the pending amount is released back and the top-up is marked failed. Alice is notified. If funds were already spent (funded via provisional credit — a risk decision by the platform), the platform eats the loss and may freeze Alice's account pending recovery.

**Q: How do you scale to 20,000 TPS during peak events?**

A: Several mechanisms in combination: (1) Redis balance cache reduces DB reads — most balance checks hit cache, not DB. (2) Database connection pooling via PgBouncer limits connection overhead. (3) Horizontal shard scaling — add shard groups to distribute write load. (4) CQRS: write to primary, read from replicas or cache. (5) Queue-based smoothing: ingest at 20K TPS into Kafka, process at 5K TPS from queue — user sees transaction "pending" during processing spike. (6) Pre-warming: for known events (PayDay), scale out DB connections and Redis replicas proactively.

**Q: How do you prevent a user from spending money they don't have in a race condition?**

A: The `UPDATE wallet_balances SET available = available - 50 WHERE available >= 50` constraint runs atomically in the DB. If two concurrent requests both read balance=100 and both try to debit 75, only one will succeed — the other will see 0 rows updated (100-75=25, second: 25-75=-50 which violates the CHECK constraint or fails the WHERE clause). The application retries and returns an insufficient funds error.

**Q: How does multi-currency work when the sender and receiver hold different currencies?**

A: At transaction time, we fetch the current exchange rate from Redis (sourced from rate providers, refreshed every 60 seconds). We debit the sender in their currency, apply the FX rate (including our spread margin), and credit the receiver in their currency. Both amounts, the exchange rate used, and the margin are permanently recorded in the transaction. The margin is credited to the platform fee_pool in the ledger as a separate entry, maintaining double-entry balance.

**Q: How do you handle regulatory compliance across different countries?**

A: Each wallet is tagged with its jurisdiction. Limits, KYC tier requirements, and transaction monitoring rules are loaded from a jurisdiction-specific rule engine. OFAC sanctions screening runs synchronously on every transaction (< 5ms via preloaded in-memory list). Country-specific reports (SAR for FinCEN in US, STR for FCA in UK) are generated by the compliance service from the audit stream. For GDPR, PII is stored separately from transaction data with its own deletion schedule — transaction records reference user_id (pseudonymized) and PII is stored in the identity service.

**Q: How do you implement escrow for a marketplace?**

A: Marketplace escrow uses a dedicated escrow wallet (account type = 'escrow'). When a buyer purchases from a seller, the buyer's wallet is debited and the escrow wallet is credited (funds held). The ledger entry references both the buyer transaction and the seller transaction. On delivery confirmation (by buyer or timeout), the escrow wallet is debited and the seller's wallet is credited (minus the platform fee). On dispute or refund, escrow is debited and buyer is refunded. Escrow release is idempotent and audited.

**Q: What's your disaster recovery strategy?**

A: RTO < 5 minutes, RPO = 0 seconds (zero data loss). Architecture: synchronous replication to two replicas in the same region (any commit requires acknowledgment from one replica before returning to application). Cross-region async replication to DR region (< 1 second lag). Kafka topics replicated across regions. Failover: promote replica in same region (seconds), or failover to DR region (minutes). Ledger entries also archived to S3 (Parquet) every hour — worst case, restore from S3 snapshot plus Kafka replay. Balance is recomputed from ledger if stored balance is suspect.

---

_Covers: double-entry bookkeeping, saga pattern, idempotency, optimistic locking, AML/KYC, fraud detection, multi-currency, reconciliation, HSM encryption, audit trail, horizontal sharding._
