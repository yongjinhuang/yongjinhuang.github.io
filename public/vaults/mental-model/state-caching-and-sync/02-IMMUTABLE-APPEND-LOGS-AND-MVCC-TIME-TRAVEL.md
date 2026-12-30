# State Is the Integral of Events: Logs, WAL, Git & MVCC Snapshots

> [!IMPORTANT] Mental Model Thesis
> **Mutable state is merely a cached checkpoint of an immutable event stream: $\text{State}(t) = \text{fold}(\text{Log}[0..t])$.** Peel back the domain jargon and PostgreSQL's Write-Ahead Log, Git's commit DAG, Kafka streams, and Redux reducers are **isomorphic** engines built on the same time-travel primitive.

---

## 1. Destructive Overwrite Amnesia vs. Append-Only Calculus

In-place mutation (`UPDATE accounts SET balance = 630`) suffers from structural amnesia: overwriting bytes in place destroys the causal history of *how* you arrived there and forces concurrent readers and writers to contend for locks—or witness torn, half-committed state.

Calculus gives us a cleaner duality: **events are the derivative ($\Delta s$); current state is the definite integral ($\int_0^t \Delta s$)**. Recording facts in an immutable, append-only log unlocks three superpowers under the hood:
- **Deterministic time-travel & auditability**: Replaying `Log[0..k]` reproduces the exact bit-for-bit state at transaction `k` to diagnose any production bug.
- **Lock-free Multi-Version Concurrency Control (MVCC)**: Readers pin a single integer (`snapshot_tx = 4`) and read a frozen historical view while writers append new events (`tx = 9, 10...`) at full disk throughput without blocking a single query.
- **Idempotent crash recovery**: Replicas and crashed nodes simply replay WAL segments forward from their last durable offset (`LSN`).

<tabs>
<tab title="Surface Syntax Illusion (Destructive Overwrite)">

```sql
-- Overwrites bytes in place? No! Even SQL engines fake this under the hood:
-- Naive in-place mental model destroys history & blocks concurrent readers
BEGIN;
UPDATE ledger SET balance = balance - 120 WHERE acct_id = 'A1';
COMMIT; -- Previous balance (750) is gone forever if overwritten in place!
```

</tab>
<tab title="Underlying Invariant Reality (Immutable Fold + MVCC)">

```ts
// Append-only truth: writers only append; readers fold up to their snapshot tx
type Event = { readonly tx: number; readonly delta: number; readonly tag: string };

const stateAt = (log: readonly Event[], snapshotTx: number) =>
  log
    .filter((e) => e.tx <= snapshotTx) // MVCC visibility horizon (xmin <= tx)
    .reduce((acc, e) => ({ balance: acc.balance + e.delta, rev: e.tx }), { balance: 0, rev: 0 });
```

</tab>
</tabs>

---

## 2. Live Lab: Unified Append-Only Log & MVCC Snapshot Time-Scrubber

Drag the **Snapshot Scrubber (`tx_id`)** or click any cell on the tape (`e1..e8`), switch lenses across **PostgreSQL MVCC**, **Git Commit DAG**, and **Event Sourcing Fold**, then click **`+ Append Concurrent Write`** while your reader stays pinned at an earlier `tx_id` to see zero-lock snapshot isolation in action.

