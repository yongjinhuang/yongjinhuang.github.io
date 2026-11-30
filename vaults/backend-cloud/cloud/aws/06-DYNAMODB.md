# Amazon DynamoDB

DynamoDB is a fully managed NoSQL key-value and document database that delivers single-digit millisecond performance at any scale. There are no servers to provision, no storage to manage, no replication to configure. You create a table, define a primary key, and start writing items. DynamoDB handles partitioning, replication (3 AZs by default), and scaling automatically. It is the default choice for serverless architectures, gaming leaderboards, session stores, IoT telemetry, and any workload where you need predictable latency regardless of table size.

---

## Data Model

### Tables, Items, and Attributes

```
Table: Users
+-----------------------------------------------------+
| Item (row)                                           |
| {                                                    |
|   "userId": "u-123",        <-- Partition key        |
|   "email": "alice@acme.com",                         |
|   "name": "Alice",                                   |
|   "roles": ["admin", "dev"],  <-- List attribute     |
|   "address": {                 <-- Map (nested)      |
|     "city": "Seattle",                               |
|     "zip": "98101"                                   |
|   }                                                  |
| }                                                    |
+-----------------------------------------------------+
```

- **Table**: Collection of items. No fixed schema beyond the primary key.
- **Item**: A single record. Max size: **400 KB**.
- **Attribute**: A name-value pair. Supports strings, numbers, binary, booleans, lists, maps, sets, and null.

Items in the same table can have completely different attributes (schema-less). Only the primary key attributes are required.

---

## Primary Key Design

The most important decision you make with DynamoDB. Get it wrong and you will hit hot partitions and need to redesign.

### Partition Key Only (Simple Primary Key)

```
Table: Users
Partition Key: userId

userId (PK) | email              | name
u-123       | alice@acme.com     | Alice
u-456       | bob@acme.com       | Bob
```

Each item is uniquely identified by the partition key. DynamoDB hashes the partition key to determine which physical partition stores the item.

### Partition Key + Sort Key (Composite Primary Key)

```
Table: Orders
Partition Key: customerId
Sort Key: orderDate

customerId (PK) | orderDate (SK)        | total  | status
c-100            | 2024-01-15T10:30:00Z  | 59.99  | shipped
c-100            | 2024-03-22T14:00:00Z  | 124.50 | delivered
c-200            | 2024-02-10T09:15:00Z  | 30.00  | pending
```

The combination of partition key + sort key must be unique. The sort key enables **range queries** within a partition: give me all orders for customer c-100 between January and March.

---

## Capacity Modes

### On-Demand

- Pay per request (read and write)
- No capacity planning
- Instantly accommodates traffic spikes
- ~6x more expensive than provisioned at steady-state
- Best for: unpredictable workloads, new tables, dev/test

### Provisioned (with Auto-Scaling)

- You set Read Capacity Units (RCU) and Write Capacity Units (WCU)
- Auto-scaling adjusts based on utilization (target tracking)
- Cheapest option for predictable workloads
- Can use **reserved capacity** for further savings

### RCU / WCU Calculations

| Operation                                  | Capacity | Unit       |
| ------------------------------------------ | -------- | ---------- |
| One strongly consistent read, up to 4 KB   | 1 RCU    | Per second |
| One eventually consistent read, up to 4 KB | 0.5 RCU  | Per second |
| One write, up to 1 KB                      | 1 WCU    | Per second |
| One transactional read, up to 4 KB         | 2 RCU    | Per second |
| One transactional write, up to 1 KB        | 2 WCU    | Per second |

**Example**: Read 10 items/sec, each 8 KB, strongly consistent:

```
Each read = ceil(8 KB / 4 KB) = 2 RCU
Total = 10 * 2 = 20 RCU
```

**Example**: Write 50 items/sec, each 2.5 KB:

```
Each write = ceil(2.5 KB / 1 KB) = 3 WCU
Total = 50 * 3 = 150 WCU
```

---

## Secondary Indexes

Indexes let you query the table on attributes other than the primary key.

### Global Secondary Index (GSI)

- **Different** partition key and optional sort key from the base table
- Has its own provisioned throughput (separate RCU/WCU)
- **Eventually consistent** reads only
- Can be created or deleted at any time
- Max 20 GSIs per table
- Projects a subset of attributes (you choose: ALL, KEYS_ONLY, or INCLUDE specific attributes)

```
Base Table: Orders (PK: customerId, SK: orderDate)

GSI: StatusIndex (PK: status, SK: orderDate)
--> Query: "Give me all 'pending' orders sorted by date"
```

