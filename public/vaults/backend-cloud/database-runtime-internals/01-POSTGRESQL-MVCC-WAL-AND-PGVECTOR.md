# PostgreSQL Internals & pgvector at Scale

PostgreSQL is the default operational data store—and increasingly the primary hybrid vector store—for modern backend platforms. Yet engineers trained on MySQL/InnoDB or DynamoDB frequently hit catastrophic PostgreSQL production cliffs because Postgres implements Multi-Version Concurrency Control (MVCC) via **append-only heap tuple versions** rather than an undo log. Every `UPDATE` is physically an `INSERT` plus a tombstoned old tuple. Understanding that single design choice unlocks everything from HOT updates and XID wraparound prevention to WAL write amplification, PgBouncer transaction pooling, and `pgvector` HNSW tuning.

> **Navigation**: [00-README.md](00-README.md) | Next: [02-DISTRIBUTED-CONSISTENCY-OUTBOX-SAGA.md](02-DISTRIBUTED-CONSISTENCY-OUTBOX-SAGA.md)

---

## 1. 8 KB Heap Page Layout & Tuple Anatomy

PostgreSQL stores table data ("heap" relations) as an array of fixed **8,192-byte (`8 KB`) pages** (`BLCKSZ`) inside segment files capped at `1 GB` each.

Inside every 8 KB heap page:
1. **`PageHeaderData` (24 bytes, offsets `0..23`)**: Tracks the page LSN (`pd_lsn`, the latest WAL byte offset modifying this page—critical for crash recovery and Full-Page Writes), `pd_checksum`, `pd_lower` (end of line pointers), and `pd_upper` (start of tuple data).
2. **`ItemIdData` Array ("Line Pointers", 4 bytes each)**: Grows **downward** from byte `24` toward `pd_lower`. Indexes (`B-tree`, `GIN`, `HNSW`) never point directly to a tuple's byte offset; they store a 6-byte `ctid = (block_number, line_pointer_index)`. That indirection allows Postgres to compact and defragment tuples inside a page without invalidating external index entries.
3. **Free Space ("Unallocated Hole")**: The region between `pd_lower` and `pd_upper`.
4. **`HeapTupleHeaderData` + User Attributes**: Grow **upward** from the bottom of the page (`8192`) toward `pd_upper`.
5. **Special Space**: Empty for ordinary heap pages; stores sibling pointers and metadata in B-tree/HNSW index pages.

### Tuple Header & "Column Tetris" Alignment
Every single row in PostgreSQL carries a **23-byte `HeapTupleHeaderData`** padded to **24 bytes** (`MAXALIGN = 8` on 64-bit CPUs), plus an optional null bitmap if any column is `NULL`:
- `t_xmin` (4 bytes): XID of the `INSERT` (or `UPDATE` new version) transaction.
- `t_xmax` (4 bytes): `0` if live, or XID of the `DELETE` / `UPDATE` (old version) / row-lock (`MultiXactId`).
- `t_cid` (4 bytes): Command ID (`cmin`/`cmax`) within the same transaction.
- `t_ctid` (6 bytes): Points to `(block, offset)` of itself—or to the **newer tuple version** after an `UPDATE`.
- `t_infomask2` & `t_infomask` (4 bytes): Visibility hint bits, HOT flags, null bitmap flag, and attribute count.
- `t_hoff` (1 byte): Header length including alignment padding.

CPU architectures require natural memory alignment (`bigint`/`float8`/`timestamptz`/`uuid`-aligned-8 = 8 bytes; `int4`/`float4` = 4 bytes; `int2` = 2 bytes; `boolean` = 1 byte). Alternating 1-byte and 8-byte columns wastes 7 padding bytes per pair:

```sql
-- BAD SCHEMA: 48 bytes of user payload per row due to alignment padding holes
CREATE TABLE events_bloated (
    is_processed boolean,       -- 1 byte + 7 bytes padding!
    created_at   timestamptz,   -- 8 bytes
    status_code  smallint,      -- 2 bytes + 6 bytes padding!
    account_id   bigint,        -- 8 bytes
    retry_count  smallint,      -- 2 bytes + 6 bytes padding!
    org_id       bigint         -- 8 bytes
);

-- OPTIMIZED ("Column Tetris"): Order fixed-width columns 8B -> 4B -> 2B -> 1B -> variable (text/jsonb)
-- Saves 18 bytes/row (25%+ heap & shared_buffers reduction across 500M rows = ~9 GB saved)
CREATE TABLE events_compact (
    created_at   timestamptz NOT NULL, -- 8 bytes
    account_id   bigint      NOT NULL, -- 8 bytes
    org_id       bigint      NOT NULL, -- 8 bytes
    status_code  smallint    NOT NULL, -- 2 bytes
    retry_count  smallint    NOT NULL, -- 2 bytes
    is_processed boolean     NOT NULL  -- 1 byte + 3 bytes tail pad = 32 bytes total
);
```

> **TOAST (The Oversized-Attribute Storage Technique)**: Because a tuple cannot span multiple 8 KB pages, whenever a row exceeds ~`2,000 bytes` (`TOAST_TUPLE_THRESHOLD`), PostgreSQL transparently compresses (`pglz` or `lz4`—always set `default_toast_compression = lz4` in PG 14+) and slices variable-length attributes (`jsonb`, `text`, `vector`) into 2 KB chunks in a shadow `pg_toast` table.

