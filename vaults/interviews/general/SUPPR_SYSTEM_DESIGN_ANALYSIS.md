# Suppr System Design Analysis

## 1. System Architecture Overview

Suppr is an **AI-powered academic research platform** built on Spring Boot 3.5.3 (Java 21). It provides three core AI services: **LLM-based document search**, **multi-language file translation**, and **deep research report generation**.

### 1.1 Deployment Topology

```mermaid
flowchart TD
    Clients["Clients<br/>(Web / WeChat)"] --> Ingress["K8s Ingress"]
    Ingress --> API["API Profile (REST + SSE)<br/>(Undertow: 64 local / 128 prod workers x7 pods)"]
    Ingress --> Consumer["Consumer Profile<br/>(Kafka listeners: 3 local / 18 prod concurrency)"]

    Kafka["Kafka<br/>(3 topics, manual ACK)"]
    API --> Kafka
    Kafka --> Consumer

    subgraph Data["Shared Data Layer"]
        MySQL[("MySQL<br/>(HikariCP: 2 local / max=60 prod)")]
        Mongo[("MongoDB<br/>(articles, caches)")]
        Redis[("Redis<br/>(JWT, pub/sub, locks)")]
        MinIO[("MinIO / COS<br/>(S3 files)")]
    end

    API & Consumer --> Data
```

> **Configuration Note (`application.yml` vs. Production Helm):** Base repository defaults in `application.yml` are intentionally tiny for local development (`HikariCP maximumPoolSize=2`, `Undertow worker-threads=64`, `Kafka concurrency=3/node`), whereas production K8s deployments override these via `values-production.yaml` (`7` backend replicas, `HikariCP min=20 / max=60`, `Undertow workers=128`, `18` translation partitions & `concurrency=18/node` — see [OPERATIONS_ANALYSIS.md](./OPERATIONS_ANALYSIS.md) Section 3.5).

### 1.2 External Service Dependencies

| Service                   | Purpose                                     | Protocol       | Timeout  |
| ------------------------- | ------------------------------------------- | -------------- | -------- |
| **LLM Service**           | Doc search, summarization, query rewriting  | HTTP/REST      | 30 min   |
| **Translation Service**   | File translation (Word/Excel/PDF/PPT)       | HTTP/SSE       | 24 hours |
| **Deep Research Service** | Research report generation                  | HTTP/SSE       | 30 min   |
| **Gotenberg**             | PDF conversion via LibreOffice/Chromium     | HTTP/Multipart | 30 min   |
| **PubMed/NCBI**           | Academic article metadata & citations       | HTTP/REST      | 30 min   |
| **WeChat MP + Mini-app**  | OAuth login, notifications                  | HTTPS          | Default  |
| **Wilddata Pay**          | Payment gateway (WeChat Pay, Alipay)        | HTTP/REST      | 30 min   |
| **Strapi CMS**            | Content management for sharing              | HTTP/REST      | 5 min    |
| **File Download Proxy**   | External file retrieval with fallback chain | HTTP           | 30s      |

### 1.3 Key Design Decisions

- **API/Consumer profile split**: Same codebase, different Spring profiles. API handles HTTP requests; Consumer handles Kafka messages. Deployed as separate K8s workloads for independent scaling.
- **Kafka for async task processing**: Long-running tasks (translation up to 24h, research up to 30min) are queued via Kafka with manual ACK for at-least-once delivery.
- **SSE + Redis pub/sub for real-time progress**: Clients connect via SSE to the API pod; Consumer publishes events to Redis pub/sub; API pod relays them to clients.
- **Three-stage point system**: Points go through `award → freeze → consume/rollback → expire`. Freezing prevents overselling during long-running async tasks. Rollback restores points on failure.
- **TransactionSynchronization for Kafka**: Kafka messages are sent only after DB transaction commits, preventing orphan messages.

---

## 2. Core Business Flows

### 2.1 File Translation Flow

```mermaid
flowchart TD
    U["User Upload"] --> Pre["Pre-translate<br/>(extract metadata, calculate cost)"]
    Pre --> Freeze["Freeze Points"]
    Freeze --> Commit["DB Commit + Kafka Send<br/>(TransactionSynchronization)"]
    Commit --> Cons["Consumer picks up message"]
    Cons --> Conc["Concurrency Check via Redis<br/>(3 for members, 1 for free users)"]
    Conc --> HC["Health Check on Translation Service"]
    HC --> Stream["Stream translation via external service"]
    Stream --> Upload["Upload result to MinIO / COS"]
    Upload --> Done["Update session status -&gt; ACK Kafka"]
    Stream -.->|"On failure"| Fail["Rollback points, set ERROR status, no ACK (Kafka retries)"]
```

### 2.2 Deep Research Flow

