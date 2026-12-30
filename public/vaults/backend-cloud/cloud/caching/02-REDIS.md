# Redis Deep Dive

Redis is the most popular in-memory data store, used as a cache, database, message broker, and more. It powers real-time features at Twitter, GitHub, Snapchat, and StackOverflow. As a backend engineer, Redis (or its Linux Foundation BSD-3 open-source fork **Valkey**, forked from Redis 7.2.4 in 2024 after Redis switched to RSALv2/SSPLv1 and adopted by AWS ElastiCache, GCP Memorystore, and Linux distros) is likely in every system you build.

---

## Table of Contents

1. [Data Structures](#data-structures)
2. [Persistence](#persistence)
3. [Redis Cluster](#redis-cluster)
4. [Redis Sentinel](#redis-sentinel)
5. [Pub/Sub](#pubsub)
6. [Lua Scripting](#lua-scripting)
7. [Pipelining](#pipelining)
8. [Memory Optimization](#memory-optimization)
9. [Common Patterns](#common-patterns)
10. [Common Interview Questions](#common-interview-questions)

---

## Data Structures

Redis is not just a key-value store -- it supports rich data structures.

| Type | Commands | Use Case |
| ---- | -------- | -------- |
| **String** | GET, SET, INCR, DECR, MGET | Cache, counters, simple values |
| **Hash** | HGET, HSET, HGETALL, HINCRBY | Objects (user profiles, settings) |
| **List** | LPUSH, RPUSH, LPOP, RPOP, LRANGE | Queues, recent items, timelines |
| **Set** | SADD, SREM, SMEMBERS, SINTER, SUNION | Tags, unique visitors, set operations |
| **Sorted Set** | ZADD, ZRANGE, ZREVRANGE, ZRANK, ZSCORE | Leaderboards, priority queues, rate limiting |
| **Stream** | XADD, XREAD, XREADGROUP, XACK | Event streaming, message queues |
| **HyperLogLog** | PFADD, PFCOUNT, PFMERGE | Approximate unique counting (12 KB per counter) |
| **Bitmap** | SETBIT, GETBIT, BITCOUNT, BITOP | Feature flags, daily active users |
| **Geo** | GEOADD, GEODIST, GEOSEARCH (replaces deprecated GEORADIUS) | Nearby radius/bounding-box search, location features |

### Sorted Set Examples

```redis
-- Leaderboard
ZADD leaderboard 1500 "alice"
ZADD leaderboard 2000 "bob"
ZADD leaderboard 1800 "carol"

ZREVRANGE leaderboard 0 2 WITHSCORES
-- 1) "bob" 2) "2000"  3) "carol" 4) "1800"  5) "alice" 6) "1500"

ZRANK leaderboard "carol"    -- 1 (0-indexed rank in ascending order)
ZREVRANK leaderboard "carol" -- 1 (rank in descending order)

-- Sliding window rate limiter
ZADD rate:user:123 <now_ms> <request_id>
ZREMRANGEBYSCORE rate:user:123 0 <now_ms - window_ms>
ZCARD rate:user:123
-- If count > limit -> reject
```

### HyperLogLog

```redis
-- Count unique visitors (approximate, 0.81% error, 12 KB per counter)
PFADD visitors:2024-01-15 "user-123"
PFADD visitors:2024-01-15 "user-456"
PFADD visitors:2024-01-15 "user-123"  -- duplicate, not counted

PFCOUNT visitors:2024-01-15  -- 2

-- Merge multiple days
PFMERGE visitors:week visitors:2024-01-15 visitors:2024-01-16 visitors:2024-01-17
PFCOUNT visitors:week  -- unique across all three days
```

---

## Persistence

### RDB (Snapshots)

```
Point-in-time snapshot written to disk periodically.

redis.conf:
  save 900 1      -- snapshot if 1+ key changed in 900 seconds
  save 300 10     -- snapshot if 10+ keys changed in 300 seconds
  save 60 10000   -- snapshot if 10000+ keys changed in 60 seconds
```

| Pros | Cons |
| ---- | ---- |
| Compact single file (good for backups) | Data loss between snapshots |
| Fast restart (load single file) | Fork can be slow on large datasets |
| Good for disaster recovery | Not suitable for minimal data loss |

### AOF (Append-Only File)

```
Logs every write operation. On restart, replays the log.

appendfsync always     -- fsync every write (safest, slowest)
appendfsync everysec   -- fsync every second (good balance)
appendfsync no         -- OS decides when to flush (fastest, riskiest)
```

| Pros | Cons |
| ---- | ---- |
| Minimal data loss (1 second with everysec) | Larger file than RDB |
| Append-only (no corruption risk) | Slower restart (replay all operations) |
| AOF rewrite compacts the file | Slightly slower writes |

### Best Practice: RDB + AOF

Use both: AOF for durability (minimal data loss), RDB for fast backups and disaster recovery.

---

## Redis Cluster

Horizontally scaled Redis with automatic sharding across multiple nodes.

```
+--Cluster------------------------------------------+
| Slot range: 0-16383                                |
|                                                     |
| Node A: slots 0-5460        (+ replica A')         |
| Node B: slots 5461-10922    (+ replica B')         |
| Node C: slots 10923-16383   (+ replica C')         |
+-----------------------------------------------------+

Key "user:123" -> CRC16("user:123") % 16384 = slot 7231 -> Node B
```

### Key Properties

| Property | Details |
| -------- | ------- |
| **Sharding** | 16,384 hash slots distributed across nodes |
| **Replication** | Each master has 1+ replicas for failover |
| **Failover** | Automatic (replica promoted if master fails) |
| **Multi-key ops** | Only if all keys in same slot (use hash tags: `{user}:123`) |
| **Min nodes** | 3 masters + 3 replicas = 6 nodes |

### Hash Tags

```redis
-- Force keys to same slot
SET {user:123}:profile "..."
SET {user:123}:settings "..."
-- Both map to slot for "user:123" -> same node
-- Now you can use MGET, transactions across these keys
```

### Resharding

```
Adding a node:
  1. Add Node D to cluster
  2. Migrate slots from A, B, C to D (online, no downtime)
  3. Clients automatically redirect (MOVED/ASK responses)
```

---

## Redis Sentinel

High availability for non-clustered Redis (single master + replicas).

```html preview title="Redis Sentinel"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Redis Sentinel</title>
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
      --motion-total: 1680ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Redis Sentinel</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 692" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-redis-0-0-title 02-redis-0-0-desc">
        <title id="02-redis-0-0-title">Redis Sentinel</title>
        <desc id="02-redis-0-0-desc">Architecture diagram for Redis Sentinel illustrating relationships across Sentinel 1, Sentinel 2, Sentinel 3, Redis Master (R/W) and 2 related components.</desc>
        <defs>
          <pattern id="02-redis-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-redis-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-redis-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-redis-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-redis-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-redis-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 201,112 V 124 Q 201,132 209,132 H 381 Q 389,132 389,140 V 304" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-redis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 236,112 V 140 Q 236,148 244,148 H 383 a 6,6 0 0,1 12,0 H 708 Q 716,148 716,156 V 380 Q 716,388 708,388 H 326 Q 318,388 318,396 V 544" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-redis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 271,112 V 156 Q 271,164 279,164 H 383 a 6,6 0 0,1 12,0 H 724 Q 732,164 732,172 V 396 Q 732,404 724,404 H 518 Q 510,404 510,412 V 544" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-redis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 401,112 V 172 Q 401,180 409,180 H 420 Q 428,180 428,188 V 304" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-redis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 436,112 V 188 Q 436,196 444,196 H 710 a 6,6 0 0,1 12,0 H 740 Q 748,196 748,204 V 412 Q 748,420 740,420 H 516 a 6,6 0 0,0 -12,0 H 354 Q 346,420 346,428 V 544" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-redis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 471,112 V 204 Q 471,212 479,212 H 710 a 6,6 0 0,1 12,0 H 726 a 6,6 0 0,1 12,0 H 756 Q 764,212 764,220 V 428 Q 764,436 756,436 H 546 Q 538,436 538,444 V 544" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-redis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 585,112 V 220 Q 585,228 577,228 H 475 Q 467,228 467,236 V 304" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-redis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 620,112 V 236 Q 620,244 628,244 H 710 a 6,6 0 0,1 12,0 H 726 a 6,6 0 0,1 12,0 H 742 a 6,6 0 0,1 12,0 H 772 Q 780,244 780,252 V 444 Q 780,452 772,452 H 544 a 6,6 0 0,0 -12,0 H 516 a 6,6 0 0,0 -12,0 H 382 Q 374,452 374,460 V 544" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-redis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 655,112 V 252 Q 655,260 663,260 H 710 a 6,6 0 0,1 12,0 H 726 a 6,6 0 0,1 12,0 H 742 a 6,6 0 0,1 12,0 H 758 a 6,6 0 0,1 12,0 H 788 Q 796,260 796,268 V 460 Q 796,468 788,468 H 574 Q 566,468 566,476 V 544" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-redis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 406,368 V 476 Q 406,484 398,484 H 380 a 6,6 0 0,0 -12,0 H 352 a 6,6 0 0,0 -12,0 H 324 a 6,6 0 0,0 -12,0 H 298 Q 290,484 290,492 V 544" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-redis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 458,368 V 492 Q 458,500 466,500 H 474 Q 482,500 482,508 V 544" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#02-redis-0-0-arrow)"/>
        <rect class="dd-mask" x="245" y="139" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="295" y="148" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MONITOR &amp; QUORU…</text>
        <rect class="dd-mask" x="426" y="129" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="476" y="138" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MONITOR &amp; QUORU…</text>
        <rect class="dd-mask" x="452" y="145" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="502" y="154" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MONITOR &amp; QUORU…</text>
        <rect class="dd-mask" x="436" y="236" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="486" y="245" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MONITOR &amp; QUORU…</text>
        <rect class="dd-mask" x="497" y="401" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="547" y="410" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MONITOR &amp; QUORU…</text>
        <rect class="dd-mask" x="568" y="193" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="618" y="202" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MONITOR &amp; QUORU…</text>
        <rect class="dd-mask" x="476" y="209" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="526" y="218" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MONITOR &amp; QUORU…</text>
        <rect class="dd-mask" x="527" y="433" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="577" y="442" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MONITOR &amp; QUORU…</text>
        <rect class="dd-mask" x="631" y="449" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="681" y="458" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MONITOR &amp; QUORU…</text>
        <rect class="dd-mask" x="414" y="420" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="464" y="429" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ASYNC REPLICATI…</text>
        <rect class="dd-mask" x="350" y="444" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="400" y="453" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ASYNC REPLICATI…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Sentinel 1, Sentinel 2, Sentinel 3">
          <rect class="dd-mask" x="160" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="160" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="168" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="182" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="236" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sentinel 1</text>
          <rect class="dd-mask" x="352" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="360" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="374" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="428" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sentinel 2</text>
          <rect class="dd-mask" x="544" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="544" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="552" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="566" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="620" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sentinel 3</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Redis Master (R/W)">
          <rect class="dd-mask" x="344" y="304" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="344" y="304" width="168" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="352" y="310" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="370" y="319" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="428" y="347" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Master (R/W)</text>
          <text class="dd-wm-accent" x="504" y="362" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Replica 1 (R/O), Replica 2 (R/O)">
          <rect class="dd-mask" x="256" y="544" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="256" y="544" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="264" y="550" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="278" y="559" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="332" y="587" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Replica 1 (R/O)</text>
          <rect class="dd-mask" x="448" y="544" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="448" y="544" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="456" y="550" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="470" y="559" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="524" y="587" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Replica 2 (R/O)</text>
        </g>
        <line class="dd-rule" x1="40" y1="640" x2="920" y2="640" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="656" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="668" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="676" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="668" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="676" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

### Sentinel vs Cluster

| Feature | Sentinel | Cluster |
| ------- | -------- | ------- |
| **Sharding** | No (single master) | Yes (hash slots) |
| **Scale** | Vertical only | Horizontal |
| **Max data** | Single node memory | Sum of all nodes |
| **Multi-key** | All keys on one node | Only within same hash slot |
| **Complexity** | Simpler | More complex |
| **Use when** | Data fits on one machine | Data exceeds one machine |

---

## Pub/Sub

```redis
-- Subscriber
SUBSCRIBE chat:room:123
-- Blocks, receives: { channel: "chat:room:123", message: "Hello!" }

-- Publisher
PUBLISH chat:room:123 "Hello!"
-- Returns: number of subscribers who received it

-- Pattern subscribe
PSUBSCRIBE chat:room:*
-- Receives messages from ALL chat rooms
```

**Limitation:** Fire-and-forget. If no subscriber is listening, the message is lost. No persistence, no replay. For persistent messaging, use Redis Streams.

---

## Lua Scripting

Execute atomic operations server-side.

```redis
-- Rate limiter (atomic check + increment)
EVAL "
  local current = redis.call('GET', KEYS[1])
  if current and tonumber(current) >= tonumber(ARGV[1]) then
    return 0  -- rate limited
  end
  redis.call('INCR', KEYS[1])
  if not current then
    redis.call('EXPIRE', KEYS[1], ARGV[2])
  end
  return 1  -- allowed
" 1 rate:user:123 100 60
-- Args: key, limit (100 requests), window (60 seconds)
```

**Why Lua?** All commands in a script execute atomically. No race conditions. The script runs on the Redis server, eliminating network round-trips for multi-step operations.

---

## Pipelining

Send multiple commands in one network round-trip.

```
Without pipelining:
  Client: SET key1 val1 -> Server: OK -> Client: SET key2 val2 -> Server: OK
  2 round-trips

With pipelining:
  Client: SET key1 val1, SET key2 val2, SET key3 val3 -> Server: OK, OK, OK
  1 round-trip (3x faster for network-bound operations)
```

---

## Memory Optimization

| Technique | How | Savings |
| --------- | --- | ------- |
| **Use hashes for small objects** | Store small objects as hash fields (`listpack` encoding in Redis 7+, replacing `ziplist` to eliminate O(N²) cascade updates) | 10x vs individual keys |
| **Short key names** | `u:123:p` instead of `user:123:profile` | Proportional to key length |
| **Integer values** | Redis stores small integers in shared pool | 8 bytes vs string overhead |
| **Expiration** | Set TTL on all cache keys | Prevents unbounded growth |
| **Compression** | Compress values before storing (gzip, snappy) | 50-90% for JSON/text |
| **maxmemory-policy** | Set eviction policy when memory limit reached | Prevents OOM |

---

## Common Patterns

### Distributed Locking: Single-Instance Mutex vs Redlock & Fencing Tokens

#### 1. Single-Instance Lock (Efficiency / Stampede Prevention)

Use a **unique random token per acquisition** (e.g., UUID) and an atomic Lua compare-and-delete so an expired holder never deletes another client's lock:

```redis
-- Acquire lock with unique random token (e.g., "c81d4e2e-bcf2-...")
SET lock:resource "c81d4e2e-bcf2-4b64-8812-9a1b2c3d4e5f" NX PX 30000
-- NX: only if not exists, PX: 30,000 ms TTL

-- Release lock (Lua compare-and-delete for atomicity)
EVAL "
  if redis.call('GET', KEYS[1]) == ARGV[1] then
    return redis.call('DEL', KEYS[1])
  end
  return 0
" 1 lock:resource "c81d4e2e-bcf2-4b64-8812-9a1b2c3d4e5f"
```

#### 2. Multi-Master Redlock vs Consensus + Fencing Tokens (Correctness)

- **Why single-instance fails failover safety:** Redis replication is asynchronous — if the primary crashes after `SET` before replicating to a replica, the promoted replica allows a second client to acquire the same lock.
- **Redlock:** Acquires the lock sequentially across $N = 2k + 1$ (typically 5) **independent** Redis masters (not cluster shards or replicas); the client holds the lock only if it wins a majority ($\ge 3$) in elapsed time strictly less than `TTL - clock_drift`.
- **Correctness caveat (Kleppmann critique):** Even with Redlock, a stop-the-world GC pause, process stall, or network delay can cause Client A's lease to expire while Client A still writes to a downstream resource concurrently with Client B. When **data correctness** depends on mutual exclusion, use a consensus system (etcd, ZooKeeper, Raft) that issues monotonically increasing **fencing tokens**, and have the storage server reject writes carrying `token < max_seen_token`.

### Session Store

```redis
SET session:abc123 '{"user_id": 1, "role": "admin"}' EX 3600
GET session:abc123
```

### Leaderboard

```redis
ZADD game:leaderboard 1500 "player-1"
ZINCRBY game:leaderboard 100 "player-1"  -- add 100 points
ZREVRANGE game:leaderboard 0 9 WITHSCORES  -- top 10
ZREVRANK game:leaderboard "player-1"  -- player's rank
```

---

## Common Interview Questions

1. **Why is Redis fast?** In-memory (no disk I/O for reads), single-threaded event loop (no context switching or locking), compact data structures (`listpack` in Redis 7+ replacing `ziplist`, `skiplist`, SDS), I/O multiplexing (`epoll`/`kqueue`).

2. **Redis is single-threaded. How does it handle concurrent requests?** Event-driven I/O multiplexing (epoll/kqueue). One thread processes commands sequentially, but I/O is non-blocking. Network I/O threads handle reading/writing (Redis 6+). CPU-bound operations are the bottleneck, not I/O.

3. **RDB vs AOF?** RDB: point-in-time snapshots, compact, fast recovery, data loss between snapshots. AOF: log every write, minimal data loss, larger file, slower recovery. Use both in production.

4. **How does Redis Cluster shard data?** 16,384 hash slots. CRC16(key) % 16384 = slot number. Each master owns a range of slots. Multi-key operations only work within the same slot (use hash tags `{tag}:key`).

5. **What is the thundering herd problem with Redis?** A hot key expires, many concurrent requests miss cache simultaneously, all hit DB. Solutions: mutex lock, early refresh, never-expire with background refresh.

6. **How would you implement a rate limiter with Redis?** Sorted set: add timestamped entries, remove entries outside window, count remaining. Or: simple counter with INCR and TTL. Or: Lua script for atomic check-and-increment.

7. **When would you use Memcached instead of Redis?** Pure key-value caching with high concurrency (Memcached is multi-threaded). When you don't need Redis data structures, persistence, or pub/sub. Memcached is simpler and uses less memory per key.
