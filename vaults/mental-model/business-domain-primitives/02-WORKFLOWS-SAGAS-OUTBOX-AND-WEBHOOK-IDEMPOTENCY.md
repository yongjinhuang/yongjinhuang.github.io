# Orchestrating Multi-Step Business Flows When Networks Lie and Retry

> [!IMPORTANT]
> **Mental Model Thesis**: Across process boundaries, `BEGIN ... COMMIT` ceases to exist—packets vanish, timeouts masquerade as failures, and webhooks arrive three times out of order. Resilient distributed workflows abandon the myth of "exactly-once delivery" and engineer **effectively-once business outcomes** from three primitives: **Transactional Outboxes, Compensating Sagas, and Idempotency Keys**.

## The Dual-Write Mirage and Ambiguous Timeouts

Every checkout, payout, or onboarding flow spans independent state stores: your Postgres database, an inventory service, Stripe, and a courier API. Naive handlers mutate local rows and immediately publish a queue message or call an HTTP endpoint—creating a **dual-write gap** where a crash between lines leaves services permanently out of lockstep.

Worse, distributed networks suffer from **partial failure**. When `chargeCard()` throws a `504 Gateway Timeout`, you do not know whether the packet died before reaching Visa or whether the `200 OK` receipt died on the return trip. Blindly retrying without an idempotency key double-charges the customer; walking away leaks reserved inventory forever.

<tabs>
  <tab title="Surface Syntax Illusion (Dual-Write & Blind Retry)">

```ts
// FATAL ANTI-PATTERN: Dual-write split-brain + non-idempotent charge
await db.orders.insert({ id: orderId, status: 'PENDING' });
// <-- Pod restarts here: order exists in DB, but Saga never starts!
await broker.publish('order.created', { orderId });

// Webhook handler blindly credits wallet on every Stripe retry:
app.post('/webhooks/stripe', async (req) => {
  await ledger.capture(req.body.data.orderId); // 3 retries = 3x payout!
});
```

  </tab>
  <tab title="Underlying Invariant Reality (Outbox & Idempotency Shield)">

```sql
-- 1. ATOMIC OUTBOX: Domain row + outbound event share ONE local ACID commit
BEGIN;
  INSERT INTO orders (id, status) VALUES ($1, 'PENDING');
  INSERT INTO outbox_events (id, topic, payload) VALUES ($2, 'order.created', $3);
COMMIT;

-- 2. IDEMPOTENT WEBHOOK GATE: Deduplicate retries atomically before side effects
INSERT INTO processed_webhooks (provider_event_id, received_at)
VALUES ($1, NOW()) ON CONFLICT (provider_event_id) DO NOTHING RETURNING provider_event_id;
```

  </tab>
</tabs>

---

## Live Flight Deck: Saga Compensation & Webhook Idempotency

Run the 4-stage checkout pipeline below. Arm **`Inject Timeout on Charge Card`** to watch the Saga Orchestrator unwind earlier commits via backward **Compensating Transactions** (`Release Stock -> Cancel Order`), then fire **`Replay Duplicate Stripe Webhook 3x`** to watch the Idempotency Key shield deflect retry storms.

