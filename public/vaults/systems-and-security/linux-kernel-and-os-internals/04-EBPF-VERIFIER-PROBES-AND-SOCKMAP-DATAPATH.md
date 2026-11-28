# eBPF Internals: Verifier Proofs, Dynamic Probes, XDP & `sockmap` Datapaths

Historically, extending the Linux kernel meant choosing between two painful extremes: waiting 3 years for an upstream kernel patch to roll across enterprise fleets, or loading an out-of-tree **Linux Kernel Module (`LKM` `.ko`)** where a single null-pointer dereference or infinite loop inside Ring 0 triggers an instant **Kernel Panic** across the entire physical host.

**eBPF (extended Berkeley Packet Filter)** fundamentally transformed operating system architecture. It embeds a **statically verified, JIT-compiled 64-bit RISC virtual machine** inside Ring 0—powering Cloudflare and Meta's **24+ Mpps XDP DDoS shields** (`Katran`), Kubernetes **Cilium** `iptables`-free networking, **Tetragon / Falco** zero-TOCTOU runtime security, and sub-percent continuous fleet profiling.

---

## 1. The eBPF Virtual Machine, Native JIT & BTF CO-RE

An eBPF program compiles from restricted C or Rust (`aya`) via `clang -target bpf` into 64-bit RISC bytecode instructions, which the kernel validates and then compiles directly into native `x86_64` or `ARM64` machine code (`bpf_int_jit_compile`):

- **11 64-Bit Registers (`R0`–`R10`) Mapped 1:1 to Hardware**:
  - `R0`: Return value (`XDP_DROP`, `SK_PASS`, or helper return) $\leftrightarrow$ `RAX` (`x86_64`) / `X0` (`ARM64`).
  - `R1`–`R5`: Function/helper arguments (`R1` holds program `ctx` pointer on entry).
  - `R6`–`R9`: Callee-saved registers preserved across kernel helper/`kfunc` calls.
  - `R10`: **Read-only Frame Pointer** addressing a strict **512-byte stack** (forcing large state into **eBPF Maps** rather than overflowing precious 16 KiB kernel thread stacks).
- **CO-RE (Compile Once – Run Everywhere) via BTF**:
  Before **BTF (BPF Type Format)** (`/sys/kernel/btf/vmlinux`), eBPF tools (`BCC`) had to ship a 150 MiB Clang/LLVM compiler inside every production container to compile against host-specific kernel headers at startup! With CO-RE (`__builtin_preserve_access_index` / `BPF_CORE_READ`), you compile a tiny 40 KiB `.bpf.o` ELF binary once in CI; at load time, `libbpf` or Go `cilium/ebpf` reads the running kernel's embedded BTF type graph and automatically patches struct field byte offsets (`task_struct->tgid`, `sock->__sk_common.skc_dport`) across Linux 5.15 through 6.14+.

---

## 2. Inside the In-Kernel Verifier (`kernel/bpf/verifier.c`)

Before a single eBPF instruction is allowed near the JIT compiler, `bpf(BPF_PROG_LOAD)` runs a rigorous two-pass static analyzer inside `kernel/bpf/verifier.c`:

### Pass 1: Control-Flow Graph (CFG) & Bounded Termination

The Verifier constructs a Control-Flow Graph and rejects unreachable code, uninitialized stack/register reads, or unbounded loops. Modern Linux kernels ($\ge 5.3$ bounded loops, $\ge 5.17$ **`bpf_loop()`** helper, and $\ge 6.4$ open-coded **`bpf_for(i, start, end)`** iterators) allow loops **provided the Verifier can prove termination within its `1,000,000` verified-instruction path budget**. Using `bpf_loop(nr_loops, callback_fn, ctx, 0)` reduces verifier state explosion from $O(\text{nr\_loops})$ to **$O(1)$** because the callback body is verified once!

### Pass 2: Abstract Interpretation (`tnum` + Interval Bounds + Reference Tracking)

