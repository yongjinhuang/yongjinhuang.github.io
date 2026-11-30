# Caching Fundamentals

Understanding caching patterns, eviction policies, and failure modes is essential for system design interviews. This guide covers the theory behind caching before diving into specific technologies.

---

## Table of Contents

1. [Caching Patterns](#caching-patterns)
2. [Eviction Policies](#eviction-policies)
3. [Cache Failure Modes](#cache-failure-modes)
4. [Consistent Hashing](#consistent-hashing)
5. [Cache Invalidation](#cache-invalidation)
6. [Common Interview Questions](#common-interview-questions)

---

## Caching Patterns

### Cache-Aside (Lazy Loading)

The most common pattern. Application manages the cache directly.

```
Read:
  1. Check cache -> HIT? return cached value
  2. MISS? query database
  3. Store result in cache (with TTL)
  4. Return result

Write:
  1. Write to database
  2. Invalidate cache (delete key)
  -- Next read will populate cache from DB
```

```javascript
async function getUser(userId) {
  // 1. Check cache
  const cached = await redis.get(`user:${userId}`);
  if (cached) return JSON.parse(cached);

  // 2. Cache miss -> query DB
  const user = await db.query("SELECT * FROM users WHERE id = $1", [userId]);

  // 3. Populate cache
  await redis.set(`user:${userId}`, JSON.stringify(user), "EX", 3600);

  return user;
}
```

**Pros:** Simple, only caches what's needed, cache failures don't break reads.
**Cons:** Cache miss = slow (DB query), stale data possible, cold start problem.

### Read-Through

Cache itself fetches from the database on miss. Application only talks to cache.

```
Read:
  1. App requests from cache
  2. Cache HIT? return value
  3. Cache MISS? cache queries DB, stores result, returns to app
```

**Pros:** Simpler application code (cache handles fetching).
**Cons:** Cache must know how to query DB. Cache library/proxy dependent.

### Write-Through

Every write goes through the cache to the database.

```
Write:
  1. App writes to cache
  2. Cache synchronously writes to DB
  3. Confirm to app

Read:
  1. Always from cache (always up-to-date)
```

**Pros:** Cache always consistent with DB. No stale reads.
**Cons:** Write latency increased (cache + DB). Writes to rarely-read data waste cache space.

### Write-Behind (Write-Back)

Cache absorbs writes and asynchronously flushes to database.

```
Write:
  1. App writes to cache -> immediate ACK to app
  2. Cache buffers writes
  3. Async batch write to DB (e.g., every 5 seconds)

Read:
  1. Always from cache
```

**Pros:** Fastest writes. Batching reduces DB load. Absorbs write spikes.
**Cons:** Data loss risk (cache crash before flush). Complexity. Consistency issues.

### Write-Around

Writes go directly to DB, cache is not updated. Cache entries are invalidated or left to expire.

```
Write:
  1. App writes to DB
  2. Optionally invalidate cache

Read:
  1. Check cache -> MISS? -> fetch from DB -> populate cache
```

**Pros:** Write-once data doesn't pollute cache. Good for infrequently read data.
**Cons:** First read after write is always a miss.

---

## Eviction Policies

When cache is full, which entry to remove?

| Policy | How | Pros | Cons |
| ------ | --- | ---- | ---- |
| **LRU** (Least Recently Used) | Evict least recently accessed | Good general-purpose | Scan/flood resistance poor |
| **LFU** (Least Frequently Used) | Evict least frequently accessed | Keeps popular items | Slow to adapt to changing patterns |
| **FIFO** | Evict oldest entry | Simple | Ignores access patterns |
| **TTL** | Evict after time-to-live expires | Predictable freshness | Not space-aware |
| **Random** | Evict random entry | O(1), no tracking overhead | Unpredictable |
| **W-TinyLFU** (Caffeine) | Window + frequency + recency | Near-optimal hit rate | Complex implementation |

### Redis Eviction Policies

```
maxmemory-policy:
  noeviction       -- Return error on writes when full
  allkeys-lru      -- Evict any key, LRU (most common)
  allkeys-lfu      -- Evict any key, LFU
  allkeys-random   -- Evict any key, random
  volatile-lru     -- Evict only keys with TTL, LRU
  volatile-lfu     -- Evict only keys with TTL, LFU
  volatile-ttl     -- Evict keys with nearest TTL expiry
  volatile-random  -- Evict random key with TTL
```

---

## Cache Failure Modes

### Cache Stampede (Thundering Herd)

```
Scenario: Popular cache key expires
  -> 1000 concurrent requests all get cache MISS
  -> 1000 identical DB queries simultaneously
  -> Database overloaded

Solutions:
  1. Mutex/lock: First request acquires lock, others wait
  2. Early expiration: Refresh before TTL expires (stale-while-revalidate)
  3. Background refresh: Async job refreshes cache before expiry
```

```javascript
import crypto from "node:crypto";

const UNLOCK_LUA = `
  if redis.call("get", KEYS[1]) == ARGV[1] then
    return redis.call("del", KEYS[1])
  end
  return 0
`;

// Mutex solution with unique owner token, Lua compare-and-delete, and bounded jittered retries
async function getWithMutex(key, maxRetries = 20) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const cached = await redis.get(key);
    if (cached) return JSON.parse(cached);

    const lockKey = `lock:${key}`;
    const token = crypto.randomUUID();
    const locked = await redis.set(lockKey, token, "NX", "PX", 10_000);

    if (locked) {
      try {
        // Double-check cache after acquiring lock
        const rechecked = await redis.get(key);
        if (rechecked) return JSON.parse(rechecked);

        const data = await db.query(/* ... */);
        await redis.set(key, JSON.stringify(data), "EX", 3600);
        return data;
      } finally {
        await redis.eval(UNLOCK_LUA, 1, lockKey, token);
      }
    }

    // Bounded wait with random jitter (35-75ms) to prevent synchronized retry waves
    await sleep(35 + Math.floor(Math.random() * 40));
  }

  throw new Error(`Timed out waiting for cache mutex on ${key}`);
}
```

### Cache Penetration

```
Scenario: Requests for keys that DON'T EXIST in DB
  -> Every request is a cache miss (key never gets cached)
  -> All requests hit DB

Solutions:
  1. Cache null values: cache "key: null" with short TTL
  2. Bloom filter: Check bloom filter before DB (filter says "definitely not in DB")
```

### Cache Breakdown

```
Scenario: A single hot key expires
  -> All traffic for that key hits DB simultaneously
  -> Similar to stampede but for one specific key

Solutions:
  1. Never expire hot keys (refresh in background)
  2. Mutex (same as stampede solution)
```

### Cache Avalanche

```
Scenario: Many cache keys expire at the same time
  -> Massive cache miss storm
  -> Database overwhelmed

Solutions:
  1. Jitter: Add random offset to TTL (TTL + random(0, 300))
  2. Staggered expiration: Different TTLs for different key types
  3. Circuit breaker: Stop DB queries when error rate is high
```

---

## Consistent Hashing

Distributing cache keys across multiple cache nodes.

### Problem with Simple Hashing

```
hash(key) % N = node

With 3 nodes: hash("user:123") % 3 = node 1
Add a 4th node: hash("user:123") % 4 = node 0  (DIFFERENT!)

Adding or removing a node remaps almost ALL keys -> massive cache miss storm
```

### Consistent Hashing Solution

```
Hash ring: 0 to 2^32

     Node A (position 100)
    /
   0 -------- 2^32
    \
     Node B (position 200)
      \
       Node C (position 300)

Key "user:123" hashes to position 150 -> assigned to next node clockwise (Node B)

Add Node D at position 250:
  - Only keys between 200-250 move (from Node C to Node D)
  - ~1/N of keys remapped (not all of them)
```

### Virtual Nodes

```
Problem: 3 physical nodes may not distribute evenly on the ring

Solution: Each physical node gets 100-200 virtual positions on the ring
  Node A: positions [100, 500, 900, 1300, ...]
  Node B: positions [200, 600, 1000, 1400, ...]
  Node C: positions [300, 700, 1100, 1500, ...]

Result: Much more even distribution
```

### Interactive Consistent Hash Ring & Virtual Nodes Lab

Add or kill physical cache nodes and sweep virtual node counts (`1` to `128` vnodes/node) across `240` hashed keys to compare consistent-ring key remapping (`~1/N`) against modular `hash(key) % N` (`~(N-1)/N`) and observe load-balance skew collapse.

```html preview title="Consistent Hash Ring vs Modular Hashing & Virtual Nodes Lab"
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
  .grp { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
  .lbl { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); }
  button {
    font: inherit; font-size: 11.5px; font-weight: 600; padding: 4px 9px;
    border-radius: 6px; cursor: pointer; border: 1px solid var(--border);
    background: var(--panel-alt); color: var(--ink);
  }
  button:hover:not(:disabled) { border-color: var(--accent); }
  button:disabled { opacity: 0.45; cursor: not-allowed; }
  button.active { background: var(--accent); color: #fff; border-color: var(--accent); }
  .grid {
    display: grid; gap: 10px;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  }
  @media (min-width: 720px) {
    .grid { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1.25fr); }
  }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px;
  }
  .kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  .kpi {
    background: var(--panel-alt); border: 1px solid var(--border); border-radius: 8px; padding: 6px 8px;
  }
  .kpi-t { font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
  .kpi-v {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13.5px; font-weight: 700; font-variant-numeric: tabular-nums; margin-top: 2px;
  }
  .bars { display: flex; flex-direction: column; gap: 5px; }
  .bar-row {
    display: grid; grid-template-columns: 62px 1fr 78px; gap: 7px; align-items: center;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; font-variant-numeric: tabular-nums;
  }
  .bar-track {
    height: 12px; background: var(--panel-alt); border: 1px solid var(--border);
    border-radius: 999px; overflow: hidden; position: relative;
  }
  .bar-fill { height: 100%; border-radius: 999px; transition: width 0.2s ease; }
  .note {
    background: var(--panel-alt); border: 1px solid var(--border); border-radius: 8px;
    padding: 7px 9px; font-size: 11.5px; color: var(--muted); margin-top: auto;
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="toolbar">
    <div class="grp">
      <span class="lbl">Cluster Topology:</span>
      <button type="button" id="add-node">+ Add Node</button>
      <button type="button" id="kill-node">&minus; Kill Node</button>
    </div>
    <div class="grp" role="group" aria-label="Virtual nodes per physical node">
      <span class="lbl">VNodes / Node:</span>
      <button type="button" data-vn="1">1 (Raw)</button>
      <button type="button" data-vn="4">4</button>
      <button type="button" data-vn="16">16</button>
      <button type="button" data-vn="64" class="active">64</button>
      <button type="button" data-vn="128">128</button>
    </div>
  </div>

  <div class="grid">
    <div class="card" style="align-items:center;justify-content:center">
      <svg id="ring-svg" viewBox="0 0 320 272" width="100%" height="auto" role="img" aria-label="Consistent hash ring [0, 2^32) with virtual nodes and 240 keys"></svg>
    </div>

    <div class="card">
      <div class="kpis">
        <div class="kpi">
          <div class="kpi-t">Ring Remapped</div>
          <div class="kpi-v" id="kpi-ring" style="color:var(--good)">—</div>
        </div>
        <div class="kpi">
          <div class="kpi-t">hash(k) % N Moved</div>
          <div class="kpi-v" id="kpi-mod" style="color:var(--bad)">—</div>
        </div>
        <div class="kpi">
          <div class="kpi-t">Load StdDev</div>
          <div class="kpi-v" id="kpi-skew">0.0%</div>
        </div>
      </div>

      <div class="lbl">Per-Node Key Share (240 Keys vs Ideal 1/N):</div>
      <div class="bars" id="node-bars"></div>
      <div class="note" id="ring-note"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var PALETTE = ['#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0891b2', '#db2777'];
  var NAMES = ['Node-A', 'Node-B', 'Node-C', 'Node-D', 'Node-E', 'Node-F', 'Node-G'];
  var KEY_COUNT = 240;

  function fnv1a(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  var keys = [];
  for (var i = 1; i <= KEY_COUNT; i++) {
    keys.push({ id: 'user:' + i, h: fnv1a('cache-key:user:' + i) });
  }

  var state = { n: 3, prevN: 4, vnodes: 64, lastAction: 'Baseline: 4 -> 3 nodes compared' };

  function buildRing(n, vnodes) {
    var pts = [];
    for (var ni = 0; ni < n; ni++) {
      for (var v = 0; v < vnodes; v++) {
        pts.push({ node: ni, pos: fnv1a(NAMES[ni] + '#vn' + v) });
      }
    }
    pts.sort(function(a, b) { return a.pos - b.pos; });
    return pts;
  }

  function ownerOnRing(ring, h) {
    var lo = 0, hi = ring.length - 1, ans = 0;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (ring[mid].pos >= h) { ans = mid; hi = mid - 1; }
      else { lo = mid + 1; }
    }
    return ring[ans].node;
  }

  document.getElementById('add-node').addEventListener('click', function() {
    if (state.n < 7) {
      state.prevN = state.n;
      state.n += 1;
      state.lastAction = 'Scaled OUT ' + state.prevN + ' -> ' + state.n + ' nodes (ideal move ~1/' + state.n + ' = ' + (100 / state.n).toFixed(1) + '%)';
      render();
    }
  });

  document.getElementById('kill-node').addEventListener('click', function() {
    if (state.n > 2) {
      state.prevN = state.n;
      state.n -= 1;
      state.lastAction = 'Killed ' + NAMES[state.n] + ' (' + state.prevN + ' -> ' + state.n + ' nodes; only its keys moved clockwise!)';
      render();
    }
  });

  document.querySelectorAll('[data-vn]').forEach(function(btn) {
    btn.addEventListener('click', function() {
      state.vnodes = Number(btn.getAttribute('data-vn'));
      document.querySelectorAll('[data-vn]').forEach(function(b) { b.classList.toggle('active', b === btn); });
      render();
    });
  });

  function render() {
    document.getElementById('add-node').disabled = state.n >= 7;
    document.getElementById('kill-node').disabled = state.n <= 2;

    var curRing = buildRing(state.n, state.vnodes);
    var prevRing = buildRing(state.prevN, state.vnodes);

    var counts = new Array(state.n).fill(0);
    var ringMoved = 0, modMoved = 0;
    var keyStates = [];

    for (var i = 0; i < KEY_COUNT; i++) {
      var k = keys[i];
      var oNow = ownerOnRing(curRing, k.h);
      var oPrev = ownerOnRing(prevRing, k.h);
      counts[oNow] += 1;
      var moved = oNow !== oPrev;
      if (moved) ringMoved += 1;
      if ((k.h % state.n) !== (k.h % state.prevN)) modMoved += 1;
      keyStates.push({ h: k.h, owner: oNow, moved: moved });
    }

    var idealPct = 100 / state.n;
    var sumSq = 0;
    for (var j = 0; j < state.n; j++) {
      var diff = (counts[j] / KEY_COUNT) * 100 - idealPct;
      sumSq += diff * diff;
    }
    var stdDev = Math.sqrt(sumSq / state.n);

    document.getElementById('kpi-ring').textContent = ((ringMoved / KEY_COUNT) * 100).toFixed(1) + '% (' + ringMoved + ')';
    document.getElementById('kpi-mod').textContent = ((modMoved / KEY_COUNT) * 100).toFixed(1) + '% (' + modMoved + ')';
    var skewEl = document.getElementById('kpi-skew');
    skewEl.textContent = stdDev.toFixed(1) + '%';
    skewEl.style.color = stdDev > 10 ? 'var(--warn)' : 'var(--good)';

    document.getElementById('node-bars').innerHTML = counts.map(function(c, idx) {
      var pct = (c / KEY_COUNT) * 100;
      return '<div class="bar-row">' +
        '<span style="font-weight:700;color:' + PALETTE[idx] + '">' + NAMES[idx] + '</span>' +
        '<div class="bar-track"><div class="bar-fill" style="width:' + Math.min(100, pct) + '%;background:' + PALETTE[idx] + '"></div></div>' +
        '<span style="text-align:right">' + c + ' (' + pct.toFixed(1) + '%)</span>' +
      '</div>';
    }).join('');

    document.getElementById('ring-note').innerHTML = '<b>' + state.lastAction + '</b> — With <b>' + state.vnodes + ' vnode' + (state.vnodes > 1 ? 's' : '') + '/node</b> (' + (state.n * state.vnodes) + ' ring tokens), ideal load is <b>' + idealPct.toFixed(1) + '%</b> per node.';

    // Render SVG Ring
    var cx = 160, cy = 136, R = 96;
    var svg = '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="var(--border)" stroke-width="10" opacity="0.45"/>';

    // Sampled key dots on outer rim (show 80 evenly strided keys for crisp clarity)
    for (var ki = 0; ki < KEY_COUNT; ki += 3) {
      var ks = keyStates[ki];
      var ang = (ks.h / 4294967296) * Math.PI * 2 - Math.PI / 2;
      var kx = cx + (R + 14) * Math.cos(ang);
      var ky = cy + (R + 14) * Math.sin(ang);
      svg += '<circle cx="' + kx.toFixed(1) + '" cy="' + ky.toFixed(1) + '" r="' + (ks.moved ? '3.1' : '2') + '" fill="' + (ks.moved ? 'var(--warn)' : PALETTE[ks.owner]) + '" opacity="' + (ks.moved ? '1' : '0.65') + '"/>';
    }

    // Virtual node ticks on ring (cap visual ticks at 140 for crisp SVG)
    var step = Math.max(1, Math.ceil(curRing.length / 140));
    for (var ti = 0; ti < curRing.length; ti += step) {
      var pt = curRing[ti];
      var a = (pt.pos / 4294967296) * Math.PI * 2 - Math.PI / 2;
      var r1 = state.vnodes === 1 ? R - 9 : R - 6;
      var r2 = state.vnodes === 1 ? R + 9 : R + 6;
      svg += '<line x1="' + (cx + r1 * Math.cos(a)).toFixed(1) + '" y1="' + (cy + r1 * Math.sin(a)).toFixed(1) + '" x2="' + (cx + r2 * Math.cos(a)).toFixed(1) + '" y2="' + (cy + r2 * Math.sin(a)).toFixed(1) + '" stroke="' + PALETTE[pt.node] + '" stroke-width="' + (state.vnodes <= 4 ? '3.2' : '2') + '" stroke-linecap="round"/>';
    }

    svg += '<text x="' + cx + '" y="16" text-anchor="middle" font-size="9.5" font-family="ui-monospace, monospace" fill="var(--muted)">0 / 2^32 Ring</text>' +
      '<text x="' + cx + '" y="' + (cy - 10) + '" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">' + state.n + ' Nodes</text>' +
      '<text x="' + cx + '" y="' + (cy + 8) + '" text-anchor="middle" font-size="10.5" font-family="ui-monospace, monospace" fill="var(--muted)">' + (state.n * state.vnodes) + ' tokens</text>' +
      '<text x="' + cx + '" y="' + (cy + 24) + '" text-anchor="middle" font-size="9.5" fill="var(--warn)">&#9679; moved keys: ' + ringMoved + '/' + KEY_COUNT + '</text>';

    document.getElementById('ring-svg').innerHTML = svg;
  }

  render();
})();
</script>
</body>
</html>
```

---

## Cache Invalidation

> "There are only two hard things in Computer Science: cache invalidation and naming things." -- Phil Karlton

### Strategies

| Strategy | How | Consistency | Complexity |
| -------- | --- | ----------- | ---------- |
| **TTL-based** | Set expiration time | Eventual (stale until TTL) | Simple |
| **Event-based** | Invalidate on write event | Near real-time | Moderate |
| **Write-through** | Update cache on every write | Strong | Moderate |
| **Version-based** | Include version in cache key | Strong for reads | Simple |

### Event-Based Invalidation

```
Service A writes to DB
  -> DB CDC (Debezium) -> Kafka -> Cache Invalidation Service -> redis.del(key)

Or:
Service A writes to DB
  -> Service A publishes event -> Cache subscriber -> redis.del(key)
```

### Version-Based Cache Keys

```
Instead of: cache.get("user:123")
Use:        cache.get("user:123:v5")

When user is updated, increment version in DB:
  user.cache_version = 6
  New reads: cache.get("user:123:v6") -> miss -> populate

Old versions expire naturally via TTL.
No explicit invalidation needed.
```

---

## Common Interview Questions

1. **Explain cache-aside pattern.** Application checks cache first. On miss, queries DB, stores result in cache. On write, updates DB and invalidates cache. Most common pattern because it's simple and the cache only stores actively used data.

2. **How do you handle cache stampede?** Use a mutex/lock so only one request fetches from DB on cache miss. Others wait for the lock holder to populate cache. Alternative: proactively refresh cache before TTL expires.

3. **What is cache penetration and how do you prevent it?** Queries for non-existent data bypass cache every time. Solutions: cache null results with short TTL, use a bloom filter to reject queries for non-existent keys before hitting DB.

4. **How do you choose between LRU and LFU?** LRU is better for workloads with temporal locality (recent = likely accessed again). LFU is better when some items are consistently popular regardless of recency. W-TinyLFU (Caffeine) combines both.

5. **Explain consistent hashing.** Maps cache nodes and keys to a hash ring. Each key is assigned to the next node clockwise. Adding/removing a node only remaps ~1/N of keys (vs all keys with modular hashing). Virtual nodes ensure even distribution.

6. **How do you invalidate cache when data changes?** Options: TTL-based (simple, stale data possible), event-based (CDC or application events invalidate specific keys), write-through (cache always updated on write), version-based keys (new version = new key).

7. **What is cache avalanche?** Many keys expire simultaneously, causing a flood of DB queries. Prevent with: TTL jitter (random offset), staggered expiration, circuit breakers, or never-expire + background refresh for hot keys.
