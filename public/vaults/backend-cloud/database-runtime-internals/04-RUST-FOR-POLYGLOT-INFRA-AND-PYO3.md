# Practical Rust & PyO3 for Go/Python Platform Engineers

You do not need to rewrite your entire company's Go microservices or Python AI orchestrators in Rust to capture 95% of Rust's business value. In 2027's most productive backend organizations (OpenAI, Anthropic, Cloudflare, Astral, Pydantic, Polar/Polars), Python and Go handle high-velocity control planes and API glue, while **surgical Rust modules (`PyO3` native extensions, L7 proxies, tokenizers, and zero-copy parsers)** eliminate CPU, memory, and GC bottlenecks by **`25x - 60x`**. This guide translates Rust's memory and async models directly into Go/Java mental models and walks through shipping a production `PyO3` + `maturin` + `rayon` Python extension.

> **Navigation**: [00-README.md](00-README.md) | Prev: [03-GO-PYTHON-RUNTIME-PROFILING-EBPF.md](03-GO-PYTHON-RUNTIME-PROFILING-EBPF.md)

---

## 1. Strategic ROI: Where Rust Wins (and Where Go/Python Stay)

Before writing a line of Rust, verify the **FFI & Ergonomics Tradeoff**:
- **Python + Rust (`PyO3`) = Highest ROI in Backend/AI**: Pure Python loops execute `30x - 100x` slower than native SIMD/LLVM machine code, and every Python `int` or `str` allocates a `28–56 byte` reference-counted heap object. Replacing a hot `500`-line Python tokenizer, AST scanner, JSON validator (`pydantic-core`), or PII redactor with a `PyO3` crate routinely drops CPU utilization by **`95%`** while keeping the rest of the Python codebase untouched.
- **Go + Rust (`cgo`) = High Friction Unless Batched**: Go already compiles to native machine code (`~1.2x - 2.5x` within Rust speed for typical logic), and every `cgo` call pays **`~80 - 150 ns`** to switch from Go's `2 KB` movable goroutine stack onto the OS `g0` thread stack and notify the GMP scheduler (`entersyscall`/`exitsyscall`). Only call Rust from Go for coarse-grained `> 500 us` batches (e.g., Tantivy full-text indexing, RocksDB, cryptography, WebAssembly `wasmtime`), or deploy Rust as a standalone data-plane proxy/sidecar.

---

## 2. Ownership, Borrowing & Lifetimes for Go & Java Engineers

Rust achieves memory safety and data-race freedom **at compile time** without a garbage collector through three strict rules:
1. Every value has **exactly one owner** variable; when the owner goes out of scope, Rust deterministically runs `Drop::drop` (RAII—freeing heap memory, sockets, or mutex guards immediately at the closing `}`).
2. Assigning or passing a non-`Copy` value (`String`, `Vec<u8>`, `TcpStream`) **moves** ownership; using the old variable afterward is a compile error (eliminating use-after-free and double-free).
3. **Aliasing XOR Mutability**: At any point in code, you may hold **either** any number of shared immutable references (`&T`) **or** **exactly one** exclusive mutable reference (`&mut T`)—never both simultaneously!

### Go / Java to Rust Mental Model Rosetta Stone

| Concept | Go Idiom | Java Idiom | Rust Equivalent & Mechanical Difference |
| :--- | :--- | :--- | :--- |
| **Pointer / Borrow** | `*User` (nullable, GC-tracked) | `User` ref (nullable, GC-tracked) | `&User` (read-only) or `&mut User` (exclusive write); **guaranteed non-null and valid**! |
| **Nullable Value** | `*User` (`nil` panic risk) | `Optional<User>` (extra heap box) | `Option<&User>` (**zero overhead**: compiler uses `0x0` null niche inside the 8-byte pointer!). |
| **Heap Box** | Escape analysis auto-boxes | Every `new Object()` | Explicit `Box<T>` (single owner on heap) or `Arc<T>` (thread-safe atomic refcount). |
| **Mutex + State** | `mu sync.Mutex` beside fields (easy to forget `mu.Lock()`!) | `synchronized` / `ReentrantLock` | `Mutex<State>`: **data lives inside the lock**! You physically cannot touch `State` without calling `.lock()` to obtain `MutexGuard<State>`. |
| **Polymorphism** | `interface` (2-word `(itab, data)` runtime dispatch) | `interface` (vtable JIT devirt) | `fn run<T: Store>(s: &T)` (**zero-cost static monomorphization**) OR `&dyn Store` (16-byte `(data_ptr, vtable_ptr)` fat pointer). |
| **Error Handling** | `val, err := fn(); if err != nil` | Checked/unchecked `throw` (expensive stack unwind) | `Result<T, E>` enum + `?` propagation operator (fast branch jump, impossible to ignore `err` silently!). |

