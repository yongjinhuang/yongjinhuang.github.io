# CPU Scheduling (EEVDF), NUMA Topology, cgroups v2 & Container Isolation

Between 2007 and 2023, the Linux **Completely Fair Scheduler (CFS)** governed CPU time across everything from Android phones to 192-core cloud hypervisors. Yet CFS carried an incurable mathematical flaw: it tracked **how much** CPU time a task received (`vruntime`), but had **zero formal representation of how urgently** a task needed its slice (`deadline`).

In **Linux 6.6+**, mainline Linux replaced CFS with **EEVDF (Earliest Eligible Virtual Deadline First)**—eliminating decades of brittle sleeper heuristics. Pairing EEVDF internals with **NUMA cache topology**, **cgroups v2 `cpu.max` bandwidth math**, and **namespace/`seccomp-bpf` isolation** gives you complete command over tail latency in multi-tenant cloud fleets.

---

## 1. Linux EEVDF Scheduler: Lag, Eligibility & Virtual Deadlines

CFS scheduled the runnable task with the smallest `vruntime` in a Red-Black Tree. Consider what went wrong when a latency-critical gRPC gateway (`1 ms` bursts) shared a core with four CPU-bound Parquet compression threads (`w = 1024` each): to prevent newly woken sleepers from waiting behind batch tasks, CFS injected ad-hoc heuristics (`sched_wakeup_granularity_ns`, `GENTLE_FAIR_SLEEPERS`) that routinely broke under mixed workloads—either starving batch throughput or inflating P99 wakeup latency.

**EEVDF** (Stoica & Abdel-Wahab, adapted for Linux by Peter Zijlstra) solves both fairness and latency simultaneously from two orthogonal task parameters: **Weight $w_i$** (`nice` $\in [-20, +19]$, controlling throughput share, $w_0 = 1024$, ~1.25x step per nice level) and **Requested Slice $r_i$** (`sched_setattr` runtime slice / `latency_nice`, controlling latency responsiveness!).

### First-Principles EEVDF Equations

Let $\mathcal{A}(t)$ denote the set of active runnable tasks on a CPU runqueue at wall-clock time $t$. System **Virtual Time $V(t)$** advances inversely proportional to total active weight:

$$dV(t) = \frac{dt}{\sum_{j \in \mathcal{A}(t)} w_j}$$

Over an active interval $[t_0, t]$, task $i$ ideally deserves $S_i(t) = w_i \cdot (V(t) - v_{0,i})$ units of CPU service, while having actually consumed $s_i(t)$ nanoseconds of physical CPU execution. Define **Service Lag**:

$$\operatorname{lag}_i(t) = S_i(t) - s_i(t), \qquad \text{subject to the zero-sum invariant } \sum_{i \in \mathcal{A}(t)} \operatorname{lag}_i(t) = 0$$

- **$\operatorname{lag}_i(t) > 0$**: The kernel *owes* task $i$ CPU time (it received less than its fair share).
- **$\operatorname{lag}_i(t) < 0$**: Task $i$ ran ahead of its fair share and *owes* time back to peers.

From lag, EEVDF computes two virtual timestamps for every task in an **Augmented Red-Black Tree** (where each tree node caches `min_vdeadline` of its subtree for $O(\log N)$ selection):

1. **Virtual Eligible Time ($v_{e,i}$)** — *Is this task allowed to run right now?*
   $$v_{e,i} = V(t) - \frac{\operatorname{lag}_i(t)}{w_i}, \qquad \text{Task } i \text{ is }\mathbf{Eligible} \iff \operatorname{lag}_i(t) \ge 0 \iff v_{e,i} \le V(t)$$
2. **Virtual Deadline ($v_{d,i}$)** — *Among eligible tasks, who runs first?*
   $$v_{d,i} = v_{e,i} + \frac{r_i}{w_i}$$

Look at why $v_{d,i} = v_{e,i} + r_i / w_i$ is an engineering triumph:
- An RPC worker with a short requested slice ($r_{\text{rpc}} = 0.75\text{ ms}$) gets a **much earlier virtual deadline** $v_{d}$ than a batch compactor ($r_{\text{batch}} = 12.0\text{ ms}$) with the exact same `nice = 0` weight ($w = 1024$), so EEVDF preempts immediately for the RPC worker **without giving it extra long-term CPU share**!
- Conversely, if the RPC worker abuses its short slice and runs continuously, its $\operatorname{lag}_i$ drops negative ($v_{e,i} > V(t)$), rendering it **ineligible** until peers catch up—preventing starvation mathematically without heuristics.

