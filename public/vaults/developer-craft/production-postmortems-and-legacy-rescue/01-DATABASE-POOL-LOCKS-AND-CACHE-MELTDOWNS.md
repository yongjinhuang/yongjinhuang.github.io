# Database Connection Pools, Lock Storms & Cache Stampedes

Data-tier outages rarely begin with a hardware crash. They begin as a $4\text{ ms}$ tail-latency ripple—a sluggish third-party webhook called inside an open transaction, a "trivial" `ALTER TABLE` queued behind a BI report, an unmonitored replication slot pinning the MVCC horizon, or a single hot Redis key expiring at peak traffic—and escalate into fleet-wide brownout in under ninety seconds via **positive feedback loops**.

Every stateful meltdown obeys the same structural pathology: bounded concurrency slots saturate, queues grow super-linearly, timeouts trigger client retries, and retry amplification multiplies arrival rate $\lambda$ at the exact moment service time $W$ is worst:

$$
\lambda_{\text{eff}} = \lambda_0 \sum_{k=0}^{R} p_{\text{timeout}}^{k} = \lambda_0 \cdot \frac{1 - p_{\text{timeout}}^{R+1}}{1 - p_{\text{timeout}}}, \qquad L = \lambda_{\text{eff}} \cdot W(L)
$$

Because service time $W(L)$ itself rises with concurrency $L$ under lock contention and context-switching overhead, the system crosses a bifurcation point and enters **metastable failure** (亚稳态故障)—remaining completely wedged even *after* the original trigger is removed, until load is actively shed and queues are drained.

This runbook pairs symptom-first production forensics with exact diagnostic SQL, `redis-cli` commands, PgBouncer controls, and Go guardrails for the five data-tier failure modes that page Staff engineers at 03:00.

---

## Minute-1 Stop-the-Bleeding Triage

When p99 latency spikes $20\times$ and error budgets evaporate in real time, **do not start by reading application logs or guessing root causes**. Execute this five-step triage sequence in under 120 seconds to classify the bottleneck and arrest the cascade before performing forensics.

<doc-steps>
<doc-step title="Step 1: Fingerprint the Saturation Layer (30 Seconds)">

Check three telemetry signals simultaneously:
- **PostgreSQL Active Sessions & Wait Events**: Are backends piled up on `Lock` (relation/tuple locks), `LWLock` (internal engine contention / too many connections), `IO` (disk/bloat saturation), or `Client:ClientRead` (`idle in transaction`)?
- **Pooler Queue Depth**: On PgBouncer (`SHOW POOLS;`), is `cl_waiting > 0` while `sv_active == default_pool_size`? If yes, connections are pinned by slow queries or unclosed transactions.
- **Redis Event Loop Latency**: Run `redis-cli --latency-history -i 1`. If single-ping RTT exceeds $10\text{ ms}$ while CPU is at 100% on one core (or spiking during `fork`), Redis is stalled and upstream services are falling through to PostgreSQL.

</doc-step>
<doc-step title="Step 2: Identify & Sever PostgreSQL Root Blockers">

Never kill victims indiscriminately—a single root PID often holds 400 sessions hostage. Run the blocking-tree query (Section 2) first, then terminate **only** the root blocker or runaway DDL:

```sql
-- Gentle cancel first (sends SIGINT; rolls back active query without dropping TCP socket)
SELECT pg_cancel_backend(pid)
FROM pg_stat_activity
WHERE pid = 48291;

-- Force terminate if stuck in 'idle in transaction' or uninterruptible wait (sends SIGTERM)
SELECT pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE backend_type = 'client backend'
  AND pid <> pg_backend_pid()
  AND state = 'idle in transaction'
  AND state_change < now() - interval '60 seconds'
  AND application_name NOT IN ('pg_basebackup', 'walreceiver');
```

</doc-step>
<doc-step title="Step 3: Arrest Redis Main-Thread Stalls">

If Redis is frozen behind a runaway Lua script or `KEYS *` scan:

```bash
# 1. Inspect currently blocking command or Lua script
redis-cli SLOWLOG GET 10
redis-cli CLIENT LIST | grep -E 'cmd=(keys|eval|evalsha|fcall|hgetall|smembers|del|flush)'

# 2. Abort a read-only runaway Lua script immediately
redis-cli SCRIPT KILL

# 3. Disconnect an abusive client issuing KEYS * or huge multi-bulk commands
redis-cli CLIENT KILL ID <client_id>
```

</doc-step>
<doc-step title="Step 4: Shed Load & Break the Retry Loop">

A metastable failure will immediately re-saturate after Step 2 unless you break retry amplification:
- **Disable non-essential retries** or drop retry budgets to `0` at the edge / service mesh (Envoy `retry_budget`).
- **Flip graceful-degradation feature flags** (serve stale cache, disable secondary recommendations, pause background workers/cron backfills).
- **Freeze Horizontal Pod Autoscaling (HPA)** if pods are spinning up and opening fresh connection pools against an already thrashing database.

</doc-step>
<doc-step title="Step 5: Snapshot Forensics Before Cleaning Up">

Before restarting anything, dump `pg_stat_activity`, `pg_locks`, `pg_stat_statements` top-20, PgBouncer `SHOW POOLS`, and Redis `INFO ALL` + `LATENCY DOCTOR` to an incident scratch file. Restarting a node destroys the exact wait-event histogram needed to prevent recurrence.

</doc-step>
</doc-steps>

---

## 1. Connection Pool Saturation & Thread-Starvation Cascades

### The Production War Story

A checkout API runs 20 Kubernetes pods, each configured with HikariCP `maximumPoolSize = 30` (600 connections total) connecting directly to a 32-vCPU PostgreSQL 16 primary with `max_connections = 3000`. Normal query latency is $3\text{ ms}$; the pool cruises at 8% utilization.

At 14:12 UTC, an external fraud-scoring HTTP API degrades from $18\text{ ms}$ to $2{,}200\text{ ms}$. Unfortunately, a legacy service method opens a `@Transactional` database block *before* calling the fraud API. Each checkout thread now holds a borrowed database connection idle (`idle in transaction`) for $2.2\text{ s}$ instead of $15\text{ ms}$.

Within 4 seconds, all 30 connections per pod are occupied. Incoming HTTP threads block in HikariCP's `connectionTimeout = 30000ms` queue. Pod CPU drops (threads are sleeping on locks), while latency-based HPA triggers a scale-out from 20 pods to 80 pods—spawning **2,400 active PostgreSQL backend processes**. PostgreSQL's CPU hits 100% in kernel space (`%sys` > 65%), query time jumps from $3\text{ ms}$ to $450\text{ ms}$, and **every unrelated service sharing the primary collapses**.

### Why Raising `max_connections` Makes PostgreSQL Slower

By **Little's Law**, the average number of concurrent in-flight connections required to sustain throughput $\lambda$ at mean connection hold time $W$ is:

$$
L = \lambda \cdot W
$$

At $\lambda = 5{,}000\text{ tx/s}$ and $W = 4\text{ ms}$, you only need $L = 20$ active connections. When $W$ inflates $100\times$ to $400\text{ ms}$, demand explodes to $L = 2{,}000$. The instinctive on-call reflex—"bump `max_connections` from 500 to 3,000!"—catastrophically worsens throughput because PostgreSQL uses a **process-per-connection architecture** governed by Neil Gunther's **Universal Scalability Law (USL)**:

$$
C(N) = \frac{N}{1 + \alpha(N - 1) + \beta N(N - 1)}
$$

- **Contention ($\alpha > 0$)**: Serialized access to shared structures (`WALInsertLock`, buffer mapping partitions, lock manager hash partitions).
- **Coherency ($\beta > 0$)**: Retrograde scaling where adding processes *reduces* aggregate throughput. Every PostgreSQL backend allocates $\sim 5\text{--}10\text{ MB}$ of private RSS (catalog caches, `work_mem`, relcache) and registers a `PGPROC` slot in shared memory. Taking an MVCC snapshot scans the `ProcArray` under `LWLock:ProcArray`—costing $O(N)$ per transaction start—while hundreds of runnable OS processes fighting over 32 cores trigger relentless L1/L2 cache-line bouncing, NUMA remote-memory stalls, and TLB shootdowns.