### Local Secondary Index (LSI)

- **Same** partition key as the base table, different sort key
- Shares throughput with the base table
- Supports strongly consistent reads
- Must be created at table creation time (cannot add later)
- Max 5 LSIs per table
- Item collection limit: 10 GB per partition key value

```
Base Table: Orders (PK: customerId, SK: orderDate)

LSI: AmountIndex (PK: customerId, SK: totalAmount)
--> Query: "Give me customer c-100's orders sorted by amount"
```

**Rule of thumb**: Use GSIs almost exclusively. Use LSIs only when you need strongly consistent reads on an alternate sort key and can live with the 10 GB partition limit.

---

## Query vs Scan

### Query

- Retrieves items by **primary key** (partition key required, sort key optional with conditions)
- Efficient: reads only the items that match
- Supports `KeyConditionExpression` for sort key range queries
- Returns up to 1 MB per call (paginate with `LastEvaluatedKey`)

```bash
aws dynamodb query \
  --table-name Orders \
  --key-condition-expression "customerId = :cid AND orderDate BETWEEN :start AND :end" \
  --expression-attribute-values '{
    ":cid": {"S": "c-100"},
    ":start": {"S": "2024-01-01"},
    ":end": {"S": "2024-12-31"}
  }'
```

### Scan

- Reads **every item** in the table, then optionally filters
- Consumes RCU for the entire table, not just the filtered results
- Extremely expensive at scale

**Never Scan in production** unless you are doing a one-time data migration or backfill, and even then use parallel scan with rate limiting.

```bash
# If you absolutely must scan, use parallel scan with a segment
aws dynamodb scan \
  --table-name Orders \
  --total-segments 4 \
  --segment 0 \
  --filter-expression "total > :min" \
  --expression-attribute-values '{":min": {"N": "100"}}'
```

---

## Single-Table Design

The DynamoDB-native approach to data modeling. Instead of one table per entity (like relational databases), you store multiple entity types in a single table using carefully designed partition and sort keys.

### Why Single-Table?

- DynamoDB charges per table (provisioned mode) or per request
- Joins do not exist -- if you need related data together, store it together
- A single Query call can return an order and all its line items

### Example: E-Commerce

```
PK              | SK                | Type     | Data...
CUSTOMER#c-100  | PROFILE           | Customer | name, email
CUSTOMER#c-100  | ORDER#2024-01-15  | Order    | total, status
CUSTOMER#c-100  | ORDER#2024-03-22  | Order    | total, status
PRODUCT#p-500   | METADATA          | Product  | name, price
PRODUCT#p-500   | REVIEW#r-001      | Review   | rating, text
```

One query with `PK = CUSTOMER#c-100` returns the customer profile and all their orders.

### Access Pattern Driven

1. List all access patterns first
2. Design the key schema to satisfy them
3. Add GSIs for patterns that do not fit the base table
4. Do NOT model first, query second -- that is relational thinking

