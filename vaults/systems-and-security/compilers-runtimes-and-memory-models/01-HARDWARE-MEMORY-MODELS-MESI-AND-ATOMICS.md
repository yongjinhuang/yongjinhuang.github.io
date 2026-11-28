# Hardware Memory Models, MESI Cache Coherence & Acquire-Release Atomics

## 1. Why Silicon Reorders Memory Operations

A modern $4.0\text{ GHz}$ superscalar CPU retires up to $6\text{--}8$ instructions per $0.25\text{ ns}$ cycle, while acquiring exclusive ownership of a cache line held by another core across the interconnect fabric takes **$35\text{--}75\text{ ns}$ ($140\text{--}300$ cycles)**. If every `STORE` stalled the pipeline until all sibling cores invalidated their local copies, CPU utilization would collapse below $5\%$.

To hide cross-core coherence latency, every physical core interposes two asynchronous hardware structures between its Load/Store Unit (LSU) and its L1 Data Cache (`L1d`):

1. **Store Buffer (Write Buffer)**: When Core 0 executes `x = 1` on a cache line currently in state `Invalid` (`I`) or `Shared` (`S`), it does *not* wait for the bus Read-For-Ownership (`BusRdX` / `RFO`) broadcast to finish. Instead, Core 0 appends `(addr=x, val=1)` into its private **Store Buffer** ($1\text{ cycle}$) and immediately executes subsequent instructions.
2. **Store-to-Load Forwarding**: If Core 0 subsequently reads `x` while `(addr=x, val=1)` is still sitting in Core 0's Store Buffer, the LSU forwards `1` directly from its own Store Buffer into the target register—**even though Core 1 and L3/DRAM still observe `x == 0`**.
3. **Invalidation Queue**: Under heavy write traffic, cores receiving incoming `Invalidate` messages cannot instantaneously probe and update their L1d tag SRAM on every cycle. Instead, the receiving core queues the address in its **Invalidation Queue**, immediately replies `Invalidate-Ack` to unblock the sender, and applies the invalidation asynchronously later—meaning an unfenced load on weakly ordered silicon (`ARM64`, `POWER`, `RISC-V RVWMO`) can still hit a stale `Shared` L1d line until a read barrier orders the queue.

> [!IMPORTANT]
> **Cache Coherence $\neq$ Memory Consistency**:
> - **Cache Coherence (MESI/MOESI)** guarantees a *single-variable* invariant: all cores eventually agree on a single total serialization order of writes to **one physical cache line**, and no write is lost.
> - **Memory Consistency (`x86-TSO`, `ARMv8`, C++20/Rust Memory Model)** defines *cross-variable* visibility: when Core 0 writes `payload = 42` (`0x1000`) and then `ready = 1` (`0x2080`), can Core 1 observe `ready == 1` while still reading `payload == 0`?

---

## 2. The MESI Cache Coherence State Machine

Each cache line (`64 B` on x86-64 and ARM Neoverse; `128 B` coherency sector on Apple Silicon M-series) carries a 2-bit coherence state tag in private L1/L2 caches:

| State | Dirty vs DRAM? | Other Cores Hold Line? | Permitted Local Core Ops Without Bus Traffic | Snoop / Directory Response to Sibling Core |
| :--- | :--- | :--- | :--- | :--- |
| **`M` (Modified)** | **Yes** (sole owner) | **No** | Read ($1\text{ ns}$), Write ($1\text{ ns}$) | On sibling `BusRd`: write back line & downgrade `M -> S`. On sibling `BusRdX` (`RFO`): flush line & invalidate `M -> I`. |
| **`E` (Exclusive)** | No (clean) | **No** | Read ($1\text{ ns}$), silent upgrade `E -> M` on Write! | On sibling `BusRd`: downgrade `E -> S`. On sibling `BusRdX`: invalidate `E -> I`. |
| **`S` (Shared)** | No (clean) | Maybe ($1+$ cores) | Read ($1\text{ ns}$) only | On local Write: must broadcast `BusUpgr` / `RFO` to invalidate peers before transitioning `S -> M`. |
| **`I` (Invalid)** | N/A | Maybe | **None** (Cache Miss) | Local Read issues `BusRd` (`I -> E` or `I -> S`). Local Write issues `BusRdX` (`RFO`) (`I -> M`). |

*(Modern AMD EPYC and ARM Neoverse interconnects add **`O` (Owned)** in **MOESI**, allowing dirty cache-to-cache sharing without immediately writing back to DRAM).*

---

## 3. False Sharing: `64B` (x86 / Graviton) vs `128B` (Apple Silicon)

When Thread 0 increments `shards[0].count` and Thread 1 increments `shards[1].count`—two completely independent variables—if both fields reside inside the **same coherence unit**, Core 0 and Core 1 play destructive **Read-For-Ownership (`RFO`) ping-pong**: `M -> I -> M -> I` on every single increment.

