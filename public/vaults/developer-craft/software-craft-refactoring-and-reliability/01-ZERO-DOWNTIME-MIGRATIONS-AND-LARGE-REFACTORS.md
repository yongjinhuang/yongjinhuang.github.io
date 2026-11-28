# Zero-Downtime Migrations & Large-Scale Refactors

In a system serving live traffic across rolling Kubernetes pods, **"atomic cutover" is a myth**. During any deployment, canary soak, or emergency rollback, application version $v_1$ and version $v_2$ execute concurrently against the *exact same* database schema $S_t$, cache keys, and message-bus topics.

Zero-downtime evolution obeys one non-negotiable invariant across every intermediate state $t$:

$$
\forall t \in [t_0, t_{\text{done}}]: \quad \text{Compat}(v_{\text{active}}(t), S_t) \;\land\; \text{Compat}(v_{\text{prev}}(t), S_t)
$$

Whenever a single pull request both alters a schema destructively (renaming a column, tightening a `NOT NULL` constraint without backfill, changing a JSON payload key) and updates application code to match, you create an unavoidable **deployment race** and destroy your ability to roll back $v_2 \to v_1$ without data loss.

---

## 1. Strangler Fig vs Branch by Abstraction

Large refactors fail when teams fork a `v2-rewrite` branch that drifts for four months while `main` keeps shipping features. Instead, evolve `main` continuously behind one of two seams:

<doc-tabs>
<doc-tab title="Branch by Abstraction (In-Process Seam)">

Introduce a narrow domain interface inside the running service *before* building the replacement:

1. Extract interface `PricingEngine` around the legacy implementation `LegacyPricingEngine`.
2. Route all callers through `PricingEngine` (100% legacy behavior, verified in prod).
3. Implement `RuleGraphPricingEngine` behind a runtime router (`FlaggedPricingRouter`) supporting per-tenant percentage ramps and shadow comparison.
4. Once `RuleGraphPricingEngine` reaches 100% traffic with zero diff mismatches, delete `LegacyPricingEngine`.

**Best when**: Refactoring internal domain logic, storage engines, or algorithms where network hop overhead or distributed two-phase commit is undesirable. Rollback latency is **$< 1\text{ s}$** via dynamic config flip.

</doc-tab>
<doc-tab title="Strangler Fig (Edge / L7 Intercept)">

Intercept requests at the API gateway, Envoy proxy, or CDC event boundary and route slices of functionality to a newly extracted service:

1. Stand up an L7 proxy or BFF router upstream of the monolith with path/header/tenant routing rules.
2. Migrate **read-only** endpoints or self-contained vertical slices first, syncing shared state via **Transactional Outbox + CDC** rather than shared database tables.
3. Canary traffic $0.1\% \to 5\% \to 50\% \to 100\%$ per route; drain legacy monolith handlers only after soak.

**Best when**: Decomposing a deployment monolith with independent scaling, fault-isolation, or runtime-language requirements (e.g., extracting a Rust media transcoder from a Node.js API).

</doc-tab>
</doc-tabs>

---

## 2. The 5-Phase Expand / Contract Playbook

Suppose you must split a mutable `users.billing_address TEXT` column into a normalized `billing_profiles` table (or replace `amount_dollars FLOAT` with `amount_minor BIGINT` + `currency CHAR(3)`) on a 400M-row PostgreSQL table handling $18{,}000\text{ QPS}$.

<doc-steps>
<doc-step title="Phase 1: Expand (Additive, Non-Blocking DDL)">

Add the new nullable column or target table **without** locking concurrent traffic. Even a fast `ALTER TABLE` requires an `AccessExclusiveLock` for metadata catalog updates. If a 45-second analytical `SELECT` holds `AccessShareLock`, your `ALTER TABLE` queues behind it—and **every subsequent OLTP `SELECT` and `UPDATE` queues behind your waiting `ALTER TABLE`**, taking down the database in seconds.