Across every branch split in the CFG, the Verifier simulates abstract execution (`struct bpf_reg_state`), tracking for all 11 registers:
1. **Pointer Provenance Type**: `SCALAR_VALUE`, `PTR_TO_CTX`, `PTR_TO_PACKET`, `PTR_TO_PACKET_END`, `PTR_TO_STACK`, or **`PTR_TO_MAP_VALUE_OR_NULL`**.
   - Calling `val = bpf_map_lookup_elem(&map, &key)` tags `R0` as `PTR_TO_MAP_VALUE_OR_NULL`. Dereferencing `*val` immediately fails verification (`R0 invalid mem access 'map_value_or_null'`)! Only inside the `if (val != NULL)` true-branch does the Verifier promote `R0` to `PTR_TO_MAP_VALUE`.
2. **Value Interval & Tristate Bitmask (`tnum`)**: Tracks `[smin, smax]`, `[umin, umax]`, and known/unknown bits (`var_off`) on every arithmetic op so variable-length packet/stack indexing `buf[offset]` is mathematically proven never to read out-of-bounds kernel memory.
3. **Packet-End Bounds Proof**: Before reading a 14-byte Ethernet header `eth = (void *)(long)ctx->data` in XDP, the program **must** execute `if ((void *)(eth + 1) > (void *)(long)ctx->data_end) return XDP_PASS;`, proving `[data, data + 14]` lies inside the linear DMA page.
4. **Reference Leak Elimination**: Acquiring a kernel object (`e = bpf_ringbuf_reserve(...)` or `sk = bpf_skc_lookup_tcp(...)`) tags the register with `ref_obj_id > 0`. Every possible exit path *must* call `bpf_ringbuf_submit`/`bpf_ringbuf_discard` or `bpf_sk_release`, or load fails with **`Unreleased reference id=1`**!

---

## 3. eBPF Maps & Why `BPF_MAP_TYPE_RINGBUF` Replaced Perf Arrays

Because the eBPF stack is capped at 512 bytes and ephemeral per invocation, persistent state and kernel-to-userspace streaming live in **eBPF Maps**:

| Map Type | Lookup / Concurrency | Primary Production Use Case |
| :--- | :--- | :--- |
| **`BPF_MAP_TYPE_HASH` / `LRU_HASH`** | $O(1)$ bucket lock / LRU eviction | Connection tracking (`conntrack`), DDoS blocklists, Kubernetes Service VIP tables (`LRU` prevents OOM under spoofed IP floods!). |
| **`BPF_MAP_TYPE_PERCPU_ARRAY`** | $O(1)$ **lock-free** per-CPU slot | Ultra-hot packet/byte/latency histogram counters (`0` atomic cache-line contention across 192 cores). |
| **`BPF_MAP_TYPE_LPM_TRIE`** | Longest-Prefix Match CIDR | Routing tables, GeoIP / CIDR egress firewall policies (`10.24.0.0/16`). |
| **`BPF_MAP_TYPE_SOCKHASH`** | Socket reference hash table | Cilium / Envoy `sk_msg` Layer-7 / Layer-4 local socket splicing. |
| **`BPF_MAP_TYPE_RINGBUF` (Linux 5.8+)** | Lock-free MPSC shared ring | **Gold standard event streaming** to Go/Rust userspace agents. |

> [!TIP] Three Reasons `BPF_MAP_TYPE_RINGBUF` Beats Legacy `PERF_EVENT_ARRAY`
> 1. **Shared Memory Efficiency**: `PERF_EVENT_ARRAY` allocates a separate ring buffer *per CPU core*—on a 192-core EPYC host, a `4 MiB` buffer wastes `768 MiB` just to tolerate single-core bursts! `RINGBUF` shares one unified buffer across all cores.
> 2. **Strict Event Ordering**: Events emitted nanoseconds apart when a thread migrates from `CPU 3` (`fork`) to `CPU 19` (`execve`) arrive strictly in order in one shared `RINGBUF`, never reordered across per-CPU rings.
> 3. **Zero-Copy Reserve/Submit**: `bpf_ringbuf_reserve(&rb, sizeof(*ev), 0)` hands the eBPF program a direct pointer into the shared ring buffer, eliminating stack construction + `memcpy`!

