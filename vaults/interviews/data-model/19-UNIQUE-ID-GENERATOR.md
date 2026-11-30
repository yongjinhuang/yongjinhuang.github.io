# Data Model: Unique ID Generator (Snowflake)

A distributed unique ID generator produces globally unique, roughly time-ordered 64-bit integers without central coordination. The data model is minimal by design: the "tables" are mostly the ID bit layout itself and the coordination mechanism that assigns machine identifiers. The key insight is encoding enough information into 64 bits to guarantee uniqueness across thousands of machines generating millions of IDs per second, while maintaining temporal ordering for database index friendliness.

## High-Level Architecture

```mermaid
graph TD
    Client[Client Service] -->|Request ID| LB[Load Balancer]
    LB --> Gen1[Generator Node 1<br/>dc=0, machine=0]
    LB --> Gen2[Generator Node 2<br/>dc=0, machine=1]
    LB --> GenN[Generator Node N<br/>dc=1, machine=0]

    Gen1 -->|Heartbeat + lease renewal| ZK[ZooKeeper / etcd<br/>coordination_leases]
    Gen2 --> ZK
    GenN --> ZK

    Gen1 -->|Audit trail| PG[(PostgreSQL<br/>generator_nodes)]
    Gen2 --> PG
    GenN --> PG

    subgraph ID Bit Layout
        direction LR
        Sign[1 bit: sign] --- TS[41 bits: timestamp]
        TS --- DC[5 bits: dc_id]
        DC --- MC[5 bits: machine_id]
        MC --- SEQ[12 bits: sequence]
    end
```

## Table Responsibilities

| Table                   | Purpose                                    | Storage                  | Key Characteristic                                                        |
| ----------------------- | ------------------------------------------ | ------------------------ | ------------------------------------------------------------------------- |
| **generator_nodes**     | Registry of all ID generator instances     | PostgreSQL               | Node lifecycle management and health tracking                             |
| **id_format**           | Bit layout specification for generated IDs | N/A (in-memory constant) | Defines the 64-bit structure: timestamp + datacenter + machine + sequence |
| **coordination_leases** | Distributed lock for machine_id assignment | ZooKeeper / etcd         | Prevents two nodes from claiming the same machine_id                      |

## Detailed Field Descriptions

### generator_nodes

| Field            | Type                               | Description                                                                                                                                                                                                   |
| ---------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| node_id          | BIGINT, PK                         | Auto-incrementing identifier for audit purposes. Not used in ID generation itself.                                                                                                                            |
| datacenter_id    | SMALLINT, NOT NULL                 | 5-bit datacenter identifier (0-31). Allows up to 32 datacenters. Assigned based on the physical/cloud region where the node runs.                                                                             |
| machine_id       | SMALLINT, NOT NULL                 | 5-bit machine identifier within a datacenter (0-31). Combined with datacenter_id, uniquely identifies this generator. The (datacenter_id, machine_id) pair must be globally unique.                           |
| hostname         | VARCHAR(255)                       | Server hostname for operational identification. Used by ops teams to locate a specific generator node.                                                                                                        |
| ip_address       | VARCHAR(45)                        | Server IP address (supports IPv6). Used for health checks and network debugging.                                                                                                                              |
| registered_at    | TIMESTAMP                          | When this node first registered. Useful for capacity planning ("how many generators have we deployed over time?").                                                                                            |
| last_heartbeat   | TIMESTAMP, INDEX                   | Last time this node reported healthy. Nodes that miss heartbeats for >30 seconds are considered dead, and their machine_id can be reassigned. Indexed for the health checker to efficiently find stale nodes. |
| status           | ENUM('active', 'draining', 'dead') | Node lifecycle state. `draining` means the node is shutting down gracefully and will not accept new ID requests. `dead` means the lease has expired.                                                          |
| lease_expires_at | TIMESTAMP                          | When this node's claim on its (datacenter_id, machine_id) expires. The node must renew before expiry or lose its assignment. Prevents permanently reserved but unused machine_ids.                            |

**Why only 5 bits for datacenter and machine?** The Snowflake format has a fixed 64-bit budget. 5 bits per field gives 32 datacenters x 32 machines = 1024 generators. Each generator can produce 4096 IDs per millisecond (12-bit sequence). That is 4 billion IDs per second across the system. For most organizations, this is more than sufficient. If more machines are needed, the bit allocation can be adjusted (e.g., 10 bits for machine = 1024 machines per datacenter).