```mermaid
flowchart LR
    Q["User Query"] --> S1["Create session &amp;<br/>Freeze ~1000 points"]
    S1 --> S2["Send to Kafka<br/>DEEP_RESEARCH_TOPIC"]
    S2 --> S3["Consumer calls external<br/>Deep Research Service"]
    S3 --> S4["Events streamed via<br/>Redis Pub/Sub"]
    S4 --> S5["API Pod relays events<br/>to client via SSE"]
    S5 --> S6["Generate Markdown/DOCX,<br/>save to MinIO"]
    S6 --> S7["Consume actual points &amp;<br/>unfreeze remainder"]
```

### 2.3 Payment Flow

```mermaid
flowchart TD
    O1["Create Order (OrderTab, status=WAITING)"] --> O2["Call Wilddata Pay &amp; return payment URL"]
    O2 --> O3["User pays via WeChat / Alipay"]
    O3 --> O4["Payment gateway sends callback"]
    O4 --> O5["Idempotency check &amp; Conditional update: WAITING -&gt; SUCCESS"]
    O5 --> O6["Allocate benefits (points / membership / API credits)"]
    O6 -.->|"On refund callback"| O7["Withdraw benefits (FIFO)"]
```

### 2.4 Points Lifecycle

```
AWARD (purchase/membership/free/earned)
  → FREEZE (reserve for pending operation)
  → CONSUME (deduct after success) or ROLLBACK (restore on failure)
  → EXPIRE (hourly cron via ShedLock, soft delete)
```

---

## 3. Current Issues

### 3.1 Critical

#### MySQL connection pool sizing (`application.yml` default = 2 vs. prod `max=60` x 7 pods)

In base `application.yml`, HikariCP `maximumPoolSize` defaults to `2` alongside `64` Undertow worker threads — if deployed without Helm overrides, 62 threads block waiting for a JDBC connection. Conversely, in production (`values-production.yaml`), `max=60` across `7` API pods + `1` Consumer pod can open up to `480` concurrent connections against a single Docker-Compose MySQL instance (`max_connections` risk). Pool sizing should be right-sized per pod (`20-30`) and paired with `leakDetectionThreshold` + read replicas.

#### No circuit breakers on external services

6+ external HTTP dependencies (LLM, Translation, Gotenberg, PubMed, Payment, Strapi) have no circuit breaker or fallback. If the LLM service goes down, all requests to it will hang for up to 30 minutes, exhausting thread pools and cascading failures to unrelated endpoints.

#### Point system race conditions

Recent git history shows a bug fix for "double refund consumer points". The point operations lack pessimistic locking (`SELECT ... FOR UPDATE`) or optimistic locking (version fields). Concurrent requests on the same user's points can produce inconsistent balances.

### 3.2 High

#### No distributed tracing or metrics

No Micrometer/Prometheus metrics, no SkyWalking/OpenTelemetry tracing. In a multi-pod K8s deployment with async Kafka flows, diagnosing latency or failures across API → Kafka → Consumer → External Service is essentially guesswork.

#### SSE memory leak & timeout mismatch risk (`SseEmitter(2h)` vs. Spring MVC `50m`)

SSE emitters are stored in a nested `ConcurrentHashMap<drid, ConcurrentHashMap<clientId, SseEmitter>>`. Deep Research explicitly instantiates `new SseEmitter(7_200_000L)` (**2 hours**), whereas `spring.mvc.async.request-timeout` in `application.yml` is set to `3_000_000` (**50 minutes**, which only governs default no-arg `SseEmitter()` instances while explicit constructor timeouts override it). Worse, if clients disconnect silently behind NAT/proxies without TCP FIN/RST before any write occurs, `onCompletion`/`onTimeout`/`onError` callbacks do not fire immediately, leaving stale emitters in memory with no periodic heartbeat or sweep eviction.

#### Redis as single point of failure for real-time features

SSE event relay, JWT validation, active task counting, and stop signals all depend on a single Redis instance. Redis downtime breaks all real-time features simultaneously.

#### Kafka consumer concurrency & busy-wait slot polling

Base `application.yml` sets listener concurrency to `3` per node (overridden to `18` in `values-production.yaml`), while `fileTranslationExecutor` allows `core=30, max=50` worker threads. Because Kafka messages are manually ACKed as soon as they are handed off to `CompletableFuture.runAsync(...)`, non-premium users (limited to `1` concurrent task) whose excess tasks poll Redis every 2 seconds tie up `fileTranslationExecutor` threads indefinitely and risk losing in-flight tasks if the pod restarts after early ACK.

### 3.3 Medium

#### No database migration tool

No Flyway or Liquibase detected. Schema changes are manual, making deployments error-prone and hard to roll back.

#### God classes

`FileTranslationServiceImpl` is 1,003 lines; `AdminController` is 1,095 lines. These violate single responsibility and are hard to test/maintain.

#### Inconsistent thread pool rejection policies

Some pools use `AbortPolicy` (throw exception), others use `CallerRunsPolicy` (block caller). This creates unpredictable behavior under load.

---

## 4. What's Done Well