---

## 2. CPU Cache Affinity, Chiplet CCDs & NUMA Memory Distance

Migrating a runnable thread across arbitrary `vCPU` IDs looks free in `htop`, yet hardware topology imposes steep step-function latency cliffs:

| Migration / Memory Hop | Hardware Interconnect Crossed | Latency Penalty | Throughput / IPC Impact |
| :--- | :--- | :--- | :--- |
| **Same Physical Core (SMT Sibling `cpu0` $\leftrightarrow$ `cpu64`)** | None (shares L1d, L2, L3, and execution ports) | `0 ns` cache miss, **-30% ALU contention** | Noisy neighbor SMT sibling steals ROB/load-store queue slots and L1d capacity. |
| **Same Chiplet / CCD (`cpu0` $\leftrightarrow$ `cpu3` on EPYC)** | Shared 32 MiB L3 LLC victim cache | `~14 ns` L1/L2 refill from L3 | Ideal migration domain (`sched_MC`)—preserves L3 cache warmth. |
| **Cross-CCD Same Socket (`CCD0` $\leftrightarrow$ `CCD7`)** | I/O Die Infinity Fabric / Mesh | `~48–65 ns` cross-CCD snoop | L3 miss penalty triples if producer/consumer goroutines bounce across CCDs. |
| **Cross-Socket NUMA (`Node 0` $\leftrightarrow$ `Node 1`)** | UPI / xGMI Coherent Socket Link | `~145–190 ns` (`SLIT distance 21–32`) | **2.2x DRAM latency** + cross-socket interconnect saturation (`numastat` remote misses). |

> [!TIP] Pinning High-Throughput Data Planes (`numactl` & PCIe Locality)
> Always check which NUMA node physically terminates your PCIe Gen5 NVMe drive or 200GbE NIC via `cat /sys/class/net/eth0/device/numa_node`. Running an `io_uring` storage engine or Envoy worker on `NUMA Node 1` while the NIC/NVMe sits on `NUMA Node 0` forces every single DMA completion descriptor across the inter-socket UPI/xGMI link!

### Direct vs Indirect Context Switch Cost (`__switch_to`)

When EEVDF preempts Task A for Task B on the same core:
1. **Direct Kernel Cost (`~1.2–2.2 us`)**: Saving GPRs onto Task A's kernel stack, saving dirty SIMD/AVX-512 registers (`XSAVEOPT`), updating `CR3`/`TTBR0_EL1` (mitigated by PCID/ASID), and switching `RSP`/`RIP` inside `__switch_to()`.
2. **Indirect Cache Footprint Destruction (`15–80 us`)**: Task B overwrites the core's `32–48 KiB` L1d cache, `32 KiB` L1i cache, Branch Target Buffer (BTB), and `1 MiB` L2 cache. When Task A resumes 2 milliseconds later, its Instructions Per Cycle (IPC) drops from `2.8` to `0.4` for tens of microseconds while stalling on hundreds of cache-line refills! Monitor `/proc/<pid>/status` (`voluntary_ctxt_switches` = blocked on I/O or mutex vs `nonvoluntary_ctxt_switches` = preempted due to CPU oversubscription).

---

## 3. cgroups v2 & Why Kubernetes CPU Limits Wreck P99 Tail Latency

Linux **cgroups v2** unifies resource controllers (`cpu`, `memory`, `io`, `pids`) under a single hierarchy at `/sys/fs/cgroup`. In Kubernetes, a Pod manifest's `resources` block maps onto **two completely different kernel CPU controllers**:

| Kubernetes Field | cgroups v2 File | Kernel Mechanism | Runtime Behavior Under Idle Node Headroom |
| :--- | :--- | :--- | :--- |
| **`resources.requests.cpu`** | `cpu.weight` (`1`–`10000`) | **Work-Conserving EEVDF Group Weight** | **Zero artificial throttling!** Pod freely bursts onto idle cores; `cpu.weight` only arbitrates fair share *during actual contention*. |
| **`resources.limits.cpu`** | `cpu.max` (`` `$MAX $PERIOD` ``) | **Hard CFS Bandwidth Controller (`tg_cfs_bandwidth`)** | **Non-work-conserving hard cap!** Freezes every thread in the cgroup (`nr_throttled++`) the instant cumulative CPU time hits `$MAX`—**even if 95% of the host node is completely idle!** |

### The Multi-Thread Quota Exhaustion Equation

