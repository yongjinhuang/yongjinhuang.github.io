# Linux Kernel, Memory & I/O Internals

## Why OS & Kernel Internals Are the Ultimate Leverage Layer in 2027

In 2020, a backend engineer could treat the Linux kernel as an infinitely fast, zero-cost abstraction beneath Go goroutines, JVM threads, and Kubernetes pods. A SATA SSD delivered 50,000 IOPS at `150 us` latency, and a 10GbE NIC delivered 14.8 million packets per second (`67.2 ns` per packet)—slow enough that a `1.2 us` system call or a `Netfilter` rule scan barely registered in profiling flamegraphs.

By 2027, datacenter hardware physics inverted the bottleneck:

1. **Storage Caught Up to DRAM Latency**: PCIe Gen5 NVMe drives sustain **14+ GB/s sequential throughput** and **3.2 million random 4KiB IOPS** per drive at `< 9 us` device latency. Spending `2.5 us` across `epoll_wait` + `pread64` syscalls, VFS lock acquisition, and kernel-to-user page copies consumes nearly **30% of total I/O time** in software overhead alone.
2. **Network Inter-Packet Budgets Shrunk to Dozens of Clock Cycles**: On a 200GbE or 400GbE NIC handling 64-byte minimum Ethernet frames, packets arrive every **1.6 to 3.3 nanoseconds**—roughly **6 to 12 CPU clock cycles** on a 3.6 GHz server core. Allocating a single 256-byte `struct sk_buff` in the Linux slab allocator (~`45 cycles`) and traversing linear `iptables` chains makes line-rate processing mathematically impossible without **eBPF XDP** and **`sockmap`**.
3. **Cloud Multi-Tenancy Created Invisible Tail-Latency Cliffs**: High-density 192-core EPYC / Graviton4 Kubernetes nodes pack dozens of latency-sensitive RPC services alongside batch AI pre-processors. Engineers who do not understand **Transparent HugePage (THP) compaction stalls**, **cross-core TLB shootdowns**, **EEVDF virtual deadlines**, and **cgroups v2 `cpu.max` quota throttling** routinely over-provision cluster compute by 3x–5x (wasting USD 250,000+ annually) chasing mysterious P99 latency spikes.

This category builds rigorous, first-principles mastery of the modern Linux 6.6–6.14+ kernel—from hardware privilege rings and 5-level radix page tables up through `io_uring` shared ring buffers and eBPF in-kernel datapaths.

---

## 1. Hardware Privilege Rings & System Call Anatomy

Modern processors enforce memory and I/O isolation in silicon before a single line of kernel C or Rust executes. While `x86_64` defines four historic privilege rings (`Ring 0` through `Ring 3`), Linux uses only two hardware states, mirroring `ARM64` Exception Levels:

| Hardware Privilege State | `x86_64` Mode | `ARM64` (`AArch64`) Mode | Allowed CPU Instructions & Address Space |
| :--- | :--- | :--- | :--- |
| **Userspace (Unprivileged)** | **Ring 3** (`CPL = 3`) | **EL0** | General-purpose ALU, AVX-512/SVE SIMD, unprivileged virtual addresses (`0x0000000000000000` – `0x00007fffffffffff` on LA48). Faults (`#GP` / Sync Exception) on `MOV CR3`, `IN`/`OUT`, `WRMSR`, `HLT`, or kernel page access (`U/S = 0`). |
| **Kernel Mode (Privileged)** | **Ring 0** (`CPL = 0`) | **EL1** | Full MMU control (`CR3`/`TTBR1_EL1`), PCIe MMIO BAR mappings, interrupt controller (`APIC`/`GICv4`), eBPF JIT execution, VFS, scheduler, and direct physical memory map (`0xffff888000000000+`). |
| **Hypervisor / VMM** | **VMX Root** (`Ring -1`) | **EL2** | KVM / Nitro / Firecracker EPT / Stage-2 nested page tables translating Guest Physical Addresses (GPA) to Host Physical Addresses (HPA). |

### Exact Hardware Sequence of a 64-Bit `SYSCALL`

When a Go runtime or `libc` wrapper invokes `read(fd, buf, 4096)`, userspace cannot simply `CALL` a kernel function pointer. Instead, it executes the architectural **`SYSCALL`** instruction (`SVC #0` on `ARM64`):

1. **Register Marshaling**: Userspace places the syscall number in `RAX` (`X8` on `ARM64`) and up to 6 arguments in `RDI, RSI, RDX, R10, R8, R9` (`X0–X5` on `ARM64`).
2. **Silicon Trap (`SYSCALL`)**: The CPU atomically saves the user instruction pointer `RIP` into `RCX`, saves `RFLAGS` into `R11`, masks interrupts via `IA32_FMASK`, elevates `CS.CPL` from `3` to `0`, and loads the kernel entry point `entry_SYSCALL_64` from the `IA32_LSTAR` Model-Specific Register (MSR).
3. **Per-CPU Context & KPTI Switch**: The kernel executes `SWAPGS` to swap the user `GS.base` register with the kernel's per-CPU data area (`cpu_current_top_of_stack`), switches `RSP` to the thread's 16 KiB kernel stack, and—if **KPTI (Kernel Page-Table Isolation)** is active for Meltdown mitigation—writes `CR3` to flip from the shadow user page table to the full kernel page table.
4. **Dispatch & Speculation Barriers**: `do_syscall_64` indexes `sys_call_table[rax]` using array-index masking (`array_index_nospec`) to block Spectre v1 out-of-bounds speculation, runs the subsystem handler (e.g., `ksys_read` -> `vfs_read`), and returns via `SYSRETQ` (`ERET` on `ARM64`), flushing or scrubbing branch predictors (`IBPB`/`BHB`) when CPU security mitigations require it.

