# CPython Free-Threading (PEP 703), Stencil JIT & V8 Hidden-Class Inline Caches

## 1. Why Removing CPython's GIL Failed for 25 Years—And How PEP 703 Solved It

For nearly three decades, attempts to remove CPython's Global Interpreter Lock (such as the 2016 *Gilectomy*) hit an immovable silicon wall: replacing plain `op->ob_refcnt++` / `--` with atomic `LOCK XADD` (`fetch_add`) degraded **single-threaded Python performance by $40\%\text{--}70\%$** and **scaled negatively** past 4 cores.

Two microarchitectural forces caused that collapse (see [Module 01](./01-HARDWARE-MEMORY-MODELS-MESI-AND-ATOMICS.md)):
1. **Store-Buffer Serialization**: Every `LOCK XADD` drains the core's private Store Buffer (~$15\text{--}25$ cycles even on an L1 cache hit).
2. **Catastrophic MESI `RFO` Ping-Pong on Hot Singletons**: Every Python function call increments and decrements references to `None`, `True`, `False`, small integers (`-5..256`), interned attribute names, and `PyTypeObject` descriptors. Under naive atomic refcounting, 32 worker threads fight for `Modified (M)` ownership of `&_Py_NoneStruct`'s cache line millions of times per second!

### The 32-Byte Free-Threaded `PyObject` Header (`python3.13t` / `python3.14t`)

PEP 703 (`--disable-gil`, shipped as `python3.13t` and stabilized in `python3.14t`) combines **Biased Reference Counting** with **PEP 683 Immortal Objects** inside a compact 32-byte 64-bit object header:

```c
// Simplified CPython 3.13t/3.14t Include/object.h (64-bit free-threaded build = 32 bytes)
typedef struct _object {
    uintptr_t    ob_tid;        // 8B: Owning OS/runtime thread ID (0 = unowned/merged)
    uint8_t      ob_mutex;      // 1B: Parking-lot PyMutex (2 bits state + waitlist flag!)
    uint8_t      ob_gc_bits;    // 1B: GC tracking & state bits
    uint16_t     _padding;      // 2B: Alignment padding
    uint32_t     ob_ref_local;  // 4B: NON-ATOMIC fast refcount mutated ONLY by ob_tid!
    Py_ssize_t   ob_ref_shared; // 8B: ATOMIC refcount << 2 | flags (SHARED, QUEUED, MERGED)
    PyTypeObject *ob_type;      // 8B: Pointer to type descriptor
} PyObject;
```

### Three-Tier Reference Counting Mechanics
1. **Immortal Fast-Exit (`0xFFFFFFFF`, $0$ Writes)**: Singleton constants (`None`, `True`, `False`, small ints, interned identifiers, code objects, static types) initialize `ob_ref_local = _Py_IMMORTAL_LOCAL_REFCNT` (`0xFFFFFFFF`). `Py_INCREF` tests `(int32_t)op->ob_ref_local < 0` and returns without touching memory—**keeping shared cache lines permanently in `Shared (S)` state across 128 cores**!
2. **Biased Owner Fast-Path ($1\text{ ns}$ Non-Atomic `ADD`)**: Over $90\%$ of short-lived objects are created, used, and destroyed on a single thread. When `_Py_ThreadId() == op->ob_tid`, `Py_INCREF` executes a **plain non-atomic `op->ob_ref_local++`**—zero atomic instructions, zero Store-Buffer flushes.
3. **Contended Shared Path & Deferred Reclamation**: When Worker Thread B references an object owned by Thread A (`tid != ob_tid`), Thread B executes an atomic `fetch_add` on `op->ob_ref_shared` (`memory_order_relaxed`). Deallocation only triggers when the owner decrements `ob_ref_local == 0` and atomically reconciles `ob_ref_shared`—or enqueues the object onto the owning thread's safe-point queue if a non-owner drops the final reference after ownership was relinquished (`MERGED`).