By default, Kubernetes sets the `cpu.max` enforcement period to $P = 100,000\text{ }\mu\text{s}$ (**`100 ms`**). If you set `limits.cpu: "2000m"` (`2.0` cores), the kernel grants $Q = 200,000\text{ }\mu\text{s}$ (**`200 ms`** of aggregate CPU runtime across all threads) per `100 ms` wall-clock window.

Now deploy a Go service (`GOMAXPROCS = 16`, or JVM with 16 parallel worker + G1GC threads) onto a 16-core node. Suppose a small micro-burst of 16 concurrent requests arrives at $t = 0\text{ ms}$, waking all $N = 16$ threads simultaneously:

$$t_{\text{exhaust}} = \frac{Q}{N} = \frac{200\text{ ms}}{16\text{ threads}} = \mathbf{12.5\text{ ms of wall-clock time!}}$$

$$t_{\text{stall}} = P - t_{\text{exhaust}} = 100\text{ ms} - 12.5\text{ ms} = \mathbf{87.5\text{ ms frozen!}}$$

Read those two numbers carefully:
- At $t = 12.5\text{ ms}$, the 16 threads have collectively burned $16 \times 12.5\text{ ms} = 200\text{ ms}$ of CPU time.
- The kernel immediately invokes `throttle_cfs_rq()`, ripping all 16 threads off the CPU runqueues for the remaining **`87.5 ms`** until $t = 100\text{ ms}$!
- Even worse: if requests only arrive during two `100 ms` windows per second, your Prometheus dashboard reports **average Pod CPU utilization = `400m` (`20%` of its `2000m` limit)**—tricking engineers into thinking CPU is plentiful while users suffer **`90+ ms` P99 latency cliffs**!

> [!IMPORTANT] 2027 Production Rule for Latency-Sensitive Pods
> 1. **Omit `resources.limits.cpu` (Set Accurate `requests.cpu` Only)** on latency-sensitive Go, Rust, Java, and Node/Python RPC pods so `cpu.weight` guarantees contention share without `cpu.max` cliff throttling (while **always** keeping `resources.limits.memory` set to isolate memory leaks!).
> 2. **Match Runtime Parallelism to Requests**: Use cgroup-aware `GOMAXPROCS` (native in Go 1.25+ or `go.uber.org/automaxprocs`) and JVM `-XX:ActiveProcessorCount` so runtimes do not spawn 128 OS worker threads inside a `2-CPU` pod.
> 3. **Enable `cpu.max.burst`** on kernels $\ge 5.14$ when strict multi-tenant quotas are legally required, allowing unused quota credits from quiet periods to carry over into micro-bursts.

---

## 4. Interactive EEVDF Deadline & K8s `cpu.max` Throttling Simulator

Toggle between the **Kubernetes `cpu.max` Multi-Thread Quota Lab** and the **Linux 6.6+ EEVDF Virtual Deadline Lab** below to watch both mechanisms operate in real time.