For $P$ threads executing $N$ atomic/plain increments each at local L1 latency $t_{\text{L1}} \approx 1.0\text{ ns}$ versus cross-core RFO transfer latency $t_{\text{RFO}} \approx 48\text{ ns}$:

$$T_{\text{padded}}(P) \approx N \cdot t_{\text{L1}}, \qquad T_{\text{false-shared}}(P) \approx P \cdot N \cdot t_{\text{RFO}} \implies \text{Slowdown Factor} \approx P \cdot \frac{t_{\text{RFO}}}{t_{\text{L1}}} \approx 48P\times$$

> [!WARNING]
> **The Apple Silicon `128-Byte` Alignment Trap**: Thousands of C++, Go, and Rust libraries hardcode `alignas(64)` or `[64]byte` padding copied from Intel Xeon manuals. On Apple Silicon (`M1` through `M4`, verifiable via `sysctl hw.cachelinesize` returning `128`) and high-prefetcher POWER/ARM fabrics, L2 cache coherence and hardware spatial prefetchers operate on **128-byte granules**! Two `64B`-aligned atomics sit side-by-side in the *same* `128B` coherency line and still suffer $15\times\text{--}30\times$ false-sharing collapse.

```rust
use std::sync::atomic::{AtomicU64, Ordering};

// Architecture-aware cache-line alignment (matches crossbeam_utils::CachePadded):
// 128 bytes on aarch64 (Apple Silicon M-series + ARMv9 spatial prefetcher pairs),
// 64 bytes on x86_64.
#[cfg_attr(target_arch = "aarch64", repr(align(128)))]
#[cfg_attr(not(target_arch = "aarch64"), repr(align(64)))]
pub struct CacheAlignedCounter {
    pub value: AtomicU64,
}

impl CacheAlignedCounter {
    #[inline(always)]
    pub fn inc(&self) {
        // Pure statistics counter with zero cross-variable payload dependency:
        // Relaxed compiles to single-instruction LOCK ADD / LDADD without full barriers.
        self.value.fetch_add(1, Ordering::Relaxed);
    }
}
```

On Linux (`x86_64` or AWS Graviton `perf` with SPE), pinpoint false sharing in production without source instrumentation using **`perf c2c`** (Cache-to-Cache HITM = *Hit in Modified cache line on remote core*):

```bash
# Sample hardware load/store coherence misses for 10 seconds, then rank cache lines by Remote/Local HITM:
sudo perf c2c record -F 20000 -a -- sleep 10
sudo perf c2c report --stdio --stats
```

---

## 4. `x86-TSO` vs `ARM64`: Why Fleet Migrations Break Lock-Free Code

| Memory Operation Pair (Same Core, Distinct Addresses `x != y`) | `x86-TSO` (Intel / AMD) | `ARM64` (`aarch64` Graviton / Apple M-Series) | Hardware Cause When Reordered |
| :--- | :--- | :--- | :--- |
| **`Load(x) -> Load(y)`** | **Ordered** | **Reordered!** | Out-of-order speculative load unit + asynchronous Invalidation Queue. |
| **`Load(x) -> Store(y)`** | **Ordered** | **Reordered!** | Speculative store address/data resolution ahead of older cache-missing load. |
| **`Store(x) -> Store(y)`** | **Ordered** (FIFO Store Buffer) | **Reordered!** | Merging/non-FIFO write buffers draining cache-hit `y` before cache-miss `x`. |
| **`Store(x) -> Load(y)`** | **Reordered!** | **Reordered!** | Core buffers `x` in private Store Buffer while reading `y` from L1d immediately! |

### Litmus Test 1: Message Passing (`MP`) — Safe on x86, Fatal on ARM64
- **Initial**: `payload = 0`, `ready = 0`
- **Core 0 (Producer)**: `payload = 42; ready = 1;`
- **Core 1 (Consumer)**: `r1 = ready; r2 = payload;`
- **Bug Outcome (`r1 == 1 && r2 == 0`)**: Impossible on `x86-TSO` because x86 preserves `Store->Store` and `Load->Load`. **Happens routinely under load on ARM64** if `ready` is written/read with `Ordering::Relaxed` (plain `STR` / `LDR`), because Core 0's `ready = 1` hits an `M`/`E` line while `payload = 42` stalls on an `RFO` miss—or Core 1 speculatively loads `payload` before `ready`!
- **Exact Fix**: Pair `ready.store(1, Ordering::Release)` (`STLR` on ARM64; plain `MOV` on x86!) with `ready.load(Ordering::Acquire)` (`LDAR` on ARM64; plain `MOV` on x86!).

