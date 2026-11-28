# Concurrent Garbage Collection: Go Tricolor Hybrid Barrier, Green Tea GC & JVM Generational ZGC

## 1. The Concurrent GC Trilemma & Tricolor Marking Invariants

Every managed runtime trades off three coupled quantities—**Application Throughput**, **Worst-Case Pause Latency**, and **Heap Memory Headroom**:

$$\text{GC CPU Fraction} \propto \frac{R_{\text{alloc}} \cdot c_{\text{scan}}(H_{\text{ptr}})}{H_{\text{goal}} - H_{\text{live}}}$$

Where $R_{\text{alloc}}$ is the mutator allocation rate ($\text{GB/s}$), $c_{\text{scan}}(H_{\text{ptr}})$ is the pointer-scan cost over live pointer-bearing bytes $H_{\text{ptr}}$, and $H_{\text{goal}} - H_{\text{live}}$ is the allocation runway available before the collector must finish its mark cycle.

### Dijkstra's Tricolor Abstraction
Concurrent collectors partition heap and root objects into three conceptual sets while application threads (**mutators**) continue mutating pointers simultaneously:
- **White**: Unvisited objects; any object remaining White when marking finishes is swept as garbage.
- **Grey**: Discovered reachable objects whose outgoing pointer fields have *not yet* been scanned.
- **Black**: Reachable objects whose outgoing pointers have all been scanned (holding zero direct references to White objects at scan time).

### Wilson's Dual Condition for the "Lost White Object" Bug
A concurrent mutator can trick the collector into freeing a live object (catastrophic Use-After-Free corruption) **if and only if two mutations occur in the same mark cycle**:
1. **Black-to-White Insertion**: A mutator writes a pointer to a **White** object $W$ into an already-scanned **Black** object $B$ (`B.next = W`).
2. **Grey-to-White Deletion**: A mutator overwrites or drops the last remaining path from any **Grey** object $G$ to $W$ (`G.next = nil`) before the GC worker scans $G$.

| Write-Barrier Strategy | Invariant Enforced | Mutator Hook Pseudocode | Trade-Off |
| :--- | :--- | :--- | :--- |
| **Dijkstra Insertion Barrier** | **Strong Tricolor**: Black may *never* point to White. | `shade(newPtr); *slot = newPtr` | Conservative; if omitted on CPU registers/stacks for speed, requires an **STW stack re-scan** ($10\text{--}50\text{ ms}$ with 100K goroutines!). |
| **Yuasa Deletion Barrier (SATB)** | **Weak Tricolor**: Any White pointed to by Black stays protected via a Grey path. | `shade(*slot); *slot = newPtr` | Preserves Snapshot-At-The-Beginning (`SATB`); zero STW stack re-scan if stacks start Black, but retains "floating garbage" for one extra cycle. |
| **Go Hybrid Write Barrier (Go 1.8+)** | Combines Yuasa deletion + stack-aware Dijkstra insertion. | `shade(*slot); if stackIsGrey { shade(newPtr) }; *slot = newPtr` | **Zero barrier on stack writes AND zero STW stack re-scan**, shrinking Go STW pauses to **$80\text{--}250\text{ }\mu\text{s}$**! |

> [!IMPORTANT]
> **How Go Keeps Stack Writes $100\%$ Barrier-Free**: Putting a write barrier on every local variable assignment (`x := &Obj{}`) would cripple CPU throughput. Go activates the Hybrid Write Barrier **only on heap pointer writes**, scans each goroutine stack once (atomically shading it **Black**), and buffers barrier pointers inside a per-`P` 512-entry **`wbBuf`** cache before flushing to global GC worklists.

---

## 2. Go GC Pacer Math (`GOGC`, `GOMEMLIMIT` & Mutator Assists)

Go's GC pacer schedules background marking (targeting $25\%$ of `GOMAXPROCS` CPU) so marking finishes right as total heap reaches $H_{\text{goal}}$:

$$H_{\text{goal}} = \min\left(\text{GOMEMLIMIT} - H_{\text{non-heap}},\; H_{\text{marked}} \cdot \left(1 + \frac{\text{GOGC}}{100}\right)\right)$$