---

## 4. Hook Taxonomy: `fentry` vs `kprobes`, `uprobes` Traps & BPF LSM

Choosing the wrong attachment hook can either break across kernel upgrades or accidentally burn **40% of application CPU**:

| Hook Type | Target | Typical Overhead | Stability & Production Caveats |
| :--- | :--- | :--- | :--- |
| **`tracepoint` / `raw_tp`** | Static kernel markers (`sched:sched_switch`) | `~18–30 ns` | **Stable ABI** maintained by kernel subsystem owners; always check `/sys/kernel/tracing/events` first! |
| **`fentry` / `fexit` (Linux 5.5+)** | Any kernel C function (`tcp_connect`) | **`~20–28 ns`** | Patches `NOP` at function entry into a direct **BPF Trampoline `CALL`**; `fexit` reads **both input args AND return value** simultaneously! |
| **`kprobe` / `kretprobe`** | Arbitrary kernel instruction | `~140–220 ns` | Legacy `INT3` software breakpoint trap (`5x–8x` slower than `fentry`; use only on older kernels or mid-function offsets). |
| **`uprobe` / `uretprobe`** | Userspace binary (` libssl.so:SSL_write`) | **`~1,600–3,200 ns`!** | Replaces user instruction with `INT3` (`0xcc`), forcing **2 full Ring 3$\leftrightarrow$0 context traps** per call (`uprobe` + single-step/trampoline)! |
| **BPF `LSM` (`LSM_HOOK`)** | Kernel security hooks (`file_open`, `bprm_check_security`) | `~25–40 ns` | **Zero-TOCTOU inline blocking** (`return -EPERM`) after kernel has already copied arguments safely into Ring 0 structs! |

> [!WARNING] Never Attach `uprobes` to `malloc()`, `free()`, or Tight Inner Loops in Production!
> Adding `2,200 ns` (`~7,700` cycles) to an operation that normally takes `6 ns` (`tcmalloc` fast-path) causes a **`360x` slowdown**—instantly taking down production services! For high-frequency userspace events, sample via PMU hardware counters (`perf_event` @ `99 Hz`) instead of tracing every call with `uprobes`.

---

## 5. XDP Line-Rate DDoS Drop & Cilium `sockmap` Socket Splicing

Standard Linux networking (`Netfilter` / `iptables`) was designed for flexibility, not 200GbE multi-tenant scale. Every incoming packet normally triggers: NIC RX Ring $\to$ NAPI poll $\to$ **256-byte `struct sk_buff` slab allocation** $\to$ GRO $\to$ **`Netfilter` `PREROUTING` / `iptables` $O(N)$ linear rule scan** $\to$ TCP/IP stack $\to$ Socket queue.

eBPF short-circuits this pipeline at **three surgical points**:

1. **`XDP_DRV` (eXpress Data Path Inside NIC Driver)**: Executes directly inside the NIC driver's NAPI receive loop on the raw DMA page buffer **before `sk_buff` allocation, before `Netfilter`, and before the OS TCP/IP stack**!
   - `XDP_DROP`: Drops spoofed SYN/UDP DDoS floods at **`24M–32M packets/sec` on a single CPU core** (vs `~1.8M pps` in `iptables raw`).
   - `XDP_TX`: Rewrites MAC/IP headers (IPIP/GUE encapsulation) and bounces the packet straight back out the same NIC (`Katran` L4 Maglev load balancer).
2. **`cgroup/connect4` ($O(1)$ `kube-proxy` Replacement)**: Instead of scanning `25,000` `iptables` NAT chains on packets when a pod connects to a Kubernetes `ClusterIP` (`10.96.0.10:443`), Cilium intercepts `connect()` at the socket layer, performs one $O(1)$ `BPF_MAP_TYPE_HASH` lookup, and rewrites `msg_name` directly to the healthy backend Pod IP (`10.244.3.18:8443`) **before the first TCP `SYN` packet is even built**!
3. **`sockmap` / `sk_msg` (Zero-TCP/IP Sidecar Splicing)**: When an Application Pod talks to a local Envoy sidecar (or another pod on the same host) over `127.0.0.1`, a `BPF_PROG_TYPE_SOCK_OPS` hook records established socket pairs in a `BPF_MAP_TYPE_SOCKHASH`. On `sendmsg()`, `BPF_PROG_TYPE_SK_MSG` calls `bpf_msg_redirect_hash()`, moving payload pointers directly from the sender's TX buffer into the receiver's `sk_receive_queue`—**skipping TCP segmentation, checksums, `iptables`, and loopback completely**!

