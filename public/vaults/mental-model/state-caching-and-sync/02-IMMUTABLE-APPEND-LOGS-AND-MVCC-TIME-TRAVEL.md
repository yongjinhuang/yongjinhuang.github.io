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

<figure>
<svg viewBox="0 0 760 198" width="100%" height="198" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="mvccArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <polygon points="0,1 10,5 0,9" fill="#0ea5e9" />
    </marker>
  </defs>
  <rect x="18" y="42" width="210" height="86" rx="10" fill="rgba(148,163,184,0.10)" stroke="#94a3b8" stroke-width="1.4" />
  <text x="123" y="65" text-anchor="middle" font-size="12" font-weight="700" fill="#94a3b8">Tuple v1 (Dead / Vacuumable)</text>
  <text x="123" y="88" text-anchor="middle" font-size="12" font-weight="600" fill="currentColor">balance = $500</text>
  <text x="123" y="111" text-anchor="middle" font-size="11" fill="#94a3b8">[xmin: 1, xmax: 4)</text>
  <line x1="232" y1="85" x2="268" y2="85" stroke="#0ea5e9" stroke-width="1.8" marker-end="url(#mvccArr)" />
  <rect x="275" y="34" width="216" height="102" rx="10" fill="rgba(16,185,129,0.13)" stroke="#10b981" stroke-width="2" />
  <text x="383" y="58" text-anchor="middle" font-size="12" font-weight="700" fill="#10b981">Tuple v2 (Reader xid=5 Sees)</text>
  <text x="383" y="84" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">balance = $670</text>
  <text x="383" y="108" text-anchor="middle" font-size="11" font-weight="600" fill="#10b981">[xmin: 4, xmax: 7) → 4 ≤ 5 &lt; 7</text>
  <line x1="495" y1="85" x2="531" y2="85" stroke="#0ea5e9" stroke-width="1.8" marker-end="url(#mvccArr)" />
  <rect x="538" y="42" width="204" height="86" rx="10" fill="rgba(245,158,11,0.12)" stroke="#f59e0b" stroke-width="1.6" />
  <text x="640" y="65" text-anchor="middle" font-size="12" font-weight="700" fill="#f59e0b">Tuple v3 (Live Writer Tip)</text>
  <text x="640" y="88" text-anchor="middle" font-size="12" font-weight="600" fill="currentColor">balance = $885</text>
  <text x="640" y="111" text-anchor="middle" font-size="11" fill="#f59e0b">[xmin: 7, xmax: ∞) → Future!</text>
  <line x1="252" y1="158" x2="736" y2="158" stroke="#10b981" stroke-width="1.5" stroke-dasharray="5 4" />
  <text x="250" y="178" font-size="11" font-weight="600" fill="#94a3b8">VACUUM Horizon (oldest active xid = 5)</text>
  <text x="538" y="178" font-size="11" font-weight="600" fill="#f59e0b">Writers append lock-free at tail</text>
</svg>
<figcaption>Tuple v1 has xmax = 4, which predates every active reader (xid &gt;= 5), so background VACUUM can safely reclaim its bytes.</figcaption>
</figure>

---

## 4. Branching Timelines: Immutable DAGs & Snapshot Tags

Because historical commits are never mutated, branching a timeline—whether for a Git feature, a database point-in-time clone (Neon / Aurora zero-copy branching), or a speculative UI simulation—costs a **single 40-byte pointer**, not a deep copy:

```mermaid
gitGraph
   commit id: "e1-open-500" tag: "genesis"
   commit id: "e2-deposit-250"
   commit id: "e3-hold-120"
   commit id: "e4-tier-vip" tag: "reader-xid-4"
   branch what-if-sim
   checkout what-if-sim
   commit id: "sim-chargeback"
   commit id: "sim-freeze"
   checkout main
   commit id: "e5-refund-40"
   commit id: "e6-wire-out" tag: "checkpoint-v6"
   commit id: "e7-rebate-15"
   commit id: "e8-payroll-400" tag: "HEAD-LSN"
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