```html preview title="Interactive Saga & Transactional Outbox Stepper"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  :root {
    --bg: #f8fafc;
    --panel: #ffffff;
    --panel-alt: #f1f5f9;
    --ink: #0f172a;
    --muted: #475569;
    --border: rgba(15, 23, 42, 0.12);
    --accent: var(--docs-accent, #0284c7);
    --ok: #10b981;
    --ok-bg: rgba(16, 185, 129, 0.12);
    --warn: #f59e0b;
    --warn-bg: rgba(245, 158, 11, 0.14);
    --err: #f43f5e;
    --err-bg: rgba(244, 63, 94, 0.13);
    --shield: #8b5cf6;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0c1017;
      --panel: #151b26;
      --panel-alt: #1d2533;
      --ink: #e2e8f0;
      --muted: #94a3b8;
      --border: rgba(255, 255, 255, 0.11);
      --ok: #34d399;
      --ok-bg: rgba(52, 211, 153, 0.15);
      --warn: #fbbf24;
      --warn-bg: rgba(251, 191, 36, 0.16);
      --err: #fb7185;
      --err-bg: rgba(251, 113, 133, 0.16);
      --shield: #a78bfa;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0c1017;
    --panel: #151b26;
    --panel-alt: #1d2533;
    --ink: #e2e8f0;
    --muted: #94a3b8;
    --border: rgba(255, 255, 255, 0.11);
    --ok: #34d399;
    --ok-bg: rgba(52, 211, 153, 0.15);
    --warn: #fbbf24;
    --warn-bg: rgba(251, 191, 36, 0.16);
    --err: #fb7185;
    --err-bg: rgba(251, 113, 133, 0.16);
    --shield: #a78bfa;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    height: auto;
    background: var(--bg);
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    font-size: 13px;
    line-height: 1.4;
  }
  .deck {
    padding: 15px 18px;
    max-width: 960px;
    margin: 0 auto;
  }
  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 13px;
  }
  .btn {
    padding: 7px 12px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--ink);
    font-size: 12px;
    font-weight: 650;
    cursor: pointer;
    transition: all 0.16s ease;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .btn:hover:not(:disabled) {
    border-color: var(--accent);
    transform: translateY(-1px);
  }
  .btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .btn.primary {
    background: var(--ink);
    color: var(--bg);
    border-color: var(--ink);
  }
  .btn.fault-toggle.armed {
    background: var(--err-bg);
    border-color: var(--err);
    color: var(--err);
  }
  .btn.webhook-btn {
    border-color: color-mix(in srgb, var(--shield) 50%, var(--border));
    color: var(--shield);
  }
  .btn.reset { margin-left: auto; color: var(--muted); }
  .dot-ind {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: currentColor;
  }

  /* 4-Stage Pipeline */
  .pipeline-box {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 13px 14px;
    margin-bottom: 11px;
  }
  .pipe-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
    font-size: 11.5px;
    color: var(--muted);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .stages {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
    position: relative;
  }
  @media (max-width: 680px) {
    .stages { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  .stage-card {
    border: 1.5px solid var(--border);
    background: var(--panel-alt);
    border-radius: 10px;
    padding: 10px;
    transition: all 0.25s ease;
    position: relative;
  }
  .stage-card.running {
    border-color: var(--accent);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 28%, transparent);
  }
  .stage-card.committed {
    border-color: var(--ok);
    background: var(--ok-bg);
  }
  .stage-card.failed {
    border-color: var(--err);
    background: var(--err-bg);
    animation: shake 0.35s ease;
  }
  .stage-card.compensated {
    border-color: var(--warn);
    background: var(--warn-bg);
  }
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-4px); }
    75% { transform: translateX(4px); }
  }
  .st-step {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10px;
    font-weight: 700;
    color: var(--muted);
    display: flex;
    justify-content: space-between;
  }
  .st-title {
    font-size: 12.5px;
    font-weight: 750;
    margin: 4px 0;
  }
  .st-sub {
    font-size: 11px;
    color: var(--muted);
    margin-bottom: 7px;
  }
  .st-comp {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10px;
    padding: 3px 6px;
    border-radius: 5px;
    background: var(--panel);
    border: 1px dashed var(--border);
    color: var(--muted);
  }
  .stage-card.compensated .st-comp {
    border-style: solid;
    border-color: var(--warn);
    color: var(--warn);
    font-weight: 700;
  }

  /* Webhook Idempotency Shield Lane */
  .webhook-lane {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 11px 14px;
    margin-bottom: 11px;
    display: grid;
    grid-template-columns: 185px 1fr 195px;
    align-items: center;
    gap: 12px;
  }
  @media (max-width: 700px) {
    .webhook-lane { grid-template-columns: 1fr; gap: 8px; }
  }
  .wh-title {
    font-size: 12px;
    font-weight: 750;
  }
  .wh-sub {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    color: var(--muted);
  }
  .wh-track {
    position: relative;
    height: 46px;
    background: var(--panel-alt);
    border: 1px solid var(--border);
    border-radius: 9px;
    overflow: hidden;
    display: flex;
    align-items: center;
  }
  .shield-gate {
    position: absolute;
    left: 62%;
    top: 4px;
    bottom: 4px;
    width: 8px;
    border-radius: 4px;
    background: var(--shield);
    box-shadow: 0 0 12px var(--shield);
    transition: transform 0.18s ease;
    z-index: 2;
  }
  .shield-gate.ripple {
    transform: scaleY(1.12) scaleX(1.6);
  }
  .shield-label {
    position: absolute;
    left: calc(62% + 14px);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10px;
    font-weight: 700;
    color: var(--shield);
    pointer-events: none;
  }
  .pkt {
    position: absolute;
    left: 8px;
    padding: 3px 7px;
    border-radius: 999px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10px;
    font-weight: 700;
    white-space: nowrap;
    z-index: 3;
    transition: left 0.52s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s ease, transform 0.28s ease;
  }
  .pkt.first {
    background: var(--ok);
    color: #062218;
  }
  .pkt.dup {
    background: var(--warn);
    color: #241500;
  }
  .wh-stats {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
  }
  .stat-chip {
    padding: 4px 8px;
    border-radius: 6px;
    background: var(--panel-alt);
    border: 1px solid var(--border);
  }

  /* Telemetry Log */
  .trace-box {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 9px 12px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    max-height: 112px;
    overflow-y: auto;
  }
  .trace-line {
    padding: 2px 0;
    color: var(--muted);
    border-bottom: 1px dashed var(--border);
  }
  .trace-line:last-child { border-bottom: none; color: var(--ink); font-weight: 600; }
</style>
</head>
<body>
<div class="deck">
  <div class="controls">
    <button type="button" class="btn primary" id="btnRun">Run Checkout Saga</button>
    <button type="button" class="btn fault-toggle" id="btnFault">
      <span class="dot-ind"></span>
      <span id="faultLabel">Inject Timeout on Charge Card: OFF</span>
    </button>
    <button type="button" class="btn webhook-btn" id="btnWebhook">Replay Duplicate Stripe Webhook 3x</button>
    <button type="button" class="btn reset" id="btnReset">Reset</button>
  </div>

  <div class="pipeline-box">
    <div class="pipe-header">
      <span id="sagaModeLabel">ORCHESTRATOR: READY</span>
      <span id="lockCounter">SKU Reserved Holds: 0 | Zombie Locks: 0</span>
    </div>
    <div class="stages" id="stagesGrid"></div>
  </div>

  <div class="webhook-lane">
    <div>
      <div class="wh-title">Webhook Idempotency Shield</div>
      <div class="wh-sub">key: evt_stripe_9f82a</div>
    </div>
    <div class="wh-track" id="whTrack">
      <div class="shield-gate" id="shieldGate"></div>
      <div class="shield-label">UNIQUE(event_id)</div>
    </div>
    <div class="wh-stats">
      <span class="stat-chip">Applied: <strong id="whApplied" style="color:var(--ok)">0</strong></span>
      <span class="stat-chip">Deflected: <strong id="whDeflected" style="color:var(--shield)">0</strong></span>
    </div>
  </div>

  <div class="trace-box" id="traceBox"></div>
</div>

<script>
(function () {
  var STAGES = [
    { num: 'STAGE 1', title: 'Order DB + Outbox', sub: 'Single local ACID commit', comp: '<- Cancel Order' },
    { num: 'STAGE 2', title: 'Reserve Stock', sub: 'Hold -1 SKU (TTL 10m)', comp: '<- Release Stock (+1)' },
    { num: 'STAGE 3', title: 'Charge Card', sub: 'Idempotency-Key: ord_42', comp: 'Pivot Step (No Charge)' },
    { num: 'STAGE 4', title: 'Dispatch Courier', sub: 'Post-pivot fulfillment', comp: 'Retriable Forward' }
  ];

  var injectTimeout = false;
  var busy = false;
  var runGen = 0;
  var stageStates = ['idle', 'idle', 'idle', 'idle'];
  var skuHold = 0;
  var whSeenKey = false;
  var whAppliedCount = 0;
  var whDeflectedCount = 0;
  var logs = [];

  var stagesGrid = document.getElementById('stagesGrid');
  var sagaModeLabel = document.getElementById('sagaModeLabel');
  var lockCounter = document.getElementById('lockCounter');
  var traceBox = document.getElementById('traceBox');
  var btnRun = document.getElementById('btnRun');
  var btnFault = document.getElementById('btnFault');
  var faultLabel = document.getElementById('faultLabel');
  var btnWebhook = document.getElementById('btnWebhook');
  var btnReset = document.getElementById('btnReset');
  var whTrack = document.getElementById('whTrack');
  var shieldGate = document.getElementById('shieldGate');
  var whApplied = document.getElementById('whApplied');
  var whDeflected = document.getElementById('whDeflected');

  function pushLog(msg) {
    var ts = new Date().toISOString().slice(14, 22);
    logs.push('[' + ts + '] ' + msg);
    if (logs.length > 12) logs.shift();
    traceBox.innerHTML = logs.map(function (l) {
      return '<div class="trace-line">' + l + '</div>';
    }).join('');
    traceBox.scrollTop = traceBox.scrollHeight;
  }

  function renderStages() {
    stagesGrid.innerHTML = STAGES.map(function (s, i) {
      var st = stageStates[i];
      var badge = st.toUpperCase();
      return '<div class="stage-card ' + st + '">' +
        '<div class="st-step"><span>' + s.num + '</span><span>' + badge + '</span></div>' +
        '<div class="st-title">' + s.title + '</div>' +
        '<div class="st-sub">' + s.sub + '</div>' +
        '<div class="st-comp">' + s.comp + '</div>' +
      '</div>';
    }).join('');
    lockCounter.textContent = 'SKU Reserved Holds: ' + skuHold + ' | Zombie Locks: 0';
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  async function runSaga() {
    if (busy) return;
    busy = true;
    btnRun.disabled = true;
    stageStates = ['idle', 'idle', 'idle', 'idle'];
    skuHold = 0;
    sagaModeLabel.textContent = 'ORCHESTRATOR: FORWARD EXECUTION';
    renderStages();

    // Stage 1
    stageStates[0] = 'running'; renderStages();
    pushLog('TX Commit: Inserted Order(ord_42) + Outbox(order.created) atomically.');
    await wait(440);
    stageStates[0] = 'committed'; renderStages();

    // Stage 2
    stageStates[1] = 'running'; renderStages();
    skuHold = 1;
    pushLog('Outbox Relay -> Inventory: Reserved -1 SKU hold (ord_42_stock).');
    await wait(460);
    stageStates[1] = 'committed'; renderStages();

    // Stage 3
    stageStates[2] = 'running'; renderStages();
    await wait(500);

    if (injectTimeout) {
      stageStates[2] = 'failed';
      sagaModeLabel.textContent = 'ORCHESTRATOR: 504 TIMEOUT -> UNWINDING COMPENSATIONS';
      pushLog('FAULT: Charge Card returned 504 Gateway Timeout! Starting backward compensation...');
      renderStages();
      await wait(580);

      // Compensate Stage 2
      stageStates[1] = 'compensated';
      skuHold = 0;
      pushLog('COMPENSATE Stage 2: Released +1 SKU hold back to available pool.');
      renderStages();
      await wait(520);

      // Compensate Stage 1
      stageStates[0] = 'compensated';
      pushLog('COMPENSATE Stage 1: Marked Order(ord_42) = CANCELLED_PAYMENT_TIMEOUT. Zero zombie locks.');
      sagaModeLabel.textContent = 'ORCHESTRATOR: CLEANLY COMPENSATED (ROLLED BACK)';
      renderStages();
    } else {
      stageStates[2] = 'committed';
      pushLog('Payment Gateway: Charged $100 with Idempotency-Key ord_42_pay -> 200 OK.');
      renderStages();
      await wait(440);

      stageStates[3] = 'running'; renderStages();
      await wait(420);
      stageStates[3] = 'committed';
      skuHold = 0;
      sagaModeLabel.textContent = 'ORCHESTRATOR: SAGA COMPLETED';
      pushLog('Courier Dispatched: SKU hold converted to shipped. Workflow complete.');
      renderStages();
    }

    busy = false;
    btnRun.disabled = false;
  }

  function fireWebhookAttempt(attemptNum, delayMs, gen) {
    setTimeout(function () {
      if (gen !== runGen) return;
      var isFirst = !whSeenKey;
      if (isFirst) whSeenKey = true;

      var pkt = document.createElement('div');
      pkt.className = 'pkt ' + (isFirst ? 'first' : 'dup');
      pkt.textContent = isFirst ? '#1 evt_9f82a' : '#' + attemptNum + ' RETRY';
      whTrack.appendChild(pkt);

      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          if (isFirst) {
            pkt.style.left = '86%';
          } else {
            pkt.style.left = '48%';
          }
        });
      });

      setTimeout(function () {
        if (gen !== runGen) {
          if (pkt.parentNode) pkt.parentNode.removeChild(pkt);
          return;
        }
        if (isFirst) {
          whAppliedCount++;
          whApplied.textContent = String(whAppliedCount);
          pushLog('Webhook #1 (evt_9f82a): INSERT processed_webhooks OK -> Ledger captured 1x.');
          pkt.style.opacity = '0';
        } else {
          whDeflectedCount++;
          whDeflected.textContent = String(whDeflectedCount);
          shieldGate.classList.add('ripple');
          setTimeout(function () { shieldGate.classList.remove('ripple'); }, 200);
          pkt.style.transform = 'translateX(-18px) scale(0.9)';
          pkt.style.opacity = '0';
          pushLog('Webhook #' + attemptNum + ' (evt_9f82a): ON CONFLICT DO NOTHING -> Deflected duplicate (200 OK).');
        }
        setTimeout(function () {
          if (pkt.parentNode) pkt.parentNode.removeChild(pkt);
        }, 320);
      }, 520);
    }, delayMs);
  }

  btnFault.addEventListener('click', function () {
    injectTimeout = !injectTimeout;
    btnFault.classList.toggle('armed', injectTimeout);
    faultLabel.textContent = 'Inject Timeout on Charge Card: ' + (injectTimeout ? 'ON' : 'OFF');
    pushLog('Fault injection toggled ' + (injectTimeout ? 'ON (Stage 3 will 504).' : 'OFF (happy path).'));
  });

  btnRun.addEventListener('click', runSaga);

  btnWebhook.addEventListener('click', function () {
    var gen = runGen;
    fireWebhookAttempt(1, 0, gen);
    fireWebhookAttempt(2, 260, gen);
    fireWebhookAttempt(3, 520, gen);
  });

  btnReset.addEventListener('click', function () {
    if (busy) return;
    runGen++;
    whTrack.querySelectorAll('.pkt').forEach(function (el) { el.remove(); });
    stageStates = ['idle', 'idle', 'idle', 'idle'];
    skuHold = 0;
    whSeenKey = false;
    whAppliedCount = 0;
    whDeflectedCount = 0;
    whApplied.textContent = '0';
    whDeflected.textContent = '0';
    sagaModeLabel.textContent = 'ORCHESTRATOR: READY';
    logs = [];
    pushLog('Pipeline & Idempotency table reset. Click "Run Checkout Saga" or "Replay Webhook 3x".');
    renderStages();
  });

  pushLog('Ready: Toggle fault injection or replay duplicate Stripe webhooks to test invariants.');
  renderStages();
})();
</script>
</body>
</html>
```

