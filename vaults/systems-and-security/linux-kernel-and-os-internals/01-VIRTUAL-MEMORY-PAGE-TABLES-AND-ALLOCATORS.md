# Virtual Memory, Multi-Level Page Tables & Userspace Allocators

Every memory load or store emitted by a CPU core—`MOV RAX, [RDI]` on `x86_64` or `LDR X0, [X1]` on `ARM64`—operates on a **Virtual Address (VA)**, never a physical DRAM row. Between that single instruction and a DDR5 memory channel stand hardware Translation Lookaside Buffers (TLBs), multi-level radix page tables, kernel `struct folio` page-cache state machines, and userspace slab allocators (`jemalloc`, `mimalloc`, `tcmalloc`).

When a production service suffers sudden `50 ms` P999 freezes during peak traffic, or gets abruptly terminated by the Kubernetes/Linux OOM Killer despite `free -h` showing gigabytes of "available" RAM, the root cause almost always lives inside this virtual-memory pipeline.

---

## 1. Canonical Virtual Addresses & 4/5-Level Radix Page Tables

Why doesn't the CPU translate virtual pages to physical frames using a single flat array? On a 48-bit virtual address space (`256 TiB`) with `4 KiB` ($2^{12}$ byte) pages, a flat table requires $2^{36}$ entries $\times 8\text{ bytes} = \mathbf{512\text{ GiB}}$ of contiguous physical RAM *per process*—even for a 4 MiB `/bin/sh` binary!

Instead, `x86_64` and `ARM64` partition virtual addresses into a **sparse multi-level radix tree**, allocating interior 4 KiB directory pages (512 entries $\times$ 8 bytes each, indexed by $9\text{ bits}$ per level) only for populated virtual regions:

| Paging Mode | Effective VA Bits | Per-Process User Space | Kernel Space Split | Radix Tree Levels (`4 KiB` Granule) |
| :--- | :--- | :--- | :--- | :--- |
| **`x86_64` LA48 (4-Level Default)** | 48 bits (`256 TiB`) | `128 TiB` (`0x0000000000000000` – `0x00007fffffffffff`) | `128 TiB` (`0xffff800000000000` – `0xffffffffffffffff`) | `PGD` (PML4) $\to$ `PUD` (PDPT) $\to$ `PMD` (PD) $\to$ `PTE` (PT) |
| **`x86_64` LA57 (5-Level Large RAM)** | 57 bits (`128 PiB`) | `64 PiB` (`0x0000000000000000` – `0x00ffffffffffffff`) | `64 PiB` (`0xff00000000000000` – `0xffffffffffffffff`) | `PGD` (PML5) $\to$ `P4D` $\to$ `PUD` $\to$ `PMD` $\to$ `PTE` |
| **`ARM64` 48-Bit (`4 KiB` Granule)** | 48 bits (`256 TiB`) | `256 TiB` via **`TTBR0_EL1`** (`0x0000...`) | `256 TiB` via **`TTBR1_EL1`** (`0xffff...`) | `Level 0` $\to$ `Level 1` $\to$ `Level 2` $\to$ `Level 3` |

### Canonical Sign-Extension & `CR3` vs `TTBR0_EL1`/`TTBR1_EL1`

In 4-level paging (`LA48`), bits `[47:0]` perform address translation:

$$\underbrace{\text{Bits } [63:48]}_{\text{16b Sign-Extend of Bit 47}} \;\Big|\; \underbrace{[47:39]}_{\text{PGD (9b)}} \;\Big|\; \underbrace{[38:30]}_{\text{PUD (9b)}} \;\Big|\; \underbrace{[29:21]}_{\text{PMD (9b)}} \;\Big|\; \underbrace{[20:12]}_{\text{PTE (9b)}} \;\Big|\; \underbrace{[11:0]}_{\text{Offset (12b)}}$$

Any pointer whose top 16 bits `[63:48]` do not all match bit `47` is **non-canonical** and immediately triggers a hardware General Protection Fault (`#GP(0)`) before the MMU even consults the TLB. (Note: `ARM64` Top-Byte Ignore `TBI` and Intel `LAM` / AMD `UAI` selectively relax bits `[63:56]` so runtimes and hardware ASan can pack pointer metadata tags without faulting.)

Notice a crucial architectural advantage of `ARM64` over `x86_64`:
- **`x86_64` Single `CR3` Register**: A single control register (`CR3`) points to the physical base of the top-level `PGD`. Historically, kernel pages lived inside the upper half of every process's `PGD` (`U/S = 0`). After Meltdown, **KPTI** forced Linux to maintain two page tables per process and rewrite `CR3` on every syscall/interrupt entry and exit.
- **`ARM64` Dual `TTBR0_EL1` & `TTBR1_EL1` Registers**: `ARM64` splits translation in hardware—`TTBR0_EL1` translates userspace addresses (`bit 63 == 0`) and swaps on process context switches, while `TTBR1_EL1` translates kernel addresses (`bit 63 == 1`) and stays pinned permanently across syscalls.