When mutators allocate faster than background GC workers can scan, Go enforces hard backpressure via **Mutator Assists**: any goroutine allocating $M$ bytes while the GC is behind schedule is hijacked inline to scan $A_{\text{ratio}} \cdot M$ bytes of Grey heap work before `mallocgc` returns:

$$A_{\text{ratio}} = \frac{W_{\text{scan, expected}} - W_{\text{scan, done}}}{H_{\text{assist-ceiling}} - H_{\text{current}}}$$

> [!WARNING]
> **The `GOMEMLIMIT` Thrashing Death Spiral**: Setting `GOGC=off` and `GOMEMLIMIT=28GiB` inside a `32GiB` Kubernetes pod works brilliantly when live heap $H_{\text{live}} \le 18\text{ GiB}$. However, if a traffic surge pushes live retained pointers to $27.2\text{ GiB}$, the runway $H_{\text{goal}} - H_{\text{live}}$ shrinks to $800\text{ MiB}$ ($<3\%$ headroom). GC cycles fire back-to-back continuously; Go caps assist + GC CPU at ~50% (soft limit) to avoid total livelock, causing heap to breach `GOMEMLIMIT` and trigger a Linux cgroup `OOMKilled` (`exit 137`)! Always alert when `gc/heap/live:bytes / GOMEMLIMIT > 0.80`.

---

## 3. Go 1.24+ SwissTables & Go 1.25+ Green Tea Locality GC

### Go 1.24+ SwissTables (`internal/runtime/maps`)
Prior to Go 1.24, `map[K]V` used 8-entry buckets linked to heap-allocated overflow buckets—creating pointer-chasing stalls and extra GC scan edges. Go 1.24+ replaces this with **SwissTables**:
- Keys/values are grouped into flat **8-slot groups** preceded by a single `uint64` **control word (`ctrl`)** storing eight 1-byte metadata tags (`1` sentinel bit for `Empty`/`Deleted`/`Full` + `7-bit` `h2` hash fingerprint).
- Lookups broadcast the target `h2` byte across all 8 lanes in **one SWAR/SIMD register operation**, eliminating $98\%+$ of key comparisons and removing overflow pointer chains.

### Go 1.25+ Green Tea GC: From Object Flood-Fill to Span-Page SIMD Sweeps
Classic tracing GCs push *individual objects* onto LIFO/FIFO work queues. Because adjacent pointers in a graph rarely live on the same cache line, GC workers spend **$>35\%$ of execution cycles stalled on L3/DRAM misses** (`~85 ns` per object).

**Green Tea GC** inverts the queueing primitive for small objects (`8 B` to `512 B`):
1. Instead of queueing individual object addresses, `shade(ptr)` sets a **`seen` bit** in the metadata bitmap of the object's enclosing **`8 KiB` `mspan` page** and enqueues the **span** once onto the worklist (if not already queued).
2. While the span sits in the FIFO queue, dozens of other pointers into that *same* `8 KiB` page set additional `seen` bits—**coalescing spatial locality** before the span is popped!
3. When a GC worker pops the span, it computes `toScan = seen &^ scanned` and sweeps all marked objects **sequentially in ascending physical memory order**, leveraging L1/L2 hardware prefetchers and AVX-512/NEON vector instructions to cut GC CPU by **$10\%\text{--}40\%$**.

---

## 4. JVM Generational ZGC: 64-Bit Colored Pointers & Self-Healing Load Barriers

Unlike Go's **non-moving** mark-sweep allocator (which relies on size-class `mspan` segregated lists to bound fragmentation without relocating objects), JVM's **Generational ZGC (`-XX:+UseZGC` default generational in JDK 23/25)** concurrently **evacuates and compacts** regions across multi-terabyte heaps while keeping STW pauses **$< 250\text{ }\mu\text{s}$**.

