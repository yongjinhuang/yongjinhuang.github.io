# Apache Kafka Deep Dive

Kafka is the dominant event streaming platform, used by LinkedIn (its creator), Netflix, Uber, Airbnb, and thousands of companies. It is not a traditional message queue -- it is a **distributed commit log** that enables event sourcing, stream processing, and real-time data pipelines.

---

## Table of Contents

1. [Core Concepts](#core-concepts)
2. [Architecture](#architecture)
3. [Topics and Partitions](#topics-and-partitions)
4. [Producers](#producers)
5. [Consumer Groups](#consumer-groups)
6. [Replication and ISR](#replication-and-isr)
7. [Exactly-Once Semantics](#exactly-once-semantics)
8. [Log Compaction](#log-compaction)
9. [Kafka Streams](#kafka-streams)
10. [Kafka Connect](#kafka-connect)
11. [KRaft Mode](#kraft-mode)
12. [Performance Tuning](#performance-tuning)
13. [Common Interview Questions](#common-interview-questions)

---

## Core Concepts

```
+--Producer--+     +----Kafka Cluster----+     +--Consumer Group--+
| App writes | --> | Topic: "orders"     | --> | Service A        |
| events     |     | Partition 0: [1][2] |     |  Consumer A1 (P0)|
+------------+     | Partition 1: [3][4] |     |  Consumer A2 (P1)|
                   | Partition 2: [5][6] |     +------------------+
                   +---------------------+     +--Consumer Group--+
                                               | Service B        |
                                               |  Consumer B1(all)|
                                               +------------------+
```

| Concept | Description |
| ------- | ----------- |
| **Topic** | Named feed of messages (like a table) |
| **Partition** | Ordered, immutable sequence of records within a topic |
| **Offset** | Sequential ID of a record within a partition |
| **Broker** | A Kafka server that stores partitions |
| **Producer** | Writes records to topics |
| **Consumer** | Reads records from topics |
| **Consumer Group** | Set of consumers that share the work of reading a topic |

---

## Architecture

```mermaid
flowchart TD
    subgraph Kafka["APACHE KAFKA CLUSTER (Replication Factor = 2)"]
        B1["Broker 1<br/>Topic 'orders': P0 (Leader), P1 (Follower)"]
        B2["Broker 2<br/>Topic 'orders': P0 (Follower), P2 (Leader)"]
        B3["Broker 3<br/>Topic 'orders': P1 (Leader), P2 (Follower)"]
        KRaft["KRaft Consensus Controller Quorum (Replaces ZooKeeper)<br/>Manages partition metadata, ISR leader election, cluster config"]
        KRaft --> B1 & B2 & B3
    end
```

### How Data Flows

```
Producer writes to partition leader:
  Producer -> Broker 1 (P0 Leader) -> append to log -> replicate to Broker 2 (P0 Follower)

Consumer reads from partition leader:
  Consumer -> Broker 1 (P0 Leader) -> read from offset 42

  (Kafka 2.4+: consumers can read from closest replica with rack-aware config)
```

---

## Topics and Partitions

### Partition Strategy

```
Topic: "orders" with 6 partitions

Producer sends: { key: "user-123", value: { order_id: "abc" } }
  -> murmur2("user-123") % 6 = partition 3
  -> All events for user-123 go to partition 3 (strictly ordered per key!)

Producer sends: { key: null, value: { ... } }
  -> Sticky Partitioner (Kafka 2.4+, KIP-480; Adaptive Sticky in 3.3+, KIP-794):
     sticks to ONE partition until its ProducerBatch fills (`batch.size`) or `linger.ms`
     expires, then switches to another partition (far lower latency & fewer small batches
     than pre-2.4 per-record round-robin; still no cross-batch ordering guarantee)
```

### How Many Partitions?

```
Rule of thumb:
  partitions = max(T/P, T/C)

  T = target throughput (MB/s)
  P = throughput per producer partition (~10 MB/s)
  C = throughput per consumer partition (~25 MB/s)

  Example: 100 MB/s target
    Producer: 100/10 = 10 partitions
    Consumer: 100/25 = 4 partitions
    Answer: 10 partitions (take the max)

More partitions:
  + More parallelism (more consumers)
  + Higher throughput
  - More file handles and memory per broker
  - Longer leader election time
  - Higher end-to-end latency

Start with: num_partitions = 2 * expected_consumer_count
```

### Retention

```
# Time-based retention (default: 7 days)
log.retention.hours=168

# Size-based retention
log.retention.bytes=1073741824  # 1 GB per partition

# Compact (keep latest value per key)
log.cleanup.policy=compact
```

---

## Producers

### Key Configuration

| Config | Default | Description |
| ------ | ------- | ----------- |
| `acks` | `all` (Kafka 3.0+) | `0`: fire-and-forget, `1`: leader ACK, `all`: all ISR ACK |
| `retries` | MAX_INT | Number of retries on failure |
| `enable.idempotence` | `true` (3.0+) | Prevents duplicate writes on retry |
| `batch.size` | 16 KB | Max batch size before sending |
| `linger.ms` | 0 | Wait time to fill batch (trade latency for throughput) |
| `compression.type` | none | `gzip`, `snappy`, `lz4`, `zstd` |
| `max.in.flight.requests` | 5 | Max unacked requests per connection |

### Producer Guarantees

```
acks=0:   Fire and forget. Fastest. Messages can be lost.
acks=1:   Leader writes to local log, ACKs. Message lost if leader crashes
          before replication.
acks=all: All ISR replicas ACK. Safest. Combined with min.insync.replicas=2,
          guarantees no data loss even if one broker dies.
```

---

## Consumer Groups

```
Topic: "orders" (4 partitions: P0, P1, P2, P3)

Consumer Group "billing":
  Consumer B1 -> reads P0, P1
  Consumer B2 -> reads P2, P3

Consumer Group "shipping":
  Consumer S1 -> reads P0, P1, P2, P3 (single consumer gets all)

Rules:
  - Each partition assigned to exactly ONE consumer in a group
  - One consumer can read from MULTIPLE partitions
  - Max useful consumers = number of partitions
  - Adding a consumer beyond partition count = idle consumer
```

### Rebalancing

When a consumer joins, leaves, or crashes, partitions are redistributed.

```
Before: B1 -> [P0, P1, P2, P3]   (one consumer, all partitions)
Add B2: B1 -> [P0, P1], B2 -> [P2, P3]   (rebalanced)
B1 dies: B2 -> [P0, P1, P2, P3]   (rebalanced, B2 takes over)
```

| Strategy | How | Trade-off |
| -------- | --- | --------- |
| **Eager** | Revoke all partitions, reassign | Simpler, but causes a "stop-the-world" pause |
| **Cooperative Sticky** | Only move partitions that need to move | Minimal disruption, preferred |

### Offset Management

```
Consumer reads messages -> processes -> commits offset

Auto-commit (default):
  offsets committed every 5 seconds automatically
  Risk: processing may fail after auto-commit -> message lost

Manual commit:
  consumer.commitSync()  -- after successful processing
  Safer: only commit after processing succeeds
```

### Consumer Lag

```
Consumer lag = latest offset - committed offset

Topic "orders" P0:
  Latest offset:    1000
  Committed offset: 950
  Lag: 50 messages

High lag = consumer is falling behind = potential issue
Monitor with: kafka-consumer-groups.sh --describe --group billing
```

### Interactive Partition Log, Cooperative Sticky Rebalance & Lag Visualizer

Scale consumers up or down, switch between `CooperativeStickyAssignor` and `Eager` rebalance protocols, and produce/commit offsets to observe partition assignment invariants, idle consumers (`consumers > partitions`), and consumer lag (`LEO - Committed Offset`).

```html preview title="Kafka Partition Log, Cooperative Sticky Rebalance & Consumer Lag Visualizer"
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
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
    font-size: 13px; line-height: 1.45;
  }
  .wrap { padding: 12px 14px; display: flex; flex-direction: column; gap: 9px; }
  .toolbar {
    display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between;
    background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 8px 10px;
  }
  .grp { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
  .lbl { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); margin-right: 2px; }
  button {
    font: inherit; font-size: 11.5px; font-weight: 600; padding: 4px 8px;
    border-radius: 6px; cursor: pointer; border: 1px solid var(--border);
    background: var(--panel-alt); color: var(--ink);
  }
  button:hover:not(:disabled) { border-color: var(--accent); }
  button:disabled { opacity: 0.45; cursor: not-allowed; }
  button.active { background: var(--accent); color: #fff; border-color: var(--accent); }
  .grid {
    display: grid; gap: 10px;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr));
  }
  @media (min-width: 740px) {
    .grid { grid-template-columns: minmax(0, 1.52fr) minmax(0, 1fr); }
  }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px;
  }
  .kpis { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
  .kpi {
    background: var(--panel-alt); border: 1px solid var(--border); border-radius: 8px; padding: 6px 8px;
  }
  .kpi-t { font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
  .kpi-v {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13.5px; font-weight: 700; font-variant-numeric: tabular-nums; margin-top: 2px;
  }
  .log-box {
    background: var(--panel-alt); border: 1px solid var(--border); border-radius: 8px;
    padding: 8px 9px; font-size: 11.5px; flex: 1;
  }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; }
  .pill { display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 10.5px; font-weight: 700; }
  .p-good { background: rgba(5,150,105,0.15); color: var(--good); }
  .p-warn { background: rgba(217,119,6,0.16); color: var(--warn); }
  .p-bad { background: rgba(220,38,38,0.16); color: var(--bad); }
</style>
</head>
<body>
<div class="wrap">
  <div class="toolbar">
    <div class="grp">
      <span class="lbl">Partitions:</span>
      <button type="button" data-p="3">3</button>
      <button type="button" data-p="4" class="active">4</button>
      <button type="button" data-p="5">5</button>
      <span class="lbl" style="margin-left:6px">Consumers:</span>
      <button type="button" id="c-dec">&minus;</button>
      <span id="c-val" class="mono" style="font-weight:700;padding:0 4px">2</span>
      <button type="button" id="c-inc">+</button>
    </div>
    <div class="grp">
      <span class="lbl">Assignor:</span>
      <button type="button" data-proto="coop" class="active">Cooperative Sticky</button>
      <button type="button" data-proto="eager">Eager (Stop-World)</button>
    </div>
    <div class="grp">
      <button type="button" id="btn-prod">Produce +6</button>
      <button type="button" id="btn-poll">Poll &amp; Commit</button>
    </div>
  </div>

  <div class="grid">
    <div class="card">
      <svg id="kafka-svg" viewBox="0 0 540 264" width="100%" height="auto" role="img" aria-label="Kafka topic partitions, committed offsets, lag, and consumer group assignments"></svg>
    </div>

    <div class="card">
      <div class="kpis">
        <div class="kpi">
          <div class="kpi-t">Total Group Lag</div>
          <div class="kpi-v" id="kpi-lag">10 msgs</div>
        </div>
        <div class="kpi">
          <div class="kpi-t">Revoked Last Rebalance</div>
          <div class="kpi-v" id="kpi-rev">0 / 4</div>
        </div>
        <div class="kpi">
          <div class="kpi-t">Active / Idle</div>
          <div class="kpi-v" id="kpi-idle">2 active / 0 idle</div>
        </div>
        <div class="kpi">
          <div class="kpi-t">Group Generation</div>
          <div class="kpi-v" id="kpi-gen">Gen #1</div>
        </div>
      </div>
      <div class="log-box" id="rebalance-log"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var COLORS = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#0891b2', '#db2777'];
  var state = {
    P: 4, C: 2, proto: 'coop', gen: 1,
    parts: [
      { committed: 12, leo: 15 },
      { committed: 9, leo: 12 },
      { committed: 14, leo: 16 },
      { committed: 10, leo: 12 },
      { committed: 8, leo: 10 }
    ],
    owners: [0, 0, 1, 1, 0],
    revokedSet: [],
    note: '<span class="pill p-good">STEADY STATE</span> 4 partitions balanced across 2 consumers (<code class="mono">C1: [P0,P1]</code>, <code class="mono">C2: [P2,P3]</code>). Try scaling consumers to 3 or 5!'
  };

  function computeStickyOwners(P, C, prevOwners) {
    var targetBase = Math.floor(P / C);
    var rem = P % C;
    var cap = function(c) { return c < rem ? targetBase + 1 : targetBase; };
    var next = new Array(P).fill(-1);
    var load = new Array(C).fill(0);

    // Keep sticky assignments where consumer still exists and under cap
    for (var p = 0; p < P; p++) {
      var prev = prevOwners[p];
      if (prev >= 0 && prev < C && load[prev] < cap(prev)) {
        next[p] = prev;
        load[prev] += 1;
      }
    }
    // Assign remaining partitions to underloaded consumers
    var ci = 0;
    for (var p2 = 0; p2 < P; p2++) {
      if (next[p2] === -1) {
        while (ci < C && load[ci] >= cap(ci)) ci++;
        next[p2] = ci;
        load[ci] += 1;
      }
    }
    return next;
  }

  function triggerRebalance(reason) {
    var prev = state.owners.slice(0, state.P);
    var next = computeStickyOwners(state.P, state.C, prev);
    state.gen += 1;
    var moved = [];
    for (var p = 0; p < state.P; p++) {
      if (prev[p] !== next[p]) moved.push(p);
    }
    state.owners = next;

    if (state.proto === 'eager') {
      state.revokedSet = [];
      for (var i = 0; i < state.P; i++) state.revokedSet.push(i);
      state.note = '<span class="pill p-bad">EAGER STOP-THE-WORLD</span> ' + reason + ': Coordinator revoked <b>ALL ' + state.P + '/' + state.P + ' partitions</b> across every consumer before reassigning!' +
        (state.C > state.P ? ' <br/><b>Note:</b> <code class="mono">C' + state.C + '</code> is <b>IDLE</b> (<code class="mono">consumers &gt; partitions</code>).' : '');
    } else {
      var revokedOnly = moved.filter(function(p) { return prev[p] < state.C; });
      state.revokedSet = revokedOnly;
      state.note = '<span class="pill p-good">COOPERATIVE STICKY</span> ' + reason + ': Only <b>' + revokedOnly.length + '/' + state.P + '</b> partition(s) revoked; <b>' + (state.P - revokedOnly.length) + ' partition(s)</b> kept streaming with zero pause!' +
        (state.C > state.P ? ' <br/><span class="pill p-warn">IDLE CONSUMER</span> <code class="mono">C' + state.C + '</code> has 0 partitions because max parallelism = ' + state.P + ' partitions.' : '');
    }
    render();
  }

  document.querySelectorAll('[data-p]').forEach(function(b) {
    b.addEventListener('click', function() {
      state.P = Number(b.getAttribute('data-p'));
      document.querySelectorAll('[data-p]').forEach(function(x) { x.classList.toggle('active', x === b); });
      triggerRebalance('Topic partition count = ' + state.P);
    });
  });

  document.getElementById('c-dec').addEventListener('click', function() {
    if (state.C > 1) { state.C -= 1; triggerRebalance('Consumer C' + (state.C + 1) + ' left group'); }
  });
  document.getElementById('c-inc').addEventListener('click', function() {
    if (state.C < 6) { state.C += 1; triggerRebalance('Consumer C' + state.C + ' joined group'); }
  });

  document.querySelectorAll('[data-proto]').forEach(function(b) {
    b.addEventListener('click', function() {
      state.proto = b.getAttribute('data-proto');
      document.querySelectorAll('[data-proto]').forEach(function(x) { x.classList.toggle('active', x === b); });
      triggerRebalance('Switched assignor protocol');
    });
  });

  var stickyCursor = 0;
  document.getElementById('btn-prod').addEventListener('click', function() {
    // Sticky batch of 4 to one partition + 2 to next partition
    var pA = stickyCursor % state.P;
    var pB = (stickyCursor + 1) % state.P;
    stickyCursor = (stickyCursor + 1) % state.P;
    state.parts[pA].leo += 4;
    state.parts[pB].leo += 2;
    state.revokedSet = [];
    state.note = '<span class="pill p-warn">PRODUCED +6</span> Sticky Partitioner appended a 4-record batch to <code class="mono">P' + pA + '</code> and 2 records to <code class="mono">P' + pB + '</code>, advancing Log-End Offset (<code class="mono">LEO</code>).';
    render();
  });

  document.getElementById('btn-poll').addEventListener('click', function() {
    for (var i = 0; i < state.P; i++) {
      state.parts[i].committed = Math.min(state.parts[i].leo, state.parts[i].committed + 3);
    }
    state.revokedSet = [];
    state.note = '<span class="pill p-good">COMMITTED OFFSETS</span> Assigned consumers polled records and committed offsets to <code class="mono">__consumer_offsets</code> (up to +3/partition).';
    render();
  });

  function render() {
    document.getElementById('c-val').textContent = String(state.C);
    document.getElementById('c-dec').disabled = state.C <= 1;
    document.getElementById('c-inc').disabled = state.C >= 6;

    var totalLag = 0;
    for (var i = 0; i < state.P; i++) totalLag += (state.parts[i].leo - state.parts[i].committed);
    var activeC = Math.min(state.P, state.C);
    var idleC = Math.max(0, state.C - state.P);

    var lagEl = document.getElementById('kpi-lag');
    lagEl.textContent = totalLag + ' msgs';
    lagEl.style.color = totalLag > 14 ? 'var(--bad)' : totalLag > 0 ? 'var(--warn)' : 'var(--good)';

    var revEl = document.getElementById('kpi-rev');
    revEl.textContent = state.revokedSet.length + ' / ' + state.P + (state.proto === 'eager' && state.revokedSet.length ? ' (100%)' : '');
    revEl.style.color = state.revokedSet.length === state.P ? 'var(--bad)' : 'var(--good)';

    var idleEl = document.getElementById('kpi-idle');
    idleEl.textContent = activeC + ' active / ' + idleC + ' idle';
    idleEl.style.color = idleC > 0 ? 'var(--warn)' : 'var(--ink)';

    document.getElementById('kpi-gen').textContent = 'Gen #' + state.gen;
    document.getElementById('rebalance-log').innerHTML = state.note;

    // SVG layout
    var svg = '';
    var pGap = Math.floor(228 / state.P);
    var cGap = Math.floor(228 / state.C);

    svg += '<text x="14" y="18" font-size="10.5" font-weight="700" fill="var(--ink)">Topic "orders" Partitions (Committed vs Lag -&gt; LEO)</text>' +
      '<text x="382" y="18" font-size="10.5" font-weight="700" fill="var(--ink)">Group "billing" (' + state.C + ')</text>';

    for (var p = 0; p < state.P; p++) {
      var py = 28 + p * pGap;
      var part = state.parts[p];
      var lag = part.leo - part.committed;
      var owner = state.owners[p];
      var isRev = state.revokedSet.indexOf(p) >= 0;
      var col = COLORS[owner % COLORS.length];

      svg += '<rect x="12" y="' + py + '" width="268" height="36" rx="6" fill="var(--panel-alt)" stroke="' + (isRev ? 'var(--bad)' : col) + '" stroke-width="' + (isRev ? '2' : '1.4') + '"/>' +
        '<text x="20" y="' + (py + 15) + '" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">P' + p + '</text>' +
        '<text x="20" y="' + (py + 29) + '" font-size="9.2" font-family="ui-monospace, monospace" fill="var(--muted)">commit:' + part.committed + ' LEO:' + part.leo + '</text>';

      // Segmented cells (10 slots window ending at LEO)
      var winStart = Math.max(0, part.leo - 10);
      for (var s = 0; s < 10; s++) {
        var off = winStart + s;
        var sx = 126 + s * 13;
        var exists = off < part.leo;
        var isLag = exists && off >= part.committed;
        var cellFill = !exists ? 'transparent' : isLag ? 'rgba(217,119,6,0.38)' : 'rgba(5,150,105,0.32)';
        var cellStroke = !exists ? 'var(--border)' : isLag ? 'var(--warn)' : 'var(--good)';
        svg += '<rect x="' + sx + '" y="' + (py + 8) + '" width="11" height="20" rx="2" fill="' + cellFill + '" stroke="' + cellStroke + '" stroke-width="1"/>';
      }
      svg += '<text x="273" y="' + (py + 22) + '" text-anchor="end" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="' + (lag > 0 ? 'var(--warn)' : 'var(--good)') + '">+' + lag + '</text>';

      // Wire to assigned consumer
      var cy = 28 + owner * cGap + 16;
      svg += '<path d="M 280 ' + (py + 18) + ' C 330 ' + (py + 18) + ', 332 ' + cy + ', 380 ' + cy + '" fill="none" stroke="' + (isRev ? 'var(--bad)' : col) + '" stroke-width="' + (isRev ? '2.2' : '1.8') + '" ' + (isRev ? 'stroke-dasharray="4 3"' : '') + '/>';
    }

    for (var c = 0; c < state.C; c++) {
      var cyBox = 28 + c * cGap;
      var assigned = [];
      for (var pi = 0; pi < state.P; pi++) if (state.owners[pi] === c) assigned.push('P' + pi);
      var idle = assigned.length === 0;
      var cCol = COLORS[c % COLORS.length];
      svg += '<rect x="380" y="' + cyBox + '" width="148" height="32" rx="6" fill="var(--panel-alt)" stroke="' + (idle ? 'var(--warn)' : cCol) + '" stroke-width="1.6" ' + (idle ? 'stroke-dasharray="4 2"' : '') + '/>' +
        '<text x="390" y="' + (cyBox + 14) + '" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace" fill="' + (idle ? 'var(--warn)' : 'var(--ink)') + '">Consumer C' + (c + 1) + '</text>' +
        '<text x="390" y="' + (cyBox + 26) + '" font-size="9.5" font-family="ui-monospace, monospace" fill="' + (idle ? 'var(--warn)' : 'var(--muted)') + '">' + (idle ? 'IDLE (0 partitions)' : 'Owns: ' + assigned.join(', ')) + '</text>';
    }

    document.getElementById('kafka-svg').innerHTML = svg;
  }

  render();
})();
</script>
</body>
</html>
```

---

## Replication and ISR

### In-Sync Replicas (ISR)

```
Partition 0: Leader (Broker 1), Follower (Broker 2), Follower (Broker 3)

ISR = { Broker 1, Broker 2, Broker 3 }  -- all caught up

Broker 3 falls behind by > replica.lag.time.max.ms (30s):
ISR = { Broker 1, Broker 2 }  -- Broker 3 removed from ISR

With acks=all + min.insync.replicas=2:
  - Producer write succeeds if >= 2 ISR replicas ACK
  - If ISR drops below 2: producer gets NotEnoughReplicasException
```

### Leader Election

```
Broker 1 (Leader) crashes:
  1. Controller detects failure (via heartbeat timeout)
  2. Controller selects new leader from ISR (e.g., Broker 2)
  3. Broker 2 becomes leader
  4. Producers and consumers redirected to Broker 2

unclean.leader.election.enable = false (default):
  Only ISR members can become leader (no data loss)

unclean.leader.election.enable = true:
  Any replica can become leader (may lose data, but maintains availability)
```

---

## Exactly-Once Semantics

### Idempotent Producer

```
enable.idempotence = true

Producer assigns sequence number to each message per partition.
Broker deduplicates: if sequence number already seen, discard.

Handles: network retries producing duplicates
Does NOT handle: application-level retries (restart producer)
```

### Transactional Producer

```java
producer.initTransactions();
try {
    producer.beginTransaction();
    producer.send(new ProducerRecord<>("output-topic", key, value));
    producer.sendOffsetsToTransaction(offsets, consumerGroupId);
    producer.commitTransaction();
} catch (Exception e) {
    producer.abortTransaction();
}
```

Atomic write: either ALL messages in the transaction are committed, or NONE.
Combined with `isolation.level = read_committed` on consumers, this provides exactly-once processing within Kafka.

---

## Log Compaction

Instead of deleting old messages by time/size, keep the **latest value for each key**.

```
Before compaction:
  offset 0: key=A, value=1
  offset 1: key=B, value=2
  offset 2: key=A, value=3
  offset 3: key=C, value=4
  offset 4: key=B, value=5

After compaction:
  offset 2: key=A, value=3   (latest for A)
  offset 3: key=C, value=4   (latest for C)
  offset 4: key=B, value=5   (latest for B)
```

Use cases: changelog topics (Kafka Streams state stores), database CDC, configuration.

---

## Kafka Streams

Lightweight stream processing library (not a separate cluster).

```java
StreamsBuilder builder = new StreamsBuilder();

KStream<String, Order> orders = builder.stream("orders");

// Filter, transform, aggregate
KTable<String, Long> orderCounts = orders
    .filter((key, order) -> order.getStatus().equals("completed"))
    .groupByKey()
    .count();

// Write results to output topic
orderCounts.toStream().to("order-counts");
```

| Feature | Kafka Streams | Apache Flink |
| ------- | ------------- | ------------ |
| **Deployment** | Library (runs in your app) | Separate cluster |
| **Complexity** | Simple | Complex |
| **State** | RocksDB (local) | Managed (checkpointed) |
| **Exactly-once** | Yes (within Kafka) | Yes (broader) |
| **Windowing** | Tumbling, hopping, sliding, session | All + custom |
| **Scale** | By partition count | By parallelism config |

---

## Kafka Connect

Pre-built connectors for moving data in/out of Kafka.

```
Source Connectors (into Kafka):
  PostgreSQL (Debezium) -> Kafka
  MySQL (Debezium) -> Kafka
  S3 files -> Kafka
  REST API -> Kafka

Sink Connectors (out of Kafka):
  Kafka -> Elasticsearch
  Kafka -> S3
  Kafka -> PostgreSQL
  Kafka -> Snowflake
```

---

## KRaft Mode

Kafka 3.3+ replaces ZooKeeper with KRaft (Kafka Raft).

| Aspect | ZooKeeper | KRaft |
| ------ | --------- | ----- |
| **Metadata** | External ZooKeeper cluster | Internal Kafka controllers |
| **Operations** | Two systems to manage | Single system |
| **Scalability** | ZK bottleneck at ~200K partitions | Millions of partitions |
| **Recovery** | Slow (full metadata reload) | Fast (incremental) |
| **Status** | Deprecated (removed in Kafka 4.0) | Default since 3.3 |

---

## Performance Tuning

### Producer Tuning

| Goal | Config | Value |
| ---- | ------ | ----- |
| Max throughput | `linger.ms=100`, `batch.size=1MB`, `compression=lz4` | Batch more, compress |
| Min latency | `linger.ms=0`, `acks=1` | Send immediately |
| No data loss | `acks=all`, `min.insync.replicas=2`, `enable.idempotence=true` | Wait for all replicas |

### Consumer Tuning

| Goal | Config | Value |
| ---- | ------ | ----- |
| Max throughput | `fetch.min.bytes=1MB`, `max.poll.records=1000` | Fetch in bulk |
| Min latency | `fetch.min.bytes=1`, `fetch.max.wait.ms=100` | Fetch immediately |
| Avoid rebalance | `session.timeout.ms=45s`, `heartbeat.interval.ms=15s` | Longer timeout |

---

## Common Interview Questions

1. **How does Kafka guarantee ordering?** Ordering is guaranteed within a partition. Use a partition key to route related messages to the same partition. No global ordering across partitions (would require single partition).

2. **What happens when a broker dies?** Controller detects failure, elects new leaders for affected partitions from ISR. Producers and consumers are redirected. With `replication.factor=3` and `min.insync.replicas=2`, no data loss.

3. **Explain consumer groups.** A group of consumers that share the work of reading a topic. Each partition is assigned to one consumer in the group. This provides both pub/sub (multiple groups) and load balancing (within a group).

4. **How does Kafka achieve exactly-once?** Idempotent producer (dedup via sequence numbers) + transactional producer (atomic writes) + `read_committed` consumers. This works within the Kafka ecosystem; between Kafka and external systems, you need idempotent consumers.

5. **What is consumer lag and why does it matter?** The difference between the latest offset and the consumer's committed offset. High lag means the consumer is falling behind. Causes: slow processing, too few consumers, consumer crashes. Monitor and alert on lag.

6. **How do you choose the number of partitions?** Based on target throughput and consumer count. More partitions = more parallelism but more overhead. Cannot decrease partitions (only increase). Start with 2x expected consumer count.

7. **What is log compaction?** Instead of deleting old messages by time, keep the latest value for each key. Used for changelogs, CDC, and maintaining the latest state per entity.

8. **Compare Kafka with RabbitMQ.** Kafka: distributed log, replay, high throughput, stream processing. RabbitMQ: traditional queue, flexible routing, lower latency per message, simpler for task queues. Kafka for events/streaming; RabbitMQ for tasks/commands.