```html preview title="Why Raising maxconnections Makes PostgreSQL Slower"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Why Raising maxconnections Makes PostgreSQL Slower</title>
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
      --motion-total: 3360ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Developer Craft</p>
    <h1>Why Raising maxconnections Makes PostgreSQL Slower</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 940" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-database-pool-locks-and-cache-mel-0-title 01-database-pool-locks-and-cache-mel-0-desc">
        <title id="01-database-pool-locks-and-cache-mel-0-title">Why Raising maxconnections Makes PostgreSQL Slower</title>
        <desc id="01-database-pool-locks-and-cache-mel-0-desc">Architecture diagram for Why Raising maxconnections Makes PostgreSQL Slower illustrating relationships across External HTTP Slowdown (20ms -&gt; 2200ms) Inside Open DB Tx, App Pool Exhaustion (HikariCP / pgxpool Wait Queue </desc>
        <defs>
          <pattern id="01-database-pool-locks-and-cache-mel-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-database-pool-locks-and-cache-mel-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-database-pool-locks-and-cache-mel-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-database-pool-locks-and-cache-mel-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-database-pool-locks-and-cache-mel-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-database-pool-locks-and-cache-mel-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 500,116 V 128 Q 500,136 508,136 H 551 Q 559,136 559,144 V 212" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-database-pool-locks-and-cache-mel-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 463,280 V 292 Q 463,300 455,300 H 409 Q 401,300 401,308 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-0-arrow)"/>
        <path class="dd-line-muted" d="M 537,280 V 308 Q 537,316 545,316 H 624 Q 632,316 632,324 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-0-arrow)"/>
        <path class="dd-line-muted" d="M 636,444 V 456 Q 636,464 628,464 H 504 Q 496,464 496,472 V 508" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-0-arrow)"/>
        <path class="dd-line-muted" d="M 508,576 V 588 Q 508,596 500,596 H 500 Q 492,596 492,604 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-0-arrow)"/>
        <path class="dd-line-muted" d="M 512,708 V 720 Q 512,728 520,728 H 526 Q 534,728 534,736 V 788" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-0-arrow)"/>
        <path class="dd-line-muted" d="M 466,788 V 752 Q 466,744 458,744 H 236 Q 228,744 228,736 V 160 Q 228,152 236,152 H 441 Q 449,152 449,160 V 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-0-arrow)"/>
        <path class="dd-line-muted" d="M 327,376 V 340 Q 327,332 319,332 H 220 Q 212,332 212,324 V 176 Q 212,168 220,168 H 222 a 6,6 0 0,1 12,0 H 443 a 6,6 0 0,1 12,0 H 496 Q 504,168 504,176 V 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 500,116 V 128 Q 500,136 508,136 H 551 Q 559,136 559,144 V 212"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: External HTTP Slowdown (20ms -&gt; 2200ms) Inside Open DB Tx">
          <rect class="dd-mask" x="384" y="48" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="384" y="48" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="392" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="406" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="500" y="86" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">External HTTP Slowdown (20ms</text>
          <text class="dd-txt-ink" x="500" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">-&gt; 2200ms) Inside Open DB Tx</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: App Pool Exhaustion (HikariCP / pgxpool Wait Qu…">
          <rect class="dd-mask" x="384" y="212" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="212" width="232" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="218" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="410" y="227" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="500" y="250" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">App Pool Exhaustion</text>
          <text class="dd-txt-ink" x="500" y="265" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(HikariCP / pgxpool Wait Qu…</text>
          <text class="dd-wm-accent" x="608" y="274" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Request Timeouts &amp; Client Retries (Retry Amplificatio…, Autoscaler Scal">
          <rect class="dd-mask" x="248" y="376" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="248" y="376" width="232" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="256" y="382" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="272" y="391" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="364" y="414" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Request Timeouts &amp; Client</text>
          <text class="dd-txt-ink" x="364" y="429" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Retries (Retry Amplificatio…</text>
          <rect class="dd-mask" x="520" y="376" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="520" y="376" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="528" y="382" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="542" y="391" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="632" y="414" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Autoscaler Scales Pods (20</text>
          <text class="dd-txt-ink" x="632" y="429" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">-&gt; 80 Pods)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Raw Postgres Backends Spike (600 -&gt; 2400 Processes)">
          <rect class="dd-mask" x="384" y="508" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="384" y="508" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="392" y="514" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="406" y="523" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="500" y="546" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Raw Postgres Backends Spike</text>
          <text class="dd-txt-ink" x="500" y="561" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(600 -&gt; 2400 Processes)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: LWLock:ProcArray &amp; OS Scheduler Thrash (%sys &gt; 65…">
          <rect class="dd-mask" x="384" y="640" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="640" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="646" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="406" y="655" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="500" y="678" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LWLock:ProcArray &amp; OS</text>
          <text class="dd-txt-ink" x="500" y="693" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scheduler Thrash (%sys &gt; 65…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: All Unrelated SQL Latency Explodes (3ms -&gt; 450ms)">
          <rect class="dd-mask" x="392" y="788" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="788" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="794" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="414" y="803" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="500" y="826" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">All Unrelated SQL Latency</text>
          <text class="dd-txt-ink" x="500" y="841" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Explodes (3ms -&gt; 450ms)</text>
        </g>
        <line class="dd-rule" x1="40" y1="888" x2="920" y2="888" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="904" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="916" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="924" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="916" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="924" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-input" x="270" y="916" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="924" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="380" y="916" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="400" y="924" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>6</span> of 6</span>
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

> [!IMPORTANT]
> **The Golden Pool Sizing Heuristic**: A PostgreSQL server achieves peak throughput when the number of **actively executing** backends is roughly $(2 \times \text{vCPU}_{\text{core}}) + \text{effective\_spindle\_count}$—typically **$64\text{--}150$ active server connections** even on a 64-vCPU NVMe host. If your fleet has 200 application pods, never give each pod 20 direct Postgres connections ($4{,}000$ backends). Place **PgBouncer** in `transaction` pooling mode in front of PostgreSQL to multiplex $5{,}000$ lightweight client connections onto $80$ warm server backends.

### PgBouncer Pooling Modes & The Prepared Statement Footgun

<doc-tabs>
<doc-tab title="Pool Mode Comparison">

| Mode | Server Connection Released | Multiplexing Ratio | Incompatible PostgreSQL Features | Recommended Use |
| :--- | :--- | :---: | :--- | :--- |
| **Session** | Only on client disconnect | $1:1$ (zero multiplexing) | None | Legacy apps needing `LISTEN/NOTIFY`, temp tables, session variables |
| **Transaction** | Immediately upon `COMMIT`/`ROLLBACK` | $10:1$ to $50:1$ | Session-level `SET`, `LISTEN/NOTIFY`, `CREATE TEMP TABLE`, session advisory locks (`pg_advisory_lock`), unnamed/unmanaged `PREPARE` (pre-1.21) | **Default for 95% of OLTP microservices** |
| **Statement** | After every single SQL statement | $100:1+$ | Multi-statement transactions (`BEGIN ... COMMIT`) | Read-only autocommit analytics proxies only |

</doc-tab>
<doc-tab title="The Prepared Statement Pitfall">

In `pool_mode = transaction`, Transaction 1 from Client A runs `PARSE` (`stmt_1`) on Server Backend #4. After `COMMIT`, Backend #4 is handed to Client B, while Client A's Transaction 2 lands on Backend #7. When Client A sends `EXECUTE stmt_1`, Backend #7 crashes with:

```text
ERROR: prepared statement "stmtcache_9f8a1c" does not exist (SQLSTATE 26000)
```

Or conversely, when Client B tries to create `stmt_1` on Backend #4:

```text
ERROR: prepared statement "stmt_1" already exists (SQLSTATE 42P05)
```

**Two Clean Fixes**:
1. **PgBouncer $\ge 1.21.0$ Protocol-Level Support**: Set `max_prepared_statements = 200` in `pgbouncer.ini`. PgBouncer tracks client-side statement names and transparently rewrites/re-prepares them on whichever server backend services the transaction.
2. **Driver-Level Stateless Execution**: In Go `pgx/v5`, use `pgx.QueryExecModeCacheDescribe` (caches parameter/result metadata client-side without server-side named statements) or `pgx.QueryExecModeSimpleProtocol`; in JDBC (`pgjdbc`), append `?prepareThreshold=0`.

</doc-tab>
</doc-tabs>

### Production PgBouncer & Go `pgxpool` Guardrails

```ini
;; /etc/pgbouncer/pgbouncer.ini — Battle-tested OLTP profile for a 32-vCPU primary
[databases]
orders_prod = host=pg-primary.internal port=5432 dbname=orders

