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

```html preview title="State Machine of Forward & Compensating Paths"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>State Machine of Forward &amp; Compensating Paths</title>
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
      max-width: 1212px;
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
    svg { display: block; width: 100%; min-width: 1212px; }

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
    <p class="eyebrow">State Machine · Mental Model</p>
    <h1>State Machine of Forward &amp; Compensating Paths</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1212 384" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-workflows-sagas-outbox-and-webhoo-0-title 02-workflows-sagas-outbox-and-webhoo-0-desc">
        <title id="02-workflows-sagas-outbox-and-webhoo-0-title">State Machine of Forward &amp; Compensating Paths</title>
        <desc id="02-workflows-sagas-outbox-and-webhoo-0-desc">State Machine diagram for State Machine of Forward &amp; Compensating Paths illustrating relationships across [start], OrderPending, StockReserved, OrderCancelled and 5 related components.</desc>
        <defs>
          <pattern id="02-workflows-sagas-outbox-and-webhoo-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-workflows-sagas-outbox-and-webhoo-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-workflows-sagas-outbox-and-webhoo-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-workflows-sagas-outbox-and-webhoo-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-workflows-sagas-outbox-and-webhoo-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-workflows-sagas-outbox-and-webhoo-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 64,148 H 84 V 150 H 156" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-workflows-sagas-outbox-and-webhoo-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 308,139 H 321 Q 328,139 328,146 V 147 Q 328,154 335,154 H 400" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-workflows-sagas-outbox-and-webhoo-0-arrow)"/>
        <path class="dd-line-muted" d="M 308,161 H 336 Q 344,161 344,169 V 248 Q 344,256 352,256 H 808 Q 816,256 816,248 V 217 Q 816,209 824,209 H 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-workflows-sagas-outbox-and-webhoo-0-arrow)"/>
        <path class="dd-line-muted" d="M 552,143 H 564 Q 572,143 572,135 V 104 Q 572,96 580,96 H 644" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-workflows-sagas-outbox-and-webhoo-0-arrow)"/>
        <path class="dd-line-muted" d="M 552,165 H 580 Q 588,165 588,173 V 188 Q 588,196 596,196 H 644" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-workflows-sagas-outbox-and-webhoo-0-arrow)"/>
        <path class="dd-line-muted" d="M 796,200 H 826 Q 832,200 832,194 V 193 Q 832,187 838,187 H 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-workflows-sagas-outbox-and-webhoo-0-arrow)"/>
        <path class="dd-line-muted" d="M 796,100 H 844 Q 848,100 848,96 V 96 Q 848,92 852,92 H 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-workflows-sagas-outbox-and-webhoo-0-arrow)"/>
        <path class="dd-line-muted" d="M 1048,88 H 1060 Q 1068,88 1068,96 V 112 Q 1068,120 1076,120 H 1140" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-workflows-sagas-outbox-and-webhoo-0-arrow)"/>
        <path class="dd-line-muted" d="M 1048,206 H 1076 Q 1084,206 1084,198 V 180 Q 1084,172 1092,172 H 1140" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-workflows-sagas-outbox-and-webhoo-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 64,148 H 84 V 150 H 156"/>
        <rect class="dd-mask" x="540" y="237" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="580" y="246" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OUT OF STOCK</text>
        <rect class="dd-mask" x="1076" y="94" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1122" y="103" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SAGA COMPLETED</text>
        <rect class="dd-mask" x="1092" y="187" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1142" y="196" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CLEANLY COMPENS…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="56" cy="148" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: OrderPending">
          <rect class="dd-mask" x="156" y="112" width="152" height="76" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="156" y="112" width="152" height="76" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="164" y="118" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="182" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="232" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OrderPending</text>
          <text class="dd-wm-accent" x="300" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: StockReserved">
          <rect class="dd-mask" x="400" y="112" width="152" height="76" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="112" width="152" height="76" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="118" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="476" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">StockReserved</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: CardCharged, ReleasingStock">
          <rect class="dd-mask" x="644" y="64" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="644" y="64" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="652" y="70" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="670" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="720" y="107" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CardCharged</text>
          <rect class="dd-mask" x="644" y="164" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="644" y="164" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="652" y="170" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="670" y="179" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="720" y="207" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ReleasingStock</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: OrderCancelled, CourierBooked">
          <rect class="dd-mask" x="896" y="160" width="152" height="76" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="896" y="160" width="152" height="76" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="904" y="166" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="922" y="175" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="972" y="209" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OrderCancelled</text>
          <rect class="dd-mask" x="896" y="60" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="896" y="60" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="904" y="66" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="922" y="75" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="972" y="103" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CourierBooked</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Transition">
          <circle class="dd-hollow-tri" cx="1148" cy="120" r="8" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <circle class="dd-filled-dia" cx="1148" cy="120" r="4.5" fill="#2d3142"/>
          <circle class="dd-hollow-tri" cx="1148" cy="172" r="8" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <circle class="dd-filled-dia" cx="1148" cy="172" r="4.5" fill="#2d3142"/>
        </g>
        <line class="dd-rule" x1="40" y1="332" x2="1172" y2="332" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="348" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="360" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="360" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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
