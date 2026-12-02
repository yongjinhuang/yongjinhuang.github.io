# There Are No Solutions, Only Pareto Frontiers

> [!IMPORTANT]
> **Mental Model Thesis**: Every architecture that promises zero latency, linearizable durability, and effortless simplicity is hiding an unpaid bill in a corner you have not load-tested yet. Mature systems engineering boils down to two distinct moves: **purge accidental waste** until you reach the Pareto frontier, then **deliberately trade coordinates** along an irreducible conservation law.

---

## 1. Conservation Laws Under the Hood

Junior debates ask which database, queue, or cache is "best." Staff engineers peel back vendor benchmarks to ask a sharper question: **what did this design deliberately sacrifice to look magical on its happy path?** Under the hood, distributed systems obey conservation laws as unforgiving as thermodynamics—the speed of light across fiber, SSD write-erase cycles, lock contention, and memory bandwidth refuse to negotiate with clever syntax.

Most production systems do not even sit on that physical boundary yet; they languish inside the **sloppy interior**, burning CPU on N+1 queries, chatty serialization, or unindexed scans. Fixing accidental waste gives you a genuine free lunch—both latency and correctness improve at once—until you hit the **Pareto frontier**, where every gain on one axis forces a measurable tax on another.

<figure>
  <svg viewBox="0 0 760 270" width="100%" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <marker id="pf-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" />
      </marker>
      <marker id="pf-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
      </marker>
    </defs>

    <path d="M 90 225 L 90 42 Q 335 45 485 120 Q 565 162 600 225 Z" fill="rgba(14,165,233,0.08)" stroke="none" />
    <rect x="495" y="28" width="235" height="72" rx="10" fill="rgba(244,63,94,0.10)" stroke="#f43f5e" stroke-width="1.5" />
    <text x="612" y="54" text-anchor="middle" font-size="12" font-weight="700" fill="#f43f5e">IMPOSSIBLE UTOPIA ZONE</text>
    <text x="612" y="73" text-anchor="middle" font-size="11" fill="currentColor">Benchmarks that silently drop fsync,</text>
    <text x="612" y="88" text-anchor="middle" font-size="11" fill="currentColor">quorum checks, or tail-latency bounds</text>

    <line x1="90" y1="225" x2="670" y2="225" stroke="currentColor" stroke-width="1.8" marker-end="url(#pf-arrow)" />
    <line x1="90" y1="225" x2="90" y2="26" stroke="currentColor" stroke-width="1.8" marker-end="url(#pf-arrow)" />
    <text x="380" y="256" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">Write Throughput &amp; Tail Latency Speed</text>
    <text x="26" y="130" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">Durability</text>
    <text x="26" y="146" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">&amp; Freshness</text>

    <path d="M 105 46 Q 355 50 492 126 Q 568 168 602 222" fill="none" stroke="#0ea5e9" stroke-width="3.5" stroke-linecap="round" />
    <text x="372" y="68" font-size="12" font-weight="700" fill="#0ea5e9">THE PARETO FRONTIER (Physics Boundary)</text>

    <circle cx="220" cy="176" r="7" fill="rgba(245,158,11,0.22)" stroke="#f59e0b" stroke-width="2" />
    <text x="220" y="200" text-anchor="middle" font-size="11.5" font-weight="700" fill="#f59e0b">Sloppy Interior</text>
    <text x="220" y="214" text-anchor="middle" font-size="10.5" fill="currentColor">(N+1 SQL, coarse locks)</text>

    <line x1="228" y1="169" x2="388" y2="96" stroke="#10b981" stroke-width="2.4" stroke-dasharray="6 3" marker-end="url(#pf-emerald)" />
    <text x="292" y="122" font-size="11" font-weight="700" fill="#10b981">Move 1: Eliminate Waste (Free Lunch)</text>

    <path d="M 332 76 Q 410 88 474 121" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round" />
    <polygon points="472.1,114.9 479,123.5 467.8,123.1" fill="#f59e0b" />
    <text x="498" y="148" font-size="11" font-weight="700" fill="#f59e0b">Move 2: Trade Coordinates</text>

    <circle cx="170" cy="54" r="6" fill="#8b5cf6" />
    <text x="178" y="42" font-size="11" font-weight="700" fill="#8b5cf6">Sync Quorum Ledger</text>

    <circle cx="402" cy="89" r="6" fill="#10b981" />
    <text x="414" y="88" font-size="11" font-weight="700" fill="#10b981">Tuned PostgreSQL / LSM</text>

    <circle cx="578" cy="194" r="6" fill="#0ea5e9" />
    <text x="588" y="192" font-size="11" font-weight="700" fill="#0ea5e9">Ephemeral Edge / RAM</text>
  </svg>
  <figcaption>Figure 1 — Optimization inside the interior buys speed and safety together; once on the Pareto frontier, every step right trades away height.</figcaption>
