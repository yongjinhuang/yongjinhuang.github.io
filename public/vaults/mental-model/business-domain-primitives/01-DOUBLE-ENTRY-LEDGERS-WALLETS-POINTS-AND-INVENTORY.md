# Never UPDATE Balance: Double-Entry Ledgers, Holds & Conservation Laws

> [!IMPORTANT]
> **Mental Model Thesis**: Money, loyalty points, API credits, and warehouse stock obey an unforgiving conservation law—value never materializes out of thin air or vanishes into a stack trace. Whenever code executes `UPDATE wallets SET balance = balance - 100`, it erases causality and invites silent drift; a mature ledger treats balance as the **cached integral of append-only, zero-sum journal entries**.

## Why In-Place Balance Mutation Always Drifts

A single numeric column (`balance = 4200`) suffers from historical amnesia. When a retry storm, partial timeout, or race condition strikes, nobody can prove *how* `4200` was reached or whether a webhook applied twice. Teams end up running midnight reconciliation scripts to paper over phantom discrepancies.

In 1494, Venetian merchants solved distributed state corruption with **double-entry bookkeeping**. Every movement of value is recorded as an atomic `TRANSACTION` containing two or more `LEDGER_ENTRY` rows whose signed deltas sum strictly to zero ($\sum_{i} \Delta_i = 0$). Value cannot be created or destroyed—only moved from a source account to a destination account.

<tabs>
  <tab title="Surface Syntax Illusion (Mutable Balance)">

```sql
-- FATAL ANTI-PATTERN: Overwrites history, loses races, leaks value on crash
UPDATE wallets SET balance = balance - 10000 WHERE user_id = $1 AND balance >= 10000;
-- <-- Process OOMs or network drops right here: $100 vanished into thin air!
UPDATE merchants SET payable = payable + 9700 WHERE merchant_id = $2;
```

  </tab>
  <tab title="Underlying Invariant Reality (Zero-Sum Postings)">

```sql
-- CANONICAL INVARIANT: Single atomic transaction, idempotent key, sum(delta) = 0
WITH tx AS (
  INSERT INTO ledger_transactions (id, idempotency_key, kind)
  VALUES (gen_random_uuid(), 'ord_8841_capture', 'CAPTURE_SPLIT') RETURNING id
)
INSERT INTO ledger_entries (transaction_id, account_id, signed_minor)
SELECT tx.id, v.acct, v.delta FROM tx,
  (VALUES ('escrow_hold', -10000), ('merchant_payable', 9700), ('platform_fee', 300)) AS v(acct, delta);
```

  </tab>
</tabs>

---

## Live Lab: Zero-Sum Fluid Conservation & Escrow Holds

Step through a real marketplace checkout below (`Authorize -> Capture Split -> Partial Refund -> Mid-Transfer Crash`). Watch how every cent flows between **Customer Cash**, **Escrow Hold**, **Merchant Payable**, and **Platform Revenue** while the global accounting invariant `Sum of All Entries = 0.00` never wavers.