```html preview title="PostgreSQL 8 KB Heap Page, MVCC HOT Chain & Column Tetris Explorer"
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
  .wrap { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .topbar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 8px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px;
  }
  .btns { display: flex; flex-wrap: wrap; gap: 6px; }
  button {
    font: inherit; font-size: 11.5px; font-weight: 600; cursor: pointer;
    border-radius: 6px; border: 1px solid var(--border);
    background: var(--panel-alt); color: var(--ink);
    padding: 5px 9px; transition: all 0.15s ease;
  }
  button:hover { border-color: var(--accent); }
  button.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
  button.good { border-color: var(--good); color: var(--good); }
  button.warn { border-color: var(--warn); color: var(--warn); }
  .kpis {
    display: flex; flex-wrap: wrap; gap: 10px;
    font-variant-numeric: tabular-nums; font-size: 11.5px;
  }
  .kpi { display: flex; align-items: center; gap: 4px; }
  .kpi b { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr));
    gap: 10px;
  }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 8px;
  }
  .card-hd {
    display: flex; align-items: center; justify-content: space-between; gap: 6px;
    font-weight: 700; font-size: 12px;
  }
  .badge {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px; font-weight: 600; padding: 2px 6px; border-radius: 4px;
    background: var(--panel-alt); border: 1px solid var(--border); color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .badge.dirty { border-color: var(--warn); color: var(--warn); }
  .badge.clean { border-color: var(--good); color: var(--good); }
  .log {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px; padding: 6px 8px; border-radius: 6px;
    background: var(--panel-alt); border-left: 3px solid var(--accent);
    color: var(--ink); font-variant-numeric: tabular-nums;
  }
  .seg-toggle { display: inline-flex; border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
  .seg-toggle button { border: 0; border-radius: 0; padding: 4px 8px; font-size: 11px; }
  .seg-toggle button.active { background: var(--accent); color: #fff; }
  svg text { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
</style>
</head>
<body>
<div class="wrap">
  <div class="topbar">
    <div class="btns">
      <button class="primary" id="btnInsert">+ INSERT</button>
      <button class="good" id="btnHot">HOT UPDATE (status)</button>
      <button class="warn" id="btnCold">COLD UPDATE (acct_id)</button>
      <button id="btnSelect">SELECT (Prune &amp; Hint Bits)</button>
      <button id="btnReset">Reset</button>
    </div>
    <div class="kpis">
      <span class="kpi"><span style="color:var(--muted)">pd_lower:</span><b id="kLower">28</b></span>
      <span class="kpi"><span style="color:var(--muted)">pd_upper:</span><b id="kUpper">8120</b></span>
      <span class="kpi"><span style="color:var(--muted)">Free Hole:</span><b id="kFree">8092 B</b></span>
      <span class="kpi"><span style="color:var(--muted)">Index Writes:</span><b id="kIdx" style="color:var(--accent)">2</b></span>
      <span class="kpi"><span style="color:var(--muted)">XID:</span><b id="kXid">101</b></span>
    </div>
  </div>

  <div class="grid">
    <div class="card">
      <div class="card-hd">
        <span>8 KB Heap Page 7 (BLCKSZ = 8192) &amp; B-Tree Index Indirection</span>
        <span class="badge clean" id="bufState">BUFFER: CLEAN</span>
      </div>
      <svg id="heapSvg" viewBox="0 0 480 285" width="100%" height="auto" role="img" aria-label="PostgreSQL 8 KB heap page layout with line pointers, free space hole, MVCC tuples, and B-tree index pointers"></svg>
      <div class="log" id="opLog">Ready: LP 1 points to live Tuple v1 (xmin=100, xmax=0). Click HOT UPDATE vs COLD UPDATE to compare index amplification.</div>
    </div>

    <div class="card">
      <div class="card-hd">
        <span>Column Tetris (MAXALIGN = 8B Word Packing)</span>
        <div class="seg-toggle">
          <button id="btnBloated" class="active">Bloated (72B)</button>
          <button id="btnCompact">Tetris (56B)</button>
        </div>
      </div>
      <svg id="tetrisSvg" viewBox="0 0 420 245" width="100%" height="auto" role="img" aria-label="PostgreSQL 8-byte CPU word alignment diagram comparing bloated column ordering against Column Tetris"></svg>
      <div class="log" id="tetrisStat">Bloated order wastes 19B padding/row (72B total). Across 500M rows = 36.0 GB heap.</div>
    </div>
  </div>
</div>

<script>
(function() {
  var compactMode = false;
  var xid = 100;
  var indexWrites = 2;
  var dirty = false;
  var lsn = 4096;
  var lps = [];
  var tuples = [];
  var idxEntries = [];

  function rowByteSize() { return compactMode ? 56 : 72; }

  function resetState() {
    xid = 100;
    indexWrites = 2;
    dirty = false;
    lsn = 4096;
    var sz = rowByteSize();
    lps = [{ lp: 1, state: 'NORMAL', targetTuple: 0, redirectLp: null, off: 8192 - sz }];
    tuples = [{
      id: 0, lp: 1, ver: 1, xmin: 100, xmax: 0, ctidLp: 1,
      hotUpdated: false, heapOnly: false, hintCommitted: false,
      dead: false, pruned: false, acct: 42, status: 200, size: sz, off: 8192 - sz
    }];
    idxEntries = [
      { idx: 'pk_id', key: 'id=1', lp: 1, fresh: false },
      { idx: 'idx_acct', key: 'acct=42', lp: 1, fresh: false }
    ];
    setLog('Initialized Page 7: INSERT id=1, acct=42 -> wrote LP 1 (offset ' + (8192 - sz) + ') + 2 B-tree index entries.');
    renderHeap();
  }

  function latestLiveTuple() {
    for (var i = tuples.length - 1; i >= 0; i--) {
      if (!tuples[i].pruned && tuples[i].xmax === 0) return tuples[i];
    }
    return null;
  }

  function clearIdxFresh() {
    for (var i = 0; i < idxEntries.length; i++) idxEntries[i].fresh = false;
  }

  function calcPdUpper() {
    var active = tuples.filter(function(t) { return !t.pruned; });
    if (!active.length) return 8192;
    return active[active.length - 1].off;
  }

  function doInsert() {
    if (lps.length >= 5) {
      setLog('Demo capped at 5 line pointers to keep byte offsets legible. Click SELECT (Prune) or Reset!');
      return;
    }
    clearIdxFresh();
    xid++;
    lsn += 128;
    dirty = true;
    var sz = rowByteSize();
    var newOff = calcPdUpper() - sz;
    var newLp = lps.length + 1;
    var rowId = idxEntries.filter(function(e) { return e.idx === 'pk_id'; }).length + 1;
    var acct = 40 + newLp * 3;
    var tIdx = tuples.length;
    lps.push({ lp: newLp, state: 'NORMAL', targetTuple: tIdx, redirectLp: null, off: newOff });
    tuples.push({
      id: tIdx, lp: newLp, ver: 1, xmin: xid, xmax: 0, ctidLp: newLp,
      hotUpdated: false, heapOnly: false, hintCommitted: false,
      dead: false, pruned: false, acct: acct, status: 200, size: sz, off: newOff
    });
    idxEntries.push({ idx: 'pk_id', key: 'id=' + rowId, lp: newLp, fresh: true });
    idxEntries.push({ idx: 'idx_acct', key: 'acct=' + acct, lp: newLp, fresh: true });
    indexWrites += 2;
    setLog('INSERT (xid=' + xid + '): pd_lower +4B (LP ' + newLp + '), pd_upper -' + sz + 'B -> ' + newOff + '. Added +2 index entries.');
    renderHeap();
  }

  function doHotUpdate() {
    var cur = latestLiveTuple();
    if (!cur) return;
    if (lps.length >= 5) {
      setLog('Page line pointers full for demo—click SELECT (Prune & Hint Bits) to reclaim dead HOT tuples in-place!');
      return;
    }
    clearIdxFresh();
    xid++;
    lsn += 96;
    dirty = true;
    var sz = rowByteSize();
    var newOff = calcPdUpper() - sz;
    var newLp = lps.length + 1;

    cur.xmax = xid;
    cur.ctidLp = newLp;
    cur.hotUpdated = true;
    cur.dead = true;

    var tIdx = tuples.length;
    lps.push({ lp: newLp, state: 'NORMAL', targetTuple: tIdx, redirectLp: null, off: newOff });
    tuples.push({
      id: tIdx, lp: newLp, ver: cur.ver + 1, xmin: xid, xmax: 0, ctidLp: newLp,
      hotUpdated: false, heapOnly: true, hintCommitted: false,
      dead: false, pruned: false, acct: cur.acct, status: cur.status + 1, size: sz, off: newOff
    });
    setLog('HOT UPDATE (xid=' + xid + '): Non-indexed status updated on same page! Old LP ' + cur.lp + ' sets HEAP_HOT_UPDATED -> ctid=(7,' + newLp + '). ZERO B-tree index writes!');
    renderHeap();
  }

  function doColdUpdate() {
    var cur = latestLiveTuple();
    if (!cur) return;
    if (lps.length >= 5) {
      setLog('Demo capped at 5 line pointers—click SELECT (Prune) or Reset first.');
      return;
    }
    clearIdxFresh();
    xid++;
    lsn += 220;
    dirty = true;
    var sz = rowByteSize();
    var newOff = calcPdUpper() - sz;
    var newLp = lps.length + 1;

    cur.xmax = xid;
    cur.ctidLp = newLp;
    cur.hotUpdated = false;
    cur.dead = true;

    var newAcct = cur.acct + 10;
    var tIdx = tuples.length;
    lps.push({ lp: newLp, state: 'NORMAL', targetTuple: tIdx, redirectLp: null, off: newOff });
    tuples.push({
      id: tIdx, lp: newLp, ver: cur.ver + 1, xmin: xid, xmax: 0, ctidLp: newLp,
      hotUpdated: false, heapOnly: false, hintCommitted: false,
      dead: false, pruned: false, acct: newAcct, status: cur.status, size: sz, off: newOff
    });
    idxEntries.push({ idx: 'pk_id', key: 'id->LP' + newLp, lp: newLp, fresh: true });
    idxEntries.push({ idx: 'idx_acct', key: 'acct=' + newAcct, lp: newLp, fresh: true });
    indexWrites += 2;
    setLog('COLD UPDATE (xid=' + xid + '): Indexed acct_id changed! Every index on the table must insert a new entry (+2 B-tree writes -> write amplification).');
    renderHeap();
  }

  function doSelectPrune() {
    clearIdxFresh();
    var hinted = 0;
    var prunedBytes = 0;
    for (var i = 0; i < tuples.length; i++) {
      var t = tuples[i];
      if (t.pruned) continue;
      if (!t.hintCommitted) {
        t.hintCommitted = true;
        hinted++;
      }
      if (t.dead && t.hotUpdated) {
        t.pruned = true;
        prunedBytes += t.size;
        var lpObj = lps[t.lp - 1];
        if (lpObj) {
          lpObj.state = 'REDIRECT';
          lpObj.redirectLp = t.ctidLp;
          lpObj.off = null;
        }
      }
    }
    // Re-pack remaining unpruned tuples tightly toward 8192 (single-page defragmentation)
    var cursor = 8192;
    for (var j = 0; j < tuples.length; j++) {
      if (!tuples[j].pruned) {
        cursor -= tuples[j].size;
        tuples[j].off = cursor;
        if (lps[tuples[j].lp - 1] && lps[tuples[j].lp - 1].state === 'NORMAL') {
          lps[tuples[j].lp - 1].off = cursor;
        }
      }
    }
    // Collapse chained redirects (LP1 -> LP2 -> LP3 becomes LP1 -> LP3)
    for (var k = 0; k < lps.length; k++) {
      if (lps[k].state === 'REDIRECT') {
        var dest = lps[k].redirectLp;
        while (dest && lps[dest - 1] && lps[dest - 1].state === 'REDIRECT') {
          dest = lps[dest - 1].redirectLp;
        }
        lps[k].redirectLp = dest;
      }
    }
    if (hinted > 0 || prunedBytes > 0) dirty = true;
    setLog('SELECT scan: Set HEAP_XMIN_COMMITTED hint bits on ' + hinted + ' tuple(s) (dirting buffer!) & heap_page_prune reclaimed ' + prunedBytes + 'B via LP_REDIRECT.');
    renderHeap();
  }

  function setLog(msg) {
    document.getElementById('opLog').textContent = msg;
  }

  function renderHeap() {
    var pdLower = 24 + lps.length * 4;
    var pdUpper = calcPdUpper();
    document.getElementById('kLower').textContent = pdLower;
    document.getElementById('kUpper').textContent = pdUpper;
    document.getElementById('kFree').textContent = (pdUpper - pdLower) + ' B';
    document.getElementById('kIdx').textContent = indexWrites;
    document.getElementById('kXid').textContent = xid;

    var bufBadge = document.getElementById('bufState');
    bufBadge.textContent = dirty ? 'BUFFER: DIRTY (LSN ' + lsn + ')' : 'BUFFER: CLEAN';
    bufBadge.className = 'badge ' + (dirty ? 'dirty' : 'clean');

    var svg = document.getElementById('heapSvg');
    var out = [];
    out.push('<defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)"/></marker>');
    out.push('<marker id="arrGood" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--good)"/></marker></defs>');

    // Left: B-Tree Index Box
    out.push('<rect x="6" y="8" width="136" height="268" rx="6" fill="var(--panel-alt)" stroke="var(--border)"/>');
    out.push('<text x="14" y="24" font-size="10.5" font-weight="700" fill="var(--ink)">B-Tree Indexes</text>');
    var shownIdx = idxEntries.slice(-7);
    for (var i = 0; i < shownIdx.length; i++) {
      var e = shownIdx[i];
      var iy = 34 + i * 32;
      var stroke = e.fresh ? 'var(--warn)' : 'var(--border)';
      out.push('<rect x="12" y="' + iy + '" width="124" height="26" rx="4" fill="var(--panel)" stroke="' + stroke + '" stroke-width="' + (e.fresh ? '1.6' : '1') + '"/>');
      out.push('<text x="17" y="' + (iy + 11) + '" font-size="9" fill="var(--muted)">' + e.idx + (e.fresh ? ' [NEW]' : '') + '</text>');
      out.push('<text x="17" y="' + (iy + 22) + '" font-size="9.5" font-weight="600" fill="var(--ink)">' + e.key + ' -&gt;(7,' + e.lp + ')</text>');
      var targetLpY = 47 + (e.lp - 1) * 20;
      out.push('<path d="M 136 ' + (iy + 13) + ' C 155 ' + (iy + 13) + ', 155 ' + targetLpY + ', 172 ' + targetLpY + '" fill="none" stroke="var(--accent)" stroke-width="1.1" stroke-dasharray="3,2" marker-end="url(#arr)"/>');
    }

    // Right: 8KB Heap Page
    out.push('<rect x="172" y="8" width="302" height="268" rx="6" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.4"/>');
    // PageHeaderData (0..24)
    out.push('<rect x="176" y="12" width="294" height="22" rx="3" fill="var(--panel)" stroke="var(--border)"/>');
    out.push('<text x="182" y="26" font-size="9.5" font-weight="700" fill="var(--ink)">PageHeader (0..24B) pd_lower=' + pdLower + ' pd_upper=' + pdUpper + '</text>');

    // Line Pointers (growing down)
    for (var l = 0; l < lps.length; l++) {
      var lp = lps[l];
      var ly = 37 + l * 20;
      var isRedir = lp.state === 'REDIRECT';
      out.push('<rect x="178" y="' + ly + '" width="136" height="17" rx="3" fill="var(--panel)" stroke="' + (isRedir ? 'var(--good)' : 'var(--accent)') + '"/>');
      var lpLabel = isRedir ? ('LP ' + lp.lp + ' REDIRECT->LP ' + lp.redirectLp) : ('LP ' + lp.lp + ' -> off ' + lp.off);
      out.push('<text x="183" y="' + (ly + 12) + '" font-size="9" font-weight="600" fill="' + (isRedir ? 'var(--good)' : 'var(--ink)') + '">' + lpLabel + '</text>');
    }

    // Free space indicator
    var lpBottom = 37 + lps.length * 20;
    var activeTuples = tuples.filter(function(t) { return !t.pruned; });
    var tupTop = 272 - activeTuples.length * 30;
    var midY = Math.round((lpBottom + tupTop) / 2);
    if (tupTop - lpBottom > 18) {
      out.push('<line x1="322" y1="' + lpBottom + '" x2="322" y2="' + (tupTop - 4) + '" stroke="var(--muted)" stroke-dasharray="2,3"/>');
      out.push('<text x="235" y="' + (midY + 3) + '" font-size="9.5" fill="var(--muted)">Free Space Hole (' + (pdUpper - pdLower) + ' B)</text>');
    }

    // Tuples growing upward from 8192
    for (var m = 0; m < activeTuples.length; m++) {
      var t = activeTuples[m];
      var ty = 272 - (m + 1) * 30;
      var tStroke = t.dead ? 'var(--bad)' : (t.heapOnly ? 'var(--good)' : 'var(--accent)');
      var tFill = t.dead ? 'rgba(220,38,38,0.08)' : 'var(--panel)';
      out.push('<rect x="178" y="' + ty + '" width="290" height="27" rx="4" fill="' + tFill + '" stroke="' + tStroke + '" stroke-width="1.2"/>');
      var flags = [];
      if (t.hotUpdated) flags.push('HOT_UPD');
      if (t.heapOnly) flags.push('HEAP_ONLY');
      if (t.hintCommitted) flags.push('HINT_OK');
      var flagTxt = flags.length ? ' [' + flags.join('|') + ']' : '';
      out.push('<text x="183" y="' + (ty + 11) + '" font-size="9" font-weight="700" fill="' + (t.dead ? 'var(--bad)' : 'var(--ink)') + '">off ' + t.off + ': v' + t.ver + ' xmin=' + t.xmin + ' xmax=' + t.xmax + ' ctid=(7,' + t.ctidLp + ')' + '</text>');
      out.push('<text x="183" y="' + (ty + 22) + '" font-size="8.5" fill="var(--muted)">acct=' + t.acct + ' status=' + t.status + ' (' + t.size + 'B)' + flagTxt + '</text>');

      // HOT ctid chain arrow from dead HOT tuple to newer tuple
      if (t.hotUpdated && t.ctidLp !== t.lp) {
        for (var n = 0; n < activeTuples.length; n++) {
          if (activeTuples[n].lp === t.ctidLp) {
            var destY = 272 - (n + 1) * 30 + 13;
            out.push('<path d="M 468 ' + (ty + 13) + ' C 479 ' + (ty + 13) + ', 479 ' + destY + ', 468 ' + destY + '" fill="none" stroke="var(--good)" stroke-width="1.5" marker-end="url(#arrGood)"/>');
          }
        }
      }
    }

    svg.innerHTML = out.join('');
  }

  function renderTetris() {
    var svg = document.getElementById('tetrisSvg');
    var out = [];
    // Each row = one 8-byte CPU word (8 cells of width 42px)
    var words = compactMode ? [
      { label: 'W0..2', cells: [{ name: 'HeapTupleHeaderData (23B + 1B pad = 24B)', len: 8, kind: 'hdr' }] },
      { label: 'W3', cells: [{ name: 'created_at (8B)', len: 8, kind: 'col' }] },
      { label: 'W4', cells: [{ name: 'account_id (8B)', len: 8, kind: 'col' }] },
      { label: 'W5', cells: [{ name: 'org_id (8B)', len: 8, kind: 'col' }] },
      { label: 'W6', cells: [
        { name: 'status(2B)', len: 2, kind: 'col2' },
        { name: 'retry(2B)', len: 2, kind: 'col2' },
        { name: 'proc(1B)', len: 1, kind: 'col3' },
        { name: 'pad(3B)', len: 3, kind: 'pad' }
      ]}
    ] : [
      { label: 'W0..2', cells: [{ name: 'HeapTupleHeaderData (23B + 1B pad = 24B)', len: 8, kind: 'hdr' }] },
      { label: 'W3', cells: [{ name: 'proc(1B)', len: 1, kind: 'col3' }, { name: '7B ALIGN PAD', len: 7, kind: 'pad' }] },
      { label: 'W4', cells: [{ name: 'created_at (8B)', len: 8, kind: 'col' }] },
      { label: 'W5', cells: [{ name: 'status(2B)', len: 2, kind: 'col2' }, { name: '6B ALIGN PAD', len: 6, kind: 'pad' }] },
      { label: 'W6', cells: [{ name: 'account_id (8B)', len: 8, kind: 'col' }] },
      { label: 'W7', cells: [{ name: 'retry(2B)', len: 2, kind: 'col2' }, { name: '6B ALIGN PAD', len: 6, kind: 'pad' }] },
      { label: 'W8', cells: [{ name: 'org_id (8B)', len: 8, kind: 'col' }] }
    ];

    for (var b = 0; b < 8; b++) {
      out.push('<text x="' + (68 + b * 42) + '" y="14" font-size="9" fill="var(--muted)" text-anchor="middle">+' + b + '</text>');
    }

    for (var r = 0; r < words.length; r++) {
      var wy = 22 + r * 30;
      out.push('<text x="6" y="' + (wy + 17) + '" font-size="9.5" font-weight="600" fill="var(--muted)">' + words[r].label + '</text>');
      var bytePos = 0;
      for (var c = 0; c < words[r].cells.length; c++) {
        var cell = words[r].cells[c];
        var cx = 48 + bytePos * 42;
        var cw = cell.len * 42 - 2;
        var fill = 'var(--panel-alt)';
        var stroke = 'var(--border)';
        var textCol = 'var(--ink)';
        if (cell.kind === 'col' || cell.kind === 'col2' || cell.kind === 'col3') {
          fill = 'rgba(37,99,235,0.14)'; stroke = 'var(--accent)';
        } else if (cell.kind === 'pad') {
          fill = 'rgba(220,38,38,0.16)'; stroke = 'var(--bad)'; textCol = 'var(--bad)';
        }
        out.push('<rect x="' + cx + '" y="' + wy + '" width="' + cw + '" height="24" rx="4" fill="' + fill + '" stroke="' + stroke + '"/>');
        out.push('<text x="' + (cx + cw / 2) + '" y="' + (wy + 15) + '" font-size="8.8" font-weight="600" fill="' + textCol + '" text-anchor="middle">' + cell.name + '</text>');
        bytePos += cell.len;
      }
    }
    svg.innerHTML = out.join('');

    var stat = document.getElementById('tetrisStat');
    if (compactMode) {
      stat.textContent = 'Column Tetris (8B -> 2B -> 1B): Only 3B tail pad (56B/row, 145 rows/page). Saves ~8.0 GB across 500M rows!';
    } else {
      stat.textContent = 'Bloated order wastes 19B padding/row (72B/row, 113 rows/page). Across 500M rows = 36.0 GB heap (+8.0 GB wasted).';
    }
  }

  document.getElementById('btnInsert').addEventListener('click', doInsert);
  document.getElementById('btnHot').addEventListener('click', doHotUpdate);
  document.getElementById('btnCold').addEventListener('click', doColdUpdate);
  document.getElementById('btnSelect').addEventListener('click', doSelectPrune);
  document.getElementById('btnReset').addEventListener('click', resetState);
  document.getElementById('btnBloated').addEventListener('click', function() {
    compactMode = false;
    this.classList.add('active');
    document.getElementById('btnCompact').classList.remove('active');
    renderTetris();
    resetState();
  });
  document.getElementById('btnCompact').addEventListener('click', function() {
    compactMode = true;
    this.classList.add('active');
    document.getElementById('btnBloated').classList.remove('active');
    renderTetris();
    resetState();
  });

  renderTetris();
  resetState();
})();
</script>
</body>
</html>
```