```sql
-- Always bound lock acquisition; retry with exponential backoff in migration runner
SET lock_timeout = '1500ms';
SET statement_timeout = '10s';

ALTER TABLE ledger_entries ADD COLUMN amount_minor BIGINT NULL;

-- Never run plain ADD CONSTRAINT CHECK on 400M rows (scans table under ShareRowExclusiveLock).
-- Add NOT VALID (instant metadata-only), then VALIDATE separately (ShareUpdateExclusiveLock):
ALTER TABLE ledger_entries
  ADD CONSTRAINT chk_amount_minor_nonneg CHECK (amount_minor >= 0) NOT VALID;

RESET statement_timeout;
ALTER TABLE ledger_entries VALIDATE CONSTRAINT chk_amount_minor_nonneg;
```

</doc-step>
<doc-step title="Phase 2: Dual-Write (Legacy Remains Source of Truth)">

Deploy $v_2$ pods that write to **both** `amount_dollars` and `amount_minor` inside the same database transaction, while **still serving 100% of reads from `amount_dollars`** (falling back safely if $v_1$ pods are still draining).

- **Rollback Check**: If $v_2$ exhibits a memory leak and you roll back to $v_1$, zero customer writes are lost because `amount_dollars` remained continuously populated.

</doc-step>
<doc-step title="Phase 3: Idempotent Keyset Backfill">

Backfill historical rows where `amount_minor IS NULL` using **keyset pagination** (`WHERE id > $cursor`), never `OFFSET` (which degrades as $O(N^2)$). Guard every `UPDATE` with `AND amount_minor IS NULL` (or a monotonic `version` check) so a slow backfill batch **never overwrites** a fresh live dual-write! Throttle batch sleep dynamically whenever replica replay lag (`pg_wal_lsn_diff`) exceeds $64\text{ MB}$.

</doc-step>
<doc-step title="Phase 4: Shadow-Read Diff & Read/Authority Cutover">

Enable **Shadow-Read Mode**: serve responses from `amount_dollars`, asynchronously read `amount_minor`, and emit metric `migration_shadow_diff_total{table="ledger_entries"}`.

To verify defect rate $< \epsilon$ with confidence $1 - \alpha$ under zero observed mismatches, require sample count:

$$
N \ge \frac{-\ln(\alpha)}{\epsilon} \quad \text{e.g., for } 99.9\% \text{ confidence at } \epsilon = 10^{-6}, \; N \ge 6.91 \times 10^6 \text{ reads}
$$

Once $N$ clean reads complete, ramp primary reads to `amount_minor` ($1\% \to 25\% \to 100\%$). Keep **reverse dual-writing** `amount_dollars` for your rollback window (e.g., 72 hours) so emergency downgrade remains lossless!

</doc-step>
<doc-step title="Phase 5: Contract (Stop Dual-Write & Reclaim Schema)">

Deploy $v_3$ removing all references to `amount_dollars` (ensuring ORM `SELECT *` was already eliminated—explicit column lists only!). After verifying zero reads/writes across a full business cycle, drop the legacy column or mark it unused.

</doc-step>
</doc-steps>

> [!WARNING]
> **The `SELECT *` Footgun**: Never run `DROP COLUMN` while any deployed binary issues `SELECT *` with positional struct scanning or cached prepared plans (`cached plan must not change result type` error `0A000` in Postgres). Always project explicit columns in application code *before* Phase 5.

---

## 3. Rolling-Deploy Wire Compatibility Matrix

During rolling deploys or async Kafka/SQS consumption, $v_1$ consumers frequently decode messages produced by $v_2$, and $v_2$ consumers replay backlog messages produced by $v_1$:

| Change Type | Forward Compatible ($v_2 \to v_1$) | Backward Compatible ($v_1 \to v_2$) | Safe Production Rule |
| :--- | :---: | :---: | :--- |
| **Add optional field** | Yes ($v_1$ ignores unknown tag) | Yes ($v_2$ applies default) | Default must preserve $v_1$ semantics |
| **Remove optional field** | Yes | Yes, **if tag reserved** | Protobuf: `reserved 7; reserved "old_name";` |
| **Rename JSON key** | **BROKEN** | **BROKEN** | Dual-emit both keys in $v_2$, drop in $v_4$ |
| **Add new Enum variant** | **DANGEROUS** if $v_1$ `switch` throws | Yes | Every enum needs `UNSPECIFIED = 0` + unknown fallback |
| **Change field wire type** | **BROKEN** (`int32` $\leftrightarrow$ `string`) | **BROKEN** | Allocate a brand-new field number/key |

---

## 4. Make Illegal States Unrepresentable

Refactors become dramatically safer when domain structs cannot represent contradictory states. Consider a naive payment record using independent nullable fields and booleans:

```typescript
// ANTI-PATTERN: 2^3 booleans * 2 * 2 optionals = 32 combinations (27 are nonsensical bugs!)
interface NaiveOrder {
  status: string;
  isPaid: boolean;
  isShipped: boolean;
  isRefunded: boolean;
  paymentIntentId?: string;
  trackingNumber?: string;
  refundReason?: string;
}
```

Refactoring into a **closed algebraic discriminated union** collapses the state space from 32 states to the **4 legal domain states**, turning missing-field bugs and invalid state transitions into compile errors:

```typescript
export type OrderState =
  | { readonly kind: 'PendingPayment'; readonly expiresAtMs: number }
  | { readonly kind: 'Paid'; readonly paymentIntentId: string; readonly paidAtMs: number }
  | {
      readonly kind: 'Shipped';
      readonly paymentIntentId: string;
      readonly trackingNumber: string;
    }
  | {
      readonly kind: 'Refunded';
      readonly paymentIntentId: string;
      readonly refundId: string;
      readonly reason: string;
    };

function assertNever(x: never): never {
  throw new Error(`Unhandled OrderState variant: ${JSON.stringify(x)}`);
}

export function canIssueRefund(state: OrderState): boolean {
  switch (state.kind) {
    case 'PendingPayment':
    case 'Refunded':
      return false;
    case 'Paid':
    case 'Shipped':
      return state.paymentIntentId.length > 0;
    default:
      return assertNever(state); // Adding 'Disputed' variant fails tsc here until handled!
  }
}
```

---

## 5. Interactive Blueprint: 5-Phase Pipe-and-Valve Manifold

Step through Phases 1–5, vary the **Rolling Pod Split ($v_1$ vs $v_2$)**, or trigger **Migration Anti-Patterns** below to inspect read/write routing valves, backfill fencing, and instant rollback safety.