[pgbouncer]
pool_mode = transaction
max_client_conn = 5000
default_pool_size = 80             ; ~2.5x vCPU active backends per (db, user) pair
reserve_pool_size = 20             ; Burst headroom during transient spikes
reserve_pool_timeout = 2           ; Tap reserve pool if clients wait > 2s
max_db_connections = 120           ; Hard ceiling protecting PostgreSQL max_connections
max_prepared_statements = 200      ; Requires PgBouncer >= 1.21 for transaction pooling

query_wait_timeout = 5             ; Fail fast instead of building infinite queues!
client_idle_timeout = 300
server_idle_timeout = 120
server_lifetime = 1800             ; Recycle server sockets periodically to free relcache bloat
server_reset_query = DISCARD ALL   ; Runs only in session mode; transaction mode resets cleanly
ignore_startup_parameters = extra_float_digits,options
```

Pair PgBouncer with strict application-side bounds so a single slow endpoint cannot monopolize the pool or hold transactions open across network I/O:

```go
package dbpool

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// NewProductionPool configures bounded concurrency, lifetime jitter (preventing
// synchronized reconnect storms), and PgBouncer-safe statement execution.
func NewProductionPool(ctx context.Context, dsn string) (*pgxpool.Pool, error) {
	cfg, err := pgxpool.ParseConfig(dsn)
	if err != nil {
		return nil, fmt.Errorf("parse dsn: %w", err)
	}

	// Keep per-pod pool small; scale horizontally via PgBouncer multiplexing.
	cfg.MaxConns = 16
	cfg.MinConns = 4
	cfg.MaxConnLifetime = 30 * time.Minute
	cfg.MaxConnLifetimeJitter = 5 * time.Minute // Prevents thundering herd on recycle
	cfg.MaxConnIdleTime = 5 * time.Minute
	cfg.HealthCheckPeriod = 30 * time.Second

	// Safe with PgBouncer transaction mode even prior to PgBouncer 1.21.
	cfg.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeCacheDescribe
	cfg.ConnConfig.ConnectTimeout = 2 * time.Second

	// IMPORTANT: Do NOT set statement_timeout / idle_in_transaction_session_timeout in
	// Startup RuntimeParams when connecting through PgBouncer in transaction mode — PgBouncer
	// rejects unknown startup params with "ERROR: unsupported startup parameter" (or drops
	// them if listed in ignore_startup_parameters). Enforce them on the PostgreSQL role itself:
	//   ALTER ROLE app_oltp SET statement_timeout = '5s';
	//   ALTER ROLE app_oltp SET idle_in_transaction_session_timeout = '3s';
	// (Or set them per-transaction via `SET LOCAL statement_timeout = '5s'`.)

	return pgxpool.NewWithConfig(ctx, cfg)
}
```

**Live PgBouncer CLI Forensics**:

```bash
psql -h 127.0.0.1 -p 6432 -U pgbouncer pgbouncer -c "SHOW POOLS;" -c "SHOW STATS;"
# Key red flags in SHOW POOLS:
#   cl_waiting > 0         -> Clients are queued waiting for a backend!
#   maxwait > 1 (seconds)  -> Queue delay is breaching SLOs.
#   sv_active == default_pool_size AND sv_idle == 0 -> Backend saturation.
```

---

## 2. PostgreSQL Lock Queue Pileups & The `ACCESS EXCLUSIVE` Trap

### The Production War Story

PostgreSQL 11+ made `ALTER TABLE orders ADD COLUMN coupon_code TEXT DEFAULT '' NOT NULL;` an instant, metadata-only operation—no table rewrite required. Confident in that fact, an engineer runs the migration during Tuesday peak ($14{,}000\text{ QPS}$) without a `lock_timeout`.

Simultaneously, an ad-hoc analytics job is executing a 9-minute `SELECT` over `orders`, holding an `AccessShareLock` (the weakest lock in PostgreSQL). `ALTER TABLE` requires an `AccessExclusiveLock` for less than $1\text{ ms}$ to update `pg_attribute`, so it enters the lock wait queue behind the analytics query.

What happens next surprises almost every engineer who has not lived through it: **PostgreSQL's lock manager enforces strict FIFO queuing to prevent writer starvation**. Every new OLTP `SELECT` (`AccessShareLock`) and `UPDATE` (`RowExclusiveLock`) arriving after the waiting `ALTER TABLE` conflicts with the *queued* `AccessExclusiveLock` and is forced to wait **behind** the DDL! Within 6 seconds, 100% of OLTP traffic on `orders` halts, HikariCP pools across 45 pods fill up, and the entire checkout flow returns `503 Service Unavailable`.

```html preview title="The Production War Story"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Production War Story</title>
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
      --motion-total: 2240ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Developer Craft</p>
    <h1>The Production War Story</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-database-pool-locks-and-cache-mel-1-title 01-database-pool-locks-and-cache-mel-1-desc">
        <title id="01-database-pool-locks-and-cache-mel-1-title">The Production War Story</title>
        <desc id="01-database-pool-locks-and-cache-mel-1-desc">Sequence diagram for The Production War Story illustrating relationships across T1 - Analytics SELECT (9 min), Postgres Lock Manager (FIFO Queue), T2 - ALTER TABLE (No lock_timeout), T3..T400 - Live OLTP SELECT &amp; UPDATE.</desc>
        <defs>
          <pattern id="01-database-pool-locks-and-cache-mel-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-database-pool-locks-and-cache-mel-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-database-pool-locks-and-cache-mel-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-database-pool-locks-and-cache-mel-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-database-pool-locks-and-cache-mel-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-database-pool-locks-and-cache-mel-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="130" y1="108" x2="130" y2="344" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="366" y1="108" x2="366" y2="344" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="584" y1="108" x2="584" y2="344" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="798" y1="108" x2="798" y2="344" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: T1 - Analytics SELECT to Postgres Lock Manager">
          <line class="dd-line-link" x1="130" y1="152" x2="366" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-1-arrow-link)"/>
          <rect class="dd-mask" x="186" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="248" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ACQUIRE ACCESSSHARE…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Postgres Lock Manager to T1 - Analytics SELECT">
          <line class="dd-line-accent" x1="366" y1="200" x2="130" y2="200" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-database-pool-locks-and-cache-mel-1-arrow-accent)"/>
          <rect class="dd-mask" x="190" y="181" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="248" y="190" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GRANTED (HOLDS FOR…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: T2 - ALTER TABLE to Postgres Lock Manager">
          <line class="dd-line-muted" x1="584" y1="248" x2="366" y2="248" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-1-arrow)"/>
          <rect class="dd-mask" x="413" y="229" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="475" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REQ ACCESSEXCLUSIVE…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: T3..T400 - Live OLTP SELECT &amp; UPDATE to Postgres Lock Manager">
          <line class="dd-line-muted" x1="798" y1="296" x2="366" y2="296" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-1-arrow)"/>
          <rect class="dd-mask" x="413" y="277" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="475" y="286" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REQ ACCESSSHARELOCK…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="180" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="180" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="130" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T1 - Analytics SELECT</text>
        <text class="dd-txt-muted" x="130" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">9 min</text>
        <rect class="dd-mask" x="276" y="32" width="180" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="276" y="32" width="180" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="284" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="302" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
        <text class="dd-txt-ink" x="366" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Postgres Lock Manager</text>
        <text class="dd-txt-muted" x="366" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">FIFO Queue</text>
        <rect class="dd-mask" x="512" y="32" width="144" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="512" y="32" width="144" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="520" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="534" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="584" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T2 - ALTER TABLE</text>
        <text class="dd-txt-muted" x="584" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">No lock_timeout</text>
        <rect class="dd-mask" x="712" y="32" width="172" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="712" y="32" width="172" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="720" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="734" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="798" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T3..T400 - Live OLTP</text>
        <text class="dd-txt-ink" x="798" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SELECT &amp; UPDATE</text>
        <line class="dd-rule" x1="40" y1="368" x2="920" y2="368" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="384" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="400" x2="68" y2="400" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="403" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="400" x2="212" y2="400" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#01-database-pool-locks-and-cache-mel-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="403" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="400" x2="352" y2="400" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-database-pool-locks-and-cache-mel-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="403" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>4</span> of 4</span>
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

### Lock Mode Conflict Reference & Safe DDL Equivalents