```html preview title="Unified Append-Only Log & MVCC Snapshot Time-Scrubber"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root {
    --bg-card: #f8fafc;
    --bg-panel: #ffffff;
    --bg-subtle: #f1f5f9;
    --fg-main: #0f172a;
    --fg-muted: #64748b;
    --border: rgba(15, 23, 42, 0.12);
    --emerald: #10b981;
    --emerald-soft: rgba(16, 185, 129, 0.13);
    --cyan: #0ea5e9;
    --cyan-soft: rgba(14, 165, 233, 0.13);
    --amber: #f59e0b;
    --amber-soft: rgba(245, 158, 11, 0.14);
    --violet: #8b5cf6;
    --violet-soft: rgba(139, 92, 246, 0.14);
    --rose: #f43f5e;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-card: #0c111b;
      --bg-panel: #131b2a;
      --bg-subtle: #1b2538;
      --fg-main: #e2e8f0;
      --fg-muted: #94a3b8;
      --border: rgba(255, 255, 255, 0.11);
      --emerald-soft: rgba(16, 185, 129, 0.17);
      --cyan-soft: rgba(14, 165, 233, 0.17);
      --amber-soft: rgba(245, 158, 11, 0.18);
      --violet-soft: rgba(139, 92, 246, 0.18);
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-card: #0c111b;
    --bg-panel: #131b2a;
    --bg-subtle: #1b2538;
    --fg-main: #e2e8f0;
    --fg-muted: #94a3b8;
    --border: rgba(255, 255, 255, 0.11);
    --emerald-soft: rgba(16, 185, 129, 0.17);
    --cyan-soft: rgba(14, 165, 233, 0.17);
    --amber-soft: rgba(245, 158, 11, 0.18);
    --violet-soft: rgba(139, 92, 246, 0.18);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    background: transparent;
    color: var(--fg-main);
    padding: 6px;
  }
  .mono { font-family: ui-monospace, "JetBrains Mono", monospace; }
  .shell {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 11px;
  }
  .top-bar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }
  .lens-group, .act-group { display: flex; flex-wrap: wrap; gap: 6px; }
  button {
    font: inherit;
    font-size: 11.5px;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--bg-panel);
    color: var(--fg-main);
    cursor: pointer;
    transition: all 0.15s ease;
  }
  button:hover { border-color: var(--cyan); }
  button.active-lens { background: var(--violet-soft); border-color: var(--violet); color: var(--violet); }
  button.btn-write { background: var(--emerald-soft); border-color: var(--emerald); color: var(--emerald); }

  /* Event Tape */
  .tape-panel {
    background: var(--bg-panel);
    border: 1px solid var(--border);
    border-radius: 11px;
    padding: 11px 12px;
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  .tape-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(74px, 1fr));
    gap: 6px;
  }
  .ev-cell {
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 6px 6px;
    cursor: pointer;
    transition: all 0.18s ease;
    text-align: left;
    position: relative;
  }
  .ev-vis { background: var(--cyan-soft); border-color: rgba(14, 165, 233, 0.5); }
  .ev-cur { background: var(--emerald-soft); border: 2px solid var(--emerald); transform: translateY(-2px); }
  .ev-fut { background: var(--bg-subtle); opacity: 0.45; border-style: dashed; }
  .ev-new { animation: popIn 0.35s ease; }
  @keyframes popIn {
    0% { transform: scale(0.86); opacity: 0.2; }
    100% { transform: scale(1); opacity: 1; }
  }
  .ev-id { font-size: 10px; font-weight: 800; color: var(--cyan); display: flex; justify-content: space-between; }
  .ev-cur .ev-id { color: var(--emerald); }
  .ev-op { font-size: 10.5px; font-weight: 700; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ev-delta { font-size: 10px; color: var(--fg-muted); margin-top: 1px; }

  .scrubber-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding-top: 4px;
  }
  .scrubber-row input[type="range"] {
    flex: 1;
    accent-color: #10b981;
    cursor: pointer;
  }

  /* Dual Inspectors */
  .dual {
    display: grid;
    grid-template-columns: 1.25fr 0.95fr;
    gap: 11px;
  }
  @media (max-width: 680px) { .dual { grid-template-columns: 1fr; } }
  .card {
    background: var(--bg-panel);
    border: 1px solid var(--border);
    border-radius: 11px;
    padding: 11px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .card-reader { border-top: 3px solid var(--emerald); }
  .card-writer { border-top: 3px solid var(--amber); }
  .card-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
  .card-title { font-size: 12px; font-weight: 700; }
  .pill { font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 999px; }
  .pill-green { background: var(--emerald-soft); color: var(--emerald); }
  .pill-amber { background: var(--amber-soft); color: var(--amber); }
  .tuple-list { display: flex; flex-direction: column; gap: 4px; font-size: 11px; }
  .tuple-row {
    display: flex;
    justify-content: space-between;
    padding: 4px 8px;
    border-radius: 6px;
    background: var(--bg-subtle);
    border: 1px solid var(--border);
  }
  .tuple-live { background: var(--emerald-soft); border-color: var(--emerald); font-weight: 700; }
  .tuple-dead { opacity: 0.55; text-decoration: line-through; }
  .tuple-fut { opacity: 0.45; border-style: dashed; }
  .state-summary {
    background: var(--bg-subtle);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 8px 10px;
    font-size: 11.5px;
    line-height: 1.5;
  }
</style>
</head>
<body>
<div class="shell">
  <div class="top-bar">
    <div class="lens-group" id="lensTabs"></div>
    <div class="act-group">
      <button type="button" class="btn-write" id="btnAppend">+ Append Concurrent Write</button>
      <button type="button" id="btnReset">Reset Tape (e1..e8)</button>
    </div>
  </div>

  <div class="tape-panel">
    <div class="card-head">
      <span style="font-size:11.5px;font-weight:700" id="tapeHeader">Immutable Append-Only Log</span>
      <span class="mono" style="font-size:11px;color:var(--fg-muted)" id="horizonMeta"></span>
    </div>
    <div class="tape-grid" id="tapeGrid"></div>
    <div class="scrubber-row">
      <span class="mono" style="font-size:11.5px;font-weight:700;color:var(--emerald)" id="scrubLabel">Snapshot tx = 5</span>
      <input type="range" id="txSlider" min="1" max="8" value="5" step="1" aria-label="Snapshot transaction scrubber">
      <span class="mono" style="font-size:11px;color:var(--amber)" id="tipLabel">Writer Tip = 8</span>
    </div>
  </div>

  <div class="dual">
    <div class="card card-reader">
      <div class="card-head">
        <span class="card-title" id="readerTitle">Frozen Reader Snapshot</span>
        <span class="pill pill-green">ZERO LOCKS HELD</span>
      </div>
      <div class="state-summary mono" id="readerSummary"></div>
      <div class="tuple-list mono" id="lensDetail"></div>
    </div>

    <div class="card card-writer">
      <div class="card-head">
        <span class="card-title" id="writerTitle">Concurrent Writer Tip (Latest)</span>
        <span class="pill pill-amber" id="isolationBadge">ISOLATED</span>
      </div>
      <div class="state-summary mono" id="writerSummary"></div>
      <div class="state-summary" style="font-size:11.5px;color:var(--fg-muted)" id="insightBox"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var LENSES = [
    { id: 'mvcc', label: 'PostgreSQL WAL + MVCC' },
    { id: 'git', label: 'Git Commit DAG + HEAD' },
    { id: 'redux', label: 'Event Sourcing / Redux Fold' }
  ];

  var SEED = [
    { tx: 1, op: 'OpenAcct', delta: 500, tier: 'Std', sha: 'a1f9c0' },
    { tx: 2, op: 'Deposit', delta: 250, tier: 'Std', sha: 'b4e812' },
    { tx: 3, op: 'AuthHold', delta: -120, tier: 'Std', sha: 'c79d04' },
    { tx: 4, op: 'SetVIP', delta: 0, tier: 'VIP', sha: 'd03a55' },
    { tx: 5, op: 'Refund', delta: 40, tier: 'VIP', sha: 'e82b19' },
    { tx: 6, op: 'WireOut', delta: -200, tier: 'VIP', sha: 'f19c77' },
    { tx: 7, op: 'FeeRebate', delta: 15, tier: 'VIP', sha: '74a0e1' },
    { tx: 8, op: 'PayrollIn', delta: 400, tier: 'Pro', sha: '9b2d88' }
  ];

  var EXTRA_WRITES = [
    { op: 'FlashBonus', delta: 90, tier: 'Pro', sha: 'aa41f0' },
    { op: 'CardSwipe', delta: -65, tier: 'Pro', sha: 'bb82c3' },
    { op: 'YieldDiv', delta: 30, tier: 'Elite', sha: 'cc95d9' }
  ];

  var events = [];
  var snapshotTx = 5;
  var activeLens = 'mvcc';
  var newestTx = -1;

  function reset() {
    events = SEED.map(function(e) { return Object.assign({}, e); });
    snapshotTx = 5;
    newestTx = -1;
    var slider = document.getElementById('txSlider');
    slider.max = String(events.length);
    slider.value = String(snapshotTx);
    render();
  }

  function foldUpTo(targetTx) {
    var bal = 0;
    var tier = 'None';
    var applied = 0;
    for (var i = 0; i < events.length; i++) {
      if (events[i].tx <= targetTx) {
        bal += events[i].delta;
        tier = events[i].tier;
        applied++;
      }
    }
    return { balance: bal, tier: tier, count: applied, event: events[targetTx - 1] };
  }

  document.getElementById('txSlider').oninput = function(e) {
    snapshotTx = Number(e.target.value);
    newestTx = -1;
    render();
  };

  document.getElementById('btnAppend').onclick = function() {
    if (events.length >= 11) return;
    var tpl = EXTRA_WRITES[(events.length - 8) % EXTRA_WRITES.length];
    var nextTx = events.length + 1;
    events.push({
      tx: nextTx,
      op: tpl.op,
      delta: tpl.delta,
      tier: tpl.tier,
      sha: tpl.sha
    });
    newestTx = nextTx;
    document.getElementById('txSlider').max = String(events.length);
    render();
  };

  document.getElementById('btnReset').onclick = reset;

  function render() {
    // Lens tabs
    var tabs = document.getElementById('lensTabs');
    tabs.innerHTML = '';
    LENSES.forEach(function(l) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = l.label;
      if (l.id === activeLens) b.className = 'active-lens';
      b.onclick = function() { activeLens = l.id; render(); };
      tabs.appendChild(b);
    });

    var maxTx = events.length;
    document.getElementById('scrubLabel').textContent =
      activeLens === 'mvcc' ? 'Reader xid = ' + snapshotTx
      : activeLens === 'git' ? 'Checkout = ' + events[snapshotTx - 1].sha
      : 'Fold Cursor = e' + snapshotTx;
    document.getElementById('tipLabel').textContent =
      activeLens === 'mvcc' ? 'WAL LSN Tip = ' + maxTx
      : activeLens === 'git' ? 'main HEAD = ' + events[maxTx - 1].sha
      : 'Stream Tip = e' + maxTx;

    document.getElementById('tapeHeader').textContent =
      activeLens === 'mvcc' ? 'PostgreSQL Write-Ahead Log (WAL Segments)'
      : activeLens === 'git' ? 'Git Immutable Commit Graph (Content-Addressed Blobs)'
      : 'Event Sourcing Append Log (Immutable Domain Facts)';
    document.getElementById('horizonMeta').textContent =
      'Visible: 1..' + snapshotTx + ' | Future Masked: ' + (maxTx - snapshotTx);

    // Event Tape cells
    var grid = document.getElementById('tapeGrid');
    grid.innerHTML = '';
    events.forEach(function(ev) {
      var cell = document.createElement('button');
      cell.type = 'button';
      var cls = 'ev-cell ';
      if (ev.tx === snapshotTx) cls += 'ev-cur';
      else if (ev.tx < snapshotTx) cls += 'ev-vis';
      else cls += 'ev-fut';
      if (ev.tx === newestTx) cls += ' ev-new';
      cell.className = cls;

      var idTag = activeLens === 'git' ? ev.sha.slice(0, 5) : (activeLens === 'mvcc' ? 'xid:' + ev.tx : 'e' + ev.tx);
      var sign = ev.delta >= 0 ? '+' + ev.delta : String(ev.delta);
      cell.innerHTML =
        '<div class="ev-id mono"><span>' + idTag + '</span><span>' + (ev.tx <= snapshotTx ? 'VIS' : 'FUT') + '</span></div>' +
        '<div class="ev-op">' + ev.op + '</div>' +
        '<div class="ev-delta mono">' + sign + ' (' + ev.tier + ')</div>';
      cell.onclick = function() {
        snapshotTx = ev.tx;
        document.getElementById('txSlider').value = String(snapshotTx);
        newestTx = -1;
        render();
      };
      grid.appendChild(cell);
    });

    var rState = foldUpTo(snapshotTx);
    var wState = foldUpTo(maxTx);
    var lag = maxTx - snapshotTx;

    document.getElementById('readerSummary').innerHTML =
      '<div><strong>State(t=' + snapshotTx + ') = fold(Log[1..' + snapshotTx + '])</strong></div>' +
      '<div>balance: <strong style="color:var(--emerald)">$' + rState.balance + '</strong> &nbsp;|&nbsp; tier: <strong>' + rState.tier + '</strong></div>';

    // Lens-specific detail rows (show window of 4 versions around snapshotTx)
    var detail = document.getElementById('lensDetail');
    detail.innerHTML = '';
    var startIdx = Math.max(0, Math.min(events.length - 4, snapshotTx - 2));
    var slice = events.slice(startIdx, startIdx + 4);

    slice.forEach(function(ev) {
      var st = foldUpTo(ev.tx);
      var xmax = ev.tx < maxTx ? String(ev.tx + 1) : '∞';
      var isLive = ev.tx === snapshotTx;
      var isDead = ev.tx < snapshotTx;
      var row = document.createElement('div');
      row.className = 'tuple-row ' + (isLive ? 'tuple-live' : isDead ? 'tuple-dead' : 'tuple-fut');

      if (activeLens === 'mvcc') {
        row.innerHTML =
          '<span>Tuple v' + ev.tx + ' [xmin:' + ev.tx + ', xmax:' + xmax + ')</span>' +
          '<span>$' + st.balance + ' · ' + (isLive ? 'VISIBLE' : isDead ? 'SUPERSEDED' : 'xmin > xid') + '</span>';
      } else if (activeLens === 'git') {
        var parent = ev.tx > 1 ? events[ev.tx - 2].sha : 'root';
        row.innerHTML =
          '<span>commit ' + ev.sha + ' <- ' + parent + '</span>' +
          '<span>tree:{$' + st.balance + '} ' + (isLive ? '<= HEAD' : '') + '</span>';
      } else {
        row.innerHTML =
          '<span>reduce(S' + (ev.tx - 1) + ', ' + ev.op + ')</span>' +
          '<span>=> { bal: $' + st.balance + ', tier: "' + st.tier + '" }</span>';
      }
      detail.appendChild(row);
    });

    document.getElementById('isolationBadge').textContent =
      lag > 0 ? '+' + lag + ' UNSEEN WRITES' : 'AT HEAD TIP';
    document.getElementById('writerSummary').innerHTML =
      '<div><strong>Latest Tip (t=' + maxTx + ')</strong></div>' +
      '<div>balance: <strong style="color:var(--amber)">$' + wState.balance + '</strong> &nbsp;|&nbsp; tier: <strong>' + wState.tier + '</strong></div>' +
      '<div>lastWrite: ' + wState.event.op + ' (tx=' + maxTx + ')</div>';

    document.getElementById('insightBox').innerHTML = lag > 0
      ? '<strong>Snapshot Isolation Active:</strong> Writer appended <strong>' + lag + ' newer event(s)</strong> (tip=$' + wState.balance + '), yet the reader pinned at <code>t=' + snapshotTx + '</code> still sees <strong>$' + rState.balance + '</strong> with zero mutex contention.'
      : '<strong>Caught Up to Tip:</strong> Drag the green slider left, then click <em>+ Append Concurrent Write</em> to prove writers never block historical readers.';
  }

  reset();
})();
</script>
</body>
</html>
```

