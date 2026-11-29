# Data Model: Payment System (Stripe)

A payment system processes financial transactions between customers and merchants. The data model must guarantee correctness above all else: every cent must be accounted for via double-entry bookkeeping, every operation must be idempotent to handle retries safely, and the system must maintain a complete audit trail. Financial regulations (PCI-DSS, SOX) impose strict requirements on data handling, encryption, and retention.

## High-Level Architecture

```mermaid
graph TD
    Client[Client App] -->|PaymentIntent| LB[Load Balancer]
    LB --> API[Payment API Service]
    API -->|Validate merchant & method| PG[(PostgreSQL)]
    API -->|Idempotency check| PG
    API -->|Authorize / Capture| PP[Payment Processor<br/>Stripe / Adyen]
    PP -->|Result| API
    API -->|Write payment + ledger entries| PG
    API -->|Enqueue webhook| Redis[(Redis Queue)]
    Redis --> WW[Webhook Worker]
    WW -->|POST event| Merchant[Merchant Server]
    WW -->|Update delivery status| PG

    subgraph Data Stores
        PG
        Redis
    end

    subgraph External
        PP
        Merchant
    end
```

## Table Responsibilities

| Table               | Purpose                                 | Storage                  | Key Characteristic                                         |
| ------------------- | --------------------------------------- | ------------------------ | ---------------------------------------------------------- |
| **merchants**       | Business accounts that receive payments | PostgreSQL               | Onboarding, KYC status, payout configuration               |
| **payment_methods** | Tokenized customer payment instruments  | PostgreSQL (encrypted)   | PCI-compliant token storage, never stores raw card numbers |
| **payments**        | Core transaction records                | PostgreSQL               | Idempotent, state-machine driven lifecycle                 |
| **ledger_entries**  | Double-entry bookkeeping log            | PostgreSQL (append-only) | Immutable audit trail, every debit has a matching credit   |
| **refunds**         | Partial or full reversal of payments    | PostgreSQL               | Linked to original payment, creates reverse ledger entries |
| **webhook_events**  | Asynchronous merchant notifications     | PostgreSQL + Redis queue | At-least-once delivery with retry backoff                  |

## Detailed Field Descriptions

### merchants

| Field           | Type                                                               | Description                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id              | BIGINT, PK                                                         | Unique merchant identifier.                                                                                                                                    |
| name            | VARCHAR(255), NOT NULL                                             | Business legal name. Used in payment receipts and regulatory filings.                                                                                          |
| email           | VARCHAR(255), UNIQUE                                               | Primary contact email. Used for payout notifications and account recovery.                                                                                     |
| country         | VARCHAR(2)                                                         | ISO country code. Determines applicable tax rules, currency restrictions, and regulatory requirements.                                                         |
| currency        | VARCHAR(3)                                                         | Default settlement currency (e.g., "USD", "EUR"). Payouts are converted to this currency.                                                                      |
| payout_schedule | VARCHAR(20)                                                        | How often the merchant receives payouts ("daily", "weekly", "monthly"). Drives the settlement batch job.                                                       |
| status          | ENUM('pending_verification', 'active', 'suspended', 'deactivated') | KYC/onboarding status. Only `active` merchants can process payments. Suspended merchants' funds are held until review completes.                               |
| api_key_hash    | VARCHAR(128)                                                       | Bcrypt hash of the merchant's API key. The raw key is shown once at creation and never stored. Hashing prevents key theft even if the database is compromised. |

**Why hash the API key instead of encrypting it?** Encryption is reversible; if the encryption key is compromised, all API keys are exposed. Hashing is one-way: we can verify an incoming API key by hashing it and comparing, but we can never recover the original. This follows the same principle as password storage.

### payment_methods