> [!TIP] How `vDSO` Achieves Syscall-Free Kernel Reads in `4 ns`
> Not every "system call" traps into Ring 0! Linux maps a tiny read-only shared page called the **vDSO (`linux-vdso.so.1`)** directly into every process's Ring 3 address space alongside a shared data page (`vvar`) updated by kernel timer interrupts. Calls like `clock_gettime(CLOCK_MONOTONIC)` and `gettimeofday()` read the hardware Time Stamp Counter (`RDTSC` / `CNTVCT_EL0`) and scale it entirely in Ring 3 userspace—dropping latency from `~140 ns` (`SYSCALL`) to **`~4.2 ns`**.

---

## 2. The 2027 Linux Latency & Bandwidth Hierarchy

Every Staff systems design calculation rests on knowing relative hardware latencies across orders of magnitude. Memorize both the **raw nanosecond cost** and the **human-scale intuition** (1 CPU cycle at 3.5 GHz $\approx 0.286\text{ ns}$):

| Hardware / Kernel Operation | Typical 2027 Latency | CPU Cycles (@ 3.5 GHz) | Architectural Root Cause & Hidden Multiplier |
| :--- | :--- | :--- | :--- |
| **L1d Cache Hit (32–48 KiB per core)** | `1.1 ns` | 4 cycles | Load-to-use pipeline latency inside private core SRAM. |
| **L2 Cache Hit (1–2 MiB per core)** | `3.8 ns` | 13 cycles | Private core unified cache; dTLB hit resolves physical frame in parallel. |
| **vDSO `clock_gettime()` (Ring 3 only)** | `4.2 ns` | 15 cycles | Zero privilege switch; reads `RDTSC` + `vvar` sequence lock in userspace. |
| **L3 Shared LLC Hit (Same CCD / Die)** | `11–18 ns` | 40–65 cycles | Ring/mesh interconnect hop across sibling cores on the same chiplet. |
| **Local Socket DDR5-6400 DRAM Fetch** | `65–82 ns` | 230–290 cycles | Row-buffer miss + memory controller serialization. |
| **Remote Socket NUMA DRAM (UPI / xGMI)** | `135–190 ns` | 470–665 cycles | Cross-socket coherent interconnect hop; destroys tail latency if unpinned. |
| **Minimal `getpid()` Raw `SYSCALL` (No KPTI / ARM64)** | `55–85 ns` | 195–300 cycles | `SVC #0` / `SYSCALL` pipeline drain + stack swap + return barrier. |
| **Mitigated `SYSCALL` (KPTI + Spectre-BHB)** | `145–260 ns` | 510–910 cycles | Shadow `CR3` flip + indirect branch predictor scrub on kernel exit. |
| **4-Level Cold Page Walk (dTLB + STLB Miss)** | `180–310 ns` | 630–1,085 cycles | Up to 4 sequential pointer-chasing reads (`PGD`->`PUD`->`PMD`->`PTE`) in DRAM. |
| **Cross-Core `futex` Contention / Context Switch** | `1.8–4.5 us` | 6,300–15,750 cycles | Direct `__switch_to` (`~1.5 us`) + **indirect L1/L2 cache eviction tax (`15–60 us`)**. |
| **PCIe Gen5 NVMe 4KiB Read (`io_uring` Polled)** | `7.5–12 us` | 26,000–42,000 cycles | Zero-syscall SQPOLL + PCIe Gen5 DMA directly into registered page buffer. |
| **Same-Host Envoy TCP Loopback (`iptables`)** | `65–110 us` | 225,000+ cycles | Full TCP/IP segmentation, `Netfilter` rule scans, and 2 context switches (**`< 10 us` with eBPF `sockmap`**). |

### Quantifying the Syscall & Context-Switch CPU Tax

Suppose a high-throughput service processes $\lambda$ I/O operations per second on a core running at clock frequency $f_{\text{CPU}}$. Each operation incurs $k$ system calls costing $C_{\text{sys}}$ cycles (entry/exit + Spectre barriers) plus $C_{\text{cache}}$ indirect instruction/data cache refill cycles:

$$U_{\text{kernel\_tax}} = \frac{\lambda \cdot k \cdot \left(C_{\text{sys}} + C_{\text{cache}}\right)}{f_{\text{CPU}}}$$

For a traditional `epoll` proxy executing **3 syscalls per packet/message** (`epoll_wait` amortized + `recvfrom` + `sendto`, $k = 2.2$) at $\lambda = 600,000\text{ ops/s}$ on a $3.5\text{ GHz}$ core where mitigated `SYSCALL` + `sk_buff` copy + cache pollution costs $C_{\text{sys}} + C_{\text{cache}} = 2,100\text{ cycles}$:

$$U_{\text{kernel\_tax}} = \frac{600,000 \times 2.2 \times 2,100}{3.5 \times 10^9} = \mathbf{79.2\% \text{ of the entire CPU core!}}$$

Nearly **80% of CPU silicon** is burned crossing the Ring 3/Ring 0 boundary before parsing a single HTTP header or protobuf field. Explore this exact hardware boundary interactively below.

---

## 3. Interactive Syscall, Privilege Ring & Latency Explorer

Use the simulator below to compare how `vDSO`, mitigated `SYSCALL`, `epoll` ping-pong, `io_uring SQPOLL`, and `eBPF XDP` traverse hardware privilege rings and impact single-core CPU saturation as throughput scales.

```html preview title="2027 Linux Privilege Ring, Syscall & I/O Latency Explorer"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Linux Privilege Ring & Latency Explorer</title>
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
    --good-soft: rgba(5, 150, 105, 0.13);
    --warn: #d97706;
    --warn-soft: rgba(217, 119, 6, 0.14);
    --bad: #dc2626;
    --bad-soft: rgba(220, 38, 38, 0.13);
    --ring3: #3b82f6;
    --ring0: #8b5cf6;
    --hw: #0d9488;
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
      --good-soft: rgba(63, 185, 80, 0.16);
      --warn: #d29922;
      --warn-soft: rgba(210, 153, 34, 0.18);
      --bad: #f85149;
      --bad-soft: rgba(248, 81, 73, 0.18);
      --ring3: #58a6ff;
      --ring0: #bc8cff;
      --hw: #2dd4bf;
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
    --good-soft: rgba(63, 185, 80, 0.16);
    --warn: #d29922;
    --warn-soft: rgba(210, 153, 34, 0.18);
    --bad: #f85149;
    --bad-soft: rgba(248, 81, 73, 0.18);
    --ring3: #58a6ff;
    --ring0: #bc8cff;
    --hw: #2dd4bf;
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
    font-size: 13.5px;
    line-height: 1.45;
  }
  .wrap { padding: 16px 18px; max-width: 980px; margin: 0 auto; }
  .top-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 10px;
    margin-bottom: 12px;
  }
  .ctrl-card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 10px 12px;
  }
  .ctrl-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
    display: flex;
    justify-content: space-between;
    margin-bottom: 6px;
  }
  select, input[type="range"] {
    width: 100%;
    accent-color: var(--accent);
  }
  select {
    background: var(--panel-alt);
    color: var(--ink);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 6px 8px;
    font-size: 12.5px;
    font-weight: 600;
  }
  .pill-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .mode-btn {
    background: var(--panel);
    color: var(--ink);
    border: 1px solid var(--border);
    border-radius: 7px;
    padding: 6px 10px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .mode-btn.active {
    background: var(--accent-soft);
    border-color: var(--accent);
    color: var(--accent);
  }
  .svg-panel {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 12px;
    margin-bottom: 12px;
  }
  .metrics-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 155px), 1fr));
    gap: 10px;
    margin-bottom: 12px;
    font-variant-numeric: tabular-nums;
  }
  .metric-box {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 10px 12px;
  }
  .metric-k { font-size: 11px; color: var(--muted); font-weight: 600; text-transform: uppercase; }
  .metric-v { font-size: 19px; font-weight: 800; margin-top: 3px; }
  .metric-sub { font-size: 11.5px; color: var(--muted); margin-top: 2px; }
  .bar-card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 12px;
    font-variant-numeric: tabular-nums;
  }
  .stack-bar {
    height: 18px;
    border-radius: 6px;
    background: var(--panel-alt);
    overflow: hidden;
    display: flex;
    margin: 8px 0;
    border: 1px solid var(--border);
  }
  .seg { height: 100%; transition: width 0.2s ease; }
  .legend { display: flex; flex-wrap: wrap; gap: 12px; font-size: 11.5px; color: var(--muted); }
  .dot { display: inline-block; width: 9px; height: 9px; border-radius: 2px; margin-right: 5px; vertical-align: middle; }
  .note-banner {
    margin-top: 10px;
    padding: 9px 11px;
    border-radius: 8px;
    font-size: 12.5px;
    border-left: 3px solid var(--accent);
    background: var(--accent-soft);
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="pill-row" id="opButtons">
    <button type="button" class="mode-btn active" data-op="epoll">epoll + read/write (Ping-Pong)</button>
    <button type="button" class="mode-btn" data-op="vdso">vDSO clock_gettime (Ring 3)</button>
    <button type="button" class="mode-btn" data-op="syscall">Raw getpid() SYSCALL</button>
    <button type="button" class="mode-btn" data-op="uring">io_uring + SQPOLL + FixedBuf</button>
    <button type="button" class="mode-btn" data-op="xdp">eBPF XDP Driver Packet Path</button>
  </div>

  <div class="top-grid">
    <div class="ctrl-card">
      <div class="ctrl-label"><span>CPU & Mitigation Profile</span></div>
      <select id="archSelect">
        <option value="x86_mit">x86_64 (KPTI + Spectre-BHB Default)</option>
        <option value="x86_nomit">x86_64 (PCID Active, KPTI Off)</option>
        <option value="arm64">ARM64 Graviton4 (EL0/EL1 Split TTBR)</option>
      </select>
    </div>
    <div class="ctrl-card">
      <div class="ctrl-label">
        <span>Target Throughput / Core</span>
        <span id="rateLabel">500k ops/s</span>
      </div>
      <input type="range" id="rateSlider" min="50" max="2500" step="50" value="500" />
    </div>
  </div>

  <div class="svg-panel">
    <svg viewBox="0 0 760 195" width="100%" height="auto" role="img" aria-label="Privilege Ring Crossing Path">
      <rect x="10" y="12" width="220" height="170" rx="10" fill="none" stroke="var(--ring3)" stroke-width="1.6" stroke-dasharray="5,3"/>
      <text x="22" y="31" fill="var(--ring3)" font-size="11" font-weight="700">RING 3 / EL0 USERSPACE</text>

      <rect id="boxApp" x="26" y="46" width="188" height="52" rx="8" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.5"/>
      <text x="120" y="69" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="700">Application / Runtime</text>
      <text id="subApp" x="120" y="86" text-anchor="middle" fill="var(--muted)" font-size="10.5">Go / Rust / C Worker</text>

      <rect id="boxShared" x="26" y="114" width="188" height="54" rx="8" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.5"/>
      <text id="titleShared" x="120" y="137" text-anchor="middle" fill="var(--ink)" font-size="11.5" font-weight="700">vDSO / Shared mmap Ring</text>
      <text id="subShared" x="120" y="154" text-anchor="middle" fill="var(--muted)" font-size="10.5">Idle in legacy syscall mode</text>

      <rect x="268" y="12" width="234" height="170" rx="10" fill="none" stroke="var(--ring0)" stroke-width="1.6" stroke-dasharray="5,3"/>
      <text x="280" y="31" fill="var(--ring0)" font-size="11" font-weight="700">RING 0 / EL1 LINUX KERNEL</text>

      <rect id="boxTrap" x="284" y="46" width="202" height="52" rx="8" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.5"/>
      <text id="titleTrap" x="385" y="69" text-anchor="middle" fill="var(--ink)" font-size="11.5" font-weight="700">SYSCALL / CR3 / Spectre Gate</text>
      <text id="subTrap" x="385" y="86" text-anchor="middle" fill="var(--muted)" font-size="10.5">SWAPGS + KPTI + SYSRET</text>

      <rect id="boxSubsys" x="284" y="114" width="202" height="54" rx="8" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.5"/>
      <text id="titleSubsys" x="385" y="137" text-anchor="middle" fill="var(--ink)" font-size="11.5" font-weight="700">VFS / sk_buff / SQPOLL / eBPF</text>
      <text id="subSubsys" x="385" y="154" text-anchor="middle" fill="var(--muted)" font-size="10.5">fdget + copy_to_user</text>

      <rect x="540" y="12" width="210" height="170" rx="10" fill="none" stroke="var(--hw)" stroke-width="1.6" stroke-dasharray="5,3"/>
      <text x="552" y="31" fill="var(--hw)" font-size="11" font-weight="700">SILICON / PCIe Gen5 DMA</text>

      <rect id="boxHw" x="556" y="68" width="178" height="86" rx="8" fill="var(--panel-alt)" stroke="var(--border)" stroke-width="1.5"/>
      <text id="titleHw" x="645" y="103" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="700">NVMe Queue / NIC RX Ring</text>
      <text id="subHw" x="645" y="122" text-anchor="middle" fill="var(--muted)" font-size="10.5">Zero-Copy DMA / TSC</text>
      <text id="subHw2" x="645" y="139" text-anchor="middle" fill="var(--hw)" font-size="10.5" font-weight="700">3.5 GHz Core Clock</text>

      <line id="edgeTrap" x1="214" y1="72" x2="284" y2="72" stroke="var(--border)" stroke-width="2.6"/>
      <line id="edgeShared" x1="214" y1="141" x2="284" y2="141" stroke="var(--border)" stroke-width="2.6"/>
      <line id="edgeK" x1="385" y1="98" x2="385" y2="114" stroke="var(--border)" stroke-width="2.4"/>
      <line id="edgeDma" x1="486" y1="138" x2="556" y2="115" stroke="var(--border)" stroke-width="2.6"/>
    </svg>
  </div>

  <div class="metrics-grid">
    <div class="metric-box">
      <div class="metric-k">Ring Crossings / Op</div>
      <div class="metric-v" id="mCrossings">4</div>
      <div class="metric-sub" id="mCrossSub">2 syscalls (enter + exit)</div>
    </div>
    <div class="metric-box">
      <div class="metric-k">Kernel Overhead / Op</div>
      <div class="metric-v" id="mLatency">620 ns</div>
      <div class="metric-sub" id="mCycles">2,170 CPU cycles</div>
    </div>
    <div class="metric-box">
      <div class="metric-k">Core CPU Burned on OS Tax</div>
      <div class="metric-v" id="mCpuPct">31.0%</div>
      <div class="metric-sub" id="mHeadroom">69.0% left for app logic</div>
    </div>
    <div class="metric-box">
      <div class="metric-k">Single-Core Ceiling</div>
      <div class="metric-v" id="mCeiling">1.61M/s</div>
      <div class="metric-sub">Before 100% OS saturation</div>
    </div>
  </div>

  <div class="bar-card">
    <div class="ctrl-label">
      <span>Per-Core Cycle Budget Breakdown @ <span id="barRateTxt">500k ops/s</span></span>
      <span id="statusBadge">HEALTHY HEADROOM</span>
    </div>
    <div class="stack-bar">
      <div class="seg" id="segTrap" style="background: var(--bad); width: 15%;"></div>
      <div class="seg" id="segCopy" style="background: var(--warn); width: 16%;"></div>
      <div class="seg" id="segFree" style="background: var(--good); width: 69%;"></div>
    </div>
    <div class="legend">
      <span><i class="dot" style="background: var(--bad);"></i>Ring Trap + CR3/Spectre (<span id="legTrap">15%</span>)</span>
      <span><i class="dot" style="background: var(--warn);"></i>VFS/sk_buff + Cache Pollution (<span id="legCopy">16%</span>)</span>
      <span><i class="dot" style="background: var(--good);"></i>Available Application Compute (<span id="legFree">69%</span>)</span>
    </div>
    <div class="note-banner" id="insightBox"></div>
  </div>
</div>

<script>
(function() {
  var state = { op: 'epoll', arch: 'x86_mit', rateK: 500 };
  var archTrapNs = { x86_mit: 195, x86_nomit: 82, arm64: 68 };

  var profiles = {
    vdso: {
      syscalls: 0,
      copyNs: 4.2,
      active: ['boxApp', 'boxShared'],
      edges: [],
      sharedTxt: 'Reads vvar + RDTSC in Ring 3',
      trapTxt: 'Bypassed (0 Ring 0 traps)',
      subsysTxt: 'Timer IRQ updates vvar async',
      hwTxt: 'TSC Hardware Counter',
      note: 'vDSO maps kernel timekeeping data read-only into Ring 3. Zero SYSCALL instructions, zero KPTI page-table flips, and >200M calls/sec ceiling per core.'
    },
    syscall: {
      syscalls: 1,
      copyNs: 18,
      active: ['boxApp', 'boxTrap'],
      edges: ['edgeTrap'],
      sharedTxt: 'Unused on raw SYSCALL',
      trapTxt: '1x SYSCALL + 1x SYSRETQ',
      subsysTxt: 'Reads task_struct->tgid',
      hwTxt: 'L1d Kernel Stack Only',
      note: 'Even a trivial getpid() pays full pipeline serialization, SWAPGS, and KPTI/Spectre exit barriers when mitigations are active.'
    },
    epoll: {
      syscalls: 2.2,
      copyNs: 235,
      active: ['boxApp', 'boxTrap', 'boxSubsys', 'boxHw'],
      edges: ['edgeTrap', 'edgeK', 'edgeDma'],
      sharedTxt: 'Unused (per-op syscall buffers)',
      trapTxt: 'epoll_wait + read/write traps',
      subsysTxt: 'fdget lock + copy_to_user + skb',
      hwTxt: 'NIC / NVMe Interrupt + Copy',
      note: 'Traditional epoll readiness loops cross Ring 3 <-> Ring 0 multiple times per message, thrashing dTLB/L1i caches and saturating a core around ~1.3M ops/s.'
    },
    uring: {
      syscalls: 0,
      copyNs: 46,
      active: ['boxApp', 'boxShared', 'boxSubsys', 'boxHw'],
      edges: ['edgeShared', 'edgeDma'],
      sharedTxt: 'mmap SQ/CQ Ring (store_release)',
      trapTxt: 'Bypassed via SQPOLL kthread',
      subsysTxt: 'Polls SQ tail + Fixed FDs/Buffers',
      hwTxt: 'Direct PCIe DMA to Pinned RAM',
      note: 'io_uring with IORING_SETUP_SQPOLL + registered fixed buffers eliminates Ring 3->0 traps and kernel-to-user copies, sustaining multi-million NVMe/Net IOPS.'
    },
    xdp: {
      syscalls: 0,
      copyNs: 28,
      active: ['boxSubsys', 'boxHw'],
      edges: ['edgeDma'],
      sharedTxt: 'BPF RingBuf telemetry only',
      trapTxt: 'Zero userspace wakeups on DROP/TX',
      subsysTxt: 'JIT eBPF in NIC NAPI poll loop',
      hwTxt: 'NIC RX Ring DMA Page Pool',
      note: 'eBPF XDP executes directly inside the NIC driver NAPI poll before sk_buff allocation or Netfilter, dropping or load-balancing >24M packets/s on 1 core.'
    }
  };

  function el(id) { return document.getElementById(id); }

  function render() {
    var p = profiles[state.op];
    var singleTrapNs = archTrapNs[state.arch];
    var trapNs = p.syscalls * singleTrapNs;
    var totalNs = trapNs + p.copyNs;
    var cycles = Math.round(totalNs * 3.5);
    var rateOps = state.rateK * 1000;

    var trapPct = (rateOps * trapNs) / 1e9 * 100;
    var copyPct = (rateOps * p.copyNs) / 1e9 * 100;
    var totalPct = trapPct + copyPct;
    var clampedTrap = Math.min(100, trapPct);
    var clampedCopy = Math.min(100 - clampedTrap, copyPct);
    var freePct = Math.max(0, 100 - clampedTrap - clampedCopy);
    var ceilingM = (1e9 / totalNs) / 1e6;

    el('rateLabel').textContent = state.rateK >= 1000 ? (state.rateK / 1000).toFixed(2) + 'M ops/s' : state.rateK + 'k ops/s';
    el('barRateTxt').textContent = el('rateLabel').textContent;
    el('mCrossings').textContent = p.syscalls === 0 ? '0' : (p.syscalls * 2).toFixed(1).replace('.0', '');
    el('mCrossSub').textContent = p.syscalls === 0 ? 'Zero Ring 3->0 transitions' : p.syscalls + ' syscalls/op';
    el('mLatency').textContent = totalNs < 10 ? totalNs.toFixed(1) + ' ns' : Math.round(totalNs) + ' ns';
    el('mCycles').textContent = cycles.toLocaleString() + ' cycles @ 3.5 GHz';
    el('mCpuPct').textContent = Math.min(999, totalPct).toFixed(1) + '%';
    el('mCpuPct').style.color = totalPct > 85 ? 'var(--bad)' : (totalPct > 50 ? 'var(--warn)' : 'var(--good)');
    el('mHeadroom').textContent = totalPct >= 100 ? 'CORE OVERLOADED (Drops/Queueing)' : freePct.toFixed(1) + '% left for app logic';
    el('mCeiling').textContent = ceilingM >= 100 ? Math.round(ceilingM) + 'M/s' : ceilingM.toFixed(2) + 'M/s';

    el('segTrap').style.width = clampedTrap.toFixed(1) + '%';
    el('segCopy').style.width = clampedCopy.toFixed(1) + '%';
    el('segFree').style.width = freePct.toFixed(1) + '%';
    el('legTrap').textContent = trapPct.toFixed(1) + '%';
    el('legCopy').textContent = copyPct.toFixed(1) + '%';
    el('legFree').textContent = freePct.toFixed(1) + '%';

    var badge = el('statusBadge');
    if (totalPct >= 100) {
      badge.textContent = 'SATURATED (>100% 1 CORE)';
      badge.style.color = 'var(--bad)';
    } else if (totalPct >= 60) {
      badge.textContent = 'HIGH KERNEL TAX';
      badge.style.color = 'var(--warn)';
    } else {
      badge.textContent = 'HEALTHY HEADROOM';
      badge.style.color = 'var(--good)';
    }

    el('subShared').textContent = p.sharedTxt;
    el('subTrap').textContent = p.trapTxt;
    el('subSubsys').textContent = p.subsysTxt;
    el('subHw').textContent = p.hwTxt;
    el('insightBox').textContent = p.note;

    var boxes = ['boxApp', 'boxShared', 'boxTrap', 'boxSubsys', 'boxHw'];
    for (var i = 0; i < boxes.length; i++) {
      var b = el(boxes[i]);
      var on = p.active.indexOf(boxes[i]) !== -1;
      b.setAttribute('stroke', on ? 'var(--accent)' : 'var(--border)');
      b.setAttribute('stroke-width', on ? '2.3' : '1.4');
      b.style.opacity = on ? '1' : '0.48';
    }
    var edges = ['edgeTrap', 'edgeShared', 'edgeK', 'edgeDma'];
    for (var j = 0; j < edges.length; j++) {
      var ed = el(edges[j]);
      var eOn = p.edges.indexOf(edges[j]) !== -1;
      ed.setAttribute('stroke', eOn ? 'var(--accent)' : 'var(--border)');
      ed.setAttribute('stroke-width', eOn ? '3.2' : '1.6');
      ed.style.opacity = eOn ? '1' : '0.35';
    }
  }

  var btns = el('opButtons').querySelectorAll('.mode-btn');
  for (var i = 0; i < btns.length; i++) {
    btns[i].addEventListener('click', function() {
      for (var k = 0; k < btns.length; k++) btns[k].classList.remove('active');
      this.classList.add('active');
      state.op = this.getAttribute('data-op');
      render();
    });
  }
  el('archSelect').addEventListener('change', function() { state.arch = this.value; render(); });
  el('rateSlider').addEventListener('input', function() { state.rateK = parseInt(this.value, 10); render(); });
  render();
})();
</script>
</body>
</html>
```