---

## 2. TLB Reach, PCID/ASID Tags & Cross-Core TLB Shootdowns

Without caching, **every single memory instruction** in a 4-level page table would require **4 extra physical memory accesses** (`PGD` $\to$ `PUD` $\to$ `PMD` $\to$ `PTE`) before fetching the actual program data—a $5\times$ memory latency amplification!

Modern cores avoid this via a two-level **Translation Lookaside Buffer (TLB)** hierarchy:
- **L1 dTLB**: ~`64–96 entries`, fully/highly associative, `0–1 cycle` hit in parallel with L1 VIPT (Virtually Indexed, Physically Tagged) cache lookup.
- **L2 STLB (Shared Unified TLB)**: ~`1,536–3,072 entries`, `7–9 cycles` hit. Only an STLB miss wakes the **Hardware Page Table Walker (PTW)**.

### PCID & ASID: Surviving Context Switches Without Flushing the TLB

Historically, overwriting `CR3` during a process switch flushed all non-global TLB entries, forcing the newly scheduled process to suffer thousands of cold page walks. Modern CPUs attach an address-space tag to every TLB entry:
- **`x86_64` PCID (Process-Context Identifier)**: Bits `[11:0]` of `CR3` store a 12-bit tag (Linux rotates a small pool of 6 dynamic PCIDs per CPU core alongside bit `63 = NOFLUSH`).
- **`ARM64` ASID (Address Space Identifier)**: An 8-bit or **16-bit (`65,536` contexts)** hardware tag stored in `TTBR0_EL1[63:48]`, allowing thousands of processes to coexist in the STLB with zero context-switch flushes.

### The Multi-Threaded TLB Shootdown Trap (`munmap` / `MADV_DONTNEED`)

While PCID/ASID eliminates *single-core context-switch* flushes, TLB hardware across different CPU cores is **not automatically cache-coherent** on `x86_64` when page-table permissions shrink or mappings are unmapped!

Suppose a 64-thread Go, Rust, or JVM server calls `munmap()` or `madvise(addr, len, MADV_DONTNEED)` to return heap pages to the OS while 63 sibling threads of the same `mm_struct` are actively executing on 63 other CPU cores:

1. Core 0 acquires `mmap_lock`, clears the `PTE` entries in RAM, and checks `mm_cpumask(mm)` to see which other cores hold active TLB entries for this process.
2. Core 0 sends synchronous **Inter-Processor Interrupts (IPIs)** via `smp_call_function_many()` to all 63 sibling cores.
3. Every interrupted core drops out of userspace into Ring 0 IRQ context (`flush_tlb_func`), executes `INVLPG` / `INVPCID` (or `ARM64` hardware-broadcast `TLBI VAE1IS` across the Inner Shareable domain without software IPIs, though still stalling pipelines!), and sends an acknowledgment back to Core 0 before `munmap()` is allowed to return.

> [!WARNING] Why High-Rate `munmap()` Destroys 128-Core Throughput
> Calling `malloc()`/`free()` for buffers $> 128\text{ KiB}$ in `glibc` triggers direct `mmap()`/`munmap()` syscalls on every allocation cycle. At 20,000 large buffer frees/sec across 64 cores, **IPI TLB shootdown storms** can consume **35–60% of total cluster CPU** in `smp_call_function_many` spin-waits! Always pool large buffers or use `jemalloc`/`mimalloc` background decay arenas.

---

## 3. Interactive 48-Bit Virtual Address & Page Table Bit-Slicer

Slice any 64-bit virtual pointer into its exact `PGD`, `PUD`, `PMD`, `PTE`, and physical frame offset indices, toggle between `4 KiB`, `2 MiB`, and `1 GiB` HugePages to observe how `PS=1` (`_PAGE_PSE`) short-circuits interior radix levels, and inspect TLB reach and shootdown latency.