| Lock Mode | Acquired By | Blocks Reads (`SELECT`)? | Blocks Writes (`INSERT`/`UPDATE`/`DELETE`)? | Zero-Downtime Alternative |
| :--- | :--- | :---: | :---: | :--- |
| `AccessShareLock` | `SELECT` | No | No | Read-only baseline |
| `RowExclusiveLock` | `INSERT`, `UPDATE`, `DELETE` | No | Only same-row locks | Standard OLTP DML |
| `ShareUpdateExclusiveLock` | `VACUUM` (non-`FULL`), `ANALYZE`, `CREATE INDEX CONCURRENTLY`, `ALTER TABLE VALIDATE CONSTRAINT` | No | No | **Safe online maintenance tier** |
| `ShareLock` | Plain `CREATE INDEX` (without `CONCURRENTLY`) | No | **YES** (blocks all DML!) | Always use `CREATE INDEX CONCURRENTLY` |
| `ShareRowExclusiveLock` | `ALTER TABLE ADD CONSTRAINT` (validated), `CREATE TRIGGER` | No | **YES** | Add `NOT VALID` first, then `VALIDATE CONSTRAINT` |
| `AccessExclusiveLock` | `ALTER TABLE`, `DROP TABLE`, `TRUNCATE`, `VACUUM FULL`, `REINDEX` (non-concurrent) | **YES** | **YES** | Guard with `SET lock_timeout = '1500ms'` + retry loop; use `pg_repack` instead of `VACUUM FULL` |

> [!WARNING]
> **Foreign Keys Lock *Both* Tables**: Running `ALTER TABLE child ADD CONSTRAINT fk_parent FOREIGN KEY (parent_id) REFERENCES parent(id);` acquires a `ShareRowExclusiveLock` on **both `child` and `parent`** for the entire table scan, blocking all writes to the parent table! Always declare `NOT VALID` inside a `SET LOCAL lock_timeout = '1500ms'` guard (still takes a brief metadata-only `ShareRowExclusiveLock` on both tables, with zero table scan) followed by a separate `ALTER TABLE child VALIDATE CONSTRAINT fk_parent;` (acquires only `ShareUpdateExclusiveLock` on `child` and `RowShareLock` on `parent`, non-blocking to OLTP reads and writes).

### Exact Diagnostic SQL: Wait Events & Recursive Blocking Tree

During an active lock storm, run these two queries verbatim. The first fingerprints *what* PostgreSQL is waiting on; the second pinpoints the **root blocker PID** at the head of the queue.

```sql
-- 1. Live wait-event census (run first in Minute-1 triage)
SELECT
    state,
    wait_event_type,
    wait_event,
    count(*) AS sessions,
    round(max(extract(epoch FROM now() - state_change))::numeric, 1) AS max_age_sec
FROM pg_stat_activity
WHERE backend_type = 'client backend'
  AND pid <> pg_backend_pid()
GROUP BY 1, 2, 3
ORDER BY sessions DESC;
```

```sql
-- 2. Recursive Lock Blocking Tree (identifies ROOT blockers vs. downstream victims)
WITH RECURSIVE activity AS (
    SELECT
        pid,
        usename,
        application_name,
        state,
        wait_event_type,
        wait_event,
        now() - query_start AS query_age,
        now() - xact_start  AS xact_age,
        pg_blocking_pids(pid) AS blocked_by,
        left(regexp_replace(query, '\s+', ' ', 'g'), 120) AS query_snippet
    FROM pg_stat_activity
    WHERE backend_type = 'client backend'
),
blockers AS (
    -- Root blockers: not blocked by anyone, yet appear in someone else's blocked_by array
    SELECT
        a.pid,
        a.pid AS root_pid,
        0 AS depth,
        ARRAY[a.pid] AS path
    FROM activity a
    WHERE cardinality(a.blocked_by) = 0
      AND EXISTS (SELECT 1 FROM activity v WHERE a.pid = ANY(v.blocked_by))
    UNION ALL
    SELECT
        v.pid,
        b.root_pid,
        b.depth + 1,
        b.path || v.pid
    FROM activity v
    JOIN blockers b ON b.pid = ANY(v.blocked_by)
    WHERE NOT (v.pid = ANY(b.path))
)
SELECT
    b.root_pid,
    b.depth,
    b.pid,
    a.usename,
    a.application_name,
    a.state,
    a.wait_event_type || ':' || a.wait_event AS wait,
    round(extract(epoch FROM a.xact_age)::numeric, 1) AS xact_sec,
    a.query_snippet
FROM blockers b
JOIN activity a ON a.pid = b.pid
ORDER BY b.root_pid, b.depth, a.xact_age DESC;
```

### Safe DDL Execution Pattern (Lock-Timeout Retry Loop)

Never execute raw DDL directly from a CI migration runner. Wrap every schema change in a bounded `lock_timeout` with backoff so if a long-running query holds a conflicting lock, the DDL **aborts in $1.5\text{ s}$ instead of queuing OLTP traffic**, and retries once the reader finishes:

```sql
-- Guarded migration pattern executed inside retry loop (e.g., 10 attempts, 5s jittered sleep)
BEGIN;
SET LOCAL lock_timeout = '1500ms';
SET LOCAL statement_timeout = '10s';

ALTER TABLE orders ADD COLUMN coupon_code TEXT DEFAULT '' NOT NULL;
COMMIT;

-- Index creation runs OUTSIDE a transaction block; guard with statement_timeout = 0
-- and moderate maintenance_work_mem to avoid OOM.
SET lock_timeout = '2s';
SET statement_timeout = '0';
SET maintenance_work_mem = '512MB';
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_coupon_code
    ON orders (coupon_code)
    WHERE coupon_code <> '';
```

> [!TIP]
> **Watch for `INVALID` Indexes**: If `CREATE INDEX CONCURRENTLY` fails (e.g., unique constraint violation or `lock_timeout`), PostgreSQL leaves behind a corrupt `INVALID` index that still slows down writes (`INSERT`/`UPDATE`) without accelerating reads. Always check `SELECT indexrelid::regclass FROM pg_index WHERE NOT indisvalid;` and drop invalid indexes via `DROP INDEX CONCURRENTLY`.

---

## 3. MVCC Transaction ID Wraparound, Dead Tuple Bloat & Autovacuum Starvation

### The Production War Story

A high-write `user_sessions` table processes $8{,}000\text{ UPDATE/s}$ (roughly $690\text{ M}$ row versions per day). On Friday afternoon, a developer opens a `psql` session on a bastion host, types `BEGIN; SELECT count(*) FROM user_sessions;`, and closes their laptop lid for the weekend without committing.

Because PostgreSQL implements **Multi-Version Concurrency Control (MVCC)** via copy-on-write heap tuples (`xmin`/`xmax`), `VACUUM` can only reclaim dead tuples whose `xmax` is older than the **oldest active snapshot horizon** (`GlobalXmin`). The developer's forgotten `idle in transaction` session pins `GlobalXmin` to Friday's Transaction ID (XID).

For 60 hours, autovacuum wakes up every minute, scans the table, **reclaims zero dead tuples**, and exits. By Monday morning:
1. Table size balloons from $14\text{ GB}$ to $190\text{ GB}$ ($93\%$ dead tuples).
2. Shared buffers thrash reading dead heap pages; Index-Only Scans degenerate into random heap fetches because the **Visibility Map (VM)** all-visible bit cannot be set.
3. Worse still, if `age(datfrozenxid)` continues advancing unchecked toward $2^{31} - 1$, PostgreSQL enters emergency write-refusal mode to prevent silent data loss from 32-bit XID wraparound:

```text
ERROR: database is not accepting commands to avoid wraparound data loss in database "orders"
HINT: Stop the postmaster and vacuum that database in single-user mode.
```

### Circular 32-Bit XID Mechanics

PostgreSQL assigns every write transaction a 32-bit unsigned Transaction ID (`xid`) in modulo-$2^{32}$ circular arithmetic ($4.29 \times 10^9$ total slots). For any current XID $X_{\text{cur}}$, half the ring ($2^{31} \approx 2.147 \times 10^9$) lies in the past (visible) and half lies in the future (invisible):

$$
\text{age}(x) = (X_{\text{cur}} - x) \bmod 2^{32}, \qquad \text{Hard Stop at } \text{age}(x) \ge 2^{31} - 3{,}000{,}000
$$

To prevent old committed rows from suddenly appearing "in the future" (vanishing!), `VACUUM` marks old tuples as **frozen** (`HEAP_XMIN_FROZEN`) once their age exceeds `vacuum_freeze_min_age` (default $50\text{ M}$). When a table's oldest unfrozen XID (`relfrozenxid`) crosses `autovacuum_freeze_max_age` (default $200\text{ M}$), PostgreSQL launches an aggressive anti-wraparound autovacuum (`to prevent wraparound`). Starting in PostgreSQL 14, crossing `vacuum_failsafe_age` (default $1.6\text{ B}$) disables I/O throttling (`cost_delay = 0`) and skips index vacuuming to freeze the heap as fast as disk allows.