---

## 6. Interactive `Netfilter/iptables` vs eBPF `XDP` & `sockmap` Simulator

Explore all three cloud networking bottlenecks interactively below—compare stage-by-stage kernel traversal, single-core packet ceilings, and Kubernetes scale curves.

```html preview title="Linux Netfilter/iptables vs eBPF XDP & Sockmap Packet-Path Simulator"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Netfilter/iptables vs eBPF XDP & Sockmap Simulator</title>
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
    --ebpf: #059669;
    --ebpf-soft: rgba(5, 150, 105, 0.14);
    --legacy: #dc2626;
    --warn: #d97706;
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
      --ebpf: #3fb950;
      --ebpf-soft: rgba(63, 185, 80, 0.16);
      --legacy: #f85149;
      --warn: #e3b341;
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
    --ebpf: #3fb950;
    --ebpf-soft: rgba(63, 185, 80, 0.16);
    --legacy: #f85149;
    --warn: #e3b341;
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
  .pill-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
  .sbtn {
    background: var(--panel);
    color: var(--ink);
    border: 1px solid var(--border);
    border-radius: 7px;
    padding: 6px 10px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }
  .sbtn.active {
    background: var(--accent-soft);
    border-color: var(--accent);
    color: var(--accent);
  }
  .top-controls {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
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
    margin-bottom: 6px;
  }
  input[type="range"] { width: 100%; accent-color: var(--accent); }
  .toggle-pair { display: flex; gap: 6px; }
  .toggle-pair button { flex: 1; }
  .pipe-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 118px), 1fr));
    gap: 7px;
    margin: 10px 0 12px;
  }
  .stage {
    border: 1.5px solid var(--border);
    border-radius: 8px;
    padding: 8px 8px;
    background: var(--panel-alt);
    transition: all 0.15s ease;
  }
  .stage-t { font-size: 11px; font-weight: 800; }
  .stage-s { font-size: 10.5px; color: var(--muted); margin-top: 3px; }
  .stage.bypassed {
    opacity: 0.38;
    border-style: dashed;
  }
  .stage.hot-ebpf {
    border-color: var(--ebpf);
    background: var(--ebpf-soft);
  }
  .stage.hot-leg {
    border-color: var(--legacy);
  }
  .stats4 {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr));
    gap: 10px;
    font-variant-numeric: tabular-nums;
  }
  .val { font-size: 18px; font-weight: 800; margin-top: 2px; }
  .sub { font-size: 11px; color: var(--muted); margin-top: 2px; }
  .banner {
    margin-top: 10px;
    padding: 9px 11px;
    border-radius: 8px;
    border-left: 3px solid var(--ebpf);
    background: var(--ebpf-soft);
    font-size: 12.5px;
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="pill-row" id="scenBar">
    <button type="button" class="sbtn active" data-scen="ddos">1. Ingress SYN Flood / L4 LB (XDP vs iptables)</button>
    <button type="button" class="sbtn" data-scen="k8s">2. K8s ClusterIP Routing (BPF connect4 vs kube-proxy)</button>
    <button type="button" class="sbtn" data-scen="mesh">3. Envoy Sidecar IPC (sockmap/sk_msg vs Loopback)</button>
  </div>

  <div class="top-controls">
    <div class="card">
      <div class="lbl"><span>Active Kernel Datapath</span></div>
      <div class="toggle-pair" id="pathToggle">
        <button type="button" class="sbtn active" data-path="ebpf">eBPF Native Datapath</button>
        <button type="button" class="sbtn" data-path="legacy">Legacy Netfilter / iptables</button>
      </div>
    </div>
    <div class="card">
      <div class="lbl"><span id="scaleTitle">K8s Services / Rule Scale</span><span id="scaleValTxt">5,000 rules</span></div>
      <input type="range" id="scaleSlider" min="500" max="15000" step="500" value="5000" />
    </div>
  </div>

  <div class="card">
    <div class="lbl">
      <span>Linux Kernel Packet &amp; Socket Traversal Stages</span>
      <span id="bypassSummary" style="color: var(--ebpf);">4 EXPENSIVE STAGES BYPASSED</span>
    </div>
    <div class="pipe-grid" id="pipeGrid"></div>
  </div>

  <div class="stats4">
    <div class="card">
      <div class="lbl"><span>CPU Cycles / Packet or Op</span></div>
      <div class="val" id="mCycles">130 cyc</div>
      <div class="sub" id="mCycSub">~37 ns @ 3.5 GHz</div>
    </div>
    <div class="card">
      <div class="lbl"><span>Single-Core Ceiling</span></div>
      <div class="val" id="mMpps">26.9 Mpps</div>
      <div class="sub" id="mMppsSub">Line-rate XDP_DRV</div>
    </div>
    <div class="card">
      <div class="lbl"><span>sk_buff Slab Allocs</span></div>
      <div class="val" id="mSkb">0 / pkt</div>
      <div class="sub" id="mSkbSub">Zero 256B kmem_cache alloc</div>
    </div>
    <div class="card">
      <div class="lbl"><span>Speedup vs Legacy Path</span></div>
      <div class="val" style="color: var(--ebpf);" id="mSpeedup">15.2x</div>
      <div class="sub" id="mLatCmp">37 ns vs 562 ns</div>
    </div>
  </div>

  <div class="banner" id="explainBanner"></div>
</div>

<script>
(function() {
  var state = { scen: 'ddos', path: 'ebpf', scale: 5000 };

  function el(id) { return document.getElementById(id); }

  function render() {
    var sc = state.scen;
    var isEbpf = state.path === 'ebpf';
    var scale = state.scale;

    var stages = [];
    var cycEbpf = 130, cycLeg = 1950, skbTxt = '0 / pkt', skbSub = '', note = '', bypassCnt = 0;

    if (sc === 'ddos') {
      el('scaleTitle').textContent = 'Firewall / ACL Rule Entries';
      el('scaleValTxt').textContent = scale.toLocaleString() + ' CIDR/Port rules';
      cycEbpf = 130;
      cycLeg = 1150 + Math.round(scale * 0.22);
      stages = [
        { t: '1. NIC RX Ring', s: 'PCIe DMA Page Pool', on: true, mode: 'norm' },
        { t: '2. XDP Driver Hook', s: isEbpf ? 'LPM/Hash O(1) -> XDP_DROP!' : 'Not attached', on: isEbpf, mode: isEbpf ? 'ebpf' : 'bypass' },
        { t: '3. sk_buff Alloc', s: isEbpf ? 'BYPASSED (0 allocs)' : '256B kmem_cache_alloc', on: !isEbpf, mode: isEbpf ? 'bypass' : 'leg' },
        { t: '4. Netfilter / iptables', s: isEbpf ? 'BYPASSED' : 'O(N) linear chain scan', on: !isEbpf, mode: isEbpf ? 'bypass' : 'leg' },
        { t: '5. TCP/IP Stack', s: isEbpf ? 'BYPASSED' : 'SYN cookie / lookup', on: !isEbpf, mode: isEbpf ? 'bypass' : 'leg' },
        { t: '6. Socket Queue', s: 'Clean traffic only', on: false, mode: 'bypass' }
      ];
      bypassCnt = isEbpf ? 4 : 1;
      skbTxt = isEbpf ? '0 / pkt' : '1 / pkt (256B)';
      skbSub = isEbpf ? 'Recycles DMA page in-place' : 'Alloc + free on every flood pkt';
      note = isEbpf
        ? 'XDP_DRV runs inside the NIC driver NAPI poll loop before sk_buff allocation. O(1) BPF hash/LPM lookup drops attack packets in ~130 cycles (>26 Mpps/core).'
        : 'Legacy iptables allocates a 256-byte sk_buff first and linearly scans rules in PREROUTING/INPUT, collapsing around ~1.5 Mpps/core under SYN floods.';
    } else if (sc === 'k8s') {
      el('scaleTitle').textContent = 'Kubernetes ClusterIP Services';
      el('scaleValTxt').textContent = scale.toLocaleString() + ' Services';
      cycEbpf = 210;
      cycLeg = 980 + Math.round(scale * 0.45);
      stages = [
        { t: '1. App connect()', s: 'VIP 10.96.0.10:443', on: true, mode: 'norm' },
        { t: '2. cgroup/connect4', s: isEbpf ? 'O(1) BPF Hash -> Pod IP!' : 'Unused', on: isEbpf, mode: isEbpf ? 'ebpf' : 'bypass' },
        { t: '3. TCP SYN Build', s: isEbpf ? 'Direct to Backend Pod' : 'Dest = Virtual ClusterIP', on: true, mode: 'norm' },
        { t: '4. KUBE-SERVICES', s: isEbpf ? 'BYPASSED (0 NAT rules!)' : ('Scans ' + scale.toLocaleString() + ' iptables rules'), on: !isEbpf, mode: isEbpf ? 'bypass' : 'leg' },
        { t: '5. nf_conntrack', s: isEbpf ? 'BPF LRU CT Map' : 'DNAT state table rewrite', on: !isEbpf, mode: isEbpf ? 'bypass' : 'leg' },
        { t: '6. veth / Pod NIC', s: isEbpf ? 'bpf_redirect_peer()' : 'Bridge + Hairpin', on: true, mode: isEbpf ? 'ebpf' : 'leg' }
      ];
      bypassCnt = isEbpf ? 2 : 1;
      skbTxt = isEbpf ? 'O(1) Hash' : ('O(' + scale + ') Scan');
      skbSub = isEbpf ? 'Zero per-packet DNAT rewrite' : 'Linear KUBE-SVC chain walk';
      note = isEbpf
        ? 'Cilium cgroup/connect4 intercepts connect() once at socket setup, translating ClusterIP -> Pod IP in O(1) via BPF_MAP_TYPE_HASH before any packet exists!'
        : 'kube-proxy iptables installs O(N) KUBE-SERVICES chains; at ' + scale.toLocaleString() + ' Services, every new connection walks thousands of rules and iptables-restore locks stall updates.';
    } else {
      el('scaleTitle').textContent = 'Payload Message Rate / Pod';
      el('scaleValTxt').textContent = scale.toLocaleString() + ' RPCs/s';
      cycEbpf = 980;
      cycLeg = 9600;
      stages = [
        { t: '1. App sendmsg()', s: 'Writes to local sidecar', on: true, mode: 'norm' },
        { t: '2. BPF sk_msg Hook', s: isEbpf ? 'bpf_msg_redirect_hash()!' : 'Unused', on: isEbpf, mode: isEbpf ? 'ebpf' : 'bypass' },
        { t: '3. TCP Segment/CSUM', s: isEbpf ? 'BYPASSED' : 'Full TCP header + ACK', on: !isEbpf, mode: isEbpf ? 'bypass' : 'leg' },
        { t: '4. Netfilter OUTPUT', s: isEbpf ? 'BYPASSED' : 'iptables mangle/nat', on: !isEbpf, mode: isEbpf ? 'bypass' : 'leg' },
        { t: '5. Loopback (lo)', s: isEbpf ? 'BYPASSED' : 'SoftIRQ TX -> RX wake', on: !isEbpf, mode: isEbpf ? 'bypass' : 'leg' },
        { t: '6. Envoy RX Queue', s: isEbpf ? 'Direct sk_receive_queue' : 'TCP reassembly + wake', on: true, mode: isEbpf ? 'ebpf' : 'norm' }
      ];
      bypassCnt = isEbpf ? 3 : 1;
      skbTxt = isEbpf ? 'Direct Splice' : '2x TCP + lo';
      skbSub = isEbpf ? 'SOCKHASH TX -> Peer RX' : 'Full loopback TCP/IP traversal';
      note = isEbpf
        ? 'BPF_MAP_TYPE_SOCKHASH + sk_msg splices payload bytes straight from the App socket into Envoy sk_receive_queue—slashing sidecar IPC latency from ~28 us to ~2.8 us!'
        : 'Standard localhost sidecar IPC traverses TCP segmentation, Netfilter OUTPUT, loopback SoftIRQ, Netfilter INPUT, and TCP ACK state machines twice per RPC.';
    }

    var activeCyc = isEbpf ? cycEbpf : cycLeg;
    var activeNs = activeCyc / 3.5;
    var mpps = (3.5e9 / activeCyc) / 1e6;
    var speedup = cycLeg / cycEbpf;

    var html = '';
    for (var i = 0; i < stages.length; i++) {
      var st = stages[i];
      var cls = 'stage';
      if (st.mode === 'bypass') cls += ' bypassed';
      else if (st.mode === 'ebpf') cls += ' hot-ebpf';
      else if (st.mode === 'leg') cls += ' hot-leg';
      html += '<div class="' + cls + '"><div class="stage-t">' + st.t + '</div><div class="stage-s">' + st.s + '</div></div>';
    }
    el('pipeGrid').innerHTML = html;

    el('bypassSummary').textContent = isEbpf ? (bypassCnt + ' KERNEL STAGES SHORT-CIRCUITED') : 'FULL LEGACY TRAVERSAL ACTIVE';
    el('bypassSummary').style.color = isEbpf ? 'var(--ebpf)' : 'var(--legacy)';

    el('mCycles').textContent = activeCyc.toLocaleString() + ' cyc';
    el('mCycSub').textContent = (activeNs >= 1000 ? (activeNs / 1000).toFixed(2) + ' us' : Math.round(activeNs) + ' ns') + ' @ 3.5 GHz';
    el('mMpps').textContent = sc === 'mesh' ? ((mpps * 1000).toFixed(0) + 'k RPC/s') : (mpps.toFixed(2) + ' Mpps');
    el('mMppsSub').textContent = isEbpf ? 'eBPF fast-path active' : 'Legacy Netfilter path';
    el('mSkb').textContent = skbTxt;
    el('mSkbSub').textContent = skbSub;
    el('mSpeedup').textContent = speedup.toFixed(1) + 'x';
    el('mLatCmp').textContent = Math.round(cycEbpf / 3.5) + ' ns vs ' + Math.round(cycLeg / 3.5) + ' ns';
    el('explainBanner').textContent = note;
    el('explainBanner').style.borderLeftColor = isEbpf ? 'var(--ebpf)' : 'var(--legacy)';
  }

  var sbtns = el('scenBar').querySelectorAll('.sbtn');
  for (var i = 0; i < sbtns.length; i++) {
    sbtns[i].addEventListener('click', function() {
      for (var k = 0; k < sbtns.length; k++) sbtns[k].classList.remove('active');
      this.classList.add('active');
      state.scen = this.getAttribute('data-scen');
      render();
    });
  }
  var pbtns = el('pathToggle').querySelectorAll('.sbtn');
  for (var j = 0; j < pbtns.length; j++) {
    pbtns[j].addEventListener('click', function() {
      for (var k = 0; k < pbtns.length; k++) pbtns[k].classList.remove('active');
      this.classList.add('active');
      state.path = this.getAttribute('data-path');
      render();
    });
  }
  el('scaleSlider').addEventListener('input', function() { state.scale = parseInt(this.value, 10); render(); });
  render();
})();
</script>
</body>
</html>
```