How can Thread A compact and move `Object X` from `0x1040` to `0x9800` while Thread B simultaneously reads `obj.field` without stopping Thread B?
1. **64-Bit Colored Pointers**: ZGC reserves upper/low-shifted metadata bits inside every 64-bit heap reference (`46 bits` for up to $64\text{ TB}$ virtual address space + `12+` GC color bits encoding `MarkedYoung`, `MarkedOld`, `Remapped`, `Remembered`).
2. **Load Barrier Fast Path ($0.5\text{ ns}$)**: Every heap reference load (`r = holder.ref`) executes a tiny JIT-inlined shift/mask check (`shr` + `jc slow_path`). If the pointer's color bits match the current "Good Color" mask, execution falls straight through with zero memory overhead!
3. **Slow-Path Forwarding & Atomic Self-Healing**: If `holder.ref` still points to an old region being relocated (`Bad Color`), the mutator enters the slow path:
   - Looks up `0x1040` in the off-heap **Forwarding Table** (or copies `Object X` to `0x9800` itself and installs the forwarding entry via `CAS` if it arrived first).
   - Re-colors the pointer to `0x9800 | GOOD_REMAPPED_COLOR`.
   - **Self-Heals the Heap Slot**: Atomically `CAS`-overwrites `holder.ref` in place with the healed colored pointer—guaranteeing **every subsequent read by any thread takes the 1-instruction fast path**!

---

## 5. Interactive Tricolor Write-Barrier & ZGC Colored-Pointer Simulator

Use Tab 1 to trigger or prevent a **concurrent Lost-Object Use-After-Free bug** under Go's write barriers, Tab 2 to step through **ZGC's 64-bit Colored-Pointer Self-Healing Load Barrier**, and Tab 3 to model **`GOMEMLIMIT` + Green Tea GC CPU math**.