### Litmus Test 2: Store Buffering (`SB`) — Fails on BOTH x86-TSO and ARM64
- **Initial**: `x = 0`, `y = 0`
- **Core 0**: `x = 1; r0 = y;`
- **Core 1**: `y = 1; r1 = x;`
- **Bug Outcome (`r0 == 0 && r1 == 0`)**: Happens on **both `x86-TSO` and `ARM64`** even under `Acquire`/`Release`! Both cores buffer their own store (`x=1`, `y=1`) in their private Store Buffer and read `0` for the other variable from L1d before the Store Buffers drain.
- **Exact Fix**: Requires **`Ordering::SeqCst`** on all four operations (`LOCK XCHG` or `MFENCE` on x86; `STLR` + `LDAR` or `DMB ISH` on ARM64) to drain the Store Buffer before the subsequent load executes.

---

## 5. Interactive Store-Buffer, Litmus & False-Sharing Simulator

Step cycle-by-cycle through **Message Passing (`MP`)** and **Store Buffering (`SB`)** across **`x86-TSO`** and **`ARM64`**, inspecting Store Buffers, Invalidation Queues, and L1d MESI states—or switch to the **False-Sharing Inspector** to see `64B` vs `128B` Apple Silicon cache-line packing.

```html preview title="Dual-Core Store-Buffer Reordering (x86-TSO vs ARM64) & MESI False-Sharing Simulator"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  :root {
    --bg: #f8fafc;
    --panel: #ffffff;
    --panel-alt: #f1f5f9;
    --ink: #0f172a;
    --muted: #475569;
    --border: #cbd5e1;
    --accent: #2563eb;
    --ok: #16a34a;
    --warn: #d97706;
    --bad: #dc2626;
    --mesi-m: #dc2626;
    --mesi-e: #7c3aed;
    --mesi-s: #0284c7;
    --mesi-i: #64748b;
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
      --ok: #4ade80;
      --warn: #fbbf24;
      --bad: #f87171;
      --mesi-m: #f87171;
      --mesi-e: #c084fc;
      --mesi-s: #38bdf8;
      --mesi-i: #94a3b8;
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
    --ok: #4ade80;
    --warn: #fbbf24;
    --bad: #f87171;
    --mesi-m: #f87171;
    --mesi-e: #c084fc;
    --mesi-s: #38bdf8;
    --mesi-i: #94a3b8;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    height: auto;
    overflow-x: hidden;
    background: var(--bg);
    color: var(--ink);
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 13px;
    line-height: 1.45;
  }
  .wrap { padding: 16px 18px; max-width: 980px; margin: 0 auto; }
  .tabs { display: flex; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
  .tab-btn {
    padding: 6px 12px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--muted);
    font-weight: 600;
    font-size: 12px;
    cursor: pointer;
  }
  .tab-btn.active {
    background: var(--accent);
    border-color: var(--accent);
    color: #ffffff;
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 10px 12px;
    margin-bottom: 12px;
  }
  .toolbar select, .toolbar button {
    background: var(--panel-alt);
    color: var(--ink);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 5px 9px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }
  .toolbar button.primary {
    background: var(--accent);
    border-color: var(--accent);
    color: #ffffff;
  }
  .cores-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(265px, 1fr));
    gap: 12px;
    margin-bottom: 12px;
  }
  .box {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 11px 12px;
  }
  .box h4 {
    margin: 0 0 8px 0;
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--muted);
    display: flex;
    justify-content: space-between;
  }
  .sub {
    background: var(--panel-alt);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 7px 9px;
    margin-bottom: 7px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
  }
  .sub-lbl {
    font-family: system-ui, sans-serif;
    font-size: 10.5px;
    font-weight: 700;
    color: var(--muted);
    text-transform: uppercase;
    margin-bottom: 3px;
  }
  .badge {
    display: inline-block;
    padding: 1px 6px;
    border-radius: 4px;
    font-size: 10.5px;
    font-weight: 700;
    color: #fff;
  }
  .m-M { background: var(--mesi-m); }
  .m-E { background: var(--mesi-e); }
  .m-S { background: var(--mesi-s); }
  .m-I { background: var(--mesi-i); }
  .banner {
    padding: 10px 12px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--panel);
    font-size: 12.5px;
  }
  .banner.bad { border-color: var(--bad); }
  .banner.ok { border-color: var(--ok); }
  .line-cells {
    display: grid;
    grid-template-columns: repeat(16, 1fr);
    gap: 3px;
    margin: 10px 0;
  }
  .cell {
    height: 28px;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    font-weight: 700;
    border: 1px solid var(--border);
    background: var(--panel-alt);
    font-variant-numeric: tabular-nums;
  }
  .cell.t0 { background: rgba(37, 99, 235, 0.24); border-color: var(--accent); }
  .cell.t1-ok { background: rgba(22, 163, 74, 0.24); border-color: var(--ok); }
  .cell.t1-bad { background: rgba(220, 38, 38, 0.28); border-color: var(--bad); }
  .hidden { display: none; }
</style>
</head>
<body>
<div class="wrap">
  <div class="tabs">
    <button class="tab-btn active" id="tabLitmus" type="button">1. Dual-Core Reordering &amp; MESI Stepper</button>
    <button class="tab-btn" id="tabFalse" type="button">2. False Sharing: 64B (x86/Graviton) vs 128B (Apple M-Series)</button>
  </div>

  <div id="paneLitmus">
    <div class="toolbar">
      <label>Litmus:
        <select id="selTest">
          <option value="MP">Message Passing (payload=42; ready=1)</option>
          <option value="SB">Store Buffering (x=1, r0=y || y=1, r1=x)</option>
        </select>
      </label>
      <label>Silicon:
        <select id="selArch">
          <option value="ARM64">ARM64 Weak (Graviton / Apple M)</option>
          <option value="X86">x86-TSO (Intel / AMD)</option>
        </select>
      </label>
      <label>Ordering:
        <select id="selOrd">
          <option value="RELAXED">Plain / Relaxed</option>
          <option value="ACQREL">Acquire-Release (LDAR/STLR)</option>
          <option value="SEQCST">SeqCst (DMB ISH / MFENCE)</option>
        </select>
      </label>
      <button class="primary" id="btnStep" type="button">Step Cycle &rarr;</button>
      <button id="btnReset" type="button">Reset</button>
    </div>

    <div class="cores-grid">
      <div class="box">
        <h4><span>Core 0 (Producer / Thread 0)</span><span id="c0Asm"></span></h4>
        <div class="sub"><div class="sub-lbl">Registers &amp; PC</div><div id="c0Reg"></div></div>
        <div class="sub"><div class="sub-lbl">Private Store Buffer</div><div id="c0SB"></div></div>
        <div class="sub"><div class="sub-lbl">L1d Cache Lines (MESI)</div><div id="c0L1"></div></div>
      </div>
      <div class="box">
        <h4><span>Core 1 (Consumer / Thread 1)</span><span id="c1Asm"></span></h4>
        <div class="sub"><div class="sub-lbl">Registers &amp; PC</div><div id="c1Reg"></div></div>
        <div class="sub"><div class="sub-lbl">Store Buf / Inval Queue</div><div id="c1SB"></div></div>
        <div class="sub"><div class="sub-lbl">L1d Cache Lines (MESI)</div><div id="c1L1"></div></div>
      </div>
    </div>

    <div class="box" style="margin-bottom:10px;">
      <h4><span>Shared L3 / Coherency Directory &amp; DRAM</span><span id="stepCounter"></span></h4>
      <div id="dramView" style="font-family:ui-monospace,monospace;font-size:12px;"></div>
    </div>

    <div class="banner" id="stepBanner"></div>
  </div>

  <div id="paneFalse" class="hidden">
    <div class="toolbar">
      <label>Target Silicon:
        <select id="fsSilicon">
          <option value="128">Apple Silicon M1-M4 (128B Coherency Line)</option>
          <option value="64">x86-64 / AWS Graviton Neoverse (64B Cache Line)</option>
        </select>
      </label>
      <label>Struct Alignment:
        <select id="fsAlign">
          <option value="8">Unpadded [2]AtomicU64 (8B stride)</option>
          <option value="64">x86-Hardcoded align(64) (64B stride)</option>
          <option value="128">Cross-Arch align(128) (128B stride)</option>
        </select>
      </label>
    </div>

    <div class="box" style="margin-bottom:12px;">
      <h4><span>128-Byte Physical Address Window (Each Block = 8 Bytes)</span><span id="fsStatusBadge"></span></h4>
      <div class="line-cells" id="fsCells"></div>
      <div id="fsExplain" style="font-size:12.5px;margin-top:8px;"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var tabLitmus = document.getElementById('tabLitmus');
  var tabFalse = document.getElementById('tabFalse');
  var paneLitmus = document.getElementById('paneLitmus');
  var paneFalse = document.getElementById('paneFalse');

  tabLitmus.addEventListener('click', function() {
    tabLitmus.classList.add('active'); tabFalse.classList.remove('active');
    paneLitmus.classList.remove('hidden'); paneFalse.classList.add('hidden');
  });
  tabFalse.addEventListener('click', function() {
    tabFalse.classList.add('active'); tabLitmus.classList.remove('active');
    paneFalse.classList.remove('hidden'); paneLitmus.classList.add('hidden');
    renderFalseSharing();
  });

  var selTest = document.getElementById('selTest');
  var selArch = document.getElementById('selArch');
  var selOrd = document.getElementById('selOrd');
  var btnStep = document.getElementById('btnStep');
  var btnReset = document.getElementById('btnReset');
  var idx = 0;

  function badge(st) {
    return '<span class="badge m-' + st + '">' + st + '</span>';
  }

  function buildScenario(test, arch, ord) {
    if (test === 'MP') {
      var reorders = (arch === 'ARM64' && ord === 'RELAXED');
      if (reorders) {
        return [
          { c0Asm: 'STR / STR (no fence)', c1Asm: 'LDR / LDR (no fence)', c0Reg: 'PC:0 | payload=42 next', c1Reg: 'PC:0 | r1=?, r2=?', c0SB: '(empty)', c1SB: 'InvalQ: (empty)', c0L1: 'payload:0 ' + badge('I') + ' | ready:0 ' + badge('E'), c1L1: 'payload:0 ' + badge('S') + ' | ready:0 ' + badge('I'), dram: 'DRAM: payload = 0, ready = 0', cls: '', msg: 'Cycle 0: Core 0 holds ready in Exclusive (E) state, while payload misses (I) and Core 1 holds payload=0 in Shared (S).' },
          { c0Asm: 'STR payload=42; STR ready=1', c1Asm: 'idle', c0Reg: 'PC:2 | both stores issued', c1Reg: 'PC:0 | r1=?, r2=?', c0SB: '[payload=42 (waiting RFO)], [ready=1 (HIT E!)]', c1SB: 'InvalQ: [inv(payload) queued]', c0L1: 'payload:-- ' + badge('I') + ' | ready:1 ' + badge('M'), c1L1: 'payload:0 ' + badge('S') + ' | ready:-- ' + badge('I'), dram: 'DRAM: payload = 0 (stale), ready = 1 (visible via snoop)', cls: '', msg: 'Cycle 1 (ARM64 Weak Store-Store Reorder!): ready=1 commits immediately to L1d (E->M), while payload=42 waits on RFO and sits in Core 1 Invalidation Queue!' },
          { c0Asm: 'RFO in flight...', c1Asm: 'LDR r1,[ready]; LDR r2,[payload]', c0Reg: 'PC:2', c1Reg: 'PC:2 | r1 = 1, r2 = 0 (CORRUPT!)', c0SB: '[payload=42 draining]', c1SB: 'InvalQ: [inv(payload) unapplied!]', c0L1: 'payload:42 ' + badge('M') + ' | ready:1 ' + badge('S'), c1L1: 'payload:0 ' + badge('S') + ' | ready:1 ' + badge('S'), dram: 'DRAM: payload = 0 -> 42, ready = 1', cls: 'bad', msg: 'HAZARD TRIGGERED (r1 == 1 && r2 == 0): Core 1 saw ready==1 from Core 0, then read stale payload==0 before draining its Invalidation Queue! Silent production corruption on Graviton/M-series.' }
        ];
      }
      var fenceName = arch === 'X86' ? 'x86 FIFO StoreBuf (MOV)' : (ord === 'ACQREL' ? 'STLR + LDAR' : 'DMB ISH + LDAR');
      return [
        { c0Asm: fenceName, c1Asm: fenceName, c0Reg: 'PC:0', c1Reg: 'PC:0 | r1=?, r2=?', c0SB: '(empty)', c1SB: 'InvalQ: (empty)', c0L1: 'payload:0 ' + badge('I') + ' | ready:0 ' + badge('E'), c1L1: 'payload:0 ' + badge('S') + ' | ready:0 ' + badge('I'), dram: 'DRAM: payload = 0, ready = 0', cls: '', msg: 'Cycle 0: Initial state. Core 0 prepares to publish payload=42 followed by release-store ready=1.' },
        { c0Asm: 'store(payload,42); release(ready,1)', c1Asm: 'waiting', c0Reg: 'PC:2 | release barrier active', c1Reg: 'PC:0 | r1=?, r2=?', c0SB: '[payload=42 -> MUST commit before ready=1]', c1SB: 'InvalQ: flushed', c0L1: 'payload:42 ' + badge('M') + ' | ready:0 ' + badge('E'), c1L1: 'payload:-- ' + badge('I') + ' | ready:-- ' + badge('I'), dram: 'DRAM: payload = 42, ready = 0', cls: '', msg: 'Cycle 1: Release ordering (' + fenceName + ') forbids ready=1 from becoming visible until payload=42 completes RFO invalidation of Core 1.' },
        { c0Asm: 'published', c1Asm: 'acquire(ready) -> LDR payload', c0Reg: 'PC:2 | done', c1Reg: 'PC:2 | r1 = 1, r2 = 42 (SAFE)', c0SB: '(drained)', c1SB: 'InvalQ: (empty)', c0L1: 'payload:42 ' + badge('S') + ' | ready:1 ' + badge('S'), c1L1: 'payload:42 ' + badge('S') + ' | ready:1 ' + badge('S'), dram: 'DRAM: payload = 42, ready = 1', cls: 'ok', msg: 'SAFE HAPPENS-BEFORE EDGE: Acquire load of ready==1 synchronizes-with Release store, guaranteeing r2 == 42 on every execution.' }
      ];
    } else {
      var sbFails = (ord !== 'SEQCST');
      if (sbFails) {
        return [
          { c0Asm: 'x = 1; r0 = y', c1Asm: 'y = 1; r1 = x', c0Reg: 'PC:0 | r0=?', c1Reg: 'PC:0 | r1=?', c0SB: '(empty)', c1SB: '(empty)', c0L1: 'x:0 ' + badge('S') + ' | y:0 ' + badge('S'), c1L1: 'x:0 ' + badge('S') + ' | y:0 ' + badge('S'), dram: 'DRAM: x = 0, y = 0', cls: '', msg: 'Cycle 0: Both x=0 and y=0 are Shared (S) in Core 0 and Core 1 L1d caches.' },
          { c0Asm: 'x=1 buffered', c1Asm: 'y=1 buffered', c0Reg: 'PC:1 | r0=?', c1Reg: 'PC:1 | r1=?', c0SB: '[x = 1] (awaiting RFO)', c1SB: '[y = 1] (awaiting RFO)', c0L1: 'x:0 ' + badge('S') + ' | y:0 ' + badge('S'), c1L1: 'x:0 ' + badge('S') + ' | y:0 ' + badge('S'), dram: 'DRAM: x = 0, y = 0', cls: '', msg: 'Cycle 1: Both cores push their store (x=1, y=1) into their private Store Buffers! Even on x86-TSO and Acquire-Release, Store->Load to a different address does NOT drain the Store Buffer.' },
          { c0Asm: 'r0 = load(y) -> 0!', c1Asm: 'r1 = load(x) -> 0!', c0Reg: 'PC:2 | r0 = 0 (STALE!)', c1Reg: 'PC:2 | r1 = 0 (STALE!)', c0SB: '[x = 1] -> drains AFTER load', c1SB: '[y = 1] -> drains AFTER load', c0L1: 'x:1 ' + badge('M') + ' | y:-- ' + badge('I'), c1L1: 'x:-- ' + badge('I') + ' | y:1 ' + badge('M'), dram: 'DRAM: x = 1, y = 1', cls: 'bad', msg: 'STORE-BUFFER ANOMALY (r0 == 0 && r1 == 0) ON ' + arch + '! Both cores satisfied their loads from Shared L1d before the sibling Store Buffer drained. Dekker/Peterson locks break without SeqCst!' }
        ];
      }
      var fullFence = arch === 'X86' ? 'LOCK XCHG / MFENCE' : 'DMB ISH (Full Fence)';
      return [
        { c0Asm: fullFence, c1Asm: fullFence, c0Reg: 'PC:0 | r0=?', c1Reg: 'PC:0 | r1=?', c0SB: '(empty)', c1SB: '(empty)', c0L1: 'x:0 ' + badge('S') + ' | y:0 ' + badge('S'), c1L1: 'x:0 ' + badge('S') + ' | y:0 ' + badge('S'), dram: 'DRAM: x = 0, y = 0', cls: '', msg: 'Cycle 0: SeqCst enforced via ' + fullFence + '.' },
        { c0Asm: 'store(x,1) + DRAIN SB', c1Asm: 'store(y,1) + DRAIN SB', c0Reg: 'PC:1 | stalled on fence', c1Reg: 'PC:1 | stalled on fence', c0SB: 'DRAINING -> L1d (M)', c1SB: 'DRAINING -> L1d (M)', c0L1: 'x:1 ' + badge('M') + ' | y:-- ' + badge('I'), c1L1: 'x:-- ' + badge('I') + ' | y:1 ' + badge('M'), dram: 'DRAM: x = 1, y = 1', cls: '', msg: 'Cycle 1: ' + fullFence + ' stalls subsequent loads on both cores until Store Buffers fully commit to L1d and RFO invalidations complete!' },
        { c0Asm: 'r0 = load(y) -> 1', c1Asm: 'r1 = load(x) -> 1', c0Reg: 'PC:2 | r0 = 1', c1Reg: 'PC:2 | r1 = 1 (Sequential Consistency!)', c0SB: '(empty)', c1SB: '(empty)', c0L1: 'x:1 ' + badge('S') + ' | y:1 ' + badge('S'), c1L1: 'x:1 ' + badge('S') + ' | y:1 ' + badge('S'), dram: 'DRAM: x = 1, y = 1', cls: 'ok', msg: 'SEQCST INVARIANT PRESERVED: r0==0 && r1==0 is strictly impossible because neither core can issue its load before its store is globally visible.' }
      ];
    }
  }

  function renderLitmus() {
    var steps = buildScenario(selTest.value, selArch.value, selOrd.value);
    if (idx >= steps.length) idx = steps.length - 1;
    var s = steps[idx];
    document.getElementById('c0Asm').textContent = s.c0Asm;
    document.getElementById('c1Asm').textContent = s.c1Asm;
    document.getElementById('c0Reg').textContent = s.c0Reg;
    document.getElementById('c1Reg').textContent = s.c1Reg;
    document.getElementById('c0SB').textContent = s.c0SB;
    document.getElementById('c1SB').textContent = s.c1SB;
    document.getElementById('c0L1').innerHTML = s.c0L1;
    document.getElementById('c1L1').innerHTML = s.c1L1;
    document.getElementById('dramView').textContent = s.dram;
    document.getElementById('stepCounter').textContent = 'Step ' + (idx + 1) + ' / ' + steps.length;
    var banner = document.getElementById('stepBanner');
    banner.className = 'banner' + (s.cls ? ' ' + s.cls : '');
    banner.textContent = s.msg;
  }

  btnStep.addEventListener('click', function() {
    var steps = buildScenario(selTest.value, selArch.value, selOrd.value);
    idx = (idx + 1) % steps.length;
    renderLitmus();
  });
  btnReset.addEventListener('click', function() { idx = 0; renderLitmus(); });
  [selTest, selArch, selOrd].forEach(function(el) {
    el.addEventListener('change', function() { idx = 0; renderLitmus(); });
  });

  var fsSilicon = document.getElementById('fsSilicon');
  var fsAlign = document.getElementById('fsAlign');
  function renderFalseSharing() {
    var lineB = Number(fsSilicon.value);
    var strideB = Number(fsAlign.value);
    var t1Slot = strideB / 8;
    var collides = strideB < lineB;
    var cells = [];
    for (var i = 0; i < 16; i++) {
      var byteOff = i * 8;
      var cls = 'cell';
      var txt = '+' + byteOff;
      if (i === 0) { cls += ' t0'; txt = 'T0'; }
      else if (i === t1Slot && i < 16) {
        cls += collides ? ' t1-bad' : ' t1-ok';
        txt = 'T1';
      }
      if (lineB === 64 && i === 8) {
        txt = txt === '+64' ? '|64B' : txt;
      }
      cells.push('<div class="' + cls + '" title="Offset +' + byteOff + 'B">' + txt + '</div>');
    }
    if (strideB === 128) {
      cells[15] = '<div class="cell t1-ok" title="Offset +128B (Next Line)">T1@128</div>';
    }
    document.getElementById('fsCells').innerHTML = cells.join('');
    var badgeEl = document.getElementById('fsStatusBadge');
    var expEl = document.getElementById('fsExplain');
    if (collides) {
      badgeEl.innerHTML = '<span class="badge m-M">FALSE SHARING: RFO PING-PONG (~48 ns/op)</span>';
      expEl.innerHTML = '<strong>Collision Detected:</strong> Thread 0 (+0B) and Thread 1 (+' + strideB + 'B) both fall inside the same <strong>' + lineB + '-byte</strong> coherence granule! Every atomic increment invalidates the sibling core L1/L2 line (<strong>~24x-45x throughput loss</strong>).' + (strideB === 64 && lineB === 128 ? ' Notice how hardcoded x86 <code>align(64)</code> FAILS on Apple Silicon M-series!' : '');
    } else {
      badgeEl.innerHTML = '<span class="badge m-S" style="background:var(--ok)">ISOLATED LINES: L1 SPEED (~1.0 ns/op)</span>';
      expEl.innerHTML = '<strong>Zero Coherence Interference:</strong> Thread 0 (+0B) and Thread 1 (+' + strideB + 'B) occupy independent <strong>' + lineB + '-byte</strong> cache lines. Both cores retain exclusive <code>Modified (M)</code> ownership indefinitely at full L1 throughput.';
    }
  }
  fsSilicon.addEventListener('change', renderFalseSharing);
  fsAlign.addEventListener('change', renderFalseSharing);

  renderLitmus();
})();
</script>
</body>
</html>
```