---

## 3. Physical MVCC Blueprint: Tuple Version Chains & Visibility Horizon

How does PostgreSQL update a row without overwriting bytes read by an in-flight `SELECT`? Every `UPDATE` marks `xmax` on the old tuple and appends a brand-new physical tuple version (`xmin = new_xid`). Each reader checks a single pure inequality—$\text{xmin} \le \text{tx}_{\text{snap}} < \text{xmax}$:

```html preview title="Physical MVCC Tuple Version Chains & Visibility Horizon"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Physical MVCC Tuple Version Chains &amp; Visibility Horizon</title>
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
    <p class="eyebrow">MVCC STORAGE · SNAPSHOT ISOLATION</p>
    <h1>Physical MVCC Tuple Version Chains &amp; Visibility Horizon</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 384" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="mvcc-tuple-chain-title mvcc-tuple-chain-desc">
        <title id="mvcc-tuple-chain-title">Physical MVCC Tuple Version Chains &amp; Visibility Horizon</title>
        <desc id="mvcc-tuple-chain-desc">Three physical tuple versions linked by ctid updates showing reader xid=5 snapshot visibility and the VACUUM reclaim horizon. Key terms: predates.</desc>
        <defs>
          <pattern id="mvcc-tuple-chain-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="mvcc-tuple-chain-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="mvcc-tuple-chain-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="mvcc-tuple-chain-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="mvcc-tuple-chain-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#mvcc-tuple-chain-dots)" opacity="0.55"/>
<rect class="dd-zone" x="24" y="20" width="912" height="164" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <rect class="dd-mask" x="36" y="14" width="196" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="42" y="23" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.14em" fill="#5a6580">HEAP TUPLE VERSION CHAIN</text>
        <g data-motion-item data-step="1" aria-label="Step 1: Tuple v1 committed and superseded at xid 4">
        <rect class="dd-mask" x="48" y="56" width="232" height="104" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-optional" x="48" y="56" width="232" height="104" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1.3" stroke-dasharray="4,3"/>
        <rect class="dd-tag-soft" x="60" y="66" width="40" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="80.0" y="76" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#5a6580">DEAD</text>
        <text class="dd-txt-ink" x="60" y="100" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Tuple v1 · Vacuumable</text>
        <text class="dd-txt-ink" x="60" y="124" font-family="'Geist Mono', ui-monospace, monospace" font-size="13" font-weight="600" fill="#2d3142">balance = $500</text>
        <text class="dd-txt-muted" x="60" y="144" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">[xmin: 1, xmax: 4)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: UPDATE at xid 4 appends Tuple v2 visible to reader xid 5">
        <line class="dd-line-muted" x1="280" y1="108" x2="364" y2="108" stroke="#4f5d75" stroke-width="1.4" marker-end="url(#mvcc-tuple-chain-arrow)"/>
        <rect class="dd-mask" x="292" y="88" width="60" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="322" y="97" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">XID = 4</text>
        <rect class="dd-mask" x="364" y="56" width="232" height="104" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="364" y="56" width="232" height="104" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.3"/>
        <rect class="dd-tag-focal" x="376" y="66" width="56" height="14" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="404.0" y="76" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#bf4520">VISIBLE</text>
        <text class="dd-txt-ink" x="376" y="100" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Tuple v2 · Reader xid=5</text>
        <text class="dd-txt-accent" x="376" y="124" font-family="'Geist Mono', ui-monospace, monospace" font-size="13" font-weight="600" fill="#bf4520">balance = $670</text>
        <text class="dd-txt-muted" x="376" y="144" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">[xmin: 4, xmax: 7) · 4 ≤ 5 &lt; 7</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: UPDATE at xid 7 appends Tuple v3 at the live writer tail">
        <line class="dd-line-accent" x1="596" y1="108" x2="680" y2="108" stroke="#bf4520" stroke-width="1.4" marker-end="url(#mvcc-tuple-chain-arrow-accent)"/>
        <rect class="dd-mask" x="608" y="88" width="60" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="638" y="97" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#bf4520">XID = 7</text>
        <rect class="dd-mask" x="680" y="56" width="232" height="104" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="680" y="56" width="232" height="104" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.3"/>
        <rect class="dd-tag-muted" x="692" y="66" width="62" height="14" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="723.0" y="76" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#4f5d75">LIVE TIP</text>
        <text class="dd-txt-ink" x="692" y="100" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Tuple v3 · Writer Tip</text>
        <text class="dd-txt-ink" x="692" y="124" font-family="'Geist Mono', ui-monospace, monospace" font-size="13" font-weight="600" fill="#2d3142">balance = $885</text>
        <text class="dd-txt-muted" x="692" y="144" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">[xmin: 7, xmax: ∞) · Future</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: VACUUM horizon at oldest active xid 5 reclaims v1">
        <line class="dd-line-accent" x1="320" y1="196" x2="320" y2="308" stroke="#bf4520" stroke-width="1.2" stroke-dasharray="4,3"/>
        <rect class="dd-mask" x="48" y="212" width="252" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-external" x="48" y="212" width="252" height="76" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1.1"/>
        <rect class="dd-tag-soft" x="60" y="222" width="50" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="85.0" y="232" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#5a6580">VACUUM</text>
        <text class="dd-txt-ink" x="60" y="254" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Safe to Reclaim v1</text>
        <text class="dd-txt-muted" x="60" y="272" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">xmax 4 &lt; oldest active xid 5</text>
        <rect class="dd-mask" x="340" y="212" width="572" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="340" y="212" width="572" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.1"/>
        <rect class="dd-tag-ink" x="352" y="222" width="56" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="380.0" y="232" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#2d3142">HORIZON</text>
        <text class="dd-txt-ink" x="352" y="254" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Visibility Horizon · oldest active xid = 5</text>
        <text class="dd-txt-muted" x="352" y="272" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">Readers check xmin ≤ tx_snap &lt; xmax · Writers append lock-free at tail</text>
        </g>
        <line class="dd-rule" x1="24" y1="336" x2="936" y2="336" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="24" y="360" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" letter-spacing="0.14em" fill="#5a6580">LEGEND</text>
        <rect class="dd-box-optional" x="104" y="350" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="124" y="359" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Dead / vacuumable</text>
        <rect class="dd-box-focal" x="308" y="350" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="328" y="359" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Snapshot visible (xid=5)</text>
        <rect class="dd-box-store" x="512" y="350" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="532" y="359" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Live writer tip</text>
        <rect class="dd-box-backend" x="716" y="350" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="736" y="359" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Visibility rule</text>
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

---

## 4. Branching Timelines: Immutable DAGs & Snapshot Tags

Because historical commits are never mutated, branching a timeline—whether for a Git feature, a database point-in-time clone (Neon / Aurora zero-copy branching), or a speculative UI simulation—costs a **single 40-byte pointer**, not a deep copy:

```html preview title="Branching Timelines: Immutable DAGs & Snapshot Tags"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Branching Timelines: Immutable DAGs &amp; Snapshot Tags</title>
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
      max-width: 1280px;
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
    svg { width: 100%; min-width: 1280px; display: block; }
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
    <p class="eyebrow">Git Graph · Mental Model</p>
    <h1>Branching Timelines: Immutable DAGs &amp; Snapshot Tags</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-immutable-append-logs-and-mvcc-ti-0-title 02-immutable-append-logs-and-mvcc-ti-0-desc">
        <title id="02-immutable-append-logs-and-mvcc-ti-0-title">Branching Timelines: Immutable DAGs &amp; Snapshot Tags</title>
        <desc id="02-immutable-append-logs-and-mvcc-ti-0-desc">Git Graph diagram for 4. Branching Timelines: Immutable DAGs &amp; Snapshot Tags illustrating relationships across genesis, e2-deposit-250, e3-hold-120, reader-xid-4 and 6 related components.</desc>
        <defs>
          <pattern id="02-immutable-append-logs-and-mvcc-ti-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-immutable-append-logs-and-mvcc-ti-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-immutable-append-logs-and-mvcc-ti-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-immutable-append-logs-and-mvcc-ti-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-immutable-append-logs-and-mvcc-ti-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-immutable-append-logs-and-mvcc-ti-0-dots)" opacity="0.55"/>
        <text class="dd-txt-muted" x="64" y="144" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">main</text>
        <line class="dd-line-soft" x1="260" y1="140" x2="1196" y2="140" stroke="#bfc0c0" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="64" y="256" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">what-if-sim</text>
        <line class="dd-line-soft" x1="676" y1="252" x2="780" y2="252" stroke="#bfc0c0" stroke-width="1.2"/>
        <path class="dd-line-muted" d="M 260,140 H 364" fill="none" stroke="#4f5d75" stroke-width="1.4"/>
        <path class="dd-line-muted" d="M 364,140 H 468" fill="none" stroke="#4f5d75" stroke-width="1.4"/>
        <path class="dd-line-muted" d="M 468,140 H 572" fill="none" stroke="#4f5d75" stroke-width="1.4"/>
        <path class="dd-line-muted" d="M 572,140 V 252 H 676" fill="none" stroke="#4f5d75" stroke-width="1.4"/>
        <path class="dd-line-muted" d="M 676,252 H 780" fill="none" stroke="#4f5d75" stroke-width="1.4"/>
        <path class="dd-line-muted" d="M 572,140 H 884" fill="none" stroke="#4f5d75" stroke-width="1.4"/>
        <path class="dd-line-muted" d="M 884,140 H 988" fill="none" stroke="#4f5d75" stroke-width="1.4"/>
        <path class="dd-line-muted" d="M 988,140 H 1092" fill="none" stroke="#4f5d75" stroke-width="1.4"/>
        <path class="dd-line-muted" d="M 1092,140 H 1196" fill="none" stroke="#4f5d75" stroke-width="1.4"/>
        <circle class="dd-txt-accent" cx="260" cy="140" r="7" fill="#bf4520"/>
        <rect class="dd-mask" x="234" y="106" width="52" height="18" rx="3" fill="#f5f5f5" stroke="#bf4520" stroke-width="0.9"/>
        <text class="dd-txt-accent" x="260" y="118" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">genesis</text>
        <circle class="dd-filled-dia" cx="364" cy="140" r="7" fill="#2d3142"/>
        <circle class="dd-filled-dia" cx="468" cy="140" r="7" fill="#2d3142"/>
        <circle class="dd-txt-accent" cx="572" cy="140" r="7" fill="#bf4520"/>
        <rect class="dd-mask" x="534" y="106" width="76" height="18" rx="3" fill="#f5f5f5" stroke="#bf4520" stroke-width="0.9"/>
        <text class="dd-txt-accent" x="572" y="118" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">reader-xid-4</text>
        <circle class="dd-filled-dia" cx="676" cy="252" r="7" fill="#2d3142"/>
        <circle class="dd-filled-dia" cx="780" cy="252" r="7" fill="#2d3142"/>
        <circle class="dd-filled-dia" cx="884" cy="140" r="7" fill="#2d3142"/>
        <circle class="dd-filled-dia" cx="988" cy="140" r="7" fill="#2d3142"/>
        <rect class="dd-mask" x="948" y="106" width="80" height="18" rx="3" fill="#f5f5f5" stroke="#2d3142" stroke-width="0.9"/>
        <text class="dd-txt-ink" x="988" y="118" fill="#2d3142" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">checkpoint-v6</text>
        <circle class="dd-filled-dia" cx="1092" cy="140" r="7" fill="#2d3142"/>
        <circle class="dd-filled-dia" cx="1196" cy="140" r="7" fill="#2d3142"/>
        <rect class="dd-mask" x="1168" y="106" width="56" height="18" rx="3" fill="#f5f5f5" stroke="#2d3142" stroke-width="0.9"/>
        <text class="dd-txt-ink" x="1196" y="118" fill="#2d3142" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">HEAD-LSN</text>
        <line class="dd-rule" x1="64" y1="496" x2="1216" y2="496" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="64" y="514" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND · TIME FLOWS LEFT TO RIGHT</text>
        <circle class="dd-filled-dia" cx="72" cy="532" r="5" fill="#2d3142"/>
        <text class="dd-txt-muted" x="84" y="536" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Commit</text>
        <circle class="dd-txt-accent" cx="164" cy="532" r="5" fill="#bf4520"/>
        <text class="dd-txt-muted" x="176" y="536" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Tagged / release focal</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## 5. The 4-Way Cross-Stack Isomorphism Matrix