```html preview title="DynamoDB Single-Table Partition Hash, Sort-Key Item Collection & GSI Explorer"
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
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 12.5px; line-height: 1.4;
  }
  .wrap { padding: 14px 16px; display: flex; flex-direction: column; gap: 9px; }
  .toolbar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 7px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px;
  }
  .ap-group { display: flex; flex-wrap: wrap; gap: 4px; }
  .ap-btn {
    border: 1px solid var(--border); background: var(--panel-alt); color: var(--ink);
    font: inherit; font-weight: 600; font-size: 11.5px; padding: 4px 9px;
    border-radius: 5px; cursor: pointer;
  }
  .ap-btn.active { background: var(--accent); border-color: var(--accent); color: #ffffff; }
  .ap-btn.scan-btn.active { background: var(--warn); border-color: var(--warn); color: #ffffff; }
  .toggles { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .tog-btn {
    border: 1px solid var(--border); background: var(--panel-alt); color: var(--ink);
    font: inherit; font-weight: 600; font-size: 11.5px; padding: 4px 9px; border-radius: 5px; cursor: pointer;
  }
  .tog-btn.hot-on {
    background: color-mix(in srgb, var(--bad) 15%, var(--panel));
    border-color: var(--bad); color: var(--bad); font-weight: 700;
  }
  .canvas-card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px;
    padding: 7px 10px 5px;
  }
  svg { display: block; width: 100%; height: auto; }
  .wire-anim { stroke-dasharray: 6 5; animation: moveDash 0.85s linear infinite; }
  @keyframes moveDash { to { stroke-dashoffset: -22; } }
  .stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 175px), 1fr));
    gap: 8px;
  }
  .stat-card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 7px;
    padding: 7px 10px; font-variant-numeric: tabular-nums;
  }
  .stat-lbl { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); }
  .stat-val { font-size: 15px; font-weight: 800; color: var(--ink); margin-top: 2px; }
  .stat-sub { font-size: 11px; color: var(--muted); margin-top: 1px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
</style>
</head>
<body>
<div class="wrap">
  <div class="toolbar">
    <div class="ap-group" role="tablist" aria-label="Single-Table Access Patterns">
      <button type="button" class="ap-btn active" id="ap-itemcol" onclick="setAp('itemcol')">AP1: Customer + Orders (PK)</button>
      <button type="button" class="ap-btn" id="ap-range" onclick="setAp('range')">AP2: SK B-Tree Slice</button>
      <button type="button" class="ap-btn" id="ap-gsi" onclick="setAp('gsi')">AP3: Pending via GSI1</button>
      <button type="button" class="ap-btn scan-btn" id="ap-scan" onclick="setAp('scan')">Anti-Pattern: Full Scan + Filter</button>
    </div>
    <div class="toggles">
      <button type="button" class="tog-btn" id="consBtn" onclick="toggleCons()">Read: Eventual (0.5x RCU)</button>
      <button type="button" class="tog-btn" id="hotBtn" onclick="toggleHot()">Hot Key Burst: OFF</button>
    </div>
  </div>

  <div class="canvas-card">
    <svg id="ddbSvg" viewBox="0 0 900 256" role="img" aria-label="DynamoDB Request Router MD5 Partition Hash, Sorted Item Collections, and Sparse GSI Diagram"></svg>
  </div>

  <div class="stats-grid" id="statsGrid"></div>
</div>

<script>
(function() {
  var state = {
    ap: 'itemcol', // 'itemcol' | 'range' | 'gsi' | 'scan'
    strong: false,
    hotKey: false
  };

  var partitions = [
    {
      id: 'P1', range: '0x0000..0x5554', y: 26,
      items: [
        { pk: 'CUSTOMER#c-100', sk: 'PROFILE',          kb: 1.4, pending: false },
        { pk: 'CUSTOMER#c-100', sk: 'ORDER#2025-01-15', kb: 2.4, pending: false },
        { pk: 'CUSTOMER#c-100', sk: 'ORDER#2025-03-22', kb: 2.4, pending: true }
      ]
    },
    {
      id: 'P2', range: '0x5555..0xAAA9', y: 104,
      items: [
        { pk: 'CUSTOMER#c-200', sk: 'PROFILE',          kb: 1.2, pending: false },
        { pk: 'CUSTOMER#c-200', sk: 'ORDER#2025-02-10', kb: 2.1, pending: true },
        { pk: 'PRODUCT#p-500',  sk: 'METADATA',         kb: 6.5, pending: false }
      ]
    },
    {
      id: 'P3', range: '0xAAAA..0xFFFF', y: 182,
      items: [
        { pk: 'PRODUCT#p-500',  sk: 'REVIEW#r-001',     kb: 4.8, pending: false },
        { pk: 'PRODUCT#p-800',  sk: 'METADATA',         kb: 7.2, pending: false },
        { pk: 'SESSION#s-991',  sk: 'TOKEN',            kb: 6.8, pending: false }
      ]
    }
  ];

  var gsiItems = [
    { pk: 'STATUS#PENDING', sk: '2025-02-10#c-200', kb: 1.5 },
    { pk: 'STATUS#PENDING', sk: '2025-03-22#c-100', kb: 1.6 },
    { pk: 'STATUS#SHIPPED', sk: '2025-01-15#c-100', kb: 1.5 }
  ];

  window.setAp = function(ap) {
    state.ap = ap;
    ['itemcol', 'range', 'gsi', 'scan'].forEach(function(k) {
      document.getElementById('ap-' + k).classList.toggle('active', k === ap);
    });
    render();
  };

  window.toggleCons = function() {
    state.strong = !state.strong;
    document.getElementById('consBtn').textContent = state.strong
      ? 'Read: Strong (1.0x RCU)'
      : 'Read: Eventual (0.5x RCU)';
    render();
  };

  window.toggleHot = function() {
    state.hotKey = !state.hotKey;
    var btn = document.getElementById('hotBtn');
    btn.classList.toggle('hot-on', state.hotKey);
    btn.textContent = state.hotKey ? 'Hot Key Burst: 3,600 RCU/s!' : 'Hot Key Burst: OFF';
    render();
  };

  function computeMetrics() {
    var ap = state.ap;
    var gsiStrongWarn = (ap === 'gsi' && state.strong);
    var effStrong = gsiStrongWarn ? false : state.strong;
    var factor = effStrong ? 1.0 : 0.5;

    if (ap === 'itemcol') {
      var kb1 = 1.4 + 2.4 + 2.4; // 6.2 KB
      var units1 = Math.ceil(kb1 / 4); // 2
      return {
        hashTxt: 'MD5("CUSTOMER#c-100") = 0x2F81',
        expr: 'Query PK="CUSTOMER#c-100" (fetches Profile + all Orders in 1 RTT)',
        partsTouched: '1 / 3 (P1)',
        kbRead: kb1.toFixed(1),
        returned: '3 / 3 items',
        rcu: (units1 * factor).toFixed(1),
        units: units1,
        factor: factor,
        gsiStrongWarn: false,
        throttled: state.hotKey
      };
    }
    if (ap === 'range') {
      var kb2 = 2.4; // Only ORDER#2025-03-22
      var units2 = Math.ceil(kb2 / 4); // 1
      return {
        hashTxt: 'MD5("CUSTOMER#c-100") = 0x2F81',
        expr: 'Query PK="CUSTOMER#c-100" AND SK >= "ORDER#2025-03"',
        partsTouched: '1 / 3 (P1 B-Tree)',
        kbRead: kb2.toFixed(1),
        returned: '1 / 1 item',
        rcu: (units2 * factor).toFixed(1),
        units: units2,
        factor: factor,
        gsiStrongWarn: false,
        throttled: state.hotKey
      };
    }
    if (ap === 'gsi') {
      var kb3 = 1.5 + 1.6; // 3.1 KB
      var units3 = Math.ceil(kb3 / 4); // 1
      return {
        hashTxt: 'MD5("STATUS#PENDING") = 0x9C14',
        expr: 'Query GSI1: GSI1PK="STATUS#PENDING" AND GSI1SK >= "2025-01"',
        partsTouched: 'GSI1 Only (Sparse)',
        kbRead: kb3.toFixed(1),
        returned: '2 / 2 items',
        rcu: (units3 * factor).toFixed(1),
        units: units3,
        factor: factor,
        gsiStrongWarn: gsiStrongWarn,
        throttled: false
      };
    }
    // Scan
    var totalKb = 0;
    partitions.forEach(function(p) { p.items.forEach(function(it) { totalKb += it.kb; }); }); // 34.8 KB
    var unitsS = Math.ceil(totalKb / 4); // 9
    return {
      hashTxt: 'NO PK HASH -> FULL SCAN',
      expr: 'Scan + FilterExpression: status = "PENDING" (filters AFTER disk read!)',
      partsTouched: '3 / 3 (ALL SSDs)',
      kbRead: totalKb.toFixed(1),
      returned: '2 kept / 9 read',
      rcu: (unitsS * factor).toFixed(1),
      units: unitsS,
      factor: factor,
      gsiStrongWarn: false,
      throttled: state.hotKey
    };
  }

  function renderSvg(m) {
    var svg = document.getElementById('ddbSvg');
    var ap = state.ap;
    var o = '';

    o += '<defs>' +
      '<marker id="dAcc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="var(--accent)"/></marker>' +
      '<marker id="dGood" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="var(--good)"/></marker>' +
      '<marker id="dWarn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="var(--warn)"/></marker>' +
      '<marker id="dBad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="var(--bad)"/></marker>' +
      '</defs>';

    // Left: Request Router Node (x=10..182)
    o += '<rect x="10" y="54" width="172" height="148" rx="8" fill="var(--panel-alt)" stroke="var(--accent)" stroke-width="1.6"/>';
    o += '<text x="96" y="74" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--accent)">REQUEST ROUTER</text>';
    o += '<text x="96" y="92" text-anchor="middle" font-size="9" font-family="monospace" fill="var(--ink)">' + m.hashTxt + '</text>';
    o += '<rect x="20" y="102" width="152" height="38" rx="5" fill="var(--panel)" stroke="var(--border)" stroke-width="1"/>';
    o += '<text x="96" y="117" text-anchor="middle" font-size="9" font-weight="700" fill="var(--muted)">Keyspace Ring Lookup</text>';
    o += '<text x="96" y="131" text-anchor="middle" font-size="9.2" font-family="monospace" fill="var(--ink)">' +
      (ap === 'gsi' ? 'Route -> GSI1 Shard' : (ap === 'scan' ? 'Broadcast -> P1, P2, P3' : 'O(1) Jump -> Partition P1')) + '</text>';

    // Token Bucket Meter inside Router
    var p1Load = state.hotKey ? '3,600 / 3,000 RCU/s' : '420 / 3,000 RCU/s';
    var barW = state.hotKey ? 148 : 32;
    o += '<text x="22" y="156" font-size="8.8" font-weight="700" fill="' + (state.hotKey ? 'var(--bad)' : 'var(--muted)') + '">P1 Token Bucket: ' + p1Load + '</text>';
    o += '<rect x="20" y="162" width="152" height="10" rx="4" fill="var(--panel)" stroke="var(--border)" stroke-width="0.9"/>';
    o += '<rect x="22" y="164" width="' + barW + '" height="6" rx="3" fill="' + (state.hotKey ? 'var(--bad)' : 'var(--good)') + '"/>';
    o += '<text x="96" y="189" text-anchor="middle" font-size="8.5" fill="' + (state.hotKey ? 'var(--bad)' : 'var(--muted)') + '">' +
      (state.hotKey ? 'HTTP 400 Throttled (Hot Key!)' : 'Hard limit: 3k RCU / 1k WCU per part') + '</text>';

    // Center: 3 Base Table Physical Partitions (x=216..632)
    o += '<text x="424" y="17" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink)">BASE SINGLE TABLE: 3 PHYSICAL STORAGE PARTITIONS (Sorted by SK B-Tree)</text>';

    for (var pIdx = 0; pIdx < partitions.length; pIdx++) {
      var p = partitions[pIdx];
      var pActive = (ap === 'scan') || ((ap === 'itemcol' || ap === 'range') && pIdx === 0);
      var pThrottled = pActive && pIdx === 0 && state.hotKey;
      var pStroke = pThrottled ? 'var(--bad)' : (pActive ? (ap === 'scan' ? 'var(--warn)' : 'var(--accent)') : 'var(--border)');

      o += '<rect x="216" y="' + p.y + '" width="416" height="70" rx="7" fill="var(--panel-alt)" stroke="' + pStroke + '" stroke-width="' + (pActive ? 1.7 : 1.1) + '" opacity="' + (pActive || ap === 'gsi' ? 1 : 0.55) + '"/>';
      o += '<text x="226" y="' + (p.y + 14) + '" font-size="9.2" font-weight="800" fill="var(--ink)">' + p.id + ' [' + p.range + ']</text>';
      if (pThrottled) {
        o += '<text x="622" y="' + (p.y + 14) + '" text-anchor="end" font-size="9" font-weight="800" fill="var(--bad)">THROTTLED (>3,000 RCU/s)</text>';
      }

      // Render 3 items inside each partition
      for (var r = 0; r < p.items.length; r++) {
        var it = p.items[r];
        var iy = p.y + 20 + r * 15.5;
        var rowState = 'idle'; // 'hit' | 'wasted' | 'skipped' | 'idle'
        if (ap === 'itemcol' && pIdx === 0) rowState = 'hit';
        else if (ap === 'range' && pIdx === 0) rowState = (r === 2 ? 'hit' : 'skipped');
        else if (ap === 'scan') rowState = (it.pending ? 'hit' : 'wasted');

        var rFill = 'var(--panel)';
        var rTxt = 'var(--muted)';
        var tag = it.kb.toFixed(1) + ' KB';
        if (rowState === 'hit') {
          rFill = 'color-mix(in srgb, var(--good) 18%, var(--panel))';
          rTxt = 'var(--ink)';
          tag = 'READ ' + it.kb.toFixed(1) + 'KB';
        } else if (rowState === 'wasted') {
          rFill = 'color-mix(in srgb, var(--warn) 16%, var(--panel))';
          rTxt = 'var(--ink)';
          tag = 'DROP ' + it.kb.toFixed(1) + 'KB';
        } else if (rowState === 'skipped') {
          tag = 'B-TREE SKIP';
        }

        o += '<rect x="224" y="' + iy + '" width="400" height="14" rx="3" fill="' + rFill + '"/>';
        o += '<text x="230" y="' + (iy + 10.5) + '" font-size="8.8" font-family="monospace" fill="' + rTxt + '">' + it.pk + '</text>';
        o += '<text x="368" y="' + (iy + 10.5) + '" font-size="8.8" font-family="monospace" font-weight="' + (rowState === 'hit' ? '700' : '400') + '" fill="' + rTxt + '">' + it.sk + '</text>';
        var tagCol = rowState === 'hit' ? 'var(--good)' : (rowState === 'wasted' ? 'var(--warn)' : 'var(--muted)');
        o += '<text x="618" y="' + (iy + 10.5) + '" text-anchor="end" font-size="8.4" font-family="monospace" font-weight="700" fill="' + tagCol + '">' + tag + '</text>';
      }

      // Router -> Partition Wire
      if (pActive) {
        var wCol = pThrottled ? 'var(--bad)' : (ap === 'scan' ? 'var(--warn)' : 'var(--accent)');
        var wMark = pThrottled ? 'dBad' : (ap === 'scan' ? 'dWarn' : 'dAcc');
        o += '<path d="M 182 124 L 216 ' + (p.y + 35) + '" fill="none" stroke="' + wCol + '" stroke-width="2.2" class="wire-anim" marker-end="url(#' + wMark + ')"/>';
      }
    }

    // Right: Sparse GSI1 (StatusIndex) Box (x=666..890)
    var gsiActive = (ap === 'gsi');
    o += '<rect x="666" y="42" width="224" height="172" rx="8" fill="var(--panel-alt)" stroke="' + (gsiActive ? 'var(--good)' : 'var(--border)') + '" stroke-width="' + (gsiActive ? 1.9 : 1.2) + '"/>';
    o += '<text x="778" y="60" text-anchor="middle" font-size="10" font-weight="800" fill="' + (gsiActive ? 'var(--good)' : 'var(--ink)') + '">GSI1: StatusIndex (Sparse)</text>';
    o += '<text x="778" y="74" text-anchor="middle" font-size="8.6" fill="var(--muted)">Async CDC Stream (Eventual Reads Only)</text>';

    for (var g = 0; g < gsiItems.length; g++) {
      var gi = gsiItems[g];
      var gy = 86 + g * 28;
      var gHit = gsiActive && g < 2;
      o += '<rect x="676" y="' + gy + '" width="204" height="23" rx="4" fill="' +
        (gHit ? 'color-mix(in srgb, var(--good) 18%, var(--panel))' : 'var(--panel)') +
        '" stroke="' + (gHit ? 'var(--good)' : 'var(--border)') + '" stroke-width="1"/>';
      o += '<text x="682" y="' + (gy + 10.5) + '" font-size="8.4" font-family="monospace" font-weight="700" fill="var(--ink)">' + gi.pk + '</text>';
      o += '<text x="682" y="' + (gy + 20) + '" font-size="8.2" font-family="monospace" fill="var(--muted)">SK: ' + gi.sk + ' (' + gi.kb + 'KB)</text>';
    }

    o += '<text x="778" y="186" text-anchor="middle" font-size="8.6" fill="var(--muted)">Profiles/Products lack GSI1PK -></text>';
    o += '<text x="778" y="198" text-anchor="middle" font-size="8.6" font-weight="700" fill="var(--good)">0 bytes projected (free filtering!)</text>';

    // Async CDC dashed arrow Base -> GSI1
    o += '<path d="M 632 138 L 666 138" fill="none" stroke="var(--border)" stroke-width="1.3" stroke-dasharray="3 3"/>';

    // Router -> GSI1 direct arc when AP3 is active
    if (gsiActive) {
      o += '<path d="M 182 88 C 310 2, 570 2, 666 64" fill="none" stroke="var(--good)" stroke-width="2.4" class="wire-anim" marker-end="url(#dGood)"/>';
    }

    svg.innerHTML = o;
  }

  function renderStats(m) {
    var grid = document.getElementById('statsGrid');
    var warnNote = m.gsiStrongWarn ? ' (Forced Eventual: GSI disallows Strong!)' : '';
    var healthVal = m.throttled ? 'HTTP 400 THROTTLED' : (state.ap === 'scan' ? '78% Wasted Disk I/O' : 'Optimal O(log N)');
    var healthCol = m.throttled ? 'var(--bad)' : (state.ap === 'scan' ? 'var(--warn)' : 'var(--good)');

    grid.innerHTML =
      '<div class="stat-card">' +
        '<div class="stat-lbl">Partitions Touched</div>' +
        '<div class="stat-val">' + m.partsTouched + '</div>' +
        '<div class="stat-sub">' + m.returned + '</div>' +
      '</div>' +
      '<div class="stat-card">' +
        '<div class="stat-lbl">Bytes Read Before Filter</div>' +
        '<div class="stat-val">' + m.kbRead + ' KB</div>' +
        '<div class="stat-sub">ceil(' + m.kbRead + ' / 4 KB) = ' + m.units + ' read unit(s)</div>' +
      '</div>' +
      '<div class="stat-card">' +
        '<div class="stat-lbl">Consumed Capacity</div>' +
        '<div class="stat-val" style="color:var(--accent)">' + m.rcu + ' RCU</div>' +
        '<div class="stat-sub">' + m.units + ' * ' + m.factor + 'x' + warnNote + '</div>' +
      '</div>' +
      '<div class="stat-card">' +
        '<div class="stat-lbl">Engine Verdict</div>' +
        '<div class="stat-val" style="color:' + healthCol + '">' + healthVal + '</div>' +
        '<div class="stat-sub">' + m.expr + '</div>' +
      '</div>';
  }

  function render() {
    var m = computeMetrics();
    renderSvg(m);
    renderStats(m);
  }

  render();
})();
</script>
</body>
</html>
```