```html preview title="Tricolor Hybrid Write-Barrier, Green Tea Span Scan & ZGC Colored-Pointer Stepper"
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
  .tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .tab {
    padding: 6px 11px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--muted);
    font-weight: 600;
    font-size: 12px;
    cursor: pointer;
  }
  .tab.active { background: var(--accent); border-color: var(--accent); color: #fff; }
  .bar {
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
  select, button {
    background: var(--panel-alt);
    color: var(--ink);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 5px 9px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }
  button.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
  .card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 12px;
    margin-bottom: 10px;
  }
  .svg-box { width: 100%; max-height: 210px; display: block; }
  .bits {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(115px, 1fr));
    gap: 6px;
    margin: 10px 0;
    font-family: ui-monospace, SFMono-Regular, monospace;
    font-size: 11.5px;
  }
  .bit-seg {
    padding: 8px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--panel-alt);
    text-align: center;
  }
  .bit-seg strong { display: block; font-size: 12.5px; margin-top: 3px; }
  .bit-seg.bad { border-color: var(--bad); color: var(--bad); }
  .bit-seg.good { border-color: var(--ok); color: var(--ok); }
  .note {
    padding: 9px 12px;
    border-radius: 6px;
    border-left: 3px solid var(--accent);
    background: var(--panel);
    font-size: 12.5px;
  }
  .note.bad { border-left-color: var(--bad); }
  .note.ok { border-left-color: var(--ok); }
  .sliders {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 10px;
  }
  .sliders label {
    display: flex;
    justify-content: space-between;
    font-size: 11.5px;
    color: var(--muted);
    margin-bottom: 4px;
    font-variant-numeric: tabular-nums;
  }
  .sliders input[type="range"] { width: 100%; accent-color: var(--accent); }
  .kpi-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
    gap: 8px;
    margin-top: 12px;
  }
  .kpi {
    background: var(--panel-alt);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 9px 10px;
    font-variant-numeric: tabular-nums;
  }
  .kpi span { display: block; font-size: 11px; color: var(--muted); }
  .kpi strong { font-size: 15px; }
  .hidden { display: none; }
</style>
</head>
<body>
<div class="wrap">
  <div class="tabs">
    <button class="tab active" id="t1" type="button">1. Go Tricolor Hybrid Write Barrier</button>
    <button class="tab" id="t2" type="button">2. JVM GenZGC Colored Pointer &amp; Self-Heal</button>
    <button class="tab" id="t3" type="button">3. Go Pacer (GOMEMLIMIT) &amp; Green Tea Calculator</button>
  </div>

  <div id="p1">
    <div class="bar">
      <label>Barrier Mode:
        <select id="wbMode">
          <option value="HYBRID">Go Hybrid Barrier (Yuasa Deletion + Stack-Aware Dijkstra)</option>
          <option value="NONE">Broken: No Write Barrier (Lost White Object Bug!)</option>
        </select>
      </label>
      <button class="primary" id="wbStep" type="button">Step Mark Cycle &rarr;</button>
      <button id="wbReset" type="button">Reset</button>
      <span id="wbStepLbl" style="color:var(--muted);font-size:12px;margin-left:auto;"></span>
    </div>
    <div class="card">
      <svg class="svg-box" viewBox="0 0 680 185" id="triSvg"></svg>
    </div>
    <div class="note" id="wbNote"></div>
  </div>

  <div id="p2" class="hidden">
    <div class="bar">
      <button class="primary" id="zgcStep" type="button">Advance ZGC Lifecycle &rarr;</button>
      <button id="zgcReset" type="button">Reset</button>
      <span id="zgcStepLbl" style="color:var(--muted);font-size:12px;margin-left:auto;"></span>
    </div>
    <div class="card">
      <div style="font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;">64-Bit ZGC Colored Reference Inside <code>holder.orderRef</code></div>
      <div class="bits" id="zgcBits"></div>
      <div id="zgcTables" style="font-family:ui-monospace,monospace;font-size:12px;padding-top:6px;border-top:1px solid var(--border);"></div>
    </div>
    <div class="note" id="zgcNote"></div>
  </div>

  <div id="p3" class="hidden">
    <div class="card">
      <div class="sliders">
        <div>
          <label><span>Live Heap (H_live)</span><strong id="vLive">14.0 GiB</strong></label>
          <input type="range" id="rLive" min="2" max="30" value="14" />
        </div>
        <div>
          <label><span>GOMEMLIMIT</span><strong id="vLim">24.0 GiB</strong></label>
          <input type="range" id="rLim" min="10" max="32" value="24" />
        </div>
        <div>
          <label><span>GOGC (%)</span><strong id="vGogc">100%</strong></label>
          <input type="range" id="rGogc" min="20" max="250" value="100" />
        </div>
        <div>
          <label><span>Pointer-Bearing %</span><strong id="vPtr">65%</strong></label>
          <input type="range" id="rPtr" min="0" max="100" value="65" />
        </div>
      </div>
      <div class="kpi-row" id="pacerKpis"></div>
    </div>
    <div class="note" id="pacerNote"></div>
  </div>
</div>

<script>
(function() {
  var tabs = [document.getElementById('t1'), document.getElementById('t2'), document.getElementById('t3')];
  var panes = [document.getElementById('p1'), document.getElementById('p2'), document.getElementById('p3')];
  tabs.forEach(function(btn, i) {
    btn.addEventListener('click', function() {
      tabs.forEach(function(b, j) { b.classList.toggle('active', i === j); panes[j].classList.toggle('hidden', i !== j); });
    });
  });

  var wbMode = document.getElementById('wbMode');
  var wbIdx = 0;

  function getWbStates(mode) {
    if (mode === 'NONE') {
      return [
        { a: 'BLACK', b: 'GREY', c: 'WHITE', ab: true, bc: true, ac: false, swept: false, cls: '', txt: 'Phase 1 (Concurrent Mark Mid-Flight): Root Stack scanned Object A (BLACK). Object B is GREY (queued), pointing to unvisited Object C (WHITE).' },
        { a: 'BLACK', b: 'GREY', c: 'WHITE', ab: true, bc: false, ac: true, swept: false, cls: '', txt: 'Phase 2 (Mutator Rewires Without Barrier!): Mutator executes A.next = C (Black->White!) and B.next = nil (destroys Grey->White path!). With no write barrier, C stays WHITE.' },
        { a: 'BLACK', b: 'BLACK', c: 'SWEPT', ab: true, bc: false, ac: true, swept: true, cls: 'bad', txt: 'Phase 3 (CATASTROPHIC USE-AFTER-FREE!): GC scans B (sees nil, turns B BLACK), mark queue empties, and Sweep frees WHITE Object C while live BLACK Object A still points to C!' }
      ];
    }
    return [
      { a: 'BLACK', b: 'GREY', c: 'WHITE', ab: true, bc: true, ac: false, swept: false, cls: '', txt: 'Phase 1 (Concurrent Mark Mid-Flight): Stack is already scanned BLACK. Heap Object A is BLACK; Object B is GREY pointing to WHITE Object C.' },
      { a: 'BLACK', b: 'GREY', c: 'GREY', ab: true, bc: false, ac: true, swept: false, cls: 'ok', txt: 'Phase 2 (Go Hybrid Barrier Fires on B.next = nil): Overwriting B.next triggers Yuasa deletion shade(*slot) -> immediately shades C GREY inside P.wbBuf before link is dropped!' },
      { a: 'BLACK', b: 'BLACK', c: 'BLACK', ab: true, bc: false, ac: true, swept: false, cls: 'ok', txt: 'Phase 3 (Safe Sweep, Zero STW Stack Rescan!): GC drains C from wbBuf and marks C BLACK. All 3 reachable objects survive with <150 us STW mark termination.' }
    ];
  }

  function colorFill(st) {
    if (st === 'BLACK') return { fill: '#1e293b', stroke: '#94a3b8', text: '#f8fafc', lbl: 'BLACK (Scanned)' };
    if (st === 'GREY')  return { fill: '#cbd5e1', stroke: '#2563eb', text: '#0f172a', lbl: 'GREY (Queued)' };
    if (st === 'SWEPT') return { fill: '#fee2e2', stroke: '#dc2626', text: '#991b1b', lbl: 'FREED (DANGLING!)' };
    return { fill: '#ffffff', stroke: '#64748b', text: '#0f172a', lbl: 'WHITE (Unvisited)' };
  }

  function renderWb() {
    var list = getWbStates(wbMode.value);
    var s = list[wbIdx % list.length];
    document.getElementById('wbStepLbl').textContent = 'Step ' + ((wbIdx % list.length) + 1) + ' / ' + list.length;
    var ca = colorFill(s.a), cb = colorFill(s.b), cc = colorFill(s.c);
    var svg = '<defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b"/></marker>' +
      '<marker id="arrRed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626"/></marker></defs>';

    svg += '<rect x="18" y="62" width="105" height="56" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>' +
      '<text x="70" y="87" text-anchor="middle" fill="#f8fafc" font-size="12" font-weight="700">Goroutine</text>' +
      '<text x="70" y="104" text-anchor="middle" fill="#38bdf8" font-size="10">Stack (BLACK)</text>' +
      '<line x1="123" y1="90" x2="188" y2="90" stroke="#64748b" stroke-width="2" marker-end="url(#arr)"/>';

    if (s.ab) svg += '<line x1="305" y1="74" x2="385" y2="52" stroke="#64748b" stroke-width="2" marker-end="url(#arr)"/>';
    if (s.bc) svg += '<line x1="495" y1="52" x2="548" y2="92" stroke="#64748b" stroke-width="2" marker-end="url(#arr)"/>';
    if (s.ac) {
      var col = s.swept ? '#dc2626' : '#2563eb';
      var mk = s.swept ? 'url(#arrRed)' : 'url(#arr)';
      svg += '<path d="M 295 112 Q 420 168 548 118" fill="none" stroke="' + col + '" stroke-width="2.5" stroke-dasharray="' + (s.swept ? '5,4' : 'none') + '" marker-end="' + mk + '"/>' +
        '<text x="422" y="164" text-anchor="middle" fill="' + col + '" font-size="11" font-weight="700">' + (s.swept ? 'A.next -> DANGLING PTR!' : 'A.next = C') + '</text>';
    }

    function drawNode(x, y, name, c) {
      return '<rect x="' + x + '" y="' + y + '" width="112" height="54" rx="8" fill="' + c.fill + '" stroke="' + c.stroke + '" stroke-width="2.5"/>' +
        '<text x="' + (x + 56) + '" y="' + (y + 23) + '" text-anchor="middle" fill="' + c.text + '" font-size="12" font-weight="700">' + name + '</text>' +
        '<text x="' + (x + 56) + '" y="' + (y + 41) + '" text-anchor="middle" fill="' + c.text + '" font-size="10">' + c.lbl + '</text>';
    }
    svg += drawNode(192, 63, 'Object A', ca);
    svg += drawNode(388, 18, 'Object B', cb);
    svg += drawNode(550, 76, 'Object C', cc);

    document.getElementById('triSvg').innerHTML = svg;
    var note = document.getElementById('wbNote');
    note.className = 'note' + (s.cls ? ' ' + s.cls : '');
    note.textContent = s.txt;
  }

  document.getElementById('wbStep').addEventListener('click', function() { wbIdx++; renderWb(); });
  document.getElementById('wbReset').addEventListener('click', function() { wbIdx = 0; renderWb(); });
  wbMode.addEventListener('change', function() { wbIdx = 0; renderWb(); });

  var zgcIdx = 0;
  var zgcStates = [
    {
      step: '1 / 4 — Steady State (Before Evacuation)',
      addr: '0x000000104080',
      remapped: '1 (GOOD)',
      marked: '0',
      good: true,
      fwd: 'Forwarding Table: (empty — Region 0x10 live in place)',
      slot: 'Heap Slot [holder+0x10] = 0x0001_0000_0010_4080 | Fast-Path Check: 1 cycle (0 slow-path calls)',
      cls: 'ok',
      txt: 'Pointer carries GOOD Remapped color bit. Mutator JIT load barrier executes a single register shift + branch-not-taken (~0.5 ns).'
    },
    {
      step: '2 / 4 — GC Relocates Region 0x10 -> 0x98 Concurrently',
      addr: '0x000000104080 (OLD!)',
      remapped: '0 (BAD COLOR!)',
      marked: '1 (MarkedY)',
      good: false,
      fwd: 'Forwarding Table: [0x104080 -> 0x980200] (GC flipped global Good-Color mask!)',
      slot: 'Heap Slot [holder+0x10] still holds un-remapped reference to 0x104080',
      cls: '',
      txt: 'ZGC concurrently copied live objects from Region 0x10 to Region 0x98 without scanning all incoming heap references up front!'
    },
    {
      step: '3 / 4 — First Mutator Read Traps & Self-Heals via CAS',
      addr: '0x000000980200 (NEW)',
      remapped: '1 (HEALED!)',
      marked: '0',
      good: true,
      fwd: 'Forwarding Lookup HIT: 0x104080 -> 0x980200 | Atomic CAS([holder+0x10], oldPtr, healedPtr) SUCCEEDED!',
      slot: 'Heap Slot [holder+0x10] atomically self-healed in place to 0x0001_0000_0098_0200!',
      cls: 'ok',
      txt: 'Thread 1 dereferenced holder.orderRef, caught the Bad-Color branch, looked up 0x980200 in the Forwarding Table, and atomically CAS-healed holder.orderRef!'
    },
    {
      step: '4 / 4 — All Subsequent Reads Hit 0.5ns Fast Path',
      addr: '0x000000980200',
      remapped: '1 (GOOD)',
      marked: '0',
      good: true,
      fwd: 'Forwarding Table eligible for reclamation once mark/remap completes',
      slot: 'Threads 2..64 read [holder+0x10] -> GOOD COLOR -> 0 slow-path stalls!',
      cls: 'ok',
      txt: 'Because Thread 1 healed the pointer slot in memory, every subsequent mutator thread takes the 1-instruction fast path—keeping max STW pauses <250 us even on 4 TB heaps!'
    }
  ];

  function renderZgc() {
    var s = zgcStates[zgcIdx % zgcStates.length];
    document.getElementById('zgcStepLbl').textContent = s.step;
    var cls = s.good ? 'good' : 'bad';
    document.getElementById('zgcBits').innerHTML =
      '<div class="bit-seg"><span>Bits [63:46]</span><strong>GC Color Mask</strong></div>' +
      '<div class="bit-seg ' + cls + '"><span>Remapped Bit</span><strong>' + s.remapped + '</strong></div>' +
      '<div class="bit-seg"><span>Marked Bit</span><strong>' + s.marked + '</strong></div>' +
      '<div class="bit-seg ' + cls + '"><span>46-Bit Virtual Addr</span><strong>' + s.addr + '</strong></div>';
    document.getElementById('zgcTables').innerHTML = '<div>' + s.fwd + '</div><div style="margin-top:4px;color:var(--muted);">' + s.slot + '</div>';
    var n = document.getElementById('zgcNote');
    n.className = 'note' + (s.cls ? ' ' + s.cls : '');
    n.textContent = s.txt;
  }

  document.getElementById('zgcStep').addEventListener('click', function() { zgcIdx++; renderZgc(); });
  document.getElementById('zgcReset').addEventListener('click', function() { zgcIdx = 0; renderZgc(); });

  var rLive = document.getElementById('rLive');
  var rLim = document.getElementById('rLim');
  var rGogc = document.getElementById('rGogc');
  var rPtr = document.getElementById('rPtr');

  function renderPacer() {
    var live = Number(rLive.value);
    var lim = Number(rLim.value);
    var gogc = Number(rGogc.value);
    var ptrPct = Number(rPtr.value);
    document.getElementById('vLive').textContent = live.toFixed(1) + ' GiB';
    document.getElementById('vLim').textContent = lim.toFixed(1) + ' GiB';
    document.getElementById('vGogc').textContent = gogc + '%';
    document.getElementById('vPtr').textContent = ptrPct + '%';

    var nonHeap = 0.8;
    var rawGoal = live * (1 + gogc / 100);
    var capGoal = Math.max(live * 1.03, lim - nonHeap);
    var effGoal = Math.min(rawGoal, capGoal);
    var runway = Math.max(0.1, effGoal - live);
    var effGogc = Math.max(3, Math.round(((effGoal / live) - 1) * 100));

    var classicCpu = Math.min(55, ((live * (ptrPct / 100) * 1.8) / runway) * 4.2);
    var greenTeaCpu = classicCpu * (ptrPct > 15 ? 0.68 : 0.90);
    var thrash = live >= (lim - nonHeap) * 0.88;

    document.getElementById('pacerKpis').innerHTML =
      '<div class="kpi"><span>Effective Heap Goal</span><strong>' + effGoal.toFixed(2) + ' GiB</strong></div>' +
      '<div class="kpi"><span>Compressed GOGC</span><strong>' + effGogc + '%</strong></div>' +
      '<div class="kpi"><span>Classic Mark GC CPU</span><strong>' + classicCpu.toFixed(1) + '%</strong></div>' +
      '<div class="kpi"><span>Green Tea Span GC CPU</span><strong style="color:var(--ok)">' + greenTeaCpu.toFixed(1) + '%</strong></div>';

    var pn = document.getElementById('pacerNote');
    if (thrash) {
      pn.className = 'note bad';
      pn.innerHTML = '<strong>DANGER — GOMEMLIMIT Death Spiral:</strong> Live heap (<strong>' + live.toFixed(1) + ' GiB</strong>) exceeds 88% of usable GOMEMLIMIT! Allocation runway collapsed to <strong>' + runway.toFixed(2) + ' GiB</strong>, pinning mutators in synchronous GC Assist stalls and risking container OOMKill.';
    } else if (ptrPct <= 15) {
      pn.className = 'note ok';
      pn.innerHTML = '<strong>Optimal noscan Value Layout:</strong> With only <strong>' + ptrPct + '%</strong> pointer-bearing heap bytes, Go allocates ~' + (100 - ptrPct) + '% of RAM in <code>noscan</code> spans—slashing GC CPU to <strong>' + greenTeaCpu.toFixed(1) + '%</strong>.';
    } else {
      pn.className = 'note';
      pn.innerHTML = '<strong>Pacer Equilibrium:</strong> Runway is <strong>' + runway.toFixed(2) + ' GiB</strong>. Go 1.25+ Green Tea span-bitmap coalescing cuts pointer-scan CPU from <strong>' + classicCpu.toFixed(1) + '%</strong> down to <strong>' + greenTeaCpu.toFixed(1) + '%</strong> via sequential 8 KiB page sweeps.';
    }
  }

  [rLive, rLim, rGogc, rPtr].forEach(function(el) { el.addEventListener('input', renderPacer); });

  renderWb();
  renderZgc();
  renderPacer();
})();
</script>
</body>
</html>
```