---

## 2. MVCC Visibility, Hint Bits & HOT Updates

### Snapshot Visibility & Why `SELECT` Writes to Disk
When a query starts (under `READ COMMITTED`, per statement; under `REPEATABLE READ` / `SERIALIZABLE`, at first statement of transaction), Postgres builds a `SnapshotData` struct from the shared-memory `ProcArray`:
- `xmin`: Lowest still-running XID. Any XID `< xmin` is finished.
- `xmax`: Next unassigned XID (`latestCompletedXid + 1`). Any XID `>= xmax` started after our snapshot and is invisible.
- `xip[]`: Array of in-progress XIDs between `xmin` and `xmax` at snapshot creation time.

To determine whether a tuple's `t_xmin` actually committed or aborted, Postgres checks `pg_xact` (formerly CLOG). Looking up `pg_xact` on every row scan would destroy CPU cache throughput. Therefore, the **first reader** to verify a tuple's commit status sets **Hint Bits** (`HEAP_XMIN_COMMITTED` or `HEAP_XMIN_INVALID`) directly inside the tuple's `t_infomask` and marks the 8 KB buffer **dirty**!
- **Production Surprise**: Running `SELECT COUNT(*) FROM orders` right after a bulk `COPY` or batch insert triggers massive background disk write I/O (`Checkpointer` / `BgWriter` flushing hint-bit-dirtied pages). Run `VACUUM (FREEZE)` or `VACUUM` immediately after bulk loads so user `SELECT` traffic doesn't pay the hint-bit write tax.