### 4.1 Transactional Safety: Deferred Kafka Send

Kafka messages are sent **only after the DB transaction commits** using `TransactionSynchronizationManager`. This prevents a critical failure mode: if the transaction rolls back, no orphan Kafka message is produced. Without this, a consumer could process a message for data that never got persisted.

```java
// FileTranslationServiceImpl.java:421
TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
    @Override
    public void afterCommit() {
        fileTranslateTaskProducer.sendTranslateTask(uid, fileTranslationSessionId);
    }
});
```

This pattern is used consistently across file translation, deep research, and payment notification flows.

### 4.2 Three-Stage Point Lifecycle (Freeze → Consume → Rollback)

The point system solves a hard problem: how to bill users for async operations that may take hours and may fail. The solution is a **reservation pattern**:

1. **Freeze** — Reserve estimated points before starting the task. Points that expire soonest are frozen first (FIFO fairness). This prevents overselling if the user starts multiple tasks concurrently.
2. **Consume** — Deduct from frozen points after the task succeeds. Each deduction is recorded in `UserConsumedPointTab` with an audit trail linking back to the source pool.
3. **Rollback** — If the task fails, restore frozen points to their original pools and create a reversal record. The `uprid` (point record ID) links the entire chain for traceability.

This design ensures **no points are lost** regardless of whether the async task succeeds, fails, or times out.