```html preview title="EEVDF Virtual Deadline & K8s cgroups v2 CPU Quota Throttling Simulator"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>EEVDF & K8s cgroups v2 Simulator</title>
<style>
  :root {
    --bg: #f8fafc;
    --panel: #ffffff;
    --panel-alt: #f1f5f9;
    --ink: #0f172a;
    --muted: #475569;
    --border: #cbd5e1;
    --accent: #2563eb;
    --accent-soft: rgba(37, 99, 235, 0.12);
    --good: #059669;
    --warn: #d97706;
    --bad: #dc2626;
    --bad-soft: rgba(220, 38, 38, 0.14);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117;
      --panel: #161b22;
      --panel-alt: #1f2733;
      --ink: #e6edf3;
      --muted: #8b949e;
      --border: #30363d;
      --accent: #58a6ff;
      --accent-soft: rgba(88, 166, 255, 0.15);
      --good: #3fb950;
      --warn: #e3b341;
      --bad: #f85149;
      --bad-soft: rgba(248, 81, 73, 0.18);
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0d1117;
    --panel: #161b22;
    --panel-alt: #1f2733;
    --ink: #e6edf3;
    --muted: #8b949e;
    --border: #30363d;
    --accent: #58a6ff;
    --accent-soft: rgba(88, 166, 255, 0.15);
    --good: #3fb950;
    --warn: #e3b341;
    --bad: #f85149;
    --bad-soft: rgba(248, 81, 73, 0.18);
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    height: auto;
    overflow-x: hidden;
    background: var(--bg);
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 13px;
    line-height: 1.45;
  }
  .wrap { padding: 16px 18px; max-width: 980px; margin: 0 auto; }
  .tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
  .tbtn {
    background: var(--panel);
    color: var(--ink);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 7px 12px;
    font-size: 12.5px;
    font-weight: 700;
    cursor: pointer;
  }
  .tbtn.active {
    background: var(--accent-soft);
    border-color: var(--accent);
    color: var(--accent);
  }
  .grid3 {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 205px), 1fr));
    gap: 10px;
    margin-bottom: 12px;
  }
  .card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 10px 12px;
    font-variant-numeric: tabular-nums;
  }
  .lbl {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--muted);
    display: flex;
    justify-content: space-between;
    margin-bottom: 5px;
  }
  input[type="range"] { width: 100%; accent-color: var(--accent); }
  .metrics4 {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr));
    gap: 10px;
    margin-top: 12px;
    font-variant-numeric: tabular-nums;
  }
  .val { font-size: 18px; font-weight: 800; margin-top: 2px; }
  .sub { font-size: 11px; color: var(--muted); margin-top: 2px; }
  .banner {
    margin-top: 10px;
    padding: 9px 11px;
    border-radius: 8px;
    border-left: 3px solid var(--accent);
    background: var(--accent-soft);
    font-size: 12.5px;
  }
  .hidden { display: none; }
</style>
</head>
<body>
<div class="wrap">
  <div class="tabs">
    <button type="button" class="tbtn active" id="tabQuota">Lab 1: K8s cgroups v2 cpu.max Throttling</button>
    <button type="button" class="tbtn" id="tabEevdf">Lab 2: Linux 6.6+ EEVDF Lag & Virtual Deadline</button>
  </div>

  <div id="viewQuota">
    <div class="grid3">
      <div class="card">
        <div class="lbl"><span>Active Threads (GOMAXPROCS)</span><span id="qThreadsTxt">16</span></div>
        <input type="range" id="qThreads" min="1" max="32" step="1" value="16" />
      </div>
      <div class="card">
        <div class="lbl"><span>K8s limits.cpu (cpu.max)</span><span id="qLimitTxt">2.0 cores (200ms)</span></div>
        <input type="range" id="qLimit" min="0.5" max="8.0" step="0.5" value="2.0" />
      </div>
      <div class="card">
        <div class="lbl"><span>Burst Work Needed / 100ms</span><span id="qDemandTxt">240 ms CPU</span></div>
        <input type="range" id="qDemand" min="40" max="500" step="20" value="240" />
      </div>
    </div>

    <div class="card">
      <div class="lbl">
        <span>Single 100ms cfs_period_us Wall-Clock Window (0 ms -> 100 ms)</span>
        <span id="qStateTxt" style="color: var(--bad);">THROTTLED AT 12.5 ms</span>
      </div>
      <svg id="quotaSvg" viewBox="0 0 740 148" width="100%" height="auto" role="img" aria-label="cgroups v2 100ms CPU Quota Timeline"></svg>
    </div>

    <div class="metrics4">
      <div class="card">
        <div class="lbl"><span>Quota Exhausted At</span></div>
        <div class="val" id="qExhaustVal">12.5 ms</div>
        <div class="sub" id="qSysStr">cpu.max: 200000 100000</div>
      </div>
      <div class="card">
        <div class="lbl"><span>Frozen Stall Window</span></div>
        <div class="val" id="qStallVal">87.5 ms</div>
        <div class="sub">nr_throttled++ freeze</div>
      </div>
      <div class="card">
        <div class="lbl"><span>Resulting P99 RPC Latency</span></div>
        <div class="val" id="qP99Val">91.5 ms</div>
        <div class="sub">Base 4ms + throttle wait</div>
      </div>
      <div class="card">
        <div class="lbl"><span>Without CPU Limit (cpu.weight)</span></div>
        <div class="val" style="color: var(--good);" id="qUnlimVal">15.0 ms</div>
        <div class="sub">Zero artificial throttling</div>
      </div>
    </div>
    <div class="banner" id="qNote"></div>
  </div>

  <div id="viewEevdf" class="hidden">
    <div class="grid3">
      <div class="card">
        <div class="lbl"><span>RPC Slice r_rpc (latency_nice)</span><span id="eSliceTxt">1.0 ms</span></div>
        <input type="range" id="eSlice" min="0.5" max="10.0" step="0.5" value="1.0" />
      </div>
      <div class="card">
        <div class="lbl"><span>RPC Service Lag (ms)</span><span id="eLagTxt">+1.5 ms (Eligible)</span></div>
        <input type="range" id="eLag" min="-3.0" max="4.0" step="0.5" value="1.5" />
      </div>
      <div class="card">
        <div class="lbl"><span>Competing Batch Workers</span><span id="eBatchTxt">4 tasks (r=12ms)</span></div>
        <input type="range" id="eBatch" min="1" max="8" step="1" value="4" />
      </div>
    </div>

    <div class="card">
      <div class="lbl">
        <span>Runqueue Augmented RB-Tree Dispatch Order (V(t) = 100.0 ms, nice=0 w=1024)</span>
        <span id="eWinnerTxt">WINNER: RPC Gateway</span>
      </div>
      <svg id="eevdfSvg" viewBox="0 0 740 142" width="100%" height="auto" role="img" aria-label="EEVDF vs CFS Schedule Order"></svg>
    </div>

    <div class="metrics4">
      <div class="card">
        <div class="lbl"><span>RPC Eligible Time (v_e)</span></div>
        <div class="val" id="eVeVal">98.5 ms</div>
        <div class="sub" id="eEligSub">v_e &lt;= V(t) -> ELIGIBLE</div>
      </div>
      <div class="card">
        <div class="lbl"><span>RPC Virtual Deadline (v_d)</span></div>
        <div class="val" id="eVdVal">99.5 ms</div>
        <div class="sub">v_e + r_rpc / weight</div>
      </div>
      <div class="card">
        <div class="lbl"><span>Batch Virtual Deadline</span></div>
        <div class="val" id="eBatchVd">111.5 ms</div>
        <div class="sub">Batch r = 12.0 ms, lag = +0.5ms</div>
      </div>
      <div class="card">
        <div class="lbl"><span>RPC Wakeup Delay (EEVDF vs CFS)</span></div>
        <div class="val" id="eDelayCmp">0.1 ms vs 18.0 ms</div>
        <div class="sub">Preempts long-slice batch</div>
      </div>
    </div>
    <div class="banner" id="eNote"></div>
  </div>
</div>

<script>
(function() {
  function el(id) { return document.getElementById(id); }

  function renderQuota() {
    var threads = parseInt(el('qThreads').value, 10);
    var limitCores = parseFloat(el('qLimit').value);
    var demandMs = parseInt(el('qDemand').value, 10);
    var quotaMs = limitCores * 100;
    var unlimWallMs = Math.min(100, demandMs / threads);

    var throttled = demandMs > quotaMs;
    var activeWallMs = throttled ? Math.min(100, quotaMs / threads) : unlimWallMs;
    var stallMs = throttled ? Math.max(0, 100 - activeWallMs) : 0;
    var p99Ms = (demandMs / threads) + stallMs;

    el('qThreadsTxt').textContent = threads + ' threads';
    el('qLimitTxt').textContent = limitCores.toFixed(1) + ' cores (' + Math.round(quotaMs) + 'ms)';
    el('qDemandTxt').textContent = demandMs + ' ms CPU';
    el('qSysStr').textContent = 'cpu.max: ' + Math.round(quotaMs * 1000) + ' 100000';
    el('qExhaustVal').textContent = throttled ? activeWallMs.toFixed(1) + ' ms' : 'Not Exhausted';
    el('qStallVal').textContent = stallMs.toFixed(1) + ' ms';
    el('qStallVal').style.color = stallMs > 0 ? 'var(--bad)' : 'var(--good)';
    el('qP99Val').textContent = p99Ms.toFixed(1) + ' ms';
    el('qP99Val').style.color = stallMs > 20 ? 'var(--bad)' : (stallMs > 0 ? 'var(--warn)' : 'var(--good)');
    el('qUnlimVal').textContent = (demandMs / threads).toFixed(1) + ' ms';
    el('qStateTxt').textContent = throttled ? ('HARD THROTTLED FOR ' + stallMs.toFixed(1) + ' ms') : 'NO THROTTLING IN PERIOD';
    el('qStateTxt').style.color = throttled ? 'var(--bad)' : 'var(--good)';

    var x0 = 95, wTotal = 620;
    var wRun = (activeWallMs / 100) * wTotal;
    var wStall = (stallMs / 100) * wTotal;
    var lanes = Math.min(6, threads);
    var svg = '';

    for (var t = 0; t <= 100; t += 20) {
      var gx = x0 + (t / 100) * wTotal;
      svg += '<line x1="' + gx + '" y1="12" x2="' + gx + '" y2="122" stroke="var(--border)" stroke-dasharray="3,3"/>';
      svg += '<text x="' + gx + '" y="138" text-anchor="middle" fill="var(--muted)" font-size="10">' + t + ' ms</text>';
    }

    for (var i = 0; i < lanes; i++) {
      var y = 16 + i * 17;
      var label = (i === lanes - 1 && threads > lanes) ? ('+' + (threads - lanes + 1) + ' more') : ('Worker #' + (i + 1));
      svg += '<text x="86" y="' + (y + 10) + '" text-anchor="end" fill="var(--muted)" font-size="10" font-weight="600">' + label + '</text>';
      svg += '<rect x="' + x0 + '" y="' + y + '" width="' + wTotal + '" height="12" rx="3" fill="var(--panel-alt)"/>';
      svg += '<rect x="' + x0 + '" y="' + y + '" width="' + Math.max(2, wRun) + '" height="12" rx="3" fill="var(--good)"/>';
      if (wStall > 0.5) {
        svg += '<rect x="' + (x0 + wRun) + '" y="' + y + '" width="' + wStall + '" height="12" rx="3" fill="var(--bad)" opacity="0.78"/>';
      }
    }
    el('quotaSvg').innerHTML = svg;

    el('qNote').textContent = throttled
      ? ('All ' + threads + ' threads run concurrently and drain the ' + Math.round(quotaMs) + 'ms cgroup bucket in just ' + activeWallMs.toFixed(1) + 'ms wall-clock time. Linux freezes the entire Pod for ' + stallMs.toFixed(1) + 'ms until t=100ms—even when host cores sit idle!')
      : ('Total burst CPU demand (' + demandMs + 'ms) fits inside the ' + Math.round(quotaMs) + 'ms period quota. Lower limits.cpu or raise threads/demand to trigger cfs_rq throttling.');
  }

  function renderEevdf() {
    var rRpc = parseFloat(el('eSlice').value);
    var lagRpc = parseFloat(el('eLag').value);
    var nBatch = parseInt(el('eBatch').value, 10);
    var V = 100.0;
    var veRpc = V - lagRpc;
    var vdRpc = veRpc + rRpc;
    var eligible = lagRpc >= 0;

    var veBatch = V - 0.5;
    var vdBatch = veBatch + 12.0;

    el('eSliceTxt').textContent = rRpc.toFixed(1) + ' ms';
    el('eLagTxt').textContent = (lagRpc >= 0 ? '+' : '') + lagRpc.toFixed(1) + ' ms ' + (eligible ? '(Eligible)' : '(Ineligible)');
    el('eBatchTxt').textContent = nBatch + ' tasks (r=12ms)';
    el('eVeVal').textContent = veRpc.toFixed(1) + ' ms';
    el('eEligSub').textContent = eligible ? 'v_e <= 100.0 -> ELIGIBLE' : 'v_e > 100.0 -> MUST WAIT';
    el('eEligSub').style.color = eligible ? 'var(--good)' : 'var(--bad)';
    el('eVdVal').textContent = vdRpc.toFixed(1) + ' ms';
    el('eBatchVd').textContent = vdBatch.toFixed(1) + ' ms';

    var rpcWins = eligible && (vdRpc <= vdBatch);
    var cfsWait = (nBatch * 4.5).toFixed(1);
    var eevdfWait = rpcWins ? '0.1' : (eligible ? '12.0' : (Math.abs(lagRpc) * nBatch).toFixed(1));
    el('eWinnerTxt').textContent = rpcWins ? 'NEXT ON CPU: RPC Gateway (Earliest v_d)' : (eligible ? 'NEXT: Batch Worker (Earlier v_d)' : 'NEXT: Batch Worker (RPC Ineligible!)');
    el('eWinnerTxt').style.color = rpcWins ? 'var(--good)' : 'var(--warn)';
    el('eDelayCmp').textContent = eevdfWait + ' ms vs ' + cfsWait + ' ms';

    var svg = '';
    svg += '<text x="14" y="38" fill="var(--muted)" font-size="11" font-weight="700">Legacy CFS</text>';
    var cx = 115;
    for (var b = 0; b < nBatch; b++) {
      var bw = Math.floor(470 / (nBatch + 1));
      svg += '<rect x="' + cx + '" y="20" width="' + (bw - 4) + '" height="28" rx="5" fill="var(--panel-alt)" stroke="var(--border)"/>';
      svg += '<text x="' + (cx + bw / 2 - 2) + '" y="38" text-anchor="middle" fill="var(--muted)" font-size="10">Batch #' + (b + 1) + '</text>';
      cx += bw;
    }
    svg += '<rect x="' + cx + '" y="20" width="115" height="28" rx="5" fill="var(--warn)" opacity="0.85"/>';
    svg += '<text x="' + (cx + 57) + '" y="38" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700">RPC (Waits!)</text>';

    svg += '<text x="14" y="102" fill="var(--accent)" font-size="11" font-weight="700">Linux EEVDF</text>';
    if (rpcWins) {
      svg += '<rect x="115" y="84" width="125" height="30" rx="5" fill="var(--good)"/>';
      svg += '<text x="177" y="103" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700">RPC (v_d=' + vdRpc.toFixed(1) + ')</text>';
      var ex = 246;
      for (var k = 0; k < nBatch; k++) {
        var ew = Math.floor(465 / nBatch);
        svg += '<rect x="' + ex + '" y="84" width="' + (ew - 5) + '" height="30" rx="5" fill="var(--panel-alt)" stroke="var(--border)"/>';
        svg += '<text x="' + (ex + ew / 2 - 2) + '" y="103" text-anchor="middle" fill="var(--muted)" font-size="10">Batch #' + (k + 1) + ' (111.5)</text>';
        ex += ew;
      }
    } else {
      svg += '<rect x="115" y="84" width="210" height="30" rx="5" fill="var(--panel-alt)" stroke="var(--accent)" stroke-width="1.8"/>';
      svg += '<text x="220" y="103" text-anchor="middle" fill="var(--ink)" font-size="10.5" font-weight="700">Batch Runs First (v_d=111.5)</text>';
      svg += '<rect x="333" y="84" width="240" height="30" rx="5" fill="var(--bad-soft)" stroke="var(--bad)"/>';
      svg += '<text x="453" y="103" text-anchor="middle" fill="var(--bad)" font-size="10.5" font-weight="700">RPC Deferred (' + (eligible ? 'v_d=' + vdRpc.toFixed(1) : 'lag<0 Ineligible') + ')</text>';
    }
    el('eevdfSvg').innerHTML = svg;

    el('eNote').textContent = eligible
      ? ('Because RPC has positive lag (' + lagRpc.toFixed(1) + 'ms >= 0), it is Eligible (v_e <= V). Its short slice r=' + rRpc.toFixed(1) + 'ms yields virtual deadline v_d=' + vdRpc.toFixed(1) + 'ms, preempting 12ms batch workers immediately without stealing long-term CPU share!')
      : ('RPC overran its slice and now carries negative lag (' + lagRpc.toFixed(1) + 'ms < 0 -> v_e > V). EEVDF marks it Ineligible so short-slice tasks can never starve batch workers!');
  }

  el('tabQuota').addEventListener('click', function() {
    this.classList.add('active');
    el('tabEevdf').classList.remove('active');
    el('viewQuota').classList.remove('hidden');
    el('viewEevdf').classList.add('hidden');
  });
  el('tabEevdf').addEventListener('click', function() {
    this.classList.add('active');
    el('tabQuota').classList.remove('active');
    el('viewEevdf').classList.remove('hidden');
    el('viewQuota').classList.add('hidden');
    renderEevdf();
  });

  ['qThreads', 'qLimit', 'qDemand'].forEach(function(id) { el(id).addEventListener('input', renderQuota); });
  ['eSlice', 'eLag', 'eBatch'].forEach(function(id) { el(id).addEventListener('input', renderEevdf); });
  renderQuota();
})();
</script>
</body>
</html>
```