```html preview title="DWG SCR-01 // Expand-Contract Pipe & Valve Migration Manifold"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: var(--docs-bg, #f8fafc);
    --fg: var(--docs-fg, #0f172a);
    --head: var(--docs-heading, #0f172a);
    --muted: var(--docs-muted, #64748b);
    --border: var(--docs-border, #cbd5e1);
    --accent: var(--docs-accent, #0284c7);
    --panel: color-mix(in srgb, var(--bg) 92%, var(--fg) 8%);
    --grid: color-mix(in srgb, var(--border) 35%, transparent);
    --ok: #059669;
    --warn: #d97706;
    --danger: #dc2626;
  }
  html.dark, html[data-theme="dark"] {
    --ok: #34d399;
    --warn: #fbbf24;
    --danger: #f87171;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 14px;
    background-color: var(--bg);
    background-image:
      linear-gradient(to right, var(--grid) 1px, transparent 1px),
      linear-gradient(to bottom, var(--grid) 1px, transparent 1px);
    background-size: 20px 20px;
    color: var(--fg);
    font-family: ui-monospace, 'JetBrains Mono', SFMono-Regular, Menlo, monospace;
    font-size: 12px;
  }
  .blueprint {
    border: 1.5px solid var(--border);
    background: color-mix(in srgb, var(--bg) 95%, transparent);
  }
  .header-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    padding: 10px 14px;
    border-bottom: 1.5px solid var(--border);
    background: var(--panel);
    gap: 8px;
  }
  .serif {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 16px;
    font-weight: 700;
    color: var(--head);
  }
  .meta { font-size: 10.5px; color: var(--muted); letter-spacing: 0.08em; }
  .phase-stepper {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    border-bottom: 1.5px solid var(--border);
  }
  .ph-btn {
    appearance: none;
    background: transparent;
    border: none;
    border-right: 1px solid var(--border);
    padding: 9px 6px;
    font-family: inherit;
    font-size: 11px;
    color: var(--muted);
    cursor: pointer;
    text-align: left;
    transition: background 0.15s;
  }
  .ph-btn:last-child { border-right: none; }
  .ph-btn .num { display: block; font-size: 9.5px; letter-spacing: 0.08em; }
  .ph-btn .lbl { font-weight: 700; color: var(--fg); display: block; margin-top: 2px; }
  .ph-btn.active {
    background: color-mix(in srgb, var(--accent) 16%, transparent);
    box-shadow: inset 0 -2.5px 0 var(--accent);
  }
  .ph-btn.active .num { color: var(--accent); font-weight: 700; }
  .controls-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 9px 14px;
    border-bottom: 1px solid var(--border);
  }
  .pod-slider {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1 1 240px;
  }
  .pod-slider input { flex: 1; accent-color: var(--accent); }
  .fault-group {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .f-btn {
    appearance: none;
    background: transparent;
    border: 1px solid var(--border);
    color: var(--fg);
    font-family: inherit;
    font-size: 10.5px;
    padding: 4px 8px;
    cursor: pointer;
  }
  .f-btn.fault-on {
    border-color: var(--danger);
    background: color-mix(in srgb, var(--danger) 16%, transparent);
    color: var(--danger);
    font-weight: 700;
  }
  .schematic-wrap {
    padding: 10px 14px;
    border-bottom: 1px solid var(--border);
  }
  svg { width: 100%; height: auto; display: block; }
  @keyframes pipeFlow {
    to { stroke-dashoffset: -20; }
  }
  .flow-active {
    stroke-dasharray: 6 4;
    animation: pipeFlow 0.75s linear infinite;
  }
  .inspector {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    background: var(--panel);
  }
  .insp-box {
    padding: 10px 14px;
    border-right: 1px solid var(--border);
  }
  .insp-box:last-child { border-right: none; }
  .insp-k { font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.07em; }
  .insp-v { font-size: 12px; font-weight: 700; margin-top: 3px; color: var(--head); }
  .insp-note { font-size: 11px; color: var(--fg); margin-top: 4px; line-height: 1.4; }
</style>
</head>
<body>
<div class="blueprint">
  <div class="header-row">
    <div class="serif">Expand / Contract Pipe &amp; Valve Migration Schematic</div>
    <div class="meta">DWG NO. SCR-01 // ADJACENT-VERSION WIRE &amp; SCHEMA INVARIANT</div>
  </div>

  <div class="phase-stepper" id="stepper">
    <button type="button" class="ph-btn" data-ph="1"><span class="num">PHASE 01</span><span class="lbl">EXPAND DDL</span></button>
    <button type="button" class="ph-btn active" data-ph="2"><span class="num">PHASE 02</span><span class="lbl">DUAL-WRITE</span></button>
    <button type="button" class="ph-btn" data-ph="3"><span class="num">PHASE 03</span><span class="lbl">BACKFILL</span></button>
    <button type="button" class="ph-btn" data-ph="4"><span class="num">PHASE 04</span><span class="lbl">SHADOW + CUT</span></button>
    <button type="button" class="ph-btn" data-ph="5"><span class="num">PHASE 05</span><span class="lbl">CONTRACT</span></button>
  </div>

  <div class="controls-bar">
    <div class="pod-slider">
      <span style="color:var(--muted);font-size:11px;">ROLLING POD SPLIT:</span>
      <input type="range" id="podSplit" min="0" max="100" step="10" value="60" />
      <span id="podLabel" style="font-weight:700;min-width:128px;text-align:right;">v1: 40% | v2: 60%</span>
    </div>
    <div class="fault-group">
      <button type="button" class="f-btn" id="btnUnfenced">Inject: Unfenced Backfill</button>
      <button type="button" class="f-btn" id="btnEarlyDrop">Inject: Premature DROP COL</button>
      <button type="button" class="f-btn" id="btnRollback">Test: Instant Rollback &rarr; v1</button>
    </div>
  </div>

  <div class="schematic-wrap">
    <svg id="svgPipe" viewBox="0 0 680 230" aria-label="Migration Pipe and Valve Schematic"></svg>
  </div>

  <div class="inspector">
    <div class="insp-box">
      <div class="insp-k">Live Invariant Status</div>
      <div class="insp-v" id="invStatus">--</div>
      <div class="insp-note" id="invDetail">--</div>
    </div>
    <div class="insp-box">
      <div class="insp-k">Rollback Safety (v2 &rarr; v1)</div>
      <div class="insp-v" id="rbStatus">--</div>
      <div class="insp-note" id="rbDetail">--</div>
    </div>
    <div class="insp-box">
      <div class="insp-k">PostgreSQL Lock &amp; Parity Telemetry</div>
      <div class="insp-v" id="pgStatus">--</div>
      <div class="insp-note" id="pgDetail">--</div>
    </div>
  </div>
</div>

<script>
(function() {
  var state = { phase: 2, v2Pct: 60, unfenced: false, earlyDrop: false, rollbackMode: false };
  var podSlider = document.getElementById('podSplit');

  var phaseDefaults = { 1: 0, 2: 60, 3: 100, 4: 100, 5: 100 };

  document.querySelectorAll('.ph-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      state.phase = parseInt(btn.getAttribute('data-ph'), 10);
      state.rollbackMode = false;
      document.getElementById('btnRollback').classList.remove('fault-on');
      state.v2Pct = phaseDefaults[state.phase];
      podSlider.value = String(state.v2Pct);
      document.querySelectorAll('.ph-btn').forEach(function(b) {
        b.classList.toggle('active', b === btn);
      });
      render();
    });
  });

  podSlider.addEventListener('input', function() {
    state.v2Pct = parseInt(podSlider.value, 10);
    render();
  });

  document.getElementById('btnUnfenced').addEventListener('click', function() {
    state.unfenced = !state.unfenced;
    this.classList.toggle('fault-on', state.unfenced);
    render();
  });

  document.getElementById('btnEarlyDrop').addEventListener('click', function() {
    state.earlyDrop = !state.earlyDrop;
    this.classList.toggle('fault-on', state.earlyDrop);
    render();
  });

  document.getElementById('btnRollback').addEventListener('click', function() {
    state.rollbackMode = !state.rollbackMode;
    this.classList.toggle('fault-on', state.rollbackMode);
    if (state.rollbackMode) {
      state.v2Pct = 0;
      podSlider.value = '0';
    } else {
      state.v2Pct = phaseDefaults[state.phase];
      podSlider.value = String(state.v2Pct);
    }
    render();
  });

  function drawValve(x, y, open, color) {
    var fill = open ? color : 'var(--bg)';
    return '<g transform="translate(' + x + ',' + y + ')">' +
      '<polygon points="-9,-6 0,0 -9,6" fill="' + fill + '" stroke="' + color + '" stroke-width="1.3"/>' +
      '<polygon points="9,-6 0,0 9,6" fill="' + fill + '" stroke="' + color + '" stroke-width="1.3"/>' +
      '<line x1="0" y1="0" x2="0" y2="-10" stroke="' + color + '" stroke-width="1.3"/>' +
      '<line x1="-5" y1="-10" x2="5" y2="-10" stroke="' + color + '" stroke-width="1.6"/>' +
      '</g>';
  }

  function render() {
    var ph = state.phase;
    var v2 = state.v2Pct;
    var v1 = 100 - v2;
    document.getElementById('podLabel').textContent =
      ( ph === 5 ? 'v2: ' + v1 + '% | v3: ' + v2 + '%' : 'v1: ' + v1 + '% | v2: ' + v2 + '%' );

    var legacyDropped = (ph === 5 && v2 === 100) || state.earlyDrop;
    var v1WriteLegacy = v1 > 0 && ph < 5;
    var v2WriteLegacy = (v2 > 0 && ph >= 2 && ph <= 4) || (ph === 5 && v1 > 0);
    var v2WriteTarget = (v2 > 0 && ph >= 2) || (ph === 5 && v1 > 0);
    var backfillOn = (ph === 3);
    var shadowReadOn = (ph === 4 && !state.rollbackMode);
    var readFromTarget = (ph >= 4 && v2 > 0 && !state.rollbackMode);
    var readFromLegacy = !readFromTarget || (v1 > 0 && ph < 5);

    // Fault evaluation
    var faultMsg = null;
    var invColor = 'var(--ok)';
    var invHeadline = 'COMPATIBLE // ZERO-LOSS INVARIANT HOLDS';

    if (state.earlyDrop && (v1 > 0 || ph < 5)) {
      invColor = 'var(--danger)';
      invHeadline = 'SEV-1 OUTAGE // SQLSTATE 42703 UNDEFINED COLUMN';
      faultMsg = 'S_legacy dropped while active pods still reference legacy column; queries fail immediately.';
    } else if (state.unfenced && backfillOn) {
      invColor = 'var(--danger)';
      invHeadline = 'SILENT DATA CORRUPTION // LOST UPDATE RACE';
      faultMsg = 'Backfill lacks WHERE amount_minor IS NULL; stale cursor overwrote concurrent v2 dual-writes!';
    } else if (ph >= 3 && v1 > 0 && ph < 5) {
      invColor = 'var(--warn)';
      invHeadline = 'HAZARD // v1 PODS STILL WRITING UN-MIRRORED ROWS';
      faultMsg = v1 + '% v1 pods write ONLY S_legacy without S_target; complete v2 rollout before final backfill pass.';
    } else if (ph === 5 && state.rollbackMode) {
      invColor = 'var(--warn)';
      invHeadline = 'ONE-WAY DOOR CROSSED // CONTRACT COMPLETE';
      faultMsg = 'Phase 5 stops reverse dual-writes; rolling back to v1 now requires point-in-time recovery.';
    }

    document.getElementById('invStatus').textContent = invHeadline;
    document.getElementById('invStatus').style.color = invColor;
    document.getElementById('invDetail').textContent = faultMsg || (
      ph === 1 ? 'Nullable S_target column added with lock_timeout=1500ms; v1 runs untouched.' :
      ph === 2 ? 'v2 writes both S_legacy + S_target atomically; reads remain on S_legacy.' :
      ph === 3 ? 'Keyset cursor backfills historical NULL rows with CAS fence; replication lag < 64MB.' :
      ph === 4 ? 'Shadow comparator verified 0 diffs over 10M reads; primary read cut to S_target with reverse dual-write.' :
      'Legacy column detached from all SELECT/INSERT projections and dropped safely.'
    );

    var rbSafe = ph <= 4 && !state.earlyDrop && !(state.unfenced && ph >= 3);
    var rbEl = document.getElementById('rbStatus');
    rbEl.textContent = rbSafe ? 'INSTANT (< 5s RTO, ZERO DATA LOSS)' : (ph === 5 ? 'LOCKED (CONTRACTED)' : 'COMPROMISED BY FAULT');
    rbEl.style.color = rbSafe ? 'var(--ok)' : (ph === 5 ? 'var(--warn)' : 'var(--danger)');
    document.getElementById('rbDetail').textContent = rbSafe
      ? 'S_legacy receives 100% of writes (including reverse dual-writes in Phase 4), so v1 pods read complete data.'
      : 'S_legacy is either dropped or missing recent updates written exclusively to S_target.';

    document.getElementById('pgStatus').textContent =
      ph === 1 ? 'LOCK: NOT VALID + ShareUpdateExclusive' :
      ph === 3 ? (state.unfenced ? 'BACKFILL: UNFENCED OVERWRITE!' : 'BACKFILL: KEYSET + IS NULL FENCE') :
      ph === 4 ? 'SHADOW DIFF: 0 / 10,000,000 MISMATCHES' :
      ph === 5 ? 'DDL: DROP COLUMN (0 ACTIVE READERS)' : 'TXN: ATOMIC DUAL-COLUMN WRITE';
    document.getElementById('pgDetail').textContent =
      'Active Writers -> S_legacy: ' + ((v1WriteLegacy || v2WriteLegacy) && !legacyDropped ? 'OPEN' : 'CLOSED') +
      ' | S_target: ' + (v2WriteTarget ? 'OPEN' : 'CLOSED');

    // Render SVG Blueprint
    var svg = document.getElementById('svgPipe');
    var s = [];
    var cActive = 'var(--accent)';
    var cIdle = 'var(--border)';
    var cBad = 'var(--danger)';
    var cOk = 'var(--ok)';

    // Pod Fleet Boxes (Left)
    s.push('<rect x="16" y="24" width="136" height="68" fill="var(--panel)" stroke="' + (v1 > 0 ? 'var(--fg)' : cIdle) + '" stroke-width="1.3"/>');
    s.push('<text x="26" y="43" fill="var(--head)" font-weight="700" font-size="11">' + (ph === 5 ? 'POD FLEET v2' : 'POD FLEET v1') + '</text>');
    s.push('<text x="26" y="60" fill="var(--muted)" font-size="10">Traffic Share: ' + v1 + '%</text>');
    s.push('<text x="26" y="76" fill="var(--muted)" font-size="9.5">' + (ph === 5 ? 'Dual-Write Soak' : 'Legacy Schema Only') + '</text>');

    s.push('<rect x="16" y="132" width="136" height="68" fill="var(--panel)" stroke="' + (v2 > 0 ? cActive : cIdle) + '" stroke-width="1.5"/>');
    s.push('<text x="26" y="151" fill="var(--head)" font-weight="700" font-size="11">' + (ph === 5 ? 'POD FLEET v3' : 'POD FLEET v2') + '</text>');
    s.push('<text x="26" y="168" fill="var(--muted)" font-size="10">Traffic Share: ' + v2 + '%</text>');
    s.push('<text x="26" y="184" fill="var(--accent)" font-size="9.5">' + (ph === 5 ? 'Target Only (Clean)' : 'Dual-Write Capable') + '</text>');

    // Central Manifold Frame
    s.push('<rect x="218" y="16" width="212" height="198" fill="none" stroke="var(--border)" stroke-dasharray="4,3"/>');
    s.push('<text x="226" y="30" fill="var(--muted)" font-size="9.5">VALVE &amp; VERIFICATION MANIFOLD</text>');

    // Database Stores (Right)
    var legStroke = legacyDropped ? cBad : (readFromLegacy ? cOk : 'var(--fg)');
    s.push('<rect x="500" y="22" width="164" height="74" fill="var(--panel)" stroke="' + legStroke + '" stroke-width="1.5"/>');
    s.push('<text x="512" y="42" fill="var(--head)" font-weight="700" font-size="11">S_legacy (amount_usd)</text>');
    s.push('<text x="512" y="59" fill="' + (legacyDropped ? cBad : 'var(--muted)') + '" font-size="10">' +
      (legacyDropped ? 'STATUS: DROPPED' : (readFromLegacy ? 'ROLE: PRIMARY READ' : 'ROLE: ROLLBACK MIRROR')) + '</text>');
    s.push('<text x="512" y="76" fill="var(--muted)" font-size="9.5">v1 Compat: ' + (legacyDropped ? 'BROKEN' : '100% READY') + '</text>');

    var tgtStroke = ph >= 1 ? (readFromTarget ? cOk : cActive) : cIdle;
    s.push('<rect x="500" y="130" width="164" height="74" fill="var(--panel)" stroke="' + tgtStroke + '" stroke-width="1.5"/>');
    s.push('<text x="512" y="150" fill="var(--head)" font-weight="700" font-size="11">S_target (amount_minor)</text>');
    s.push('<text x="512" y="167" fill="var(--muted)" font-size="10">' +
      (readFromTarget ? 'ROLE: PRIMARY AUTHORITY' : 'ROLE: EXPANDED / SYNCING') + '</text>');
    s.push('<text x="512" y="184" fill="var(--muted)" font-size="9.5">Constraint: ' + (ph >= 4 ? 'NOT NULL VALID' : 'NULLABLE + CHECK') + '</text>');

    // Pipe 1: v1 -> S_legacy
    var p1Err = state.earlyDrop && v1 > 0;
    var p1On = v1WriteLegacy && !legacyDropped;
    var p1Col = p1Err ? cBad : (p1On ? cActive : cIdle);
    s.push('<path d="M152,54 L500,54" fill="none" stroke="' + p1Col + '" stroke-width="' + (p1On || p1Err ? 2.4 : 1.2) + '" class="' + (p1On ? 'flow-active' : '') + '"/>');
    s.push(drawValve(285, 54, p1On, p1Col));

    // Pipe 2: v2 -> S_legacy (Dual-write / reverse dual-write)
    var p2On = v2WriteLegacy && !legacyDropped;
    var p2Err = state.earlyDrop && v2 > 0 && ph < 5;
    var p2Col = p2Err ? cBad : (p2On ? cActive : cIdle);
    s.push('<path d="M152,154 L250,154 L250,74 L500,74" fill="none" stroke="' + p2Col + '" stroke-width="' + (p2On || p2Err ? 2.2 : 1.1) + '" class="' + (p2On ? 'flow-active' : '') + '"/>');
    s.push(drawValve(335, 74, p2On, p2Col));

    // Pipe 3: v2 -> S_target
    var p3On = v2WriteTarget;
    var p3Col = p3On ? cActive : cIdle;
    s.push('<path d="M152,174 L500,174" fill="none" stroke="' + p3Col + '" stroke-width="' + (p3On ? 2.5 : 1.2) + '" class="' + (p3On ? 'flow-active' : '') + '"/>');
    s.push(drawValve(285, 174, p3On, p3Col));

    // Backfill Pump between S_legacy -> S_target (inside manifold x=392)
    var bfCol = backfillOn ? (state.unfenced ? cBad : cOk) : cIdle;
    s.push('<path d="M465,86 L465,146" fill="none" stroke="' + bfCol + '" stroke-width="' + (backfillOn ? 2.4 : 1.1) + '" class="' + (backfillOn ? 'flow-active' : '') + '"/>');
    s.push('<circle cx="465" cy="116" r="12" fill="var(--bg)" stroke="' + bfCol + '" stroke-width="1.5"/>');
    s.push('<text x="465" y="120" text-anchor="middle" fill="' + bfCol + '" font-size="9" font-weight="700">BF</text>');
    s.push('<text x="447" y="119" text-anchor="end" fill="' + bfCol + '" font-size="8.5">' + (state.unfenced && backfillOn ? 'NO FENCE!' : 'KEYSET') + '</text>');

    // Shadow-Read Comparator Badge
    var shCol = shadowReadOn ? cOk : cIdle;
    s.push('<rect x="268" y="102" width="118" height="32" fill="var(--bg)" stroke="' + shCol + '" stroke-width="1.3"/>');
    s.push('<text x="327" y="116" text-anchor="middle" fill="' + (shadowReadOn ? 'var(--head)' : 'var(--muted)') + '" font-size="9" font-weight="700">SHADOW DIFF</text>');
    s.push('<text x="327" y="128" text-anchor="middle" fill="' + shCol + '" font-size="8.5">' + (shadowReadOn ? '0PPM MISMATCH' : 'STANDBY') + '</text>');

    svg.innerHTML = s.join('');
  }

  render();
})();
</script>
</body>
</html>
```