---

## 7. Production CO-RE XDP + RingBuf Code & Verifier Rejection Postmortem

Below is a complete, Verifier-clean CO-RE eBPF XDP shield (`xdp_syn_guard.bpf.c`, loadable via Go `cilium/ebpf` or Rust `aya`) that drops blocklisted IPv4 sources at line rate while sampling drop telemetry locklessly via `BPF_MAP_TYPE_RINGBUF`:

```c
// Compile: clang -O2 -g -target bpf -D__TARGET_ARCH_x86 -c xdp_syn_guard.bpf.c -o xdp_syn_guard.bpf.o
#include "vmlinux.h"
#include <bpf/bpf_endian.h>
#include <bpf/bpf_helpers.h>

struct drop_event {
    __u32 src_ip;
    __u16 dst_port;
    __u16 proto;
};

struct {
    __uint(type, BPF_MAP_TYPE_LRU_HASH);
    __uint(max_entries, 262144);
    __type(key, __u32);   // IPv4 saddr in network byte order
    __type(value, __u64); // Per-source drop counter
} blocklist SEC(".maps");

struct {
    __uint(type, BPF_MAP_TYPE_RINGBUF);
    __uint(max_entries, 1 << 22); // 4 MiB shared multi-CPU ring buffer
} drop_events SEC(".maps");

SEC("xdp")
int xdp_syn_guard(struct xdp_md *ctx) {
    void *data     = (void *)(long)ctx->data;
    void *data_end = (void *)(long)ctx->data_end;

    // 1. Mandatory Verifier L2 Ethernet bounds proof
    struct ethhdr *eth = data;
    if ((void *)(eth + 1) > data_end)
        return XDP_PASS;
    if (eth->h_proto != bpf_htons(ETH_P_IP))
        return XDP_PASS;

    // 2. Mandatory Verifier L3 IPv4 header + variable IHL bounds proof
    struct iphdr *iph = (void *)(eth + 1);
    if ((void *)(iph + 1) > data_end)
        return XDP_PASS;
    if (iph->ihl < 5)
        return XDP_DROP;

    __u32 key = iph->saddr;
    __u64 *drops = bpf_map_lookup_elem(&blocklist, &key);
    // 3. Verifier promotes PTR_TO_MAP_VALUE_OR_NULL -> PTR_TO_MAP_VALUE here!
    if (!drops)
        return XDP_PASS;

    __u64 cur = __sync_fetch_and_add(drops, 1) + 1;

    // Sample 1-in-1024 drops to userspace Go agent so 30Mpps floods never saturate RingBuf
    if ((cur & 0x3ff) == 1) {
        struct drop_event *ev = bpf_ringbuf_reserve(&drop_events, sizeof(*ev), 0);
        if (ev) {
            ev->src_ip   = key;
            ev->dst_port = 0;
            ev->proto    = iph->protocol;
            bpf_ringbuf_submit(ev, 0); // Releases reference id on exit path!
        }
    }
    return XDP_DROP;
}

char LICENSE[] SEC("license") = "Dual BSD/GPL";
```