```html preview title="48-bit Virtual Address, 4-Level Page Table & TLB Hit/Miss Bit-Slicer"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>48-Bit Virtual Address & Page Table Bit-Slicer</title>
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
    --c-sign: #64748b;
    --c-pgd: #7c3aed;
    --c-pud: #2563eb;
    --c-pmd: #0891b2;
    --c-pte: #059669;
    --c-off: #d97706;
    --bad: #dc2626;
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
      --c-sign: #8b949e;
      --c-pgd: #bc8cff;
      --c-pud: #58a6ff;
      --c-pmd: #39c5cf;
      --c-pte: #3fb950;
      --c-off: #e3b341;
      --bad: #f85149;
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
    --c-sign: #8b949e;
    --c-pgd: #bc8cff;
    --c-pud: #58a6ff;
    --c-pmd: #39c5cf;
    --c-pte: #3fb950;
    --c-off: #e3b341;
    --bad: #f85149;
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
  .controls {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
    gap: 10px;
    margin-bottom: 10px;
  }
  .card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 10px 12px;
  }
  .lbl {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
    margin-bottom: 5px;
    display: flex;
    justify-content: space-between;
  }
  input[type="text"], select {
    width: 100%;
    background: var(--panel-alt);
    color: var(--ink);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 6px 8px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12.5px;
    font-weight: 600;
  }
  .presets { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .pbtn {
    background: var(--panel);
    color: var(--ink);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 5px 9px;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
  }
  .pbtn:hover { border-color: var(--accent); color: var(--accent); }
  .slice-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 135px), 1fr));
    gap: 8px;
    margin-bottom: 12px;
    font-variant-numeric: tabular-nums;
  }
  .slice-box {
    background: var(--panel);
    border: 1.5px solid var(--border);
    border-radius: 9px;
    padding: 8px 10px;
  }
  .slice-bits { font-size: 10.5px; font-weight: 700; text-transform: uppercase; }
  .slice-val {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 15px;
    font-weight: 800;
    margin: 2px 0;
  }
  .slice-sub { font-size: 11px; color: var(--muted); }
  .stats-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 175px), 1fr));
    gap: 10px;
    margin-top: 12px;
    font-variant-numeric: tabular-nums;
  }
  .stat-v { font-size: 18px; font-weight: 800; margin-top: 2px; }
  .banner {
    margin-top: 10px;
    padding: 9px 11px;
    border-radius: 8px;
    border-left: 3px solid var(--accent);
    background: var(--accent-soft);
    font-size: 12.5px;
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="presets" id="presetBar">
    <button type="button" class="pbtn" data-va="0x00007ffd9c4021a8">User Stack (0x00007ffd9c4021a8)</button>
    <button type="button" class="pbtn" data-va="0x00007f8a42619040">jemalloc Arena (0x00007f8a42619040)</button>
    <button type="button" class="pbtn" data-va="0xffff888104a00c80">Kernel Direct Map (0xffff888104a00c80)</button>
    <button type="button" class="pbtn" data-va="0x00017f8a42619040">Non-Canonical Fault (0x00017f8a...)</button>
  </div>

  <div class="controls">
    <div class="card">
      <div class="lbl"><span>64-Bit Virtual Address (Hex)</span><span id="canonBadge">CANONICAL</span></div>
      <input type="text" id="vaInput" value="0x00007f8a42619040" spellcheck="false" />
    </div>
    <div class="card">
      <div class="lbl"><span>Page Granularity</span></div>
      <select id="pageSizeSel">
        <option value="4k">4 KiB Standard Page (4-Level Walk)</option>
        <option value="2m">2 MiB PMD HugePage (PS=1, 3-Level)</option>
        <option value="1g">1 GiB PUD HugePage (PS=1, 2-Level)</option>
      </select>
    </div>
    <div class="card">
      <div class="lbl"><span>TLB & Coherency Event</span></div>
      <select id="tlbSel">
        <option value="l1">L1 dTLB Hit (PCID/ASID Match)</option>
        <option value="stlb">L2 STLB Hit (1,536-Entry Cache)</option>
        <option value="walk" selected>Cold Page Walk (PTW DRAM Misses)</option>
        <option value="shoot">Cross-Core munmap() IPI Shootdown</option>
      </select>
    </div>
  </div>

  <div class="slice-grid" id="sliceGrid"></div>

  <div class="card">
    <svg viewBox="0 0 760 128" width="100%" height="auto" role="img" aria-label="4-Level Radix Page Walk">
      <rect x="8" y="30" width="104" height="68" rx="8" fill="var(--panel-alt)" stroke="var(--accent)" stroke-width="1.8"/>
      <text x="60" y="54" text-anchor="middle" fill="var(--ink)" font-size="11" font-weight="700">CR3 / TTBR</text>
      <text x="60" y="71" text-anchor="middle" fill="var(--muted)" font-size="10">PCID: 0x003</text>
      <text id="svgSpace" x="60" y="86" text-anchor="middle" fill="var(--accent)" font-size="10" font-weight="700">User Space</text>

      <line x1="112" y1="64" x2="138" y2="64" stroke="var(--c-pgd)" stroke-width="2.2"/>
      <rect id="nodePgd" x="138" y="30" width="112" height="68" rx="8" fill="var(--panel-alt)" stroke="var(--c-pgd)" stroke-width="2"/>
      <text x="194" y="53" text-anchor="middle" fill="var(--c-pgd)" font-size="11" font-weight="700">L4: PGD (PML4)</text>
      <text id="svgPgd" x="194" y="72" text-anchor="middle" fill="var(--ink)" font-size="11.5" font-weight="700">Idx 255</text>
      <text x="194" y="87" text-anchor="middle" fill="var(--muted)" font-size="9.5">+ idx * 8B</text>

      <line id="linePud" x1="250" y1="64" x2="276" y2="64" stroke="var(--c-pud)" stroke-width="2.2"/>
      <rect id="nodePud" x="276" y="30" width="112" height="68" rx="8" fill="var(--panel-alt)" stroke="var(--c-pud)" stroke-width="2"/>
      <text x="332" y="53" text-anchor="middle" fill="var(--c-pud)" font-size="11" font-weight="700">L3: PUD (PDPT)</text>
      <text id="svgPud" x="332" y="72" text-anchor="middle" fill="var(--ink)" font-size="11.5" font-weight="700">Idx 169</text>
      <text id="subPud" x="332" y="87" text-anchor="middle" fill="var(--muted)" font-size="9.5">Next Dir Ptr</text>

      <line id="linePmd" x1="388" y1="64" x2="414" y2="64" stroke="var(--c-pmd)" stroke-width="2.2"/>
      <rect id="nodePmd" x="414" y="30" width="112" height="68" rx="8" fill="var(--panel-alt)" stroke="var(--c-pmd)" stroke-width="2"/>
      <text x="470" y="53" text-anchor="middle" fill="var(--c-pmd)" font-size="11" font-weight="700">L2: PMD (PD)</text>
      <text id="svgPmd" x="470" y="72" text-anchor="middle" fill="var(--ink)" font-size="11.5" font-weight="700">Idx 19</text>
      <text id="subPmd" x="470" y="87" text-anchor="middle" fill="var(--muted)" font-size="9.5">Next Dir Ptr</text>

      <line id="linePte" x1="526" y1="64" x2="552" y2="64" stroke="var(--c-pte)" stroke-width="2.2"/>
      <rect id="nodePte" x="552" y="30" width="102" height="68" rx="8" fill="var(--panel-alt)" stroke="var(--c-pte)" stroke-width="2"/>
      <text x="603" y="53" text-anchor="middle" fill="var(--c-pte)" font-size="11" font-weight="700">L1: PTE (PT)</text>
      <text id="svgPte" x="603" y="72" text-anchor="middle" fill="var(--ink)" font-size="11.5" font-weight="700">Idx 25</text>
      <text id="subPte" x="603" y="87" text-anchor="middle" fill="var(--muted)" font-size="9.5">4KiB PFN</text>

      <line x1="654" y1="64" x2="676" y2="64" stroke="var(--c-off)" stroke-width="2.2"/>
      <rect x="676" y="30" width="76" height="68" rx="8" fill="var(--panel-alt)" stroke="var(--c-off)" stroke-width="2"/>
      <text x="714" y="53" text-anchor="middle" fill="var(--c-off)" font-size="11" font-weight="700">DRAM</text>
      <text id="svgOff" x="714" y="72" text-anchor="middle" fill="var(--ink)" font-size="11" font-weight="700">+0x040</text>
      <text id="subOff" x="714" y="87" text-anchor="middle" fill="var(--muted)" font-size="9.5">Cacheline</text>
    </svg>
  </div>

  <div class="stats-row">
    <div class="card">
      <div class="lbl"><span>Page Walk DRAM Hops</span></div>
      <div class="stat-v" id="stHops">4 + 1 data</div>
      <div class="slice-sub" id="stHopsSub">Hardware PTW pointer chase</div>
    </div>
    <div class="card">
      <div class="lbl"><span>Effective Translation Latency</span></div>
      <div class="stat-v" id="stLat">245 ns</div>
      <div class="slice-sub" id="stLatSub">Plus 65 ns DRAM data fetch</div>
    </div>
    <div class="card">
      <div class="lbl"><span>STLB Reach (1,536 Entries)</span></div>
      <div class="stat-v" id="stReach">6.0 MiB</div>
      <div class="slice-sub" id="stReachSub">Hot working set before misses</div>
    </div>
    <div class="card">
      <div class="lbl"><span>Page Table RAM @ 64 GiB RSS</span></div>
      <div class="stat-v" id="stPtRam">128.0 MiB</div>
      <div class="slice-sub">Kernel slab PTE footprint</div>
    </div>
  </div>

  <div class="banner" id="explainBox"></div>
</div>

<script>
(function() {
  function el(id) { return document.getElementById(id); }

  function parseHex64(raw) {
    var clean = String(raw || '').trim().replace(/^0x/i, '').replace(/[^0-9a-fA-F]/g, '');
    if (!clean) clean = '0';
    if (clean.length > 16) clean = clean.slice(-16);
    while (clean.length < 16) clean = '0' + clean;
    var hi = parseInt(clean.slice(0, 8), 16) >>> 0;
    var lo = parseInt(clean.slice(8, 16), 16) >>> 0;
    return { hex: '0x' + clean.toLowerCase(), hi: hi, lo: lo };
  }

  function extractBits(hi, lo, msb, lsb) {
    var val = 0;
    for (var b = msb; b >= lsb; b--) {
      var bit = b >= 32 ? ((hi >>> (b - 32)) & 1) : ((lo >>> b) & 1);
      val = val * 2 + bit;
    }
    return val;
  }

  function render() {
    var p = parseHex64(el('vaInput').value);
    var psize = el('pageSizeSel').value;
    var tlb = el('tlbSel').value;

    var sign16 = extractBits(p.hi, p.lo, 63, 48);
    var bit47 = extractBits(p.hi, p.lo, 47, 47);
    var canonical = (bit47 === 0 && sign16 === 0) || (bit47 === 1 && sign16 === 0xffff);

    var pgd = extractBits(p.hi, p.lo, 47, 39);
    var pud = extractBits(p.hi, p.lo, 38, 30);
    var pmd = extractBits(p.hi, p.lo, 29, 21);
    var pte = extractBits(p.hi, p.lo, 20, 12);
    var off4k = extractBits(p.hi, p.lo, 11, 0);
    var off2m = extractBits(p.hi, p.lo, 20, 0);
    var off1g = extractBits(p.hi, p.lo, 29, 0);

    var badge = el('canonBadge');
    badge.textContent = canonical ? (bit47 ? 'KERNEL CANONICAL' : 'USER CANONICAL') : '#GP(0) NON-CANONICAL';
    badge.style.color = canonical ? 'var(--c-pte)' : 'var(--bad)';
    el('svgSpace').textContent = !canonical ? '#GP(0) Trap!' : (bit47 ? 'Kernel Space' : 'User Space');

    var slices = [
      { bits: '[63:48] Sign (16b)', val: '0x' + sign16.toString(16).padStart(4, '0'), sub: canonical ? 'Matches bit 47 (' + bit47 + ')' : 'MISMATCH bit 47 -> #GP!', color: canonical ? 'var(--c-sign)' : 'var(--bad)' },
      { bits: '[47:39] PGD (9b)', val: pgd + ' (0x' + pgd.toString(16) + ')', sub: 'Byte offset +' + (pgd * 8) + 'B', color: 'var(--c-pgd)' },
      { bits: '[38:30] PUD (9b)', val: pud + ' (0x' + pud.toString(16) + ')', sub: psize === '1g' ? 'PS=1 (1GiB Huge Frame)' : 'Byte offset +' + (pud * 8) + 'B', color: 'var(--c-pud)' }
    ];

    if (psize === '4k') {
      slices.push({ bits: '[29:21] PMD (9b)', val: pmd + ' (0x' + pmd.toString(16) + ')', sub: 'Byte offset +' + (pmd * 8) + 'B', color: 'var(--c-pmd)' });
      slices.push({ bits: '[20:12] PTE (9b)', val: pte + ' (0x' + pte.toString(16) + ')', sub: 'Byte offset +' + (pte * 8) + 'B', color: 'var(--c-pte)' });
      slices.push({ bits: '[11:0] Offset (12b)', val: '0x' + off4k.toString(16).padStart(3, '0'), sub: off4k + ' / 4,096 B', color: 'var(--c-off)' });
    } else if (psize === '2m') {
      slices.push({ bits: '[29:21] PMD (9b)', val: pmd + ' (0x' + pmd.toString(16) + ')', sub: 'PS=1 (2MiB Huge Frame)', color: 'var(--c-pmd)' });
      slices.push({ bits: '[20:0] Huge Offset (21b)', val: '0x' + off2m.toString(16).padStart(6, '0'), sub: off2m.toLocaleString() + ' / 2,097,152 B', color: 'var(--c-off)' });
    } else {
      slices.push({ bits: '[29:0] Giant Offset (30b)', val: '0x' + off1g.toString(16).padStart(8, '0'), sub: off1g.toLocaleString() + ' / 1,073,741,824 B', color: 'var(--c-off)' });
    }

    var html = '';
    for (var i = 0; i < slices.length; i++) {
      var s = slices[i];
      html += '<div class="slice-box" style="border-color:' + s.color + '">' +
        '<div class="slice-bits" style="color:' + s.color + '">' + s.bits + '</div>' +
        '<div class="slice-val">' + s.val + '</div>' +
        '<div class="slice-sub">' + s.sub + '</div></div>';
    }
    el('sliceGrid').innerHTML = html;

    el('svgPgd').textContent = 'Idx ' + pgd;
    el('svgPud').textContent = 'Idx ' + pud;
    el('svgPmd').textContent = psize === '1g' ? 'SKIPPED' : 'Idx ' + pmd;
    el('svgPte').textContent = psize === '4k' ? 'Idx ' + pte : 'SKIPPED';
    el('subPud').textContent = psize === '1g' ? 'PS=1 -> 1GiB PFN' : 'Next Dir Ptr';
    el('subPmd').textContent = psize === '2m' ? 'PS=1 -> 2MiB PFN' : (psize === '1g' ? 'Merged in Offset' : 'Next Dir Ptr');
    el('subPte').textContent = psize === '4k' ? '4KiB PFN' : 'Merged in Offset';
    el('svgOff').textContent = psize === '4k' ? '+0x' + off4k.toString(16) : (psize === '2m' ? '21b Offset' : '30b Offset');

    el('nodePmd').style.opacity = psize === '1g' ? '0.32' : '1';
    el('linePmd').style.opacity = psize === '1g' ? '0.32' : '1';
    el('nodePte').style.opacity = psize === '4k' ? '1' : '0.32';
    el('linePte').style.opacity = psize === '4k' ? '1' : '0.32';

    var walkLevels = psize === '4k' ? 4 : (psize === '2m' ? 3 : 2);
    var reachStr = psize === '4k' ? '6.0 MiB' : (psize === '2m' ? '3.0 GiB' : '1.5 TiB');
    var ptRamStr = psize === '4k' ? '128.0 MiB' : (psize === '2m' ? '256 KiB' : '512 B');

    el('stReach').textContent = reachStr;
    el('stPtRam').textContent = ptRamStr;

    if (!canonical) {
      el('stHops').textContent = '0 (#GP Fault)';
      el('stLat').textContent = 'Trap -> SIGSEGV';
      el('explainBox').textContent = 'CPU rejects non-canonical address in silicon before consulting L1 dTLB: bits [63:48] must replicate bit 47 under LA48.';
      return;
    }

    if (tlb === 'l1') {
      el('stHops').textContent = '0 walks';
      el('stHopsSub').textContent = 'Resolved in L1 dTLB SRAM';
      el('stLat').textContent = '0.3 ns';
      el('stLatSub').textContent = 'Overlapped with L1 VIPT index';
      el('explainBox').textContent = 'L1 dTLB hit matches Virtual Page Number + 12-bit PCID/16-bit ASID in 1 cycle. Zero radix page-table reads hit DRAM.';
    } else if (tlb === 'stlb') {
      el('stHops').textContent = '0 walks';
      el('stHopsSub').textContent = 'Resolved in L2 STLB';
      el('stLat').textContent = '2.3 ns';
      el('stLatSub').textContent = '~8 cycles STLB lookup';
      el('explainBox').textContent = 'With ' + (psize === '4k' ? '4 KiB pages, 1,536 STLB entries cover only 6 MiB—random accesses over a 32 GiB heap miss constantly!' : 'HugePages, STLB reach expands 512x+ (' + reachStr + '), virtually eliminating PTW misses on large heaps.');
    } else if (tlb === 'walk') {
      var walkNs = walkLevels * 58;
      el('stHops').textContent = walkLevels + ' PTW + 1 data';
      el('stHopsSub').textContent = walkLevels + ' sequential radix dereferences';
      el('stLat').textContent = walkNs + ' ns';
      el('stLatSub').textContent = 'Cold PTW walk (+65 ns data read)';
      el('explainBox').textContent = 'On an STLB miss, the hardware Page Table Walker chases ' + walkLevels + ' levels from CR3/TTBR. Setting PS=1 on ' + (psize === '4k' ? 'PMD (switch Page Granularity above!) cuts 1 walk hop and expands TLB reach 512x.' : 'this HugePage skips lower radix levels and slashes page-table slab RAM to ' + ptRamStr + '.');
    } else {
      el('stHops').textContent = '63-Core IPI';
      el('stHopsSub').textContent = 'smp_call_function_many';
      el('stLat').textContent = '3,400 ns';
      el('stLatSub').textContent = 'Cross-core INVLPG synchronization';
      el('explainBox').textContent = 'munmap() or MADV_DONTNEED on a multi-threaded mm_struct interrupts all sibling cores holding cached TLB entries before returning to userspace.';
    }
  }

  var pbtns = el('presetBar').querySelectorAll('.pbtn');
  for (var i = 0; i < pbtns.length; i++) {
    pbtns[i].addEventListener('click', function() {
      el('vaInput').value = this.getAttribute('data-va');
      render();
    });
  }
  el('vaInput').addEventListener('input', render);
  el('pageSizeSel').addEventListener('change', render);
  el('tlbSel').addEventListener('change', render);
  render();
})();
</script>
</body>
</html>
```