### Cold Updates vs. HOT (Heap-Only Tuple) Updates
In a **Cold Update**, inserting a new tuple version on a different page (or modifying *any* indexed column) forces PostgreSQL to insert a brand-new entry into **every index on the table**—even if 9 out of 10 indexed columns did not change! That index write amplification kills throughput and bloats B-tree/HNSW indexes.

PostgreSQL avoids this via **HOT (Heap-Only Tuple) Updates** when **both** conditions hold:
1. **Zero indexed columns are modified** by the `UPDATE` (even partial index predicate columns count!).
2. **The new tuple version fits inside the exact same 8 KB heap page** as the old tuple version.

```html preview title="Cold Updates vs. HOT (Heap-Only Tuple) Updates"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Cold Updates vs. HOT (Heap-Only Tuple) Updates</title>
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
      --motion-total: 2800ms;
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
      max-width: 1624px;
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
    svg { display: block; width: 100%; min-width: 1624px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Cold Updates vs. HOT (Heap-Only Tuple) Updates</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1624 416" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-postgresql-mvcc-wal-and-pgvector-0-title 01-postgresql-mvcc-wal-and-pgvector-0-desc">
        <title id="01-postgresql-mvcc-wal-and-pgvector-0-title">Cold Updates vs. HOT (Heap-Only Tuple) Updates</title>
        <desc id="01-postgresql-mvcc-wal-and-pgvector-0-desc">Architecture diagram for Cold Updates vs. HOT (Heap-Only Tuple) Updates illustrating relationships across Index Key: id=42 ctid -&gt; (Page 7, LP 1), LP 1 -&gt; Offset 8000, Tuple v1 (HEAP_HOT_UPDATED) xmin=100, xmax=105 ctid </desc>
        <defs>
          <pattern id="01-postgresql-mvcc-wal-and-pgvector-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-postgresql-mvcc-wal-and-pgvector-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-postgresql-mvcc-wal-and-pgvector-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-postgresql-mvcc-wal-and-pgvector-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-postgresql-mvcc-wal-and-pgvector-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-postgresql-mvcc-wal-and-pgvector-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="56" y="116" width="192" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="68" y="120" width="108" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="122" y="129" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">B-TREE INDEX PAGE</text>
        <rect class="dd-zone" x="348" y="116" width="1236" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="360" y="120" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="426" y="129" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">8 KB HEAP PAGE 7 (FIL…</text>
        <path class="dd-line-accent" d="M 540,180 H 573 Q 576,180 576,177 V 177 Q 576,174 579,174 H 672" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-postgresql-mvcc-wal-and-pgvector-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 904,186 H 940 V 190 H 1036" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#01-postgresql-mvcc-wal-and-pgvector-0-arrow)"/>
        <path class="dd-line-muted" d="M 1212,170 H 1248 V 166 H 1344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-postgresql-mvcc-wal-and-pgvector-0-arrow)"/>
        <path class="dd-line-muted" d="M 232,183 H 265 Q 268,183 268,180 V 180 Q 268,177 271,177 H 364" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-postgresql-mvcc-wal-and-pgvector-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 540,180 H 573 Q 576,180 576,177 V 177 Q 576,174 579,174 H 672"/>
        <rect class="dd-mask" x="926" y="171" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="976" y="180" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">INTRA-PAGE T_CT…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Index Key: id=42">
          <rect class="dd-mask" x="72" y="144" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="72" y="144" width="160" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="80" y="150" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="98" y="159" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="152" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Index Key: id=42</text>
          <text class="dd-txt-muted" x="152" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ctid -&gt; (Page 7, LP 1)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: LP 1 -&gt; Offset 8000">
          <rect class="dd-mask" x="364" y="148" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="148" width="176" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="154" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="163" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="452" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LP 1 -&gt; Offset 8000</text>
          <text class="dd-wm-accent" x="532" y="206" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Tuple v1 (HEAP_HOT_UPDATED)">
          <rect class="dd-mask" x="672" y="144" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="672" y="144" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="680" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="694" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="788" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tuple v1 (HEAP_HOT_UPDATED)</text>
          <text class="dd-txt-muted" x="788" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">xmin=100, xmax=105 · ctid -&gt; (7, 2)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: LP 2 -&gt; Offset 7850">
          <rect class="dd-mask" x="1036" y="148" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1036" y="148" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1044" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1058" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1124" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LP 2 -&gt; Offset 7850</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Tuple v2 (HEAP_ONLY_TUPLE)">
          <rect class="dd-mask" x="1344" y="144" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1344" y="144" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1352" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1366" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1456" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tuple v2 (HEAP_ONLY_TUPLE)</text>
          <text class="dd-txt-muted" x="1456" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">xmin=105, xmax=0 · ctid -&gt; (7, 2)</text>
        </g>
        <line class="dd-rule" x1="40" y1="364" x2="1584" y2="364" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="380" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="392" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="392" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="392" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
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

With HOT:
- None of the table's indexes are touched. The index still points to `LP 1`, and readers follow the short intra-page `t_ctid` chain to `LP 2`.
- Better yet, **Single-Page Defragmentation (`heap_page_prune`)** reclaims dead HOT tuples *on the fly* during ordinary `SELECT` or `UPDATE` access to that page, turning `LP 1` into a `LP_REDIRECT` pointer without waiting for `autovacuum`!

```sql
-- Leave 20% headroom on every 8 KB page for high-churn mutable tables
ALTER TABLE user_sessions SET (fillfactor = 80);