---

## 4. End-to-End Linux Kernel Subsystem Map & Curriculum Roadmap

Every system call, page fault, or hardware interrupt traverses one of four tightly coupled Ring 0 subsystems. Each chapter in this category dissects one subsystem down to kernel data structures, hardware registers, and production postmortems:

```html preview title="End-to-End Linux Kernel Subsystem Map & Curriculum Road"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>End-to-End Linux Kernel Subsystem Map &amp; Curriculum Road</title>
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
      max-width: 1292px;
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
    svg { display: block; width: 100%; min-width: 1292px; }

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
    <p class="eyebrow">Architecture · Systems And Security</p>
    <h1>End-to-End Linux Kernel Subsystem Map &amp; Curriculum Road</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1292 540" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">End-to-End Linux Kernel Subsystem Map &amp; Curriculum Road</title>
        <desc id="00-readme-0-0-desc">Architecture diagram for 4. End-to-End Linux Kernel Subsystem Map &amp; Curriculum Road illustrating relationships across Ring 3 / EL0 Userspace (Go, Rust, JVM, vLLM, Postgres), Privilege Boundary (SYSCALL, vDSO, mmap Rings,</desc>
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
        <path class="dd-line-accent" d="M 260,226 H 280 V 230 H 352" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 568,195 H 580 Q 588,195 588,187 V 98 Q 588,90 596,90 H 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 568,216 H 601 Q 604,216 604,219 V 219 Q 604,222 607,222 H 688" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 568,236 H 612 Q 620,236 620,244 V 346 Q 620,354 628,354 H 692" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 568,257 H 628 Q 636,257 636,265 V 416 Q 636,424 644,424 H 928 Q 936,424 936,416 V 241 Q 936,233 944,233 H 1008" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 260,226 H 280 V 230 H 352"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Ring 3 / EL0 Userspace">
          <rect class="dd-mask" x="48" y="192" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="48" y="192" width="212" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="56" y="198" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="70" y="207" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="154" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ring 3 / EL0 Userspace</text>
          <text class="dd-txt-muted" x="154" y="247" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Go, Rust, JVM, vLLM, Postgres)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Privilege Boundary">
          <rect class="dd-mask" x="352" y="168" width="216" height="116" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="352" y="168" width="216" height="116" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="360" y="174" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="376" y="183" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="460" y="223" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Privilege Boundary</text>
          <text class="dd-txt-muted" x="460" y="241" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(SYSCALL, vDSO, mmap Rings, Page</text>
          <text class="dd-txt-muted" x="460" y="254" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Fault)</text>
          <text class="dd-wm-accent" x="560" y="278" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 01: Virtual Memory &amp; MMU, 02: EEVDF Scheduler &amp; cgroups v2, 03: VFS, bl">
          <rect class="dd-mask" x="684" y="48" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="684" y="48" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="692" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="708" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="800" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">01: Virtual Memory &amp; MMU</text>
          <text class="dd-txt-muted" x="800" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(PGD-&gt;PTE, TLB/PCID, THP, jemalloc,</text>
          <text class="dd-txt-muted" x="800" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">OOM)</text>
          <rect class="dd-mask" x="688" y="168" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="688" y="168" width="224" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="696" y="174" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="710" y="183" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="800" y="207" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">02: EEVDF Scheduler &amp;</text>
          <text class="dd-txt-ink" x="800" y="222" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">cgroups v2</text>
          <text class="dd-txt-muted" x="800" y="240" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Virtual Deadline, NUMA, cpu.max,</text>
          <text class="dd-txt-muted" x="800" y="253" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Namespaces)</text>
          <rect class="dd-mask" x="692" y="304" width="212" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="692" y="304" width="212" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="700" y="310" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="718" y="319" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="798" y="343" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">03: VFS, blk-mq, NVMe &amp;</text>
          <text class="dd-txt-ink" x="798" y="358" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">io_uring</text>
          <text class="dd-txt-muted" x="798" y="376" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Page Cache vs O_DIRECT, fsync,</text>
          <text class="dd-txt-muted" x="798" y="389" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SQ/CQ Rings)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 04: eBPF, Verifier, XDP &amp; Sockmap">
          <rect class="dd-mask" x="1008" y="176" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1008" y="176" width="228" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1016" y="182" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1030" y="191" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1122" y="215" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">04: eBPF, Verifier, XDP &amp;</text>
          <text class="dd-txt-ink" x="1122" y="230" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sockmap</text>
          <text class="dd-txt-muted" x="1122" y="248" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(DAG Proofs, RingBuf, Driver Drop,</text>
          <text class="dd-txt-muted" x="1122" y="261" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Socket Splice)</text>
        </g>
        <line class="dd-rule" x1="40" y1="488" x2="1252" y2="488" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="504" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="516" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="524" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="516" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="524" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="516" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="524" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### Complete Module Index

| Module | Core Subsystem Focus | Key Kernel Mechanisms, Math & Artifacts Covered |
| :--- | :--- | :--- |
| **[01-VIRTUAL-MEMORY-PAGE-TABLES-AND-ALLOCATORS.md](./01-VIRTUAL-MEMORY-PAGE-TABLES-AND-ALLOCATORS.md)** | **MMU, Page Tables, Page Cache & Allocators** | 4/5-level `x86_64`/`ARM64` radix page walks (`CR3`/`TTBR0_EL1`); TLB reach, PCID/ASID tags & cross-core IPI TLB shootdowns; `hugetlbfs` vs THP compaction stalls; Page Cache `dirty_ratio` writeback cliffs; `jemalloc`/`mimalloc`/`tcmalloc` arenas; `oom_score_adj` math + interactive **48-bit VA Bit-Slicer**. |
| **[02-SCHEDULING-EEVDF-CGROUPS-AND-CONTAINERS.md](./02-SCHEDULING-EEVDF-CGROUPS-AND-CONTAINERS.md)** | **EEVDF Scheduler, NUMA, cgroups v2 & Containers** | Linux 6.6+ EEVDF virtual eligible time, lag & `latency_nice` replacing CFS; L1/L2/L3 & NUMA SLIT distance; direct vs indirect context-switch costs; Kubernetes `cpu.max` multi-thread quota throttling traps; Namespaces, `pivot_root`, OverlayFS & `seccomp-bpf` + interactive **EEVDF & `cpu.max` Simulator**. |
| **[03-STORAGE-VFS-NVME-AND-IO-URING.md](./03-STORAGE-VFS-NVME-AND-IO-URING.md)** | **VFS, Block Multi-Queue, NVMe & `io_uring`** | VFS (`dentry`/`inode`/`folio`) -> Page Cache vs `O_DIRECT` -> `blk-mq` -> PCIe NVMe SQ/CQ doorbells; `fsync` vs `fdatasync`, PLP & SSD WAF; why `epoll` fails for storage; `io_uring` lock-free SQ/CQ rings, `SQPOLL`, fixed buffers/files & zero-copy send + interactive **`epoll` vs `io_uring` Simulator**. |
| **[04-EBPF-VERIFIER-PROBES-AND-SOCKMAP-DATAPATH.md](./04-EBPF-VERIFIER-PROBES-AND-SOCKMAP-DATAPATH.md)** | **eBPF VM, Verifier Proofs, XDP & `sockmap`** | eBPF RISC VM, JIT & CO-RE BTF relocations; Verifier abstract interpretation (`tnum`/interval bounds, DAG & `bpf_loop`); `BPF_MAP_TYPE_RINGBUF`; `fentry`/`kprobes`/`uprobes` overhead & BPF LSM; XDP 24Mpps driver DDoS drop & Cilium `sockmap`/`sk_msg` socket splicing + interactive **Datapath Simulator**. |

---

## 5. Explicit Scope Boundaries (Zero Vault Overlap)

To maintain sharp architectural separation across documentation vaults, this category strictly covers **Ring 0 Linux kernel mechanisms, hardware MMU/PCIe interfaces, and userspace-to-kernel boundary primitives**:

| Related Topic | Canonical Vault / Category Location | Boundary With This Category |
| :--- | :--- | :--- |
| **Database B+Trees, LSM Compaction & Go/JVM GC** | `backend-cloud/database-runtime-internals` | We cover kernel `O_DIRECT`, `fdatasync`, `mmap` page faults, and `jemalloc`/`mimalloc`; database storage engines and managed language GCs live in `database-runtime-internals`. |
| **Kubernetes Control Plane, CRDs & Operators** | `backend-cloud/cloud/kubernetes` & `cloud/docker` | We cover the underlying Linux kernel primitives (`cgroups v2`, `clone3` namespaces, OverlayFS, eBPF `kube-proxy` replacement), not `kubectl` YAML manifests or etcd API controllers. |
| **MicroVM Agent Sandboxes (Firecracker / gVisor)** | `ai-agents/agent-sandboxes-evals-security` | We cover host-level `seccomp-bpf`, BPF LSM, and container primitives; untrusted LLM code sandboxing via KVM microVMs and MCP policies live in `ai-agents`. |
| **CUDA Kernels, Warp Divergence & GPU HBM** | `frontier-tech/cpu-gpu-programming` & `ai-agents/llm-inference-gateway` | We cover host CPU NUMA topology, PCIe DMA pinning, and CPU caches; GPU SM scheduling and KV-cache inference engines live in `frontier-tech` and `ai-agents`. |

---

## 6. Production Triage Runbook: The First 60 Seconds on a Degraded Host

When paged onto a Linux host exhibiting P99 tail spikes before distributed traces pinpoint a culprit, run Brendan Gregg's **USE Method** (Utilization, Saturation, Errors) modernized for 2027 Linux 6.x fleets:

```bash
# 1. Load averages (CPU + uninterruptible disk/NFS D-state tasks!) & OOM/hardware errors
uptime && dmesg -T | tail -n 25