---

## 4. Explicit `hugetlbfs` vs Transparent HugePages (THP) Compaction Stalls

Because a `2 MiB` PMD entry sets the `PS` (Page Size) bit, a single STLB slot maps **512x more memory** (`3.0 GiB` STLB reach across 1,536 entries vs `6.0 MiB` with `4 KiB` pages), routinely accelerating Postgres shared buffers, JVM heaps, and Redis/Dragonfly keyspaces by **12–28%**. Linux exposes two distinct mechanisms:

| Dimension | Explicit HugePages (`hugetlbfs` / `MAP_HUGETLB`) | Transparent HugePages (`THP`: `always` vs `madvise`) |
| :--- | :--- | :--- |
| **Allocation Timing** | Pre-reserved at boot (`vm.nr_hugepages`) in contiguous physical memory; **non-swappable** and immune to fragmentation. | Promoted dynamically at page-fault time or asynchronously in background by the `khugepaged` kernel thread. |
| **Application Changes** | Requires explicit `MAP_HUGETLB` or `hugetlbfs` mount configuration (`shared_buffers` in Postgres, `-XX:+UseLargePages`). | Zero code changes (`always`), or targeted opt-in on arena slabs via `madvise(ptr, sz, MADV_HUGEPAGE)` (`madvise` mode). |
| **Latency Failure Mode** | Fails deterministically with `ENOMEM` if pre-reserved pool is exhausted; zero runtime compaction jitter. | Under **`enabled=always` + `defrag=always`**, a minor page fault on a fragmented host triggers **synchronous direct memory compaction** (`__alloc_pages_direct_compact`), freezing threads for `15–200 ms`! |