-- Monitor live HOT update ratio (target > 90% on high-frequency status/heartbeat tables)
SELECT
    relname,
    n_tup_upd,
    n_tup_hot_upd,
    ROUND(100.0 * n_tup_hot_upd / NULLIF(n_tup_upd, 0), 2) AS hot_update_pct,
    n_dead_tup
FROM pg_stat_user_tables
WHERE n_tup_upd > 1000
ORDER BY n_tup_upd DESC;
```

---

## 3. XID Wraparound & High-Throughput Autovacuum Tuning

PostgreSQL transaction IDs (`TransactionId`) are **32-bit unsigned integers** (`0` to `4,294,967,295`; `0..2` are reserved). Postgres compares XIDs using **modulo-$2^{32}$ circular arithmetic**: for any current XID, the preceding $2^{31}$ (`~2.147 billion`) XIDs are in the **past** (visible), and the following $2^{31}$ XIDs are in the **future** (invisible).

If an old live row created at `xmin = 100` is still unfrozen when the cluster counter advances past $100 + 2^{31}$, that committed row crosses the modular horizon into the "future" and **instantly vanishes from all query results** (catastrophic silent data loss). To prevent this:
1. **`VACUUM FREEZE`** scans pages using the **Visibility Map (`_vm`)** and sets `HEAP_XMIN_FROZEN` (`HEAP_XMIN_COMMITTED | HEAP_XMIN_INVALID`), making the tuple permanently visible regardless of future XID rollover.
2. When `age(datfrozenxid)` exceeds `autovacuum_freeze_max_age` (default `200,000,000`), Postgres launches non-cancellable anti-wraparound autovacuum workers.
3. At `~3,000,000` XIDs remaining before $2^{31}$ (`xidStopLimit`), **PostgreSQL refuses all write commands globally**, forcing an outage until `VACUUM FREEZE` completes.

### The 4 Classic `OldestXmin` Blockers
Even if 32 autovacuum workers run at max I/O, they **cannot** clean or freeze dead tuples newer than the global `OldestXmin` horizon. Always alert on all four blockers:
1. **Orphaned Replication Slots**: A crashed Debezium connector or dropped read replica whose slot stays `active = false` freezes `catalog_xmin` / `xmin` indefinitely (and fills disk with retained WAL). Fix: set `max_slot_wal_keep_size = '50GB'` (PG 13+).
2. **`IDLE IN TRANSACTION` Sessions**: An application starts `BEGIN; SELECT ...` and calls a hung external LLM/payment API before `COMMIT`. Fix: enforce `idle_in_transaction_session_timeout = '10s'`.
3. **Long-Running Analytical Queries on Primary (or Standby with `hot_standby_feedback = on`)**: A 6-hour BI query holds back `backend_xmin` across the entire OLTP primary! Route analytics to a replica with `hot_standby_feedback = off` or `max_standby_streaming_delay`.
4. **Forgotten Prepared XA Transactions (`pg_prepared_xacts`)**: Orphaned `PREPARE TRANSACTION` entries survive crashes and permanently pin `OldestXmin` until `ROLLBACK PREPARED`.

### Production Autovacuum Configuration (`postgresql.conf` + Per-Table)
Postgres defaults (`scale_factor = 0.20`, `cost_limit = 200`) were designed for spinning HDDs: on a 100M-row table, `0.20` waits until **20,000,000 dead tuples** accumulate before vacuuming!

```ini
# postgresql.conf — Baseline for NVMe Gen4/Gen5 OLTP Primary (32+ vCPU)
autovacuum_max_workers = 6
autovacuum_naptime = 10s
autovacuum_vacuum_cost_delay = 2ms       # Default 2ms in PG12+, keep low
autovacuum_vacuum_cost_limit = 4000      # 20x default (200) so NVMe throughput isn't throttled
autovacuum_work_mem = 1GB                # Avoid multi-pass index vacuum scans (PG17 uses TidStore!)
autovacuum_vacuum_scale_factor = 0.05
autovacuum_analyze_scale_factor = 0.02
idle_in_transaction_session_timeout = 15s
max_slot_wal_keep_size = 64GB
```

For ultra-hot tables (`> 50M` rows), override scale factor with a fixed tuple threshold:

```sql
ALTER TABLE ledger_accounts SET (
    autovacuum_vacuum_scale_factor = 0.0,
    autovacuum_vacuum_threshold = 200000,   -- Trigger every 200k dead tuples deterministically
    autovacuum_vacuum_cost_limit = 8000
);

