# Production Incident Command & Legacy Rescue Architecture

Production reliability is not tested on quiet Tuesday afternoons; it is tested at `03:14 UTC` when checkout error rates jump from `0.02%` to `38%`, or on Day 14 after inheriting an undocumented, `18,000 QPS` billing monolith whose original authors departed three years ago. Both scenarios share the same underlying systems-engineering challenge: **making high-stakes control decisions under incomplete observability, non-linear queueing dynamics, and strict blast-radius constraints**.

Staff+ engineers do not survive these environments through heroism, tribal memory, or frantic `grep` sessions across 40 terminal panes. They survive by enforcing deterministic operating protocols across two tightly coupled disciplines:

1. **Incident Command & Live Triage (`应急指挥与止血`)**: Decoupling immediate customer bleed-stopping (**MTTM**) from root-cause forensics (**MTTR**), organizing responders under a strict Incident Command System (**ICS**), and applying information-theoretic binary search (**USE + RED + differential profiling**) to isolate faults in $O(\log_2 N)$ probes.
2. **Systemic Hardening & Legacy Rescue (`系统加固与遗留系统重构`)**: Converting post-incident discoveries into mechanical **forcing functions (`强约束机制`)** rather than fragile human checklists, and incrementally dismantling high-QPS legacy systems via **Characterization Tests**, **Strangler Fig routing (`绞杀者模式`)**, **Shadow Traffic (`流量镜像`)**, and **Expand-Contract** data migrations—never betting the company on a Big-Bang Rewrite.

---

## 1. The Physics of Incident Response: Minute-1 Bleed-Stopping vs Minute-10 Isolation

The single costliest instinct among senior engineers during a SEV-1 outage is **premature diagnosis**—attaching a debugger, reading stack traces, or debating database query plans while thousands of live customer requests fail every second. Under high throughput, the economics of an incident are governed strictly by **Mean Time to Mitigate (`MTTM`, 止血时间)**, not **Mean Time to Permanent Fix (`MTTR_perm`)**.

### 1.1 MTTM vs MTTR & Error-Budget Burn-Rate Math

Decompose total incident lifecycle duration into four non-overlapping intervals:

$$
\text{MTTR}_{\text{total}} = \underbrace{\text{MTTD}}_{\text{Detect}} + \underbrace{\text{MTTI}}_{\text{Ack \& Triage}} + \underbrace{\text{MTTM}}_{\text{Mitigate / Stop Bleed}} + \underbrace{\text{MTTR}_{\text{perm}}}_{\text{Permanent Code Fix}}
$$

Customer-facing availability depends on the first three terms—not the fourth (where $\text{MTTF}$ is Mean Time To Failure and $\text{MTBF} = \text{MTTF} + \text{MTTD} + \text{MTTI} + \text{MTTM}$):

$$
A_{\text{effective}} = \frac{\text{MTTF}}{\text{MTTF} + (\text{MTTD} + \text{MTTI} + \text{MTTM})}
$$

More concretely, define the **Customer Impact Integral** $I$ over an incident starting at $t_0$ and mitigated at $t_m = t_0 + \text{MTTM}$, where $\lambda(t)$ is request arrival rate (QPS), $e(t) \in [0, 1]$ is the user-visible failure ratio, and $v(t)$ is revenue or SLA penalty per failed request:

$$
I = \int_{t_0}^{t_m} \lambda(t) \cdot e(t) \cdot v(t) \, dt
$$

Consider a `10,000 QPS` payment gateway suffering a `25%` failure rate (`2,500 failed req/s`). Rolling back a suspect canary or flipping a feature-flag kill switch in **4 minutes** produces `600,000` failed requests. Spending **40 minutes** hunting for the exact mutex deadlock in production before rolling back produces **`6,000,000` failed requests**—a **$10\times$ larger blast radius**—while yielding zero additional diagnostic insight that could not have been captured from a 30-second heap/CPU snapshot taken right before rollback.

To translate outage severity into objective paging thresholds, SRE teams use **Error-Budget Burn Rate ($\beta$)**. Given a rolling SLO target $S$ (e.g., $S = 0.999$, error budget $B = 1 - S = 10^{-3}$) over compliance window $W$ (typically $30\text{ days} = 720\text{ hours}$), an observed error ratio $\epsilon$ burns budget at rate:

$$
\beta = \frac{\epsilon}{1 - S}, \qquad T_{\text{exhaust}} = \frac{W}{\beta}
$$

At $\beta = 14.4\times$ (an error ratio of $\epsilon = 1.44\%$ on a `99.9%` SLO), the service consumes **$2\%$ of its entire 30-day error budget in 1 hour** and will exhaust $100\%$ of the monthly budget in $50\text{ hours}$. Production alerting should never page on raw CPU spikes; it should page on **multi-window, multi-burn-rate SLO alerts** that require both a long window (budget significance) and a short confirmation window (1/12th of the long window, ensuring the alert auto-resolves promptly once mitigation lands):

```yaml
# Prometheus AlertingRule: Multi-Window, Multi-Burn-Rate SLO Paging (99.9% 30-day SLO)
groups:
  - name: slo-checkout-burn-rate
    rules:
      # Page (SEV-1): 2% of 30d error budget burned in 1h (burn rate = 14.4x)
      - alert: CheckoutHighErrorBurnRateCritical
        expr: |
          (
            sum(rate(http_requests_total{service="checkout",code=~"5.."}[1h]))
            /
            sum(rate(http_requests_total{service="checkout"}[1h]))
          ) > (14.4 * 0.001)
          and
          (
            sum(rate(http_requests_total{service="checkout",code=~"5.."}[5m]))
            /
            sum(rate(http_requests_total{service="checkout"}[5m]))
          ) > (14.4 * 0.001)
        labels:
          severity: sev1
          team: payments-core
        annotations:
          summary: "Checkout burning 30d error budget at >14.4x (exhaustion in <50h)"
          runbook_url: "https://runbooks.internal/checkout/minute-1-mitigation"

      # Page (SEV-2): 5% of 30d error budget burned in 6h (burn rate = 6x)
      - alert: CheckoutErrorBurnRateHigh
        expr: |
          (
            sum(rate(http_requests_total{service="checkout",code=~"5.."}[6h]))
            /
            sum(rate(http_requests_total{service="checkout"}[6h]))
          ) > (6 * 0.001)
          and
          (
            sum(rate(http_requests_total{service="checkout",code=~"5.."}[30m]))
            /
            sum(rate(http_requests_total{service="checkout"}[30m]))
          ) > (6 * 0.001)
        labels:
          severity: sev2
          team: payments-core
```

> [!IMPORTANT]
> **The Golden Rule of Evidence Preservation Before Rollback**: Mitigating first does *not* mean destroying forensic evidence. A disciplined Ops Lead executes a **30-second forensic capture** (one `pprof` CPU/goroutine/heap dump, one `perf` sample, or draining *one* unhealthy pod out of the load balancer via label removal while keeping the container alive as a "quarantined specimen") and *immediately* rolls back or drains the remaining 99% of the fleet. You save the customer in Minute 2 and perform the autopsy on the quarantined instance in Minute 20.

---

### 1.2 Minute-10 Binary-Search Isolation: USE + RED + Differential Flamegraphs

When blind mitigation levers (recent deploy rollback, feature-flag kill switch, regional drain) fail to restore health—or once the bleed is stopped and you must isolate the fault—switch from **bleed-stopping** to **information-theoretic binary search**.

Suppose a request traverses $N$ candidate subsystems (DNS -> Edge CDN -> L7 Ingress -> Auth Middleware -> App Runtime -> Connection Pool -> Primary DB -> Storage IOPS). Randomly inspecting logs across components scales linearly as $O(N)$ and falls prey to confirmation bias. Designing each diagnostic probe to bisect the remaining hypothesis space in half delivers $1\text{ bit}$ of Shannon information per probe, isolating the broken layer in:

$$
k = \lceil \log_2 N \rceil \text{ probes}
$$

For $N = 64$ services, queues, and host subsystems, disciplined bisection converges in **at most 6 probes**. Staff engineers execute this bisection by combining three orthogonal observability lenses:

| Diagnostic Framework | Primary Scope & Granularity | Core Signals Measured | Failure Modes Exposed | Blind Spots (Must Pair With) |
| :--- | :--- | :--- | :--- | :--- |
| **RED Method** (Tom Wilkie) | Request-driven microservices, RPCs, API gateways (outside-in user experience) | **R**ate (QPS), **E**rrors (`4xx`/`5xx`/gRPC codes), **D**uration (tail latency histograms `p95`/`p99`/`p99.9`) | Traffic spikes, cascading timeouts, downstream dependency brownouts, SLA burn | Cannot tell *why* latency rose (CPU vs lock vs I/O vs GC pause) |
| **USE Method** (Brendan Gregg) | Physical/virtual infrastructure & runtime pools (inside-out resource saturation) | **U**tilization (`%` busy), **S**aturation (queue depth / stall time), **E**rrors (NIC drops, OOM kills, ECC) | Run-queue starvation, Linux `PSI` memory thrash, `somaxconn` SYN drops, connection-pool exhaustion | Misses logical bugs (infinite retry loops, bad SQL semantics) when hardware is idle |
| **Differential Profiling & eBPF** | Code-path & kernel execution deltas (good baseline vs degraded canary/incident) | On-CPU sample delta (`perf` + `difffolded.pl`), Off-CPU wait stacks (`offcputime-bpfcc`), lock/alloc diffs | Regressed hot loops, regex catastrophic backtracking, futex convoys, unindexed DB round-trips | Requires comparable baseline profile or healthy sibling pod; sampling overhead if misconfigured |

#### Minute-10 Live Triage Command Deck (Linux 5.x/6.x + eBPF + PostgreSQL)

Rather than guessing whether an incident is CPU-bound, memory-thrashing, network-backlog-dropped, or lock-contended, run this 60-second USE + Differential Profiling triage sequence:

```bash
# 1. Linux PSI (Pressure Stall Information, Kernel 4.20+): instantaneous CPU/RAM/IO saturation
#    'some' = >=1 runnable task stalled; 'full' = ALL non-idle tasks stalled simultaneously
head -n 3 /proc/pressure/cpu /proc/pressure/memory /proc/pressure/io

# 2. Scheduler run-queue saturation, context-switch storms & swap thrashing (1s intervals)
vmstat 1 5
mpstat -P ALL 1 3

# 3. Socket listen-backlog overflows & TCP retransmit/drop counters (silent tail-latency killer)
ss -lnt '( sport = :8080 )'   # Compare Recv-Q against Send-Q (listen backlog cap)
nstat -az TcpExtListenOverflows TcpExtListenDrops TcpRetransSegs TcpExtTCPTimeouts

# 4. On-CPU Differential Flamegraph: compare healthy baseline pod vs degraded canary pod
#    -F 99 (non-divisor of 100 Hz timer avoids lockstep aliasing); use --call-graph fp if built
#    with -fno-omit-frame-pointer, or --call-graph dwarf (higher overhead) when omitted.
perf record -F 99 -p "$(pgrep -n checkout-api)" -g --call-graph fp -o baseline.data -- sleep 30
perf record -F 99 -p "$(pgrep -n checkout-api)" -g --call-graph fp -o incident.data -- sleep 30

perf script -i baseline.data | stackcollapse-perf.pl > baseline.folded
perf script -i incident.data | stackcollapse-perf.pl > incident.folded
# Red frames = CPU regression in incident; Blue frames = reduced/absent in incident
difffolded.pl baseline.folded incident.folded \
  | flamegraph.pl --title="Checkout API On-CPU Diff (Incident vs Baseline)" > diff-cpu.svg

# 5. Off-CPU Blocking Flamegraph (eBPF/BCC): reveals futex locks, epoll waits, disk fsync stalls
#    Essential when RED p99 jumps from 40ms -> 2,400ms while CPU utilization stays < 15%!
sudo offcputime-bpfcc -df -p "$(pgrep -n checkout-api)" 15 \
  | flamegraph.pl --color=io --title="Checkout API Off-CPU Wait Stacks" > offcpu.svg
```

When RED telemetry shows latency concentrating at the database tier while app CPU is idle, inspect PostgreSQL lock chains and wait events directly—never guess from ORM logs:

```sql
-- Minute-10 PostgreSQL Lock-Chain & Wait-Event Bisection (PG 13+)
SELECT
    a.pid,
    a.usename,
    a.application_name,
    a.state,
    a.wait_event_type,
    a.wait_event,
    round(extract(epoch FROM (now() - a.xact_start))::numeric, 2) AS xact_age_s,
    round(extract(epoch FROM (now() - a.query_start))::numeric, 2) AS query_age_s,
    pg_blocking_pids(a.pid) AS blocked_by_pids,
    left(regexp_replace(a.query, '\s+', ' ', 'g'), 140) AS query_snippet
FROM pg_stat_activity a
WHERE a.state <> 'idle'
  AND a.pid <> pg_backend_pid()
ORDER BY xact_age_s DESC NULLS LAST
LIMIT 25;
```

> [!WARNING]
> **Watch for `idle in transaction` Lock Holders**: A classic PostgreSQL outage occurs when an application opens a transaction, acquires a `RowExclusiveLock` or `AccessShareLock`, then stalls calling an external HTTP API without a timeout. In `pg_stat_activity`, the root blocker shows `state = 'idle in transaction'` while an `ALTER TABLE` waiting for `AccessExclusiveLock` queues every subsequent `SELECT` behind it (`Lock` / `relation`). Terminating the single `idle in transaction` blocker via `SELECT pg_terminate_backend(<pid>);` clears hundreds of queued sessions instantaneously.

---

## 2. Incident Command Architecture, OODA Tempo & Blast-Radius Containment

Ad-hoc war rooms fail predictably: twelve engineers talk over one another on Zoom, three people independently trigger conflicting Kubernetes rollbacks, executives DM the person typing `kubectl` asking for an ETA, and nobody records timestamps for the postmortem. High-reliability engineering organizations adopt the **Incident Command System (`ICS`)**—adapted from wildland firefighting—to compress coordination overhead and protect responder working memory.