---

## 6. Formal Happens-Before ($\prec_{\text{hb}}$) & Production Lock-Free SPSC Queue

In C++20, Rust (`std::sync::atomic`), and Go (`sync/atomic`, which exposes `SeqCst` semantics by default), memory safety across threads is proved via **Synchronizes-With ($\prec_{\text{sw}}$)** and **Happens-Before ($\prec_{\text{hb}}$)** edges—never by guessing assembly instructions:

$$W_{\text{non-atomic}}(\text{buf}[i]) \prec_{\text{po}} W_{\text{Release}}(\text{tail}, i+1) \prec_{\text{sw}} R_{\text{Acquire}}(\text{tail}) = i+1 \prec_{\text{po}} R_{\text{non-atomic}}(\text{buf}[i])$$

Because $\prec_{\text{hb}}$ is transitive, every non-atomic byte written into `buf[i]` *before* the producer's `Release` store to `tail` is mathematically guaranteed to be visible *after* the consumer's `Acquire` load observes the updated `tail`.

```rust
use std::cell::UnsafeCell;
use std::mem::MaybeUninit;
use std::sync::atomic::{AtomicUsize, Ordering};

#[cfg_attr(target_arch = "aarch64", repr(align(128)))]
#[cfg_attr(not(target_arch = "aarch64"), repr(align(64)))]
struct PaddedIndex {
    idx: AtomicUsize,
    // Local shadow cache avoids cross-core BusRd traffic until ring appears full/empty!
    cached_peer: UnsafeCell<usize>,
}

pub struct SpscRing<T, const CAP: usize> {
    buf: [UnsafeCell<MaybeUninit<T>>; CAP], // CAP must be a power of two
    head: PaddedIndex, // Mutated ONLY by Consumer
    tail: PaddedIndex, // Mutated ONLY by Producer
}

unsafe impl<T: Send, const CAP: usize> Sync for SpscRing<T, CAP> {}

impl<T, const CAP: usize> SpscRing<T, CAP> {
    pub fn try_push(&self, val: T) -> Result<(), T> {
        let tail = self.tail.idx.load(Ordering::Relaxed); // Owned exclusively by Producer
        let cached_head = unsafe { *self.tail.cached_peer.get() };

        if tail.wrapping_sub(cached_head) == CAP {
            // Slow path: refresh consumer head with Acquire so prior slot reads happen-before overwrite!
            let fresh_head = self.head.idx.load(Ordering::Acquire);
            unsafe { *self.tail.cached_peer.get() = fresh_head };
            if tail.wrapping_sub(fresh_head) == CAP {
                return Err(val);
            }
        }

        unsafe { (*self.buf[tail & (CAP - 1)].get()).write(val) };
        // Release publishes payload in buf[tail & mask] BEFORE consumer can observe tail + 1:
        self.tail.idx.store(tail.wrapping_add(1), Ordering::Release);
        Ok(())
    }

    pub fn try_pop(&self) -> Option<T> {
        let head = self.head.idx.load(Ordering::Relaxed); // Owned exclusively by Consumer
        let cached_tail = unsafe { *self.head.cached_peer.get() };

        if head == cached_tail {
            // Acquire pairs with Producer's Release store on tail:
            let fresh_tail = self.tail.idx.load(Ordering::Acquire);
            unsafe { *self.head.cached_peer.get() = fresh_tail };
            if head == fresh_tail {
                return None;
            }
        }

        let val = unsafe { (*self.buf[head & (CAP - 1)].get()).assume_init_read() };
        // Release ensures assume_init_read() finishes BEFORE Producer overwrites this slot:
        self.head.idx.store(head.wrapping_add(1), Ordering::Release);
        Some(val)
    }
}
```