### Lifetimes (`'a`) Demystified: Zero-Copy Without Memory Leaks
A lifetime annotation like `fn parse_bearer<'a>(header: &'a str) -> Option<&'a str>` **does not change how long any variable lives at runtime**—lifetimes erase completely before machine code generation! It simply tells the compiler: *"The returned string slice points directly into the memory bytes of `header`, so the caller must not drop or mutate `header` while still reading the returned slice."*

Compare what happens when parsing a `10 MB` HTTP/log buffer in Go/Java versus Rust:
- **Go Trap**: Slicing `sub := bigBuf[12:28]` shares the underlying `10 MB` backing array—keeping that `16-byte` `sub` string/slice in a map **pins the entire `10 MB` buffer in Go's GC heap** unless you explicitly `strings.Clone(sub)` (paying a heap allocation)!
- **Rust Superpower**: If `big_buf` is dropped before `sub`, **your code refuses to compile** (`big_buf does not live long enough`), forcing an explicit `.to_owned()` *only* when data truly outlives the network read buffer, and giving you `0`-allocation slice views everywhere else!

```rust
/// Zero-allocation header parser: borrows directly from the raw HTTP read buffer.
pub fn extract_api_key<'buf>(auth_header: &'buf str) -> Option<&'buf str> {
    let token = auth_header.strip_prefix("Bearer ")?.trim();
    if token.len() >= 16 {
        Some(token) // 16-byte (ptr, len) fat pointer into auth_header; 0 heap allocations!
    } else {
        None
    }
}
```

---

## 3. `tokio` Work-Stealing Async vs. Go Goroutines

Both Go (`GMP`) and Rust (`tokio`) multiplex hundreds of thousands of concurrent I/O tasks onto a work-stealing pool of OS threads (`num_cpus`), but their memory representations are fundamentally inverted:

```html preview title="tokio Work-Stealing Async vs. Go Goroutines"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>tokio Work-Stealing Async vs. Go Goroutines</title>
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
      --motion-total: 1680ms;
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
      max-width: 1072px;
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
    svg { display: block; width: 100%; min-width: 1072px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>tokio Work-Stealing Async vs. Go Goroutines</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1072 416" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-rust-for-polyglot-infra-and-pyo3-0-title 04-rust-for-polyglot-infra-and-pyo3-0-desc">
        <title id="04-rust-for-polyglot-infra-and-pyo3-0-title">tokio Work-Stealing Async vs. Go Goroutines</title>
        <desc id="04-rust-for-polyglot-infra-and-pyo3-0-desc">Architecture diagram for 3. tokio Work-Stealing Async vs. Go Goroutines illustrating relationships across 2 KB Heap-Allocated Stack (Doubles to 4 KB -&gt; 8 KB on overflow) Preempted anywhere via SIGURG, async fn fetch_and_</desc>
        <defs>
          <pattern id="04-rust-for-polyglot-infra-and-pyo3-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-rust-for-polyglot-infra-and-pyo3-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-rust-for-polyglot-infra-and-pyo3-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-rust-for-polyglot-infra-and-pyo3-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-rust-for-polyglot-infra-and-pyo3-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-rust-for-polyglot-infra-and-pyo3-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="56" y="60" width="264" height="128" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="68" y="64" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="134" y="73" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">GO: STACKFUL PREEMPTI…</text>
        <path class="dd-line-accent" d="M 304,240 H 332 Q 340,240 340,232 V 186 Q 340,178 348,178 H 436" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-rust-for-polyglot-infra-and-pyo3-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 668,182 H 700 Q 704,182 704,178 V 178 Q 704,174 708,174 H 800" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-rust-for-polyglot-infra-and-pyo3-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 304,240 H 332 Q 340,240 340,232 V 186 Q 340,178 348,178 H 436"/>
        <rect class="dd-mask" x="326" y="159" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="376" y="168" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RUSTC LOWERS AT…</text>
        <rect class="dd-mask" x="690" y="155" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="740" y="164" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COOPERATIVE .AW…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 2 KB Heap-Allocated Stack, async fn fetch_and_charge()">
          <rect class="dd-mask" x="72" y="88" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="72" y="88" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="80" y="94" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="94" y="103" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="188" y="127" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2 KB Heap-Allocated Stack</text>
          <text class="dd-txt-muted" x="188" y="145" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Doubles to 4 KB -&gt; 8 KB on overflow)</text>
          <text class="dd-txt-muted" x="188" y="158" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· Preempted anywhere via SIGURG</text>
          <rect class="dd-mask" x="72" y="208" width="232" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="72" y="208" width="232" height="64" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="80" y="214" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="98" y="223" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="188" y="251" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">async fn fetch_and_charge()</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Exact-Sized Contiguous Enum (~128 Bytes)">
          <rect class="dd-mask" x="436" y="128" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="436" y="128" width="232" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="444" y="134" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="458" y="143" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="552" y="167" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Exact-Sized Contiguous Enum</text>
          <text class="dd-txt-ink" x="552" y="182" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(~128 Bytes)</text>
          <text class="dd-txt-muted" x="552" y="200" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">States: Init -&gt; WaitingOnDb -&gt; Done ·</text>
          <text class="dd-txt-muted" x="552" y="213" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Only live cross-await locals stored</text>
          <text class="dd-wm-accent" x="660" y="222" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Future::poll(Pinned Self, Task Context)">
          <rect class="dd-mask" x="800" y="136" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="800" y="136" width="216" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="808" y="142" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="822" y="151" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="908" y="174" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Future::poll(Pinned Self,</text>
          <text class="dd-txt-ink" x="908" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Task Context)</text>
          <text class="dd-txt-muted" x="908" y="207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Zero per-call stack allocations</text>
        </g>
        <line class="dd-rule" x1="40" y1="364" x2="1032" y2="364" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="380" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="392" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-optional" x="155" y="392" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="175" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-focal" x="280" y="392" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

- **Why Rust `Future`s Are Ultra-Compact**: Calling a nested chain of 8 `async fn`s in Rust compiles into a **single flat, nested `enum` struct** holding only local variables that survive across `.await` points! There is no `2 KB` minimum stack per connection, no stack-doubling copy, and no `cgo` stack switch when calling C/SIMD libraries (`FFI` from Rust is `0 ns` direct ABI call!).
- **Why `Pin<&mut Self>` Exists**: Because a paused `Future` enum can hold a reference from one local variable to another inside the same struct across an `.await` point (a *self-referential struct*), moving that struct in memory would invalidate its internal pointer. `Pin` statically guarantees the state machine's memory address stays fixed once polling begins.

### Three Fatal `tokio` Footguns for Go Engineers

1. **Holding a Synchronous `MutexGuard` Across `.await`**:
   - Locking `std::sync::Mutex` (or `parking_lot::Mutex`), then hitting `.await` while the guard is still in scope either fails compilation (`MutexGuard is not Send` because another OS worker thread might resume the future!) or deadlocks the entire `tokio` worker thread!
   - **Rule**: Use fast `parking_lot::Mutex` inside a tight synchronous `{ let mut g = mu.lock(); g.update(); }` block **dropped before `.await`**. Use async `tokio::sync::Mutex` *only* when you genuinely must hold a lock across an async I/O `.await` boundary.

2. **Running CPU-Intensive or Blocking File I/O on `tokio` Worker Threads**:
   - Unlike Go's `SIGURG` preemptive scheduler + `handoffp`, `tokio` is **strictly cooperative** between `.await` points! Running `15 ms` of SHA-256 hashing, `zstd` compression, or `std::fs::read` inside `async fn` freezes all `256` sibling tasks queued on that `tokio` worker thread!
   - **Rule**: Offload blocking syscalls via `tokio::task::spawn_blocking(|| ...)` and offload heavy CPU parallelism to a dedicated **`rayon` thread pool**, bridging back to `tokio` via `tokio::sync::oneshot`.

3. **`tokio::select!` Cancellation Safety**:
   - In Go, `select` waits on channel readiness; unselected channel operations haven't started mutating state. In Rust, `tokio::select!` polls multiple `Future`s concurrently and **`drop`s (cancels) every losing `Future` the instant one branch wins!**
   - If a losing branch was mid-way through `stream.read_exact(&mut buf).await`, dropping that future **permanently discards any bytes already read from the TCP socket into `buf`**, corrupting framing! Stick to cancellation-safe primitives inside `select!` loops (`mpsc::Receiver::recv`, `tokio::time::sleep`, `TcpListener::accept`), or instantiate the stateful future *outside* the `loop` with `tokio::pin!(fut)` and poll `&mut fut`.

---

## 4. Zero-Copy Serialization (`serde` Borrow, `Cow`, `bytes::Bytes`, `rkyv`)

Allocating millions of short-lived `String` objects during JSON or Protobuf deserialization dominates flamegraphs in API gateways and ingestion pipelines.

### Zero-Copy JSON Deserialization with `serde` + `Cow<'a, str>`
Why use `std::borrow::Cow<'a, str>` (Clone-on-Write) instead of raw `&'a str` for JSON strings?
- If a JSON string is `"hello world"`, its UTF-8 bytes exist verbatim inside the input slice -> `serde` returns `Cow::Borrowed("hello world")` with **zero heap allocation**.
- If a JSON string contains escape sequences like `"line1\nline2"`, those unescaped bytes do not exist contiguously in the raw buffer -> raw `&'a str` fails at runtime, whereas `Cow<'a, str>` seamlessly falls back to `Cow::Owned(String)` *only* for escaped strings!