### Thread-Local `mimalloc` & Lock-Free `dict` Reads via QSBR
Removing the GIL also required replacing `pymalloc` with **`mimalloc`** thread-local heap segments and adding **1-byte `PyMutex`** object locks:
- Mutating a `dict` or `list` acquires that container's lightweight 1-byte `ob_mutex` (which parks contended waiters in an out-of-band hash table without inflating `sizeof(PyObject)`).
- **Uncontended `dict` reads (`d[key]`) run completely lock-free**: the reader loads `ma_keys` and slot entries via `Acquire` atomics. If a concurrent writer resizes `d`, the old `PyDictKeysObject` buffer is retired through **Quiescent-State-Based Reclamation (QSBR)**—delaying physical free until all active threads pass an interpreter safe-point (`eval_breaker`), preventing Use-After-Free during lock-free probing!

> [!WARNING]
> **The C-Extension Silent GIL Fallback Trap**: In `python3.13t`/`3.14t`, importing *any* native C/Cython/PyO3 extension whose `PyModuleDefSlot` omits `{Py_mod_gil, Py_MOD_GIL_NOT_USED}` causes the runtime to print a `RuntimeWarning` and **silently re-enable the global GIL across all threads**! Always assert `assert not sys._is_gil_enabled()` in production startup health checks (or test under `PYTHON_GIL=0`).

---

## 2. PEP 744 Copy-and-Patch Stencil JIT

Why didn't CPython embed LLVM or Cranelift directly inside `libpython`? Shipping a full SSA optimizing backend adds $40\text{--}80\text{ MB}$ to binary size and tens of milliseconds of compile latency per function. Instead, **PEP 744** uses **Copy-and-Patch Stencil Compilation**:

1. **Tier 1 Adaptive Specialization (`PEP 659`)**: After ~8 executions, generic bytecodes (`BINARY_OP`, `LOAD_ATTR`) rewrite themselves in place into type-specialized bytecodes (`BINARY_OP_ADD_FLOAT`, `LOAD_ATTR_INSTANCE_VALUE`).
2. **Tier 2 Micro-Op (`uop`) Trace Projection**: Once a loop/trace crosses the hotness threshold, CPython translates specialized bytecodes into a linear trace of fine-grained **Tier 2 `uops`**, stripping redundant type guards (`_GUARD_IS_FLOAT_POP`) and reference-count pairs across the trace.
3. **Copy-and-Patch Native Code Generation**: At CPython *build time*, Clang/LLVM compiles each C `uop` handler at `-O3` into pre-baked native x86-64 / ARM64 machine-code **stencils** stored as static `unsigned char[]` arrays inside the Python binary. At *runtime*, `_PyJIT_Compile` simply `memcpy`s the matching stencils contiguously, patches immediate holes (constant pointers, jump offsets), and transitions pages from `RW` to `RX` (`W^X`)—compiling machine code **$100\times$ faster than LLVM** with zero external toolchain!

---

## 3. V8 Object Layout, Hidden Classes (`Map`s) & Inline Caches

JavaScript lacks static struct declarations, yet V8 (`Node.js`, `Deno`, `Cloudflare Workers`) accesses `order.price` nearly as fast as C++—*until* dynamic object mutations push callsites off the **Megamorphic / Deoptimization Cliff**.

### Pointer Compression (`4 GiB` Cage) & Hidden-Class (`Map`) Transitions
- **Pointer Compression**: V8 allocates each Isolate heap inside a `4 GiB`-aligned virtual memory cage, storing every 64-bit heap reference as a **32-bit tagged offset** (`base_reg + uint32_offset`). Small integers (`Smi`) store a 31-bit signed int directly in the tag (`LSB == 0`), while heap pointers set `LSB == 1`—halving object and array memory footprints!
- **Hidden Classes (`Map` Transition Trees)**: Every `JSObject` starts at offset `+0` with a 4-byte compressed pointer to its **`Map`** (Hidden Class), which records property names, exact **in-object byte offsets**, and transition edges:
  - `{ id: 1, amount: 50 }` follows `Map0 -> Map1(id @ +12) -> Map2(amount @ +16)`.
  - `{ amount: 50, id: 1 }` (reversed insertion order!) branches onto a **different Hidden Class** `Map0 -> Map3(amount @ +12) -> Map4(id @ +16)`!
  - Executing `delete obj.amount` abandons the `Map` tree entirely, converting the object to **Slow Dictionary Mode** (hash-table lookup on every property read).