### id_format (Snowflake 64-bit Layout)

| Field         | Bits | Range       | Description                                                                                                                                                                                          |
| ------------- | ---- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| sign          | 1    | 0           | Always 0 (positive number). Ensures the ID is positive in signed 64-bit integer languages (Java long, Go int64).                                                                                     |
| timestamp_ms  | 41   | 0 to 2^41-1 | Milliseconds since a custom epoch (e.g., 2024-01-01). 41 bits cover ~69 years from the epoch. Using a custom epoch (not Unix epoch 1970) maximizes the usable range.                                 |
| datacenter_id | 5    | 0-31        | Identifies which datacenter generated this ID. Encoded directly from generator_nodes.datacenter_id.                                                                                                  |
| machine_id    | 5    | 0-31        | Identifies which machine within the datacenter. Together with datacenter_id, ensures no two generators produce the same bit pattern.                                                                 |
| sequence      | 12   | 0-4095      | Per-millisecond counter. Incremented for each ID generated within the same millisecond on the same machine. 12 bits allow 4096 IDs per millisecond per machine. Resets to 0 on the next millisecond. |

```mermaid
packet-beta
    0: "sign (1 bit)"
    1-41: "timestamp_ms (41 bits)"
    42-46: "datacenter_id (5 bits)"
    47-51: "machine_id (5 bits)"
    52-63: "sequence (12 bits)"
```

**Why timestamp as the most significant bits?** IDs generated later have larger timestamps, making them numerically larger. This means IDs are roughly time-ordered, which is critical for database performance: B-tree indexes perform best with monotonically increasing keys (no random page splits). This is why Snowflake IDs are superior to UUIDs for primary keys in write-heavy databases.

**Why a custom epoch instead of Unix epoch?** Unix epoch (1970-01-01) has already consumed ~54 years of the 69-year range. A custom epoch (e.g., system launch date) pushes the overflow date far into the future. Twitter's Snowflake used a 2010 epoch, giving it until ~2079.

**Why 12 bits for sequence?** 4096 IDs per millisecond per machine = 4M IDs per second per machine. This handles even the most aggressive burst traffic. If a machine exhausts 4096 in a single millisecond (rare), it waits until the next millisecond, introducing at most 1ms of latency.