```rust
use serde::Deserialize;
use std::borrow::Cow;

#[derive(Deserialize)]
pub struct LlmSpanEvent<'a> {
    #[serde(borrow)]
    pub trace_id: &'a str,       // Pure ASCII hex ID: 100% zero-copy borrowed!
    #[serde(borrow)]
    pub model: &'a str,          // Zero-copy slice into raw HTTP body
    #[serde(borrow)]
    pub prompt_preview: Cow<'a, str>, // Zero-copy when unescaped; allocates ONLY if \n or \" present!
    pub completion_tokens: u32,
}
```

### Choosing the Right Zero-Copy Rust Crate

| Crate | Core Mechanism | Ideal Production Workload |
| :--- | :--- | :--- |
| **`serde` + `#[serde(borrow)]`** | Borrows `&'a str` / `&'a [u8]` slices directly from network read buffer | High-QPS JSON/MsgPack webhook & telemetry ingestion. |
| **`bytes::Bytes`** | Atomic reference-counted (`Arc`-like) contiguous byte buffer supporting $O(1)$ zero-copy `.slice(a..b)` | L7 HTTP/gRPC proxies, SSE fan-out broadcasters, framing codecs. |
| **`rkyv`** | Serializes Rust structs with relative pointers so disk/SHM bytes **are** the valid in-memory layout (`mmap` + $O(1)$ pointer cast!) | Instant `0 ms` cold-start loading of multi-GB ML vocabularies, routing tables, or GeoIP indexes. |
| **`bumpalo`** | Per-request bump arena allocator (`ptr += size`; frees entire request tree in 1 instruction on drop!) | SQL/GraphQL AST parsers and request-scoped compilers. |

---