---

## 6. Eliminating GC Scan Work in Go: Zero-Pointer Arena + SwissTable Index

When caching tens of millions of variable-length records in Go, storing `map[string]*Session` creates $2\times N$ heap pointers—forcing the GC to chase every bucket entry on every cycle. Packing payloads into flat `[]byte` slabs and indexing them via scalar `uint64` SwissTable entries drops pointer count to **zero**:

```go
package slabcache

import (
	"encoding/binary"
	"hash/maphash"
)

// Zero-pointer cache shard: Go's GC sees one []byte backing array ('noscan')
// and one scalar map[uint64]uint64 SwissTable ('noscan' key & value groups!).
type ZeroScanShard struct {
	seed  maphash.Seed
	index map[uint64]uint64 // keyHash -> packed (offset << 24) | length
	arena []byte            // Contiguous flat byte slab (0 pointers!)
}

func NewZeroScanShard(expectedItems, arenaBytes int) *ZeroScanShard {
	return &ZeroScanShard{
		seed:  maphash.MakeSeed(),
		index: make(map[uint64]uint64, expectedItems),
		arena: make([]byte, 0, arenaBytes),
	}
}

func (s *ZeroScanShard) Put(id uint64, payload []byte) {
	var keyBuf [8]byte
	binary.LittleEndian.PutUint64(keyBuf[:], id)
	h := maphash.Bytes(s.seed, keyBuf[:])

	offset := uint64(len(s.arena))
	s.arena = append(s.arena, payload...)
	s.index[h] = (offset << 24) | uint64(len(payload)&0xFFFFFF)
}

func (s *ZeroScanShard) Get(id uint64) ([]byte, bool) {
	var keyBuf [8]byte
	binary.LittleEndian.PutUint64(keyBuf[:], id)
	packed, ok := s.index[maphash.Bytes(s.seed, keyBuf[:])]
	if !ok {
		return nil, false
	}
	off := packed >> 24
	ln := packed & 0xFFFFFF
	return s.arena[off : off+ln], true
}
```

