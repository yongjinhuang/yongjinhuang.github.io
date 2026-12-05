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

```mermaid
flowchart TB
  Det["SLO Multi-Burn Alert / Customer Report (t = 0m)"] --> Tri["Severity Triage & War-Room Spin-Up (t <= 2m)"]
  Tri --> IC["Incident Commander (IC): Sole Decision Authority & Tempo"]

  IC --> Ops["Operations Lead (Ops): Hands-on-Keyboard Execution"]
  IC --> Comms["Communications Lead (Comms): Statuspage / Execs / Support"]
  IC --> Scribe["Scribe / SME Liaison: UTC Timeline & Hypothesis Log"]

  subgraph TrackA["Track A: Minute-1 Bleed-Stopping (Minimize MTTM)"]
    Ops --> M1{"Recent Change / Flag / Zone Fault?"}
    M1 -->|"Yes: Safe Lever Exists"| M2["30s Forensic Capture + Rollback / Kill Switch / Drain"]
    M2 --> VerifyA{"Burn Rate Dropping?"}
  end

  subgraph TrackB["Track B: Minute-10 Binary-Search Isolation"]
    M1 -->|"No Obvious Lever"| I1["Bisect via RED + USE + eBPF / DB Lock Chains"]
    VerifyA -->|"No: Still Bleeding"| I1
    I1 --> I2["Load Shedding / Circuit Break / Targeted Remediation"]
    I2 --> VerifyB{"SLIs Restored Below SLO?"}
    VerifyB -->|"No: Iterate OODA Loop"| I1
  end

  VerifyA -->|"Yes: Customer Stabilized"| Res["Incident Mitigated (MTTM Clock Stops)"]
  VerifyB -->|"Yes: Customer Stabilized"| Res

  Res --> PM["Blameless Postmortem (48h SLA): Swiss-Cheese & Contributing Factors"]
  PM --> FF["Systemic Forcing Functions (CI Gates / Guardrails / Chaos Tests)"]
  FF -.->|"Hardens System Against Recurrence"| Det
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

```mermaid
flowchart LR
  Clients["Live Clients (18,000 QPS)"] --> Edge["L7 Edge Router / Envoy Strangler Proxy"]

  Edge -->|"100% Live Traffic (Phase 1-2)"| Legacy["Legacy Monolith (Authoritative Source of Truth)"]
  Edge -.->|"Async Fire-and-Forget Shadow Mirror (1% -> 100%)"| NewSvc["Strangler Target Service (Candidate Implementation)"]

  Legacy --> LegacyDB[("Legacy DB (Expand-Contract Dual-Schema)")]
  NewSvc -->|"Idempotent / Dry-Run Sink (Zero External Side Effects)"| ShadowSink["Shadow Ledger / Isolated Read-Only or Dual-Write Store"]

  Legacy -.->|"Live Response Stream"| DiffEng["Async Parity Diff Engine (Canonical JSON + Tolerance Rules)"]
  NewSvc -.->|"Shadow Response Stream"| DiffEng

  DiffEng -->|"Parity Mismatch Samples"| CharTests["Characterization / Golden-Master Test Suite"]
  CharTests -.->|"Pins Undocumented Invariants"| NewSvc

  LegacyDB -.->|"Debezium CDC / Idempotent Backfill"| NewDB[("New Service DB")]
  NewSvc -.->|"Phase 3-4: Canary Cutover (1% -> 10% -> 50% -> 100%)"| NewDB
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