-- Diagnostic Query: XID Wraparound Proximity + Blocker Audit
SELECT
    datname,
    age(datfrozenxid) AS xid_age,
    ROUND(100.0 * age(datfrozenxid) / 2000000000.0, 2) AS pct_to_emergency_stop
FROM pg_database
ORDER BY xid_age DESC;
```

---

## 4. Write-Ahead Log (WAL), Torn Pages & Checkpointer Tuning

Every mutation writes an append-only `XLogRecord` to the in-memory `WAL Buffers` before modifying the cached 8 KB page in `shared_buffers`. On `COMMIT`, `XLogFlush()` issues `fdatasync()` up to the transaction's commit LSN.

### Why Checkpoints Trigger Massive Write Spikes (`full_page_writes`)
Linux filesystems (`ext4`, `xfs`) write in `4 KB` blocks, whereas Postgres pages are `8 KB`. If power fails mid-flush of a dirty heap page, disk can contain `4 KB` of new bytes and `4 KB` of old bytes—a **Torn Page** that byte-level WAL deltas cannot replay cleanly.

Therefore, with `full_page_writes = on` (mandatory unless on ZFS or battery-backed atomic storage), the **very first modification to any 8 KB page after a `CHECKPOINT` writes the entire 8 KB page image (FPI) into the WAL**! If checkpoints trigger every 90 seconds because `max_wal_size` is left at the `1 GB` default, Postgres enters a perpetual FPI write-amplification storm (`5x–10x` normal WAL volume).

```ini
# postgresql.conf — Smooth Checkpointing & WAL Compression
checkpoint_timeout = 20min               # Space out FPI bursts (default 5min is too aggressive)
max_wal_size = 32GB                      # Prevent forced "xlog" checkpoints before 20min timer
min_wal_size = 8GB                       # Recycle WAL segment files instead of unlinking/reallocating
checkpoint_completion_target = 0.9       # Spread dirty buffer writes smoothly over 18 of the 20 mins
wal_compression = zstd                   # PG 15+: Shrinks 8 KB Full-Page Images by 60-75% for minimal CPU!
wal_buffers = 64MB
```

> **Selective Durability (`SET LOCAL synchronous_commit = off`)**: For non-financial telemetry, heartbeats, or clickstreams, executing `SET LOCAL synchronous_commit = off` inside just those transactions skips the per-commit `fsync` wait while preserving **100% crash consistency** (zero database corruption; at most the last `~600 ms` (`3 * wal_writer_delay`) of async transactions are lost on OS kernel panic).

---

## 5. PgBouncer Transaction Pooling & Prepared Statement Pitfalls

Each direct PostgreSQL connection forks a dedicated OS process (`postgres` backend) consuming `5–12 MB` of private memory (`work_mem`, catalog caches) and lengthening `GetSnapshotData()` contention across `ProcArray`. Beyond `300–500` active backends, throughput collapses due to kernel scheduler and spinlock contention.

**PgBouncer in `pool_mode = transaction`** assigns a Postgres backend to a client *only* between `BEGIN` and `COMMIT`/`ROLLBACK`, multiplexing `10,000` app sockets onto `100` server processes. However, **any session-scoped state breaks or leaks across tenants**!

| PostgreSQL Feature | Why It Fails Under `pool_mode = transaction` | Safe Production Replacement |
| :--- | :--- | :--- |
| **Protocol Prepared Statements** (`PARSE` / `BIND`) | Statement `stmt_1` is prepared on Backend #4; next query lands on Backend #19 (`prepared statement does not exist`) or collides (`already exists`). | Enable PgBouncer `1.21+` **`max_prepared_statements = 200`** (rewrites & tracks statement IDs per backend!) OR disable client-side auto-prepare (`pgx.QueryExecModeSimpleProtocol` / `prepareThreshold=0`). |
| **`SET role` / `SET app.tenant_id`** (RLS) | Session GUC persists on Backend #4 after `COMMIT` -> **critical cross-tenant Row-Level Security data leak**! | Always use **`SET LOCAL app.tenant_id = 'org_99'`** inside an explicit `BEGIN ... COMMIT` block (automatically resets at transaction end). |
| **Session Advisory Locks** (`pg_advisory_lock`) | Lock stays held on Backend #4 after client releases connection back to pool; deadlocks random future requests. | Use transaction-scoped **`pg_advisory_xact_lock(key)`** exclusively. |
| **`LISTEN / NOTIFY` & `CREATE TEMP TABLE`** | Requires pinned session socket across transactions. | Connect a separate small secondary pool directly to Postgres (or a PgBouncer pool configured with `pool_mode = session`). |

---

## 6. `pgvector` at Scale: HNSW, DiskANN, Iterative Scans & Hybrid RRF

For corpus sizes up to `50M–100M` vectors, PostgreSQL with `pgvector` (`0.7+` / `0.8+`) and `pgvectorscale` eliminates the operational dual-write complexity of running a separate vector database—*provided* you size RAM and handle filtered vector scans properly.

### Vector Index Architecture & Memory Math

| Index Engine | Graph / Structure | Memory Footprint (10M x 1536d) | Recall@10 | QPS (32 vCPU) | Dynamic Writes & Best Fit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`pgvector` IVFFlat** | K-means centroids + inverted posting lists | `~31 GB` (`halfvec`) / `~62 GB` (`vector`) | `0.85 - 0.93` | Medium | Requires periodic rebuild as data distribution drifts; fast build time, inferior recall/latency vs HNSW. |
| **`pgvector` HNSW** (`halfvec_cosine_ops`) | Multi-layer navigable small-world proximity graph | `~35 GB` (`halfvec` FP16, `m=16`) | `0.97 - 0.99` | High (`800 - 2,500`) | Handles incremental inserts/deletes cleanly without retraining; **graph must fit in RAM** (`shared_buffers` + OS page cache) for low latency. |
| **`pgvector` Binary Quantized HNSW** (`bit(1536)`) | Hamming distance on 1-bit sign vectors + exact FP16 re-rank | `~4.8 GB` graph in RAM (`~7x` smaller!) | `0.95 - 0.98` (with `4x` oversampling re-rank) | Very High | High-dimensional models (`1536d–3072d` OpenAI/Voyage/Cohere) where DRAM budget is tight. |
| **`pgvectorscale` StreamingDiskANN** | Vamana SSD-resident graph + Statistical Binary Quantization (SBQ) | `~3 - 5 GB` RAM + NVMe SSD | `0.97 - 0.99` | High on local NVMe | `50M - 500M+` vectors where holding HNSW in DRAM costs thousands of USD/month; requires fast local NVMe (`i4i` / `i7ie`), not high-latency network EBS. |

Estimate **`pgvector` HNSW RAM** for $N$ vectors of dimension $d$, element size $b$ bytes (`4` for `vector`, `2` for `halfvec`, `0.125` for `bit`), and graph parameter $M$ (default `16`):

$$\text{Bytes}_{\text{HNSW}} \approx N \times \left(d \times b + 2.2 \times M \times 8 + 56\right) \times 1.15$$

*Concrete check*: For $N = 10{,}000{,}000$, $d = 1536$, **`halfvec` ($b = 2$)** (`< 0.3%` recall difference vs FP32!), $M = 16$:
$$10^7 \times (3072 + 281.6 + 56) \times 1.15 \approx 39.2\text{ GB}$$
Switching from `vector(1536)` (`~74.5 GB`) to `halfvec(1536)` cuts index memory nearly **in half** with virtually identical semantic recall. Always set `maintenance_work_mem = '8GB'` (or higher than index size during `CREATE INDEX CONCURRENTLY`) and `max_parallel_maintenance_workers = 7` so HNSW graph construction builds in memory instead of thrashing disk `10x` slower.

### The Selective Filter Trap & `pgvector 0.8+` Iterative Scans
In naive `pgvector < 0.8.0`, an HNSW index scan fetched at most `hnsw.ef_search` (default `40`) nearest neighbors globally and applied `WHERE tenant_id = 42` *afterward* (post-filtering). If `tenant_id = 42` owns `0.2%` of the table, `40 * 0.002 = 0.08` rows survive—**returning `0` or `1` result even when `LIMIT 10` matching documents exist!** And if the planner switches to a B-tree scan on `tenant_id` with exact distance sorting, latency explodes when a large tenant owns `200,000` chunks.

**Three-Tier Solution for Multi-Tenant Filtered Vector Search**:
1. **Enable Iterative HNSW Scans (`pgvector 0.8.0+`)**: Setting `SET LOCAL hnsw.iterative_scan = relaxed_order` instructs HNSW to keep expanding graph neighborhoods in batches until `LIMIT k` rows satisfy the `WHERE` filter (up to `hnsw.max_scan_tuples`, default `20,000`). `relaxed_order` allows slight local rank inversions for dramatically better throughput and `> 0.98` recall; wrap in an outer CTE re-sort if exact ordering among the top $k$ is desired.
2. **List/Hash Partitioning by Tenant Tier**: Hash-partition `document_chunks` into `32` or `64` partitions by `tenant_id` (and give "whale" enterprise tenants dedicated list partitions), each with its own local HNSW index.
3. **Partial Indexes for Low-Cardinality Flags**: e.g., `CREATE INDEX ... USING hnsw ((embedding::halfvec(1536)) halfvec_cosine_ops) WHERE is_archived = false;`.

```html preview title="The Selective Filter Trap & pgvector 0.8+ Iterative Scans"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Selective Filter Trap &amp; pgvector 0.8+ Iterative Scans</title>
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
      --motion-total: 2800ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>The Selective Filter Trap &amp; pgvector 0.8+ Iterative Scans</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 888" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-postgresql-mvcc-wal-and-pgvector-1-title 01-postgresql-mvcc-wal-and-pgvector-1-desc">
        <title id="01-postgresql-mvcc-wal-and-pgvector-1-title">The Selective Filter Trap &amp; pgvector 0.8+ Iterative Scans</title>
        <desc id="01-postgresql-mvcc-wal-and-pgvector-1-desc">Architecture diagram for The Selective Filter Trap &amp; pgvector 0.8+ Iterative Scans illustrating relationships across Incoming RAG Query: tenant_id = 42, query_text, query_vec, Single PostgreSQL Transaction SET LOCAL hnsw</desc>
        <defs>
          <pattern id="01-postgresql-mvcc-wal-and-pgvector-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-postgresql-mvcc-wal-and-pgvector-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-postgresql-mvcc-wal-and-pgvector-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-postgresql-mvcc-wal-and-pgvector-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-postgresql-mvcc-wal-and-pgvector-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-postgresql-mvcc-wal-and-pgvector-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 478,132 V 152 H 482 V 196" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-postgresql-mvcc-wal-and-pgvector-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 449,296 V 308 Q 449,316 441,316 H 352 Q 344,316 344,324 V 384" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-postgresql-mvcc-wal-and-pgvector-1-arrow)"/>
        <path class="dd-line-muted" d="M 515,296 V 324 Q 515,332 523,332 H 608 Q 616,332 616,340 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-postgresql-mvcc-wal-and-pgvector-1-arrow)"/>
        <path class="dd-line-muted" d="M 348,468 V 488 Q 348,496 356,496 H 427 Q 435,496 435,504 V 556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-postgresql-mvcc-wal-and-pgvector-1-arrow)"/>
        <path class="dd-line-muted" d="M 620,476 V 504 Q 620,512 612,512 H 517 Q 509,512 509,520 V 556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-postgresql-mvcc-wal-and-pgvector-1-arrow)"/>
        <path class="dd-line-muted" d="M 488,656 V 669 Q 488,676 481,676 H 481 Q 474,676 474,683 V 720" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-postgresql-mvcc-wal-and-pgvector-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 478,132 V 152 H 482 V 196"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Incoming RAG Query:">
          <rect class="dd-mask" x="384" y="48" width="188" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="48" width="188" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="406" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="478" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Incoming RAG Query:</text>
          <text class="dd-txt-muted" x="478" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">tenant_id = 42, query_text,</text>
          <text class="dd-txt-muted" x="478" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">query_vec</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Single PostgreSQL Transaction">
          <rect class="dd-mask" x="376" y="196" width="212" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="376" y="196" width="212" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="384" y="202" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="398" y="211" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="482" y="235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Single PostgreSQL</text>
          <text class="dd-txt-ink" x="482" y="250" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transaction</text>
          <text class="dd-txt-muted" x="482" y="268" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SET LOCAL hnsw.iterative_scan =</text>
          <text class="dd-txt-muted" x="482" y="281" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">relaxed_order</text>
          <text class="dd-wm-accent" x="580" y="290" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Dense CTE: HNSW Cosine Scan, Lexical CTE: GIN tsvector / pg_search BM25">
          <rect class="dd-mask" x="228" y="384" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="228" y="384" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="236" y="390" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="250" y="399" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="344" y="423" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dense CTE: HNSW Cosine Scan</text>
          <text class="dd-txt-muted" x="344" y="441" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">halfvec(1536) + Iterative Filter ·</text>
          <text class="dd-txt-muted" x="344" y="454" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Top 40 Semantic Candidates</text>
          <rect class="dd-mask" x="500" y="376" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="500" y="376" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="508" y="382" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="526" y="391" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="616" y="415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Lexical CTE: GIN tsvector /</text>
          <text class="dd-txt-ink" x="616" y="430" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">pg_search BM25</text>
          <text class="dd-txt-muted" x="616" y="448" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Exact SKU, Error Code, Identifier</text>
          <text class="dd-txt-muted" x="616" y="461" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Match · Top 40 Keyword Candidates</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: FULL OUTER JOIN + Reciprocal Rank Fusion (RRF)">
          <rect class="dd-mask" x="364" y="556" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="556" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="562" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="571" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="595" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FULL OUTER JOIN + Reciprocal</text>
          <text class="dd-txt-ink" x="480" y="610" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rank Fusion (RRF)</text>
          <text class="dd-txt-muted" x="480" y="628" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Score = w_d / (60 + rank_dense) + w_s</text>
          <text class="dd-txt-muted" x="480" y="641" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">/ (60 + rank_bm25)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Return Top 10 Chunks to Cross-Encoder / LLM">
          <rect class="dd-mask" x="376" y="720" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="376" y="720" width="204" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="384" y="726" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="735" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="478" y="758" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return Top 10 Chunks to</text>
          <text class="dd-txt-ink" x="478" y="773" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cross-Encoder / LLM</text>
          <text class="dd-txt-muted" x="478" y="791" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Single 4ms DB Round-Trip)</text>
        </g>
        <line class="dd-rule" x1="40" y1="836" x2="920" y2="836" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="852" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="864" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="872" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="864" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="872" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="864" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="872" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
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