---

## DynamoDB Streams

Change Data Capture (CDC) for DynamoDB. Every write (insert, update, delete) is recorded in a time-ordered stream.

| View Type          | What You Get                              |
| ------------------ | ----------------------------------------- |
| KEYS_ONLY          | Only the key attributes of modified items |
| NEW_IMAGE          | The entire item after modification        |
| OLD_IMAGE          | The entire item before modification       |
| NEW_AND_OLD_IMAGES | Both before and after                     |

**Use cases:**

- Trigger Lambda on item changes (event-driven)
- Replicate data to Elasticsearch/OpenSearch for full-text search
- Maintain materialized views or aggregates
- Cross-region replication (used internally by Global Tables)

```bash
aws dynamodb update-table \
  --table-name Orders \
  --stream-specification StreamEnabled=true,StreamViewType=NEW_AND_OLD_IMAGES
```

---

## Transactions

DynamoDB supports ACID transactions across multiple items and tables within a single AWS account and Region.

```bash
aws dynamodb transact-write-items --transact-items '[
  {
    "Put": {
      "TableName": "Orders",
      "Item": {"customerId": {"S": "c-100"}, "orderDate": {"S": "2024-06-01"}, "total": {"N": "99.99"}},
      "ConditionExpression": "attribute_not_exists(customerId)"
    }
  },
  {
    "Update": {
      "TableName": "Inventory",
      "Key": {"productId": {"S": "p-500"}},
      "UpdateExpression": "SET stock = stock - :qty",
      "ConditionExpression": "stock >= :qty",
      "ExpressionAttributeValues": {":qty": {"N": "1"}}
    }
  }
]'
```