| Field       | Type                                   | Description                                                                                                                                                        |
| ----------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| id          | BIGINT, PK                             | Unique payment method identifier.                                                                                                                                  |
| customer_id | BIGINT, FK -> customers, INDEX         | Which customer owns this payment method. A customer can have multiple cards/bank accounts.                                                                         |
| type        | ENUM('card', 'bank_account', 'wallet') | Payment instrument type. Determines which processor flow to use (card networks vs ACH vs wallet APIs).                                                             |
| token       | VARCHAR(255), UNIQUE                   | Processor-generated token representing the payment method. Replaces the actual card number, enabling charges without handling raw card data (PCI scope reduction). |
| is_default  | BOOLEAN                                | Whether this is the customer's default payment method. Only one per customer should be true.                                                                       |
| last_four   | VARCHAR(4)                             | Last four digits of card/account. Safe to store (not considered sensitive data) and used for display ("Visa ending in 4242").                                      |
| brand       | VARCHAR(20)                            | Card network (Visa, Mastercard, Amex). Determines interchange fees and supported features.                                                                         |
| exp_month   | SMALLINT                               | Card expiration month. Used to proactively notify customers before their card expires, reducing failed payments.                                                   |
| exp_year    | SMALLINT                               | Card expiration year. Combined with exp_month for expiration checks.                                                                                               |

**Why tokenization instead of storing card numbers?** PCI-DSS compliance requires that any system storing card numbers undergoes annual audits costing $50K-$500K. By tokenizing via a PCI-compliant processor (Stripe, Adyen), the card number never touches our database, dramatically reducing compliance scope and cost.

### payments

| Field           | Type                                                                                               | Description                                                                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id              | BIGINT, PK                                                                                         | Unique payment identifier.                                                                                                                                                 |
| merchant_id     | BIGINT, FK -> merchants, INDEX                                                                     | Which merchant receives this payment. Indexed for merchant dashboard queries.                                                                                              |
| customer_id     | BIGINT, FK -> customers, INDEX                                                                     | Which customer is paying. Indexed for customer transaction history.                                                                                                        |
| amount          | BIGINT, NOT NULL                                                                                   | Payment amount in the smallest currency unit (cents for USD, yen for JPY). Using integers avoids floating-point rounding errors that would cause accounting discrepancies. |
| currency        | VARCHAR(3), NOT NULL                                                                               | ISO currency code. Stored per-payment because a merchant may accept multiple currencies.                                                                                   |
| status          | ENUM('pending', 'authorized', 'captured', 'refunded', 'partially_refunded', 'failed', 'cancelled') | Payment lifecycle state. Each transition is validated by a state machine (e.g., only `authorized` can transition to `captured`).                                           |
| idempotency_key | VARCHAR(64), UNIQUE                                                                                | Client-provided key to prevent duplicate charges. If a network timeout causes a retry, the same idempotency_key ensures the payment is processed only once.                |
| processor_id    | VARCHAR(255)                                                                                       | Transaction ID from the external payment processor. Used for reconciliation and dispute resolution.                                                                        |
| amount_captured | BIGINT, DEFAULT 0                                                                                  | How much has been captured (may be less than authorized amount for partial captures).                                                                                      |
| amount_refunded | BIGINT, DEFAULT 0                                                                                  | How much has been refunded. Constraint: `amount_refunded <= amount_captured`.                                                                                              |

**Why store amounts as integers (cents)?** Floating-point arithmetic is inherently imprecise: `0.1 + 0.2 = 0.30000000000000004` in most languages. In a payment system, a rounding error of even one cent across millions of transactions creates real financial discrepancies. Integer arithmetic in the smallest currency unit is exact.

**Why `idempotency_key`?** Network failures are common. If a client sends a payment request and the response is lost, the client retries. Without idempotency, the customer would be charged twice. The unique idempotency_key ensures the second request returns the result of the first without re-processing.

### ledger_entries

| Field         | Type                          | Description                                                                                                                                               |
| ------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id            | BIGINT, PK                    | Unique ledger entry identifier.                                                                                                                           |
| payment_id    | BIGINT, FK -> payments, INDEX | Which payment this entry relates to. A single payment generates multiple balanced ledger entries (`SUM(debit) == SUM(credit)`).                           |
| account_id    | VARCHAR(64), INDEX            | FK -> `accounts.account_id` (e.g., `processor_clearing_asset`, `merchant_payable`, `platform_fee_revenue`). Indexed for per-account statement queries.    |
| entry_type    | ENUM('debit', 'credit')       | Accounting leg direction. Asset accounts increase on `debit`; liability/revenue accounts (`merchant_payable`, `platform_fee_revenue`) increase on `credit`.|
| amount        | BIGINT, NOT NULL              | Entry amount in smallest currency unit (cents). Always positive (`CHECK (amount > 0)`); `entry_type` determines sign.                                     |
| balance_after | BIGINT                        | Account's running balance after this entry, computed while holding a row lock on the parent `accounts` row.                                               |
| created_at    | TIMESTAMP, NOT NULL           | Immutable append timestamp: `ledger_entries` rows are never updated or deleted; reversals append new offsetting entries.                                  |