---

## 5. What a Container Actually Is: Namespaces, `seccomp-bpf` & OverlayFS

To the Linux kernel, **"container" is not a first-class object**. Every Docker or Kubernetes `containerd` pod is simply an ordinary Linux process spawned via `clone3()` wearing four orthogonal Ring 0 isolation layers:

1. **8 Linux Namespaces (*What the process can see*)**:
   - `CLONE_NEWPID` (remaps container PID 1 to a host PID like `48291`; killing container PID 1 sends `SIGKILL` to all descendants in that PID namespace), `CLONE_NEWNET` (isolated `veth` pair, routing tables, sockets), `CLONE_NEWNS` (mount table isolated via **`pivot_root()`**—never `chroot()`, which leaves root FDs escapable), `CLONE_NEWUSER` (rootless UID `0` inside container mapped to unprivileged UID `165536` on host), plus `ipc`, `uts`, `cgroup`, and `time`.
2. **cgroups v2 (*How much hardware it can consume*)**: `cpu.weight` / `cpu.max`, `memory.max` / `memory.high`, `io.max` (per-NVMe `rbps`/`riops`), and `pids.max` (stopping fork bombs).
3. **Linux Capabilities & `seccomp-bpf` (*Which syscalls it may invoke*)**:
   - Root's power is split into ~41 capabilities (`CAP_NET_ADMIN`, `CAP_BPF`, `CAP_SYS_PTRACE`). Never grant `CAP_SYS_ADMIN`—it enables mount/namespace escapes equivalent to full host root.
   - **`seccomp-bpf`** attaches a classic BPF filter inside `secure_computing()` right after `entry_SYSCALL_64`, inspecting `seccomp_data { nr, arch, args[6] }` *before* dispatching kernel C code—blocking dangerous syscalls (`kexec_load`, `mount`, `bpf`, `userfaultfd`, `keyctl`) with `SCMP_ACT_ERRNO(EPERM)` and shrinking the kernel CVE attack surface by ~45%.