- **TransactWriteItems**: Up to 100 items, all-or-nothing
- **TransactGetItems**: Up to 100 items, consistent snapshot read
- Cost: 2x the normal RCU/WCU (transactional overhead)

---

## TTL (Time to Live)

Automatically deletes expired items at no cost. You designate an attribute that holds a Unix epoch timestamp. DynamoDB deletes items within ~48 hours of expiration (not instant, but free).

```bash
aws dynamodb update-time-to-live \
  --table-name Sessions \
  --time-to-live-specification Enabled=true,AttributeName=expiresAt
```

Use cases: session stores, temporary tokens, event logs with retention policies.

---

## DAX (DynamoDB Accelerator)

An in-memory cache that sits in front of DynamoDB. Fully managed, API-compatible -- you change the endpoint in your application, and reads go through DAX.

- **Microsecond** read latency (vs. single-digit millisecond for DynamoDB)
- Write-through cache: writes go to DynamoDB and cache simultaneously
- Ideal for read-heavy, latency-sensitive workloads (e.g., gaming leaderboards)
- Not useful if your workload is write-heavy or if you always need strongly consistent reads (DAX only supports eventually consistent reads)

---

## Global Tables

Multi-Region, fully replicated tables with active-active read/write in every Region.

- Built on DynamoDB Streams
- Conflict resolution: last-writer-wins (based on timestamp)
- All replica tables have the same table name
- Adds latency for cross-region replication (~1 second typical)