```html preview title="Two-Phase FIFO Credit Ledger (Freeze -> Consume -> Rollback) & Optimistic Lock Simulator"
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
    font-size: 13px; line-height: 1.45;
  }
  .wrap { padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
  .toolbar {
    background: var(--panel); border: 1px solid var(--border); border-radius: 10px;
    padding: 10px 12px; display: flex; flex-wrap: wrap; gap: 8px;
    align-items: center; justify-content: space-between;
  }
  .btn-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .btn {
    appearance: none; border: 1px solid var(--border); background: var(--panel-alt);
    color: var(--ink); border-radius: 7px; padding: 6px 10px; font-size: 12px;
    font-weight: 600; cursor: pointer; transition: all 0.15s ease;
  }
  .btn:hover:not(:disabled) { border-color: var(--accent); }
  .btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .btn.primary { background: var(--accent); color: #ffffff; border-color: var(--accent); }
  .btn.lock-on { background: var(--good); color: #ffffff; border-color: var(--good); }
  .btn.lock-off { background: var(--bad); color: #ffffff; border-color: var(--bad); }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 10px 12px;
  }
  .audit-bar {
    background: var(--panel-alt); border: 1px solid var(--border); border-radius: 8px;
    padding: 7px 10px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px; color: var(--ink); font-variant-numeric: tabular-nums;
  }
  .metrics {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 145px), 1fr));
    gap: 8px;
  }
  .kpi {
    background: var(--panel); border: 1px solid var(--border); border-radius: 8px;
    padding: 8px 10px; font-variant-numeric: tabular-nums;
  }
  .kpi .k-label { font-size: 11px; color: var(--muted); }
  .kpi .k-val { font-size: 16px; font-weight: 700; margin-top: 2px; }
  .kpi .k-sub { font-size: 11px; color: var(--muted); margin-top: 1px; }
  .good { color: var(--good); }
  .warn { color: var(--warn); }
  .bad { color: var(--bad); }
</style>
</head>
<body>
<div class="wrap">
  <div class="toolbar">
    <div class="btn-row">
      <button class="btn primary" id="btn-freeze" type="button">1. Freeze 750 pts (Research)</button>
      <button class="btn" id="btn-consume" type="button" disabled>2. Settle 520 pts (Unfreeze 230)</button>
      <button class="btn" id="btn-rollback" type="button" disabled>3. Fail -&gt; Rollback 750</button>
      <button class="btn" id="btn-race" type="button">4. Concurrent 2&times;1100 Race</button>
      <button class="btn" id="btn-reset" type="button">Reset</button>
    </div>
    <div class="btn-row">
      <button class="btn lock-on" id="btn-lock" type="button">Optimistic Lock (WHERE version=?): ON</button>
    </div>
  </div>

  <div class="card">
    <svg viewBox="0 0 860 222" width="100%" height="auto" role="img" aria-label="FIFO Expiring Credit Pools in user_available_point_tab and user_frozen_point_tab">
      <text x="14" y="18" fill="var(--ink)" font-size="12" font-weight="700">user_available_point_tab (Ordered by expire_time ASC — Earliest Expiring Drained First)</text>
      <text x="846" y="18" text-anchor="end" fill="var(--muted)" font-size="11">Green = Available | Amber = Frozen | Gray = Consumed | Red = Race Overdraft</text>

      <!-- 3 FIFO Pool Rows -->
      <g id="pool-rows" transform="translate(14, 30)"></g>

      <!-- Lifecycle State Machine Footer -->
      <line x1="14" y1="176" x2="846" y2="176" stroke="var(--border)" stroke-width="1" />
      <g transform="translate(14, 186)" font-size="11.5" font-weight="700">
        <rect id="st-idle" x="0" y="0" width="145" height="28" rx="6" fill="var(--panel-alt)" stroke="var(--border)" />
        <text x="72.5" y="18" text-anchor="middle" fill="var(--ink)">AWARDED (Pools Ready)</text>

        <text x="161" y="18" text-anchor="middle" fill="var(--muted)">&rarr;</text>
        <rect id="st-frozen" x="176" y="0" width="190" height="28" rx="6" fill="var(--panel-alt)" stroke="var(--border)" />
        <text x="271" y="18" text-anchor="middle" fill="var(--ink)">FROZEN (user_frozen_point_tab)</text>

        <text x="382" y="18" text-anchor="middle" fill="var(--muted)">&rarr;</text>
        <rect id="st-consumed" x="398" y="0" width="210" height="28" rx="6" fill="var(--panel-alt)" stroke="var(--border)" />
        <text x="503" y="18" text-anchor="middle" fill="var(--ink)">CONSUMED (uprid Settled)</text>

        <text x="622" y="18" text-anchor="middle" fill="var(--muted)">/</text>
        <rect id="st-rolled" x="636" y="0" width="196" height="28" rx="6" fill="var(--panel-alt)" stroke="var(--border)" />
        <text x="734" y="18" text-anchor="middle" fill="var(--ink)">ROLLED BACK (0 Loss)</text>
      </g>
    </svg>

    <div class="audit-bar" id="audit-log">
      [SQL / uprid Audit] Ready: 3 active credit pools totaling 1,900 pts (SIGN_UP exp +2d, MEMBERSHIP exp +6d, PACKAGE exp +28d).
    </div>
  </div>

  <div class="metrics">
    <div class="kpi">
      <div class="k-label">Available Balance</div>
      <div class="k-val good" id="kpi-avail">1,900 pts</div>
      <div class="k-sub" id="kpi-avail-sub">Unencumbered across 3 pools</div>
    </div>
    <div class="kpi">
      <div class="k-label">Frozen Reservation</div>
      <div class="k-val" id="kpi-frozen">0 pts</div>
      <div class="k-sub" id="kpi-frozen-sub">No active Kafka task</div>
    </div>
    <div class="kpi">
      <div class="k-label">Settled / Consumed</div>
      <div class="k-val" id="kpi-consumed">0 pts</div>
      <div class="k-sub" id="kpi-consumed-sub">user_consumed_point_tab</div>
    </div>
    <div class="kpi">
      <div class="k-label">Ledger Invariant Check</div>
      <div class="k-val good" id="kpi-inv">CONSERVED (1,900)</div>
      <div class="k-sub" id="kpi-inv-sub">avail + frozen + consumed == 1,900</div>
    </div>
  </div>
</div>

<script>
(function() {
  var optimisticLock = true;
  var pools = [];
  var phase = 'idle'; // idle | frozen | consumed | rolled | race_bad | race_good
  var auditMsg = '';

  function initPools() {
    pools = [
      { id: 'pool_1', name: 'SIGN_UP Bonus', exp: 'exp +2d (FIFO #1)', cap: 300, avail: 300, frozen: 0, consumed: 0, overdraft: 0, ver: 1 },
      { id: 'pool_2', name: 'MEMBERSHIP Pack', exp: 'exp +6d (FIFO #2)', cap: 600, avail: 600, frozen: 0, consumed: 0, overdraft: 0, ver: 1 },
      { id: 'pool_3', name: 'POINT_PACKAGE', exp: 'exp +28d (FIFO #3)', cap: 1000, avail: 1000, frozen: 0, consumed: 0, overdraft: 0, ver: 1 }
    ];
    phase = 'idle';
    auditMsg = '[SQL / uprid Audit] Ready: 1,900 pts across 3 expiring buckets. Click "1. Freeze 750 pts" or "4. Concurrent 2x1100 Race".';
  }

  function doFreeze750() {
    initPools();
    var need = 750;
    for (var i = 0; i < pools.length && need > 0; i++) {
      var take = Math.min(pools[i].avail, need);
      if (take > 0) {
        pools[i].avail -= take;
        pools[i].frozen += take;
        pools[i].ver += 1;
        need -= take;
      }
    }
    phase = 'frozen';
    auditMsg = '[op_dr_881 | uprid=901] FIFO Freeze 750 pts -> drained 300 from SIGN_UP (v1->v2) + 450 from MEMBERSHIP (v1->v2) BEFORE TransactionSynchronization.afterCommit() Kafka send.';
    render();
  }

  function doConsume520() {
    if (phase !== 'frozen') return;
    // Actual cost = 520 pts; consume 300 from pool_1 + 220 from pool_2, unfreeze remaining 230 back to pool_2!
    var toConsume = 520;
    for (var i = 0; i < pools.length; i++) {
      if (pools[i].frozen > 0) {
        var used = Math.min(pools[i].frozen, toConsume);
        var refund = pools[i].frozen - used;
        pools[i].consumed += used;
        pools[i].avail += refund;
        pools[i].frozen = 0;
        pools[i].ver += 1;
        toConsume -= used;
      }
    }
    phase = 'consumed';
    auditMsg = '[op_dr_881 | uprid=902] Deep Research DONE: Consumed 520 pts FIFO (300 SIGN_UP + 220 MEMBERSHIP); auto-unfroze 230 unused pts back to MEMBERSHIP (v2->v3).';
    render();
  }

  function doRollback() {
    if (phase !== 'frozen') return;
    for (var i = 0; i < pools.length; i++) {
      if (pools[i].frozen > 0) {
        pools[i].avail += pools[i].frozen;
        pools[i].frozen = 0;
        pools[i].ver += 1;
      }
    }
    phase = 'rolled';
    auditMsg = '[op_dr_881 | uprid=903] Downstream Timeout -> pointService.rollbackPointRecord(): Restored 300 pts to SIGN_UP & 450 pts to MEMBERSHIP with original expiry dates intact.';
    render();
  }

  function doConcurrentRace() {
    initPools();
    // User has 1,900 total pts; fires TWO simultaneous 1,100-pt translation requests (total 2,200 > 1,900!)
    if (optimisticLock) {
      // Request A wins v1->v2, freezing 300 + 600 + 200 = 1,100 pts (800 avail left).
      // Request B sees version mismatch (0 rows updated), retries on fresh snapshot (800 avail < 1,100 exactAmount=true), and cleanly rejects!
      pools[0].avail = 0; pools[0].frozen = 300; pools[0].ver = 2;
      pools[1].avail = 0; pools[1].frozen = 600; pools[1].ver = 2;
      pools[2].avail = 800; pools[2].frozen = 200; pools[2].ver = 2;
      phase = 'race_good';
      auditMsg = '[Optimistic Lock SAVED] Req A committed 1,100 freeze (v1->v2). Concurrent Req B hit WHERE version=1 (0 rows), re-read 800 avail < 1,100 exactAmount=true -> Rejected cleanly (402 Insufficient Points)!';
    } else {
      // Both threads read stale snapshot (300, 600, 1000) without row lock or version check -> both freeze 1,100 pts = 2,200 frozen on 1,900 balance (-300 overdraft!)
      pools[0].avail = 0; pools[0].frozen = 300; pools[0].overdraft = 300;
      pools[1].avail = 0; pools[1].frozen = 600;
      pools[2].avail = 0; pools[2].frozen = 1000;
      phase = 'race_bad';
      auditMsg = '[TOCTOU CORRUPTION!] Without WHERE version=?, Req A & Req B both read stale balance=1,900 and each froze 1,100 pts -> 2,200 pts promised against 1,900 pts (-300 pt revenue leak)!';
    }
    render();
  }

  function render() {
    var g = document.getElementById('pool-rows');
    while (g.firstChild) g.removeChild(g.firstChild);

    var barMaxCap = 1000; // scale bars relative to largest pool (1000 pts) -> max width 500px
    pools.forEach(function(p, idx) {
      var y = idx * 46;
      var label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('x', '0');
      label.setAttribute('y', String(y + 16));
      label.setAttribute('fill', 'var(--ink)');
      label.setAttribute('font-size', '12');
      label.setAttribute('font-weight', '700');
      label.textContent = p.name;
      g.appendChild(label);

      var sub = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      sub.setAttribute('x', '0');
      sub.setAttribute('y', String(y + 31));
      sub.setAttribute('fill', 'var(--muted)');
      sub.setAttribute('font-size', '10.5');
      sub.textContent = p.exp + ' | ver=' + p.ver;
      g.appendChild(sub);

      var bx = 185;
      var totalTrackW = (p.cap / barMaxCap) * 460;
      var bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      bgRect.setAttribute('x', String(bx));
      bgRect.setAttribute('y', String(y + 4));
      bgRect.setAttribute('width', String(totalTrackW));
      bgRect.setAttribute('height', '28');
      bgRect.setAttribute('rx', '5');
      bgRect.setAttribute('fill', 'var(--panel-alt)');
      bgRect.setAttribute('stroke', 'var(--border)');
      g.appendChild(bgRect);

      var curX = bx;
      var parts = [
        { val: p.avail, color: 'var(--good)' },
        { val: p.frozen, color: 'var(--warn)' },
        { val: p.consumed, color: 'var(--muted)' }
      ];
      parts.forEach(function(seg) {
        if (seg.val <= 0) return;
        var w = (seg.val / barMaxCap) * 460;
        var sr = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        sr.setAttribute('x', String(curX));
        sr.setAttribute('y', String(y + 4));
        sr.setAttribute('width', String(w));
        sr.setAttribute('height', '28');
        sr.setAttribute('rx', '4');
        sr.setAttribute('fill', seg.color);
        sr.setAttribute('opacity', '0.88');
        g.appendChild(sr);
        curX += w;
      });

      if (p.overdraft > 0) {
        var ow = (p.overdraft / barMaxCap) * 460;
        var orRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        orRect.setAttribute('x', String(curX + 4));
        orRect.setAttribute('y', String(y + 4));
        orRect.setAttribute('width', String(ow));
        orRect.setAttribute('height', '28');
        orRect.setAttribute('rx', '4');
        orRect.setAttribute('fill', 'var(--bad)');
        g.appendChild(orRect);
      }

      var stat = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      stat.setAttribute('x', '832');
      stat.setAttribute('y', String(y + 22));
      stat.setAttribute('text-anchor', 'end');
      stat.setAttribute('fill', p.overdraft > 0 ? 'var(--bad)' : 'var(--ink)');
      stat.setAttribute('font-size', '11.5');
      stat.setAttribute('font-weight', '600');
      stat.textContent = p.overdraft > 0
        ? 'OVERDRAFT -' + p.overdraft + ' pts!'
        : 'avail:' + p.avail + ' | frz:' + p.frozen + ' | used:' + p.consumed;
      g.appendChild(stat);
    });

    // Highlight lifecycle node
    var mapNode = {
      idle: 'st-idle',
      frozen: 'st-frozen',
      race_good: 'st-frozen',
      race_bad: 'st-frozen',
      consumed: 'st-consumed',
      rolled: 'st-rolled'
    };
    ['st-idle', 'st-frozen', 'st-consumed', 'st-rolled'].forEach(function(id) {
      var el = document.getElementById(id);
      var active = mapNode[phase] === id;
      el.setAttribute('stroke', active ? (phase === 'race_bad' ? 'var(--bad)' : 'var(--accent)') : 'var(--border)');
      el.setAttribute('stroke-width', active ? '2.2' : '1');
    });

    document.getElementById('btn-consume').disabled = phase !== 'frozen';
    document.getElementById('btn-rollback').disabled = phase !== 'frozen';

    var lockBtn = document.getElementById('btn-lock');
    lockBtn.textContent = 'Optimistic Lock (WHERE version=?): ' + (optimisticLock ? 'ON' : 'OFF');
    lockBtn.className = 'btn ' + (optimisticLock ? 'lock-on' : 'lock-off');

    document.getElementById('audit-log').textContent = auditMsg;

    var sumAvail = 0, sumFrozen = 0, sumConsumed = 0, sumOver = 0;
    pools.forEach(function(p) {
      sumAvail += p.avail;
      sumFrozen += p.frozen + p.overdraft;
      sumConsumed += p.consumed;
      sumOver += p.overdraft;
    });

    document.getElementById('kpi-avail').textContent = sumAvail.toLocaleString() + ' pts';
    document.getElementById('kpi-frozen').textContent = sumFrozen.toLocaleString() + ' pts';
    document.getElementById('kpi-frozen').className = 'k-val ' + (sumOver > 0 ? 'bad' : (sumFrozen > 0 ? 'warn' : ''));
    document.getElementById('kpi-consumed').textContent = sumConsumed.toLocaleString() + ' pts';

    var inv = document.getElementById('kpi-inv');
    var totalAccounted = sumAvail + sumFrozen + sumConsumed;
    if (sumOver > 0) {
      inv.textContent = 'VIOLATED (' + totalAccounted.toLocaleString() + ' != 1,900)';
      inv.className = 'k-val bad';
      document.getElementById('kpi-inv-sub').textContent = 'Double-freeze oversold 300 pts!';
    } else {
      inv.textContent = 'CONSERVED (1,900)';
      inv.className = 'k-val good';
      document.getElementById('kpi-inv-sub').textContent = sumAvail + ' + ' + sumFrozen + ' + ' + sumConsumed + ' == 1,900';
    }
  }

  document.getElementById('btn-freeze').addEventListener('click', doFreeze750);
  document.getElementById('btn-consume').addEventListener('click', doConsume520);
  document.getElementById('btn-rollback').addEventListener('click', doRollback);
  document.getElementById('btn-race').addEventListener('click', doConcurrentRace);
  document.getElementById('btn-reset').addEventListener('click', function() { initPools(); render(); });
  document.getElementById('btn-lock').addEventListener('click', function() {
    optimisticLock = !optimisticLock;
    if (phase === 'race_good' || phase === 'race_bad') {
      doConcurrentRace();
    } else {
      render();
    }
  });

  initPools();
  render();
})();
</script>
</body>
</html>
```

