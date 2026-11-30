# Azure Database Services

Azure's database crown jewel is Cosmos DB -- a globally distributed, multi-model database with five tunable consistency levels. Understanding Cosmos DB's consistency model is one of the most frequently asked interview topics.

---

## Table of Contents

1. [Azure SQL](#azure-sql)
2. [Cosmos DB](#cosmos-db)
3. [Cosmos DB Consistency Levels](#consistency-levels)
4. [Azure Cache for Redis](#azure-cache-for-redis)
5. [Comparison](#comparison)
6. [Common Interview Questions](#common-interview-questions)

---

## Azure SQL

Managed SQL Server database.

| Feature | Details | AWS Equivalent |
| ------- | ------- | -------------- |
| **Engine** | SQL Server (Microsoft) | RDS SQL Server |
| **Deployment** | Single database, elastic pool, managed instance | RDS, Aurora |
| **Serverless** | Auto-pause, auto-scale compute | Aurora Serverless |
| **Max size** | 100 TB (Hyperscale) | 64 TB (RDS) |
| **Read replicas** | Up to 4 | Up to 15 |
| **Geo-replication** | Active geo-replication (async) | Cross-region read replicas |

### Purchasing Models

| Model | How | Best For |
| ----- | --- | -------- |
| **DTU** | Bundled compute/storage/IO units | Simple, predictable workloads |
| **vCore** | Choose vCPUs and memory independently | Flexible, hybrid benefit |
| **Serverless** | Auto-scale compute, auto-pause | Variable/intermittent workloads |
| **Hyperscale** | Distributed architecture, up to 100 TB | Large databases, fast scaling |

---

## Cosmos DB

Multi-model globally distributed database with tunable consistency.

### Architecture

```
+--Cosmos DB Account--+
| +--Database--------+|
| | +--Container----+||
| | | Partitions:   |||
| | | +---+ +---+   |||
| | | |P1 | |P2 |   |||  <-- Data partitioned by partition key
| | | +---+ +---+   |||
| | +---------------+||
| +-------------------+|
+----------------------+

Global Distribution:
  Write Region (US East) -> replicate to -> Read Region (EU West)
                                          -> Read Region (Asia East)
  Multi-write: All regions accept writes (conflict resolution)
```

### Key Features

| Feature | Details |
| ------- | ------- |
| **APIs** | NoSQL (document), MongoDB, Cassandra, Gremlin (graph), Table |
| **Distribution** | Multi-region, multi-write |
| **Consistency** | 5 tunable levels (Strong to Eventual) |
| **SLA** | 99.999% availability (multi-region) |
| **Partitioning** | Automatic, based on partition key |
| **Pricing** | Request Units (RU/s) + storage |
| **Throughput** | Provisioned RU/s or serverless (auto-scale) |
| **Max item** | 2 MB |
| **Change feed** | Real-time change stream |
| **TTL** | Per-item or per-container |

### Request Units (RU)

```
1 RU = cost of a point read of a 1 KB item by ID

Examples:
  Point read (1 KB):     1 RU
  Point read (10 KB):    ~3 RUs
  Insert (1 KB):         ~5 RUs
  Query (returns 5 items): ~10-50 RUs (depends on complexity)
  Cross-partition query:   Higher RUs (avoid in hot path)

Provisioned: Set RU/s (e.g., 400 RU/s = $23/month)
Autoscale: Set max RU/s, scales down to 10% when idle
Serverless: Pay per RU consumed (good for dev/test)
```

### Partition Key Selection

```
Good partition keys:
  /userId       -- even distribution, queries usually filter by user
  /tenantId     -- multi-tenant isolation
  /deviceId     -- IoT data per device

Bad partition keys:
  /status       -- few distinct values (hot partition)
  /country      -- skewed distribution (US partition overloaded)
  /timestamp    -- monotonically increasing (all writes to one partition)

Rule: Choose a key with high cardinality that matches your primary query pattern.
```

---

## Consistency Levels

Cosmos DB's signature capability is **five tunable consistency levels** along the Strong-to-Eventual spectrum. Switch between all five levels and adjust cross-region replication lag below to inspect visible LSN versions, session token routing, and Request Unit (RU) read costs:

```html preview title="Cosmos DB Five Consistency Levels Multi-Region Simulator"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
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
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto; overflow-x: hidden;
    background: var(--bg); color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 13px; line-height: 1.45;
    font-variant-numeric: tabular-nums;
  }
  .wrap { padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; }
  .top-bar {
    display: flex; flex-wrap: wrap; gap: 8px; justify-content: space-between; align-items: center;
    background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 9px 11px;
  }
  .levels { display: flex; flex-wrap: wrap; gap: 5px; }
  .lvl-btn {
    padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border);
    background: var(--panel-alt); color: var(--ink); font-size: 11.5px; font-weight: 600;
    cursor: pointer; transition: all 0.15s;
  }
  .lvl-btn:hover { border-color: var(--accent); }
  .lvl-btn.active { background: var(--accent); color: #fff; border-color: var(--accent); }
  .sim-controls {
    display: flex; flex-wrap: wrap; gap: 10px; align-items: center;
  }
  .lag-box { display: flex; align-items: center; gap: 7px; font-size: 11.5px; font-weight: 600; }
  input[type="range"] { width: 105px; accent-color: var(--accent); cursor: pointer; }
  .act-btn {
    padding: 5px 9px; border-radius: 6px; border: 1px solid var(--border);
    background: var(--panel-alt); color: var(--ink); font-size: 11px; font-weight: 600; cursor: pointer;
  }
  .act-btn:hover { border-color: var(--accent); color: var(--accent); }
  .canvas-card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 8px 10px;
  }
  svg { display: block; width: 100%; height: auto; }
  .kpis {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr));
    gap: 8px;
  }
  .kpi { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; }
  .kpi-label { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); font-weight: 600; }
  .kpi-val { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13.5px; font-weight: 700; margin-top: 2px; }
  .kpi-sub { font-size: 11px; color: var(--muted); margin-top: 1px; }
  .good { color: var(--good); }
  .warn { color: var(--warn); }
  .bad { color: var(--bad); }
</style>
</head>
<body>
<div class="wrap">
  <div class="top-bar">
    <div class="levels" role="tablist" aria-label="Cosmos DB Consistency Levels">
      <button type="button" class="lvl-btn" data-level="strong">Strong</button>
      <button type="button" class="lvl-btn" data-level="bounded">Bounded Staleness (K=2)</button>
      <button type="button" class="lvl-btn active" data-level="session">Session (Default)</button>
      <button type="button" class="lvl-btn" data-level="prefix">Consistent Prefix</button>
      <button type="button" class="lvl-btn" data-level="eventual">Eventual</button>
    </div>
    <div class="sim-controls">
      <div class="lag-box">
        <span>Geo Replica Lag:</span>
        <input id="lagSlider" type="range" min="0" max="3" step="1" value="2" aria-label="Geo replica version lag" />
        <span id="lagVal" style="font-family:monospace;color:var(--accent);">2 versions</span>
      </div>
      <button type="button" class="act-btn" id="writeBtn">+ Write Item (US East)</button>
    </div>
  </div>

  <div class="canvas-card">
    <svg id="viz" viewBox="0 0 860 256" role="img" aria-label="Cosmos DB multi-region replication log, session token routing, and client read visibility"></svg>
  </div>

  <div class="kpis">
    <div class="kpi">
      <div class="kpi-label">1 KB Point Read Cost</div>
      <div class="kpi-val" id="kpiRu">1.0 RU (1x)</div>
      <div class="kpi-sub" id="kpiRuSub">Single-replica read + LSN check</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Write Commit Latency</div>
      <div class="kpi-val" id="kpiWrite">~5 ms (Local Quorum)</div>
      <div class="kpi-sub" id="kpiWriteSub">Async geo-replication to EU &amp; Asia</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Client A (Same Session, EU)</div>
      <div class="kpi-val good" id="kpiClientA">v4 (LSN 104)</div>
      <div class="kpi-sub" id="kpiClientASub">Session token enforces read-your-writes</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Client B (Other User, Asia)</div>
      <div class="kpi-val" id="kpiClientB">v2 (LSN 102)</div>
      <div class="kpi-sub" id="kpiClientBSub">Monotonic within B's own session</div>
    </div>
  </div>
</div>

<script>
(function () {
  var state = { level: 'session', lag: 2, headVer: 4 };
  var payloads = ['Cart: []', 'Cart: [Laptop]', 'Cart: [Laptop, Mouse]', 'Order: Auth $1,240', 'Order: Paid', 'Order: Shipped', 'Order: Delivered'];

  var lvlBtns = document.querySelectorAll('.lvl-btn');
  var lagSlider = document.getElementById('lagSlider');
  var writeBtn = document.getElementById('writeBtn');
  var svg = document.getElementById('viz');

  function labelFor(v) {
    var p = payloads[(v - 1) % payloads.length];
    return 'v' + v + ' (LSN ' + (100 + v) + ' · ' + p + ')';
  }

  function render() {
    var lvl = state.level;
    var rawLag = state.lag;
    var head = state.headVer;

    // Strong forces synchronous global quorum (effective committed lag = 0)
    var effLag = (lvl === 'strong') ? 0 : rawLag;
    // Bounded staleness K=2 throttles writes / catches up if lag > 2
    var boundedThrottled = (lvl === 'bounded' && rawLag > 2);
    if (boundedThrottled) effLag = 2;

    document.getElementById('lagVal').textContent = (lvl === 'strong')
      ? '0 (Sync Global)'
      : rawLag + (rawLag === 1 ? ' version' : ' versions');

    var replicaVer = Math.max(1, head - effLag);
    var clientAVer = head;
    var clientBVer = replicaVer;
    var clientAText = '';
    var clientBText = '';
    var ruText = '1.0 RU (1x)';
    var ruSub = 'Single replica read in local region';
    var writeText = '~5 ms (Local Majority)';
    var writeSub = 'Async replication to read regions';
    var routeNoteA = '';

    if (lvl === 'strong') {
      ruText = '2.0 RU (2x)';
      ruSub = '2-replica quorum read (linearizable)';
      writeText = '~78 ms (Global Sync RTT)';
      writeSub = 'Waits for ALL geo-regions; single-write region only';
      clientAVer = head;
      clientBVer = head;
      clientAText = 'Linearizable — guaranteed latest write';
      clientBText = 'Linearizable — all regions see LSN ' + (100 + head);
      routeNoteA = 'Global Quorum ACK';
    } else if (lvl === 'bounded') {
      ruText = '2.0 RU (2x)';
      ruSub = '2-replica local quorum read (lag ≤ K=2, T=5s)';
      writeText = boundedThrottled ? 'THROTTLED (Backpressure)' : '~5 ms (Local Majority)';
      writeSub = boundedThrottled ? 'Replica lag > K=2: writes pause until catch-up' : 'Async geo-stream with K=2 staleness cap';
      clientAVer = replicaVer;
      clientBVer = replicaVer;
      clientAText = 'At most K=2 versions behind primary';
      clientBText = 'Ordered prefix, lag ≤ K=2 versions';
      routeNoteA = 'Quorum Read (≤ K=2)';
    } else if (lvl === 'session') {
      clientAVer = head;
      clientBVer = replicaVer;
      clientAText = 'x-ms-session-token=' + (100 + head) + ' guarantees RYW';
      clientBText = 'Sees local replica LSN ' + (100 + replicaVer) + ' (1 RU)';
      routeNoteA = (effLag > 0) ? 'Token LSN>' + (100 + replicaVer) + ' → Catch-up/Primary' : 'Local Replica Hit';
    } else if (lvl === 'prefix') {
      clientAVer = replicaVer;
      clientBVer = replicaVer;
      clientAText = 'No gaps: never sees v' + head + ' before v' + (head - 1);
      clientBText = 'Prefix-ordered [v1..v' + replicaVer + '], may lag';
      routeNoteA = 'Ordered Prefix Read';
    } else {
      // Eventual: can observe out-of-order / older replica state
      clientAVer = replicaVer;
      clientBVer = (effLag >= 2) ? Math.max(1, head - 1) : replicaVer;
      clientAText = 'No session or ordering guarantee; may regress';
      clientBText = (effLag >= 2)
        ? 'Out-of-order replica: sees v' + clientBVer + ' while v' + (head - 2) + ' pending!'
        : 'Eventually converges when writes quiesce';
      routeNoteA = 'Any Single Replica';
    }

    var kpiRu = document.getElementById('kpiRu');
    kpiRu.textContent = ruText;
    kpiRu.className = 'kpi-val ' + ((lvl === 'strong' || lvl === 'bounded') ? 'warn' : 'good');
    document.getElementById('kpiRuSub').textContent = ruSub;

    var kpiW = document.getElementById('kpiWrite');
    kpiW.textContent = writeText;
    kpiW.className = 'kpi-val ' + (boundedThrottled ? 'bad' : (lvl === 'strong' ? 'warn' : 'good'));
    document.getElementById('kpiWriteSub').textContent = writeSub;

    var kpiA = document.getElementById('kpiClientA');
    kpiA.textContent = 'v' + clientAVer + ' (LSN ' + (100 + clientAVer) + ')';
    kpiA.className = 'kpi-val ' + (clientAVer === head ? 'good' : 'warn');
    document.getElementById('kpiClientASub').textContent = clientAText;

    var kpiB = document.getElementById('kpiClientB');
    kpiB.textContent = (lvl === 'eventual' && effLag >= 2)
      ? 'v' + clientBVer + ' (gap: v' + (clientBVer - 1) + ' missing!)'
      : 'v' + clientBVer + ' (LSN ' + (100 + clientBVer) + ')';
    kpiB.className = 'kpi-val ' + (lvl === 'eventual' && effLag >= 2 ? 'bad' : (clientBVer === head ? 'good' : 'warn'));
    document.getElementById('kpiClientBSub').textContent = clientBText;

    // Build 4 recent versions for the log visualization
    var startV = Math.max(1, head - 3);
    var primarySlots = '';
    var euSlots = '';
    var asiaSlots = '';

    for (var i = 0; i < 4; i++) {
      var v = startV + i;
      var sx = 32 + i * 56;
      var presentPrimary = v <= head;
      primarySlots += '<rect x="' + sx + '" y="76" width="50" height="32" rx="5" fill="' + (presentPrimary ? 'var(--accent)' : 'var(--panel)') + '" fill-opacity="' + (presentPrimary ? '0.18' : '1') + '" stroke="' + (presentPrimary ? 'var(--accent)' : 'var(--border)') + '" stroke-width="1.3"/>'
        + '<text x="' + (sx + 25) + '" y="90" text-anchor="middle" fill="var(--ink)" font-size="10.5" font-weight="700" font-family="monospace">v' + v + '</text>'
        + '<text x="' + (sx + 25) + '" y="102" text-anchor="middle" fill="var(--muted)" font-size="8.5" font-family="monospace">#' + (100 + v) + '</text>';

      var rx = 342 + i * 54;
      var inEu = v <= replicaVer;
      euSlots += '<rect x="' + rx + '" y="56" width="48" height="28" rx="4" fill="' + (inEu ? 'var(--good)' : 'var(--panel)') + '" fill-opacity="' + (inEu ? '0.18' : '0.5') + '" stroke="' + (inEu ? 'var(--good)' : 'var(--border)') + '" stroke-dasharray="' + (inEu ? 'none' : '3,2') + '" stroke-width="1.2"/>'
        + '<text x="' + (rx + 24) + '" y="74" text-anchor="middle" fill="' + (inEu ? 'var(--ink)' : 'var(--muted)') + '" font-size="10" font-weight="700" font-family="monospace">' + (inEu ? 'v' + v : 'lag') + '</text>';

      // In Eventual mode with lag >= 2, show out-of-order arrival on Asia replica
      var inAsia = (lvl === 'eventual' && effLag >= 2)
        ? (v <= replicaVer - 1 || v === clientBVer)
        : (v <= replicaVer);
      asiaSlots += '<rect x="' + rx + '" y="168" width="48" height="28" rx="4" fill="' + (inAsia ? 'var(--warn)' : 'var(--panel)') + '" fill-opacity="' + (inAsia ? '0.2' : '0.5') + '" stroke="' + (inAsia ? 'var(--warn)' : 'var(--border)') + '" stroke-dasharray="' + (inAsia ? 'none' : '3,2') + '" stroke-width="1.2"/>'
        + '<text x="' + (rx + 24) + '" y="186" text-anchor="middle" fill="' + (inAsia ? 'var(--ink)' : 'var(--muted)') + '" font-size="10" font-weight="700" font-family="monospace">' + (inAsia ? 'v' + v : '...') + '</text>';
    }

    var syncStroke = (lvl === 'strong') ? 'var(--accent)' : 'var(--muted)';
    var syncDash = (lvl === 'strong') ? 'none' : '4,3';
    var replLabel = (lvl === 'strong') ? 'Sync Quorum Write' : 'Async Log Ship';

    svg.innerHTML = ''
      // Spectrum bar at top
      + '<text x="16" y="18" fill="var(--muted)" font-size="10" font-weight="700" letter-spacing="0.04em">PRIMARY WRITE REGION (US EAST)</text>'
      + '<text x="332" y="18" fill="var(--muted)" font-size="10" font-weight="700" letter-spacing="0.04em">GEO-REPLICATED READ REGIONS &amp; CLIENT SESSIONS</text>'

      // Primary Box
      + '<rect x="16" y="28" width="252" height="198" rx="8" fill="var(--panel-alt)" stroke="var(--accent)" stroke-width="1.5"/>'
      + '<text x="32" y="50" fill="var(--ink)" font-size="12" font-weight="700">US East · Partition /userId</text>'
      + '<text x="32" y="65" fill="var(--muted)" font-size="10">4-Replica Local ReplicaSet · Latest: LSN ' + (100 + head) + '</text>'
      + primarySlots
      + '<rect x="32" y="122" width="220" height="44" rx="6" fill="var(--panel)" stroke="var(--border)" stroke-width="1"/>'
      + '<text x="42" y="139" fill="var(--muted)" font-size="9.5" font-weight="600">LATEST COMMITTED DOCUMENT</text>'
      + '<text x="42" y="155" fill="var(--accent)" font-size="11" font-weight="700" font-family="monospace">' + labelFor(head) + '</text>'
      + '<text x="32" y="188" fill="var(--muted)" font-size="10">Session Token Issued to Writer:</text>'
      + '<text x="32" y="204" fill="var(--ink)" font-size="10.5" font-weight="700" font-family="monospace">x-ms-session-token: 0#' + (100 + head) + '</text>'

      // Replication arrows
      + '<path d="M 268 95 C 298 95, 300 68, 328 68" stroke="' + syncStroke + '" stroke-width="1.8" stroke-dasharray="' + syncDash + '" fill="none"/>'
      + '<path d="M 268 140 C 298 140, 300 180, 328 180" stroke="' + syncStroke + '" stroke-width="1.8" stroke-dasharray="' + syncDash + '" fill="none"/>'
      + '<text x="298" y="125" text-anchor="middle" fill="var(--muted)" font-size="9" font-weight="700">' + replLabel + '</text>'

      // EU West Region Box
      + '<rect x="330" y="28" width="248" height="92" rx="8" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.3"/>'
      + '<text x="342" y="46" fill="var(--ink)" font-size="11.5" font-weight="700">EU West Replica (LSN ' + (100 + replicaVer) + ')</text>'
      + euSlots
      + '<text x="342" y="106" fill="var(--muted)" font-size="9.5">' + routeNoteA + '</text>'

      // Asia East Region Box
      + '<rect x="330" y="140" width="248" height="86" rx="8" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.3"/>'
      + '<text x="342" y="158" fill="var(--ink)" font-size="11.5" font-weight="700">Asia East Replica (LSN ' + (100 + replicaVer) + ')</text>'
      + asiaSlots
      + '<text x="342" y="214" fill="var(--muted)" font-size="9.5">' + (lvl === 'eventual' && effLag >= 2 ? 'Unordered convergence window' : 'Prefix-ordered log apply') + '</text>'

      // Client A Read Card
      + '<line x1="578" y1="72" x2="612" y2="72" stroke="var(--good)" stroke-width="1.8"/>'
      + '<rect x="612" y="32" width="234" height="84" rx="8" fill="var(--panel)" stroke="var(--good)" stroke-width="1.5"/>'
      + '<text x="624" y="51" fill="var(--ink)" font-size="11" font-weight="700">Client A (Writer Session)</text>'
      + '<text x="624" y="66" fill="var(--muted)" font-size="9.5" font-family="monospace">Token: 0#' + (100 + head) + ' · Cost: ' + ruText.split(' ')[0] + ' RU</text>'
      + '<text x="624" y="86" fill="var(--good)" font-size="11.5" font-weight="700" font-family="monospace">Reads → v' + clientAVer + ' (LSN ' + (100 + clientAVer) + ')</text>'
      + '<text x="624" y="103" fill="var(--muted)" font-size="9.5">' + (clientAVer === head ? 'Read-your-writes satisfied' : 'Stale vs writer head v' + head) + '</text>'

      // Client B Read Card
      + '<line x1="578" y1="183" x2="612" y2="183" stroke="var(--warn)" stroke-width="1.8"/>'
      + '<rect x="612" y="142" width="234" height="84" rx="8" fill="var(--panel)" stroke="' + (lvl === 'eventual' && effLag >= 2 ? 'var(--bad)' : 'var(--border)') + '" stroke-width="1.4"/>'
      + '<text x="624" y="161" fill="var(--ink)" font-size="11" font-weight="700">Client B (Separate Session)</text>'
      + '<text x="624" y="176" fill="var(--muted)" font-size="9.5" font-family="monospace">No prior token · Cost: ' + ruText.split(' ')[0] + ' RU</text>'
      + '<text x="624" y="196" fill="' + (lvl === 'eventual' && effLag >= 2 ? 'var(--bad)' : 'var(--ink)') + '" font-size="11.5" font-weight="700" font-family="monospace">Reads → v' + clientBVer + ' (LSN ' + (100 + clientBVer) + ')</text>'
      + '<text x="624" y="213" fill="var(--muted)" font-size="9.5">' + (lvl === 'strong' ? 'Linearizable global read' : (lvl === 'eventual' && effLag >= 2 ? 'Saw v' + clientBVer + ' before v' + (clientBVer - 1) + '!' : 'Consistent up to local LSN')) + '</text>'

      // Footer note
      + '<text x="16" y="246" fill="var(--muted)" font-size="10">Guarantee order: Strong (Linearizable, 2x RU) → Bounded Staleness (K/T window, 2x RU) → Session (RYW, 1x RU) → Consistent Prefix (Ordered, 1x RU) → Eventual (1x RU)</text>';
  }

  lvlBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      lvlBtns.forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      state.level = btn.getAttribute('data-level');
      render();
    });
  });

  lagSlider.addEventListener('input', function () {
    state.lag = parseInt(lagSlider.value, 10);
    render();
  });

  writeBtn.addEventListener('click', function () {
    state.headVer += 1;
    render();
  });

  render();
})();
</script>
</body>
</html>
```

### The Five Levels

| Level | Guarantee | Analogy |
| ----- | --------- | ------- |
| **Strong** | Linearizable reads (always latest write) | Single-node SQL |
| **Bounded Staleness** | Reads lag by at most K versions or T seconds | "Almost strong, with a window" |
| **Session** | Within a session: read-your-writes, monotonic reads | Default. Most apps need this |
| **Consistent Prefix** | Reads see writes in order (no gaps) but may be stale | "In order, but delayed" |
| **Eventual** | No ordering guarantee; reads may be stale | Redis replication |

### When to Use Each

| Level | Use Case | RU Cost |
| ----- | -------- | ------- |
| **Strong** | Financial transactions, inventory counts | 2x reads |
| **Bounded Staleness** | Leaderboards (near real-time, ordered) | 2x reads |
| **Session** | User profiles, shopping carts (default) | 1x reads |
| **Consistent Prefix** | Social feeds, status updates | 1x reads |
| **Eventual** | View counters, analytics, non-critical data | 1x reads |

### Multi-Region with Strong Consistency

```
Strong consistency + multi-region:
  - Write to primary region
  - Wait for ALL replicas to acknowledge
  - Increases latency (cross-region round-trip)
  - RU cost doubles for reads

Session consistency (recommended default):
  - Write to primary region
  - Async replicate to other regions
  - Within same session: read-your-writes guaranteed
  - Other sessions: may see slightly stale data
```

---

## Azure Cache for Redis

Managed Redis service.

| Feature | Details | ElastiCache Equivalent |
| ------- | ------- | ---------------------- |
| **Tiers** | Basic, Standard, Premium, Enterprise, Enterprise Flash | Node types |
| **Clustering** | Supported (Premium, Enterprise) | Redis Cluster |
| **Geo-replication** | Active-active (Enterprise), passive (Premium) | Global Datastore |
| **Persistence** | RDB + AOF (Premium+) | RDB + AOF |
| **TLS** | Always on | Optional |
| **VNet** | Premium+ | Yes |

### Enterprise Tier (Redis Enterprise)

```
Features beyond open-source Redis:
  - Active-active geo-replication (write anywhere)
  - RediSearch (full-text search)
  - RedisJSON (native JSON support)
  - RedisTimeSeries (time-series data)
  - RedisBloom (probabilistic data structures)
  - Flash tier (SSDs extend memory, lower cost for large datasets)
```

---

## Comparison

| Feature | Azure SQL | Cosmos DB | Azure Cache for Redis |
| ------- | --------- | --------- | --------------------- |
| **Type** | Relational (SQL Server) | Multi-model (document, graph, etc.) | In-memory cache |
| **Consistency** | Strong (ACID) | 5 tunable levels | Eventual (replication) |
| **Scale** | Vertical + read replicas | Horizontal (partition key) | Vertical + clustering |
| **Global** | Active geo-replication | Multi-region, multi-write | Active-active (Enterprise) |
| **Pricing** | DTU, vCore, or serverless | RU/s + storage | Tier-based |
| **Best for** | SQL Server workloads, relational data | Global apps, flexible schema | Caching, sessions, real-time |

---

## Common Interview Questions

1. **Explain Cosmos DB's five consistency levels.** Strong: always latest. Bounded Staleness: lag by K versions or T seconds. Session: read-your-writes within session (default). Consistent Prefix: in-order but may be stale. Eventual: no guarantees.

2. **When would you use Session vs Strong consistency?** Session for most apps (shopping cart, user profile -- user sees their own writes, others may be slightly stale). Strong for financial transactions or inventory where stale reads are unacceptable (costs 2x RUs).

3. **What are Request Units (RUs)?** Cosmos DB's throughput currency. 1 RU = one point read of a 1 KB item. Writes cost ~5x more than reads. Cross-partition queries cost more. You provision RU/s per container or use serverless.

4. **How do you choose a Cosmos DB partition key?** High cardinality (many distinct values), matches primary query pattern, even distribution. Bad: status fields (few values), timestamps (all writes to one partition). Good: userId, tenantId, deviceId.

5. **Cosmos DB vs DynamoDB?** Cosmos DB: 5 consistency levels, multi-model (document, graph, Cassandra), multi-write across regions. DynamoDB: simpler (strong or eventual), single model (key-value/document), single-write region (Global Tables for multi-region). Cosmos DB is more flexible; DynamoDB is simpler.

6. **What is Cosmos DB's change feed?** An ordered log of changes to a container, similar to DynamoDB Streams or Kafka topics. Use for: event-driven processing, maintaining materialized views, real-time analytics, and triggering Azure Functions.