Learn the mental model once and you can debug four seemingly unrelated tools on first principles:

| Invariant Role | PostgreSQL (WAL + MVCC) | Git Internals | Kafka / Event Sourcing | Redux / Zustand Time-Travel |
| :--- | :--- | :--- | :--- | :--- |
| **Immutable Atom** | WAL Record (`LSN`) | Commit + Tree (`SHA`) | Partition Record (`offset`) | Dispatched `Action` object |
| **Pure Fold ($\int$)** | Heap Page + Tuple Replay | Working Tree Checkout | Materialized View Projector | `reducer(state, action)` |
| **Mutable Pointer** | `pg_control` Latest `LSN` | `refs/heads/main` (`HEAD`) | Consumer Group `offset` | Active Timeline Cursor |
| **Reader Isolation** | `Transaction Snapshot (xid)` | Detached `git checkout <sha>` | Independent Consumer Offset | Pinned State Snapshot |
| **Amortized Cleanup** | Checkpoint + `VACUUM` | `git gc` Packfiles | Log Compaction + Snapshots | Truncating Old Action History |

<accordion title="Why Don't Append-Only Systems Run Out of Disk or Replay Forever?">

Folding ten million events from `t = 0` on every boot would make startup grind to a halt. Every production log amortizes replay cost with **periodic checkpoints + compaction**:

1. **Snapshot Checkpoints**: Persist materialized `State(t = 10_000)` to disk, so crash recovery only replays the short tail `Log[10_001 .. latest]`.
2. **Key Compaction / `VACUUM`**: Once no active reader holds a snapshot older than `tx = 10_000`, superseded tuple versions (`xmax <= 10_000`) or overwritten Kafka keys are garbage-collected without breaking determinism.

</accordion>

> [!TIP] Connecting the Entire Folder
> Notice how each chapter builds on the previous invariant:
> 1. **[Normalized Truth & Derived Projections](./00-README.md)**: Never duplicate mutable state; compute views purely from one canonical root.
> 2. **[Server Cache & SWR Leases](./01-SERVER-CACHE-VS-CLIENT-STATE-STALE-WHILE-REVALIDATE.md)**: Remote reads are borrowed snapshots of the server's latest fold—govern them with `staleTime` and optimistic rollback slots.
> 3. **Immutable Logs & MVCC (Here)**: Even the canonical root itself is just $\text{fold}(\text{Log}[0..t])$, letting readers and writers run concurrently without stepping on each other.
> 4. **[Local-First Sync & CRDT Convergence](./03-LOCAL-FIRST-OPTIMISTIC-UI-AND-CRDT-CONVERGENCE.md)**: What happens when *two* offline logs append concurrently? Make operations commute so divergent branches merge without conflict.