### The Inline Cache (IC) State Machine & Speculative Deoptimization

| Callsite IC State | Distinct `Map`s Seen | Generated Machine Path (`Ignition` / `Maglev` / `TurboFan`) | Typical Cost / Read |
| :--- | :--- | :--- | :--- |
| **`UNINITIALIZED`** | $0$ | Runtime IC miss stub records first observed `Map` + field offset. | ~$45\text{ ns}$ (once) |
| **`MONOMORPHIC`** | **$1$** | `cmp dword [rcx-1], Map2; jne bailout; mov eax, [rcx+15]` | **~$1.1\text{ ns}$** (Inlined!) |
| **`POLYMORPHIC`** | **$2\text{--}4$** | Linear `cmp MapA / je ... cmp MapB / je ...` dispatch chain. | **~$3.4\text{ ns}$** |
| **`MEGAMORPHIC`** | **$\ge 5$** | Abandons inline offsets; probes global Isolate `StubCache` hash table + `Map` descriptor array! | **$18\text{--}38\text{ ns}$ ($20\times$ slower!)** |

When **`TurboFan`** compiles a hot `MONOMORPHIC` function, it emits speculative **`CheckMaps`** and **`CheckSmi` / `CheckNumber`** guards at the top of the machine block and unboxes arithmetic into raw CPU register ops. If a single malformed request arrives two hours later with `{ id: 1, amount: "50.00" }` (a `String` instead of a `Number`) or a novel `Map`, the `CheckMaps`/`CheckNumber` guard traps into an **Eager Deoptimization Bailout**: V8 discards the native instruction stream mid-function, reconstructs synthetic `Ignition` interpreter stack frames from side-table metadata (`DeoptimizationData`), and falls back to bytecode interpretation!

---

## 4. Interactive CPython Biased Refcount & V8 IC / Deopt Explorer

Explore **CPython 3.14t's 32-byte `PyObject` Biased Reference Counting** in Tab 1, and trigger **V8 Hidden-Class (`Map`) transitions, Megamorphic cliffs, and `TurboFan` Eager Deoptimizations** in Tab 2.