```html preview title="Interactive 64-Bit Snowflake ID Bit-Packer & B-Tree Locality vs UUIDv4 Lab"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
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
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto; overflow-x: hidden;
    background: var(--bg); color: var(--ink);
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    font-size: 12px; line-height: 1.38;
  }
  .wrap { padding: 12px; display: flex; flex-direction: column; gap: 9px; }
  .toolbar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 8px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px;
  }
  .sliders, .btns { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  label {
    display: inline-flex; align-items: center; gap: 5px;
    font-weight: 600; font-size: 11.5px; font-variant-numeric: tabular-nums;
  }
  input[type="range"] { width: 72px; accent-color: var(--accent); cursor: pointer; }
  button {
    appearance: none; border: 1px solid var(--border); background: var(--panel);
    color: var(--ink); padding: 5px 9px; border-radius: 6px; font-size: 11.5px;
    font-weight: 600; cursor: pointer; font-variant-numeric: tabular-nums;
  }
  button.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
  button:hover { border-color: var(--accent); }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 9px 10px; display: flex; flex-direction: column; gap: 6px;
  }
  .card-head {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
    gap: 6px; font-size: 11px; font-weight: 700; color: var(--muted);
  }
  .mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-variant-numeric: tabular-nums;
  }
  .id-readout { color: var(--ink); font-size: 12px; font-weight: 700; }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr));
    gap: 9px;
  }
  .metrics {
    display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px;
  }
  .metric {
    padding: 2px 7px; border-radius: 999px; font-size: 10.5px; font-weight: 600;
    background: var(--panel-alt); border: 1px solid var(--border);
  }
  .good-txt { color: var(--good); }
  .bad-txt { color: var(--bad); }
</style>
</head>
<body>
<div class="wrap">
  <div class="toolbar">
    <div class="sliders">
      <label>DC <span class="mono" id="dcVal">03</span>
        <input type="range" id="dcRange" min="0" max="31" value="3" />
      </label>
      <label>Worker <span class="mono" id="wkVal">17</span>
        <input type="range" id="wkRange" min="0" max="31" value="17" />
      </label>
    </div>
    <div class="btns">
      <button class="primary" id="btnMint">Mint Next ID (+seq)</button>
      <button id="btnBurst">Burst 4 IDs (Same ms)</button>
      <button id="btnTick">+1 ms Tick (seq=0)</button>
      <button id="btnReset">Reset</button>
    </div>
  </div>

  <div class="card">
    <div class="card-head">
      <span>64-BIT SNOWFLAKE REGISTER: (ts_ms &lt;&lt; 22) | (dc &lt;&lt; 17) | (worker &lt;&lt; 12) | seq</span>
      <span class="mono id-readout" id="idOut">int64: —</span>
    </div>
    <svg id="bitSvg" viewBox="0 0 760 88" width="100%" height="auto" role="img" aria-label="64-bit Snowflake binary layout"></svg>
  </div>

  <div class="grid">
    <div class="card">
      <div class="card-head">
        <span>SNOWFLAKE PK (8 B) — SEQUENTIAL RIGHTMOST APPEND</span>
        <span class="mono good-txt" id="sfSummary">0 mid-splits</span>
      </div>
      <svg id="sfTreeSvg" viewBox="0 0 360 152" width="100%" height="auto" role="img" aria-label="Snowflake B-tree sequential rightmost leaf append"></svg>
      <div class="metrics mono" id="sfMetrics"></div>
    </div>

    <div class="card">
      <div class="card-head">
        <span>RANDOM UUIDv4 PK (16 B) — SCATTERED PAGE SPLITS</span>
        <span class="mono bad-txt" id="uuSummary">0 mid-splits</span>
      </div>
      <svg id="uuTreeSvg" viewBox="0 0 360 152" width="100%" height="auto" role="img" aria-label="UUIDv4 B-tree random leaf page splits"></svg>
      <div class="metrics mono" id="uuMetrics"></div>
    </div>
  </div>
</div>

<script>
(function () {
  var CUSTOM_EPOCH_DELTA = 91824501120n; // ~2.9 years after 2024-01-01 epoch
  var state = {};

  function reset() {
    state = {
      tsDelta: CUSTOM_EPOCH_DELTA,
      dc: parseInt(document.getElementById('dcRange').value, 10),
      wk: parseInt(document.getElementById('wkRange').value, 10),
      seq: 0,
      inserts: 6,
      // Snowflake leaves: capacity 4 keys/leaf, sequential fill from left to right
      sfLeaves: [4, 2],
      sfRightAlloc: 1,
      // UUIDv4 leaves: random mid-tree splits leave 50%-filled pages
      uuLeaves: [3, 2, 2],
      uuMidSplits: 1,
      uuDirtyPages: 3,
      prng: 1337
    };
  }

  function nextRand(max) {
    state.prng = (state.prng * 1103515245 + 12345) & 0x7fffffff;
    return state.prng % max;
  }

  function currentBigIntId() {
    return (state.tsDelta << 22n) |
           (BigInt(state.dc) << 17n) |
           (BigInt(state.wk) << 12n) |
           BigInt(state.seq);
  }

  function insertOneKey() {
    state.inserts += 1;
    // Snowflake always appends to rightmost leaf
    var lastIdx = state.sfLeaves.length - 1;
    if (state.sfLeaves[lastIdx] < 4) {
      state.sfLeaves[lastIdx] += 1;
    } else {
      if (state.sfLeaves.length >= 5) state.sfLeaves.shift();
      state.sfLeaves.push(1);
      state.sfRightAlloc += 1;
    }
    // UUIDv4 lands in a random leaf; if full (4), triggers a 50/50 mid-tree split (2 + 2 + 1 -> 3 & 2)
    var idx = nextRand(state.uuLeaves.length);
    state.uuDirtyPages += 1;
    if (state.uuLeaves[idx] < 4) {
      state.uuLeaves[idx] += 1;
    } else {
      state.uuMidSplits += 1;
      state.uuLeaves.splice(idx, 1, 3, 2);
      if (state.uuLeaves.length > 5) state.uuLeaves.pop();
    }
  }

  function renderBits() {
    var idVal = currentBigIntId();
    var bin = idVal.toString(2).padStart(64, '0');
    var hex = '0x' + idVal.toString(16).padStart(16, '0');
    document.getElementById('idOut').textContent = 'int64: ' + idVal.toString() + '  (' + hex + ')';

    var out = [];
    var x0 = 8, bw = 11.4, gap = 0.25;
    var segs = [
      { s: 0, e: 0, label: '0', col: 'var(--muted)' },
      { s: 1, e: 41, label: '41b timestamp_ms (' + state.tsDelta.toString() + ' ms)', col: 'var(--accent)' },
      { s: 42, e: 46, label: '5b DC=' + state.dc, col: 'var(--good)' },
      { s: 47, e: 51, label: '5b WK=' + state.wk, col: 'var(--warn)' },
      { s: 52, e: 63, label: '12b seq=' + state.seq, col: 'var(--bad)' }
    ];

    segs.forEach(function (seg) {
      var sx = x0 + seg.s * (bw + gap);
      var sw = (seg.e - seg.s + 1) * (bw + gap) - gap;
      out.push('<line x1="' + sx + '" y1="18" x2="' + (sx + sw) + '" y2="18" stroke="' + seg.col + '" stroke-width="2"/>');
      if (sw > 30) {
        out.push('<text x="' + (sx + sw / 2) + '" y="13" text-anchor="middle" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="' + seg.col + '">' + seg.label + '</text>');
      }
    });

    for (var i = 0; i < 64; i++) {
      var bit = bin[i];
      var col = i === 0 ? 'var(--muted)' : (i <= 41 ? 'var(--accent)' : (i <= 46 ? 'var(--good)' : (i <= 51 ? 'var(--warn)' : 'var(--bad)')));
      var x = x0 + i * (bw + gap);
      var activeBg = bit === '1' ? 'color-mix(in srgb, ' + col + ' 18%, var(--panel))' : 'var(--panel-alt)';
      out.push('<rect x="' + x.toFixed(1) + '" y="24" width="10.6" height="32" rx="2" fill="' + activeBg + '" stroke="' + col + '" stroke-width="0.9"/>');
      out.push('<text x="' + (x + 5.3).toFixed(1) + '" y="44" text-anchor="middle" font-size="9.5" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">' + bit + '</text>');
    }
    [0, 1, 41, 42, 46, 47, 51, 52, 63].forEach(function (idx) {
      var lx = x0 + idx * (bw + gap) + 5.3;
      out.push('<text x="' + lx.toFixed(1) + '" y="71" text-anchor="middle" font-size="8.5" font-family="ui-monospace, monospace" fill="var(--muted)">' + idx + '</text>');
    });
    out.push('<text x="380" y="84" text-anchor="middle" font-size="9.5" font-family="ui-monospace, monospace" fill="var(--muted)">MSB timestamp bits keep IDs monotonically increasing → 100% sequential B-tree inserts</text>');
    document.getElementById('bitSvg').innerHTML = out.join('');
  }

  function renderTree(svgId, leaves, isSnowflake) {
    var out = [];
    // Root node
    out.push('<rect x="125" y="6" width="110" height="28" rx="5" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.3"/>');
    out.push('<text x="180" y="24" text-anchor="middle" font-size="10" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">B-Tree Root</text>');

    var n = leaves.length;
    var w = 58, gap = 10;
    var totalW = n * w + (n - 1) * gap;
    var startX = (360 - totalW) / 2;

    leaves.forEach(function (fillCount, idx) {
      var lx = startX + idx * (w + gap);
      var isTarget = isSnowflake ? (idx === n - 1) : (fillCount <= 2);
      var stroke = isTarget ? (isSnowflake ? 'var(--good)' : 'var(--bad)') : 'var(--border)';
      out.push('<line x1="180" y1="34" x2="' + (lx + w / 2) + '" y2="62" stroke="' + stroke + '" stroke-width="1.2"/>');
      out.push('<rect x="' + lx + '" y="62" width="' + w + '" height="64" rx="5" fill="var(--panel)" stroke="' + stroke + '" stroke-width="1.4"/>');
      for (var s = 0; s < 4; s++) {
        var sy = 68 + s * 13;
        var filled = s < fillCount;
        var slotFill = filled ? (isSnowflake ? 'var(--good)' : 'var(--warn)') : 'var(--panel-alt)';
        out.push('<rect x="' + (lx + 6) + '" y="' + sy + '" width="' + (w - 12) + '" height="9.5" rx="2" fill="' + slotFill + '" opacity="' + (filled ? '0.82' : '1') + '"/>');
      }
      var pct = Math.round((fillCount / 4) * 100) + '%';
      out.push('<text x="' + (lx + w / 2) + '" y="141" text-anchor="middle" font-size="9" font-weight="700" font-family="ui-monospace, monospace" fill="var(--muted)">P' + (idx + 1) + ':' + pct + '</text>');
    });
    document.getElementById(svgId).innerHTML = out.join('');
  }

  function renderAll() {
    document.getElementById('dcVal').textContent = String(state.dc).padStart(2, '0');
    document.getElementById('wkVal').textContent = String(state.wk).padStart(2, '0');
    renderBits();
    renderTree('sfTreeSvg', state.sfLeaves, true);
    renderTree('uuTreeSvg', state.uuLeaves, false);

    var sfSum = state.sfLeaves.reduce(function (a, b) { return a + b; }, 0);
    var sfFill = Math.round((sfSum / (state.sfLeaves.length * 4)) * 100);
    var uuSum = state.uuLeaves.reduce(function (a, b) { return a + b; }, 0);
    var uuFill = Math.round((uuSum / (state.uuLeaves.length * 4)) * 100);

    document.getElementById('sfSummary').textContent = '0 mid-splits | ' + sfFill + '% fill';
    document.getElementById('uuSummary').textContent = state.uuMidSplits + ' mid-splits | ' + uuFill + '% fill';

    document.getElementById('sfMetrics').innerHTML =
      '<span class="metric">key_bytes: ' + (state.inserts * 8) + ' B</span>' +
      '<span class="metric">hot_buffer_pages: 1 (rightmost)</span>' +
      '<span class="metric">right_allocs: ' + state.sfRightAlloc + '</span>';

    document.getElementById('uuMetrics').innerHTML =
      '<span class="metric">key_bytes: ' + (state.inserts * 16) + ' B (2x)</span>' +
      '<span class="metric">dirty_pages_touched: ' + state.uuDirtyPages + '</span>' +
      '<span class="metric">50%_page_splits: ' + state.uuMidSplits + '</span>';
  }

  document.getElementById('dcRange').addEventListener('input', function (e) {
    state.dc = parseInt(e.target.value, 10);
    renderAll();
  });
  document.getElementById('wkRange').addEventListener('input', function (e) {
    state.wk = parseInt(e.target.value, 10);
    renderAll();
  });
  document.getElementById('btnMint').addEventListener('click', function () {
    state.seq = (state.seq + 1) & 4095;
    if (state.seq === 0) state.tsDelta += 1n;
    insertOneKey();
    renderAll();
  });
  document.getElementById('btnBurst').addEventListener('click', function () {
    for (var i = 0; i < 4; i++) {
      state.seq = (state.seq + 1) & 4095;
      if (state.seq === 0) state.tsDelta += 1n;
      insertOneKey();
    }
    renderAll();
  });
  document.getElementById('btnTick').addEventListener('click', function () {
    state.tsDelta += 1n;
    state.seq = 0;
    insertOneKey();
    renderAll();
  });
  document.getElementById('btnReset').addEventListener('click', function () {
    reset();
    renderAll();
  });

  reset();
  renderAll();
})();
</script>
</body>
</html>
```