> [!WARNING]
> **Don't Ignore `MultiXactId` (`mxid`) Wraparound**: Heavy use of `SELECT ... FOR KEY SHARE` / `FOR SHARE` or high-concurrency foreign-key updates generates `MultiXactId`s (`relminmxid`). They wrap around independently of regular XIDs and trigger the exact same database-wide write shutdown! Monitor both `age(relfrozenxid)` and `mxid_age(relminmxid)`.

### The Four Silent Vacuum Horizon Blockers

Any one of these four objects pins `GlobalXmin` and starves autovacuum across the entire database cluster:

| Blocker | Mechanism | Diagnostic Source | Remediation |
| :--- | :--- | :--- | :--- |
| **1. `idle in transaction` / Long Queries** | Open transaction snapshot holds `backend_xmin` | `pg_stat_activity` | Enforce `idle_in_transaction_session_timeout = '30s'`; kill offending PID |
| **2. Abandoned Replication Slots** | Inactive logical/physical slot pins `xmin` / `catalog_xmin` and retains unbounded WAL | `pg_replication_slots` | `SELECT pg_drop_replication_slot('dead_slot');` + set `max_slot_wal_keep_size` |
| **3. Orphaned 2PC Prepared Transactions** | Uncommitted `PREPARE TRANSACTION` survives client disconnect indefinitely | `pg_prepared_xacts` | `ROLLBACK PREPARED '<gid>';` (set `max_prepared_transactions = 0` unless XA is required) |
| **4. `hot_standby_feedback = on`** | A 4-hour BI query on a read replica sends its `xmin` upstream to the primary! | `pg_stat_replication` (`backend_xmin`) | Isolate long analytics to a dedicated delayed replica with `hot_standby_feedback = off` |

### Exact Diagnostic SQL: Wraparound Headroom, Bloat & Horizon Blockers

```sql
-- 1. Top 15 tables by XID / MultiXact wraparound age and dead-tuple bloat
SELECT
    n.nspname || '.' || c.relname AS table_name,
    pg_size_pretty(pg_total_relation_size(c.oid)) AS total_size,
    age(c.relfrozenxid) AS xid_age,
    round(100.0 * age(c.relfrozenxid) / 2147483647, 2) AS xid_wrap_pct,
    mxid_age(c.relminmxid) AS mxid_age,
    s.n_live_tup,
    s.n_dead_tup,
    round(100.0 * s.n_dead_tup / NULLIF(s.n_live_tup + s.n_dead_tup, 0), 1) AS dead_pct,
    s.last_autovacuum
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
LEFT JOIN pg_stat_user_tables s ON s.relid = c.oid
WHERE c.relkind IN ('r', 'm', 't')   -- Include TOAST tables ('t'), which wrap independently!
  AND n.nspname NOT IN ('pg_catalog', 'information_schema')
ORDER BY greatest(age(c.relfrozenxid), mxid_age(c.relminmxid)) DESC
LIMIT 15;
```

```sql
-- 2. Unified xmin-horizon blocker audit (catches all 4 vacuum saboteurs at once)
SELECT 'active_or_idle_tx' AS source,
       pid::text AS identifier,
       age(backend_xmin) AS xmin_age,
       now() - xact_start AS age,
       state || ': ' || left(query, 80) AS detail
FROM pg_stat_activity
WHERE backend_xmin IS NOT NULL
UNION ALL
SELECT 'replication_slot',
       slot_name,
       greatest(age(xmin), age(catalog_xmin)),
       NULL,
       'active=' || active || ', wal_retained=' ||
         pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn))
FROM pg_replication_slots
WHERE xmin IS NOT NULL OR catalog_xmin IS NOT NULL
UNION ALL
SELECT 'prepared_xact',
       gid,
       age(transaction),
       now() - prepared,
       'owner=' || owner || ', db=' || database
FROM pg_prepared_xacts
UNION ALL
SELECT 'hot_standby_feedback',
       application_name || ' (' || coalesce(client_addr::text, 'local') || ')',
       age(backend_xmin),
       now() - backend_start,
       'state=' || state || ', sent_lsn=' || coalesce(sent_lsn::text, 'n/a')
FROM pg_stat_replication
WHERE backend_xmin IS NOT NULL
ORDER BY xmin_age DESC NULLS LAST;
```

### Autovacuum Tuning for High-Churn Tables

PostgreSQL's default `autovacuum_vacuum_scale_factor = 0.2` waits until **20% of a table** is dead before triggering vacuum. On a $200\text{ M}$-row table, that allows **$40\text{ M}$ dead tuples** to accumulate before autovacuum even starts—and once it starts, the default `autovacuum_vacuum_cost_limit = 200` throttles it to a crawl (~$8\text{--}16\text{ MB/s}$ of disk I/O), guaranteeing it falls permanently behind!

Override global settings *and* apply surgical per-table overrides on write-heavy tables:

```sql
-- Surgical per-table autovacuum override for a 200M-row hot table:
-- Trigger every 50,000 dead tuples (fixed threshold) instead of waiting for 20%!
ALTER TABLE user_sessions SET (
    autovacuum_vacuum_scale_factor = 0.0,
    autovacuum_vacuum_threshold = 50000,
    autovacuum_analyze_scale_factor = 0.0,
    autovacuum_analyze_threshold = 50000,
    autovacuum_vacuum_cost_delay = 2,      -- 2ms pause (default 2ms in PG 12+, was 20ms!)
    autovacuum_vacuum_cost_limit = 2000,   -- 10x higher I/O budget on NVMe
    fillfactor = 80                        -- Reserve 20% page space for HOT (Heap-Only Tuple) updates!
);
```

> [!TIP]
> **HOT Updates & Bloat Reclamation**: Setting `fillfactor = 80` on tables whose non-indexed columns are updated frequently enables **HOT (Heap-Only Tuple)** updates—avoiding index bloat altogether and allowing lightweight per-page micro-pruning without waiting for full autovacuum. When a table is *already* 80% bloated and you must return disk space to the OS, **never run `VACUUM FULL`** in production (it takes `AccessExclusiveLock` for hours). Use **`pg_repack`** to rebuild the table and indexes online via trigger-captured deltas and a brief final swap.

---

## 4. Redis Single-Thread Stalls: BigKeys, HotKeys, Lua & Fork Latency

### The Production War Story

Every morning at 04:00 UTC, an e-commerce platform serving $180{,}000\text{ RPS}$ from a $48\text{ GB}$ Redis 7 cluster suffers 6-second latency spikes ($0.4\text{ ms} \to 480\text{ ms}$ p99), tripping upstream circuit breakers across 14 services. `SLOWLOG GET` is completely empty—no individual Redis command took more than $1\text{ ms}$!

`INFO persistence` and `LATENCY DOCTOR` expose the culprit: `latest_fork_usec: 1850000` ($1.85\text{ s}$) during `BGREWRITEAOF`, followed by $4\text{ s}$ of OS page-fault stalls. Linux **Transparent Huge Pages (THP)** was left at `always` on the host. After `fork()`, every write to a key triggered a kernel **Copy-on-Write (CoW)** fault—copying a **$2\text{ MB}$ huge page instead of a $4\text{ KB}$ base page** ($512\times$ memory-copy amplification!), freezing Redis's single command-execution thread inside the kernel page-fault handler.

### The Redis Execution Model & Stall Taxonomy

Even with Redis 6+/7+ multi-threaded network I/O (`io-threads`), **all command execution, key expiration, eviction, and Lua evaluation still run on a single main event-loop thread**. Every millisecond spent inside one operation stalls 100% of queued commands on that shard.