</figure>

---

## 2. Live Studio: Barycentric Trade-Off Triangle & Frontier Compass

Every engineering trilemma maps onto a **barycentric simplex** where $w_1 + w_2 + w_3 = 100\%$: pulling mass toward one vertex mechanically starves the other two. Drag the glowing compass cursor anywhere inside the triangle—or click a pinned landmark star—across three foundational trilemmas to inspect each system's unpaid bill.

```html preview title="Interactive Barycentric Trade-Off Triangle & Pareto Frontier Compass"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg-card: #f8fafc;
    --bg-stage: #f1f5f9;
    --bg-elev: #ffffff;
    --fg-main: #0f172a;
    --fg-muted: #64748b;
    --border-col: #cbd5e1;
    --grid-line: rgba(100, 116, 139, 0.22);
    --tri-fill: rgba(14, 165, 233, 0.06);
    --c1: #0284c7;
    --c2: #7c3aed;
    --c3: #059669;
    --warn-bg: rgba(245, 158, 11, 0.11);
    --warn-bd: rgba(217, 119, 6, 0.42);
    --warn-fg: #b45309;
    --star-idle: #64748b;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-card: #0b1120;
      --bg-stage: #070d19;
      --bg-elev: #111827;
      --fg-main: #f1f5f9;
      --fg-muted: #94a3b8;
      --border-col: #1e293b;
      --grid-line: rgba(148, 163, 184, 0.18);
      --tri-fill: rgba(56, 189, 248, 0.07);
      --c1: #38bdf8;
      --c2: #a78bfa;
      --c3: #34d399;
      --warn-bg: rgba(251, 191, 36, 0.10);
      --warn-bd: rgba(251, 191, 36, 0.35);
      --warn-fg: #fbbf24;
      --star-idle: #94a3b8;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-card: #0b1120;
    --bg-stage: #070d19;
    --bg-elev: #111827;
    --fg-main: #f1f5f9;
    --fg-muted: #94a3b8;
    --border-col: #1e293b;
    --grid-line: rgba(148, 163, 184, 0.18);
    --tri-fill: rgba(56, 189, 248, 0.07);
    --c1: #38bdf8;
    --c2: #a78bfa;
    --c3: #34d399;
    --warn-bg: rgba(251, 191, 36, 0.10);
    --warn-bd: rgba(251, 191, 36, 0.35);
    --warn-fg: #fbbf24;
    --star-idle: #94a3b8;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    background: transparent;
    color: var(--fg-main);
    padding: 2px;
    user-select: none;
  }

  .shell {
    background: var(--bg-card);
    border: 1px solid var(--border-col);
    border-radius: 14px;
    overflow: hidden;
  }

  .topbar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 10px 12px;
    background: var(--bg-stage);
    border-bottom: 1px solid var(--border-col);
    align-items: center;
    justify-content: space-between;
  }

  .mode-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .mode-btn {
    border: 1px solid var(--border-col);
    background: var(--bg-elev);
    color: var(--fg-muted);
    font-size: 11.5px;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.16s ease;
  }
  .mode-btn:hover { color: var(--fg-main); }
  .mode-btn.active {
    background: var(--c1);
    border-color: var(--c1);
    color: #ffffff;
  }
  :root[data-theme="dark"] .mode-btn.active, .dark .mode-btn.active {
    color: #06101f;
  }

  .hint-pill {
    font-size: 11px;
    color: var(--fg-muted);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }

  .workspace {
    display: grid;
    grid-template-columns: 1.08fr 0.92fr;
    gap: 14px;
    padding: 14px;
    align-items: center;
  }
  @media (max-width: 680px) {
    .workspace { grid-template-columns: 1fr; }
  }

  .tri-wrap {
    background: var(--bg-stage);
    border: 1px solid var(--border-col);
    border-radius: 12px;
    padding: 8px 8px 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  svg.tri-svg {
    width: 100%;
    max-width: 390px;
    height: auto;
    touch-action: none;
    cursor: grab;
    overflow: visible;
  }
  svg.tri-svg:active { cursor: grabbing; }

  @keyframes haloPulse {
    0%, 100% { r: 15px; opacity: 0.42; }
    50% { r: 23px; opacity: 0.12; }
  }
  .cursor-halo {
    animation: haloPulse 2.1s ease-in-out infinite;
  }

  .star-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    justify-content: center;
    margin-top: 6px;
  }
  .star-pill {
    font-size: 11px;
    font-weight: 600;
    padding: 3px 8px;
    border-radius: 999px;
    border: 1px solid var(--border-col);
    background: var(--bg-elev);
    color: var(--fg-muted);
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .star-pill:hover { color: var(--fg-main); border-color: var(--c1); }
  .star-pill.near {
    border-color: var(--c3);
    color: var(--c3);
    background: rgba(16, 185, 129, 0.10);
  }

  .readout {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .weights-card, .landmark-card, .bill-card {
    background: var(--bg-elev);
    border: 1px solid var(--border-col);
    border-radius: 11px;
    padding: 11px 13px;
  }

  .sec-kicker {
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--fg-muted);
    margin-bottom: 7px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .axis-row { margin-bottom: 7px; }
  .axis-row:last-child { margin-bottom: 0; }
  .axis-hdr {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    font-weight: 600;
    margin-bottom: 3px;
  }
  .axis-pct {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-weight: 700;
  }
  .bar-track {
    height: 7px;
    border-radius: 99px;
    background: var(--bg-stage);
    overflow: hidden;
  }
  .bar-fill {
    height: 100%;
    border-radius: 99px;
    transition: width 0.06s linear;
  }

  .lm-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 5px;
  }
  .lm-name {
    font-size: 14px;
    font-weight: 800;
    color: var(--fg-main);
  }
  .match-badge {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 99px;
    background: rgba(16, 185, 129, 0.14);
    color: var(--c3);
  }
  .lm-desc {
    font-size: 12.2px;
    line-height: 1.45;
    color: var(--fg-muted);
  }

  .bill-card {
    background: var(--warn-bg);
    border-color: var(--warn-bd);
  }
  .bill-title {
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--warn-fg);
    margin-bottom: 4px;
  }
  .bill-text {
    font-size: 12.2px;
    line-height: 1.45;
    color: var(--fg-main);
  }
</style>
</head>
<body>
<div class="shell">
  <div class="topbar">
    <div class="mode-tabs" id="modeTabs">
      <button type="button" class="mode-btn active" data-mode="pacelc">1. PACELC (Consistency · Availability · Latency)</button>
      <button type="button" class="mode-btn" data-mode="rum">2. Storage (Read · Write · Space Amp)</button>
      <button type="button" class="mode-btn" data-mode="gen">3. Design (Generality · Simplicity · Speed)</button>
    </div>
    <span class="hint-pill">Drag cursor or click ★</span>
  </div>

  <div class="workspace">
    <div class="tri-wrap">
      <svg class="tri-svg" id="triSvg" viewBox="0 0 420 342" aria-label="Interactive Barycentric Trade-Off Triangle">
        <g id="gridLayer"></g>
        <polygon points="210,36 52,310 368,310" fill="var(--tri-fill)" stroke="var(--border-col)" stroke-width="2" stroke-linejoin="round" />
        <g id="projLines"></g>
        <g id="starsLayer"></g>
        <text id="lblA" x="210" y="20" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--c1)">Consistency</text>
        <text id="lblB" x="48" y="331" text-anchor="start" font-size="12.5" font-weight="800" fill="var(--c2)">Availability</text>
        <text id="lblC" x="372" y="331" text-anchor="end" font-size="12.5" font-weight="800" fill="var(--c3)">Low Latency</text>
        <g id="cursorGroup">
          <circle class="cursor-halo" id="curHalo" cx="210" cy="218" r="16" fill="var(--c1)" />
          <circle id="curDot" cx="210" cy="218" r="7.5" fill="var(--bg-elev)" stroke="var(--c1)" stroke-width="3.2" />
        </g>
      </svg>
      <div class="star-pills" id="starPills"></div>
    </div>

    <div class="readout">
      <div class="weights-card">
        <div class="sec-kicker">
          <span>Barycentric Budget</span>
          <span style="font-family:monospace">Σ = 100%</span>
        </div>
        <div class="axis-row">
          <div class="axis-hdr"><span id="nameA" style="color:var(--c1)">Consistency</span><span class="axis-pct" id="pctA">34%</span></div>
          <div class="bar-track"><div class="bar-fill" id="barA" style="width:34%;background:var(--c1)"></div></div>
        </div>
        <div class="axis-row">
          <div class="axis-hdr"><span id="nameB" style="color:var(--c2)">Availability</span><span class="axis-pct" id="pctB">33%</span></div>
          <div class="bar-track"><div class="bar-fill" id="barB" style="width:33%;background:var(--c2)"></div></div>
        </div>
        <div class="axis-row">
          <div class="axis-hdr"><span id="nameC" style="color:var(--c3)">Low Latency</span><span class="axis-pct" id="pctC">33%</span></div>
          <div class="bar-track"><div class="bar-fill" id="barC" style="width:33%;background:var(--c3)"></div></div>
        </div>
      </div>

      <div class="landmark-card">
        <div class="sec-kicker"><span>Nearest Frontier Landmark</span><span class="match-badge" id="lmMatch">92% Match</span></div>
        <div class="lm-head">
          <span class="lm-name" id="lmName">PostgreSQL</span>
        </div>
        <p class="lm-desc" id="lmDesc"></p>
      </div>

      <div class="bill-card">
        <div class="bill-title">The Unpaid Bill (What You Sacrificed)</div>
        <p class="bill-text" id="billText"></p>
      </div>
    </div>
  </div>
</div>

<script>
(function() {
  var VA = { x: 210, y: 36 };
  var VB = { x: 52,  y: 310 };
  var VC = { x: 368, y: 310 };

  var MODES = {
    pacelc: {
      axes: ["Consistency", "Availability", "Low Latency"],
      sacrifices: [
        "High Consistency requires synchronous quorum or primary coordination—expect higher WAN round-trip latency and rejected writes during network partitions.",
        "High Availability accepts writes on isolated replicas during partitions—readers observe stale snapshots, and divergent branches require CRDT or LWW reconciliation.",
        "Extreme Low Latency serves from local RAM or nearest edge POP without consensus—crash windows or propagation lag can silently lose or reorder recent writes."
      ],
      stars: [
        { name: "PostgreSQL", w: [0.58, 0.20, 0.22], desc: "Single-primary ACID with synchronous WAL commit: rock-solid serializable invariants, trading away multi-region write availability during failover." },
        { name: "DynamoDB", w: [0.22, 0.44, 0.34], desc: "Partitioned leaderless storage tuned for predictable single-digit millisecond latency and high availability; strong reads cost 2x RCU and reject partitioned quorums." },
        { name: "Redis", w: [0.16, 0.24, 0.60], desc: "Sub-millisecond single-threaded RAM execution with async replication: blazing tail latency, but primary failover can drop acknowledged in-flight mutations." },
        { name: "RocksDB", w: [0.44, 0.16, 0.40], desc: "Embedded local LSM engine: zero network hop latency and strict local WAL ordering, but zero built-in cross-node availability without an external Raft layer." },
        { name: "Cloudflare KV", w: [0.08, 0.47, 0.45], desc: "Global edge read cache replicated across 300+ POPs: ultra-fast local reads and partition resilience, paid for via ~60s eventual consistency propagation." }
      ]
    },
    rum: {
      axes: ["Read Speed", "Write Speed", "Space Compactness"],
      sacrifices: [
        "Optimizing Read Speed maintains dense in-memory or B-Tree pointers—random page splits inflate disk space and stall sustained write bursts.",
        "Optimizing Write Speed appends immutable log segments sequentially—point reads must fan out across memtables, Bloom filters, and SSTable levels.",
        "Optimizing Space Compactness aggressively delta-encodes and compresses blocks—CPU decompression taxes point reads and background compaction steals IOPS."
      ],
      stars: [
        { name: "PostgreSQL", w: [0.48, 0.24, 0.28], desc: "Heap + B-Tree pages deliver fast indexed point/range reads, paying MVCC tuple bloat and 4x-10x random page write amplification." },
        { name: "RocksDB", w: [0.21, 0.49, 0.30], desc: "Leveled LSM-Tree turns random mutations into sequential appends and tight Zstd blocks, taxing point reads across multiple SSTable levels." },
        { name: "Redis", w: [0.50, 0.42, 0.08], desc: "Direct pointer hash tables in DRAM maximize both read and write speed while paying steep pointer overhead and zero disk-tier compression." },
        { name: "DynamoDB", w: [0.38, 0.39, 0.23], desc: "Managed SSD B-Tree + replication log balances predictable point reads and writes while charging space overhead on every global secondary index." },
        { name: "Cloudflare KV", w: [0.58, 0.10, 0.32], desc: "Edge-cached immutable blobs excel at massive read fan-out with compact cold storage, strictly throttling hot-key writes to 1 write/sec." }
      ]
    },
    gen: {
      axes: ["Generality", "Simplicity", "Raw Performance"],
      sacrifices: [
        "Broad Generality supports ad-hoc joins, transactions, and rich predicates—planner overhead and abstraction layers cap raw hardware throughput.",
        "Radical Simplicity shrinks cognitive surface area and operational knobs—complex cross-entity queries get pushed back into application loops.",
        "Raw Performance exploits lock-free memory layouts, SIMD, and custom binary codecs—coupling data layout tightly to a narrow access pattern."
      ],
      stars: [
        { name: "PostgreSQL", w: [0.60, 0.18, 0.22], desc: "The Swiss-army relational + JSONB + pgvector workhorse: unmatched query generality, requiring vacuum/connection-pool operational care at scale." },
        { name: "RocksDB", w: [0.22, 0.14, 0.64], desc: "Tunable C++ storage kernel delivering ferocious NVMe throughput, exposing dozens of subtle memtable and compaction knobs." },
        { name: "Redis", w: [0.20, 0.34, 0.46], desc: "Clean atomic data-structure primitives (Sorted Sets, Streams) running at RAM speed, intentionally omitting relational joins." },
        { name: "DynamoDB", w: [0.24, 0.42, 0.34], desc: "Zero-ops serverless API simplicity and steady scale, requiring upfront single-table access-pattern modeling because ad-hoc joins do not exist." },
        { name: "Cloudflare KV", w: [0.10, 0.58, 0.32], desc: "Four-method key-value API with zero cluster provisioning, suited strictly for read-heavy edge lookups rather than relational transactions." }
      ]
    }
  };

  var curMode = "pacelc";
  var weights = [0.56, 0.21, 0.23];
  var animReq = 0;

  var svg = document.getElementById("triSvg");
  var gridLayer = document.getElementById("gridLayer");
  var projLines = document.getElementById("projLines");
  var starsLayer = document.getElementById("starsLayer");
  var starPills = document.getElementById("starPills");
  var curHalo = document.getElementById("curHalo");
  var curDot = document.getElementById("curDot");

  function baryToXY(w) {
    return {
      x: w[0] * VA.x + w[1] * VB.x + w[2] * VC.x,
      y: w[0] * VA.y + w[1] * VB.y + w[2] * VC.y
    };
  }

  function xyToBaryClamped(px, py) {
    var det = (VB.y - VC.y) * (VA.x - VC.x) + (VC.x - VB.x) * (VA.y - VC.y);
    var u = ((VB.y - VC.y) * (px - VC.x) + (VC.x - VB.x) * (py - VC.y)) / det;
    var v = ((VC.y - VA.y) * (px - VC.x) + (VA.x - VC.x) * (py - VC.y)) / det;
    var w = 1 - u - v;
    // Euclidean projection onto 2-simplex
    var arr = [u, v, w].slice().sort(function(a, b) { return b - a; });
    var sum = 0, rho = 0;
    for (var i = 0; i < 3; i++) {
      sum += arr[i];
      if (arr[i] - (sum - 1) / (i + 1) > 0) rho = i + 1;
    }
    var theta = (arr.slice(0, rho).reduce(function(a, b) { return a + b; }, 0) - 1) / rho;
    var cu = Math.max(0.04, u - theta);
    var cv = Math.max(0.04, v - theta);
    var cw = Math.max(0.04, w - theta);
    var norm = cu + cv + cw;
    return [cu / norm, cv / norm, cw / norm];
  }

  function buildGrid() {
    var lines = [];
    [0.2, 0.4, 0.6, 0.8].forEach(function(t) {
      var p1 = baryToXY([t, 1 - t, 0]), p2 = baryToXY([t, 0, 1 - t]);
      var q1 = baryToXY([1 - t, t, 0]), q2 = baryToXY([0, t, 1 - t]);
      var r1 = baryToXY([1 - t, 0, t]), r2 = baryToXY([0, 1 - t, t]);
      [ [p1,p2], [q1,q2], [r1,r2] ].forEach(function(seg) {
        lines.push('<line x1="' + seg[0].x.toFixed(1) + '" y1="' + seg[0].y.toFixed(1) + '" x2="' + seg[1].x.toFixed(1) + '" y2="' + seg[1].y.toFixed(1) + '" stroke="var(--grid-line)" stroke-width="1" stroke-dasharray="3 3" />');
      });
    });
    gridLayer.innerHTML = lines.join("");
  }

  function starPath(cx, cy, outerR, innerR) {
    var pts = [];
    for (var i = 0; i < 10; i++) {
      var ang = -Math.PI / 2 + (i * Math.PI) / 5;
      var r = i % 2 === 0 ? outerR : innerR;
      pts.push((cx + r * Math.cos(ang)).toFixed(1) + "," + (cy + r * Math.sin(ang)).toFixed(1));
    }
    return pts.join(" ");
  }

  function render() {
    var m = MODES[curMode];
    document.getElementById("lblA").textContent = m.axes[0];
    document.getElementById("lblB").textContent = m.axes[1];
    document.getElementById("lblC").textContent = m.axes[2];
    document.getElementById("nameA").textContent = m.axes[0];
    document.getElementById("nameB").textContent = m.axes[1];
    document.getElementById("nameC").textContent = m.axes[2];

    var pA = Math.round(weights[0] * 100);
    var pB = Math.round(weights[1] * 100);
    var pC = 100 - pA - pB;
    document.getElementById("pctA").textContent = pA + "%";
    document.getElementById("pctB").textContent = pB + "%";
    document.getElementById("pctC").textContent = pC + "%";
    document.getElementById("barA").style.width = pA + "%";
    document.getElementById("barB").style.width = pB + "%";
    document.getElementById("barC").style.width = pC + "%";

    var pos = baryToXY(weights);
    curHalo.setAttribute("cx", pos.x.toFixed(1));
    curHalo.setAttribute("cy", pos.y.toFixed(1));
    curDot.setAttribute("cx", pos.x.toFixed(1));
    curDot.setAttribute("cy", pos.y.toFixed(1));

    var edgeA = baryToXY([0, weights[1] / (weights[1] + weights[2]), weights[2] / (weights[1] + weights[2])]);
    var edgeB = baryToXY([weights[0] / (weights[0] + weights[2]), 0, weights[2] / (weights[0] + weights[2])]);
    var edgeC = baryToXY([weights[0] / (weights[0] + weights[1]), weights[1] / (weights[0] + weights[1]), 0]);
    projLines.innerHTML =
      '<line x1="' + pos.x.toFixed(1) + '" y1="' + pos.y.toFixed(1) + '" x2="' + VA.x + '" y2="' + VA.y + '" stroke="var(--c1)" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.55" />' +
      '<line x1="' + pos.x.toFixed(1) + '" y1="' + pos.y.toFixed(1) + '" x2="' + VB.x + '" y2="' + VB.y + '" stroke="var(--c2)" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.55" />' +
      '<line x1="' + pos.x.toFixed(1) + '" y1="' + pos.y.toFixed(1) + '" x2="' + VC.x + '" y2="' + VC.y + '" stroke="var(--c3)" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.55" />';
    void edgeA; void edgeB; void edgeC;

    var best = null, bestDist = 999;
    var starSvg = [];
    m.stars.forEach(function(st, idx) {
      var d = Math.sqrt(
        (Math.pow(weights[0] - st.w[0], 2) +
         Math.pow(weights[1] - st.w[1], 2) +
         Math.pow(weights[2] - st.w[2], 2)) / 2
      );
      if (d < bestDist) { bestDist = d; best = st; }
      var sp = baryToXY(st.w);
      var near = d < 0.18;
      var fillCol = near ? "var(--c3)" : "var(--star-idle)";
      var glow = near ? '<circle cx="' + sp.x.toFixed(1) + '" cy="' + sp.y.toFixed(1) + '" r="13" fill="rgba(16,185,129,0.18)" />' : '';
      var labelY = sp.y < 110 ? sp.y + 19 : sp.y - 11;
      starSvg.push(
        '<g class="star-node" data-idx="' + idx + '" style="cursor:pointer">' +
        glow +
        '<polygon points="' + starPath(sp.x, sp.y, near ? 8.5 : 6.8, near ? 4.2 : 3.3) + '" fill="' + fillCol + '" stroke="var(--bg-elev)" stroke-width="1.2" />' +
        '<text x="' + sp.x.toFixed(1) + '" y="' + labelY.toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--fg-main)">' + st.name + '</text>' +
        '</g>'
      );
    });
    starsLayer.innerHTML = starSvg.join("");

    starsLayer.querySelectorAll(".star-node").forEach(function(el) {
      el.addEventListener("pointerdown", function(ev) {
        ev.stopPropagation();
        var idx = parseInt(el.getAttribute("data-idx"), 10);
        glideTo(MODES[curMode].stars[idx].w);
      });
    });

    starPills.innerHTML = m.stars.map(function(st, idx) {
      var isBest = best && best.name === st.name;
      return '<button type="button" class="star-pill' + (isBest ? ' near' : '') + '" data-idx="' + idx + '">★ ' + st.name + '</button>';
    }).join("");
    starPills.querySelectorAll(".star-pill").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var idx = parseInt(btn.getAttribute("data-idx"), 10);
        glideTo(MODES[curMode].stars[idx].w);
      });
    });

    var sim = Math.max(42, Math.round((1 - bestDist) * 100));
    document.getElementById("lmMatch").textContent = sim + "% Match";
    document.getElementById("lmName").textContent = "★ " + best.name;
    document.getElementById("lmDesc").textContent = best.desc;

    var maxIdx = 0;
    if (weights[1] > weights[maxIdx]) maxIdx = 1;
    if (weights[2] > weights[maxIdx]) maxIdx = 2;
    var minIdx = 0;
    if (weights[1] < weights[minIdx]) minIdx = 1;
    if (weights[2] < weights[minIdx]) minIdx = 2;

    if (weights[maxIdx] < 0.42) {
      document.getElementById("billText").textContent =
        "Balanced centroid (" + pA + "/" + pB + "/" + pC + "): avoids catastrophic cliffs on any single axis, but loses in head-to-head benchmarks against specialized engines near the vertices.";
    } else {
      document.getElementById("billText").textContent =
        "Starving " + m.axes[minIdx] + " (" + Math.round(weights[minIdx] * 100) + "%): " + m.sacrifices[maxIdx];
    }
  }

  function glideTo(targetW) {
    if (animReq) cancelAnimationFrame(animReq);
    var startW = weights.slice();
    var t0 = performance.now();
    function step(now) {
      var p = Math.min(1, (now - t0) / 260);
      var ease = 1 - Math.pow(1 - p, 3);
      weights = [
        startW[0] + (targetW[0] - startW[0]) * ease,
        startW[1] + (targetW[1] - startW[1]) * ease,
        startW[2] + (targetW[2] - startW[2]) * ease
      ];
      render();
      if (p < 1) animReq = requestAnimationFrame(step);
    }
    animReq = requestAnimationFrame(step);
  }

  function updateFromPointer(ev) {
    var pt = svg.createSVGPoint();
    pt.x = ev.clientX;
    pt.y = ev.clientY;
    var ctm = svg.getScreenCTM();
    if (!ctm) return;
    var loc = pt.matrixTransform(ctm.inverse());
    weights = xyToBaryClamped(loc.x, loc.y);
    render();
  }

  var dragging = false;
  svg.addEventListener("pointerdown", function(ev) {
    if (animReq) cancelAnimationFrame(animReq);
    dragging = true;
    if (svg.setPointerCapture) svg.setPointerCapture(ev.pointerId);
    updateFromPointer(ev);
  });
  svg.addEventListener("pointermove", function(ev) {
    if (!dragging) return;
    updateFromPointer(ev);
  });
  svg.addEventListener("pointerup", function() { dragging = false; });
  svg.addEventListener("pointercancel", function() { dragging = false; });

  document.querySelectorAll("#modeTabs .mode-btn").forEach(function(btn) {
    btn.addEventListener("click", function() {
      document.querySelectorAll("#modeTabs .mode-btn").forEach(function(b) { b.classList.remove("active"); });
      btn.classList.add("active");
      curMode = btn.getAttribute("data-mode");
      glideTo(MODES[curMode].stars[0].w);
    });
  });

  buildGrid();
  render();
})();
</script>
</body>
</html>
```