---

## State Machine of Forward & Compensating Paths

Every saga splits around a **Pivot Transaction**—the irreversible point of decision (here, `ChargeCard`). Steps before the pivot must register deterministic **compensating transactions**; steps after the pivot roll forward via idempotent retries:

```mermaid
stateDiagram-v2
  direction LR
  [*] --> OrderPending: Atomic Tx and Outbox
  OrderPending --> StockReserved: ReserveStock OK
  OrderPending --> OrderCancelled: Out of Stock
  StockReserved --> CardCharged: ChargeCard Pivot OK
  StockReserved --> ReleasingStock: Payment Timeout or Decline
  ReleasingStock --> OrderCancelled: ReleaseStock OK
  CardCharged --> CourierBooked: DispatchCourier Retry Loop
  CourierBooked --> [*]: Saga Completed
  OrderCancelled --> [*]: Cleanly Compensated
```

---

## Choosing the Right Coordination Pattern

Distributed locking (Two-Phase Commit) stretches row locks across slow external HTTP calls, turning a minor Stripe latency spike into a metastable database outage with huge blast radius.

| Coordination Pattern | Cross-Service Locks | Failure Blast Radius | Traceability | Best Fit |
| :--- | :--- | :--- | :--- | :--- |
| **Distributed 2PC / XA** | Held across network RTTs | Throughput grinds to a halt if one node stalls | High (single coordinator) | Sharded DBs inside one low-latency LAN |
| **Event Choreography** | Zero cross-service locks | Cyclic event storms & hidden coupling | Low (emergent pinball) | 2–3 loosely coupled analytics side effects |
| **Orchestrated Saga + Outbox** | Local sub-millisecond locks | Contained via timeouts & backpressure | Explicit state machine | Multi-step checkouts, payouts & provisioning |