| Stall Class | Root Mechanism | Classic Symptom | Immediate Fix | Permanent Architectural Guardrail |
| :--- | :--- | :--- | :--- | :--- |
| **BigKeys** | Single key holds millions of elements (`HASH`, `SET`, `ZSET`, `LIST`) or $>10\text{ MB}$ string; `HGETALL`, `SMEMBERS`, or synchronous `DEL` blocks main thread $O(N)$ | Spiky `SLOWLOG`, network egress saturation on 1 shard, sudden freeze on TTL expiry | Replace `DEL` with `UNLINK`; paginate via `HSCAN`/`SSCAN` | Shard collections into buckets (`key:{bucket}`); enable `lazyfree-lazy-expire yes` & `lazyfree-lazy-eviction yes` |
| **HotKeys** | Single key absorbs $>20\text{k--}50\text{k ops/s}$ (celebrity profile, flash-sale inventory), pinning 1 shard's CPU at 100% while cluster CPU averages 8% | One Redis Cluster slot at 100% `used_cpu_sys/user`; other shards idle | Enable local L1 in-process cache ($1\text{--}5\text{ s}$ TTL) in app pods | Key salting for reads (`hot:item:{0..15}` replicated across shards) or read-from-replica routing |
| **$O(N)$ & Lua Runaways** | `KEYS *`, `FLUSHALL` (sync), `SMEMBERS`, or infinite/heavy `EVAL` loop | `BUSY Redis is busy running a script` error to all clients | `SCRIPT KILL` (read-only) or `CLIENT KILL` | Block dangerous commands via Redis 6+ ACLs (`-@dangerous -keys -flushall`) |
| **Fork / CoW / THP** | `BGSAVE` / `BGREWRITEAOF` calls `fork()`, copying page tables ($\sim 10\text{--}20\text{ ms/GB}$) + CoW faults under THP | **Empty `SLOWLOG`** (stall occurs outside command timer!); high `latest_fork_usec` | Disable RDB snapshots on pure caches (`save ""`); run `BGSAVE` on replicas only | Disable THP (`never`), set `vm.overcommit_memory = 1`, cap shard RAM $\le 16\text{--}24\text{ GB}$ |
| **Eviction / Defrag Storms** | `maxmemory` hit under high write rate; synchronous eviction of BigKeys or aggressive `activedefrag` | High `evicted_keys/s`, elevated `used_cpu_user` | Temporarily raise `maxmemory` or drop `active-defrag-cycle-max` | Enable `lazyfree-lazy-eviction yes`; size `maxmemory` at $\le 70\%$ physical RAM (leave CoW headroom!) |

### Exact `redis-cli` Diagnostic Runbook

Run these commands directly against the affected shard—**never run `KEYS *` or `MONITOR` for extended periods on a saturated production primary** (`MONITOR` slashes throughput by $>50\%$):

```bash
# 1. Measure real event-loop stalls vs. baseline OS/VM jitter
redis-cli -h $HOST --latency-history -i 1
redis-cli -h $HOST --intrinsic-latency 10    # Run on Redis host to detect hypervisor steal

# 2. Inspect command-level slowlog (timestamps in microseconds) & engine latency doctor
redis-cli -h $HOST SLOWLOG GET 20
redis-cli -h $HOST CONFIG SET latency-monitor-threshold 25   # Track events >= 25ms
redis-cli -h $HOST LATENCY LATEST
redis-cli -h $HOST LATENCY DOCTOR

# 3. Check fork duration, CoW memory overhead, eviction rate, and hit ratio
redis-cli -h $HOST INFO persistence | grep -E 'fork|cow|bgsave|aof_rewrite'
redis-cli -h $HOST INFO stats | grep -E 'latest_fork_usec|evicted_keys|expired_keys|keyspace_'
redis-cli -h $HOST INFO memory | grep -E 'used_memory_human|maxmemory_human|mem_fragmentation_ratio'

# 4. Hunt BigKeys safely (ALWAYS pass -i sleep interval to avoid saturating the shard!)
redis-cli -h $HOST --bigkeys -i 0.05
redis-cli -h $HOST MEMORY USAGE "feed:celebrity:42" SAMPLES 100

# 5. Hunt HotKeys (requires maxmemory-policy set to allkeys-lfu or volatile-lfu)
redis-cli -h $HOST --hotkeys -i 0.05
```

### Mandatory Linux Host & `redis.conf` Hardening

```bash
# Disable Transparent Huge Pages immediately and persist in /etc/rc.local or systemd unit
echo never > /sys/kernel/mm/transparent_hugepage/enabled
echo never > /sys/kernel/mm/transparent_hugepage/defrag

# Prevent fork() ENOMEM failure when Redis uses >50% of host RAM
sysctl -w vm.overcommit_memory=1
sysctl -w net.core.somaxconn=65535
```

```conf
# Essential production stall-prevention directives in redis.conf (Redis 7+)
disable-thp yes
lazyfree-lazy-eviction yes
lazyfree-lazy-expire yes
lazyfree-lazy-server-del yes
replica-lazy-flush yes
aof-use-rdb-preamble yes
no-appendfsync-on-rewrite yes       # Avoids fsync() blocking main thread during AOF rewrite
slowlog-log-slower-than 5000        # Log commands >= 5ms (default 10ms misses subtle stalls)
slowlog-max-len 1024
busy-reply-threshold 2000           # Trigger BUSY after 2s instead of 5s (alias: lua-time-limit in Redis < 7)
```

---

## 5. Cache Stampedes (Thundering Herd) & Cache Penetration

### The Three Cache-Tier Failure Modes

Engineers frequently conflate three distinct cache collapse patterns. Each requires a different defense:

| Failure Mode | Trigger | Blast Radius | Primary Mitigation |
| :--- | :--- | :--- | :--- |
| **Cache Stampede / Dogpile** (缓存击穿) | One ultra-hot key expires at $t = T$; $N$ concurrent requests miss simultaneously and run identical heavy DB queries | Single DB shard / table saturates instantly | `singleflight` coalescing + **XFetch** probabilistic early refresh + **Lease Tokens** |
| **Cache Avalanche** (缓存雪崩) | Synchronized TTL expiry across $100\text{k}$ keys (e.g., midnight batch warm) or full Redis cluster outage | Entire database fleet collapses under $100\%$ cache-miss load | TTL jitter $\text{TTL} \cdot (1 + \mathcal{U}(-0.15, +0.15))$, stale-while-revalidate, DB load-shedding circuit breaker |
| **Cache Penetration** (缓存穿透) | Queries for **non-existent keys** (deleted IDs, malicious scraping/enumeration) miss cache on *every* call and hit DB | Unbounded DB read amplification bypassing cache completely | **Negative caching** (cache `NOT_FOUND` sentinel for $30\text{--}60\text{ s}$) + edge **Bloom / Cuckoo Filter** |