---

## 3. Code X-Ray: One Config Line, Two Physical Universes

Client SDKs love to masquerade fundamental Pareto leaps as harmless boolean flags. Flipping a single consistency or commit setting silently teleports your service across the barycentric triangle—trading linearizable determinism for ephemeral speed or thundering-herd vulnerability.

<tabs>
  <tab title="Surface Syntax Illusion">

```typescript
// Looks like a trivial performance tweak in a PR diff:
await db.query("SET LOCAL synchronous_commit = 'off'");
await ledger.credit({ accountId, cents: 50_000 });
return { status: "confirmed" }; // 0.4ms response!
```

  </tab>
  <tab title="Underlying Invariant Reality">

```typescript
// Physical trade-off hidden behind that one string literal:
// 'on'  -> Wait for primary NVMe fsync + standby quorum ACK (~6ms, zero lost commits)
// 'off' -> Return before WAL hits disk (~0.4ms, up to 600ms of "confirmed"
//          money evaporates on kernel panic or power loss!)
await tx.execute("SET LOCAL synchronous_commit = 'remote_apply'");
await ledger.creditIdempotent({ accountId, cents: 50_000, idempotencyKey });
```

  </tab>
</tabs>

| Archetype | Vertex A | Vertex B | Vertex C | What You Cannot Escape |
| :--- | :--- | :--- | :--- | :--- |
| **PACELC Network** | Linearizable Reads | Partition Availability | Local Latency | Quorum round-trips bound tail speed by WAN physics |
| **RUM Storage** | Point-Read Speed | Sequential Write Rate | Space Compactness | Every index or compacted block taxes either writes or reads |
| **Cache Coherency** | Fresh Single Source of Truth | Origin Shielding | Hit Latency | Zero-TTL freshness turns cold misses into a thundering herd |
| **Stream Delivery** | Low End-to-End Lag | High Batch Throughput | Deduplicated State | Amortizing network overhead via batching adds queuing delay |