### Failure Postmortem: Why `clang -O2` Triggers Phantom Verifier Rejections

- **Incident**: An eBPF packet parser with an explicit bounds check `if (data + nh_off > data_end) return XDP_PASS;` compiled cleanly on Clang 16, yet failed to load in production on Clang 18 + Linux 6.1 with **`R3 offset is outside of the packet`**.
- **Root Cause**: During `-O2` common-subexpression elimination, LLVM rewrote `(data + var_len) > data_end` by computing `var_len` first in one 32-bit subregister, spilling it to the stack, or algebraic-reordering the comparison into `var_len > (data_end - data)`. Because subtraction of two `PTR_TO_PACKET` registers produces a `SCALAR_VALUE`, the Verifier lost the direct range refinement (`pkt_reg->range`) on the `PTR_TO_PACKET` pointer itself!
- **Remediation**:
  1. Always bound variable header offsets explicitly with a constant mask (`nh_off &= 0x3f;`) *before* adding to `PTR_TO_PACKET` so `[umin, umax]` stays tight (`[0, 63]`).
  2. Insert `barrier_var(nh_off)` (`asm volatile("" : "+r"(nh_off))` from `<bpf/bpf_helpers.h>`) whenever Clang merges a checked register with an unchecked copy, preserving Verifier pointer-range proofs across compiler upgrades.