### 4.3 Kafka Manual ACK with Point Rollback on Failure

Consumers use **manual acknowledgment** (`enable-auto-commit: false`, `ack-mode: manual`). The consumer offloads long-running work to a thread pool and ACKs immediately, keeping the Kafka poller unblocked. On task failure, the error handler:

1. Sets session status to `ERROR`
2. Rolls back consumed points via `pointService.rollbackPointRecord()`
3. Cleans up Redis stop signals and active task counters
4. Logs the error for debugging

This guarantees **no silent point loss** — every failure path restores the user's balance.

### 4.4 Redis-Based Concurrency Control with Stop Signals

File translation enforces per-user concurrency limits (3 for members, 1 for free users) via Redis atomic counters:

- `file_translation:active_tasks:{uid}` — Incremented on task start, decremented on completion, with a 24-hour TTL to prevent leaks.
- `file_translation:stop:{sessionId}` — A Redis key that acts as a cancellation flag. The consumer checks this key periodically, allowing users to cancel long-running tasks gracefully.

The stop signal is checked both **while waiting for a slot** and **during translation processing**, so cancellation is responsive regardless of where the task is in its lifecycle.

### 4.5 File Translation Deduplication

Two levels of deduplication avoid redundant work:

1. **Pre-translation cache**: If a file URL has been analyzed before (token count, language detection), the cached `FilePreTranslateInfoTab` is returned instead of re-calling the external service.
2. **Translation result reuse**: If the same file has been translated with the same target language and options, a new session is created pointing to the **existing translated file** — no Kafka message, no external service call. The user gets instant results.