```html preview title="Incident Command Architecture, OODA Tempo & Blast-Radiu"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Incident Command Architecture, OODA Tempo &amp; Blast-Radiu</title>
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
    svg { display: block; width: 100%; min-width: 972px; }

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
    <h1>Incident Command Architecture, OODA Tempo &amp; Blast-Radiu</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 972 2348" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">Incident Command Architecture, OODA Tempo &amp; Blast-Radiu</title>
        <desc id="00-readme-0-0-desc">Architecture diagram for 2. Incident Command Architecture, OODA Tempo &amp; Blast-Radiu illustrating relationships across SLO Multi-Burn Alert / Customer Report (t = 0m), Severity Triage &amp; War-Room Spin-Up (t &lt;= 2m), Inciden</desc>
        <defs>
          <pattern id="00-readme-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="352" y="1304" width="264" height="444" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="364" y="1308" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="430" y="1317" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">TRACK B: MINUTE-10 BI…</text>
        <path class="dd-line-muted" d="M 486,144 V 177 Q 486,180 489,180 H 489 Q 492,180 492,183 V 248" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 496,304 V 333 Q 496,340 489,340 H 489 Q 482,340 482,347 V 408" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 528,468 V 496 Q 528,504 536,504 H 746 Q 754,504 754,512 V 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 428,468 V 512 Q 428,520 420,520 H 248 Q 240,520 240,528 V 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 478,468 V 528 Q 478,536 486,536 H 500 Q 508,536 508,544 V 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 758,664 V 692 Q 758,700 750,700 H 482 Q 474,700 474,708 V 768" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 447,836 V 864 Q 447,872 455,872 H 481 Q 489,872 489,880 V 956" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 484,1012 V 1040 Q 484,1048 492,1048 H 492 Q 500,1048 500,1056 V 1116" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 521,836 V 880 Q 521,888 529,888 H 860 Q 868,888 868,896 V 1208 Q 868,1216 860,1216 H 547 Q 539,1216 539,1224 V 1332" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 461,1180 V 1224 Q 461,1232 469,1232 H 476 Q 484,1232 484,1240 V 1332" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 484,1388 V 1492" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 484,1548 V 1576 Q 484,1584 492,1584 H 523 Q 531,1584 531,1592 V 1668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 465,1668 V 1608 Q 465,1600 457,1600 H 112 Q 104,1600 104,1592 V 1256 Q 104,1248 112,1248 H 421 Q 429,1248 429,1256 V 1332" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 515,1180 V 1256 Q 515,1264 523,1264 H 533 a 6,6 0 0,1 12,0 H 876 Q 884,1264 884,1272 V 1760 Q 884,1768 876,1768 H 532 Q 524,1768 524,1776 V 1852" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 486,1732 V 1776 Q 486,1784 478,1784 H 466 Q 458,1784 458,1792 V 1852" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 486,1908 V 1944 H 484 V 2012" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 484,2088 V 2116 Q 484,2124 492,2124 H 503 Q 511,2124 511,2132 V 2208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 437,2208 V 2148 Q 437,2140 429,2140 H 96 Q 88,2140 88,2132 V 32 Q 88,24 96,24 H 478 Q 486,24 486,32 V 88" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 496,304 V 333 Q 496,340 489,340 H 489 Q 482,340 482,347 V 408"/>
        <rect class="dd-mask" x="497" y="908" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="547" y="917" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES: SAFE LEVER…</text>
        <rect class="dd-mask" x="644" y="869" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="694" y="878" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO OBVIOUS LEVER</text>
        <rect class="dd-mask" x="492" y="1276" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="542" y="1285" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO: STILL BLEED…</text>
        <rect class="dd-mask" x="234" y="1581" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="284" y="1590" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO: ITERATE OOD…</text>
        <rect class="dd-mask" x="776" y="1510" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="826" y="1519" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES: CUSTOMER S…</text>
        <rect class="dd-mask" x="466" y="1812" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="516" y="1821" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES: CUSTOMER S…</text>
        <rect class="dd-mask" x="96" y="1076" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="144" y="1085" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HARDENS SYSTEM…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: SLO Multi-Burn Alert / Customer Report (t = 0m), Severity Triage &amp; War-">
          <rect class="dd-mask" x="380" y="88" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="380" y="88" width="212" height="56" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="486" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SLO Multi-Burn Alert /</text>
          <text class="dd-txt-ink" x="486" y="128" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Customer Report (t = 0m)</text>
          <rect class="dd-mask" x="376" y="248" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="248" width="224" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="273" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Severity Triage &amp; War-Room</text>
          <text class="dd-txt-ink" x="488" y="288" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Spin-Up (t &lt;= 2m)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Incident Commander (IC), Operations Lead (Ops), Communications Lead (Co">
          <rect class="dd-mask" x="380" y="408" width="212" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="380" y="408" width="212" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="486" y="434" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Incident Commander (IC)</text>
          <text class="dd-txt-muted" x="486" y="452" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Sole Decision Authority &amp; Tempo</text>
          <rect class="dd-mask" x="660" y="604" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="660" y="604" width="188" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="754" y="630" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Operations Lead (Ops)</text>
          <text class="dd-txt-muted" x="754" y="648" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Hands-on-Keyboard Execution</text>
          <rect class="dd-mask" x="124" y="604" width="232" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="124" y="604" width="232" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="240" y="630" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Communications Lead (Comms)</text>
          <text class="dd-txt-muted" x="240" y="648" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Statuspage / Execs / Support</text>
          <rect class="dd-mask" x="408" y="604" width="200" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="408" y="604" width="200" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="508" y="630" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scribe / SME Liaison</text>
          <text class="dd-txt-muted" x="508" y="648" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">UTC Timeline &amp; Hypothesis Log</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Recent Change / Flag / Zone Fault?">
          <rect class="dd-mask" x="368" y="768" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="768" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="774" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="396" y="783" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="484" y="806" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Recent Change / Flag / Zone</text>
          <text class="dd-txt-ink" x="484" y="821" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fault?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 30s Forensic Capture + Rollback / Kill Switch / Dr…, Burn Rate Dropping">
          <rect class="dd-mask" x="368" y="956" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="956" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="484" y="981" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">30s Forensic Capture +</text>
          <text class="dd-txt-ink" x="484" y="996" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rollback / Kill Switch / Dr…</text>
          <rect class="dd-mask" x="400" y="1116" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="1116" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="1122" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="428" y="1131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="488" y="1159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Burn Rate Dropping?</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Bisect via RED + USE + eBPF / DB Lock Chains, Load Shedding / Circuit B">
          <rect class="dd-mask" x="368" y="1332" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="1332" width="232" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="484" y="1357" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Bisect via RED + USE + eBPF</text>
          <text class="dd-txt-ink" x="484" y="1372" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">/ DB Lock Chains</text>
          <rect class="dd-mask" x="368" y="1492" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="1492" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="484" y="1517" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Shedding / Circuit</text>
          <text class="dd-txt-ink" x="484" y="1532" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Break / Targeted Remediation</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: SLIs Restored Below SLO?">
          <rect class="dd-mask" x="380" y="1668" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="380" y="1668" width="212" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="388" y="1674" width="40" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="408" y="1683" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="486" y="1711" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SLIs Restored Below SLO?</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Incident Mitigated (MTTM Clock Stops), Blameless Postmortem (48h SLA)">
          <rect class="dd-mask" x="380" y="1852" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="380" y="1852" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="486" y="1877" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Incident Mitigated (MTTM</text>
          <text class="dd-txt-ink" x="486" y="1892" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Clock Stops)</text>
          <rect class="dd-mask" x="368" y="2012" width="232" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="2012" width="232" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="484" y="2039" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Blameless Postmortem (48h</text>
          <text class="dd-txt-ink" x="484" y="2054" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SLA)</text>
          <text class="dd-txt-muted" x="484" y="2072" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Swiss-Cheese &amp; Contributing Factors</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Systemic Forcing Functions (CI Gates / Guardrails / Ch…">
          <rect class="dd-mask" x="368" y="2208" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="368" y="2208" width="232" height="56" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="484" y="2233" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Systemic Forcing Functions</text>
          <text class="dd-txt-ink" x="484" y="2248" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(CI Gates / Guardrails / Ch…</text>
        </g>
        <line class="dd-rule" x1="40" y1="2296" x2="932" y2="2296" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="2312" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="2324" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="2332" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="2324" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="2332" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="2324" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="2332" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="2324" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="2332" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-security" x="495" y="2324" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="515" y="2332" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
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

### 2.1 Incident Command Role Boundaries

Every SEV-1/SEV-2 incident enforces strict **separation of concerns** so no responder splits attention between typing production commands and answering stakeholder Slack messages:

| ICS Role | Core Mandate & Authority | Explicit Anti-Patterns (Strictly Forbidden) | Scaling / Handoff Rule |
| :--- | :--- | :--- | :--- |
| **Incident Commander (`IC`)** | Owns incident state, severity classification, mitigation approval, role assignment, and **OODA cadence** (forced status sync every 5–10 min). Final tie-breaker when SMEs disagree. | **Never runs production commands** (`kubectl`, `psql`, rollback scripts). Doing hands-on debugging induces tunnel vision and blinds command awareness. | Mandatory warm handoff after **2–4 hours** to prevent decision fatigue; explicit verbal transfer ("You have command"). |
| **Operations Lead (`Ops Lead`)** | Translates IC strategic decisions into technical execution; coordinates 2–3 domain SMEs (Infra, DB, App); owns the **single hands-on-keyboard mutation stream** to prevent race conditions. | Never executes unannounced state-changing actions (no silent "let me quickly restart Redis" without IC verbal ack). | Splits into sub-leads (e.g., DB Ops + Edge Ops) only on multi-region SEV-0 outages. |
| **Communications Lead (`Comms Lead`)** | Owns all external & internal status updates (Statuspage, Support, Exec Slack channel) on a strict cadence (**every 15 min for SEV-1**, **30 min for SEV-2**); shields IC/Ops from incoming pings. | Never speculates on root cause externally ("looks like a bug in billing") before verification; communicates **impact, scope, mitigation status, and next update time**. | Keeps a pre-approved template library so updates take `< 90 seconds` to publish. |
| **Scribe (`Timeline Keeper`)** | Records exact UTC timestamps of alerts, hypotheses tested/falsified, commands executed, graph snapshots, and follow-up action items in a shared live doc. | Never interrupts active mitigation to ask for verbose explanations; captures command snippets asynchronously from Slack/chat. | Optional on minor SEV-2 (merged into Comms), mandatory on all SEV-1/SEV-0 incidents. |

### 2.2 The OODA Loop Under Fire

Military strategist John Boyd's **OODA Loop (`Observe -> Orient -> Decide -> Act`)** explains why disciplined command teams outperform smarter but disorganized teams. Victory under operational chaos comes not from executing a single perfect decision, but from **tightening cycle tempo** while maintaining shared situational awareness:

1. **Observe**: Pull objective RED/USE telemetry, recent deployment manifests (`git log`, ArgoCD/CI timeline), and external dependency status—never anecdotes.
2. **Orient**: Synthesize observations into a falsifiable working model (*"p99 latency spiked 4 minutes after `v2.184.0` hit 25% canary in `us-east-1`, coinciding with `pg_stat_activity` waiting on `LWLock:LockManager`"*). Update the model immediately when evidence contradicts it—sunk-cost attachment to a favored hypothesis is fatal.
3. **Decide**: Choose the **lowest-risk, highest-reversibility mitigation** with clear success criteria and a timebox (*"Rollback `v2.184.0` in `us-east-1`; if `5xx` does not drop below `0.5%` within 3 minutes, drain `us-east-1` to `us-west-2`"*).
4. **Act**: Execute via the designated Ops Lead, announce start/completion timestamps in the war-room channel, and immediately re-enter **Observe** to verify causal effect.

<doc-steps>
<doc-step title="Minute 0–2: Declare, Assign Roles & Shield the Floor">

Acknowledge the multi-burn alert, declare severity (`SEV-1` if customer-facing SLO burn $> 14.4\times$ or critical business flow impaired), open the dedicated incident channel (`#inc-2026-1205-checkout`), and explicitly name **IC**, **Ops Lead**, and **Comms Lead**. Pin the active dashboard link and incident doc at the top of the channel. Silence side-channel DM interruptions by redirecting all stakeholders to Comms Lead.