## 5. Building a 30x Faster Python Extension with `PyO3` + `maturin` + `rayon`

Suppose your Python FastAPI LLM gateway scans batches of RAG chunks or user prompts for PII patterns (emails, SSNs, API keys), redacts matches, and computes BPE-approximate token counts. In pure Python (`re` + string slicing), scanning `2,000` chunks (`~4 MB` text) takes **`~185 ms`** while holding the GIL (freezing the `asyncio` loop unless sent to multiprocessing with costly `pickle` copies).

By writing a **110-line Rust `PyO3` module** backed by SIMD **Aho-Corasick** automata and **`rayon`** data-parallel threads while **releasing the Python GIL**, the exact same `2,000`-chunk batch finishes in **`~4.2 ms` (`44x` faster)** across 8 cores while allowing Python `asyncio` coroutines to run concurrently!

```html preview title="Building a 30x Faster Python Extension with PyO3 + matu"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Building a 30x Faster Python Extension with PyO3 + matu</title>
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
      --motion-total: 3360ms;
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
    svg { display: block; width: 100%; min-width: 960px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Backend Cloud</p>
    <h1>Building a 30x Faster Python Extension with PyO3 + matu</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 532" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-rust-for-polyglot-infra-and-pyo3-1-title 04-rust-for-polyglot-infra-and-pyo3-1-desc">
        <title id="04-rust-for-polyglot-infra-and-pyo3-1-title">Building a 30x Faster Python Extension with PyO3 + matu</title>
        <desc id="04-rust-for-polyglot-infra-and-pyo3-1-desc">Sequence diagram for 5. Building a 30x Faster Python Extension with PyO3 + matu illustrating relationships across Python FastAPI Worker, PyO3 Extension Boundary, Rayon Thread Pool (All CPU Cores).</desc>
        <defs>
          <pattern id="04-rust-for-polyglot-infra-and-pyo3-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-rust-for-polyglot-infra-and-pyo3-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-rust-for-polyglot-infra-and-pyo3-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-rust-for-polyglot-infra-and-pyo3-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-rust-for-polyglot-infra-and-pyo3-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-rust-for-polyglot-infra-and-pyo3-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="194" y1="108" x2="194" y2="456" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="410" y1="108" x2="410" y2="456" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="612" y1="108" x2="612" y2="456" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Python FastAPI Worker to PyO3 Extension Boundary">
          <line class="dd-line-link" x1="194" y1="152" x2="410" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#04-rust-for-polyglot-infra-and-pyo3-1-arrow-link)"/>
          <rect class="dd-mask" x="240" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="302" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SANITIZE_BATCH(TEXT…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: PyO3 Extension Boundary to PyO3 Extension Boundary">
          <path class="dd-line-muted" d="M 410 200 H 446 V 224 H 412" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-rust-for-polyglot-infra-and-pyo3-1-arrow)"/>
          <rect class="dd-mask" x="454" y="206" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="512" y="215" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EXTRACT CONTIGUOUS…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: PyO3 Extension Boundary to Rayon Thread Pool">
          <line class="dd-line-muted" x1="410" y1="256" x2="612" y2="256" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-rust-for-polyglot-infra-and-pyo3-1-arrow)"/>
          <rect class="dd-mask" x="449" y="237" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="511" y="246" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PY.ALLOW_THREADS(..…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Rayon Thread Pool to Rayon Thread Pool">
          <path class="dd-line-muted" d="M 612 304 H 648 V 328 H 614" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-rust-for-polyglot-infra-and-pyo3-1-arrow)"/>
          <rect class="dd-mask" x="656" y="310" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="718" y="319" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SIMD AHO-CORASICK M…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Rayon Thread Pool to PyO3 Extension Boundary">
          <line class="dd-line-muted" x1="612" y1="360" x2="410" y2="360" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#04-rust-for-polyglot-infra-and-pyo3-1-arrow)"/>
          <rect class="dd-mask" x="449" y="341" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="511" y="350" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COLLECT SANITIZEDCH…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: PyO3 Extension Boundary to Python FastAPI Worker">
          <line class="dd-line-accent" x1="410" y1="408" x2="194" y2="408" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-rust-for-polyglot-infra-and-pyo3-1-arrow-accent)"/>
          <rect class="dd-mask" x="240" y="389" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="302" y="398" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RE-ACQUIRE GIL ONCE…</text>
        </g>
        <rect class="dd-mask" x="104" y="32" width="180" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="104" y="32" width="180" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="112" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="130" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="194" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Python FastAPI Worker</text>
        <rect class="dd-mask" x="340" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="340" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="348" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="364" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="410" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PyO3 Extension</text>
        <text class="dd-txt-ink" x="410" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Boundary</text>
        <rect class="dd-mask" x="536" y="32" width="152" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="536" y="32" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="544" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="558" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="612" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rayon Thread Pool</text>
        <text class="dd-txt-muted" x="612" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">All CPU Cores</text>
        <line class="dd-rule" x1="40" y1="480" x2="920" y2="480" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="512" x2="68" y2="512" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#04-rust-for-polyglot-infra-and-pyo3-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="515" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="512" x2="212" y2="512" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#04-rust-for-polyglot-infra-and-pyo3-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="515" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="512" x2="352" y2="512" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-rust-for-polyglot-infra-and-pyo3-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="515" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>6</span> of 6</span>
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

### Step 1: `Cargo.toml` & `pyproject.toml` (`abi3` Stable Wheel)

```toml
# Cargo.toml
[package]
name = "fast_guardrails"
version = "0.1.0"
edition = "2021"