```html preview title="Zero-Sum Fluid Conservation Ledger Simulator"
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
    --good: #059669;
    --good-bg: rgba(5, 150, 105, 0.11);
    --bad: #e11d48;
    --bad-bg: rgba(225, 29, 72, 0.12);
    --c-cash: #0ea5e9;
    --c-hold: #f59e0b;
    --c-merch: #10b981;
    --c-rev: #8b5cf6;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0c1017;
      --panel: #151b26;
      --panel-alt: #1d2533;
      --ink: #e2e8f0;
      --muted: #94a3b8;
      --border: rgba(255, 255, 255, 0.11);
      --good: #34d399;
      --good-bg: rgba(52, 211, 153, 0.14);
      --bad: #fb7185;
      --bad-bg: rgba(251, 113, 133, 0.15);
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0c1017;
    --panel: #151b26;
    --panel-alt: #1d2533;
    --ink: #e2e8f0;
    --muted: #94a3b8;
    --border: rgba(255, 255, 255, 0.11);
    --good: #34d399;
    --good-bg: rgba(52, 211, 153, 0.14);
    --bad: #fb7185;
    --bad-bg: rgba(251, 113, 133, 0.15);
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
  .lab {
    padding: 15px 18px;
    max-width: 960px;
    margin: 0 auto;
  }
  .invariant-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 9px 13px;
    border-radius: 10px;
    background: var(--panel);
    border: 1px solid var(--border);
    margin-bottom: 11px;
  }
  .inv-formula {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12.5px;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .inv-pill {
    padding: 3px 9px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 800;
    background: var(--good-bg);
    color: var(--good);
    border: 1px solid color-mix(in srgb, var(--good) 35%, transparent);
  }
  .inv-meta {
    font-size: 11.5px;
    color: var(--muted);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    margin-bottom: 12px;
  }
  .act-btn {
    padding: 7px 11px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--ink);
    font-size: 12px;
    font-weight: 650;
    cursor: pointer;
    transition: all 0.16s ease;
  }
  .act-btn:hover:not(:disabled) {
    border-color: var(--accent);
    transform: translateY(-1px);
  }
  .act-btn:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }
  .act-btn.crash {
    border-color: color-mix(in srgb, var(--bad) 45%, var(--border));
    color: var(--bad);
  }
  .act-btn.crash:hover {
    background: var(--bad-bg);
  }
  .act-btn.reset {
    margin-left: auto;
    color: var(--muted);
  }
  .vessels {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
    margin-bottom: 10px;
  }
  @media (max-width: 680px) {
    .vessels { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  .vessel-card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 11px;
    padding: 10px 11px;
    position: relative;
    transition: border-color 0.25s, box-shadow 0.25s;
  }
  .vessel-card.pulsing {
    border-color: var(--v-color);
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--v-color) 40%, transparent);
  }
  .v-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 6px;
  }
  .v-name {
    font-size: 11.5px;
    font-weight: 700;
    color: var(--muted);
  }
  .v-amt {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 15px;
    font-weight: 800;
    color: var(--ink);
  }
  .tank {
    position: relative;
    height: 92px;
    border-radius: 8px;
    background: var(--panel-alt);
    border: 1px solid var(--border);
    overflow: hidden;
  }
  .tick {
    position: absolute;
    left: 0;
    right: 0;
    border-top: 1px dashed var(--border);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 9px;
    color: var(--muted);
    padding-left: 5px;
    line-height: 1;
    pointer-events: none;
    z-index: 2;
  }
  .fluid {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 0%;
    background: color-mix(in srgb, var(--v-color) 32%, transparent);
    border-top: 2.5px solid var(--v-color);
    transition: height 0.65s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .fluid::before {
    content: "";
    position: absolute;
    inset: 0;
    background: repeating-linear-gradient(
      -45deg,
      transparent,
      transparent 8px,
      color-mix(in srgb, var(--v-color) 12%, transparent) 8px,
      color-mix(in srgb, var(--v-color) 12%, transparent) 16px
    );
    animation: shimmer 2.4s linear infinite;
  }
  @keyframes shimmer {
    from { background-position: 0 0; }
    to { background-position: 22.6px 0; }
  }
  .delta-toast {
    position: absolute;
    right: 6px;
    top: 6px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    font-weight: 800;
    padding: 2px 6px;
    border-radius: 5px;
    z-index: 3;
    opacity: 0;
    transform: translateY(4px);
    transition: opacity 0.22s, transform 0.22s;
  }
  .delta-toast.show {
    opacity: 1;
    transform: translateY(0);
  }
  .status-banner {
    font-size: 12px;
    padding: 7px 11px;
    border-radius: 8px;
    background: var(--panel-alt);
    border: 1px solid var(--border);
    margin-bottom: 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .status-banner.crash-alert {
    background: var(--bad-bg);
    border-color: color-mix(in srgb, var(--bad) 45%, transparent);
    color: var(--bad);
    font-weight: 600;
  }
  .journal-wrap {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    overflow: hidden;
  }
  .journal-head {
    padding: 7px 12px;
    background: var(--panel-alt);
    border-bottom: 1px solid var(--border);
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--muted);
    display: flex;
    justify-content: space-between;
  }
  .journal-scroll {
    max-height: 158px;
    overflow-y: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
  }
  th, td {
    padding: 5px 10px;
    text-align: left;
    border-bottom: 1px solid var(--border);
  }
  th {
    font-size: 10px;
    color: var(--muted);
    text-transform: uppercase;
    background: var(--panel);
    position: sticky;
    top: 0;
  }
  td.num, th.num { text-align: right; }
  tr.new-row {
    animation: rowFlash 0.9s ease;
  }
  tr.aborted-row td {
    text-decoration: line-through;
    color: var(--bad);
    background: var(--bad-bg);
  }
  @keyframes rowFlash {
    from { background: color-mix(in srgb, var(--accent) 20%, transparent); }
    to { background: transparent; }
  }
  .pos { color: var(--good); font-weight: 700; }
  .neg { color: #f59e0b; font-weight: 700; }
</style>
</head>
<body>
<div class="lab">
  <div class="invariant-bar">
    <div class="inv-formula">
      <span>CONSERVATION LAW:</span>
      <span class="inv-pill" id="sumBadge">Sum of All Entries = $0.00</span>
    </div>
    <div class="inv-meta" id="clearingNote">External Card Clearing Source: -$150.00 | Pool Total: +$150.00</div>
  </div>

  <div class="actions">
    <button type="button" class="act-btn" id="btnAuth">1. Authorize / Freeze $100</button>
    <button type="button" class="act-btn" id="btnCapture" disabled>2. Capture $97 + $3 Fee</button>
    <button type="button" class="act-btn" id="btnRefund" disabled>3. Partial Refund $20</button>
    <button type="button" class="act-btn crash" id="btnCrash">Simulate Crash Mid-Transfer</button>
    <button type="button" class="act-btn reset" id="btnReset">Reset</button>
  </div>

  <div class="vessels" id="vesselsGrid"></div>

  <div class="status-banner" id="statusBanner">
    <span>Genesis state loaded: Customer funded $150.00 from external card clearing (-$150.00 / +$150.00).</span>
    <span style="font-family:ui-monospace,monospace;font-size:11px;opacity:0.8;">APPEND-ONLY MODE</span>
  </div>

  <div class="journal-wrap">
    <div class="journal-head">
      <span>Immutable Ledger Entries (Never Updated or Deleted)</span>
      <span id="entryCount">2 committed entries</span>
    </div>
    <div class="journal-scroll" id="journalScroll">
      <table>
        <thead>
          <tr>
            <th>TX ID</th>
            <th>Kind</th>
            <th>Account</th>
            <th class="num">Signed Delta</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody id="journalBody"></tbody>
      </table>
    </div>
  </div>
</div>

<script>
(function () {
  var MAX_TANK = 150;
  var VESSEL_META = [
    { key: 'cash', name: 'Customer Cash', color: 'var(--c-cash)' },
    { key: 'hold', name: 'Escrow Hold (Frozen)', color: 'var(--c-hold)' },
    { key: 'merch', name: 'Merchant Payable', color: 'var(--c-merch)' },
    { key: 'rev', name: 'Platform Revenue', color: 'var(--c-rev)' }
  ];

  var state;
  var toastTimers = {};
  var vesselsGrid = document.getElementById('vesselsGrid');
  var journalBody = document.getElementById('journalBody');
  var journalScroll = document.getElementById('journalScroll');
  var statusBanner = document.getElementById('statusBanner');
  var sumBadge = document.getElementById('sumBadge');
  var entryCount = document.getElementById('entryCount');

  var btnAuth = document.getElementById('btnAuth');
  var btnCapture = document.getElementById('btnCapture');
  var btnRefund = document.getElementById('btnRefund');
  var btnCrash = document.getElementById('btnCrash');
  var btnReset = document.getElementById('btnReset');

  function buildVesselsDOM() {
    vesselsGrid.innerHTML = VESSEL_META.map(function (v) {
      return '<div class="vessel-card" id="card-' + v.key + '" style="--v-color:' + v.color + '">' +
        '<div class="v-head">' +
          '<span class="v-name">' + v.name + '</span>' +
          '<span class="v-amt" id="amt-' + v.key + '">$0.00</span>' +
        '</div>' +
        '<div class="tank">' +
          '<div class="tick" style="bottom:66.6%;">$100</div>' +
          '<div class="tick" style="bottom:33.3%;">$50</div>' +
          '<div class="delta-toast" id="toast-' + v.key + '"></div>' +
          '<div class="fluid" id="fluid-' + v.key + '"></div>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function resetState() {
    state = {
      step: 0, // 0=initial, 1=authed, 2=captured, 3=refunded
      balances: { clearing: -150, cash: 150, hold: 0, merch: 0, rev: 0 },
      entries: [
        { tx: 'TX-100', kind: 'CARD_TOPUP', acct: 'card_clearing', delta: -150, committed: true, fresh: false },
        { tx: 'TX-100', kind: 'CARD_TOPUP', acct: 'customer_cash', delta: 150, committed: true, fresh: false }
      ]
    };
    setBanner('Genesis state: Customer wallet funded $150.00 via zero-sum clearing entry.', false);
    syncUI({});
  }

  function fmt(n) {
    var sign = n > 0 ? '+' : (n < 0 ? '-' : '');
    return sign + '$' + Math.abs(n).toFixed(2);
  }

  function setBanner(msg, isCrash) {
    statusBanner.className = 'status-banner' + (isCrash ? ' crash-alert' : '');
    statusBanner.innerHTML = '<span>' + msg + '</span>' +
      '<span style="font-family:ui-monospace,monospace;font-size:11px;">' +
      (isCrash ? 'ATOMIC ROLLBACK' : 'ZERO-SUM OK') + '</span>';
  }

  function syncUI(deltas) {
    VESSEL_META.forEach(function (v) {
      var bal = state.balances[v.key];
      var pct = Math.max(0, Math.min(100, (bal / MAX_TANK) * 100));
      document.getElementById('amt-' + v.key).textContent = '$' + bal.toFixed(2);
      document.getElementById('fluid-' + v.key).style.height = pct + '%';

      var card = document.getElementById('card-' + v.key);
      var toast = document.getElementById('toast-' + v.key);
      var d = deltas[v.key];
      if (d) {
        if (toastTimers[v.key]) clearTimeout(toastTimers[v.key]);
        card.classList.add('pulsing');
        toast.textContent = fmt(d);
        toast.style.background = d > 0 ? 'var(--good-bg)' : 'rgba(245,158,11,0.18)';
        toast.style.color = d > 0 ? 'var(--good)' : '#f59e0b';
        toast.classList.add('show');
        toastTimers[v.key] = setTimeout(function () {
          card.classList.remove('pulsing');
          toast.classList.remove('show');
        }, 1200);
      }
    });

    var sum = 0;
    var committedCount = 0;
    state.entries.forEach(function (e) {
      if (e.committed) {
        sum += e.delta;
        committedCount++;
      }
    });

    sumBadge.textContent = 'Sum of All Entries = $' + Math.abs(sum).toFixed(2);
    entryCount.textContent = committedCount + ' committed entries';

    journalBody.innerHTML = state.entries.map(function (e) {
      var cls = !e.committed ? 'aborted-row' : (e.fresh ? 'new-row' : '');
      var dCls = e.delta >= 0 ? 'pos' : 'neg';
      return '<tr class="' + cls + '">' +
        '<td>' + e.tx + '</td>' +
        '<td>' + e.kind + '</td>' +
        '<td>' + e.acct + '</td>' +
        '<td class="num ' + dCls + '">' + fmt(e.delta) + '</td>' +
        '<td>' + (e.committed ? 'COMMITTED' : 'ROLLED BACK') + '</td>' +
      '</tr>';
    }).join('');

    state.entries.forEach(function (e) { e.fresh = false; });
    journalScroll.scrollTop = journalScroll.scrollHeight;

    btnAuth.disabled = state.step !== 0;
    btnCapture.disabled = state.step !== 1;
    btnRefund.disabled = state.step !== 2;
  }

  btnAuth.addEventListener('click', function () {
    if (state.step !== 0) return;
    state.step = 1;
    state.balances.cash -= 100;
    state.balances.hold += 100;
    state.entries.push(
      { tx: 'TX-101', kind: 'AUTH_HOLD', acct: 'customer_cash', delta: -100, committed: true, fresh: true },
      { tx: 'TX-101', kind: 'AUTH_HOLD', acct: 'escrow_hold', delta: 100, committed: true, fresh: true }
    );
    setBanner('TX-101 committed: $100.00 moved from Available Cash into Frozen Escrow Hold (-100 + 100 = 0).', false);
    syncUI({ cash: -100, hold: 100 });
  });

  btnCapture.addEventListener('click', function () {
    if (state.step !== 1) return;
    state.step = 2;
    state.balances.hold -= 100;
    state.balances.merch += 97;
    state.balances.rev += 3;
    state.entries.push(
      { tx: 'TX-102', kind: 'CAPTURE_SPLIT', acct: 'escrow_hold', delta: -100, committed: true, fresh: true },
      { tx: 'TX-102', kind: 'CAPTURE_SPLIT', acct: 'merchant_payable', delta: 97, committed: true, fresh: true },
      { tx: 'TX-102', kind: 'CAPTURE_SPLIT', acct: 'platform_revenue', delta: 3, committed: true, fresh: true }
    );
    setBanner('TX-102 3-legged split: Escrow Hold drained (-$100) -> Merchant (+$97) + Platform Fee (+$3).', false);
    syncUI({ hold: -100, merch: 97, rev: 3 });
  });

  btnRefund.addEventListener('click', function () {
    if (state.step !== 2) return;
    state.step = 3;
    state.balances.merch -= 20;
    state.balances.cash += 20;
    state.entries.push(
      { tx: 'TX-103', kind: 'PARTIAL_REFUND', acct: 'merchant_payable', delta: -20, committed: true, fresh: true },
      { tx: 'TX-103', kind: 'PARTIAL_REFUND', acct: 'customer_cash', delta: 20, committed: true, fresh: true }
    );
    setBanner('TX-103 appended: TX-102 stays untouched! Reversal counter-entries return $20.00 to Customer Cash.', false);
    syncUI({ merch: -20, cash: 20 });
  });

  btnCrash.addEventListener('click', function () {
    state.entries.push(
      { tx: 'TX-ERR', kind: 'CRASH_MID_TX', acct: 'customer_cash', delta: -50, committed: false, fresh: true }
    );
    setBanner('Process crashed after Leg 1 (-$50)! Single-CTE transaction aborted—zero fluid leaked, naive UPDATE would have lost $50.', true);
    syncUI({});
  });

  btnReset.addEventListener('click', resetState);

  buildVesselsDOM();
  resetState();
})();
</script>
</body>
</html>
```