</doc-step>
<doc-step title="Minute 2–5: Execute Fast Reversibility Audit & Bleed-Stop">

Check the three highest-probability reversible triggers in order: (1) **Deployments / config pushes** in the last 60 minutes, (2) **Feature-flag mutations** or A/B experiment ramps, (3) **Single-AZ / regional dependency degradation**. Capture a 30-second forensic snapshot (or quarantine 1 pod by removing its service selector label) and immediately trigger rollback, kill switch, or traffic drain.

</doc-step>
<doc-step title="Minute 5–15: Verify Telemetry or Pivot to Binary-Search Isolation">

If burn rate drops and RED metrics normalize, hold the room for 10 minutes to verify no secondary oscillation (retry storms or cache thundering herds). If metrics do **not** recover, Ops Lead partitions the critical path in half using RED (edge vs app vs DB) and USE (`PSI`, `vmstat`, `ss`, `pg_stat_activity`), assigning at most 2–3 parallel SME probes with explicit 5-minute timeboxes.

</doc-step>
<doc-step title="Minute 15–30: Enforce Blast-Radius Containment & Load Shedding">

If the system is trapped in a **metastable overload state** (e.g., retry amplification or cold-cache thundering herd after recovery), cut demand before scaling supply: shed low-priority traffic (`HTTP 503` / `429` with `Retry-After`), tighten Envoy circuit breakers and retry budgets, disable non-essential features (recommendations, analytics enrichment), and throttle background batch jobs competing for shared DB IOPS.

</doc-step>
<doc-step title="Post-Mitigation: Stabilize, Close Comms & Schedule 48-Hour Postmortem">

Once SLIs hold cleanly within SLO for 15–30 minutes (covering at least one cache TTL or autoscaling cycle), IC marks the incident **Mitigated** (stopping the MTTM clock), Comms Lead posts the all-clear update, Scribe locks the UTC timeline with preserved Grafana/profiler links, and IC schedules the blameless postmortem review within 48 hours while context is fresh.

</doc-step>
</doc-steps>

---

### 2.3 Blast-Radius Containment Primitives & Metastable Failure Physics

Why do high-QPS systems sometimes remain completely dead *even after you fix the bug that caused the outage*? Because of **metastable failures (`亚稳态故障`)** driven by positive feedback loops—most commonly **retry amplification** and **queueing collapse**.

Suppose a service receives baseline traffic $\lambda_0$ and hits a transient `5`-second GC pause or network blip, pushing failure probability to $p_f$. If every upstream client executes up to $R$ naive retries without a fleet-wide retry budget, the effective arrival rate hitting the struggling service amplifies geometrically:

$$
\lambda_{\text{eff}} = \lambda_0 \sum_{k=0}^{R} p_f^{k} = \lambda_0 \cdot \frac{1 - p_f^{R+1}}{1 - p_f}
$$

With $R = 3$ retries and $p_f = 0.80$, effective load surges to **$\lambda_{\text{eff}} = 2.95\,\lambda_0$** (and approaches $(1 + R) = 4\times$ as $p_f \to 1$). If retries occur across two stacked microservice hops ($(1 + 3)^2 = 4 \times 4$), worst-case load amplifies up to **$16\times$**. By **Little's Law** ($L = \lambda_{\text{eff}} W$), inflated arrival rate fills thread pools and DB connection pools, driving latency $W$ past client timeouts, which keeps $p_f \approx 0.80$ indefinitely—even after the original 5-second trigger vanished. The system is trapped in a self-sustaining **bad equilibrium**.

Breaking a metastable collapse requires **four pre-built blast-radius containment levers**—built and tested in peacetime, never improvised during an outage:

| Containment Primitive | Activation Latency | Exact Mechanism | Primary Failure Mode Prevented | Operational Gotcha |
| :--- | :--- | :--- | :--- | :--- |
| **Feature-Flag Kill Switch (`降级开关`)** | `< 5 seconds` | Dynamic config/flag disables non-core code paths (ML ranking, promo engine, audit webhooks) and serves static/cached fallback | Third-party API hang, expensive query regression, memory leak in new feature | Flag evaluation *must* read from local in-memory cache with safe default—never block on a remote flag-service RPC during an outage |
| **Adaptive Load Shedding & Circuit Breaking (`过载保护与熔断`)** | `0 ms` (automatic) | Rejects excess/low-priority requests early at ingress with `HTTP 503` (RFC 9110 §15.6.4) / `429` (RFC 6585 §4) + `Retry-After` (RFC 9110 §10.2.3); caps in-flight concurrency (`CoDel` / `AIMD`) and retries (`<= 10–20%` budget) | Retry storms, thread-pool exhaustion, OOM cascade, metastable congestion collapse | Naive `max_ejection_percent: 100` in outlier detection can eject the *entire* fleet during a shared downstream hiccup—always cap at `20–30%` |
| **Immutable Canary Rollback (`不可变回滚`)** | `30–90 seconds` | Shifts traffic weights back to previous immutable image digest/ReplicaSet (`argo rollouts abort` / `kubectl rollout undo`) without rebuilding CI | Bad release, serialization incompatibility, subtle performance regression | Fails catastrophically if the release bundled a **destructive schema migration** (dropped column/renamed enum)—hence Expand-Contract is mandatory |
| **Regional / Zonal Traffic Drain (`区域摘流`)** | `15–120 seconds` | Shifts Anycast BGP / GSLB weighted DNS / edge mesh routing away from an impaired AZ or region to healthy peers | Zonal power/network brownout (gray failure), corrupted regional cache cluster, bad regional deploy | Target regions must hold sufficient **N+1 headroom** (or pre-warmed autoscaling pools) so draining Region A does not cascade-kill Region B |