This saves both compute cost and user wait time for popular documents.

### 4.6 Idempotent Payment Callbacks

Payment callbacks from WeChat/Alipay can arrive multiple times (network retries, webhook replays). The system handles this with:

1. **Conditional DB update**: `UPDATE ... SET status = SUCCESS WHERE status = WAITING`. If the row was already `SUCCESS`, the update affects 0 rows and the callback is silently ignored.
2. **Distributed lock + double-check**: The payment notification system acquires a Redis lock, then re-reads `notifyTimes` from the DB. If another request already processed the notification, it skips execution.
3. **Audit log**: Every callback attempt is recorded in `PayNotifyLogDO` regardless of whether it was a duplicate.

This ensures **exactly-once benefit allocation** (points/membership) even under concurrent callbacks.

### 4.7 Profile-Based Deployment for Independent Scaling

The same codebase runs in two modes via Spring profiles:

- `api` profile: Activates controllers, interceptors, SSE emitters. Deployed behind K8s Ingress. Scales based on HTTP request load.
- `consumer` profile: Activates `@KafkaListener` beans (annotated with `@Profile("consumer")`). Deployed as a separate K8s workload. Scales based on Kafka partition count and consumer lag.

This means a spike in translation jobs doesn't affect API response times, and a burst of API traffic doesn't starve Kafka consumers. Each workload has its own Helm chart with independent replica counts and resource limits.