# 2. System-wide runqueue saturation ('r' > vCPU count), swap I/O ('si'/'so'), & context switches ('cs')
vmstat -w 1 5

# 3. Per-core IRQ/SoftIRQ skew (%soft = NET_RX ksoftirqd bottleneck on single NIC queue) & %steal
mpstat -P ALL 1 3

# 4. Container cgroups v2 CPU throttling & Pressure Stall Information (PSI: some vs full stalls!)
cat /proc/pressure/{cpu,memory,io}
cat /sys/fs/cgroup/kubepods.slice/*/cpu.stat | grep -E 'nr_throttled|throttled_usec'

# 5. Block/NVMe queue depth ('aqu-sz') & hardware completion latency ('r_await', 'w_await')
iostat -xz 1 3

# 6. Zero-instrumentation eBPF latency histograms (vfs, block, runqlat) via libbpf-tools
biolatency-bpfcc -m 1 5    # NVMe block I/O latency histogram in milliseconds
runqlat-bpfcc 1 5          # Scheduler runqueue wakeup-to-CPU-execution delay in microseconds
```

> [!IMPORTANT] Why Linux Load Average Misleads Engineers
> Unlike other Unix variants where load average measures only runnable CPU threads (`TASK_RUNNING`), Linux includes tasks stuck in **`TASK_UNINTERRUPTIBLE` (`D` state)** waiting on disk I/O, NVMe flushes, NFS mounts, or `mmap` page-fault locks! A 64-core server with a load average of `120.0` and `96% idle` in `mpstat` is **not CPU-bound**—it is stalled on uninterruptible kernel I/O or lock contention. Always cross-check `/proc/pressure/io` and `ps aux | awk '$8 ~ /D/'`.