#### Production Blast-Radius Config: Envoy Circuit Breaking, Retry Budget & Outlier Detection

Below is a production-hardened Envoy v3 cluster definition enforcing strict concurrency ceilings, a `20%` retry budget (mathematically capping retry amplification at $1.2\times$), and panic-safe outlier ejection:

```yaml
# Envoy v3 Cluster: Circuit Breaking + Retry Budget + Panic-Safe Outlier Detection
clusters:
  - name: payment_ledger_service
    type: STRICT_DNS
    connect_timeout: 0.25s
    lb_policy: LEAST_REQUEST
    # Disable panic routing collapse only after carefully verifying max_ejection_percent
    common_lb_config:
      healthy_panic_threshold:
        value: 50.0 # If <50% hosts healthy, ignore health checks to avoid cascading overload on survivors
    circuit_breakers:
      thresholds:
        - priority: DEFAULT
          max_connections: 1024
          max_pending_requests: 512
          max_requests: 2048
          track_remaining: true
          retry_budget:
            budget_percent:
              value: 20.0          # Cap active retries to <= 20% of active primary requests
            min_retry_concurrency: 10
    outlier_detection:
      consecutive_5xx: 5
      interval: 10s
      base_ejection_time: 30s
      max_ejection_percent: 30     # Never eject >30% of fleet during a shared DB brownout
      enforcing_consecutive_5xx: 100
      split_external_local_origin_errors: true
```

And the exact CLI sequence for **quarantining one forensic pod** before executing an instant canary abort and rollback:

```bash
# Step 1: Quarantine 1 unhealthy pod from Service endpoints (keeps container alive for heap/perf forensics!)
BAD_POD=$(kubectl -n payments get pods -l app=checkout,version=v2-184 -o jsonpath='{.items[0].metadata.name}')
kubectl -n payments label pod "$BAD_POD" app=checkout-quarantine --overwrite

# Step 2: Immediately abort canary progression & restore 100% traffic to stable ReplicaSet (Argo Rollouts)
kubectl argo rollouts abort checkout -n payments
kubectl argo rollouts undo checkout -n payments

# Step 3 (Standard Kubernetes Deployment fallback): verify revision history & roll back cleanly
kubectl -n payments rollout history deployment/checkout
kubectl -n payments rollout undo deployment/checkout --to-revision=41
kubectl -n payments rollout status deployment/checkout --timeout=90s
```

---

## 3. Blameless Postmortem Physics: Swiss Cheese & Forcing Functions

An outage is an **unplanned, extraordinarily expensive systems experiment** whose tuition you have already paid. The sole purpose of a postmortem (Correction of Errors / `COE`) is to harvest maximum structural immunity from that tuition. Organizations that turn postmortems into blame rituals (*"Who approved PR #4812?"*) destroy the very signal they need: engineers hide near-misses, sanitize timelines, and optimize for personal defensiveness rather than systemic transparency.

### 3.1 The Root-Cause Fallacy (`根因谬误`) vs Contributing Factors