---

## 7. Production Postmortem: Silent SPSC Corruption on AWS Graviton4

### Incident Summary
During a cost-optimization migration of a C++20/Rust high-throughput metrics ingestion agent from AWS `c6i.8xlarge` (`x86_64` Ice Lake) to `c8g.8xlarge` (`ARMv9` Graviton4, saving USD 68,000/year), $0.004\%$ of flushed batches contained zeroed timestamps or truncated protobuf headers, crashing the downstream ClickHouse parser.

### Root Cause
An internal ring buffer written four years earlier used `atomic_ref<uint64_t>::store(next_tail, memory_order_relaxed)` and `load(memory_order_relaxed)`, relying on an inline comment claiming *"single-word 64-bit aligned writes are atomic on 64-bit CPUs."*
1. On Intel `x86-TSO`, `memory_order_relaxed` lowered to `MOV`, which accidentally preserved `Store(buf) -> Store(tail)` and `Load(tail) -> Load(buf)` ordering at zero cost.
2. On Graviton4 `ARM64`, LLVM legally emitted plain `STR` and `LDR` without `STLR`/`LDAR`. Under L2 cache eviction pressure, the consumer observed `tail` increment before the 64-byte protobuf header cache line completed its `RFO` invalidation—reading stale zeros from the previous ring wrap-around.

### Remediation & Guardrails
1. Upgraded the index publication pair to `Ordering::Release` (`STLR`) and `Ordering::Acquire` (`LDAR`), adding `< 0.4 ns` per batch while restoring strict $\prec_{\text{hb}}$ correctness.
2. Added **Loom** (`loom::model` permutation checker for Rust atomics) and **ThreadSanitizer (`RUSTFLAGS="-Zsanitizer=thread"` / `-fsanitize=thread`)** on ARM64 CI runners, which deterministically catches missing Acquire-Release edges even when accidental hardware hits mask the race.