4. **OverlayFS (*Layered Copy-on-Write Union Filesystem*)**:
   - Unions immutable OCI image layers (`lowerdir`) beneath an ephemeral writable `upperdir`.
   - **Hidden Latency Trap**: Opening an existing `500 MiB` SQLite/log file from `lowerdir` with `O_WRONLY` or `O_RDWR` forces OverlayFS to perform a **synchronous full-file `copy_up`** from `lowerdir` into `upperdir` before `open()` returns! Always mount stateful databases, WAL logs, and scratch queues onto dedicated `emptyDir` or CSI NVMe volumes—never OverlayFS rootfs.

### Production Go Telemetry: Reading Live cgroups v2 CPU Throttling & PSI

Never rely solely on host CPU metrics. Instrument every latency-critical Go service (or sidecar collector) to read its own cgroup v2 `cpu.stat` and Pressure Stall Information (`cpu.pressure`) directly:

```go
package cgroupmon

import (
	"bufio"
	"os"
	"strconv"
	"strings"
)

type CpuCgroupStats struct {
	UsageUsec     uint64
	NrPeriods     uint64
	NrThrottled   uint64
	ThrottledUsec uint64
}

// ReadCgroupV2CpuStat parses /sys/fs/cgroup/cpu.stat inside a Linux container (cgroups v2).
func ReadCgroupV2CpuStat() (CpuCgroupStats, error) {
	f, err := os.Open("/sys/fs/cgroup/cpu.stat")
	if err != nil {
		return CpuCgroupStats{}, err
	}
	defer f.Close()

	var out CpuCgroupStats
	sc := bufio.NewScanner(f)
	for sc.Scan() {
		fields := strings.Fields(sc.Text())
		if len(fields) != 2 {
			continue
		}
		val, err := strconv.ParseUint(fields[1], 10, 64)
		if err != nil {
			continue
		}
		switch fields[0] {
		case "usage_usec":
			out.UsageUsec = val
		case "nr_periods":
			out.NrPeriods = val
		case "nr_throttled":
			out.NrThrottled = val
		case "throttled_usec":
			out.ThrottledUsec = val
		}
	}
	return out, sc.Err()
}
```