```html preview title="The Three Cache-Tier Failure Modes"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Three Cache-Tier Failure Modes</title>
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
      --motion-total: 4480ms;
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
      max-width: 2396px;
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
    svg { display: block; width: 100%; min-width: 2396px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Developer Craft</p>
    <h1>The Three Cache-Tier Failure Modes</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 2396 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-database-pool-locks-and-cache-mel-2-title 01-database-pool-locks-and-cache-mel-2-desc">
        <title id="01-database-pool-locks-and-cache-mel-2-title">The Three Cache-Tier Failure Modes</title>
        <desc id="01-database-pool-locks-and-cache-mel-2-desc">Architecture diagram for The Three Cache-Tier Failure Modes illustrating relationships across 12,000 RPS for Hot Key, Redis Cache Lookup, Serve Fast (&lt; 1ms), In-Process singleflight (Detached Context) and 6 related compo</desc>
        <defs>
          <pattern id="01-database-pool-locks-and-cache-mel-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-database-pool-locks-and-cache-mel-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-database-pool-locks-and-cache-mel-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-database-pool-locks-and-cache-mel-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-database-pool-locks-and-cache-mel-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-database-pool-locks-and-cache-mel-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 244,148 H 264 V 152 H 336" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-database-pool-locks-and-cache-mel-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 504,144 H 516 Q 524,144 524,152 V 244 Q 524,252 532,252 H 2092 Q 2100,252 2100,244 V 169 Q 2100,161 2108,161 H 2172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-2-arrow)"/>
        <path class="dd-line-muted" d="M 504,165 H 532 Q 540,165 540,173 V 260 Q 540,268 548,268 H 820 Q 828,268 828,260 V 121 Q 828,113 836,113 H 916" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-2-arrow)"/>
        <path class="dd-line-muted" d="M 504,123 H 548 Q 556,123 556,131 V 150 Q 556,158 564,158 H 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-2-arrow)"/>
        <path class="dd-line-muted" d="M 808,155 H 836 Q 844,155 844,163 V 196 Q 844,204 852,204 H 908" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-2-arrow)"/>
        <path class="dd-line-muted" d="M 808,133 H 822 a 6,6 0 0,1 12,0 H 852 Q 860,133 860,125 V 99 Q 860,91 868,91 H 916" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-2-arrow)"/>
        <path class="dd-line-muted" d="M 1120,102 H 1144 Q 1152,102 1152,110 V 142 Q 1152,150 1160,150 H 1224" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-2-arrow)"/>
        <path class="dd-line-muted" d="M 1440,139 H 1452 Q 1460,139 1460,131 V 104 Q 1460,96 1468,96 H 1556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-2-arrow)"/>
        <path class="dd-line-muted" d="M 1440,161 H 1468 Q 1476,161 1476,169 V 184 Q 1476,192 1484,192 H 1532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-2-arrow)"/>
        <path class="dd-line-muted" d="M 1736,108 H 1776 Q 1784,108 1784,116 V 128 Q 1784,136 1792,136 H 1856" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-2-arrow)"/>
        <path class="dd-line-muted" d="M 2080,148 H 2112 Q 2116,148 2116,144 V 143 Q 2116,139 2120,139 H 2172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-database-pool-locks-and-cache-mel-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 244,148 H 264 V 152 H 336"/>
        <rect class="dd-mask" x="1262" y="233" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1312" y="242" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HIT &amp; XFETCH FR…</text>
        <rect class="dd-mask" x="634" y="249" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="684" y="258" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HIT &amp; XFETCH EA…</text>
        <rect class="dd-mask" x="1450" y="77" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1496" y="86" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LEASE ACQUIRED</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 12,000 RPS for Hot Key">
          <rect class="dd-mask" x="48" y="120" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="120" width="196" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="146" y="152" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">12,000 RPS for Hot Key</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Redis Cache Lookup">
          <rect class="dd-mask" x="336" y="100" width="168" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="336" y="100" width="168" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="344" y="106" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="364" y="115" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="420" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Cache Lookup</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Bloom Filter / Negative Cache Check">
          <rect class="dd-mask" x="604" y="112" width="204" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="604" y="112" width="204" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="612" y="118" width="40" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="632" y="127" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="706" y="154" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Bloom Filter / Negative</text>
          <text class="dd-txt-ink" x="706" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cache Check</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: In-Process singleflight (Detached Context), Return 404 (&lt; 1ms, Zero DB ">
          <rect class="dd-mask" x="916" y="64" width="204" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="916" y="64" width="204" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1018" y="99" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">In-Process singleflight</text>
          <text class="dd-txt-ink" x="1018" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Detached Context)</text>
          <rect class="dd-mask" x="908" y="176" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="908" y="176" width="224" height="56" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="1020" y="201" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return 404 (&lt; 1ms, Zero DB</text>
          <text class="dd-txt-ink" x="1020" y="216" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Distributed Refresh Lease (SET NX PX)">
          <rect class="dd-mask" x="1224" y="112" width="216" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1224" y="112" width="216" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1232" y="118" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1252" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="1332" y="154" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Distributed Refresh Lease</text>
          <text class="dd-txt-ink" x="1332" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(SET NX PX)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: PostgreSQL Primary / Replica, Serve Soft-Expired Value or Jittered Retr">
          <rect class="dd-mask" x="1556" y="72" width="180" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1556" y="72" width="180" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="1646" y="97" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL Primary /</text>
          <text class="dd-txt-ink" x="1646" y="112" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Replica</text>
          <rect class="dd-mask" x="1532" y="164" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1532" y="164" width="232" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1648" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Serve Soft-Expired Value or</text>
          <text class="dd-txt-ink" x="1648" y="204" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Jittered Retry</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Write Value + ComputeDelta + Jittered TTL">
          <rect class="dd-mask" x="1856" y="120" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1856" y="120" width="224" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1968" y="145" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Write Value + ComputeDelta</text>
          <text class="dd-txt-ink" x="1968" y="160" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">+ Jittered TTL</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Serve Fast (&lt; 1ms)">
          <rect class="dd-mask" x="2172" y="112" width="168" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="2172" y="112" width="168" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="2256" y="154" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Serve Fast (&lt; 1ms)</text>
        </g>
        <line class="dd-rule" x1="40" y1="348" x2="2356" y2="348" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="364" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="376" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="384" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="376" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="384" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="376" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="384" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>8</span> of 8</span>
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

### Four Production-Grade Stampede Defenses

#### 1. In-Process Request Coalescing (`singleflight`) — and Its Context-Cancellation Footgun

Using `golang.org/x/sync/singleflight` collapses $K$ concurrent cache misses for the same key inside a single pod into **1 database query**, shrinking database concurrency from $M_{\text{pods}} \times K_{\text{threads}}$ down to at most $M_{\text{pods}}$.

> [!WARNING]
> **The `singleflight` Leader-Cancellation Bug**: Never pass the *first caller's* `req.Context()` directly into the `singleflight.Do` loader! If the leader HTTP client disconnects after $40\text{ ms}$, `req.Context()` cancels, aborting the database query and **propagating `context.Canceled` to all 300 coalesced waiters**—turning a single flaky mobile connection into a synthetic outage. Always use `singleflight.DoChan` with a detached, bounded loader context (`context.WithoutCancel` + explicit timeout) so individual callers can respect their own deadlines without aborting shared work.

#### 2. Probabilistic Early Expiration (`XFetch` — Vattani et al., VLDB 2015)

Instead of waiting for a key to expire and fighting over a distributed lock, **XFetch** stores the value's last recomputation duration $\delta$ (`compute_delta`) alongside its logical expiration timestamp $T_{\text{exp}}$ (while setting the physical Redis TTL longer as a stale-serving grace buffer). On every cache **hit**, each reader independently evaluates:

$$
t_{\text{now}} - \delta \cdot \beta \cdot \ln\bigl(U\bigr) \ge T_{\text{exp}}, \qquad U \sim \text{Uniform}(0, 1)
$$

Because $U \in (0, 1)$, $-\ln(U) \sim \text{Exp}(1)$ is strictly positive. Rewriting as remaining lifetime $\Delta_{\text{rem}} = T_{\text{exp}} - t_{\text{now}}$, the probability that any single request triggers an early refresh is:

$$
P(\text{refresh}) = P\!\left(-\delta \beta \ln U \ge \Delta_{\text{rem}}\right) = \exp\!\left(-\frac{\Delta_{\text{rem}}}{\delta \cdot \beta}\right)
$$

This elegant closed-form rule requires **zero distributed locks or coordination** and self-tunes automatically:
- **Expensive queries** (large $\delta$) start refreshing earlier than cheap queries.
- **Hot keys** (high request rate $\lambda$) take far more random draws per second, guaranteeing a single reader wins the refresh race well before $T_{\text{exp}}$ while other readers continue serving the cached value at $<1\text{ ms}$.
- Tuning $\beta > 1$ refreshes earlier (higher safety, slightly more DB refreshes); $\beta = 1.0$ is provably optimal under stationary arrivals.

#### 3. Lease Tokens (Facebook Memcache, NSDI 2013)

When a hard miss *does* occur (cold cache or post-invalidation), **leases** solve both thundering herds and **stale-set races** (where Process A reads stale DB value $v_1$, Process B updates DB to $v_2$ and deletes the cache key, and Process A then overwrites the cache with stale $v_1$!):
1. On a cache miss, the cache server grants a 64-bit monotonic **lease token** to the *first* client only.
2. Subsequent misses within a short window (e.g., $10\text{ ms}$) receive a "hot miss" signal—instructing them to sleep $10\text{ ms}$ with jitter and re-read from cache instead of hammering the database.
3. Any concurrent `DELETE` / invalidation invalidates the outstanding lease token; if Process A arrives late with its stale `SET(key, v1, token)`, the cache rejects the write.

#### 4. Safe Distributed Lock Release (Atomic Lua Check-and-Delete)

If you layer a Redis distributed refresh lock (`SET lock:k <owner_uuid> NX PX 3000`) across pods to cap DB recomputation to $1$ across the entire fleet (not $M_{\text{pods}}$), **never release the lock with a plain `DEL`**. If Pod A pauses for $3.5\text{ s}$ (GC stall), its lock expires and Pod B acquires it; Pod A waking up and calling `DEL` would delete Pod B's active lock! Always release via an atomic Lua compare-and-delete:

```lua
-- Atomic Redis lock release: KEYS[1] = lock key, ARGV[1] = unique owner token
if redis.call("GET", KEYS[1]) == ARGV[1] then
    return redis.call("DEL", KEYS[1])
else
    return 0
end
```

### Production Go Implementation: Detached `singleflight` + `XFetch` + Negative Caching

```go
package resilientcache

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"math"
	"math/rand/v2"
	"sync"
	"time"

	"github.com/redis/go-redis/v9"
	"golang.org/x/sync/singleflight"
)

// Envelope wraps cached payloads with XFetch metadata and a negative-cache flag.
type Envelope[T any] struct {
	Value         T       `json:"v,omitempty"`
	NotFound      bool    `json:"nf,omitempty"`
	ComputeSec    float64 `json:"delta"` // Last DB recomputation duration in seconds
	LogicalExpiry int64   `json:"exp"`   // Unix nanoseconds for logical freshness
}