### Production SQL: Hybrid Search (Dense HNSW + Lexical BM25/FTS) via RRF
Dense embeddings miss exact part numbers (`ERR_SSL_VERSION_OR_CIPHER_MISMATCH`, `CVE-2026-4102`), while lexical search misses semantic paraphrases. **Reciprocal Rank Fusion (RRF)** merges both rank lists without brittle score normalization because it depends only on ordinal rank ($k = 60$ damps outliers):

$$\text{RRF}(d) = \frac{w_{\text{dense}}}{k + \text{rank}_{\text{dense}}(d)} + \frac{w_{\text{lexical}}}{k + \text{rank}_{\text{lexical}}(d)}$$

```sql
-- Schema with halfvec(1536) HNSW + generated tsvector GIN index
CREATE TABLE rag_chunks (
    chunk_id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id   bigint NOT NULL,
    doc_id      bigint NOT NULL,
    content     text   NOT NULL,
    embedding   halfvec(1536) NOT NULL,
    fts_tokens  tsvector GENERATED ALWAYS AS (to_tsvector('english', content)) STORED
);

CREATE INDEX CONCURRENTLY idx_rag_chunks_hnsw
    ON rag_chunks USING hnsw (embedding halfvec_cosine_ops)
    WITH (m = 16, ef_construction = 128);

CREATE INDEX CONCURRENTLY idx_rag_chunks_fts
    ON rag_chunks USING gin (fts_tokens);

CREATE INDEX CONCURRENTLY idx_rag_chunks_tenant
    ON rag_chunks (tenant_id);

-- Execute inside transaction (safe with PgBouncer transaction mode via SET LOCAL)
BEGIN;
SET LOCAL hnsw.ef_search = 80;
SET LOCAL hnsw.iterative_scan = relaxed_order;
SET LOCAL hnsw.max_scan_tuples = 25000;

WITH dense_candidates AS (
    -- Materialize & re-order relaxed iterative scan candidates for exact cosine ranking
    SELECT
        chunk_id,
        ROW_NUMBER() OVER (ORDER BY distance ASC) AS rank_dense
    FROM (
        SELECT chunk_id, (embedding <=> $1::halfvec(1536)) AS distance
        FROM rag_chunks
        WHERE tenant_id = $2
        ORDER BY embedding <=> $1::halfvec(1536)
        LIMIT 40
    ) raw_hnsw
),
lexical_candidates AS (
    -- For true Okapi BM25 at scale, swap ts_rank_cd with ParadeDB pg_search `@@@` operator
    SELECT
        chunk_id,
        ROW_NUMBER() OVER (
            ORDER BY ts_rank_cd(fts_tokens, websearch_to_tsquery('english', $3)) DESC
        ) AS rank_lexical
    FROM rag_chunks
    WHERE tenant_id = $2
      AND fts_tokens @@ websearch_to_tsquery('english', $3)
    ORDER BY ts_rank_cd(fts_tokens, websearch_to_tsquery('english', $3)) DESC
    LIMIT 40
),
rrf_fused AS (
    SELECT
        COALESCE(d.chunk_id, l.chunk_id) AS chunk_id,
        COALESCE(0.65 / (60 + d.rank_dense), 0.0) +
        COALESCE(0.35 / (60 + l.rank_lexical), 0.0) AS rrf_score,
        d.rank_dense,
        l.rank_lexical
    FROM dense_candidates d
    FULL OUTER JOIN lexical_candidates l USING (chunk_id)
    ORDER BY rrf_score DESC
    LIMIT 10
)
SELECT
    c.chunk_id,
    c.doc_id,
    c.content,
    f.rrf_score,
    f.rank_dense,
    f.rank_lexical
FROM rrf_fused f
JOIN rag_chunks c USING (chunk_id)
ORDER BY f.rrf_score DESC;

COMMIT;
```