---

## Canonical Immutable Ledger Schema

Notice how `ACCOUNT` stores metadata and a concurrency `version`, while every cent of movement lives inside `TRANSACTION` and `LEDGER_ENTRY`—stored in integer minor units (`cents` or `micro-dollars`) so IEEE-754 floating-point rounding (`0.1 + 0.2 !== 0.3`) can never corrupt a balance:

```html preview title="Canonical Immutable Ledger Schema"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Canonical Immutable Ledger Schema</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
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
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1000px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 960px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">Data Model · Mental Model</p>
    <h1>Canonical Immutable Ledger Schema</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 496" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-double-entry-ledgers-wallets-poin-0-title 01-double-entry-ledgers-wallets-poin-0-desc">
        <title id="01-double-entry-ledgers-wallets-poin-0-title">Canonical Immutable Ledger Schema</title>
        <desc id="01-double-entry-ledgers-wallets-poin-0-desc">Data Model diagram for Canonical Immutable Ledger Schema illustrating relationships across ACCOUNT, LEDGER_ENTRY, TRANSACTION.</desc>
        <defs>
          <pattern id="01-double-entry-ledgers-wallets-poin-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-double-entry-ledgers-wallets-poin-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-double-entry-ledgers-wallets-poin-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-double-entry-ledgers-wallets-poin-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-double-entry-ledgers-wallets-poin-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-double-entry-ledgers-wallets-poin-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 240,122 H 252 Q 260,122 260,130 V 183 Q 260,191 268,191 H 332" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#01-double-entry-ledgers-wallets-poin-0-arrow)"/>
        <path class="dd-line-muted" d="M 240,306 H 268 Q 276,306 276,298 V 245 Q 276,237 284,237 H 332" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#01-double-entry-ledgers-wallets-poin-0-arrow)"/>
        <rect class="dd-mask" x="264" y="172" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="296" y="181" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RECORDS</text>
        <rect class="dd-mask" x="48" y="48" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="48" y="48" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="48" y1="92" x2="240" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="60" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">ACCOUNT</text>
        <text class="dd-txt-ink" x="60" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid id PK</text>
        <text class="dd-txt-ink" x="60" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string code UK</text>
        <text class="dd-txt-ink" x="60" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string currency</text>
        <text class="dd-txt-ink" x="60" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">bigint cached_balance_minor</text>
        <text class="dd-txt-ink" x="60" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">bigint version</text>
        <rect class="dd-mask" x="332" y="140" width="196" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="332" y="140" width="196" height="148" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="332" y1="184" x2="528" y2="184" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="344" y="155" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="344" y="174" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">LEDGER_ENTRY</text>
        <text class="dd-txt-ink" x="344" y="200" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid id PK</text>
        <text class="dd-txt-ink" x="344" y="218" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid transaction_id FK</text>
        <text class="dd-txt-ink" x="344" y="236" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid account_id FK</text>
        <text class="dd-txt-ink" x="344" y="254" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">bigint signed_amount_minor</text>
        <text class="dd-txt-ink" x="344" y="272" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">bigint running_balance_minor</text>
        <rect class="dd-mask" x="48" y="232" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="48" y="232" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="48" y1="276" x2="240" y2="276" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="247" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="60" y="266" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">TRANSACTION</text>
        <text class="dd-txt-ink" x="60" y="292" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid id PK</text>
        <text class="dd-txt-ink" x="60" y="310" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string idempotency_key UK</text>
        <text class="dd-txt-ink" x="60" y="328" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string kind</text>
        <text class="dd-txt-ink" x="60" y="346" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">timestamp posted_at</text>
        <text class="dd-txt-ink" x="60" y="364" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid reverses_tx_id FK</text>
        <line class="dd-rule" x1="40" y1="444" x2="920" y2="444" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="460" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="470" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="478" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="470" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="478" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## One Primitive, Three Disguises: Where Ledgers Hide

Once you internalize zero-sum accounting, you spot the exact same two-phase **Hold-and-Capture** pattern wearing non-financial costumes across your stack:

<cards cols="3">
  <card title="Marketplace Escrow & Payouts" icon="shield" badge="Money">

  Never pay the seller at checkout click. Move buyer funds into an **Escrow Hold** account, then split into **Seller Payable** and **Take-Rate Fee** upon delivery confirmation.

  </card>
  <card title="Flash-Sale SKU Inventory" icon="cpu" badge="Atoms">

  Physical units are fungible value. Placing an item in a cart moves `-1` from `SKU_AVAILABLE` to `SKU_RESERVED_TTL`; payment captures to `SKU_SOLD`, or TTL expiry unwinds it.

  </card>
  <card title="Metered AI Token Quotas" icon="sparkles" badge="Compute">

  Before streaming an LLM response, place a hold for `max_tokens` against the org's prepaid credit account, then settle actual prompt plus completion micro-cents at `[DONE]`.

  </card>
</cards>

---

## Four Non-Negotiable Rules of Production Ledgers

<steps>
  <step title="Never Mutate or Delete a Posted Entry">

  Corrections, chargebacks, and partial refunds are **new compensating transactions** pointing via `reverses_tx_id` to the original `TRANSACTION`. Your audit trail remains cryptographically linear.

  </step>
  <step title="Separate Available Balance from Pending Holds">

  Reserve capacity with an explicit `HOLD` account before calling slow external networks. Otherwise ten concurrent requests will read the same `$100` balance and spend `$1,000`.

  </step>
  <step title="Enforce Deterministic Lock Ordering on Hot Accounts">

  When a transaction touches multiple accounts, lock `account_id` rows in sorted lexicographical order (`ORDER BY account_id FOR UPDATE`) so concurrent bidirectional transfers can never deadlock.

  </step>
  <step title="Amortize Hot Platform Accounts via Sharded Buckets">

  If every checkout credits a single `platform_revenue` row, row-level lock contention will grind throughput to a halt. Shard internal revenue into `platform_revenue_00..63` and sum across shards at read time.

  </step>
</steps>

> [!TIP]
> **Next Mental Model**: An atomic ledger guarantees zero-sum truth inside *one* database—but how do you coordinate a ledger hold, a warehouse reservation, and a Stripe API call across separate services when networks drop packets? Continue to **[Workflows, Sagas, Outbox & Webhook Idempotency](./02-WORKFLOWS-SAGAS-OUTBOX-AND-WEBHOOK-IDEMPOTENCY.md)** or return to the **[Six Irreducible Bricks Overview](./00-README.md)**.