> [!IMPORTANT] The 2027 Production THP Standard (`madvise` + `defer+madvise`)
> Never blindly disable THP completely (`never`), nor leave `enabled=always` + `defrag=always` on latency-critical databases! Set:
> - `/sys/kernel/mm/transparent_hugepage/enabled` $\to$ **`madvise`**
> - `/sys/kernel/mm/transparent_hugepage/defrag` $\to$ **`defer+madvise`**
>
> Modern runtimes (`jemalloc` `metadata_thp:auto`, Go runtime scavenger, JVM ZGC/G1GC) explicitly tag large long-lived arenas with `MADV_HUGEPAGE`, gaining the full `512x` TLB reach boost while keeping ephemeral small allocations free of synchronous compaction stalls and RSS bloat.

---

## 5. Page Cache Folios & The `vm.dirty_ratio` Writeback Cliff

When an application calls buffered `write(fd, buf, len)` without `O_DIRECT` or `O_SYNC`, the syscall copies user bytes into kernel **Page Cache folios** (`struct folio`, introduced across Linux 5.16–6.x to manage compound multi-page power-of-two memory chunks without legacy `struct page` head/tail confusion), marks the folio `PG_dirty`, and returns in `~2 us`—long before anything touches NVMe NAND!

Two kernel thresholds govern when dirty RAM flushes to block storage:

1. **`vm.dirty_background_ratio` (Default `10%`) / `vm.dirty_background_bytes`**: Once dirty page-cache folios exceed this mark, background kernel `wb_workfn` (`flush-*`) threads wake asynchronously to write dirty pages to NVMe while `write()` syscalls remain fast.
2. **`vm.dirty_ratio` (Default `20%`) / `vm.dirty_bytes`**: The **hard synchronous cliff**. If writers dirty RAM faster than NVMe flushes it, every application thread calling `write()` is hijacked inside **`balance_dirty_pages()`** and put to sleep synchronously until storage catches up!

### Why Percentage Defaults Are Catastrophic on 512 GiB Hosts

On a `512 GiB` RAM database/Kafka host, the Linux defaults (`10%` / `20%`) allow **51.2 GiB** of dirty RAM to accumulate silently before background flushers even wake up, and up to **102.4 GiB** before hitting `dirty_ratio`! When background writeback finally dumps a 60 GiB burst onto NVMe queues, read I/O (`r_await`) starves behind multi-gigabyte write storms for **8–25 seconds**.

Always replace percentage ratios with explicit **byte ceilings** matched to NVMe sustained write bandwidth (e.g., flushing smoothly every `250–500 ms`):

```ini
# /etc/sysctl.d/90-vm-writeback.conf (Tuned for 256GiB-1TiB RAM + PCIe Gen4/Gen5 NVMe)
vm.dirty_background_bytes = 536870912    # 512 MiB: start smooth async writeback early
vm.dirty_bytes = 2147483648              # 2 GiB: cap worst-case synchronous stall backlog
vm.swappiness = 10                       # Prefer reclaiming clean page cache over anon swap
```