---

## 4. Decision Velocity: Reversibility vs. Blast Radius

Not every Pareto choice deserves a three-week architecture review. Organizations grind to a halt when they treat reversible local tweaks like irreversible migrations—or paint themselves into a corner by rushing a one-way door with a system-wide blast radius.

```mermaid
quadrantChart
    title Architectural Decision Speed by Reversibility and Blast Radius
    x-axis One Way Irreversible Door --> Two Way Reversible Door
    y-axis Contained Local Scope --> System Wide Blast Radius
    quadrant-1 Canary Behind Feature Flag
    quadrant-2 Deliberate RFC and Proof
    quadrant-3 Bounded Spike and Signoff
    quadrant-4 Ship Today and Measure
    Global Tenant Shard Key: [0.12, 0.88]
    Public Event Wire Schema: [0.18, 0.79]
    Auth Token Claim Contract: [0.24, 0.68]
    Ledger Rounding Precision: [0.16, 0.34]
    Storage Engine Compression: [0.34, 0.28]
    CDN Cache TTL Policy: [0.76, 0.76]
    Autoscaler Backpressure Threshold: [0.70, 0.64]
    Internal Module Helper API: [0.84, 0.22]
    Worker Retry Jitter Curve: [0.80, 0.40]
    Query Index Candidate: [0.72, 0.30]
```