```html preview title="CPython 3.14t Biased Refcounting & V8 Hidden-Class Inline-Cache Deopt Explorer"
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
    --imm: #7c3aed;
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
      --imm: #c084fc;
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
    --imm: #c084fc;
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
    padding: 6px 12px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--muted);
    font-weight: 600;
    font-size: 12px;
    cursor: pointer;
  }
  .tab.active { background: var(--accent); border-color: var(--accent); color: #fff; }
  .card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 12px;
    margin-bottom: 10px;
  }
  .btn-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
  button {
    background: var(--panel-alt);
    color: var(--ink);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 5px 9px;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
  }
  button:hover { border-color: var(--accent); }
  .hdr-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(128px, 1fr));
    gap: 7px;
    font-family: ui-monospace, SFMono-Regular, monospace;
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
  }
  .field {
    background: var(--panel-alt);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 8px;
  }
  .field span { display: block; font-size: 10px; color: var(--muted); text-transform: uppercase; }
  .field strong { display: block; font-size: 13px; margin-top: 3px; }
  .status-pill {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
    color: #fff;
  }
  .log {
    padding: 9px 12px;
    border-radius: 6px;
    border-left: 3px solid var(--accent);
    background: var(--panel);
    font-size: 12px;
  }
  .code-asm {
    background: var(--panel-alt);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 9px 11px;
    font-family: ui-monospace, SFMono-Regular, monospace;
    font-size: 11.5px;
    white-space: pre-wrap;
    margin-top: 8px;
  }
  .shapes-list {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 8px;
  }
  .shape-chip {
    padding: 3px 8px;
    border-radius: 5px;
    font-family: ui-monospace, monospace;
    font-size: 11px;
    border: 1px solid var(--border);
    background: var(--panel-alt);
  }
  .hidden { display: none; }
</style>
</head>
<body>
<div class="wrap">
  <div class="tabs">
    <button class="tab active" id="tabPy" type="button">1. CPython 3.14t Biased Refcounting &amp; GIL Inspector</button>
    <button class="tab" id="tabV8" type="button">2. V8 Hidden-Class (Map) IC &amp; TurboFan Deopt Lab</button>
  </div>

  <div id="panePy">
    <div class="btn-row">
      <button id="pyOwnInc" type="button">Owner Thread T1: Py_INCREF</button>
      <button id="pyPeerInc" type="button">Worker Thread T2: Py_INCREF</button>
      <button id="pyOwnDec" type="button">Owner Thread T1: Py_DECREF</button>
      <button id="pyImmortal" type="button">Mark PEP 683 Immortal (None/int)</button>
      <button id="pyBadExt" type="button">Import Unported C-Ext (GIL Trap!)</button>
      <button id="pyReset" type="button">Reset Object</button>
    </div>

    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
        <strong style="font-size:12px;text-transform:uppercase;color:var(--muted);">32-Byte Free-Threaded PyObject Header (64-bit)</strong>
        <span id="pyGilBadge"></span>
      </div>
      <div class="hdr-grid" id="pyHeader"></div>
    </div>

    <div class="log" id="pyLog"></div>
  </div>

  <div id="paneV8" class="hidden">
    <div style="margin-bottom:8px;font-size:12px;color:var(--muted);">Feed incoming JSON payloads into hot TurboFan-compiled <code>function readAmount(tx) { return tx.amount + 1; }</code>:</div>
    <div class="btn-row">
      <button data-v8="m1" type="button">1. {id:1, amount:50}</button>
      <button data-v8="m2" type="button">2. {amount:50, id:1} (Order Flip!)</button>
      <button data-v8="m3" type="button">3. {id:1, amount:50, cur:"USD"}</button>
      <button data-v8="m4" type="button">4. {id:1, amount:50, tax:4}</button>
      <button data-v8="m5" type="button">5. {id:1, amount:50, vip:true} (5th Map!)</button>
      <button data-v8="del" type="button">6. delete tx.cur (Dict Mode!)</button>
      <button data-v8="str" type="button">7. {id:1, amount:"50.00"} (Type Deopt!)</button>
      <button id="v8Reset" type="button">Reset IC</button>
    </div>

    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
        <div><strong>Callsite IC State:</strong> <span id="v8StateBadge"></span></div>
        <div style="font-variant-numeric:tabular-nums;"><strong>Est. Cost:</strong> <span id="v8Latency"></span></div>
      </div>
      <div class="shapes-list" id="v8Maps"></div>
      <div class="code-asm" id="v8Asm"></div>
    </div>

    <div class="log" id="v8Log"></div>
  </div>
</div>

<script>
(function() {
  var tabPy = document.getElementById('tabPy');
  var tabV8 = document.getElementById('tabV8');
  var panePy = document.getElementById('panePy');
  var paneV8 = document.getElementById('paneV8');

  tabPy.addEventListener('click', function() {
    tabPy.classList.add('active'); tabV8.classList.remove('active');
    panePy.classList.remove('hidden'); paneV8.classList.add('hidden');
  });
  tabV8.addEventListener('click', function() {
    tabV8.classList.add('active'); tabPy.classList.remove('active');
    paneV8.classList.remove('hidden'); panePy.classList.add('hidden');
  });

  var py = { tid: '0x7f01 (T1)', mutex: '0x00 (Unlocked)', local: 1, shared: 0, sharedFlags: '00', immortal: false, gil: false, msg: 'Initial allocation on Thread T1 via thread-local mimalloc segment. Zero locks acquired.' };

  function renderPy() {
    var badge = document.getElementById('pyGilBadge');
    if (py.gil) {
      badge.innerHTML = '<span class="status-pill" style="background:var(--bad)">GIL RE-ENABLED (ALL THREADS SERIALIZED!)</span>';
    } else {
      badge.innerHTML = '<span class="status-pill" style="background:var(--ok)">sys._is_gil_enabled() == False</span>';
    }
    var locText = py.immortal ? '0xFFFFFFFF (IMMORTAL)' : String(py.local);
    document.getElementById('pyHeader').innerHTML =
      '<div class="field"><span>ob_tid (8B)</span><strong>' + py.tid + '</strong></div>' +
      '<div class="field"><span>ob_mutex (1B)</span><strong>' + py.mutex + '</strong></div>' +
      '<div class="field"><span>ob_ref_local (4B)</span><strong style="color:' + (py.immortal ? 'var(--imm)' : 'var(--ok)') + '">' + locText + '</strong></div>' +
      '<div class="field"><span>ob_ref_shared (8B)</span><strong>' + py.shared + ' [flags:' + py.sharedFlags + ']</strong></div>' +
      '<div class="field"><span>ob_type (8B)</span><strong>&amp;PyDict_Type</strong></div>';
    document.getElementById('pyLog').innerHTML = py.msg;
  }

  document.getElementById('pyOwnInc').addEventListener('click', function() {
    if (py.immortal) {
      py.msg = '<strong>PEP 683 Immortal Fast-Exit (0 memory writes!):</strong> <code>(int32_t)ob_ref_local &lt; 0</code> branch returns immediately. Cache line remains clean <code>Shared (S)</code> across all 64 CPU cores!';
    } else if (py.tid === '0x0 (Merged)') {
      py.shared++;
      py.msg = '<strong>Merged Object Atomic Path:</strong> Object has no single owner (<code>ob_tid == 0</code>), so T1 atomically increments <code>ob_ref_shared</code>.';
    } else {
      py.local++;
      py.msg = '<strong>Biased Owner Fast-Path (~1.0 ns):</strong> <code>_Py_ThreadId() == ob_tid</code> matched! Plain non-atomic <code>add dword [rdi+12], 1</code> executed with ZERO LOCK prefix or Store-Buffer stall.';
    }
    renderPy();
  });

  document.getElementById('pyPeerInc').addEventListener('click', function() {
    if (py.immortal) {
      py.msg = '<strong>PEP 683 Immortal Fast-Exit:</strong> Worker T2 skips refcount write completely! Zero MESI RFO invalidation of T1 cache line.';
    } else {
      py.shared++;
      py.sharedFlags = 'SHARED';
      py.msg = '<strong>Contended Cross-Thread Path (~14 ns):</strong> Worker T2 (<code>tid != ob_tid</code>) leaves <code>ob_ref_local</code> untouched for T1 and executes <code>atomic_fetch_add(&amp;ob_ref_shared, 1 &lt;&lt; 2, relaxed)</code>.';
    }
    renderPy();
  });

  document.getElementById('pyOwnDec').addEventListener('click', function() {
    if (py.immortal) {
      py.msg = '<strong>Immortal Object:</strong> <code>Py_DECREF</code> is a no-op; singleton lives for the entire interpreter lifetime.';
    } else if (py.local > 1) {
      py.local--;
      py.msg = '<strong>Owner Non-Atomic DECREF (~1.0 ns):</strong> Decremented <code>ob_ref_local</code> without atomic bus lock.';
    } else if (py.local === 1 && py.shared > 0) {
      py.local = 0;
      py.tid = '0x0 (Merged)';
      py.sharedFlags = 'MERGED';
      py.msg = '<strong>Ownership Hand-Off (ob_ref_local hit 0 while ob_ref_shared=' + py.shared + '):</strong> T1 atomically clears <code>ob_tid = 0</code> and sets <code>MERGED</code> flag—Worker T2 still safely holds live references!';
    } else {
      py.local = 0;
      py.shared = 0;
      py.msg = '<strong>Zero Refs Reached:</strong> Both <code>ob_ref_local == 0</code> and <code>ob_ref_shared == 0</code>; memory returned to T1 local <code>mimalloc</code> page.';
    }
    renderPy();
  });

  document.getElementById('pyImmortal').addEventListener('click', function() {
    py.immortal = true;
    py.msg = '<strong>Set _Py_IMMORTAL_LOCAL_REFCNT (0xFFFFFFFF):</strong> Used for <code>None</code>, <code>True</code>, small ints, and interned keys to eliminate multi-core false sharing.';
    renderPy();
  });

  document.getElementById('pyBadExt').addEventListener('click', function() {
    py.gil = true;
    py.msg = '<strong style="color:var(--bad)">PRODUCTION TRAP TRIGGERED:</strong> Imported legacy C extension missing <code>Py_MOD_GIL_NOT_USED</code>! Runtime paused all worker threads and silently reactivated the GIL—collapsing 16-core throughput back to 1 core!';
    renderPy();
  });

  document.getElementById('pyReset').addEventListener('click', function() {
    py = { tid: '0x7f01 (T1)', mutex: '0x00 (Unlocked)', local: 1, shared: 0, sharedFlags: '00', immortal: false, gil: false, msg: 'Reset to fresh thread-local object owned by T1.' };
    renderPy();
  });

  var v8 = { maps: [], dictMode: false, deopted: false, note: 'Click payload buttons above to invoke readAmount(tx) and observe V8 Map transitions.' };
  var mapCatalog = {
    m1: { id: 'Map#1', desc: '{id@+12, amount@+16}' },
    m2: { id: 'Map#2', desc: '{amount@+12, id@+16} (flipped!)' },
    m3: { id: 'Map#3', desc: '{id@+12, amount@+16, cur@+20}' },
    m4: { id: 'Map#4', desc: '{id@+12, amount@+16, tax@+20}' },
    m5: { id: 'Map#5', desc: '{id@+12, amount@+16, vip@+20}' }
  };

  function renderV8() {
    var badge = document.getElementById('v8StateBadge');
    var lat = document.getElementById('v8Latency');
    var asm = document.getElementById('v8Asm');
    var n = v8.maps.length;

    if (v8.deopted) {
      badge.innerHTML = '<span class="status-pill" style="background:var(--bad)">EAGER DEOPT BAILOUT -&gt; IGNITION</span>';
      lat.textContent = '~95 ns (bailout spike) -> ~14 ns';
      asm.textContent = '; CheckNumber FAILED on string "50.00" (+ changes to StringConcat!)\nCheckMaps [rcx-1], Map#1\nTestSmi [rcx+16]  --> JNZ __v8_deoptimize_eager_bailout!\n; Stack frame unwound into Ignition Bytecode: GetNamedProperty + Add';
    } else if (v8.dictMode) {
      badge.innerHTML = '<span class="status-pill" style="background:var(--bad)">DICTIONARY MODE (SLOW HASH)</span>';
      lat.textContent = '~42.0 ns / op';
      asm.textContent = '; delete tx.cur converted object to NameDictionary!\ncall Builtins_LoadIC_Slow_DictionaryLookup ; full string hash probe';
    } else if (n === 0) {
      badge.innerHTML = '<span class="status-pill" style="background:var(--muted)">UNINITIALIZED</span>';
      lat.textContent = '--';
      asm.textContent = '; Callsite IC slot awaiting first execution feedback...';
    } else if (n === 1) {
      badge.innerHTML = '<span class="status-pill" style="background:var(--ok)">MONOMORPHIC (1 Map)</span>';
      lat.textContent = '~1.1 ns / op (Peak TurboFan)';
      asm.textContent = 'cmp dword ptr [rcx - 1], ' + v8.maps[0].id + '  ; 32-bit compressed Map guard\njne __deopt_bailout\nmov eax, dword ptr [rcx + 15]         ; direct in-object offset load!\nadd eax, 0x2                          ; Smi-tagged +1';
    } else if (n <= 4) {
      badge.innerHTML = '<span class="status-pill" style="background:var(--warn)">POLYMORPHIC (' + n + ' Maps)</span>';
      lat.textContent = '~3.6 ns / op';
      asm.textContent = v8.maps.map(function(m) {
        return 'cmp dword ptr [rcx - 1], ' + m.id + '\nje  load_' + m.id.replace('#', '');
      }).join('\n') + '\njmp __ic_miss_stub';
    } else {
      badge.innerHTML = '<span class="status-pill" style="background:var(--bad)">MEGAMORPHIC (' + n + ' Maps &gt;= 5!)</span>';
      lat.textContent = '~26.5 ns / op (24x Cliff!)';
      asm.textContent = '; IC abandoned inline offsets after 5th distinct Hidden Class!\nmov edi, dword ptr [rcx - 1]          ; load compressed Map\ncall Builtins_LoadIC_Megamorphic      ; global StubCache hash probe';
    }

    document.getElementById('v8Maps').innerHTML = v8.maps.map(function(m) {
      return '<span class="shape-chip"><strong>' + m.id + '</strong> ' + m.desc + '</span>';
    }).join('') || '<span style="color:var(--muted);font-size:12px;">No Hidden Classes recorded yet.</span>';
    document.getElementById('v8Log').innerHTML = v8.note;
  }

  document.querySelectorAll('[data-v8]').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var k = btn.getAttribute('data-v8');
      if (k === 'del') {
        v8.dictMode = true;
        v8.note = '<strong style="color:var(--bad)">Dictionary Mode Degradation:</strong> Using <code>delete tx.cur</code> instead of <code>tx.cur = undefined</code> detaches the object from V8 Hidden-Class transition trees into a hash-table <code>NameDictionary</code>!';
      } else if (k === 'str') {
        v8.deopted = true;
        v8.note = '<strong style="color:var(--bad)">Speculative TurboFan Bailout!</strong> Passing string <code>"50.00"</code> violated the compiled numeric Smi/HeapNumber assumption on <code>tx.amount + 1</code>, forcing V8 to discard native machine code and reconstruct interpreter frames!';
      } else {
        var entry = mapCatalog[k];
        var exists = v8.maps.some(function(m) { return m.id === entry.id; });
        if (!exists) v8.maps.push(entry);
        v8.dictMode = false;
        v8.deopted = false;
        if (k === 'm2') {
          v8.note = '<strong>Property-Order Trap:</strong> Even though <code>{amount:50, id:1}</code> has the exact same keys as <code>{id:1, amount:50}</code>, reversed insertion order places <code>amount</code> at offset <code>+12</code> instead of <code>+16</code>, creating a second Hidden Class!';
        } else if (v8.maps.length >= 5) {
          v8.note = '<strong style="color:var(--bad)">Megamorphic Cliff Crossed (5 Shapes):</strong> Callsite exceeded V8 4-shape polymorphic limit! TurboFan can no longer inline field loads and falls back to global StubCache hash lookups.';
        } else {
          v8.note = 'Recorded <strong>' + entry.id + '</strong>. Total distinct shapes at callsite: <strong>' + v8.maps.length + '</strong>.';
        }
      }
      renderV8();
    });
  });

  document.getElementById('v8Reset').addEventListener('click', function() {
    v8 = { maps: [], dictMode: false, deopted: false, note: 'Callsite IC reset to UNINITIALIZED.' };
    renderV8();
  });

  renderPy();
  renderV8();
})();
</script>
</body>
</html>
```