```bash
# Add a replica to an existing table
aws dynamodb update-table \
  --table-name Users \
  --replica-updates '[{"Create": {"RegionName": "eu-west-1"}}]'
```

Use cases: globally distributed applications, disaster recovery, low-latency reads for users worldwide.

---

## Common CLI Commands

```bash
# Create a table
aws dynamodb create-table \
  --table-name Orders \
  --attribute-definitions \
    AttributeName=customerId,AttributeType=S \
    AttributeName=orderDate,AttributeType=S \
  --key-schema \
    AttributeName=customerId,KeyType=HASH \
    AttributeName=orderDate,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST

# Put an item
aws dynamodb put-item \
  --table-name Orders \
  --item '{
    "customerId": {"S": "c-100"},
    "orderDate": {"S": "2024-06-01"},
    "total": {"N": "149.99"},
    "status": {"S": "pending"}
  }'

# Get an item
aws dynamodb get-item \
  --table-name Orders \
  --key '{"customerId": {"S": "c-100"}, "orderDate": {"S": "2024-06-01"}}' \
  --consistent-read

# Query by partition key with sort key condition
aws dynamodb query \
  --table-name Orders \
  --key-condition-expression "customerId = :cid AND orderDate >= :d" \
  --expression-attribute-values '{":cid": {"S": "c-100"}, ":d": {"S": "2024-01-01"}}'

# Update an item
aws dynamodb update-item \
  --table-name Orders \
  --key '{"customerId": {"S": "c-100"}, "orderDate": {"S": "2024-06-01"}}' \
  --update-expression "SET #s = :status" \
  --expression-attribute-names '{"#s": "status"}' \
  --expression-attribute-values '{":status": {"S": "shipped"}}'

# Delete an item
aws dynamodb delete-item \
  --table-name Orders \
  --key '{"customerId": {"S": "c-100"}, "orderDate": {"S": "2024-06-01"}}'

# Describe a table
aws dynamodb describe-table --table-name Orders

# List all tables
aws dynamodb list-tables

# Create a GSI on an existing table
aws dynamodb update-table \
  --table-name Orders \
  --attribute-definitions AttributeName=status,AttributeType=S \
  --global-secondary-index-updates '[{
    "Create": {
      "IndexName": "StatusIndex",
      "KeySchema": [
        {"AttributeName": "status", "KeyType": "HASH"},
        {"AttributeName": "orderDate", "KeyType": "RANGE"}
      ],
      "Projection": {"ProjectionType": "ALL"}
    }
  }]'
```

