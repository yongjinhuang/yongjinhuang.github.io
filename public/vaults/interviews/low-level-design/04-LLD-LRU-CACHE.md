# Design an LRU Cache

The LRU (Least Recently Used) cache is one of the most popular LLD interview questions because
it tests data structure design thinking at a fundamental level. The interviewer wants to see
you combine a hash map with a doubly linked list to achieve O(1) for both get and put operations.

---

## Table of Contents

1. [Problem Statement](#1-problem-statement)
2. [Data Structure Design](#2-data-structure-design)
3. [LRU Cache Implementation](#3-lru-cache-implementation)
4. [LFU Cache Implementation](#4-lfu-cache-implementation)
5. [TTL-Based Cache](#5-ttl-based-cache)
6. [Thread-Safe Cache](#6-thread-safe-cache)
7. [Interview Walkthrough](#7-interview-walkthrough)
8. [Common Follow-Up Questions](#8-common-follow-up-questions)
9. [Gotchas](#9-gotchas)
10. [Quick Reference](#10-quick-reference)

---

## 1. Problem Statement

Design a cache that supports:

- `get(key)` -- Return the value if the key exists, otherwise return -1.
- `put(key, value)` -- Insert or update the key-value pair. If the cache is at capacity,
  evict the **least recently used** item before inserting.

Both operations must run in **O(1)** time.

### Requirements

| #   | Requirement    | Constraint                                 |
| --- | -------------- | ------------------------------------------ |
| R1  | O(1) get       | Must not scan the entire cache             |
| R2  | O(1) put       | Must not scan to find eviction target      |
| R3  | Fixed capacity | Evict LRU item when full                   |
| R4  | Track recency  | Every get/put makes the item "most recent" |

### Why Not Just Use a Dict or OrderedDict?

A plain Python `dict` preserves insertion order (since 3.7), but it has no `move_to_end()` primitive: promoting an accessed key requires `del` + re-insertion, which leaves tombstones and triggers occasional O(n) hash-table compaction. CPython's `collections.OrderedDict` *is* implemented in C over a hash table plus a doubly linked list, giving true O(1) `move_to_end()` and `popitem(last=False)` (we leverage it inside `LFUCache` below). In LLD interviews, however, interviewers specifically ask you to build the `Node` + sentinel doubly linked list from scratch to test pointer manipulation.

---

## 2. Data Structure Design

The key insight: combine **two data structures** where each compensates for the other's weakness.

```mermaid
flowchart TD
    subgraph LRU["LRU CACHE INTERNALS (HashMap + Doubly Linked List = O(1) Get &amp; Put)"]
        subgraph Map["Hash Map: O(1) Key Lookup"]
            KA["key: 'A'"]
            KB["key: 'B'"]
            KC["key: 'C'"]
            KD["key: 'D'"]
        end
        subgraph DLL["Doubly Linked List: O(1) Add/Remove (HEAD = MRU, TAIL = LRU)"]
            Head["HEAD<br/>(Sentinel)"] <--> NA["[A]"] <--> NB["[B]"] <--> NC["[C]"] <--> ND["[D]"] <--> Tail["TAIL<br/>(Sentinel)"]
        end
        KA --> NA
        KB --> NB
        KC --> NC
        KD --> ND
        Ops["Operations:<br/>- get('B'): detach [B] &amp; move to HEAD.next -&gt; HEAD &lt;-&gt; [B] &lt;-&gt; [A] &lt;-&gt; [C] &lt;-&gt; [D] &lt;-&gt; TAIL<br/>- put('E') when full: evict [D] at TAIL.prev, insert [E] at HEAD.next"]
    end
```

**Hash map** gives O(1) lookup by key.
**Doubly linked list** gives O(1) move-to-front and remove-from-tail.
The hash map stores pointers to linked list nodes, bridging the two structures.

```html preview title="Interactive LRU Cache Pointer Visualizer (HashMap + Sentinel Doubly Linked List)"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>LRU Cache Pointer Visualizer</title>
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
    font-size: 13px; line-height: 1.45;
  }
  .wrap { padding: 14px 16px; max-width: 940px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }
  .toolbar {
    display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px;
  }
  .group { display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .sep { width: 1px; height: 20px; background: var(--border); margin: 0 3px; }
  .lbl { font-size: 11px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; margin-right: 2px; }
  button {
    background: var(--panel-alt); color: var(--ink); border: 1px solid var(--border);
    border-radius: 6px; padding: 4px 9px; font-size: 12px; font-weight: 600; cursor: pointer;
    font-variant-numeric: tabular-nums; transition: border-color 0.15s, background 0.15s;
  }
  button:hover { border-color: var(--accent); }
  button.active, button.primary {
    background: var(--accent); color: #ffffff; border-color: var(--accent);
  }
  input[type="text"], input[type="number"] {
    background: var(--panel-alt); color: var(--ink); border: 1px solid var(--border);
    border-radius: 6px; padding: 4px 6px; font-size: 12px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .k-in { width: 42px; text-transform: uppercase; text-align: center; }
  .v-in { width: 54px; font-variant-numeric: tabular-nums; }
  .stage {
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 6px 8px;
  }
  svg { display: block; width: 100%; height: auto; }
  .bottom {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 10px;
  }
  .card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 8px 11px;
  }
  .metrics { display: flex; flex-wrap: wrap; gap: 12px; font-variant-numeric: tabular-nums; }
  .metric-k { font-size: 10.5px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; display: block; }
  .metric-v { font-size: 13.5px; font-weight: 700; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .trace {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px;
    color: var(--ink); display: flex; flex-direction: column; gap: 2px;
  }
  .trace-title { font-size: 10.5px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
  .good { color: var(--good); }
  .warn { color: var(--warn); }
  .bad { color: var(--bad); }
</style>
</head>
<body>
<div class="wrap">
  <div class="toolbar">
    <div class="group" id="capGroup">
      <span class="lbl">Cap</span>
      <button type="button" data-cap="3">3</button>
      <button type="button" data-cap="4" class="active">4</button>
      <button type="button" data-cap="5">5</button>
    </div>
    <span class="sep"></span>
    <div class="group" id="getGroup"></div>
    <span class="sep"></span>
    <div class="group">
      <span class="lbl">Put</span>
      <input type="text" id="putKey" class="k-in" maxlength="2" value="E" aria-label="Key" />
      <input type="number" id="putVal" class="v-in" value="50" aria-label="Value" />
      <button type="button" id="putBtn" class="primary">put(k, v)</button>
    </div>
    <span class="sep"></span>
    <div class="group">
      <button type="button" id="demoBtn">Demo Step</button>
      <button type="button" id="resetBtn">Reset</button>
    </div>
  </div>

  <div class="stage">
    <svg id="viz" viewBox="0 0 880 264" width="100%" height="auto" role="img" aria-label="LRU Cache HashMap to Doubly Linked List pointer diagram"></svg>
  </div>

  <div class="bottom">
    <div class="card">
      <div class="metrics" id="metrics"></div>
    </div>
    <div class="card">
      <div class="trace-title" id="opHeader">4-Pointer DLL Splice Trace</div>
      <div class="trace" id="traceLog"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var capacity = 4;
  var nextAddr = 16;
  var nodes = []; // ordered MRU (index 0) -> LRU (last)
  var mapSlots = []; // stable hash-table bucket order of keys
  var stats = { hits: 0, misses: 0, evictions: 0, lastRet: "init" };
  var highlight = { op: "init", key: null, evicted: null, splicedNeighbors: [], missKey: null };
  var demoIdx = 0;
  var demoOps = [
    { type: "get", k: "C" },
    { type: "put", k: "E", v: 50 },
    { type: "get", k: "D" },
    { type: "put", k: "A", v: 99 },
    { type: "put", k: "F", v: 60 },
    { type: "get", k: "B" }
  ];
  var traceLines = [];

  function fmtAddr(n) {
    return "0x" + n.toString(16).toUpperCase().padStart(2, "0");
  }

  function initCache(cap) {
    capacity = cap;
    nextAddr = 16;
    nodes = [];
    mapSlots = [];
    stats = { hits: 0, misses: 0, evictions: 0, lastRet: "--" };
    demoIdx = 0;
    var seed = [["A", 10], ["B", 20], ["C", 30], ["D", 40]].slice(0, cap);
    for (var i = 0; i < seed.length; i++) {
      var nd = { key: seed[i][0], val: seed[i][1], addr: fmtAddr(nextAddr) };
      nextAddr += 12;
      nodes.unshift(nd);
      mapSlots.push(nd.key);
    }
    highlight = { op: "init", key: nodes[0].key, evicted: null, splicedNeighbors: [], missKey: null };
    traceLines = [
      "Initialized capacity=" + cap + " with sentinel HEAD <-> [" + nodes.map(function(x){return x.key;}).join(" <-> ") + "] <-> TAIL",
      "HEAD.next = " + nodes[0].key + " (MRU), TAIL.prev = " + nodes[nodes.length - 1].key + " (LRU)"
    ];
    suggestNextPut();
    render();
  }

  function suggestNextPut() {
    var alphabet = "EFGHJKLMNPQRSTUVWXY";
    for (var i = 0; i < alphabet.length; i++) {
      var ch = alphabet[i];
      if (mapSlots.indexOf(ch) === -1) {
        document.getElementById("putKey").value = ch;
        document.getElementById("putVal").value = (i + 5) * 10;
        return;
      }
    }
  }

  function doGet(k) {
    k = (k || "").trim().toUpperCase();
    if (!k) return;
    var idx = -1;
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].key === k) { idx = i; break; }
    }
    if (idx === -1) {
      stats.misses++;
      stats.lastRet = "-1 (MISS)";
      highlight = { op: "miss", key: null, evicted: null, splicedNeighbors: [], missKey: k };
      traceLines = [
        "1. _cache.get('" + k + "') -> None (O(1) hash lookup miss)",
        "2. DLL pointers untouched; return -1"
      ];
      render();
      return;
    }
    stats.hits++;
    var target = nodes[idx];
    stats.lastRet = String(target.val) + " (HIT)";
    if (idx === 0) {
      highlight = { op: "hit-mru", key: k, evicted: null, splicedNeighbors: ["HEAD"], missKey: null };
      traceLines = [
        "1. node = _cache['" + k + "'] -> " + target.addr + " (val=" + target.val + ")",
        "2. Already at HEAD.next (MRU); 0 pointer changes needed"
      ];
    } else {
      var prevName = nodes[idx - 1].key;
      var nextName = idx + 1 < nodes.length ? nodes[idx + 1].key : "TAIL";
      var oldMru = nodes[0].key;
      nodes.splice(idx, 1);
      nodes.unshift(target);
      highlight = { op: "promote", key: k, evicted: null, splicedNeighbors: [prevName, nextName, oldMru], missKey: null };
      traceLines = [
        "1. Lookup _cache['" + k + "'] -> " + target.addr + " | Detach gap: " + prevName + ".next = " + nextName + ", " + nextName + ".prev = " + prevName,
        "2. Splice at front: HEAD.next = " + k + ", " + k + ".prev = HEAD, " + k + ".next = " + oldMru + ", " + oldMru + ".prev = " + k
      ];
    }
    render();
  }

  function doPut(k, v) {
    k = (k || "").trim().toUpperCase().slice(0, 2);
    if (!k) return;
    var val = isNaN(v) ? 0 : Number(v);
    var idx = -1;
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].key === k) { idx = i; break; }
    }
    if (idx !== -1) {
      var existing = nodes[idx];
      var oldVal = existing.val;
      existing.val = val;
      var prevN = idx === 0 ? "HEAD" : nodes[idx - 1].key;
      var nextN = idx + 1 < nodes.length ? nodes[idx + 1].key : "TAIL";
      nodes.splice(idx, 1);
      nodes.unshift(existing);
      stats.hits++;
      stats.lastRet = "updated " + k + ":" + val;
      highlight = { op: "update", key: k, evicted: null, splicedNeighbors: [prevN, nextN], missKey: null };
      traceLines = [
        "1. Key '" + k + "' found in _cache (" + existing.addr + "): update value " + oldVal + " -> " + val,
        "2. _move_to_front(" + k + "): detach (" + prevN + " <-> " + nextN + ") & splice at HEAD.next"
      ];
      render();
      return;
    }

    var evictedNode = null;
    if (nodes.length >= capacity) {
      evictedNode = nodes.pop();
      var slotIdx = mapSlots.indexOf(evictedNode.key);
      if (slotIdx !== -1) mapSlots.splice(slotIdx, 1, k);
      else mapSlots.push(k);
      stats.evictions++;
    } else {
      mapSlots.push(k);
    }

    var oldFront = nodes.length > 0 ? nodes[0].key : "TAIL";
    var created = { key: k, val: val, addr: fmtAddr(nextAddr) };
    nextAddr += 12;
    nodes.unshift(created);
    stats.lastRet = evictedNode ? ("evicted " + evictedNode.key) : ("inserted " + k);
    highlight = { op: "insert", key: k, evicted: evictedNode, splicedNeighbors: [oldFront], missKey: null };

    if (evictedNode) {
      var newLru = nodes[nodes.length - 1].key;
      traceLines = [
        "1. Full (len==" + capacity + "): lru = TAIL.prev (" + evictedNode.key + "@" + evictedNode.addr + "); detach -> " + newLru + ".next = TAIL; del _cache['" + evictedNode.key + "']",
        "2. Allocate " + k + "@" + created.addr + "; _cache['" + k + "'] = " + created.addr + "; splice HEAD <-> " + k + " <-> " + oldFront
      ];
    } else {
      traceLines = [
        "1. Allocate Node(" + k + ", " + val + ") at " + created.addr + "; _cache['" + k + "'] = " + created.addr,
        "2. _add_to_front: HEAD <-> " + k + " <-> " + oldFront + " (O(1))"
      ];
    }
    suggestNextPut();
    render();
  }

  function renderControls() {
    var getGroup = document.getElementById("getGroup");
    var html = '<span class="lbl">Get</span>';
    for (var i = 0; i < mapSlots.length; i++) {
      var k = mapSlots[i];
      html += '<button type="button" data-get="' + k + '">get(' + k + ')</button>';
    }
    html += '<button type="button" data-get="Z" title="Simulate cache miss">get(Z)</button>';
    getGroup.innerHTML = html;
  }

  function renderSvg() {
    var svg = document.getElementById("viz");
    var out = [];
    out.push('<defs>');
    out.push('<marker id="arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1,1 L9,5 L1,9 z" fill="var(--muted)"/></marker>');
    out.push('<marker id="arr-acc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M1,1 L9,5 L1,9 z" fill="var(--accent)"/></marker>');
    out.push('<marker id="arr-good" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M1,1 L9,5 L1,9 z" fill="var(--good)"/></marker>');
    out.push('</defs>');

    // HashMap container
    out.push('<rect x="12" y="8" width="856" height="76" rx="8" fill="var(--panel-alt)" stroke="var(--border)"/>');
    out.push('<text x="24" y="25" font-size="11" font-weight="700" fill="var(--muted)">HASH MAP  self._cache : dict[key, Node*]  —  O(1) key lookup</text>');

    if (highlight.evicted) {
      out.push('<rect x="642" y="12" width="214" height="20" rx="4" fill="var(--panel)" stroke="var(--bad)"/>');
      out.push('<text x="749" y="26" text-anchor="middle" font-size="10.5" font-weight="700" font-family="monospace" fill="var(--bad)">evicted: del _cache[\'' + highlight.evicted.key + '\']</text>');
    } else if (highlight.missKey) {
      out.push('<rect x="652" y="12" width="204" height="20" rx="4" fill="var(--panel)" stroke="var(--bad)" stroke-dasharray="3 2"/>');
      out.push('<text x="754" y="26" text-anchor="middle" font-size="10.5" font-weight="700" font-family="monospace" fill="var(--bad)">_cache[\'' + highlight.missKey + '\'] -> MISS (-1)</text>');
    }

    // Compute DLL node positions first so HashMap arrows can target exact coordinates
    var headBox = { x: 16, y: 158, w: 74, h: 66 };
    var tailBox = { x: 790, y: 158, w: 74, h: 66 };
    var spanStart = headBox.x + headBox.w;
    var spanEnd = tailBox.x;
    var count = nodes.length;
    var nodeW = count >= 5 ? 96 : 108;
    var totalNodesW = count * nodeW;
    var gap = (spanEnd - spanStart - totalNodesW) / (count + 1);
    var nodeCoords = {};
    var chainBoxes = [headBox];

    for (var i = 0; i < count; i++) {
      var nx = spanStart + gap * (i + 1) + nodeW * i;
      var box = { x: nx, y: 158, w: nodeW, h: 66, node: nodes[i], idx: i };
      nodeCoords[nodes[i].key] = box;
      chainBoxes.push(box);
    }
    chainBoxes.push(tailBox);

    // Render HashMap buckets & curved pointer paths
    var bCount = mapSlots.length;
    var bW = 126;
    var bStart = 32;
    var bStep = bCount > 1 ? Math.min(156, (816 - bW) / Math.max(1, bCount - 1)) : 0;

    for (var b = 0; b < bCount; b++) {
      var key = mapSlots[b];
      var targetBox = nodeCoords[key];
      if (!targetBox) continue;
      var bx = bStart + b * bStep;
      var by = 34;
      var isHot = highlight.key === key;
      var strokeCol = isHot ? "var(--accent)" : "var(--border)";
      var strokeW = isHot ? "2" : "1.2";

      // Curved pointer from bucket bottom to DLL node top
      var sx = bx + bW / 2;
      var sy = by + 40;
      var tx = targetBox.x + targetBox.w / 2;
      var ty = targetBox.y - 2;
      var pathCol = isHot ? "var(--accent)" : "var(--muted)";
      var marker = isHot ? "url(#arr-acc)" : "url(#arr-muted)";
      var op = isHot ? "0.95" : "0.45";
      var dash = isHot ? "" : ' stroke-dasharray="4 3"';
      out.push('<path d="M ' + sx + ' ' + sy + ' C ' + sx + ' ' + (sy + 42) + ', ' + tx + ' ' + (ty - 42) + ', ' + tx + ' ' + ty + '" fill="none" stroke="' + pathCol + '" stroke-width="' + (isHot ? 2.2 : 1.3) + '" opacity="' + op + '"' + dash + ' marker-end="' + marker + '"/>');

      out.push('<rect x="' + bx + '" y="' + by + '" width="' + bW + '" height="40" rx="6" fill="var(--panel)" stroke="' + strokeCol + '" stroke-width="' + strokeW + '"/>');
      out.push('<text x="' + (bx + 12) + '" y="' + (by + 24) + '" font-size="12.5" font-weight="700" font-family="monospace" fill="var(--ink)">\'' + key + '\'</text>');
      out.push('<text x="' + (bx + bW - 10) + '" y="' + (by + 24) + '" text-anchor="end" font-size="11.5" font-family="monospace" fill="' + (isHot ? "var(--accent)" : "var(--muted)") + '">-> ' + targetBox.node.addr + '</text>');
    }

    // DLL Frame Label
    out.push('<text x="20" y="146" font-size="11" font-weight="700" fill="var(--muted)">SENTINEL DOUBLY LINKED LIST  (HEAD.next = MRU  |  TAIL.prev = LRU)</text>');

    // Render sentinel HEAD & TAIL
    out.push('<rect x="' + headBox.x + '" y="' + headBox.y + '" width="' + headBox.w + '" height="' + headBox.h + '" rx="7" fill="var(--panel-alt)" stroke="var(--muted)" stroke-dasharray="4 3"/>');
    out.push('<text x="' + (headBox.x + headBox.w / 2) + '" y="' + (headBox.y + 27) + '" text-anchor="middle" font-size="12" font-weight="800" font-family="monospace" fill="var(--ink)">HEAD</text>');
    out.push('<text x="' + (headBox.x + headBox.w / 2) + '" y="' + (headBox.y + 44) + '" text-anchor="middle" font-size="10" fill="var(--good)" font-weight="700">MRU side</text>');
    out.push('<text x="' + (headBox.x + headBox.w / 2) + '" y="' + (headBox.y + 57) + '" text-anchor="middle" font-size="9.5" font-family="monospace" fill="var(--muted)">sentinel</text>');

    out.push('<rect x="' + tailBox.x + '" y="' + tailBox.y + '" width="' + tailBox.w + '" height="' + tailBox.h + '" rx="7" fill="var(--panel-alt)" stroke="var(--muted)" stroke-dasharray="4 3"/>');
    out.push('<text x="' + (tailBox.x + tailBox.w / 2) + '" y="' + (tailBox.y + 27) + '" text-anchor="middle" font-size="12" font-weight="800" font-family="monospace" fill="var(--ink)">TAIL</text>');
    out.push('<text x="' + (tailBox.x + tailBox.w / 2) + '" y="' + (tailBox.y + 44) + '" text-anchor="middle" font-size="10" fill="var(--warn)" font-weight="700">LRU side</text>');
    out.push('<text x="' + (tailBox.x + tailBox.w / 2) + '" y="' + (tailBox.y + 57) + '" text-anchor="middle" font-size="9.5" font-family="monospace" fill="var(--muted)">sentinel</text>');

    // Render DLL data nodes
    for (var n = 0; n < count; n++) {
      var cb = chainBoxes[n + 1];
      var nd = cb.node;
      var active = highlight.key === nd.key;
      var isMru = n === 0;
      var isLru = n === count - 1;
      var bCol = active ? "var(--accent)" : (isLru && count === capacity ? "var(--warn)" : "var(--border)");
      var bWidth = active ? "2.4" : "1.4";

      out.push('<rect x="' + cb.x + '" y="' + cb.y + '" width="' + cb.w + '" height="' + cb.h + '" rx="7" fill="var(--panel)" stroke="' + bCol + '" stroke-width="' + bWidth + '"/>');
      out.push('<line x1="' + cb.x + '" y1="' + (cb.y + 20) + '" x2="' + (cb.x + cb.w) + '" y2="' + (cb.y + 20) + '" stroke="var(--border)" stroke-width="1"/>');
      out.push('<text x="' + (cb.x + 8) + '" y="' + (cb.y + 14) + '" font-size="10" font-family="monospace" fill="var(--muted)">' + nd.addr + '</text>');

      if (isMru) {
        out.push('<text x="' + (cb.x + cb.w - 7) + '" y="' + (cb.y + 14) + '" text-anchor="end" font-size="9.5" font-weight="800" fill="var(--good)">MRU</text>');
      } else if (isLru) {
        out.push('<text x="' + (cb.x + cb.w - 7) + '" y="' + (cb.y + 14) + '" text-anchor="end" font-size="9.5" font-weight="800" fill="var(--warn)">LRU</text>');
      }

      out.push('<text x="' + (cb.x + cb.w / 2) + '" y="' + (cb.y + 42) + '" text-anchor="middle" font-size="14" font-weight="800" font-family="monospace" fill="var(--ink)">' + nd.key + ':' + nd.val + '</text>');
      out.push('<text x="' + (cb.x + cb.w / 2) + '" y="' + (cb.y + 58) + '" text-anchor="middle" font-size="9.5" font-family="monospace" fill="var(--muted)">prev | next</text>');
    }

    // Render bidirectional .next and .prev arrows between adjacent chainBoxes
    for (var c = 0; c < chainBoxes.length - 1; c++) {
      var leftB = chainBoxes[c];
      var rightB = chainBoxes[c + 1];
      var x1 = leftB.x + leftB.w + 2;
      var x2 = rightB.x - 2;
      var yNext = 181;
      var yPrev = 203;
      var spliceHot = (c === 0 && highlight.key && (highlight.op === "promote" || highlight.op === "insert" || highlight.op === "update")) ||
                      (c === 1 && highlight.key && (highlight.op === "promote" || highlight.op === "insert" || highlight.op === "update"));
      var col = spliceHot ? "var(--accent)" : "var(--muted)";
      var mk = spliceHot ? "url(#arr-acc)" : "url(#arr-muted)";
      var sw = spliceHot ? "2" : "1.4";
      out.push('<line x1="' + x1 + '" y1="' + yNext + '" x2="' + x2 + '" y2="' + yNext + '" stroke="' + col + '" stroke-width="' + sw + '" marker-end="' + mk + '"/>');
      out.push('<line x1="' + x2 + '" y1="' + yPrev + '" x2="' + x1 + '" y2="' + yPrev + '" stroke="' + col + '" stroke-width="' + sw + '" marker-end="' + mk + '"/>');
    }

    // Footer legend / eviction note inside SVG
    var footText = highlight.evicted
      ? "Evicted TAIL.prev -> [" + highlight.evicted.key + ":" + highlight.evicted.val + "] detached in O(1); stored key enabled O(1) del _cache['" + highlight.evicted.key + "']"
      : "Pointer invariant: every get/put splices target node to HEAD.next in 4 pointer writes; TAIL.prev is always the eviction victim.";
    var footCol = highlight.evicted ? "var(--bad)" : "var(--muted)";
    out.push('<text x="20" y="250" font-size="11" font-family="monospace" fill="' + footCol + '">' + footText + '</text>');

    svg.innerHTML = out.join("");
  }

  function renderMetrics() {
    var m = document.getElementById("metrics");
    m.innerHTML =
      '<div><span class="metric-k">Size / Cap</span><span class="metric-v">' + nodes.length + ' / ' + capacity + '</span></div>' +
      '<div><span class="metric-k">Last Result</span><span class="metric-v">' + stats.lastRet + '</span></div>' +
      '<div><span class="metric-k">Hits / Misses</span><span class="metric-v"><span class="good">' + stats.hits + '</span> / <span class="bad">' + stats.misses + '</span></span></div>' +
      '<div><span class="metric-k">Evictions</span><span class="metric-v warn">' + stats.evictions + '</span></div>' +
      '<div><span class="metric-k">Complexity</span><span class="metric-v">O(1) time</span></div>';

    var logEl = document.getElementById("traceLog");
    logEl.innerHTML = traceLines.map(function(line) {
      return "<div>" + line.replace(/</g, "&lt;").replace(/>/g, "&gt;") + "</div>";
    }).join("");
  }

  function render() {
    renderControls();
    renderSvg();
    renderMetrics();
  }

  document.getElementById("capGroup").addEventListener("click", function(e) {
    var btn = e.target.closest("button[data-cap]");
    if (!btn) return;
    var btns = this.querySelectorAll("button[data-cap]");
    for (var i = 0; i < btns.length; i++) btns[i].classList.remove("active");
    btn.classList.add("active");
    initCache(Number(btn.getAttribute("data-cap")));
  });

  document.getElementById("getGroup").addEventListener("click", function(e) {
    var btn = e.target.closest("button[data-get]");
    if (!btn) return;
    doGet(btn.getAttribute("data-get"));
  });

  document.getElementById("putBtn").addEventListener("click", function() {
    var k = document.getElementById("putKey").value;
    var v = Number(document.getElementById("putVal").value);
    doPut(k, v);
  });

  document.getElementById("demoBtn").addEventListener("click", function() {
    var step = demoOps[demoIdx % demoOps.length];
    demoIdx++;
    if (step.type === "get") doGet(step.k);
    else doPut(step.k, step.v);
  });

  document.getElementById("resetBtn").addEventListener("click", function() {
    initCache(capacity);
  });

  initCache(4);
})();
</script>
</body>
</html>
```

---

## 3. LRU Cache Implementation

### Node Class

```python
class Node:
    """Doubly linked list node."""

    __slots__ = ("key", "value", "prev", "next")

    def __init__(self, key: int = 0, value: int = 0):
        self.key = key
        self.value = value
        self.prev: Node | None = None
        self.next: Node | None = None
```

### LRU Cache

```python
class LRUCache:
    def __init__(self, capacity: int):
        if capacity <= 0:
            raise ValueError("Capacity must be positive")
        self._capacity = capacity
        self._cache: dict[int, Node] = {}

        # Sentinel nodes simplify edge cases (no null checks)
        self._head = Node()  # Dummy head (MRU side)
        self._tail = Node()  # Dummy tail (LRU side)
        self._head.next = self._tail
        self._tail.prev = self._head

    def get(self, key: int) -> int:
        if key not in self._cache:
            return -1
        node = self._cache[key]
        self._move_to_front(node)
        return node.value

    def put(self, key: int, value: int) -> None:
        if key in self._cache:
            node = self._cache[key]
            node.value = value
            self._move_to_front(node)
            return

        if len(self._cache) >= self._capacity:
            self._evict_lru()

        new_node = Node(key, value)
        self._cache[key] = new_node
        self._add_to_front(new_node)

    def _add_to_front(self, node: Node) -> None:
        """Insert node right after head sentinel."""
        node.prev = self._head
        node.next = self._head.next
        self._head.next.prev = node
        self._head.next = node

    def _remove_node(self, node: Node) -> None:
        """Remove node from its current position in the list."""
        node.prev.next = node.next
        node.next.prev = node.prev

    def _move_to_front(self, node: Node) -> None:
        """Move existing node to front (most recently used)."""
        self._remove_node(node)
        self._add_to_front(node)

    def _evict_lru(self) -> None:
        """Remove the least recently used item (node before tail sentinel)."""
        lru_node = self._tail.prev
        self._remove_node(lru_node)
        del self._cache[lru_node.key]

    def __len__(self) -> int:
        return len(self._cache)

    def __repr__(self) -> str:
        items = []
        current = self._head.next
        while current is not self._tail:
            items.append(f"{current.key}:{current.value}")
            current = current.next
        return f"LRUCache([{', '.join(items)}], cap={self._capacity})"
```

### Usage Example

```python
cache = LRUCache(3)
cache.put(1, 10)
cache.put(2, 20)
cache.put(3, 30)
print(cache)       # LRUCache([3:30, 2:20, 1:10], cap=3)

cache.get(1)       # Returns 10, moves key 1 to front
print(cache)       # LRUCache([1:10, 3:30, 2:20], cap=3)

cache.put(4, 40)   # Evicts key 2 (LRU), adds key 4
print(cache)       # LRUCache([4:40, 1:10, 3:30], cap=3)

cache.get(2)       # Returns -1 (evicted)
```

---

## 4. LFU Cache Implementation

LFU (Least Frequently Used) evicts the item with the lowest access count. On ties, evict
the least recently used among them.

```mermaid
flowchart LR
    subgraph LFU["LFU CACHE INTERNALS (O(1) via Two Hash Maps + min_freq Pointer)"]
        M1["Hash Map 1: key_to_val_freq<br/>key -&gt; (value, frequency)"]
        subgraph M2["Hash Map 2: freq_to_keys (frequency -> OrderedDict / DLL for LRU tie-breaking)"]
            F1["freq = 1 (min_freq = 1 — Evict oldest here)<br/>{ 'C': val_c }"]
            F2["freq = 2<br/>{ 'A': val_a, 'B': val_b }"]
            F5["freq = 5<br/>{ 'D': val_d }"]
        end
        M1 --> M2
    end
```

```python
from collections import OrderedDict, defaultdict


class LFUCache:
    def __init__(self, capacity: int):
        self._capacity = capacity
        self._min_freq = 0
        self._key_to_val: dict[int, int] = {}
        self._key_to_freq: dict[int, int] = {}
        self._freq_to_keys: dict[int, OrderedDict] = defaultdict(OrderedDict)

    def get(self, key: int) -> int:
        if key not in self._key_to_val:
            return -1
        self._increment_freq(key)
        return self._key_to_val[key]

    def put(self, key: int, value: int) -> None:
        if self._capacity <= 0:
            return

        if key in self._key_to_val:
            self._key_to_val[key] = value
            self._increment_freq(key)
            return

        if len(self._key_to_val) >= self._capacity:
            self._evict()

        self._key_to_val[key] = value
        self._key_to_freq[key] = 1
        self._freq_to_keys[1][key] = None  # OrderedDict as ordered set
        self._min_freq = 1

    def _increment_freq(self, key: int) -> None:
        freq = self._key_to_freq[key]
        self._key_to_freq[key] = freq + 1

        # Remove from current frequency bucket
        del self._freq_to_keys[freq][key]
        if not self._freq_to_keys[freq]:
            del self._freq_to_keys[freq]
            if self._min_freq == freq:
                self._min_freq = freq + 1

        # Add to next frequency bucket
        self._freq_to_keys[freq + 1][key] = None

    def _evict(self) -> None:
        # Pop first (oldest) key from lowest frequency bucket
        keys_at_min = self._freq_to_keys[self._min_freq]
        evict_key, _ = keys_at_min.popitem(last=False)

        if not keys_at_min:
            del self._freq_to_keys[self._min_freq]

        del self._key_to_val[evict_key]
        del self._key_to_freq[evict_key]
```

---

## 5. TTL-Based Cache

A cache where entries expire after a configurable time-to-live.

```python
import time
import threading
from typing import Any


class TTLCache:
    def __init__(self, capacity: int, default_ttl: float = 60.0):
        self._capacity = capacity
        self._default_ttl = default_ttl
        self._cache: dict[str, tuple[Any, float]] = {}  # key -> (value, expire_at)
        self._lock = threading.Lock()

    def get(self, key: str) -> Any:
        with self._lock:
            if key not in self._cache:
                return None
            value, expire_at = self._cache[key]
            if time.time() > expire_at:
                del self._cache[key]
                return None
            return value

    def put(self, key: str, value: Any, ttl: float | None = None) -> None:
        with self._lock:
            self._cleanup_expired()
            if len(self._cache) >= self._capacity and key not in self._cache:
                # Evict oldest expiring entry
                oldest_key = min(self._cache, key=lambda k: self._cache[k][1])
                del self._cache[oldest_key]

            expire_at = time.time() + (ttl if ttl is not None else self._default_ttl)
            self._cache[key] = (value, expire_at)

    def delete(self, key: str) -> bool:
        with self._lock:
            if key in self._cache:
                del self._cache[key]
                return True
            return False

    def _cleanup_expired(self) -> None:
        """Lazy cleanup of expired entries."""
        now = time.time()
        expired_keys = [k for k, (_, exp) in self._cache.items() if now > exp]
        for key in expired_keys:
            del self._cache[key]

    def __len__(self) -> int:
        with self._lock:
            self._cleanup_expired()
            return len(self._cache)
```

---

## 6. Thread-Safe Cache

Wrapping our LRU Cache with proper locking for concurrent access.

```python
import threading
from typing import TypeVar, Generic

V = TypeVar("V")


class ThreadSafeLRUCache(Generic[V]):
    """LRU Cache safe for concurrent read/write access."""

    def __init__(self, capacity: int):
        self._capacity = capacity
        self._cache: dict[str, Node] = {}
        self._head = Node()
        self._tail = Node()
        self._head.next = self._tail
        self._tail.prev = self._head
        self._lock = threading.RLock()  # Reentrant lock for nested calls

    def get(self, key: str) -> V | None:
        with self._lock:
            if key not in self._cache:
                return None
            node = self._cache[key]
            self._move_to_front(node)
            return node.value

    def put(self, key: str, value: V) -> None:
        with self._lock:
            if key in self._cache:
                node = self._cache[key]
                node.value = value
                self._move_to_front(node)
                return

            if len(self._cache) >= self._capacity:
                lru = self._tail.prev
                self._remove_node(lru)
                del self._cache[lru.key]

            new_node = Node(key, value)
            self._cache[key] = new_node
            self._add_to_front(new_node)

    def _add_to_front(self, node: Node) -> None:
        node.prev = self._head
        node.next = self._head.next
        self._head.next.prev = node
        self._head.next = node

    def _remove_node(self, node: Node) -> None:
        node.prev.next = node.next
        node.next.prev = node.prev

    def _move_to_front(self, node: Node) -> None:
        self._remove_node(node)
        self._add_to_front(node)
```

### Why RLock Instead of Lock?

A `threading.RLock` (reentrant lock) allows the same thread to acquire the lock multiple
times without deadlocking. This is useful if `put()` internally calls another method that
also acquires the lock. A regular `Lock` would deadlock in that case.

---

## 7. Interview Walkthrough

The interviewer says: "Design an LRU Cache with O(1) get and put."

### Step 1: Clarify (2 minutes)

- "What are the key and value types?" (Integers for LeetCode-style, strings for real-world)
- "Should it be thread-safe?" (Mention it, implement if asked)
- "Is there a TTL?" (Not for basic, mention as extension)

### Step 2: Design the Data Structure (3 minutes)

Draw the hash map + doubly linked list diagram. Explain:

- Hash map gives O(1) lookup by key
- Doubly linked list gives O(1) removal and insertion
- Sentinel nodes eliminate null-check edge cases

### Step 3: Implement (15-20 minutes)

Write the Node class first, then LRUCache. Start with `_add_to_front` and `_remove_node`
helpers -- they are the building blocks for everything else.

### Step 4: Test with Examples (5 minutes)

Walk through: put(1,1), put(2,2), get(1), put(3,3), get(2)=-1.

---

## 8. Common Follow-Up Questions

### "What about an LFU cache?"

Use two hash maps: one for key-to-value/frequency, one for frequency-to-OrderedDict-of-keys.
Track `min_freq` for O(1) eviction. (See Section 4 above.)

### "How would you add TTL?"

Store `(value, expire_at)` tuples. On `get()`, check expiration. Use lazy cleanup or a
background thread for proactive cleanup.

### "How would you make this distributed?"

Consistent hashing to shard keys across cache nodes. Each node runs a local LRU cache.
Use a cache-aside or write-through pattern. Mention Redis as a real-world example.

### "What eviction policies besides LRU and LFU exist?"

| Policy | Description                  | When to Use                          |
| ------ | ---------------------------- | ------------------------------------ |
| LRU    | Evict least recently used    | General purpose, temporal locality   |
| LFU    | Evict least frequently used  | Frequency matters more than recency  |
| FIFO   | Evict first inserted         | Simple, predictable                  |
| Random | Evict random entry           | Surprisingly effective, low overhead |
| ARC    | Adaptive between LRU and LFU | Self-tuning, used in databases       |

---

## 9. Gotchas

- **Sentinel nodes are essential.** Without them, `_add_to_front` and `_remove_node` need
  special cases for empty list, single element, etc. Sentinels eliminate all edge cases.

- **Node stores the key.** When evicting from the tail, you need the key to delete from the
  hash map. If the node does not store the key, you cannot do this in O(1).

- **`__slots__` matters.** For high-performance caches, `__slots__` on Node reduces memory
  usage by ~40% and speeds up attribute access.

- **`OrderedDict` in interviews vs production.** CPython's `collections.OrderedDict` is backed by
  a C hash map and doubly linked list (`move_to_end()` and `popitem(last=False)` are true O(1)),
  so it works great for production LRU caches. In interviews, clarify before using it -- the
  interviewer almost always wants to see the manual `Node` + sentinel DLL implementation.

- **dict is ordered in Python 3.7+** but does not have O(1) `move_to_end`. Do not confuse
  insertion order with access order.

---

## 10. Quick Reference

```
+-------------------+----------------+-------+--------+
| Operation         | Data Structure | Time  | Space  |
+-------------------+----------------+-------+--------+
| LRU get           | HashMap + DLL  | O(1)  | O(n)   |
| LRU put           | HashMap + DLL  | O(1)  | O(n)   |
| LRU evict         | DLL tail       | O(1)  |        |
| LFU get           | 2 HashMaps     | O(1)  | O(n)   |
| LFU put           | 2 HashMaps     | O(1)  | O(n)   |
| LFU evict         | min_freq map   | O(1)  |        |
| TTL cleanup lazy  | On access      | O(1)  |        |
| TTL cleanup eager | Background     | O(n)  |        |
+-------------------+----------------+-------+--------+

Key insight: HashMap gives O(1) lookup.
            DLL gives O(1) positional update.
            Together they give O(1) for everything.

Sentinel nodes: HEAD <-> [data nodes] <-> TAIL
  - Eliminates null checks in add/remove
  - HEAD.next = MRU, TAIL.prev = LRU
  - Empty cache: HEAD <-> TAIL
```