---

## 7. Failure Modes & Production Pitfalls Summary

1. **`CREATE INDEX` Without `CONCURRENTLY`**: Acquires a `SHARE` lock blocking **all `INSERT`/`UPDATE`/`DELETE`** traffic for minutes or hours. Always run `CREATE INDEX CONCURRENTLY`, and monitor failed `INVALID` indexes (`pg_index.indisvalid = false`) which still slow down writes while serving zero reads!
2. **Adding Column with Volatile Default or `ALTER COLUMN TYPE`**: In PG 11+, `ADD COLUMN foo text DEFAULT 'bar'` is instant metadata-only, *unless* the expression is volatile (e.g., `clock_timestamp()`). Changing column types (`int4` -> `int8`) still **rewrites the entire table** under an `ACCESS EXCLUSIVE` lock; use expand-and-contract dual columns + trigger instead.
3. **Subtransactions (`SAVEPOINT` / `EXCEPTION WHEN ...` in PL/pgSQL loops)**: Nesting more than `64` subtransactions per backend overflows the `PGPROC` `subxids` cache (`PGPROC_MAX_CACHED_SUBXIDS = 64`), causing global `SubtransSLRU` LWLock contention that brings 64-core RDS primaries to `100%` wait lock freeze—the infamous GitLab/Postgres subtransaction outage pattern. Never wrap high-QPS OLTP loops in `SAVEPOINT` (which Django `atomic()` nests silently!).