type LoaderFunc[T any] func(ctx context.Context, key string) (T, error)

type Cache[T any] struct {
	rdb           *redis.Client
	sf            singleflight.Group
	refreshing    sync.Map      // Bounds async XFetch refresh goroutines to 1 per key
	logicalTTL    time.Duration
	graceTTL      time.Duration // Physical Redis TTL = logicalTTL + graceTTL
	negTTL        time.Duration // Short TTL for negative-cache sentinels
	beta          float64       // XFetch aggressiveness (>= 1.0)
	loaderTimeout time.Duration // Bounded timeout for detached loader context
}

func New[T any](rdb *redis.Client, logicalTTL time.Duration) *Cache[T] {
	return &Cache[T]{
		rdb:           rdb,
		logicalTTL:    logicalTTL,
		graceTTL:      logicalTTL / 2,
		negTTL:        45 * time.Second,
		beta:          1.0,
		loaderTimeout: 3 * time.Second,
	}
}

// Get retrieves key using XFetch early refresh, detached-context singleflight,
// jittered physical TTLs (anti-avalanche), and negative caching (anti-penetration).
func (c *Cache[T]) Get(ctx context.Context, key string, load LoaderFunc[T]) (T, error) {
	var zero T

	raw, err := c.rdb.Get(ctx, key).Bytes()
	if err == nil {
		var env Envelope[T]
		if uErr := json.Unmarshal(raw, &env); uErr == nil {
			now := time.Now()
			if !c.shouldEarlyRefresh(now, env) {
				if env.NotFound {
					return zero, sql.ErrNoRows
				}
				return env.Value, nil
			}
			// Soft-expired or XFetch triggered: spawn at most ONE async refresh while serving stale!
			if !env.NotFound {
				if _, already := c.refreshing.LoadOrStore(key, struct{}{}); !already {
					go func() {
						defer c.refreshing.Delete(key)
						_, _ = c.coalescedLoad(context.WithoutCancel(ctx), key, load)
					}()
				}
				return env.Value, nil
			}
		}
	}

	// Hard miss (or Redis unavailable): coalesce concurrent misses with detached loader ctx.
	return c.coalescedLoad(ctx, key, load)
}

func (c *Cache[T]) shouldEarlyRefresh(now time.Time, env Envelope[T]) bool {
	nowSec := float64(now.UnixNano()) / 1e9
	expSec := float64(env.LogicalExpiry) / 1e9
	if nowSec >= expSec {
		return true
	}
	// XFetch condition: now - delta * beta * ln(U) >= expiry, U in (0, 1)
	u := rand.Float64()
	if u <= 1e-12 {
		u = 1e-12
	}
	return nowSec-(env.ComputeSec*c.beta*math.Log(u)) >= expSec
}

func (c *Cache[T]) coalescedLoad(callerCtx context.Context, key string, load LoaderFunc[T]) (T, error) {
	var zero T

	ch := c.sf.DoChan(key, func() (any, error) {
		// Detach from leader's cancellation so 1 aborted HTTP request never fails 200 waiters.
		loadCtx, cancel := context.WithTimeout(context.WithoutCancel(callerCtx), c.loaderTimeout)
		defer cancel()

		start := time.Now()
		val, err := load(loadCtx, key)
		delta := time.Since(start).Seconds()

		if errors.Is(err, sql.ErrNoRows) {
			// Negative cache prevents repeated DB penetration on non-existent keys.
			neg := jitter(c.negTTL, 0.20)
			env := Envelope[T]{
				NotFound:      true,
				ComputeSec:    delta,
				LogicalExpiry: time.Now().Add(neg).UnixNano(),
			}
			c.storeBestEffort(key, env, neg)
			return zero, sql.ErrNoRows
		}
		if err != nil {
			return zero, err
		}

		logical := jitter(c.logicalTTL, 0.15)
		env := Envelope[T]{
			Value:         val,
			ComputeSec:    delta,
			LogicalExpiry: time.Now().Add(logical).UnixNano(),
		}
		c.storeBestEffort(key, env, logical+c.graceTTL)
		return val, nil
	})

	// Wait on either coalesced result OR this individual caller's context deadline.
	select {
	case res := <-ch:
		if res.Err != nil {
			return zero, res.Err
		}
		return res.Val.(T), nil
	case <-callerCtx.Done():
		return zero, callerCtx.Err()
	}
}

// storeBestEffort writes synchronously inside the singleflight leader (bounded to 200ms)
// so Redis is warm before singleflight releases waiters, preventing immediate re-misses.
func (c *Cache[T]) storeBestEffort(key string, env Envelope[T], ttl time.Duration) {
	buf, err := json.Marshal(env)
	if err != nil {
		return
	}
	writeCtx, cancel := context.WithTimeout(context.Background(), 200*time.Millisecond)
	defer cancel()
	_ = c.rdb.Set(writeCtx, key, buf, ttl).Err()
}

// jitter applies +/- frac uniform jitter to break synchronized cache avalanches.
func jitter(d time.Duration, frac float64) time.Duration {
	factor := 1.0 + (rand.Float64()*2.0-1.0)*frac
	return time.Duration(float64(d) * factor)
}
```

---

## 6. Postmortem Guardrail & Alerting Matrix

Every incident above is preventable by encoding hard runtime ceilings into infrastructure-as-code and alerting on **leading indicators** (queue depth, wait-event ratios, XID velocity) rather than lagging customer HTTP `5xx` rates.

| Layer | Parameter / Metric | Production Guardrail | Alert Threshold (Page) | Failure Mode Prevented |
| :--- | :--- | :--- | :--- | :--- |
| **PostgreSQL** | `statement_timeout` (OLTP role) | `5s` (`30s` for reporting role) | N/A (enforced) | Runaway queries pinning connections |
| **PostgreSQL** | `idle_in_transaction_session_timeout` | `3s`–`15s` | $> 5$ sessions $> 10\text{ s}$ | Pool starvation & MVCC `xmin` pinning |
| **PostgreSQL** | `lock_timeout` (migration role) | `1500ms` + retry loop | Any blocked DDL $> 5\text{ s}$ | `AccessExclusiveLock` FIFO queue pileups |
| **PostgreSQL** | `max(age(datfrozenxid))` | Autovacuum tuned per hot table | $> 500\text{ M}$ (warn), $> 1.0\text{ B}$ (page) | 32-bit XID wraparound write shutdown |
| **PostgreSQL** | `pg_replication_slots` retained WAL | `max_slot_wal_keep_size = '50GB'` | Inactive slot $> 15\text{ min}$ or lag $> 10\text{ GB}$ | Disk-full crash & autovacuum starvation |
| **PgBouncer** | `default_pool_size` & `query_wait_timeout` | $2\text{--}3 \times \text{vCPU}$; `query_wait_timeout = 5` | `cl_waiting > 0` for $> 30\text{ s}$ | `LWLock:ProcArray` CPU thrashing |
| **Redis / OS** | `transparent_hugepage` & `overcommit_memory` | `THP=never`, `overcommit_memory=1` | `latest_fork_usec > 500000` ($500\text{ ms}$) | Fork / CoW 2MB page-fault latency spikes |
| **Redis** | `lazyfree-*` & ACL command guards | All `lazyfree-* = yes`, block `KEYS`/`FLUSHALL` | Event-loop latency $> 15\text{ ms}$ | Single-thread BigKey / $O(N)$ stalls |
| **App Cache** | Miss ratio & Coalescing | `singleflight` (detached ctx) + XFetch + TTL jitter | DB QPS jump $> 3\times$ alongside cache-hit drop | Cache stampede, avalanche & penetration |

---

## References & Primary Literature

- **PostgreSQL 16/17 Internals Documentation**: *Explicit Locking (Table 13.2)*, *Routine Vacuuming & Preventing Transaction ID Wraparound Failures*, `pg_stat_activity` wait events.
- **Vattani, Chierichetti & Lowenstein (VLDB 2015)**: *Optimal Probabilistic Cache Stampede Prevention* — formal derivation of the `XFetch` algorithm.
- **Nishtala et al. (USENIX NSDI 2013)**: *Scaling Memcache at Facebook* — lease tokens, gutter pools, and cold-cluster warmup.
- **Neil J. Gunther**: *Guerrilla Capacity Planning* — Universal Scalability Law ($\alpha$ contention vs. $\beta$ coherency retrograde scaling).
- **Bronson et al. (HotOS 2021)**: *Metastable Failures in Distributed Systems* — why retry amplification keeps saturated data tiers wedged after the root trigger disappears.