### 4.8 Domain-Organized Exception Hierarchy

The exception system maps cleanly from code to HTTP response:

- `BusinessException` base class carries an `IResultCode` (code + message).
- Domain subclasses (`UserException`, `PaymentException`, `FileException`) provide factory methods like `UserException.userNotFound()`.
- `GlobalExceptionHandler` maps error code ranges to HTTP statuses automatically: 1000-1999 → 401, 2000-3999 → 400, 5000-5999 → 402, 100-199 → 502.
- Business exceptions log at `WARN` (expected), system exceptions at `ERROR` (unexpected).

This gives every API response a consistent `R<T>` shape with a domain-specific error code, making client-side error handling predictable.

### 4.9 @CurrentUid Annotation for Clean Controller Signatures

A custom `@CurrentUid` annotation with a `HandlerMethodArgumentResolver` injects the authenticated user ID directly into controller method parameters. Controllers never need to manually extract the user from the request or JWT token:

```java
@PostMapping("/start-translate")
public R<FileStartTranslateResp> startTranslate(@CurrentUid String uid, @RequestBody FileStartTranslationReq req) {
    return R.data(fileTranslationService.startTranslate(uid, req));
}
```

This eliminates boilerplate across all 26 controllers and ensures consistent user extraction.

### 4.10 Health Check Before Processing

Before starting a translation task, the consumer calls `/health-check` on the Translation Service with a 2-second timeout. If unhealthy, it retries every 5 seconds (logging every 30 seconds to avoid spam). The task also checks for stop signals while waiting, so users can cancel even during the health-check wait. This prevents wasting points on tasks that would immediately fail due to a downstream outage.

### 4.11 ShedLock for Distributed Cron Jobs

All scheduled jobs use **ShedLock** with JDBC-backed locking to prevent duplicate execution across K8s pods. Lock timing is externalized to properties (`lockAtMostFor`, `lockAtLeastFor`), allowing tuning without code changes. The `pullLatestDocs` job is additionally gated by `AppEnv.PROD`, preventing accidental execution in dev/staging environments.

---

## 5. How to Improve

### 5.1 Resilience: Circuit Breakers + Bulkheads

Add **Resilience4j** to wrap all external service calls:

```
External Call → Circuit Breaker → Timeout → Retry → Bulkhead → Service
```

- **Circuit breaker**: Open after 5 consecutive failures, half-open after 30s. Prevents thread exhaustion when a dependency is down.
- **Bulkhead**: Limit concurrent calls per external service (e.g., 10 for LLM, 5 for PubMed). Isolates failures so a slow PubMed API doesn't consume all threads.
- **Fallback**: Return cached results or graceful degradation messages instead of 500 errors.

### 5.2 Database: Connection Pool + Read Replicas

- Reconcile HikariCP sizing between base `application.yml` (raise local/default `maximumPoolSize` from `2` to `10-15`) and `values-production.yaml` (right-size per-pod `max=60` down to **20-30** per pod across 7 replicas so aggregate connections stay safely below MySQL `max_connections`; rule of thumb: `connections = (2 * CPU cores) + disk spindles`).
- Add a **MySQL read replica** for query-heavy operations (admin dashboard, point balance checks, session listings) via Spring's `AbstractRoutingDataSource`.
- Add **Flyway** for versioned schema migrations.

### 5.3 Point System: Idempotency + Locking

- Add **optimistic locking** (version column) on `UserAvailablePointTab`. Every update checks `WHERE version = ?` and increments it.
- Make point operations **idempotent** using a deduplication key (e.g., `operationId + operationType`). If the same freeze/consume/rollback is called twice, the second call is a no-op.
- Alternatively, use **Redis distributed lock** per user ID for point mutations to serialize concurrent requests.

### 5.4 Observability: Metrics + Tracing + Alerting

```
Application → Micrometer → Prometheus → Grafana (dashboards + alerts)
           → OpenTelemetry → Jaeger (distributed tracing)
```

Key metrics to expose:

- HTTP request latency (p50, p95, p99) per endpoint
- Kafka consumer lag per topic/partition
- Thread pool utilization (active/queued/rejected)
- External service call latency and error rate (via Resilience4j metrics)
- SSE active connections count
- Point balance anomalies

### 5.5 SSE: Heartbeat + Cleanup + Scaling

- **Heartbeat**: Send a `:ping` comment every 15 seconds so half-open TCP drops trigger `IOException` -> `onError` cleanup promptly.
- **Periodic cleanup**: Schedule a task every 60 seconds to evict emitters older than their expected TTL.
- **Unify & shorten timeouts**: Eliminate the drift between `new SseEmitter(7_200_000L)` (2h) and `spring.mvc.async.request-timeout: 3_000_000` (50m) by standardizing on a **5-minute** emitter TTL paired with client-side auto-reconnect via `Last-Event-ID` (`last_event_id` replay is already backed by a 2h Redis List).
- **Scale-out**: Replace Redis Pub/Sub + local emitter state with Redis Streams (`XREAD BLOCK`) so reconnects and live tailing share a single unified log across API pods.

### 5.6 Kafka: Dead Letter Queue + Monitoring

- Add a **Dead Letter Topic (DLT)** for messages that fail after N retries. Currently, failed messages are silently dropped or retried indefinitely.
- Add **Kafka consumer lag monitoring** via Micrometer's Kafka metrics. Alert when lag exceeds a threshold (e.g., 100 messages or 5 minutes).
- Implement **backpressure**: Instead of polling Redis every 2 seconds for concurrency slots, use a semaphore-based approach within the consumer or partition assignment strategy.

### 5.7 Caching: Multi-Level + Invalidation

- Add **local cache (Caffeine)** as L1 in front of Redis (L2) for hot read paths like point balance lookups, user profiles, and product catalogs. This reduces Redis RTTs significantly.
- Define explicit **TTLs** for all `@Cacheable` entries (currently using default Redis TTL).
- Add **cache invalidation** on writes — currently caches are set-and-forget with no explicit invalidation strategy.

### 5.8 Service Decomposition (Long-term)

If the system continues to grow, consider extracting:

- **Point Service** → standalone microservice with its own DB (it already has a clear API boundary and handles financial data that needs strict consistency).
- **File Translation Orchestrator** → separate service that owns the Kafka consumer, translation state machine, and external service integration.
- **Notification Service** → centralize WeChat notifications, email, and SSE push into one service.

This reduces blast radius: a bug in file translation won't affect point operations or payment callbacks.

---

## 6. Summary

> Suppr is an AI research platform with a Spring Boot backend split into API and Consumer profiles, deployed on Kubernetes. It uses Kafka for async processing of long-running AI tasks (translation, research), SSE + Redis pub/sub for real-time progress streaming, and a three-stage point system (freeze → consume → rollback) for billing reliability. The main architectural gaps are: undersized connection pools, missing circuit breakers on 6+ external dependencies, no distributed tracing, and race conditions in the point system. Key improvements would be adding Resilience4j for fault isolation, increasing the DB pool, adding optimistic locking for points, and implementing observability with Micrometer + OpenTelemetry.
