# MySQL Deep Dive

MySQL is the world's most popular open-source database. It powers most of the internet -- Wikipedia, Facebook (Meta), Twitter (X), Uber, Airbnb. Despite PostgreSQL's rise, MySQL remains dominant in production, especially in high-throughput read-heavy workloads. Understanding InnoDB internals is essential for backend engineer interviews.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [InnoDB Storage Engine](#innodb-storage-engine)
3. [Buffer Pool](#buffer-pool)
4. [Redo Log and Undo Log](#redo-log-and-undo-log)
5. [Locking and MVCC](#locking-and-mvcc)
6. [Replication](#replication)
7. [MySQL 8.0+ Features](#mysql-80-features)
8. [Performance Tuning](#performance-tuning)
9. [MySQL vs PostgreSQL](#mysql-vs-postgresql)
10. [Common Interview Questions](#common-interview-questions)

---

## Architecture Overview

```
Client Connections
       |
       v
+------------------+
| Connection Pool  |  <-- Thread-per-connection (not process-per-connection like PG)
+------------------+
       |
       v
+------------------+
| SQL Layer        |  Parser -> Optimizer -> Executor
+------------------+
       |
       v
+------------------+     +------------------+     +------------------+
| InnoDB           |     | MyISAM           |     | Memory           |
| (default engine) |     | (legacy, no txn) |     | (temp tables)    |
+------------------+     +------------------+     +------------------+
       |
       v
+------------------+
| Tablespace Files |  (.ibd files, one per table by default)
+------------------+
```

**Key difference from PostgreSQL:** MySQL uses a **thread-per-connection** model, not a process-per-connection model. Threads share memory and are lighter weight. However, you still need connection pooling at scale (MySQL's native connection handling caps around 5000-10000).

---

## InnoDB Storage Engine

InnoDB is the default and only production-worthy engine. Always use it.

### Clustered Index

InnoDB stores data **sorted by the primary key** in a B+tree (the "clustered index"). The leaf nodes of the primary key index contain the actual row data.

```
Primary Key B+tree (Clustered Index)
+--------+--------+--------+
| PK=1   | PK=5   | PK=10  |  <-- Internal nodes
+--------+--------+--------+
    |         |         |
    v         v         v
+--------+ +--------+ +--------+
| PK=1   | | PK=5   | | PK=10  |  <-- Leaf nodes contain FULL ROW DATA
| name=A | | name=C | | name=E |
| age=25 | | age=30 | | age=35 |
+--------+ +--------+ +--------+

Secondary Index B+tree
+--------+--------+--------+
| name=A | name=C | name=E |  <-- Leaf nodes contain PRIMARY KEY value
| -> PK1 | -> PK5 | -> PK10|
+--------+--------+--------+
```

**Implications:**

- Secondary index lookups require two B+tree traversals (secondary -> PK -> row data)
- Sequential inserts by PK are fast (append to end of B+tree)
- Random inserts cause page splits (use auto-increment or UUID v7)
- `SELECT *` is expensive with secondary indexes (has to go back to clustered index)

### Page Structure

InnoDB stores data in 16 KB pages (`innodb_page_size`). Because each B+tree leaf page must fit at least 2 records (plus page headers and trailers), the **maximum inline row size in a 16 KB page is ~8 KB (~8,126 bytes)** excluding off-page variable-length columns. When a row exceeds this inline limit, InnoDB's default `DYNAMIC` row format moves large variable-length columns (`VARCHAR`, `VARBINARY`, `TEXT`, `BLOB`, `JSON`) to off-page overflow pages, storing only a 20-byte pointer inline.

---

## Buffer Pool

The buffer pool is InnoDB's most important memory structure. It caches data and index pages in memory to avoid disk I/O.

```
+----------------------------------------------------------+
|                     Buffer Pool                           |
|  +--------------------------------------------------+    |
|  | Young Sublist (5/8)  | Old Sublist (3/8)          |   |
|  | (frequently accessed)| (recently loaded)           |   |
|  +--------------------------------------------------+    |
|                                                           |
|  Modified (dirty) pages are flushed to disk               |
|  by the page cleaner threads                              |
+----------------------------------------------------------+
```

### Key Parameters

| Parameter                             | Default | Recommendation                 |
| ------------------------------------- | ------- | ------------------------------ |
| `innodb_buffer_pool_size`             | 128 MB  | 70-80% of total RAM            |
| `innodb_buffer_pool_instances`        | 8       | 1 per GB of buffer pool        |
| `innodb_buffer_pool_dump_at_shutdown` | ON      | Warm up buffer pool on restart |
| `innodb_buffer_pool_load_at_startup`  | ON      | Load saved buffer pool         |

### Buffer Pool Hit Ratio

```sql
SHOW GLOBAL STATUS LIKE 'Innodb_buffer_pool_read%';
-- Hit ratio = 1 - (Innodb_buffer_pool_reads / Innodb_buffer_pool_read_requests)
-- Should be > 99%
```

---

## Redo Log and Undo Log

### Redo Log (WAL equivalent)

Ensures durability. Changes are written to redo log before data files.

```
Transaction writes
       |
       v
+------------------+     +------------------+
| Log Buffer       | --> | Redo Log Files   |  (#innodb_redo/#ib_redo* in 8.0.30+; legacy ib_logfile0/1)
+------------------+     +------------------+
                                |
                                v (checkpoint)
                         +------------------+
                         | Tablespace Files |
                         +------------------+
```

| Parameter                        | Default   | Purpose                                                                                      |
| -------------------------------- | --------- | -------------------------------------------------------------------------------------------- |
| `innodb_redo_log_capacity`       | `100 MB`  | Total redo log capacity in MySQL 8.0.30+ (dynamically resizable online; tune to 2–16 GB)     |
| `innodb_log_file_size`           | `48 MB`   | Legacy per-file redo size (deprecated in MySQL 8.0.30 in favor of `innodb_redo_log_capacity`) |
| `innodb_log_files_in_group`      | `2`       | Legacy number of redo log files (deprecated in MySQL 8.0.30; 8.0.30+ manages 32 `#ib_redo*`) |
| `innodb_flush_log_at_trx_commit` | `1`       | When to flush redo log                                                                       |

**`innodb_flush_log_at_trx_commit`:**

- `1` -- Flush to disk on every commit (safest, ACID compliant)
- `2` -- Write to OS cache on commit, flush every second (lose 1s on OS crash)
- `0` -- Write and flush every second (lose 1s on MySQL crash)

### Undo Log

Used for MVCC and rollback. Stores previous versions of modified rows.

```
Before UPDATE: Row(id=1, name='Alice', trx_id=100)
After UPDATE:  Row(id=1, name='Bob',   trx_id=200)

Undo log stores: (id=1, name='Alice') so trx_id < 200 can still see 'Alice'
```

Unlike PostgreSQL (which stores old versions in the heap), MySQL stores undo data separately. This means:

- No table bloat from updates (big advantage over PostgreSQL)
- Undo log can grow if long-running transactions hold old snapshots
- Purge thread cleans up undo log (equivalent to VACUUM)

---

## Locking and MVCC

### Lock Types

| Lock                       | Scope                     | Example                                         |
| -------------------------- | ------------------------- | ----------------------------------------------- |
| **Row lock (record lock)** | Single index record       | `SELECT ... FOR UPDATE WHERE id = 1`            |
| **Gap lock**               | Gap between index records | Prevents phantom reads in REPEATABLE READ       |
| **Next-key lock**          | Record + gap before it    | Default for REPEATABLE READ (prevents phantoms) |
| **Intention lock**         | Table level               | Signals row-level lock intention (IS, IX)       |

### Gap Locks (Unique to MySQL/InnoDB)

```sql
-- In REPEATABLE READ, this locks the gap (3, 7) if no row with id=5 exists
SELECT * FROM t WHERE id = 5 FOR UPDATE;

-- Range scan locks gaps too
SELECT * FROM t WHERE id BETWEEN 3 AND 7 FOR UPDATE;
-- Locks: record 3, gap (3,7), record 7, gap (7, next_record)
```

**Gap locks are the #1 cause of unexpected deadlocks in MySQL.** They do not exist in PostgreSQL's REPEATABLE READ (which uses SSI instead).

### Interactive InnoDB B+Tree & Gap / Next-Key Lock Lab

Toggle between `REPEATABLE READ` and `READ COMMITTED`, pick a `SELECT ... FOR UPDATE` query on `T1`, and fire concurrent `T2` writes to see exact locked intervals (`Record [k]`, `Gap (a, b)`, `Next-Key (a, b]`) and secondary-to-clustered B+tree traversals.

```html preview title="InnoDB Clustered B+Tree Secondary Lookup & Gap / Next-Key Lock Visualizer"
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
  .bar {
    display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between;
    background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 8px 10px;
  }
  .group { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
  .lbl { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); margin-right: 2px; }
  button {
    font: inherit; font-size: 11.5px; font-weight: 600; padding: 4px 8px;
    border-radius: 6px; cursor: pointer; border: 1px solid var(--border);
    background: var(--panel-alt); color: var(--ink);
  }
  button:hover { border-color: var(--accent); }
  button.active { background: var(--accent); color: #fff; border-color: var(--accent); }
  .grid {
    display: grid; gap: 10px;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr));
  }
  @media (min-width: 740px) {
    .grid { grid-template-columns: minmax(0, 1.48fr) minmax(0, 1fr); }
  }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px;
  }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; }
  .kv {
    background: var(--panel-alt); border: 1px solid var(--border); border-radius: 8px;
    padding: 7px 9px; font-size: 11.5px;
  }
  .kv-row { display: flex; justify-content: space-between; gap: 8px; padding: 2px 0; border-bottom: 1px dashed var(--border); }
  .kv-row:last-child { border-bottom: 0; }
  .probes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; }
  .verdict {
    background: var(--panel-alt); border: 1px solid var(--border); border-radius: 8px;
    padding: 8px 9px; font-size: 11.5px; flex: 1;
  }
  .badge { display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 10.5px; font-weight: 700; }
  .b-good { background: rgba(5,150,105,0.15); color: var(--good); }
  .b-bad { background: rgba(220,38,38,0.16); color: var(--bad); }
  .b-warn { background: rgba(217,119,6,0.16); color: var(--warn); }
</style>
</head>
<body>
<div class="wrap">
  <div class="bar">
    <div class="group" role="group" aria-label="Isolation level">
      <span class="lbl">Isolation:</span>
      <button type="button" data-iso="RR" class="active">REPEATABLE READ</button>
      <button type="button" data-iso="RC">READ COMMITTED</button>
    </div>
    <div class="group" role="group" aria-label="Transaction T1 query">
      <span class="lbl">T1 (FOR UPDATE):</span>
      <button type="button" data-q="miss" class="active mono">id = 5 (miss)</button>
      <button type="button" data-q="hit" class="mono">id = 7 (PK hit)</button>
      <button type="button" data-q="range" class="mono">id BETWEEN 3 AND 7</button>
      <button type="button" data-q="sec" class="mono">age = 30 (2nd idx)</button>
    </div>
  </div>

  <div class="grid">
    <div class="card">
      <svg id="inno-svg" viewBox="0 0 540 258" width="100%" height="auto" role="img" aria-label="InnoDB secondary and clustered B+tree lock intervals"></svg>
    </div>

    <div class="card">
      <div class="kv mono" id="lock-summary"></div>
      <div class="lbl">Test Concurrent Transaction T2:</div>
      <div class="probes">
        <button type="button" data-t2="ins4" class="mono active">INSERT id=4, age=27</button>
        <button type="button" data-t2="ins8" class="mono">INSERT id=8, age=31</button>
        <button type="button" data-t2="ins12" class="mono">INSERT id=12, age=39</button>
        <button type="button" data-t2="upd7" class="mono">UPDATE id=7</button>
      </div>
      <div class="verdict" id="t2-verdict"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var state = { iso: 'RR', q: 'miss', t2: 'ins4' };
  // Existing rows: id=[1, 3, 7, 10, 15], age=[20, 25, 30, 35, 42]
  // Gaps: g0=(-inf,1), g1=(1,3), g2=(3,7), g3=(7,10), g4=(10,15), g5=(15,+inf)

  function computeLocks(iso, q) {
    var rr = iso === 'RR';
    if (q === 'miss') {
      return {
        sql: 'SELECT * FROM users WHERE id = 5 FOR UPDATE;',
        pkRecs: [],
        pkGaps: rr ? [2] : [],
        secUsed: false, secGaps: [], secRecs: [],
        intervalStr: rr ? 'PRIMARY Gap (3, 7)' : 'NONE (0 locks held)',
        lockMode: rr ? 'LOCK_GAP' : 'Unlocked (RC)',
        probe: function(t2) {
          if (t2 === 'ins4') return rr
            ? { ok: false, msg: '<span class="badge b-bad">BLOCKED (LOCK WAIT)</span> T2 needs Insert Intention Lock on gap <code class="mono">(3, 7)</code>, which conflicts with T1\'s <code class="mono">LOCK_GAP (3, 7)</code>!' }
            : { ok: true, msg: '<span class="badge b-good">GRANTED</span> Under <code class="mono">READ COMMITTED</code>, InnoDB skips gap locks, so <code class="mono">id=4</code> inserts into <code class="mono">(3, 7)</code> immediately.' };
          return { ok: true, msg: '<span class="badge b-good">GRANTED</span> Target slot lies outside T1\'s locked interval.' };
        }
      };
    }
    if (q === 'hit') {
      return {
        sql: 'SELECT * FROM users WHERE id = 7 FOR UPDATE;',
        pkRecs: [7], pkGaps: [], secUsed: false, secGaps: [], secRecs: [],
        intervalStr: 'PRIMARY Record [7] only',
        lockMode: 'LOCK_REC_NOT_GAP',
        probe: function(t2) {
          if (t2 === 'upd7') return { ok: false, msg: '<span class="badge b-bad">BLOCKED (LOCK WAIT)</span> T1 holds <code class="mono">LOCK_X | LOCK_REC_NOT_GAP</code> on clustered record <code class="mono">PK=7</code>.' };
          return { ok: true, msg: '<span class="badge b-good">GRANTED</span> Exact match on a <b>UNIQUE/PRIMARY</b> index downgrades Next-Key <code class="mono">(3, 7]</code> to Record Lock <code class="mono">[7]</code> even in <code class="mono">REPEATABLE READ</code>!' };
        }
      };
    }
    if (q === 'range') {
      return {
        sql: 'SELECT * FROM users WHERE id BETWEEN 3 AND 7 FOR UPDATE;',
        pkRecs: [3, 7],
        pkGaps: rr ? [2, 3] : [],
        secUsed: false, secGaps: [], secRecs: [],
        intervalStr: rr ? 'PRIMARY [3] ∪ (3, 7] ∪ (7, 10)' : 'PRIMARY Records [3], [7]',
        lockMode: rr ? 'Next-Key + Trailing Gap' : 'Record Locks Only (RC)',
        probe: function(t2) {
          if (t2 === 'upd7') return { ok: false, msg: '<span class="badge b-bad">BLOCKED</span> Record <code class="mono">PK=7</code> is X-locked by T1.' };
          if (t2 === 'ins4') return rr
            ? { ok: false, msg: '<span class="badge b-bad">BLOCKED</span> Next-Key lock <code class="mono">(3, 7]</code> prevents phantom inserts inside <code class="mono">BETWEEN 3 AND 7</code>.' }
            : { ok: true, msg: '<span class="badge b-good">GRANTED (Phantom Possible!)</span> <code class="mono">READ COMMITTED</code> holds no gap lock on <code class="mono">(3, 7)</code>.' };
          if (t2 === 'ins8') return rr
            ? { ok: false, msg: '<span class="badge b-bad">BLOCKED</span> Range scan visited <code class="mono">id=10</code> to find end-of-range, locking trailing gap <code class="mono">(7, 10)</code>!' }
            : { ok: true, msg: '<span class="badge b-good">GRANTED</span> <code class="mono">READ COMMITTED</code> releases unmatched boundary locks and holds no gaps.' };
          return { ok: true, msg: '<span class="badge b-good">GRANTED</span> <code class="mono">id=12</code> is in <code class="mono">(10, 15)</code>, beyond T1\'s scan stop point.' };
        }
      };
    }
    // Secondary index lookup: age = 30
    return {
      sql: 'SELECT * FROM users WHERE age = 30 FOR UPDATE;',
      pkRecs: [7], pkGaps: [],
      secUsed: true, secRecs: [30], secGaps: rr ? [2, 3] : [],
      intervalStr: rr ? 'idx_age (25, 30] ∪ (30, 35) + PK [7]' : 'idx_age [30] + PK [7]',
      lockMode: rr ? '2-Tree: Next-Key + PK Rec' : '2-Tree: Record Locks',
      probe: function(t2) {
        if (t2 === 'upd7') return { ok: false, msg: '<span class="badge b-bad">BLOCKED</span> Secondary lookup followed pointer <code class="mono">age=30 &rarr; PK=7</code> and X-locked <code class="mono">PK=7</code> in clustered B+tree.' };
        if (t2 === 'ins4' || t2 === 'ins8') return rr
          ? { ok: false, msg: '<span class="badge b-bad">BLOCKED on idx_age!</span> Non-unique index <code class="mono">idx_age</code> locked <code class="mono">(25, 30]</code> and <code class="mono">(30, 35)</code>, blocking <code class="mono">age=' + (t2 === 'ins4' ? '27' : '31') + '</code>!' }
          : { ok: true, msg: '<span class="badge b-good">GRANTED</span> <code class="mono">READ COMMITTED</code> locks only <code class="mono">idx_age=30</code> and <code class="mono">PK=7</code> with zero gap locks.' };
        return { ok: true, msg: '<span class="badge b-good">GRANTED</span> <code class="mono">id=12, age=39</code> falls in <code class="mono">(35, 42)</code>, outside T1\'s secondary-index gap locks.' };
      }
    };
  }

  document.querySelectorAll('[data-iso]').forEach(function(b) {
    b.addEventListener('click', function() {
      state.iso = b.getAttribute('data-iso');
      document.querySelectorAll('[data-iso]').forEach(function(x) { x.classList.toggle('active', x === b); });
      render();
    });
  });
  document.querySelectorAll('[data-q]').forEach(function(b) {
    b.addEventListener('click', function() {
      state.q = b.getAttribute('data-q');
      document.querySelectorAll('[data-q]').forEach(function(x) { x.classList.toggle('active', x === b); });
      render();
    });
  });
  document.querySelectorAll('[data-t2]').forEach(function(b) {
    b.addEventListener('click', function() {
      state.t2 = b.getAttribute('data-t2');
      document.querySelectorAll('[data-t2]').forEach(function(x) { x.classList.toggle('active', x === b); });
      render();
    });
  });

  function render() {
    var L = computeLocks(state.iso, state.q);
    var res = L.probe(state.t2);

    document.getElementById('lock-summary').innerHTML =
      '<div class="kv-row"><span style="color:var(--muted)">Locked Set</span><span style="font-weight:700;color:var(--accent)">' + L.intervalStr + '</span></div>' +
      '<div class="kv-row"><span style="color:var(--muted)">InnoDB Mode</span><span style="font-weight:700">' + L.lockMode + '</span></div>' +
      '<div class="kv-row"><span style="color:var(--muted)">B+Tree Hops</span><span style="font-weight:700">' + (L.secUsed ? '2 (idx_age -> PRIMARY)' : '1 (PRIMARY Clustered)') + '</span></div>';

    document.getElementById('t2-verdict').innerHTML = res.msg;

    var rows = [
      { pk: 1, age: 20, name: 'Ana' },
      { pk: 3, age: 25, name: 'Ben' },
      { pk: 7, age: 30, name: 'Cam' },
      { pk: 10, age: 35, name: 'Dan' },
      { pk: 15, age: 42, name: 'Eva' }
    ];

    var svg = '<defs><marker id="i-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 9 5 L 0 9 z" fill="var(--accent)"/></marker></defs>';

    // Secondary index strip
    svg += '<text x="14" y="20" font-size="10.5" font-weight="700" fill="' + (L.secUsed ? 'var(--accent)' : 'var(--muted)') + '">Secondary B+Tree: idx_age (Leaf stores age + PK pointer)</text>';
    rows.forEach(function(r, i) {
      var x = 28 + i * 100;
      if (i > 0) {
        var gLocked = L.secGaps.indexOf(i) >= 0;
        svg += '<rect x="' + (x - 24) + '" y="36" width="22" height="24" rx="4" fill="' + (gLocked ? 'rgba(217,119,6,0.25)' : 'var(--panel-alt)') + '" stroke="' + (gLocked ? 'var(--warn)' : 'var(--border)') + '" stroke-dasharray="3 2"/>';
        if (gLocked) svg += '<text x="' + (x - 13) + '" y="52" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--warn)">GAP</text>';
      }
      var rLocked = L.secRecs.indexOf(r.age) >= 0;
      svg += '<rect x="' + x + '" y="28" width="74" height="40" rx="6" fill="var(--panel-alt)" stroke="' + (rLocked ? 'var(--bad)' : (L.secUsed ? 'var(--border)' : 'var(--border)')) + '" stroke-width="' + (rLocked ? '2.2' : '1.2') + '" opacity="' + (L.secUsed ? '1' : '0.62') + '"/>' +
        '<text x="' + (x + 37) + '" y="45" text-anchor="middle" font-size="10" font-weight="700" font-family="ui-monospace, monospace" fill="var(--ink)">age=' + r.age + '</text>' +
        '<text x="' + (x + 37) + '" y="60" text-anchor="middle" font-size="9.2" font-family="ui-monospace, monospace" fill="var(--accent)">&rarr; PK=' + r.pk + '</text>';
    });

    if (L.secUsed) {
      svg += '<path d="M 265 70 L 265 126" stroke="var(--accent)" stroke-width="2.4" stroke-dasharray="4 3" marker-end="url(#i-arr)"/>' +
        '<text x="273" y="102" font-size="9.8" font-weight="700" fill="var(--accent)">Bookmark lookup (PK=7)</text>';
    } else {
      svg += '<text x="270" y="102" text-anchor="middle" font-size="9.8" fill="var(--muted)">Direct PRIMARY B+Tree search (16 KB page leaf level)</text>';
    }

    // Clustered index strip
    svg += '<text x="14" y="124" font-size="10.5" font-weight="700" fill="var(--ink)">Clustered B+Tree: PRIMARY (Leaf stores full row + trx_id + roll_ptr)</text>';
    rows.forEach(function(r, i) {
      var x = 28 + i * 100;
      if (i > 0) {
        var pGap = L.pkGaps.indexOf(i) >= 0;
        svg += '<rect x="' + (x - 24) + '" y="148" width="22" height="50" rx="4" fill="' + (pGap ? 'rgba(217,119,6,0.26)' : 'var(--panel-alt)') + '" stroke="' + (pGap ? 'var(--warn)' : 'var(--border)') + '" stroke-width="' + (pGap ? '1.8' : '1') + '" stroke-dasharray="3 2"/>' +
          '<text x="' + (x - 13) + '" y="176" text-anchor="middle" font-size="8.5" font-weight="700" fill="' + (pGap ? 'var(--warn)' : 'var(--muted)') + '">' + (pGap ? 'LOCK' : 'gap') + '</text>';
      }
      var pRec = L.pkRecs.indexOf(r.pk) >= 0;
      svg += '<rect x="' + x + '" y="134" width="74" height="76" rx="7" fill="var(--panel-alt)" stroke="' + (pRec ? 'var(--bad)' : 'var(--border)') + '" stroke-width="' + (pRec ? '2.3' : '1.3') + '"/>' +
        '<text x="' + (x + 37) + '" y="152" text-anchor="middle" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace" fill="' + (pRec ? 'var(--bad)' : 'var(--ink)') + '">PK=' + r.pk + (pRec ? ' [X]' : '') + '</text>' +
        '<text x="' + (x + 37) + '" y="169" text-anchor="middle" font-size="9.5" font-family="ui-monospace, monospace" fill="var(--muted)">name:' + r.name + '</text>' +
        '<text x="' + (x + 37) + '" y="184" text-anchor="middle" font-size="9.5" font-family="ui-monospace, monospace" fill="var(--muted)">age:' + r.age + '</text>' +
        '<text x="' + (x + 37) + '" y="199" text-anchor="middle" font-size="8.5" font-family="ui-monospace, monospace" fill="var(--muted)">trx_id:410</text>';
    });

    // T2 probe marker
    var probeX = { ins4: 215, ins8: 315, ins12: 415, upd7: 265 }[state.t2] || 215;
    var probeCol = res.ok ? 'var(--good)' : 'var(--bad)';
    svg += '<path d="M ' + probeX + ' 244 L ' + probeX + ' 214" stroke="' + probeCol + '" stroke-width="2.4" marker-end="url(#i-arr)"/>' +
      '<text x="' + probeX + '" y="254" text-anchor="middle" font-size="10" font-weight="700" font-family="ui-monospace, monospace" fill="' + probeCol + '">T2: ' + (res.ok ? 'GRANTED' : 'LOCK WAIT') + '</text>';

    document.getElementById('inno-svg').innerHTML = svg;
  }

  render();
})();
</script>
</body>
</html>
```

### Deadlock Detection

InnoDB has automatic deadlock detection. When detected, it rolls back the transaction with the fewest undo log records. You can monitor with:

```sql
SHOW ENGINE INNODB STATUS\G
-- Look for "LATEST DETECTED DEADLOCK" section
```

---

## Replication

### Binary Log (Binlog)

All replication in MySQL is based on the binary log, which records all changes.

```
Source (Primary)                Replica
+------------------+           +------------------+
| SQL Thread       |           | I/O Thread       |  <-- Fetches binlog events
| writes binlog    | --------> | writes relay log  |
+------------------+           +------------------+
                                       |
                                       v
                               +------------------+
                               | SQL Thread       |  <-- Replays relay log
                               | applies changes  |
                               +------------------+
```

### Binlog Formats

| Format        | How                                   | Pros                | Cons                                              |
| ------------- | ------------------------------------- | ------------------- | ------------------------------------------------- |
| **STATEMENT** | Logs SQL statements                   | Small log size      | Non-deterministic functions break (NOW(), RAND()) |
| **ROW**       | Logs actual row changes               | Deterministic, safe | Large log size for bulk updates                   |
| **MIXED**     | Statement by default, row when needed | Best of both        | Complex behavior                                  |

**Best practice:** Use ROW format. It is deterministic and safe. The extra disk space is worth the reliability.

### GTID Replication (MySQL 5.6+)

Global Transaction Identifiers give every transaction a unique ID: `source_uuid:transaction_id`.

```
Benefits:
- Easy failover: replica knows exactly which transactions it has
- No need to track binlog file + position
- Automatic transaction consistency checking
```

### Semi-Synchronous Replication

```
Source writes binlog -> at least one replica acknowledges -> source commits
```

Reduces data loss risk compared to async replication. With `rpl_semi_sync_source_wait_for_slave_count = 1`, the source waits for at least one replica to confirm receipt before returning to the client.

### Group Replication (MySQL 8.0)

Built-in Paxos-based multi-source replication. All nodes can accept writes (multi-primary) or one node is primary (single-primary). Conflict detection at row level.

---

## MySQL 8.0+ Features

| Feature                | Description                                                   |
| ---------------------- | ------------------------------------------------------------- |
| **Window functions**   | ROW_NUMBER, RANK, LAG, LEAD, etc.                             |
| **CTEs**               | WITH RECURSIVE support                                        |
| **JSON improvements**  | JSON_TABLE, multi-valued indexes, partial updates             |
| **Instant ADD COLUMN** | Adding column at end is instant (no table rebuild)            |
| **Invisible indexes**  | Test impact of dropping an index without actually dropping it |
| **Descending indexes** | B+tree can be sorted descending natively                      |
| **Roles**              | Named privilege sets for easier access management             |
| **Data dictionary**    | Transactional metadata (no more .frm files)                   |
| **Hash join**          | For equi-joins without usable indexes (was nested loop only)  |

---

## Performance Tuning

### Query Optimization

```sql
-- Check slow query log
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 1;  -- queries longer than 1 second

-- EXPLAIN format
EXPLAIN FORMAT=TREE SELECT ...;  -- MySQL 8.0 tree format
EXPLAIN ANALYZE SELECT ...;      -- Actually executes (8.0.18+)

-- Check index usage
SELECT * FROM sys.schema_unused_indexes;
SELECT * FROM sys.schema_redundant_indexes;
```

### Key Tuning Parameters

| Parameter                        | Recommendation       | Why                       |
| -------------------------------- | -------------------- | ------------------------- |
| `innodb_buffer_pool_size`        | 70-80% of RAM        | Most critical parameter   |
| `innodb_flush_log_at_trx_commit` | 1 (safe) or 2 (fast) | Durability vs performance |
| `innodb_io_capacity`             | Match your disk IOPS | Flushing dirty pages      |
| `innodb_read_io_threads`         | 4-8                  | Read-ahead threads        |
| `innodb_write_io_threads`        | 4-8                  | Write threads             |
| `max_connections`                | 500-1000             | Use connection pooling    |
| `thread_cache_size`              | 100                  | Reuse threads             |
| `table_open_cache`               | 4000                 | Cached table descriptors  |

---

## MySQL vs PostgreSQL

| Aspect               | MySQL (InnoDB)                       | PostgreSQL                                    |
| -------------------- | ------------------------------------ | --------------------------------------------- |
| **MVCC**             | Undo log (no heap bloat)             | Heap-based (needs VACUUM)                     |
| **Connections**      | Thread-per-connection                | Process-per-connection                        |
| **Updates**          | In-place (clustered index)           | DELETE + INSERT (HOT optimizes)               |
| **Replication**      | Binlog-based (mature)                | WAL-based streaming + logical                 |
| **JSON**             | JSON type + functions                | JSONB with GIN indexing (better)              |
| **Extensions**       | Limited plugin system                | Rich extension ecosystem                      |
| **Full-text search** | Basic (InnoDB FTS)                   | Advanced (tsvector, ranking)                  |
| **Geospatial**       | Basic                                | PostGIS (industry standard)                   |
| **Gap locks**        | Yes (complex deadlocks)              | No (uses SSI instead)                         |
| **Community**        | Oracle-controlled                    | Community-driven                              |
| **Cloud options**    | RDS MySQL, Aurora MySQL, PlanetScale | RDS Postgres, Aurora Postgres, Supabase, Neon |

---

## Common Interview Questions

1. **Explain InnoDB's clustered index.** Data is stored sorted by primary key in a B+tree. Secondary indexes store the PK value as a pointer. This means PK lookups are fast (one B+tree traversal) but secondary index lookups need two traversals.

2. **What is the difference between redo log and undo log?** Redo log ensures durability (replays committed changes after crash). Undo log enables MVCC (provides old row versions) and rollback.

3. **Why does MySQL not need VACUUM like PostgreSQL?** MySQL stores old row versions in the undo log (separate from data pages). PostgreSQL stores old versions in the heap table itself, causing bloat.

4. **What causes deadlocks in MySQL?** Gap locks in REPEATABLE READ are the most common cause. Two transactions locking overlapping gaps in different order.

5. **Explain `innodb_flush_log_at_trx_commit` settings.** 1 = flush on every commit (safe). 2 = write to OS cache, flush every second. 0 = write and flush every second. Value 1 is required for ACID compliance.

6. **How does MySQL replication work?** Source writes changes to binlog. Replica I/O thread fetches binlog events to relay log. Replica SQL thread replays relay log. Can be async, semi-sync, or group replication.

7. **When would you choose MySQL over PostgreSQL?** Simple read-heavy workloads, existing MySQL ecosystem, Aurora MySQL for cloud, simpler operational model (no VACUUM), better out-of-box replication.

8. **What is an invisible index?** MySQL 8.0 feature that makes an index invisible to the optimizer without dropping it. Useful for testing whether an index is needed before permanently removing it.