### coordination_leases (ZooKeeper/etcd)

| Field        | Type       | Description                                                                                                                                   |
| ------------ | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| path         | STRING, PK | Hierarchical path: `/id-gen/workers/{datacenter_id}/{machine_id}`. The path structure encodes the (dc, machine) assignment.                   |
| hostname     | STRING     | Which server holds this lease. Used for conflict detection if two servers claim the same path.                                                |
| ip           | STRING     | Lease holder's IP address. Used for health checks.                                                                                            |
| lease_expiry | TIMESTAMP  | When the lease must be renewed. If not renewed, ZooKeeper's ephemeral node is automatically deleted, freeing the machine_id for reassignment. |

**Why ZooKeeper/etcd for coordination?** The most critical invariant is that no two nodes simultaneously use the same (datacenter_id, machine_id). This requires distributed consensus. ZooKeeper provides ephemeral nodes that are automatically deleted when a node's session expires (crashes, network partition). This guarantees machine_id recovery without manual intervention.

**Why not use a database sequence or auto-increment?** A database sequence is a single point of failure and a bottleneck. At 100K+ IDs per second, the sequence table becomes a hot row under contention. Snowflake's design eliminates central coordination entirely: each machine generates IDs independently using only its local clock and its pre-assigned (dc, machine) pair.