**Why double-entry bookkeeping?** Single-entry systems ("add to merchant balance") can silently create or destroy money if one update fails or fee rounding drifts. Double-entry enforces that every transaction's debits equal its credits (`DEBIT processor_clearing_asset $100.00` == `CREDIT merchant_payable $96.80` + `CREDIT platform_fee_revenue $3.20`). If `SUM(debits) != SUM(credits)` across the ledger, reconciliation detects the discrepancy immediately.

**Why lock the parent `accounts` row (`SELECT ... FOR UPDATE`) when computing `balance_after`?** Computing `balance_after` by locking the "latest `ledger_entries` row" has two fatal concurrency flaws: an account with zero prior entries has no row to lock, and `FOR UPDATE` on an existing immutable row does not block a concurrent transaction from inserting another row derived from the same `balance_after`. Instead, the transaction acquires row-level locks on the parent `accounts` rows in deterministic lexicographical `account_id` order (`SELECT account_id, current_balance FROM accounts WHERE account_id IN (...) ORDER BY account_id FOR UPDATE` to prevent deadlocks), updates `current_balance`, and inserts the `ledger_entries` rows with exact `balance_after` values in one ACID transaction.

```html preview title="Interactive Double-Entry Payment Ledger (DEBIT == CREDIT) & Partial Refund Explorer"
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
  .wrap { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .topbar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 8px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px;
  }
  .meta-group { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .chip {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 3px 8px; border-radius: 999px; font-size: 11.5px; font-weight: 600;
    background: var(--panel-alt); border: 1px solid var(--border);
    font-variant-numeric: tabular-nums;
  }
  .chip.good { color: var(--good); border-color: color-mix(in srgb, var(--good) 40%, var(--border)); }
  .chip.warn { color: var(--warn); border-color: color-mix(in srgb, var(--warn) 40%, var(--border)); }
  .controls { display: flex; flex-wrap: wrap; gap: 6px; }
  button {
    appearance: none; border: 1px solid var(--border); background: var(--panel);
    color: var(--ink); padding: 6px 10px; border-radius: 6px; font-size: 11.5px;
    font-weight: 600; cursor: pointer; transition: border-color 0.15s, background 0.15s;
    font-variant-numeric: tabular-nums;
  }
  button.primary {
    background: var(--accent); color: #fff; border-color: var(--accent);
  }
  button:hover:not(:disabled) { border-color: var(--accent); }
  button:disabled { opacity: 0.45; cursor: not-allowed; }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
    gap: 10px; align-items: stretch;
  }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 8px;
  }
  .card-title {
    font-size: 11px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 0.04em; color: var(--muted);
    display: flex; justify-content: space-between; align-items: center;
  }
  .sql-banner {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px; padding: 6px 8px; border-radius: 6px;
    background: var(--panel-alt); border-left: 3px solid var(--accent);
    color: var(--ink); font-variant-numeric: tabular-nums;
  }
  .sql-banner.warn { border-left-color: var(--warn); }
  .sql-banner.bad { border-left-color: var(--bad); }
  table { width: 100%; border-collapse: collapse; font-size: 11.2px; font-variant-numeric: tabular-nums; }
  th {
    text-align: left; padding: 5px 6px; color: var(--muted); font-weight: 600;
    border-bottom: 1px solid var(--border); font-size: 10.5px;
  }
  td { padding: 4.5px 6px; border-bottom: 1px solid color-mix(in srgb, var(--border) 55%, transparent); }
  tr.new-row td { background: color-mix(in srgb, var(--accent) 10%, transparent); }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .num { text-align: right; }
  .tag-dr { color: var(--accent); font-weight: 700; }
  .tag-cr { color: var(--good); font-weight: 700; }
  .empty-note { color: var(--muted); font-style: italic; padding: 18px 8px; text-align: center; }
</style>
</head>
<body>
<div class="wrap">
  <div class="topbar">
    <div class="meta-group">
      <span class="chip mono" id="payState">payment#1042: pending</span>
      <span class="chip mono" id="capRef">captured: $0.00 | refunded: $0.00</span>
      <span class="chip mono" id="idemChip">idem_key: pay_1042_v1 (hits: 0)</span>
    </div>
    <span class="chip good mono" id="invariantBadge">∑DEBIT $0.00 == ∑CREDIT $0.00 (Δ 0¢ PASS)</span>
  </div>

  <div class="controls">
    <button class="primary" id="btnAuth">Authorize $100</button>
    <button id="btnCapture" disabled>Capture $100 (2.9% + $0.30 fee)</button>
    <button id="btnRefund" disabled>Partial Refund $40</button>
    <button id="btnRetry">Duplicate Idempotency-Key Retry</button>
    <button id="btnReset">Reset</button>
  </div>

  <div class="grid">
    <div class="card">
      <div class="card-title">
        <span>ACID Row-Locked Accounts (SELECT ... FOR UPDATE)</span>
        <span class="mono" id="lockOrder">lock order: lexicographical</span>
      </div>
      <svg id="flowSvg" viewBox="0 0 460 228" width="100%" height="auto" role="img" aria-label="Double-entry account balances and money flow diagram">
        <defs>
          <marker id="arrAccent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
          </marker>
          <marker id="arrWarn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--warn)" />
          </marker>
        </defs>
        <!-- Transaction Lock Frame -->
        <rect x="6" y="6" width="448" height="216" rx="8" fill="var(--panel-alt)" stroke="var(--border)" stroke-dasharray="4 3" />
        <text x="16" y="23" font-size="10" font-family="ui-monospace, monospace" fill="var(--muted)">BEGIN; SELECT * FROM accounts WHERE account_id IN (...) ORDER BY account_id FOR UPDATE;</text>

        <!-- Left Box: Processor Clearing Asset -->
        <rect id="boxClearing" x="18" y="42" width="174" height="148" rx="7" fill="var(--panel)" stroke="var(--border)" stroke-width="1.5" />
        <text x="28" y="60" font-size="10" font-weight="700" fill="var(--muted)">ASSET (DEBIT-NORMAL)</text>
        <text x="28" y="76" font-size="11" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">processor_clearing_asset</text>
        <line x1="28" y1="86" x2="182" y2="86" stroke="var(--border)" />
        <text x="28" y="106" font-size="10.5" fill="var(--muted)">Auth Hold (off-ledger):</text>
        <text id="svgHold" x="180" y="106" text-anchor="end" font-size="11" font-weight="700" font-family="ui-monospace, monospace" fill="var(--warn)">$0.00</text>
        <text x="28" y="132" font-size="10.5" fill="var(--muted)">Settled Asset Balance:</text>
        <text id="svgClearingBal" x="180" y="156" text-anchor="end" font-size="18" font-weight="800" font-family="ui-monospace, monospace" fill="var(--ink)">$0.00</text>
        <text id="svgClearingCents" x="180" y="174" text-anchor="end" font-size="10" font-family="ui-monospace, monospace" fill="var(--muted)">0 cents</text>

        <!-- Flow Arrows -->
        <path id="edgeMerchant" d="M 194 92 C 230 92, 232 76, 266 76" fill="none" stroke="var(--border)" stroke-width="2" />
        <text id="lblMerchant" x="230" y="70" text-anchor="middle" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--muted)">net 96.8%</text>

        <path id="edgeFee" d="M 194 142 C 230 142, 232 166, 266 166" fill="none" stroke="var(--border)" stroke-width="2" />
        <text id="lblFee" x="230" y="178" text-anchor="middle" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--muted)">2.9% + 30¢</text>

        <!-- Right Top: Merchant Payable -->
        <rect id="boxMerchant" x="270" y="38" width="172" height="76" rx="7" fill="var(--panel)" stroke="var(--border)" stroke-width="1.5" />
        <text x="280" y="54" font-size="9.5" font-weight="700" fill="var(--muted)">LIABILITY (CREDIT-NORMAL)</text>
        <text x="280" y="69" font-size="11" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">merchant_payable</text>
        <text id="svgMerchantBal" x="432" y="94" text-anchor="end" font-size="15" font-weight="800" font-family="ui-monospace, monospace" fill="var(--good)">$0.00</text>
        <text id="svgMerchantCents" x="432" y="107" text-anchor="end" font-size="9.5" font-family="ui-monospace, monospace" fill="var(--muted)">0 cents</text>

        <!-- Right Bottom: Platform Fee Revenue -->
        <rect id="boxFee" x="270" y="124" width="172" height="76" rx="7" fill="var(--panel)" stroke="var(--border)" stroke-width="1.5" />
        <text x="280" y="140" font-size="9.5" font-weight="700" fill="var(--muted)">REVENUE (CREDIT-NORMAL)</text>
        <text x="280" y="155" font-size="11" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">platform_fee_revenue</text>
        <text id="svgFeeBal" x="432" y="180" text-anchor="end" font-size="15" font-weight="800" font-family="ui-monospace, monospace" fill="var(--good)">$0.00</text>
        <text id="svgFeeCents" x="432" y="193" text-anchor="end" font-size="9.5" font-family="ui-monospace, monospace" fill="var(--muted)">0 cents</text>

        <text x="16" y="213" font-size="10" font-family="ui-monospace, monospace" fill="var(--muted)">Accounting Identity: Asset (Clearing) == Liability (Merchant) + Revenue (Platform Fee)</text>
      </svg>
      <div class="sql-banner" id="sqlLog">Ready: click "Authorize $100" to place a card network hold (status = pending → authorized).</div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>Immutable ledger_entries (Append-Only)</span>
        <span class="mono" id="entryCount">0 rows</span>
      </div>
      <table>
        <thead>
          <tr>
            <th>id</th>
            <th>account_id</th>
            <th>type</th>
            <th class="num">amount</th>
            <th class="num">balance_after</th>
          </tr>
        </thead>
        <tbody id="ledgerBody">
          <tr><td colspan="5" class="empty-note">No ledger_entries written yet. Authorization only places an off-ledger processor hold; settlement entries append at Capture.</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</div>

<script>
(function () {
  var state = {};
  function resetState() {
    state = {
      status: 'pending',
      holdCents: 0,
      capturedCents: 0,
      refundedCents: 0,
      idemKey: 'pay_1042_v1',
      idemHits: 0,
      nextId: 501,
      accounts: {
        merchant_payable: 0,
        platform_fee_revenue: 0,
        processor_clearing_asset: 0
      },
      entries: [],
      highlightBatch: -1,
      batchSeq: 0,
      flowMode: 'none'
    };
  }

  function fmtUsd(cents) {
    var sign = cents < 0 ? '-' : '';
    var abs = Math.abs(cents);
    return sign + '$' + (abs / 100).toFixed(2);
  }

  function setBanner(msg, tone) {
    var el = document.getElementById('sqlLog');
    el.textContent = msg;
    el.className = 'sql-banner' + (tone ? ' ' + tone : '');
  }

  function appendBalancedBatch(legs, activeKey) {
    state.batchSeq += 1;
    var b = state.batchSeq;
    legs.forEach(function (leg) {
      var acct = leg.account;
      var delta = 0;
      if (acct === 'processor_clearing_asset') {
        delta = leg.type === 'debit' ? leg.amount : -leg.amount;
      } else {
        delta = leg.type === 'credit' ? leg.amount : -leg.amount;
      }
      state.accounts[acct] += delta;
      state.entries.push({
        id: state.nextId++,
        account: acct,
        type: leg.type,
        amount: leg.amount,
        balanceAfter: state.accounts[acct],
        batch: b
      });
    });
    state.highlightBatch = b;
    state.idemKey = activeKey;
  }

  function render() {
    document.getElementById('payState').textContent = 'payment#1042: ' + state.status;
    document.getElementById('capRef').textContent =
      'captured: ' + fmtUsd(state.capturedCents) + ' | refunded: ' + fmtUsd(state.refundedCents);
    document.getElementById('idemChip').textContent =
      'idem_key: ' + state.idemKey + ' (retries blocked: ' + state.idemHits + ')';

    var sumDebit = 0, sumCredit = 0;
    state.entries.forEach(function (e) {
      if (e.type === 'debit') sumDebit += e.amount;
      else sumCredit += e.amount;
    });
    var diff = sumDebit - sumCredit;
    var inv = document.getElementById('invariantBadge');
    inv.textContent = '∑DEBIT ' + fmtUsd(sumDebit) + ' == ∑CREDIT ' + fmtUsd(sumCredit) +
      ' (Δ ' + diff + '¢ ' + (diff === 0 ? 'PASS' : 'FAIL') + ')';

    document.getElementById('svgHold').textContent = fmtUsd(state.holdCents);
    document.getElementById('svgClearingBal').textContent = fmtUsd(state.accounts.processor_clearing_asset);
    document.getElementById('svgClearingCents').textContent = state.accounts.processor_clearing_asset + ' cents';
    document.getElementById('svgMerchantBal').textContent = fmtUsd(state.accounts.merchant_payable);
    document.getElementById('svgMerchantCents').textContent = state.accounts.merchant_payable + ' cents';
    document.getElementById('svgFeeBal').textContent = fmtUsd(state.accounts.platform_fee_revenue);
    document.getElementById('svgFeeCents').textContent = state.accounts.platform_fee_revenue + ' cents';

    var edgeM = document.getElementById('edgeMerchant');
    var edgeF = document.getElementById('edgeFee');
    var lblM = document.getElementById('lblMerchant');
    var lblF = document.getElementById('lblFee');
    if (state.flowMode === 'capture') {
      edgeM.setAttribute('d', 'M 194 92 C 230 92, 232 76, 266 76');
      edgeM.setAttribute('stroke', 'var(--accent)');
      edgeM.setAttribute('marker-end', 'url(#arrAccent)');
      edgeF.setAttribute('d', 'M 194 142 C 230 142, 232 166, 266 166');
      edgeF.setAttribute('stroke', 'var(--accent)');
      edgeF.setAttribute('marker-end', 'url(#arrAccent)');
      lblM.textContent = '+9680¢ CR';
      lblF.textContent = '+320¢ CR';
    } else if (state.flowMode === 'refund') {
      edgeM.setAttribute('d', 'M 266 76 C 232 76, 230 92, 196 92');
      edgeM.setAttribute('stroke', 'var(--warn)');
      edgeM.setAttribute('marker-end', 'url(#arrWarn)');
      edgeF.setAttribute('d', 'M 266 166 C 232 166, 230 142, 196 142');
      edgeF.setAttribute('stroke', 'var(--warn)');
      edgeF.setAttribute('marker-end', 'url(#arrWarn)');
      lblM.textContent = '-3884¢ DR';
      lblF.textContent = '-116¢ DR';
    } else {
      edgeM.setAttribute('stroke', 'var(--border)');
      edgeM.removeAttribute('marker-end');
      edgeF.setAttribute('stroke', 'var(--border)');
      edgeF.removeAttribute('marker-end');
      lblM.textContent = 'net 96.8%';
      lblF.textContent = '2.9% + 30¢';
    }

    document.getElementById('btnAuth').disabled = state.status !== 'pending';
    document.getElementById('btnCapture').disabled = state.status !== 'authorized';
    document.getElementById('btnRefund').disabled =
      (state.status !== 'captured' && state.status !== 'partially_refunded');

    document.getElementById('entryCount').textContent = state.entries.length + ' rows';
    var tbody = document.getElementById('ledgerBody');
    if (state.entries.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-note">' +
        (state.status === 'authorized'
          ? 'Authorized $100.00 hold at processor — 0 ledger rows until Capture settles funds.'
          : 'No ledger_entries written yet. Click Authorize $100 to begin.') +
        '</td></tr>';
    } else {
      tbody.innerHTML = state.entries.map(function (e) {
        var cls = e.batch === state.highlightBatch ? ' class="new-row"' : '';
        var tCls = e.type === 'debit' ? 'tag-dr' : 'tag-cr';
        return '<tr' + cls + '>' +
          '<td class="mono">#' + e.id + '</td>' +
          '<td class="mono">' + e.account + '</td>' +
          '<td class="mono ' + tCls + '">' + e.type.toUpperCase() + '</td>' +
          '<td class="mono num">' + e.amount + '¢</td>' +
          '<td class="mono num">' + e.balanceAfter + '¢</td>' +
          '</tr>';
      }).join('');
    }
  }

  document.getElementById('btnAuth').addEventListener('click', function () {
    state.status = 'authorized';
    state.holdCents = 10000;
    state.idemKey = 'auth_1042_v1';
    state.flowMode = 'none';
    setBanner('UPDATE payments SET status = \'authorized\', processor_id = \'ch_99a\' WHERE id = 1042; -- $100 hold placed, 0 ledger rows.');
    render();
  });

  document.getElementById('btnCapture').addEventListener('click', function () {
    state.status = 'captured';
    state.holdCents = 0;
    state.capturedCents = 10000;
    state.flowMode = 'capture';
    appendBalancedBatch([
      { account: 'processor_clearing_asset', type: 'debit', amount: 10000 },
      { account: 'merchant_payable', type: 'credit', amount: 9680 },
      { account: 'platform_fee_revenue', type: 'credit', amount: 320 }
    ], 'cap_1042_v1');
    setBanner('Locked accounts [merchant_payable, platform_fee_revenue, processor_clearing_asset] FOR UPDATE → appended 3 balanced rows (10000¢ DR == 9680¢ + 320¢ CR).');
    render();
  });

  document.getElementById('btnRefund').addEventListener('click', function () {
    if (state.refundedCents + 4000 > state.capturedCents) {
      setBanner('REJECTED by CHECK (amount_refunded <= amount_captured): ' + (state.refundedCents + 4000) + '¢ > 10000¢ captured! Ledger untouched.', 'bad');
      return;
    }
    var n = (state.refundedCents / 4000) + 1;
    state.refundedCents += 4000;
    state.status = state.refundedCents === state.capturedCents ? 'refunded' : 'partially_refunded';
    state.flowMode = 'refund';
    appendBalancedBatch([
      { account: 'merchant_payable', type: 'debit', amount: 3884 },
      { account: 'platform_fee_revenue', type: 'debit', amount: 116 },
      { account: 'processor_clearing_asset', type: 'credit', amount: 4000 }
    ], 'ref_1042_part' + n);
    setBanner('Partial Refund #' + n + ' ($40.00): appended 3 reverse rows (3884¢ DR merchant + 116¢ DR variable 2.9% fee == 4000¢ CR clearing). Fixed 30¢ processor fee retained.');
    render();
  });

  document.getElementById('btnRetry').addEventListener('click', function () {
    state.idemHits += 1;
    state.highlightBatch = -1;
    setBanner('UNIQUE (idempotency_key = \'' + state.idemKey + '\') HIT! Returned cached HTTP 200 payload — 0 duplicate charges, 0 new ledger_entries.', 'warn');
    render();
  });

  document.getElementById('btnReset').addEventListener('click', function () {
    resetState();
    setBanner('Reset complete. Click "Authorize $100" to step through auth → capture → partial refund → idempotency retry.');
    render();
  });

  resetState();
  render();
})();
</script>
</body>
</html>
```