---

## 6. Userspace Allocators: `ptmalloc2` vs `jemalloc`, `mimalloc` & `tcmalloc`

Calling `brk()` or `mmap()` on every 64-byte object allocation would bankrupt CPU performance. Userspace allocators sit in Ring 3 and sub-allocate OS virtual pages—but their internal layout dictates whether long-running Rust, C++, Python, or CGO services stay compact or leak tens of gigabytes of **unreclaimable RSS fragmentation**:

| Allocator | Core Architecture | Strengths | Classic Production Pitfall |
| :--- | :--- | :--- | :--- |
| **`glibc ptmalloc2`** | Per-thread arenas (`8 * cores` on 64-bit) with unsorted/fast/small/large free bins; top chunk grows via `brk`/`mmap`. | Zero external dependency; fast single-object free. | **Catastrophic RSS bloat** in multi-threaded Tokio/Python/C++ workloads: one surviving 32-byte object at the top of an arena pins megabytes beneath it (`MALLOC_ARENA_MAX=2` trades RSS for lock contention). |
| **`jemalloc`** | Logarithmically spaced size-class slabs (`8B`, `16B`... `14KiB`), per-thread **`tcache`**, and time-decayed dirty/muzzy page purging. | Industry standard for Redis, RocksDB, TiKV, Envoy, PyTorch; deterministic low fragmentation + built-in heap profiling (`prof:true`). | Uses **`MADV_FREE`** on Linux when configured lazily—pages remain counted in RSS until host memory pressure hits (confusing K8s cgroup OOM monitors unless `muzzy_decay_ms:0` forces `MADV_DONTNEED`). |
| **`mimalloc`** | **Free-list sharding per `64 KiB` segment page** (separate local free list vs cross-thread concurrent `xthread_free` list). | Exceptional cache locality and zero central blowup when Thread A allocates and Thread B frees (producer-consumer queues). | Slightly higher baseline virtual address reservation (`VMSIZE`—harmless on 64-bit Linux). |
| **`tcmalloc` (Google)** | Per-CPU caches (`restartable sequences` `rseq` in Ring 3, zero atomic instructions!) + TransferCache + PageHeap. | Lowest possible fast-path CPU cycle count (`~3–5 ns` per `malloc`/`free`) via Linux `rseq` per-CPU slabs. | Requires tuning background release rate (`ReleaseMemoryToSystem`) so idle per-CPU caches return pages under bursty traffic. |