---

## 5. Production Guardrails in `python3.14t` and Node.js / TypeScript

### Enforcing True No-GIL Execution & Avoiding Shared-Dict Contention (`python3.14t`)

```python
import sys
from concurrent.futures import ThreadPoolExecutor

def assert_free_threaded_runtime() -> None:
    # Detect both standard GIL builds AND silent C-extension GIL re-enablement!
    is_gil_check = getattr(sys, "_is_gil_enabled", None)
    if is_gil_check is None or is_gil_check():
        raise RuntimeError(
            f"Expected free-threaded python3.13t/3.14t with GIL disabled; "
            f"running {sys.version} with GIL active!"
        )

def score_shard_local(records: list[tuple[int, float]]) -> dict[int, float]:
    # GOOD: Allocate and mutate local_totals exclusively on this worker thread!
    # Every Py_INCREF/DECREF hits ob_tid == current_thread (1ns non-atomic fast path),
    # and zero threads contend on local_totals->ob_mutex!
    local_totals: dict[int, float] = {}
    for acct_id, delta in records:
        local_totals[acct_id] = local_totals.get(acct_id, 0.0) + delta
    return local_totals  # Merge once on coordinator after futures complete!
```

### Canonicalizing V8 Hidden Classes on Hot Ingestion Paths (TypeScript)