### refunds

| Field        | Type                                                 | Description                                                                                                                               |
| ------------ | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| id           | BIGINT, PK                                           | Unique refund identifier.                                                                                                                 |
| payment_id   | BIGINT, FK -> payments, INDEX                        | Which payment is being refunded. A payment can have multiple partial refunds as long as total refunded <= amount captured.                |
| amount       | BIGINT, NOT NULL                                     | Refund amount in smallest currency unit. Can be less than the original payment amount (partial refund).                                   |
| status       | ENUM('pending', 'processing', 'succeeded', 'failed') | Refund lifecycle state. Refunds to cards take 5-10 business days; the status tracks this asynchronous process.                            |
| reason       | VARCHAR(255)                                         | Why the refund was issued (e.g., "customer_request", "duplicate", "fraudulent"). Used for fraud analysis and merchant dispute resolution. |
| processor_id | VARCHAR(255)                                         | Refund transaction ID from the payment processor. Used for reconciliation.                                                                |

**Why a separate refunds table instead of negative payments?** Refunds have their own lifecycle (pending -> processing -> succeeded), different from payments. They also need to reference the original payment for validation (total refunds cannot exceed captured amount). A separate table makes this relationship explicit and the state machine independent.

### webhook_events

| Field         | Type                              | Description                                                                                                                    |
| ------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| id            | BIGINT, PK                        | Unique event identifier.                                                                                                       |
| merchant_id   | BIGINT, FK -> merchants, INDEX    | Which merchant should receive this webhook.                                                                                    |
| event_type    | VARCHAR(100), INDEX               | Event category (e.g., "payment.captured", "refund.succeeded", "dispute.created"). Merchants subscribe to specific event types. |
| payload_json  | JSONB                             | Full event payload. JSONB for flexibility since different event types have different payloads.                                 |
| status        | ENUM('pending', 'sent', 'failed') | Delivery status. `failed` means all retry attempts exhausted.                                                                  |
| attempts      | INT, DEFAULT 0                    | Number of delivery attempts. Used with exponential backoff (retry at 1min, 5min, 30min, 2hr, 24hr).                            |
| next_retry_at | TIMESTAMP, NULLABLE               | When to retry delivery. Null if status is `sent` or if max retries exceeded. Indexed for the retry worker to find due events.  |