---

## 7. Production Postmortem: `GOMEMLIMIT` Thrashing in a 32 GB Feature Store

### Incident Summary
A Go 1.23 real-time ML feature-hydration service (`32 GiB` container memory limit, `GOMEMLIMIT=29GiB`, `GOGC=off`) suffered a sudden latency cliff during peak Black Friday traffic: P99 jumped from $4.2\text{ ms}$ to $620\text{ ms}$, CPU pinned at $100\%$, and 14 pods were `OOMKilled` within 9 minutes.

### Root Cause
1. Each cached user profile held `map[string]any` with ~45 boxed `string` and `*float64` entries ($>380\text{ million}$ heap pointers across $27.8\text{ GiB}$ live heap).
2. With `GOGC=off`, the service ran comfortably at $20\text{ GiB}$ live heap ($9\text{ GiB}$ runway). When marketing enabled a new 30-day lookback feature, $H_{\text{live}}$ rose to $28.1\text{ GiB}$, shrinking GC runway to $< 900\text{ MiB}$.
3. Every `mallocgc` call incurred heavy **Mutator Assist debt** ($>45\text{ ms}$ inline mark scanning per RPC!), and once GC CPU hit Go's $50\%$ soft-limit cap, allocation outran collection and breached the `32 GiB` cgroup hard limit.

### Remediation
1. Migrated the in-memory profile store from `map[string]any` to 64 sharded `ZeroScanShard` arenas (`map[uint64]uint64` + `[]byte` Protobuf slices), cutting GC pointer-scan bytes from $21.4\text{ GiB}$ to **$18\text{ MiB}$** and mark duration from $3.9\text{ s}$ to **$11\text{ ms}$**.
2. Replaced `GOGC=off` with `GOGC=100` + `GOMEMLIMIT=26GiB` and exported `/gc/pacer/assist:cpu-seconds` + `live_heap / gomemlimit > 0.80` load-shedding alerts.