```typescript
export interface CanonicalOrder {
  readonly id: number;
  readonly amountCents: number;
  readonly currency: string;
  readonly discountCode: string | null;
}

// GOOD: Fixed constructor / object literal key order with explicit null defaults
// guarantees 100% of instances share ONE Hidden Class (Monomorphic IC!) and never
// use `delete` or mix string/number primitives on numeric fields.
export function normalizeOrder(raw: Record<string, unknown>): CanonicalOrder {
  return {
    id: Number(raw.id) | 0,
    amountCents: Math.round(Number(raw.amount ?? 0) * 100),
    currency: typeof raw.currency === 'string' ? raw.currency : 'USD',
    discountCode: typeof raw.discountCode === 'string' ? raw.discountCode : null,
  };
}
```

---

## 6. Production Postmortems

### Postmortem A: 16-Core `python3.14t` Service Collapsing to 1.1x Speedup
- **Symptom**: After migrating an CPU-bound document-chunking service from 16 `gunicorn` processes (`14 GiB` RAM) to a single 16-thread `python3.14t` process (`1.8 GiB` RAM), throughput dropped $82\%$ during canary rollout while 15 of 16 cores sat idle in `futex_wait`.
- **Root Cause**: A transitive observability dependency imported a legacy C extension compiled without `Py_mod_gil = Py_MOD_GIL_NOT_USED`. Python logged a single startup `RuntimeWarning` and silently reactivated the GIL! Once replaced, throughput reached $5.8\times$ before hitting a second bottleneck: all 16 threads incremented counters inside one shared global `dict`, hammering its 1-byte `ob_mutex` and `ob_ref_shared` cache line.
- **Fix**: Added `PYTHON_GIL=0` + startup `assert not sys._is_gil_enabled()` CI gates, and switched workers to thread-local `dict` accumulation merged per batch—achieving **$14.3\times$ speedup across 16 cores** while saving $12.2\text{ GiB}$ RAM per pod.

### Postmortem B: Node.js API Gateway P99 Spike via Megamorphic `TurboFan` Bailouts
- **Symptom**: An Express/Fastify telemetry proxy running Node 22 saw CPU jump from $38\%$ to $94\%$ and P99 latency triple ($9\text{ ms} \to 31\text{ ms}$) whenever enterprise tenants sent optional custom headers.
- **Root Cause**: Running `node --trace-ic --trace-deopt` revealed two bugs in the central span-enrichment pipeline: (1) conditional property attachment (`if (req.region) span.region = req.region; if (req.tier) ...`) generated **47 permutations of Hidden Classes (`Map`s)**, pushing 18 core serializer callsites into `MEGAMORPHIC` `StubCache` lookups; and (2) calling `delete span.internalToken` before JSON serialization forced every span object into slow **Dictionary Mode**.
- **Fix**: Replaced conditional mutation and `delete` with a fixed-shape `CanonicalSpan` factory initializing all optional fields to `null`/`undefined` in deterministic order—restoring `MONOMORPHIC` ICs and cutting fleet CPU by $51\%$.
