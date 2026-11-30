# GCP Database Services

GCP's database portfolio includes Cloud SQL for managed PostgreSQL/MySQL, Spanner for globally distributed SQL, Firestore for serverless documents, and Bigtable for wide-column analytics. Spanner is GCP's crown jewel -- the only production-grade globally consistent SQL database.

---

## Table of Contents

1. [Cloud SQL](#cloud-sql)
2. [Cloud Spanner](#cloud-spanner)
3. [Firestore](#firestore)
4. [Cloud Bigtable](#cloud-bigtable)
5. [AlloyDB](#alloydb)
6. [Comparison](#comparison)
7. [Common Interview Questions](#common-interview-questions)

---

## Cloud SQL

Managed PostgreSQL, MySQL, and SQL Server.

| Feature | Details | AWS Equivalent |
| ------- | ------- | -------------- |
| **Engines** | PostgreSQL, MySQL, SQL Server | RDS |
| **Max storage** | 64 TB | 64 TB (RDS) |
| **Read replicas** | Up to 10 (cross-region supported) | Up to 15 |
| **HA** | Regional (automatic failover, 2 zones) | Multi-AZ |
| **Backups** | Automated daily + on-demand + PITR | Same |
| **Connectivity** | Private IP (VPC), Cloud SQL Auth Proxy | VPC, RDS Proxy |
| **IAM auth** | IAM database authentication | IAM DB auth |

### Cloud SQL Auth Proxy

```
App -> Cloud SQL Auth Proxy (sidecar) -> Cloud SQL instance
  - Handles SSL/TLS automatically
  - IAM-based authentication
  - No need to manage SSL certificates
  - Works from GKE, Cloud Run, Compute Engine
```

---

## Cloud Spanner

Globally distributed, strongly consistent SQL database. The only database that provides external consistency (linearizability) at global scale.

### TrueTime

```
GPS receivers + atomic clocks in every GCP data center
  -> Bounded clock uncertainty (~7ms)
  -> Spanner waits for uncertainty to pass before confirming commit
  -> Guarantees: if T1 commits before T2 starts, T2 sees T1's writes

No other cloud provider has this capability.
```

### Architecture & TrueTime Interactive Explorer

Spanner separates stateless compute nodes from **Colossus** (Google's distributed filesystem), partitioning tables by primary-key range into **splits** where each split is managed by an independent cross-zone/region **Paxos** group. Explore how TrueTime's bounded uncertainty `[earliest, latest]` (`2ε`) and **commit-wait** guarantee global external consistency without cross-shard coordination:

```html preview title="Spanner TrueTime Commit-Wait & Paxos Split Explorer"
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
  .controls {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
    gap: 10px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 10px 12px; align-items: center;
  }
  .ctrl-group { display: flex; flex-direction: column; gap: 4px; }
  .ctrl-top { display: flex; justify-content: space-between; align-items: baseline; font-size: 11.5px; font-weight: 600; }
  .ctrl-val { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--accent); font-weight: 700; }
  input[type="range"] { width: 100%; accent-color: var(--accent); cursor: pointer; margin: 0; }
  .presets { display: flex; flex-wrap: wrap; gap: 6px; }
  .btn {
    padding: 5px 9px; border-radius: 6px; border: 1px solid var(--border);
    background: var(--panel-alt); color: var(--ink); font-size: 11px; font-weight: 600;
    cursor: pointer; transition: border-color 0.15s, background 0.15s;
  }
  .btn:hover { border-color: var(--accent); }
  .btn.active { background: var(--accent); color: #fff; border-color: var(--accent); }
  .canvas-card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 8px 10px;
  }
  svg { display: block; width: 100%; height: auto; }
  .kpis {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 165px), 1fr));
    gap: 8px;
  }
  .kpi {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px;
  }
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
  <div class="controls">
    <div class="ctrl-group">
      <div class="ctrl-top">
        <span>TrueTime Uncertainty (ε)</span>
        <span class="ctrl-val" id="epsLabel">±3.5 ms (2ε = 7.0 ms)</span>
      </div>
      <input id="epsSlider" type="range" min="1" max="12" step="0.5" value="3.5" aria-label="TrueTime clock uncertainty epsilon in milliseconds" />
    </div>
    <div class="ctrl-group">
      <div class="ctrl-top">
        <span>NTP Skew on EU Leader (No TrueTime)</span>
        <span class="ctrl-val" id="ntpLabel">-28 ms lag</span>
      </div>
      <input id="ntpSlider" type="range" min="0" max="60" step="2" value="28" aria-label="NTP clock lag in milliseconds" />
    </div>
    <div class="ctrl-group">
      <div class="ctrl-top"><span>Hardware / Failure Presets</span></div>
      <div class="presets">
        <button type="button" class="btn active" data-eps="3.5" data-ntp="28">Normal GPS+Atomic</button>
        <button type="button" class="btn" data-eps="7.0" data-ntp="28">GPS Antenna Fail (Atomic Holdover)</button>
        <button type="button" class="btn" data-eps="1.5" data-ntp="4">Tight Skew</button>
      </div>
    </div>
  </div>

  <div class="canvas-card">
    <svg id="viz" viewBox="0 0 860 284" role="img" aria-label="Spanner TrueTime commit-wait timeline compared with NTP skew and Paxos split architecture"></svg>
  </div>

  <div class="kpis">
    <div class="kpi">
      <div class="kpi-label">T1 TT.now() [earliest, latest]</div>
      <div class="kpi-val" id="kpiWindow">[14.5, 21.5] ms</div>
      <div class="kpi-sub" id="kpiWait">Commit-wait 2ε = 7.0 ms</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Spanner External Consistency</div>
      <div class="kpi-val good" id="kpiSpanner">s₁ (21.5) &lt; s₂ (33.5)</div>
      <div class="kpi-sub">Guaranteed s₁ &lt; s₂ across regions</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Effective T1 Commit Latency</div>
      <div class="kpi-val" id="kpiLatency">10.0 ms</div>
      <div class="kpi-sub" id="kpiLatencySub">Paxos RTT (10ms) overlaps 2ε wait</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Standard NTP DB Comparison</div>
      <div class="kpi-val bad" id="kpiNtp">ANOMALY: s₂ (2.0) &lt; s₁ (18.0)</div>
      <div class="kpi-sub" id="kpiNtpSub">T2 snapshot misses T1 write</div>
    </div>
  </div>
</div>

<script>
(function () {
  var epsSlider = document.getElementById('epsSlider');
  var ntpSlider = document.getElementById('ntpSlider');
  var presetBtns = document.querySelectorAll('.presets .btn');
  var svg = document.getElementById('viz');

  var T1_START = 18;      // Real wall-clock ms when T1 prepares commit on Split A (US)
  var PAXOS_RTT = 10;     // Intra-region / multi-zone Paxos quorum replication ms
  var HANDOFF_GAP = 2;    // Client causal trigger from T1 ACK -> T2 start on Split B (EU)

  function xOf(ms) {
    // Timeline spans 0..80 ms across x = 195..835 (640px = 8px/ms)
    return 195 + ms * 8;
  }

  function render() {
    var eps = parseFloat(epsSlider.value);
    var ntpLag = parseFloat(ntpSlider.value);

    document.getElementById('epsLabel').textContent = '±' + eps.toFixed(1) + ' ms (2ε = ' + (2 * eps).toFixed(1) + ' ms)';
    document.getElementById('ntpLabel').textContent = (ntpLag === 0 ? '0 ms skew' : '-' + ntpLag.toFixed(0) + ' ms lag');

    var t1Earliest = T1_START - eps;
    var t1Latest = T1_START + eps;
    var s1 = t1Latest; // Spanner picks s1 >= TT.now().latest
    var commitWaitEnd = T1_START + 2 * eps; // Real time when TT.now().earliest >= s1
    var t1Ack = T1_START + Math.max(PAXOS_RTT, 2 * eps);
    var effLatency = t1Ack - T1_START;

    var t2Start = t1Ack + HANDOFF_GAP;
    var s2 = t2Start + eps; // EU leader picks s2 = TT.now().latest

    // Standard NTP database without commit-wait: commits after Paxos RTT (10ms) with local clock
    var ntpT1Commit = T1_START;
    var ntpT2Wall = T1_START + PAXOS_RTT + HANDOFF_GAP; // 30 ms real time
    var ntpS2 = ntpT2Wall - ntpLag;
    var ntpConsistent = ntpS2 > ntpT1Commit;

    document.getElementById('kpiWindow').textContent = '[' + t1Earliest.toFixed(1) + ', ' + t1Latest.toFixed(1) + '] ms';
    document.getElementById('kpiWait').textContent = 'Commit-wait 2ε = ' + (2 * eps).toFixed(1) + ' ms';
    document.getElementById('kpiSpanner').textContent = 's₁ (' + s1.toFixed(1) + ') < s₂ (' + s2.toFixed(1) + ')';
    document.getElementById('kpiLatency').textContent = effLatency.toFixed(1) + ' ms';
    document.getElementById('kpiLatencySub').textContent = (2 * eps <= PAXOS_RTT)
      ? '2ε hidden inside ' + PAXOS_RTT + 'ms Paxos quorum!'
      : 'Wait adds +' + (2 * eps - PAXOS_RTT).toFixed(1) + 'ms past Paxos RTT';

    var kpiNtp = document.getElementById('kpiNtp');
    var kpiNtpSub = document.getElementById('kpiNtpSub');
    if (ntpConsistent) {
      kpiNtp.className = 'kpi-val good';
      kpiNtp.textContent = 'OK: s₂ (' + ntpS2.toFixed(1) + ') > s₁ (' + ntpT1Commit.toFixed(1) + ')';
      kpiNtpSub.textContent = 'NTP skew smaller than causal gap (' + (PAXOS_RTT + HANDOFF_GAP) + 'ms)';
    } else {
      kpiNtp.className = 'kpi-val bad';
      kpiNtp.textContent = 'ANOMALY: s₂ (' + ntpS2.toFixed(1) + ') ≤ s₁ (' + ntpT1Commit.toFixed(1) + ')';
      kpiNtpSub.textContent = 'T2 timestamp precedes T1 — stale read!';
    }

    var ticks = '';
    for (var m = 0; m <= 80; m += 10) {
      var tx = xOf(m);
      ticks += '<line x1="' + tx + '" y1="22" x2="' + tx + '" y2="164" stroke="var(--border)" stroke-dasharray="2,3" stroke-width="1"/>';
      ticks += '<text x="' + tx + '" y="16" text-anchor="middle" fill="var(--muted)" font-size="10" font-family="monospace">' + m + 'ms</text>';
    }

    var xT1 = xOf(T1_START);
    var xE1 = xOf(Math.max(0, t1Earliest));
    var xL1 = xOf(t1Latest);
    var xPaxosEnd = xOf(T1_START + PAXOS_RTT);
    var xWaitEnd = xOf(commitWaitEnd);
    var xAck = xOf(t1Ack);
    var xT2 = xOf(t2Start);
    var xE2 = xOf(t2Start - eps);
    var xS2 = xOf(Math.min(79, s2));

    var ntpX1 = xOf(ntpT1Commit);
    var ntpX2 = xOf(Math.max(1, Math.min(79, ntpS2)));

    svg.innerHTML = ''
      + ticks
      // Lane labels
      + '<text x="10" y="45" fill="var(--ink)" font-size="11.5" font-weight="700">T1: Split A (us-central1)</text>'
      + '<text x="10" y="60" fill="var(--muted)" font-size="10">Paxos Leader · Write User #42</text>'
      + '<text x="10" y="102" fill="var(--ink)" font-size="11.5" font-weight="700">T2: Split B (europe-west1)</text>'
      + '<text x="10" y="117" fill="var(--muted)" font-size="10">Causal write after T1 ACK</text>'
      + '<text x="10" y="150" fill="var(--ink)" font-size="11" font-weight="700">NTP Clock DB (No Wait)</text>'
      + '<line x1="188" y1="22" x2="188" y2="166" stroke="var(--border)" stroke-width="1.2"/>'

      // T1 TT.now() uncertainty bracket
      + '<rect x="' + xE1 + '" y="30" width="' + Math.max(4, xL1 - xE1) + '" height="14" rx="3" fill="var(--accent)" fill-opacity="0.18" stroke="var(--accent)" stroke-width="1"/>'
      + '<text x="' + ((xE1 + xL1) / 2) + '" y="40" text-anchor="middle" fill="var(--accent)" font-size="9.5" font-weight="700">TT [e, l]</text>'

      // Paxos RTT bar & Commit-Wait 2e bar
      + '<rect x="' + xT1 + '" y="48" width="' + (xPaxosEnd - xT1) + '" height="10" rx="2" fill="var(--good)" fill-opacity="0.3" stroke="var(--good)" stroke-width="1"/>'
      + '<text x="' + ((xT1 + xPaxosEnd) / 2) + '" y="56" text-anchor="middle" fill="var(--ink)" font-size="8.5" font-weight="600">Paxos</text>'
      + '<rect x="' + xT1 + '" y="61" width="' + Math.max(4, xWaitEnd - xT1) + '" height="11" rx="2" fill="var(--warn)" fill-opacity="0.32" stroke="var(--warn)" stroke-width="1"/>'
      + '<text x="' + (xWaitEnd + 4) + '" y="70" fill="var(--warn)" font-size="9.5" font-weight="700">2ε wait → ACK @ ' + t1Ack.toFixed(1) + 'ms</text>'

      // s1 marker
      + '<line x1="' + xL1 + '" y1="26" x2="' + xL1 + '" y2="76" stroke="var(--accent)" stroke-width="2"/>'
      + '<circle cx="' + xL1 + '" cy="30" r="3.5" fill="var(--accent)"/>'
      + '<text x="' + (xL1 + 4) + '" y="29" fill="var(--accent)" font-size="10" font-weight="700" font-family="monospace">s₁=' + s1.toFixed(1) + '</text>'

      // Causal arrow T1 ACK -> T2 Start
      + '<path d="M ' + xAck + ' 72 L ' + xT2 + ' 92" stroke="var(--muted)" stroke-width="1.4" stroke-dasharray="3,2" fill="none"/>'
      + '<circle cx="' + xAck + '" cy="72" r="3" fill="var(--good)"/>'

      // T2 TT.now() & s2 marker
      + '<rect x="' + xE2 + '" y="93" width="' + Math.max(4, xS2 - xE2) + '" height="14" rx="3" fill="var(--good)" fill-opacity="0.2" stroke="var(--good)" stroke-width="1"/>'
      + '<line x1="' + xS2 + '" y1="89" x2="' + xS2 + '" y2="120" stroke="var(--good)" stroke-width="2"/>'
      + '<circle cx="' + xS2 + '" cy="93" r="3.5" fill="var(--good)"/>'
      + '<text x="' + (xS2 + 5) + '" y="103" fill="var(--good)" font-size="10" font-weight="700" font-family="monospace">s₂=' + s2.toFixed(1) + ' (s₂ &gt; s₁)</text>'

      // NTP comparison lane
      + '<line x1="195" y1="146" x2="835" y2="146" stroke="var(--border)" stroke-width="1.5"/>'
      + '<circle cx="' + ntpX1 + '" cy="146" r="4.5" fill="var(--accent)"/>'
      + '<text x="' + ntpX1 + '" y="161" text-anchor="middle" fill="var(--muted)" font-size="9.5" font-family="monospace">T1=' + ntpT1Commit.toFixed(0) + 'ms</text>'
      + '<circle cx="' + ntpX2 + '" cy="146" r="5" fill="' + (ntpConsistent ? 'var(--good)' : 'var(--bad)') + '"/>'
      + '<text x="' + ntpX2 + '" y="138" text-anchor="middle" fill="' + (ntpConsistent ? 'var(--good)' : 'var(--bad)') + '" font-size="9.5" font-weight="700" font-family="monospace">T2_ntp=' + ntpS2.toFixed(0) + 'ms</text>'

      // Divider & Architecture Diagram (replaces broken ASCII box)
      + '<line x1="10" y1="176" x2="850" y2="176" stroke="var(--border)" stroke-width="1"/>'
      + '<text x="10" y="193" fill="var(--muted)" font-size="10" font-weight="700" letter-spacing="0.05em">SPANNER COMPUTE NODES, KEY-RANGE PAXOS SPLITS &amp; COLOSSUS STORAGE</text>'

      // Compute + Paxos Split Boxes
      + '<rect x="12" y="201" width="260" height="44" rx="6" fill="var(--panel-alt)" stroke="var(--accent)" stroke-width="1.3"/>'
      + '<text x="22" y="217" fill="var(--ink)" font-size="11" font-weight="700">Split A: Primary Key [1 .. 5000)</text>'
      + '<text x="22" y="233" fill="var(--muted)" font-size="10" font-family="monospace">Paxos Group 1 · Leader: Node us-central1</text>'

      + '<rect x="296" y="201" width="260" height="44" rx="6" fill="var(--panel-alt)" stroke="var(--good)" stroke-width="1.3"/>'
      + '<text x="306" y="217" fill="var(--ink)" font-size="11" font-weight="700">Split B: Primary Key [5000 .. ∞)</text>'
      + '<text x="306" y="233" fill="var(--muted)" font-size="10" font-family="monospace">Paxos Group 2 · Leader: Node europe-west1</text>'

      + '<rect x="580" y="201" width="268" height="44" rx="6" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.2"/>'
      + '<text x="590" y="217" fill="var(--ink)" font-size="11" font-weight="700">Auto-Split / Merge &amp; GPS+Atomic</text>'
      + '<text x="590" y="233" fill="var(--muted)" font-size="10">Stateless compute scales independently</text>'

      // Colossus Storage Layer
      + '<line x1="142" y1="245" x2="142" y2="256" stroke="var(--muted)" stroke-width="1.2"/>'
      + '<line x1="426" y1="245" x2="426" y2="256" stroke="var(--muted)" stroke-width="1.2"/>'
      + '<line x1="714" y1="245" x2="714" y2="256" stroke="var(--muted)" stroke-width="1.2"/>'
      + '<rect x="12" y="256" width="836" height="24" rx="5" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.2"/>'
      + '<text x="430" y="272" text-anchor="middle" fill="var(--ink)" font-size="10.5" font-weight="700">Colossus Distributed Filesystem — Immutable SSTables replicated across zones &amp; regions</text>';
  }

  epsSlider.addEventListener('input', function () {
    presetBtns.forEach(function (b) { b.classList.remove('active'); });
    render();
  });
  ntpSlider.addEventListener('input', function () {
    presetBtns.forEach(function (b) { b.classList.remove('active'); });
    render();
  });
  presetBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      presetBtns.forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      epsSlider.value = btn.getAttribute('data-eps');
      ntpSlider.value = btn.getAttribute('data-ntp');
      render();
    });
  });

  render();
})();
</script>
</body>
</html>
```

**Splits (partitions):**

- Data is partitioned dynamically by primary key range into **splits**
- Each split is replicated across Availability Zones or regions via an independent **Paxos** state machine with a lease-holding leader
- Splits automatically split and merge based on byte size and QPS hotspots without application resharding

### Key Features

| Feature | Details |
| ------- | ------- |
| **Consistency** | External consistency (strongest possible) |
| **SQL** | Full ANSI SQL with JOINs, indexes, secondary indexes |
| **Availability** | 99.999% SLA (regional + multi-region) |
| **Scale** | Linear scale by adding nodes (no resharding) |
| **Interleaved tables** | Co-locate parent-child rows for locality |
| **Change streams** | Real-time change data capture |
| **Pricing** | $0.90/node/hour (min 1 node), $0.30/GB/month storage |

### Interleaved Tables

```sql
CREATE TABLE Users (
  UserId INT64 NOT NULL,
  Name STRING(100),
) PRIMARY KEY (UserId);

CREATE TABLE Orders (
  UserId INT64 NOT NULL,
  OrderId INT64 NOT NULL,
  Total NUMERIC,
) PRIMARY KEY (UserId, OrderId),
  INTERLEAVE IN PARENT Users ON DELETE CASCADE;

-- Orders for a user are physically co-located with the user row
-- JOIN between Users and Orders is local (no network hop)
```

### When to Use Spanner

| Use Spanner | Don't Use Spanner |
| ----------- | ----------------- |
| Global strong consistency required | Small single-region app (use Cloud SQL) |
| Data > single machine (10+ TB) | Cost-sensitive projects ($0.90/node/hr) |
| Financial transactions across regions | Need full PostgreSQL compatibility |
| 99.999% availability required | Simple CRUD with low traffic |

---

## Firestore

Serverless, scalable document database with real-time sync.

| Feature | Details | AWS Equivalent |
| ------- | ------- | -------------- |
| **Data model** | Document-collection hierarchy | DynamoDB (loosely) |
| **Consistency** | Strong (single region), eventual (multi-region reads) | DynamoDB (configurable) |
| **Real-time** | Built-in real-time listeners (onSnapshot) | DynamoDB Streams + custom |
| **Offline** | Built-in offline persistence (mobile/web) | AppSync (GraphQL) |
| **Scaling** | Automatic (serverless) | Automatic (serverless) |
| **Queries** | Composite indexes, collection group queries | GSI/LSI |
| **Transactions** | Multi-document ACID transactions | DynamoDB transactions |
| **Max document** | 1 MB | 400 KB (DynamoDB) |

### Firestore vs Realtime Database

| Feature | Firestore | Realtime Database |
| ------- | --------- | ----------------- |
| **Data model** | Documents + collections | Single JSON tree |
| **Queries** | Composite, inequality, array-contains | Limited (no compound) |
| **Scaling** | Automatic | Manual sharding |
| **Offline** | Yes (mobile + web) | Yes (mobile) |
| **Pricing** | Per operation | Per bandwidth + storage |
| **Recommendation** | New projects | Legacy or very simple real-time |

---

## Cloud Bigtable

Wide-column NoSQL for analytical and operational workloads at petabyte scale.

| Feature | Details |
| ------- | ------- |
| **Data model** | Wide-column (row key + column families + timestamps) |
| **Scale** | Petabytes, millions of QPS |
| **Latency** | Single-digit milliseconds |
| **API** | HBase-compatible |
| **Use cases** | Time-series, IoT, analytics, ad-tech, financial data |

### Row Key Design

```
Good row keys:
  "device#12345#2024-01-15T08:30:00"  (entity + timestamp)
  -- Enables range scans for a device's data over time

Bad row keys:
  "2024-01-15T08:30:00#device#12345"  (timestamp first)
  -- All writes go to same region (hot spotting)
  -- Prefix timestamp causes sequential writes to one node

  Sequential integers: 1, 2, 3, ...
  -- Same problem: all writes to one region
```

---

## AlloyDB

PostgreSQL-compatible database with Spanner-grade HA and 100x faster analytical queries.

| Feature | Details |
| ------- | ------- |
| **Compatibility** | Full PostgreSQL (wire protocol, extensions) |
| **HA** | 99.99% SLA, cross-zone replication |
| **Performance** | 4x faster transactional, 100x faster analytical vs standard PG |
| **Columnar engine** | Auto-built columnar cache for analytical queries |
| **AI** | Built-in vector search (pgvector) with hardware acceleration |
| **Pricing** | Higher than Cloud SQL, lower than Spanner |

**When to use:** Need PostgreSQL compatibility with better performance and HA than Cloud SQL, but don't need Spanner's global distribution.

---

## Comparison

| Feature | Cloud SQL | Spanner | Firestore | Bigtable | AlloyDB |
| ------- | --------- | ------- | --------- | -------- | ------- |
| **Type** | RDBMS | Distributed SQL | Document | Wide-column | RDBMS |
| **SQL** | Full PG/MySQL | Google SQL | No (document API) | No (HBase API) | Full PG |
| **Consistency** | Strong | External (global) | Strong (regional) | Strong (row-level) | Strong |
| **Scale** | Vertical | Horizontal (add nodes) | Automatic | Horizontal (add nodes) | Vertical + read replicas |
| **Max size** | 64 TB | Unlimited | 1 MB/doc | Unlimited | 64 TB |
| **Serverless** | No | No | Yes | No | No |
| **SLA** | 99.95% | 99.999% | 99.999% | 99.999% | 99.99% |
| **Best for** | Traditional apps | Global apps, finance | Mobile, web, real-time | Analytics, IoT, time-series | PG apps needing better perf |

---

## Common Interview Questions

1. **What makes Spanner unique?** TrueTime (GPS + atomic clocks) provides globally bounded clock uncertainty, enabling external consistency. No other database offers this. Combined with automatic sharding, linear scaling, and 99.999% SLA.

2. **When would you use Spanner vs Cloud SQL?** Spanner for global distribution, strong consistency across regions, and horizontal scaling. Cloud SQL for single-region apps that fit on one machine, full PostgreSQL/MySQL compatibility, and lower cost.

3. **How does Firestore differ from DynamoDB?** Firestore has built-in real-time listeners, offline persistence, and a document-collection hierarchy. DynamoDB has more flexible pricing (on-demand vs provisioned), single-table design patterns, and DAX caching. Firestore is better for mobile/web; DynamoDB for backend services.

4. **What is Bigtable's row key design best practice?** Avoid monotonically increasing keys (hot spotting). Use composite keys with entity ID first, then timestamp. Reverse timestamps for recent-first queries. Design keys to distribute writes evenly across nodes.

5. **What is AlloyDB?** PostgreSQL-compatible database with better performance (4x transactional, 100x analytical) and higher HA (99.99%) than Cloud SQL. Has a columnar engine for analytics and built-in vector search. More expensive than Cloud SQL, less capable than Spanner.