[lib]
name = "fast_guardrails"
crate-type = ["cdylib"]

[dependencies]
# abi3-py311 builds ONE wheel across standard CPython 3.11-3.14; omit abi3-py311 when building cp314t No-GIL wheels
pyo3 = { version = "0.23", features = ["extension-module", "abi3-py311"] }
rayon = "1.10"
aho-corasick = "1.1"

[profile.release]
lto = "fat"           # Cross-crate Link-Time Optimization (+15-25% extra throughput!)
codegen-units = 1
strip = true
```

```toml
# pyproject.toml
[build-system]
requires = ["maturin>=1.7,<2.0"]
build-backend = "maturin"

[project]
name = "fast-guardrails"
version = "0.1.0"
requires-python = ">=3.11"
```

### Step 2: `src/lib.rs` (GIL-Free Parallel Rust Implementation + Python `3.14t` Support)

```rust
use aho_corasick::{AhoCorasick, AhoCorasickBuilder, MatchKind};
use pyo3::exceptions::PyValueError;
use pyo3::prelude::*;
use rayon::prelude::*;

#[pyclass(frozen, get_all)]
#[derive(Clone)]
pub struct SanitizedChunk {
    pub redacted_text: String,
    pub redaction_count: usize,
    pub estimated_tokens: usize,
}

#[pyclass(frozen)]
pub struct BatchRedactor {
    automaton: AhoCorasick,
    replacements: Vec<String>,
}

#[pymethods]
impl BatchRedactor {
    #[new]
    pub fn new(patterns: Vec<String>, mask_token: &str) -> PyResult<Self> {
        if patterns.is_empty() {
            return Err(PyValueError::new_err("patterns list must not be empty"));
        }
        let replacements = vec![mask_token.to_owned(); patterns.len()];
        let automaton = AhoCorasickBuilder::new()
            .match_kind(MatchKind::LeftmostLongest)
            .ascii_case_insensitive(true)
            .build(&patterns)
            .map_err(|e| PyValueError::new_err(format!("invalid pattern automaton: {e}")))?;

        Ok(Self {
            automaton,
            replacements,
        })
    }