---

## Three Subtle Realities of Production Sagas

<accordion title="1. Compensation Is Semantic Undo, Never Time Travel" open>

You cannot "un-send" a confirmation email or silently erase a posted ledger entry. A compensating transaction is a **new forward business fact**—an apology email, a `RELEASE_HOLD` posting, or a refund credit memo—that restores domain equivalence without rewriting history.

</accordion>

<accordion title="2. Compensations Themselves Must Be Idempotent and Commute">

What if `ReleaseStock` times out halfway through rollback? The orchestrator will retry compensation until it succeeds. Furthermore, because networks reorder packets, a delayed `ReserveStock` could arrive *after* `ReleaseStock`—so store a tombstone (`cancelled = true`) keyed by `saga_id` so late-arriving forward messages become harmless no-ops.

</accordion>

<accordion title="3. Client-Generated Idempotency Keys Must Bind Payload Hashes">

When a client sends `Idempotency-Key: req_771`, store `(key, request_sha256, status_code, response_json)`. If a retry arrives with the same key and matching hash, replay the cached response; if the payload differs, reject immediately with `422 Unprocessable Entity` to catch buggy key reuse.

</accordion>

> [!TIP]
> **Connect the Bricks**: Every step inside a financial or inventory saga ultimately writes to an append-only ledger. Pair this workflow mental model with **[Double-Entry Ledgers, Holds & Conservation Laws](./01-DOUBLE-ENTRY-LEDGERS-WALLETS-POINTS-AND-INVENTORY.md)**, continue to **[Capabilities, Zanzibar Graphs & Tenant Firewalls](./03-IDENTITY-CAPABILITIES-RBAC-REBAC-AND-TENANT-WALLS.md)**, or revisit the **[Six Irreducible Bricks Overview](./00-README.md)**.