### Production Rust / C `jemalloc` Configuration Against K8s RSS Bloat

```rust
// Cargo.toml: tikv-jemallocator = { version = "0.6", features = ["stats", "profiling"] }
use tikv_jemallocator::Jemalloc;

#[global_allocator]
static GLOBAL: Jemalloc = Jemalloc;

// Force deterministic MADV_DONTNEED purging every 5s (muzzy_decay_ms:0 prevents MADV_FREE RSS mirages!)
// and enable background purge threads so worker threads never pay munmap/madvise TLB shootdowns inline:
#[allow(non_upper_case_globals)]
#[export_name = "_rjem_malloc_conf"]
pub static malloc_conf: &[u8] =
    b"background_thread:true,dirty_decay_ms:5000,muzzy_decay_ms:0,metadata_thp:auto\0";
```

---

## 7. Linux OOM Killer Scoring Math & Failure Postmortem

When physical RAM + swap inside either the host or a container's cgroup v2 (`memory.max`) cannot satisfy a page allocation even after direct reclaim, `out_of_memory()` (`mm/oom_kill.c`) evaluates `oom_badness()` across eligible tasks to pick a victim for `SIGKILL`:

$$S(p) = \operatorname{clamp}_{[0, 1000]}\!\left(\left\lfloor 1000 \times \frac{\text{RSS}(p) + \text{SwapEnts}(p) + \frac{\text{PageTableBytes}(p)}{4096}}{\text{TotalAllowedPages}} \right\rfloor + \text{oom\_score\_adj}(p)\right)$$

- **`oom_score_adj` $\in [-1000, +1000]$**: Shifts the task's memory-proportional score directly in tenths of a percent! Setting `oom_score_adj = -1000` (`OOM_SCORE_ADJ_MIN`, used by `kubelet` and `sshd`) renders the process **completely immune** to OOM selection; Kubernetes `Burstable` pods compute `oom_score_adj` dynamically as $\max(2, 1000 - 10 \times \text{MemReqPct})$, whereas `Guaranteed` pods (`requests == limits`) receive `-997`.
- **Page-Table Accounting Trap**: Notice $\text{PageTableBytes}(p)$ in the numerator! Forking 500 worker processes sharing a `100 GiB` read-only mmap with `4 KiB` PTEs creates $500 \times 200\text{ MiB} = \mathbf{100\text{ GiB}}$ of duplicated kernel page-table slabs unless backed by `2 MiB` HugePages or Linux `CONFIG_PT_RECLAIM`.

### Failure Postmortem: The `MADV_FREE` Kubernetes OOMKill Mirage

- **Incident**: A Rust Tokio gRPC fleet running on swapless Kubernetes nodes (`memory.max = 16 GiB`) suffered daily cgroup `OOMKilled` (`exit code 137`) crashes right after traffic spikes subsided, even though Prometheus Rust heap metrics showed only `4.2 GiB` of live objects!
- **Root Cause**: The allocator freed `11 GiB` of temporary spike buffers using Linux `madvise(MADV_FREE)`. `MADV_FREE` clears dirty bits so the kernel *can* reclaim pages lazily without swap I/O—**only when global host RAM is scarce**! When the *host node* still had `90 GiB` of free RAM, the kernel never reclaimed the `MADV_FREE` pages, leaving them counted inside the pod's `memory.current` anonymous RSS. The next `2 GiB` request burst breached the pod's `16 GiB` cgroup `memory.max` before lazy `MADV_FREE` scavenging caught up across all arenas.
- **Remediation**: Configured `muzzy_decay_ms:0` (`MADV_DONTNEED`), which immediately zeroes PTEs and decrements cgroup `anon` RSS within the `5,000 ms` background decay window, eliminating 100% of false-positive OOMKills.