**Why at-least-once delivery with retries?** Merchants depend on webhooks to update their systems (e.g., ship an order after payment.captured). If a webhook fails due to a temporary network issue, the merchant would miss the notification. Retries with exponential backoff ensure delivery while avoiding overwhelming a struggling merchant server.

## ER Diagram

```mermaid
erDiagram
    merchants ||--o{ payments : "one merchant receives many payments"
    merchants ||--o{ webhook_events : "one merchant receives many webhooks"
    payments ||--o{ ledger_entries : "one payment creates multiple debit/credit entries"
    payments ||--o{ refunds : "one payment can have multiple partial refunds"
    customers ||--o{ payment_methods : "one customer has many payment methods"

    merchants {
        BIGINT id PK
        VARCHAR name
        VARCHAR email UK
        VARCHAR country
        VARCHAR currency
        VARCHAR payout_schedule
        ENUM status
        VARCHAR api_key_hash
    }
    payment_methods {
        BIGINT id PK
        BIGINT customer_id FK
        ENUM type
        VARCHAR token UK
        BOOLEAN is_default
        VARCHAR last_four
        VARCHAR brand
        SMALLINT exp_month
        SMALLINT exp_year
    }
    payments {
        BIGINT id PK
        BIGINT merchant_id FK
        BIGINT customer_id FK
        BIGINT amount
        VARCHAR currency
        ENUM status
        VARCHAR idempotency_key UK
        VARCHAR processor_id
        BIGINT amount_captured
        BIGINT amount_refunded
    }
    ledger_entries {
        BIGINT id PK
        BIGINT payment_id FK
        VARCHAR account_id
        ENUM entry_type
        BIGINT amount
        BIGINT balance_after
        TIMESTAMP created_at
    }
    refunds {
        BIGINT id PK
        BIGINT payment_id FK
        BIGINT amount
        ENUM status
        VARCHAR reason
        VARCHAR processor_id
    }
    webhook_events {
        BIGINT id PK
        BIGINT merchant_id FK
        VARCHAR event_type
        JSONB payload_json
        ENUM status
        INT attempts
        TIMESTAMP next_retry_at
    }
```