## ER Diagram

```mermaid
erDiagram
    generator_nodes ||--|| coordination_leases : "one node holds one lease"

    generator_nodes {
        BIGINT node_id PK
        SMALLINT datacenter_id
        SMALLINT machine_id
        VARCHAR hostname
        VARCHAR ip_address
        TIMESTAMP registered_at
        TIMESTAMP last_heartbeat
        ENUM status
        TIMESTAMP lease_expires_at
    }
    id_format {
        BITS_1 sign
        BITS_41 timestamp_ms
        BITS_5 datacenter_id
        BITS_5 machine_id
        BITS_12 sequence
    }
    coordination_leases {
        STRING path PK
        STRING hostname
        STRING ip
        TIMESTAMP lease_expiry
    }
```


## Data Flow

### Node Startup (Registration)

```mermaid
flowchart TD
    A[ID generator service starts] --> B[Read datacenter_id<br/>from environment config]
    B --> C[Try creating ephemeral node<br/>/id-gen/workers/dc_id/machine_id]
    C --> D{Lease acquired?}
    D -->|Yes| E[Store dc_id + machine_id<br/>in memory]
    D -->|"No (all 32 taken)"| F[FATAL: Cannot start<br/>Alert ops]
    E --> G[INSERT into generator_nodes<br/>for audit trail]
    G --> H[Start heartbeat loop:<br/>Renew lease every 10s]
    H --> I[Node ready to generate IDs]
```