---

## 6. Failure Postmortem: The 92ms P99 Spike on an "Idle" 192-Core K8s Fleet

- **Incident**: After migrating a Go payment-authorization service from 8-vCPU VMs to 192-core AMD EPYC Kubernetes nodes (`requests.cpu: 1000m`, `limits.cpu: 2000m`), P99 latency jumped from `7 ms` to **`92 ms`**, even though cluster CPU utilization sat at `18%` and pod CPU averaged `380m`.
- **Root Cause**: Two compounding kernel interactions fired simultaneously:
  1. **Uncapped `GOMAXPROCS`**: Older services built without cgroup-aware `GOMAXPROCS` read `/proc/cpuinfo` from the host namespace (`CLONE_NEWPID` does *not* virtualize `/proc/cpuinfo` without LXCFS!) and spawned **192 OS worker threads**. Whenever 20 concurrent RPCs arrived together, 20 OS threads burned the `200 ms` `cpu.max` quota in `10 ms` and froze for **`90 ms`** (`nr_throttled / nr_periods = 34%`).
  2. **Cross-CCD Bounce**: Without NUMA alignment, those 20 threads scattered across all 12 EPYC CCD chiplets, turning shared Go channel handoffs into `55 ns` Infinity Fabric cache misses.
- **Remediation**: Upgraded to cgroup-aware Go runtime (`GOMAXPROCS` auto-clamped to `max(2, ceil(requests))`), removed `limits.cpu` (relying on `cpu.weight` via accurate `requests.cpu: 2000m`), and enabled kubelet `TopologyManagerPolicy: single-numa-node` for Tier-0 payment pods—dropping P99 from `92 ms` to **`4.8 ms`** while cutting total replica count by 40%.