## Data Flow

### Processing a Payment (Write Path)

```mermaid
flowchart TD
    A[Client creates PaymentIntent<br/>with idempotency_key] --> B{Duplicate<br/>idempotency_key?}
    B -->|Yes| C[Return existing payment result]
    B -->|No| D[Validate merchant & payment_method]
    D --> E[INSERT payment<br/>status = pending]
    E --> F[Send authorization to processor]
    F --> G{Approved?}
    G -->|No| H[Update status = failed<br/>Fire webhook]
    G -->|Yes| I[Update status = authorized<br/>Store processor_id]
    I --> J[Capture payment<br/>status = captured]
    J --> K[Lock parent accounts FOR UPDATE<br/>Insert balanced ledger_entries:<br/>DEBIT processor_clearing_asset<br/>CREDIT merchant_payable<br/>CREDIT platform_fee_revenue]
    K --> L[Fire webhook: payment.captured]
    L --> M[Merchant fulfills order]
```

### Processing a Refund

```mermaid
flowchart TD
    A[Merchant requests refund<br/>payment_id + amount] --> B{payment.status = captured<br/>AND refund within limit?}
    B -->|No| B1[Reject request]
    B -->|Yes| C[INSERT refund<br/>status = pending]
    C --> D[Send refund to processor]
    D --> E[Processor confirms]
    E --> F[Update refund status = succeeded<br/>Update payment.amount_refunded]
    F --> G[Lock parent accounts FOR UPDATE<br/>Insert reverse ledger_entries:<br/>DEBIT merchant_payable<br/>DEBIT platform_fee_revenue<br/>CREDIT processor_clearing_asset]
    G --> H[Fire webhook: refund.succeeded]
```

**Why separate authorize and capture?** Hotels and car rentals authorize a hold amount at booking but capture a different amount at checkout (longer stay, damage, etc.). Separating these steps enables this common business pattern. For simple e-commerce, authorization and capture can happen in a single step.

**Why create ledger entries atomically in a database transaction?** If the debit succeeds but the credit fails (e.g., due to a crash), money disappears. Wrapping all ledger entries in a single database transaction ensures atomicity: either all entries are written or none are. This is the most critical invariant in the entire system.