### ID Generation (Hot Path)

```mermaid
flowchart TD
    A[Client requests new unique ID] --> B[Read current clock<br/>timestamp_ms]
    B --> C{Same millisecond<br/>as last?}
    C -->|Yes| D[Increment sequence counter]
    C -->|No| E[Reset sequence = 0<br/>Update last_timestamp_ms]
    D --> F{sequence > 4095?}
    F -->|Yes| G[Wait until next millisecond]
    G --> B
    F -->|No| H{Clock regression?<br/>timestamp < last_timestamp?}
    E --> H
    H -->|Yes| I[REJECT: clock went backwards]
    H -->|No| J["Compose 64-bit ID:<br/>(timestamp << 22) |<br/>(dc_id << 17) |<br/>(machine_id << 12) |<br/>sequence"]
    J --> K[Return ID to client]
```

### Node Shutdown / Failure

```mermaid
flowchart TD
    A[Graceful shutdown] --> B[Set status = draining]
    B --> C[Stop accepting ID requests]
    C --> D[Release coordination_lease<br/>Delete ZooKeeper node]
    D --> E[Update generator_nodes:<br/>status = dead]

    F[Crash / network partition] --> G[ZooKeeper session timeout<br/>~30 seconds]
    G --> H[Ephemeral node auto-deleted]
    H --> I[machine_id available<br/>for replacement node]
    I --> J[Health checker detects<br/>stale heartbeat]
    J --> K[Update status = dead]
```

**Why reject on clock regression instead of compensating?** If the system clock jumps backward (NTP correction, VM migration), generating IDs with the old timestamp would produce IDs that collide with previously generated IDs (same timestamp + same dc + same machine + potentially same sequence). Rejecting is the safe choice. The generator becomes temporarily unavailable (typically <1 second for NTP adjustments), which is far better than producing duplicate IDs.

**Why not just use UUIDs?** UUIDs (128-bit) are universally unique but have major drawbacks: they are 2x larger (wastes memory and storage), not time-ordered (causes random B-tree page splits, degrading write performance), and not sortable by creation time. Snowflake IDs fit in a 64-bit integer, are time-ordered, and are just as unique in practice (given the coordination guarantees).