> [!TIP]
> **Convert One-Way Doors into Two-Way Doors**: Whenever an architectural commitment looks irreversible, build an **escape hatch**—isolate the storage engine behind a deep seam ([Leaky Abstractions & Deep Modules](./02-LEAKY-ABSTRACTIONS-DEEP-MODULES-AND-SEAM-DESIGN.md)), guard retries against overload amplification ([Feedback Loops & Metastable Failures](./01-FEEDBACK-LOOPS-RETRY-STORMS-AND-METASTABLE-FAILURES.md)), and dual-write behind a feature flag so tomorrow's team can slide along the Pareto curve without a rewrite.

<cards cols="2">
  <card title="Deliberate RFC Zone (Top-Left)" icon="shield" badge="One-Way · High Blast">

Global partition keys, public wire contracts, and canonical ledger schemas lock in invariants for years. Slow down, model worst-case skew, and verify backward compatibility before merging.

  </card>
  <card title="Ship & Measure Zone (Bottom-Right)" icon="bolt" badge="Two-Way · Contained">

Internal module boundaries, cache TTLs, and retry backoff curves are cheap to revert. Decide in twenty minutes, instrument tail metrics, and let production telemetry settle the debate.

  </card>
  <card title="Overview: Systems Loops & Trade-Offs" icon="book" badge="Chapter Home" href="./00-README.md">

Return to the chapter atlas to connect feedback loops, tail-latency amplification, and Pareto conservation laws into a unified systems lens.

  </card>
  <card title="Next: Steering AI Agents with Models" icon="sparkles" badge="04 · Next Essay" href="./04-STEERING-AI-AGENTS-WITH-ARCHITECTURAL-MENTAL-MODELS.md">

Compile these exact trade-off coordinates and domain invariants into prompts, algebraic types, and deterministic verification harnesses for AI coding agents.

  </card>
</cards>