    /// Processes thousands of documents in parallel across all CPU cores with the GIL released.
    pub fn sanitize_batch(&self, py: Python<'_>, texts: Vec<String>) -> Vec<SanitizedChunk> {
        // CRITICAL: Release Python's GIL (in PyO3 0.24+, py.detach(|| ...)) before CPU work!
        py.allow_threads(|| {
            texts
                .par_iter()
                .map(|doc| {
                    let mut redacted = String::with_capacity(doc.len());
                    let mut count = 0usize;

                    self.automaton.replace_all_with(doc, &mut redacted, |mat, _, dst| {
                        count += 1;
                        dst.push_str(&self.replacements[mat.pattern().as_usize()]);
                        true
                    });

                    // Fast heuristic token upper-bound (~4 UTF-8 bytes/token or whitespace split)
                    let est_tokens = redacted.len().div_ceil(4);

                    SanitizedChunk {
                        redacted_text: redacted,
                        redaction_count: count,
                        estimated_tokens: est_tokens,
                    }
                })
                .collect()
        })
    }
}

/// Declare gil_used = false so Python 3.13t / 3.14t Free-Threaded builds NEVER re-enable the GIL!
#[pymodule(gil_used = false)]
fn fast_guardrails(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_class::<BatchRedactor>()?;
    m.add_class::<SanitizedChunk>()?;
    Ok(())
}
```

### Step 3: Strict Python Type Stubs (`fast_guardrails.pyi`) & Build Commands
Never ship an untyped native `.so` module—always commit a `.pyi` stub so `Pyright`, `Mypy`, and IDE autocomplete treat Rust types identically to native Python dataclasses:

```python
# fast_guardrails.pyi
from typing import final

@final
class SanitizedChunk:
    @property
    def redacted_text(self) -> str: ...
    @property
    def redaction_count(self) -> int: ...
    @property
    def estimated_tokens(self) -> int: ...

@final
class BatchRedactor:
    def __init__(self, patterns: list[str], mask_token: str) -> None: ...
    def sanitize_batch(self, texts: list[str]) -> list[SanitizedChunk]: ...
```

```bash
# Local development install (ALWAYS pass --release when benchmarking; debug Rust is 15-30x slower!)
maturin develop --release

# Build portable manylinux / macOS universal2 wheels for CI/CD deployment
maturin build --release --strip
```

---

## 6. Five FFI Anti-Patterns That Ruin `PyO3` Performance

1. **Calling Rust Inside a Python `for` Loop**:
   - *Anti-Pattern*: `[redactor.sanitize_one(doc) for doc in ten_thousand_docs]` crosses the FFI boundary `10,000` times, converts Python `str` headers `10,000` times, and cannot parallelize across `rayon` threads.
   - *Fix*: Always expose a **vectorized batch API** (`sanitize_batch(list[str])` or NumPy/Arrow zero-copy `PyReadonlyArray1<f32>` / Arrow C Data Interface `__arrow_c_array__`) so FFI runs **once** per request.
2. **Forgetting `py.allow_threads` (`py.detach`)**:
   - Without explicitly releasing the GIL inside `#[pymethods]`, your Rust code holds the Python GIL for the entire `4 ms` duration—blocking `asyncio` socket heartbeats and sibling Python threads!
3. **Returning Nested `dict[str, Any]` Instead of `#[pyclass(frozen)]`**:
   - Constructing `PyDict` with string keys allocates dozens of Python heap objects and hashes every key name per row. Returning a `#[pyclass(frozen)]` struct keeps fields in a compact C-layout Rust allocation and converts a field to a Python object *lazily* only if Python reads that attribute!
4. **Benchmarking Without `--release`**:
   - Unoptimized `cargo` debug builds disable LLVM vectorization, inlining, and bounds-check elision—often running *slower* than C extensions. Always benchmark with `maturin develop --release` and `lto = "fat"`.
5. **Omitting `#[pymodule(gil_used = false)]` on Python `3.13t` / `3.14t`**:
   - As detailed in [03-GO-PYTHON-RUNTIME-PROFILING-EBPF.md](03-GO-PYTHON-RUNTIME-PROFILING-EBPF.md), importing a `PyO3` extension that forgets `gil_used = false` forces free-threaded CPython to fall back to global GIL mode across the entire process! Ensure every `#[pyclass]` is either `frozen` (immutable) or wraps interior mutability in `Mutex` / `Atomic*` before marking `gil_used = false`.