In complex socio-technical systems, **there is never a single "root cause."** Treating *"Engineer ran migration without `lock_timeout`"* as the root cause commits the **Root-Cause Fallacy** (documented extensively by Sidney Dekker in *The Field Guide to Understanding 'Human Error'* and John Allspaw's *Blameless PostMortems*):

- **Human error is a symptom, never an explanation.** Ask *why* it made complete local sense for a competent engineer to run that command given the tools, alerts, time pressure, and system affordances visible at that moment.
- **Complex outages require multiple simultaneous enabling conditions (Contributing Factors).** Removing *any one* structural contributor breaks the failure chain:
  1. Why did the migration CLI allow DDL execution without an enforced `SET lock_timeout = '2s'` wrapper?
  2. Why did the CI schema linter not reject `ALTER TABLE ... ADD COLUMN ... DEFAULT <volatile_expr>` (or `ALTER COLUMN ... TYPE`) on a 400M-row table—which forces a full table rewrite even on PostgreSQL 11+—without safe rewrite verification?
  3. Why did the connection pool have no upper bound on queued requests waiting on `AccessExclusiveLock`, causing memory exhaustion in the API layer?
  4. Why did synthetic canary probes miss lock-queue saturation until `42%` of customer checkouts timed out?

### 3.2 James Reason's Swiss Cheese Model & Common-Mode Coupling

In James Reason's **Swiss Cheese Model**, a reliable production architecture consists of $m$ layered defensive slices (compile-time types -> CI schema linter -> staging load test -> automated canary analysis -> circuit breakers -> multi-region failover). Every defensive layer has latent holes—bugs, blind spots, configuration drift—with individual failure probability $p_i$.

If all $m$ layers were strictly independent, outage probability would vanish exponentially as $\prod_{i=1}^{m} p_i$. In real distributed systems, however, **common-mode stressors** ($P_{\text{common}}$)—such as a shared global config push, an unmonitored certificate expiration, a leap-second/clock-skew event, or a high-pressure release freeze bypass—punch through multiple slices simultaneously:

$$
P(\text{incident}) = P_{\text{common}} + (1 - P_{\text{common}}) \prod_{i=1}^{m} p_i
$$

This equation exposes a profound engineering truth: **stacking four weak, correlated human-review layers barely lowers $P(\text{incident})$ when $P_{\text{common}}$ dominates.** Real reliability jumps occur when you (1) **shrink $P_{\text{common}}$** via cell-based isolation, staggered regional rollouts, and blast-radius caps, and (2) **replace fragile human-memory slices with mechanically orthogonal forcing functions**.

### 3.3 The Hierarchy of Controls: Forcing Functions (`强约束机制`) vs "Be More Careful"

Borrowed from industrial safety engineering (NIOSH Hierarchy of Controls) and adapted for distributed systems, postmortem action items fall into four strict tiers of durability. Every tier below **Level 2** decays with organizational churn—new hires six months later will never read a buried Confluence page.

| Control Tier | Mechanism Class | Durability Half-Life | Weak Action Item (Reject in Postmortem Review) | High-Leverage Forcing Function (Approve & Track to Completion) |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 1: Elimination (`根除危险源`)** | Remove the entire failure class architecturally | Permanent (until re-architected) | *"Remind devs not to run unindexed queries against primary during peak hours"* | Route all analytics/reporting traffic to a physically isolated read replica with `statement_timeout = '5s'` and distinct IAM/role credentials |
| **Tier 2: Mechanical Prevention / Guardrail (`工程强约束`)** | Make the unsafe action impossible to merge, deploy, or execute | Years (enforced by CI/compiler/proxy) | *"Add checklist item to PR template: verify `lock_timeout` is set in SQL migrations"* | Add CI AST/SQL migration gate (`squawk` / custom linter) that **fails the build** if any DDL lacks `SET lock_timeout = '2s'` or uses blocking `CREATE INDEX` without `CONCURRENTLY` |
| **Tier 3: Automated Detection & Containment (`自动检测与熔断`)** | Catch incipient failure before SLO burn and auto-mitigate | Months–Years (requires periodic Chaos tests) | *"Ask on-call engineer to watch Grafana closely for 30 minutes after deploys"* | Configure Argo Rollouts **Automated Canary Analysis** against Prometheus `5xx` & `p99` queries to auto-abort rollouts within `60 seconds` of regression |
| **Tier 4: Administrative / Process (`文档与人工提醒`)** | Runbooks, Slack reminders, training, tribal checklists | **2–8 weeks** (decays exponentially with turnover) | *"Be more careful when editing production Envoy YAML; double-check with a peer"* | *(Valid ONLY as a temporary bridge for 7–14 days while a Tier 1–3 engineering guardrail is being built; never the sole P0 remediation)* |

> [!TIP]
> **The "New-Hire Test" for Postmortem Action Items**: Before approving any P0/P1 postmortem remediation, apply one brutal filter: *"If a brand-new engineer joins the team 9 months from today, has never heard of this incident, and makes the exact same mistake at 4:55 PM on a Friday—does the system mechanically block or safely contain them?"* If the answer is "no, they would have to remember to read a wiki page," downgrade the action item and engineer a Tier 1–3 forcing function instead.

---

## 4. Legacy Rescue Strategy: Modernizing Undocumented High-QPS Systems Without Downtime

Inheriting a revenue-critical legacy system (`10,000+ QPS`, zero automated tests, 12-year-old schema, undocumented edge-case quirks relied upon by downstream partners) creates an existential trap. The seductive pitch is the **Big-Bang Rewrite**: *"Freeze features for 9 months, rewrite it cleanly in Rust/Go, and flip the switch."*

Big-Bang Rewrites fail with clockwork regularity for a simple mathematical reason: **the legacy codebase is a compressed, battle-tested specification of ten years of undocumented business invariants, partner workarounds, and regulatory corner cases.** While your rewrite team spends 9 months trying to rediscover hidden edge cases, the business continues shipping urgent patches into the legacy monolith—turning the rewrite into a perpetually diverging moving target (`Zeno's Rewrite`).

Staff+ engineers rescue legacy systems **in-flight, with zero downtime and zero feature freeze**, using a four-pillar architecture: **Forensic Discovery + Characterization Tests + Strangler Fig + Shadow Traffic + Expand-Contract**.

```html preview title="Legacy Rescue Strategy: Modernizing Undocumented High-Q"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Legacy Rescue Strategy: Modernizing Undocumented High-Q</title>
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
      --motion-total: 3920ms;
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
      max-width: 2224px;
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
    svg { display: block; width: 100%; min-width: 2224px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Developer Craft</p>
    <h1>Legacy Rescue Strategy: Modernizing Undocumented High-Q</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 2224 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-1-1-title 00-readme-1-1-desc">
        <title id="00-readme-1-1-title">Legacy Rescue Strategy: Modernizing Undocumented High-Q</title>
        <desc id="00-readme-1-1-desc">Architecture diagram for 4. Legacy Rescue Strategy: Modernizing Undocumented High-Q illustrating relationships across Live Clients (18,000 QPS), L7 Edge Router / Envoy Strangler Proxy, Legacy Monolith (Authoritative Sour</desc>
        <defs>
          <pattern id="00-readme-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 264,168 H 281 Q 284,168 284,165 V 165 Q 284,162 287,162 H 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 552,155 H 564 Q 572,155 572,163 V 166 Q 572,174 580,174 H 644" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 552,177 H 580 Q 588,177 588,185 V 268 Q 588,276 596,276 H 1524 Q 1532,276 1532,268 V 209 Q 1532,201 1540,201 H 1612" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 876,149 H 888 Q 896,149 896,141 V 118 Q 896,110 904,110 H 980" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 1836,154 H 1848 Q 1856,154 1856,146 V 122 Q 1856,114 1864,114 H 1936" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 876,171 H 904 Q 912,171 912,179 V 221 Q 912,229 920,229 H 976" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1612,159 H 1556 Q 1548,159 1548,151 V 64 Q 1548,56 1540,56 H 936 Q 928,56 928,64 V 199 Q 928,207 936,207 H 976" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1208,218 H 1220 Q 1228,218 1228,210 V 174 Q 1228,166 1236,166 H 1300" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1512,166 H 1557 Q 1564,166 1564,173 V 173 Q 1564,180 1571,180 H 1612" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1204,106 H 1236 Q 1244,106 1244,114 V 284 Q 1244,292 1252,292 H 1864 Q 1872,292 1872,284 V 241 Q 1872,233 1880,233 H 1976" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1836,182 H 1880 Q 1888,182 1888,190 V 203 Q 1888,211 1896,211 H 1976" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <path data-motion-item data-step="7" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 1836,154 H 1848 Q 1856,154 1856,146 V 122 Q 1856,114 1864,114 H 1936"/>
        <rect class="dd-mask" x="1012" y="283" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1060" y="292" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ASYNC FIRE-AND…</text>
        <rect class="dd-mask" x="1188" y="37" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1238" y="46" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SHADOW RESP STR…</text>
        <rect class="dd-mask" x="1516" y="273" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1558" y="282" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DEBEZIUM CDC…</text>
        <rect class="dd-mask" x="1871" y="192" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1921" y="201" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PHASE 3-4: CANA…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Live Clients (18,000 QPS)">
          <rect class="dd-mask" x="48" y="136" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="48" y="136" width="216" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="56" y="142" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="72" y="151" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="156" y="179" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Live Clients (18,000 QPS)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: L7 Edge Router / Envoy Strangler Proxy">
          <rect class="dd-mask" x="356" y="128" width="196" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="128" width="196" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="364" y="134" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="380" y="143" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="454" y="170" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">L7 Edge Router / Envoy</text>
          <text class="dd-txt-ink" x="454" y="185" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Strangler Proxy</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Legacy Monolith (Authoritative Source of Tr…">
          <rect class="dd-mask" x="644" y="128" width="232" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="644" y="128" width="232" height="76" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="652" y="134" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="668" y="143" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="760" y="170" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Legacy Monolith</text>
          <text class="dd-txt-ink" x="760" y="185" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Authoritative Source of Tr…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Legacy DB (Expand-Contract Dual-Schema), Async Parity Diff Engine (Cano">
          <rect class="dd-mask" x="980" y="76" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="980" y="76" width="224" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="988" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1002" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="1092" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Legacy DB (Expand-Contract</text>
          <text class="dd-txt-ink" x="1092" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dual-Schema)</text>
          <rect class="dd-mask" x="976" y="180" width="232" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="976" y="180" width="232" height="76" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="984" y="186" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1002" y="195" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="1092" y="222" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Async Parity Diff Engine</text>
          <text class="dd-txt-ink" x="1092" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Canonical JSON + Tolerance…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Characterization / Golden-Master Test Suite">
          <rect class="dd-mask" x="1300" y="132" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1300" y="132" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1308" y="138" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1322" y="147" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1406" y="170" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Characterization /</text>
          <text class="dd-txt-ink" x="1406" y="185" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Golden-Master Test Suite</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Strangler Target Service (Candidate Implementation)">
          <rect class="dd-mask" x="1612" y="120" width="224" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="1612" y="120" width="224" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="1620" y="126" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="1636" y="135" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="1724" y="172" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Strangler Target Service</text>
          <text class="dd-txt-ink" x="1724" y="187" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Candidate Implementation)</text>
          <text class="dd-wm-accent" x="1828" y="210" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Shadow Ledger / Isolated Read-Only or Dual-Write Sto…, New Service DB">
          <rect class="dd-mask" x="1936" y="76" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1936" y="76" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1944" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1962" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="2052" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shadow Ledger / Isolated</text>
          <text class="dd-txt-ink" x="2052" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Read-Only or Dual-Write Sto…</text>
          <rect class="dd-mask" x="1976" y="180" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1976" y="180" width="152" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1984" y="186" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1998" y="195" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="2052" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">New Service DB</text>
        </g>
        <line class="dd-rule" x1="40" y1="368" x2="2184" y2="368" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="384" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="396" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="404" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="396" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="404" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="265" y="396" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="285" y="404" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-store" x="395" y="396" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="404" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-optional" x="505" y="396" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="525" y="404" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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

### 4.1 Forensic Discovery Before Touching a Line of Code

Never trust outdated architecture diagrams or oral folklore about what an undocumented legacy system does. Let production telemetry reveal the true topology and hot paths first:

```sql
-- Legacy PostgreSQL Forensic Audit: Top I/O & Execution Hotspots + Dead-Table Discovery (PG 13+)
-- 1. Identify top 15 queries consuming cumulative execution time & spilling temp disk blocks
SELECT
    queryid,
    calls,
    round(total_exec_time::numeric, 1) AS total_ms,
    round(mean_exec_time::numeric, 2) AS mean_ms,
    rows,
    shared_blks_read,
    temp_blks_written,
    left(regexp_replace(query, '\s+', ' ', 'g'), 110) AS query_sample
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 15;

-- 2. Distinguish active tables vs dead zombie tables & missing-index sequential scan hotspots
SELECT
    schemaname || '.' || relname AS table_name,
    pg_size_pretty(pg_total_relation_size(relid)) AS total_size,
    seq_scan,
    idx_scan,
    n_live_tup,
    n_dead_tup,
    n_tup_ins + n_tup_upd + n_tup_del AS total_writes,
    last_autovacuum
FROM pg_stat_user_tables
ORDER BY pg_total_relation_size(relid) DESC
LIMIT 20;
```

Pair database forensics with **edge access-log mining** (grouping by normalized route template, caller `User-Agent` / mTLS client SAN, HTTP method, status code, and p99 latency) to identify which `20%` of endpoints carry `95%` of traffic—and which legacy endpoints receive zero calls over 30 days and can be safely sunsetted instead of rewritten.

### 4.2 The Four Pillars of Zero-Downtime Legacy Rescue

1. **Characterization Tests & Seams (Michael Feathers)**: Traditional unit tests assert what code *should* do according to a spec. Legacy systems rarely have an accurate spec—their production behavior *is* the de facto contract. **Characterization Tests** (and **Golden-Master / Approval Tests**) record real production input-output pairs (sanitized of PII) across an architectural **seam** (HTTP boundary, message-queue consumer, or narrow interface wrapper) and lock down *existing* behavior—quirks, rounding rules, and odd null-handling included—before any refactoring begins.
2. **Strangler Fig Routing (`绞杀者模式`)**: Place a programmable L7 routing layer (`Envoy`, `NGINX`, API Gateway) directly in front of the monolith. Route slice by slice (by endpoint path, tenant cohort, or HTTP method) to newly carved services while the monolith continues serving untouched domains. Every migration slice stays small (`2–4 weeks`), independently deployable, and instantly reversible via weight flip.
3. **Shadow Traffic / Dark Launch (`流量镜像与灰度比对`)**: Before routing even `0.1%` of live customer traffic to the replacement service, configure the edge proxy to **asynchronously mirror** live production requests to the new service and discard the shadow response from the user path. Feed both the authoritative legacy response and the shadow response into a **Parity Diff Engine** that normalizes non-deterministic fields (timestamps, UUIDs, map key order) and computes exact semantic parity (`99.99%+` target before cutover).
4. **Expand-Contract Data & Contract Evolution (`扩展-双写-校验-收缩`)**: Never perform an in-place destructive schema change or hard-cut database switchover. Execute five reversible phases: **(1) Expand** schema/contract compatibly -> **(2) Dual-Write** (or **CDC via Debezium/Outbox**) -> **(3) Idempotent Backfill** historical rows with rate-limited batching -> **(4) Shadow-Read Parity Diff** proving zero drift -> **(5) Contract** legacy columns/paths only after 100% traffic has stabilized beyond the rollback window.

> [!WARNING]
> **The Shadow-Traffic Side-Effect Trap**: Mirroring read-only `GET` traffic is straightforward; mirroring mutating `POST`/`PUT` traffic is treacherous. If the shadow service shares a production database, payment processor (`Stripe`/`Adyen`), email gateway, or Kafka topic with the legacy monolith, shadow mirroring will **double-charge customers and corrupt state**. Shadow instances for mutating endpoints *must* run with an explicit **side-effect boundary** (isolated shadow DB/schema + stubbed/sandboxed external PSP/notification adapters triggered via the mirrored `-shadow` authority header or signed `X-Shadow-Mode: true` header).

#### Production Envoy Shadow Mirroring + Semantic Parity Diff Engine

Configure Envoy to fork an adjustable fraction of live traffic asynchronously (`runtime_fraction` allows ramping `1% -> 10% -> 100%` dynamically without restarting proxies):

```yaml
# Envoy v3 RouteAction: Zero-Latency-Impact Shadow Traffic Mirroring
routes:
  - match:
      prefix: "/v1/invoices/calculate"
    route:
      cluster: legacy_billing_monolith
      timeout: 2.0s
      request_mirror_policies:
        - cluster: billing_v2_strangler
          runtime_fraction:
            default_value:
              numerator: 5
              denominator: HUNDRED   # Start at 5% mirrored QPS; ramp dynamically via runtime key
            runtime_key: "shadow.billing.calculate.percent"
          trace_sampled: false       # Prevent shadow traffic from doubling distributed tracing bill
```

Inside the async parity diff collector, strip volatile fields, canonicalize keys, and classify mismatches by severity (ignoring harmless field additions while alerting on monetary or status divergence):

```typescript
// Production Parity Diff Engine for Shadow-Traffic Cutover Gate
export interface ShadowObservation {
  readonly requestId: string;
  readonly route: string;
  readonly legacyStatus: number;
  readonly shadowStatus: number;
  readonly legacyLatencyMs: number;
  readonly shadowLatencyMs: number;
  readonly legacyBody: unknown;
  readonly shadowBody: unknown;
}

export interface ParityVerdict {
  readonly match: boolean;
  readonly severity: 'NONE' | 'LATENCY_REGRESSION' | 'CONTRACT_DRIFT' | 'CRITICAL_VALUE_MISMATCH';
  readonly diffs: readonly string[];
}

const IGNORED_VOLATILE_KEYS = new Set([
  'generated_at', 'request_id', 'trace_id', 'server_node', 'etag',
]);

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      if (IGNORED_VOLATILE_KEYS.has(key)) continue;
      sorted[key] = canonicalize((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

function diffValues(path: string, a: unknown, b: unknown, out: string[]): void {
  if (Object.is(a, b)) return;
  if (
    typeof a !== typeof b ||
    a === null ||
    b === null ||
    typeof a !== 'object' ||
    Array.isArray(a) !== Array.isArray(b)
  ) {
    out.push(`${path}: legacy=${JSON.stringify(a)} vs shadow=${JSON.stringify(b)}`);
    return;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const maxLen = Math.max(a.length, b.length);
    for (let i = 0; i < maxLen; i++) diffValues(`${path}[${i}]`, a[i], b[i], out);
    return;
  }
  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;
  const keys = new Set([...Object.keys(objA), ...Object.keys(objB)]);
  for (const k of keys) diffValues(`${path}.${k}`, objA[k], objB[k], out);
}

export function evaluateParity(obs: ShadowObservation): ParityVerdict {
  const diffs: string[] = [];
  if (obs.legacyStatus !== obs.shadowStatus) {
    diffs.push(`http_status: legacy=${obs.legacyStatus} vs shadow=${obs.shadowStatus}`);
  }
  diffValues('$', canonicalize(obs.legacyBody), canonicalize(obs.shadowBody), diffs);

  if (diffs.length > 0) {
    const isCritical = obs.legacyStatus !== obs.shadowStatus ||
      diffs.some((d) => /amount|total|tax|currency|balance|status/i.test(d));
    return {
      match: false,
      severity: isCritical ? 'CRITICAL_VALUE_MISMATCH' : 'CONTRACT_DRIFT',
      diffs,
    };
  }
  if (obs.shadowLatencyMs > obs.legacyLatencyMs * 1.5 && obs.shadowLatencyMs > 50) {
    return { match: true, severity: 'LATENCY_REGRESSION', diffs: [] };
  }
  return { match: true, severity: 'NONE', diffs: [] };
}
```

### 4.3 Five-Phase Legacy Rescue Execution Playbook

<doc-steps>
<doc-step title="Phase 1: Forensic Telemetry Audit & Seam Selection (Weeks 1–2)">

Instrument the monolith at its outer boundary (edge proxy + `pg_stat_statements` + OpenTelemetry auto-instrumentation) before altering business logic. Rank candidate extraction slices by **Value / Coupling Ratio**: pick a thin, high-pain, low-write-coupling read or computation slice first (e.g., pricing/invoice calculation or read-heavy catalog lookup) to prove the Strangler pipeline end-to-end before touching core transactional ledgers.

</doc-step>
<doc-step title="Phase 2: Golden-Master Characterization & Contract Pinning (Weeks 2–4)">

Capture a stratified corpus of `10,000+` sanitized production requests (covering normal traffic, top 1% power tenants, international locales, and historical error payloads) and build a deterministic **Characterization Test Harness**. Run it in CI against both the legacy slice and the candidate implementation so every undocumented business quirk becomes an explicit, version-controlled regression test.

</doc-step>
<doc-step title="Phase 3: Shadow Traffic Ramp & Parity Convergence (Weeks 4–7)">

Deploy the Strangler service behind Envoy with `request_mirror_policies` starting at `1%`, ramping to `10%`, `50%`, and `100%` while validating CPU/memory headroom and GC tail latency under genuine production payload distributions. Convert every `CRITICAL_VALUE_MISMATCH` discovered by the Parity Diff Engine into a permanent characterization test until parity hits **`>= 99.995%`** over a full business cycle (including month-end / weekend batch peaks).

</doc-step>
<doc-step title="Phase 4: Expand-Contract Data Sync & Progressive Canary Cutover (Weeks 7–10)">

For stateful slices, stream mutations via transactional outbox or CDC (`Debezium`) into the new datastore, run a throttled idempotent backfill, and execute a continuous **Shadow-Read Diff** comparing legacy vs new DB reads. Cut over live traffic progressively (`1% internal -> 5% -> 25% -> 100%`) with automated rollback triggers on SLO burn, keeping reverse-sync (or dual-write) hot throughout the rollback safety window.

</doc-step>
<doc-step title="Phase 5: Contraction & Dead-Code Decommissioning (Weeks 10–12)">

Migration is **not** finished at 100% cutover—leaving legacy code paths, dual-writes, and shadowed tables alive doubles operational surface area and breeds future incidents. After 14–30 days of zero rollback invocations, disable reverse-sync, delete dead monolith routes, drop obsolete triggers/tables using non-blocking locks, and update service ownership registries.

</doc-step>
</doc-steps>

### 4.4 Legacy Rescue Pattern Comparison Matrix

| Modernization Strategy | Downtime / Feature Freeze | Rollback Speed | State Consistency Risk | Best-Fit Scenario | Fatal Failure Mode |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Strangler Fig + Edge Routing** | Zero | Instant (`< 10s` Envoy weight flip) | Low (if data stays owned by one writer per slice) | Decomposing large HTTP/gRPC monoliths endpoint-by-endpoint | Shared mutable DB tables accessed by both old & new services ("distributed monolith") |
| **Branch by Abstraction** | Zero | Instant (feature flag) | Minimal (in-process abstraction seam) | Replacing internal libraries, ORMs, auth engines, or storage clients inside a single repo | Letting the abstraction layer leak old implementation quirks indefinitely without deleting the legacy branch |
| **Shadow Traffic / Dark Launch** | Zero | N/A (not serving live users yet) | High if mutating side effects are not isolated | High-QPS read/compute services or complex pricing/search/ranking engines | Mirroring writes into shared production DBs or live payment gateways (duplicate side effects) |
| **Expand-Contract + CDC** | Zero | Fast during Dual-Write phase; irreversible after Contract | Controlled via idempotent backfill + shadow-read diff | Zero-downtime DB engine migrations, table splits, column type changes (`INT4 -> INT8`) | Skipping the Contract phase (permanent dual-write complexity) or running blocking DDL without `lock_timeout` |
| **Big-Bang Rewrite** | **High** (6–18 mo feature freeze or parallel drift) | Catastrophic (all-or-nothing cutover) | Extreme (one-shot bulk ETL cutover) | Almost never—viable *only* for tiny (`< 5k LOC`), low-QPS throwaway internal tools | **Second-System Effect** + discovering 10 years of undocumented edge cases on cutover day |

---

## 5. Module Roadmap & Deep-Dive Curriculum

This overview establishes the first-principles physics of incident command, postmortem engineering, and legacy rescue. Each module below drills into the exact mechanics, production telemetry queries, failure modes, and battle-tested templates required at Staff+ scope:

| Module | Focus Area & Engineering Discipline | Core Mechanisms, Tooling & Quantitative Models |
| :--- | :--- | :--- |
| **[01 · Database Connection Pools, Lock Storms & Cache Stampedes](./01-DATABASE-POOL-LOCKS-AND-CACHE-MELTDOWNS.md)** | Stateful Data-Tier Meltdowns & Forensics | Connection-pool saturation, PostgreSQL `AccessExclusiveLock` queues & `idle in transaction` killers, MVCC replication-slot horizon pinning, Redis hot-key stampedes, PgBouncer transaction pooling, and metastable retry-storm recovery. |
| **[02 · Kubernetes Throttling, DNS Conntrack, Clock Drift & Tail Latency](./02-KUBERNETES-NETWORK-CLOCKS-AND-TAIL-LATENCY.md)** | Kernel & Cluster Infrastructure Ghosts | Linux CFS / cgroup v2 `100 ms` CPU throttling (`cpu.stat`), `ndots:5` DNS amplification & `nf_conntrack` UDP SNAT races, `OOMKilled` (`Exit 137`) RSS vs page-cache accounting, NTP wall-clock step-backs, and queueing collapse. |
| **[03 · LLM Agent Runaways, Token Budget Blowups & Streaming Failures](./03-AI-AGENT-RUNAWAYS-STREAMING-AND-COST-INCIDENTS.md)** | AI Gateway & Autonomous Agent Reliability | Quadratic $O(N^2)$ context snowballing, prefix-sensitive KV-cache invalidation (`5x–10x` spend spikes), deterministic tool-loop cycle breakers, SSE/WebSocket proxy backpressure & half-open socket leaks, and idempotent tool execution. |
| **[04 · Legacy Rescue, Shadow Traffic & Zero-Downtime Surgery](./04-LEGACY-RESCUE-SHADOW-TRAFFIC-AND-ZERO-DOWNTIME-SURGERY.md)** | Zero-Downtime Modernization of Undocumented Systems | Runtime archaeology (eBPF/APM/SQL digests), Hyrum's Law & Feathers' seams, Golden-Master characterization suites, Envoy shadow mirroring & semantic parity diffing, and billion-row Expand-Contract + Outbox migrations. |

> [!TIP] Companion Foundation: Refactoring & Verification Engineering
> For deeper treatment of **Property-Based Testing**, **Deterministic Simulation Testing (DST)**, **PostgreSQL `lock_timeout` DDL internals**, and **Staff+ RFC/ADR review pyramids**, pair this track with **[Timeless Software Craft, Refactoring & Reliability](../software-craft-refactoring-and-reliability/00-README.md)**.