---

## Common Gotchas

| Gotcha                                        | Detail                                                                                                                                                                                                                          |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Hot partition problem**                     | If one partition key value gets disproportionate traffic, that partition throttles even if overall table capacity is sufficient. Design keys for uniform distribution.                                                          |
| **400 KB item size limit**                    | If your items approach this, rethink your model. Store large blobs in S3 and keep a reference in DynamoDB.                                                                                                                      |
| **GSIs are eventually consistent**            | You cannot do strongly consistent reads on a GSI. If you need consistency, query the base table.                                                                                                                                |
| **1 MB query result limit**                   | A single Query or Scan call returns at most 1 MB. Paginate using `LastEvaluatedKey`.                                                                                                                                            |
| **FilterExpression runs AFTER read**          | Filtering does not reduce RCU consumption. DynamoDB reads the data, charges you, then filters. Design your keys so the `KeyConditionExpression` does the heavy lifting.                                                         |
| **LSIs cannot be added after table creation** | Plan your LSIs upfront or just use GSIs.                                                                                                                                                                                        |
| **GSI backfill takes time**                   | Creating a GSI on a large table can take hours. It consumes read capacity from the base table.                                                                                                                                  |
| **No cross-table joins**                      | This is not SQL. Model your data for your access patterns, not for normalization.                                                                                                                                               |
| **Provisioned mode throttling**               | If you exceed provisioned RCU/WCU, requests get throttled (HTTP 400 ProvisionedThroughputExceededException). Auto-scaling reacts in minutes, not seconds.                                                                       |
| **Transactions are 2x cost**                  | Transactional reads cost 2 RCU per 4 KB; transactional writes cost 2 WCU per 1 KB. Use transactions only when you need atomicity.                                                                                               |
| **TTL deletion is not instant**               | Items may persist up to 48 hours past their TTL. Do not rely on TTL for hard security boundaries -- add a filter condition in your queries.                                                                                     |
| **On-demand can still throttle**              | On-demand mode doubles the previous peak throughput within 30 minutes. If traffic spikes from zero to millions instantly, you can still be throttled. Pre-warm with provisioned mode for known spikes (e.g., product launches). |
