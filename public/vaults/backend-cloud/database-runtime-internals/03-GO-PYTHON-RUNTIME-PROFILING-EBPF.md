# Go & Python Runtime Internals, Profiling & Linux eBPF

Go and Python dominate modern cloud infrastructure and AI platform backends, yet their runtimes sit at opposite ends of the concurrency and memory spectrum. Go multiplexes lightweight preemptive goroutines over a concurrent tri-color garbage collector; Python historically relied on a single-threaded cooperative `asyncio` loop or multi-process workers under the Global Interpreter Lock (GIL), and in Python `3.13t`/`3.14t` unlocked true free-threaded (`No-GIL`) execution. Mastering both runtimes—and pairing them with zero-instrumentation **Linux eBPF** observability—lets you diagnose p99.9 stalls that leave ordinary application logs completely blind.

> **Navigation**: [00-README.md](00-README.md) | Prev: [02-DISTRIBUTED-CONSISTENCY-OUTBOX-SAGA.md](02-DISTRIBUTED-CONSISTENCY-OUTBOX-SAGA.md) | Next: [04-RUST-FOR-POLYGLOT-INFRA-AND-PYO3.md](04-RUST-FOR-POLYGLOT-INFRA-AND-PYO3.md)

---

## 1. Go GMP Scheduler Internals & Container CFS Throttling

The Go runtime multiplexes $N$ user-space goroutines onto $M$ OS kernel threads across $P$ logical scheduling contexts (`GOMAXPROCS`):
- **`G` (Goroutine)**: Execution stack (starts at just **`2 KB`**, vs `1–8 MB` for an OS `pthread`), instruction pointer, and scheduling status.
- **`M` (Machine)**: Actual OS kernel thread scheduled by Linux CFS/EEVDF.
- **`P` (Processor)**: Logical token required for an `M` to execute Go code. Holds a lock-free `256`-slot local run queue (`runq`), a single high-priority `runnext` slot (for newly woken channel/RPC peers to preserve CPU cache locality), and a thread-local allocator cache (`mcache`).

```html preview title="Go GMP Scheduler Internals & Container CFS Throttling"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Go GMP Scheduler Internals &amp; Container CFS Throttling</title>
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
      --motion-total: 2800ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Go GMP Scheduler Internals &amp; Container CFS Throttling</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1072" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-go-python-runtime-profiling-ebpf-0-title 03-go-python-runtime-profiling-ebpf-0-desc">
        <title id="03-go-python-runtime-profiling-ebpf-0-title">Go GMP Scheduler Internals &amp; Container CFS Throttling</title>
        <desc id="03-go-python-runtime-profiling-ebpf-0-desc">Architecture diagram for 1. Go GMP Scheduler Internals &amp; Container CFS Throttling illustrating relationships across Global Run Queue (Mutex-Guarded) Checked every 61 ticks to prevent starvation, Integrated Netpoller (epo</desc>
        <defs>
          <pattern id="03-go-python-runtime-profiling-ebpf-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-go-python-runtime-profiling-ebpf-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-go-python-runtime-profiling-ebpf-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-go-python-runtime-profiling-ebpf-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-go-python-runtime-profiling-ebpf-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-go-python-runtime-profiling-ebpf-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 460,376 V 404 Q 460,412 452,412 H 434 Q 426,412 426,420 V 496" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-go-python-runtime-profiling-ebpf-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 740,156 V 204 Q 740,212 748,212 H 836 Q 844,212 844,220 V 592 Q 844,600 836,600 H 630 Q 622,600 622,608 V 700" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-go-python-runtime-profiling-ebpf-0-arrow)"/>
        <path class="dd-line-muted" d="M 430,564 V 608 Q 430,616 422,616 H 334 Q 326,616 326,624 V 700" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-go-python-runtime-profiling-ebpf-0-arrow)"/>
        <path class="dd-line-muted" d="M 588,768 V 798 Q 588,804 594,804 H 594 Q 600,804 600,810 V 904" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-go-python-runtime-profiling-ebpf-0-arrow)"/>
        <path class="dd-line-muted" d="M 208,176 V 220 Q 208,228 216,228 H 852 Q 860,228 860,236 V 420 Q 860,428 852,428 H 850 a 6,6 0 0,0 -12,0 H 502 Q 494,428 494,436 V 496" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#03-go-python-runtime-profiling-ebpf-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,168 V 236 Q 488,244 480,244 H 472 Q 464,244 464,252 V 312" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#03-go-python-runtime-profiling-ebpf-0-arrow)"/>
        <path class="dd-line-muted" d="M 498,564 V 624 Q 498,632 506,632 H 546 Q 554,632 554,640 V 700" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#03-go-python-runtime-profiling-ebpf-0-arrow)"/>
        <path class="dd-line-muted" d="M 330,768 V 812 Q 330,820 338,820 H 352 Q 360,820 360,828 V 888" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-go-python-runtime-profiling-ebpf-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 460,376 V 404 Q 460,412 452,412 H 434 Q 426,412 426,420 V 496"/>
        <rect class="dd-mask" x="484" y="209" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="534" y="218" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1/61 FAIRNESS C…</text>
        <rect class="dd-mask" x="400" y="200" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="440" y="209" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WAKE READY G</text>
        <rect class="dd-mask" x="506" y="592" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="554" y="601" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WORK STEAL HALF</text>
        <rect class="dd-mask" x="368" y="848" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="410" y="857" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BLOCKING CGO…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Global Run Queue (Mutex-Guarded), Integrated Netpoller (epoll / kqueue ">
          <rect class="dd-mask" x="96" y="76" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="96" y="76" width="224" height="100" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="104" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="122" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="208" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global Run Queue</text>
          <text class="dd-txt-ink" x="208" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Mutex-Guarded)</text>
          <text class="dd-txt-muted" x="208" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Checked every 61 ticks to prevent</text>
          <text class="dd-txt-muted" x="208" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">starvation</text>
          <rect class="dd-mask" x="372" y="84" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="84" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="488" y="122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Integrated Netpoller (epoll</text>
          <text class="dd-txt-ink" x="488" y="137" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">/ kqueue / io_uring)</text>
          <text class="dd-txt-muted" x="488" y="155" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Non-blocking Socket Readiness</text>
          <rect class="dd-mask" x="656" y="92" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="92" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="98" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="107" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="740" y="135" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">runnext (Hot Slot)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: runnext (Hot Slot)">
          <rect class="dd-mask" x="376" y="312" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="312" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="318" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="327" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="460" y="355" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">runnext (Hot Slot)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Local Run Queue (256 Ring Buffer)">
          <rect class="dd-mask" x="352" y="496" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="352" y="496" width="216" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="360" y="502" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="378" y="511" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="460" y="534" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Local Run Queue (256 Ring</text>
          <text class="dd-txt-ink" x="460" y="549" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Buffer)</text>
          <text class="dd-wm-accent" x="560" y="558" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Local Run Queue (Empty -&gt; Steals 50% from P0), OS Thread M0 (Executing ">
          <rect class="dd-mask" x="480" y="700" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="480" y="700" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="488" y="706" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="506" y="715" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="588" y="738" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Local Run Queue (Empty -&gt;</text>
          <text class="dd-txt-ink" x="588" y="753" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Steals 50% from P0)</text>
          <rect class="dd-mask" x="224" y="700" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="224" y="700" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="232" y="706" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="246" y="715" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="326" y="738" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OS Thread M0 (Executing</text>
          <text class="dd-txt-ink" x="326" y="753" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">G12)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: OS Thread M1 (Work-Stealing), M0 Detached with Blocked G12">
          <rect class="dd-mask" x="524" y="904" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="524" y="904" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="532" y="910" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="546" y="919" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="600" y="942" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OS Thread M1</text>
          <text class="dd-txt-ink" x="600" y="957" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Work-Stealing)</text>
          <rect class="dd-mask" x="248" y="888" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="248" y="888" width="224" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="256" y="894" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="270" y="903" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="360" y="927" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">M0 Detached with Blocked</text>
          <text class="dd-txt-ink" x="360" y="942" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">G12</text>
          <text class="dd-txt-muted" x="360" y="960" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">handoffp() moves P0 to Fresh/Idle</text>
          <text class="dd-txt-muted" x="360" y="973" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">M2!</text>
        </g>
        <line class="dd-rule" x1="40" y1="1020" x2="920" y2="1020" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1036" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-security" x="40" y="1048" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="60" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-backend" x="170" y="1048" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="190" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="285" y="1048" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="305" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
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

### Key Scheduler Invariants in Production
1. **Work-Stealing & The `schedtick % 61 == 0` Rule**: If `P0` always checked `runnext` and its local `runq` first, two ping-ponging goroutines could starve the Global Run Queue forever. Every **`61` scheduling ticks** (chosen as a prime number to avoid harmonic collisions with power-of-two loops), `findrunnable()` checks the Global Run Queue *before* the local queue. When a `P`'s local queue empties, it checks the global queue, polls `netpoll`, and finally steals **half** of a randomly chosen peer `P`'s local `runq`.
2. **Non-Blocking Netpoller vs. Blocking Syscalls**: Network sockets in Go are registered non-blocking with Linux `epoll`. Waiting on an HTTP/Postgres socket parks only `G` (`gopark`); `M` and `P` immediately run the next goroutine with **zero OS context switch**. By contrast, synchronous disk file I/O (unless `io_uring`), `cgo` calls, or blocking syscalls block the underlying `M` thread—forcing `entersyscall` / `sysmon` (`handoffp`) to detach `P` onto another OS thread.
3. **Asynchronous Signal Preemption (`SIGURG`)**: Tight pure-compute loops without function calls used to freeze Go's GC Stop-The-World phase. Since Go 1.14+, `sysmon` sends `SIGURG` to threads running a single goroutine for `> 10 ms`, preempting it at any safe instruction boundary.

### The Kubernetes CFS CPU Quota Trap
When a Go pod runs with `resources.limits.cpu: "2"` on a `64`-vCPU Kubernetes host, old Go versions (or misconfigured overrides) saw `64` host cores via `/proc/cpuinfo` and created **`64` `P`s (`GOMAXPROCS=64`)**.
- In 3 ms of wall-clock time, `32` OS threads burn `32 * 3 ms = 96 ms` of CPU time—exhausting almost the entire `200 ms` quota allotted per `100 ms` Linux CFS period (`cpu.cfs_period_us = 100000`).
- Linux CFS then **hard-throttles all container threads for the remaining `97 ms`**, turning a `2 ms` RPC into a **`99 ms` p99 tail spike** while Prometheus reports average CPU utilization at only `45%`!
- **Fix**: Go `1.25+` automatically inspects cgroup v1/v2 CPU quotas to set default `GOMAXPROCS` (`max(2, ceil(quota))`); on Go `<= 1.24`, always import `go.uber.org/automaxprocs` or pass `GOMAXPROCS` explicitly via the Kubernetes Downward API (`resourceFieldRef: limits.cpu`), or remove artificial K8s CPU `limits` while keeping accurate `requests`.

---

## 2. Go Stack Growth, Allocator Size Classes & Escape Analysis

### Contiguous Stacks & Zero-Lock `mcache` Allocation
When a goroutine overflows its `2 KB` stack, the function prologue calls `runtime.morestack`, allocates a **contiguous `4 KB` stack** (doubling up to `1 GB` max), copies existing frames, and adjusts stack-internal pointers. During GC, if `< 25%` of a stack is in use, Go shrinks it by half.

Heap allocations follow a 3-tier hierarchy modeled on TCMalloc:
1. **Tiny (`< 16 B`, pointer-free)** & **Small (`16 B .. 32 KB`, ~68 size classes)**: Served **lock-free** out of the current `P`'s `mcache` `mspan`!
2. **`mcentral`**: Shared per-size-class span list (spinlock acquired only when `mcache` refills an exhausted `8 KB+` span).
3. **`mheap`**: Page-level allocator for **Large objects (`> 32 KB`)**, requiring global/arena coordination.

> **The `noscan` Span Superpower**: Go partitions every size class into `scan` (contains pointers) and **`noscan` (zero pointers)** spans. The GC **never traverses inside `noscan` spans**! A `10 GB` in-memory cache of `map[uint64][64]byte` (`noscan` keys and values) adds virtually **`0 ms`** of GC mark overhead, whereas `map[string]*Session` (`scan` pointers) forces the GC to chase millions of heap pointers every cycle.

### Diagnosing Heap Escapes (`go build -gcflags="-m=2"`)
Stack allocation is practically free (bumping the `SP` register; freed automatically on return with zero GC pressure). A variable **escapes to the heap** whenever the compiler cannot prove at compile time that its lifetime stays within the stack frame or fits stack limits:

| Escape Pattern | Why Compiler Escapes It | Zero-Alloc Fix |
| :--- | :--- | :--- |
| Returning `*Struct` from constructor | Pointer outlives callee stack frame (`moved to heap`). | Return small/medium structs **by value** (`func New() Config`); callee writes directly into caller's stack slot! |
| Passing value to `any` / `fmt.Println` / `slog` non-typed | Interface boxing dynamically stores a pointer if type isn't devirtualized. | Use typed structured logging (`slog.Int64("id", id)` with `slog.Attr`) instead of `any` varargs on hot paths. |
| `make([]byte, dynamicLen)` | Size unknown at compile time (or exceeds `64 KB` stack cap). | Stack-allocate fixed scratch array `var buf [1024]byte` when `n <= 1024`, or borrow from `sync.Pool`. |
| Closure capturing outer variable in `go func()` | Goroutine outlives spawning stack frame. | Pass immutable values as explicit parameters `go func(id int64) { ... }(reqID)`. |

---

## 3. Go GC Pacer, `GOMEMLIMIT`, Mark Assist & `FlightRecorder`

Go uses a non-generational, non-compacting, concurrent tri-color mark-and-sweep collector with sub-millisecond STW (`100 - 400 us` to toggle the hybrid write barrier).

### Why Go Services Still Spike to `80 ms` During GC: **Mark Assist**
If STW pauses are `< 0.3 ms`, why do Go services suffer `50 - 150 ms` p99 spikes under bursty traffic? Because of **GC Mark Assist (`runtime.gcAssistAlloc`)**!
- Background GC mark workers are capped at ~`25%` of `GOMAXPROCS` CPU.
- If request handlers allocate new heap memory faster than background workers can scan live pointers, the GC Pacer **drafts the allocating request goroutine itself** to perform proportional GC marking work synchronously before `mallocgc` returns! Your user's HTTP handler literally pauses its business logic to scan heap spans.

### Tuning `GOGC` and `GOMEMLIMIT` Without Triggering a Death Spiral
The GC Pacer computes the target heap size at which each GC cycle must finish:

$$\text{TargetHeap} = \min\left(\text{GOMEMLIMIT},\; \text{LiveHeap} \times \left(1 + \frac{\text{GOGC}}{100}\right)\right)$$

- With default `GOGC=100` and no `GOMEMLIMIT`, a `4 GB` live heap waits until `8 GB` (`2x`) before finishing GC—causing sudden **Kubernetes OOMKills (`137`)** on a `6 GB` container!
- With `GOMEMLIMIT` (Go `1.19+`), Go triggers GC early as total runtime memory approaches the soft limit, preventing OOMKills while utilizing paid RAM efficiently.
- **Fatal Pitfall — The GC Death Spiral**: If actual `LiveHeap` grows to `98%` of `GOMEMLIMIT` (e.g., an unbounded in-memory cache or traffic surge), the Pacer runs GC **back-to-back continuously** (consuming up to `50%` total CPU + `Mark Assist` on every request), collapsing throughput to near zero. Go enforces a safety valve (capping GC CPU around `50%` and letting memory exceed the *soft* `GOMEMLIMIT`), which then triggers an OOMKill if `GOMEMLIMIT == cgroup limit`.
- **Golden Production Rule**: Set **`GOMEMLIMIT` to `80% - 85%` of container memory limit** (leaving `15 - 20%` headroom for OS page cache, goroutine bursts, and non-Go `mmap`/`cgo` memory) and keep `GOGC=100` (or `GOGC=200` on memory-rich nodes to halve GC frequency).

```html preview title="Go GC Pacer, GOMEMLIMIT Death Spiral & K8s CFS Quota Throttling Simulator"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --panel-alt: #f1f5f9;
    --ink: #0f172a; --muted: #475569; --border: #cbd5e1;
    --accent: var(--docs-accent, #2563eb);
    --good: #059669; --warn: #d97706; --bad: #dc2626;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
      --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
      --good: #3fb950; --warn: #d29922; --bad: #f85149;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
    --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
    --good: #3fb950; --warn: #d29922; --bad: #f85149;
  }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto; overflow-x: hidden;
    background: var(--bg); color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 12.5px; line-height: 1.4;
  }
  .wrap { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .controls {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 8px;
  }
  .presets { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; }
  .preset-btns { display: flex; flex-wrap: wrap; gap: 5px; }
  button {
    font: inherit; font-size: 11px; font-weight: 600; cursor: pointer;
    border-radius: 6px; border: 1px solid var(--border);
    background: var(--panel-alt); color: var(--ink); padding: 4px 8px;
  }
  button:hover { border-color: var(--accent); }
  button.active { background: var(--accent); color: #fff; border-color: var(--accent); }
  .sliders {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr));
    gap: 8px 14px;
  }
  .ctrl { display: flex; flex-direction: column; gap: 2px; font-variant-numeric: tabular-nums; }
  .ctrl-lbl { display: flex; justify-content: space-between; font-size: 11px; color: var(--muted); }
  .ctrl-lbl b { color: var(--ink); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  input[type="range"] { width: 100%; accent-color: var(--accent); margin: 0; cursor: pointer; }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr));
    gap: 10px;
  }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 6px;
  }
  .card-hd { display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: 12px; }
  .pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px; font-weight: 700; padding: 2px 6px; border-radius: 4px;
    font-variant-numeric: tabular-nums;
  }
  .pill.ok { background: rgba(5,150,105,0.14); color: var(--good); }
  .pill.warn { background: rgba(217,119,6,0.15); color: var(--warn); }
  .pill.bad { background: rgba(220,38,38,0.16); color: var(--bad); }
  .status {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px; padding: 6px 8px; border-radius: 6px;
    background: var(--panel-alt); border-left: 3px solid var(--accent);
    font-variant-numeric: tabular-nums;
  }
  svg text { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
</style>
</head>
<body>
<div class="wrap">
  <div class="controls">
    <div class="presets">
      <div class="preset-btns">
        <button id="pGolden" class="active">Golden Prod (82% GOMEMLIMIT)</button>
        <button id="pOom">No GOMEMLIMIT (OOMKill 137)</button>
        <button id="pSpiral">GC Death Spiral (96% Heap)</button>
        <button id="pCfs">K8s CFS Quota Trap (64P / 2 CPU)</button>
      </div>
      <span class="pill ok" id="p99Badge">Est. p99 RPC: 3.1 ms</span>
    </div>
    <div class="sliders">
      <div class="ctrl">
        <div class="ctrl-lbl"><span>Live Heap (scan)</span><b id="vLive">2.2 GB</b></div>
        <input type="range" id="sLive" min="0.8" max="5.6" step="0.2" value="2.2" />
      </div>
      <div class="ctrl">
        <div class="ctrl-lbl"><span>GOGC (%)</span><b id="vGogc">100%</b></div>
        <input type="range" id="sGogc" min="50" max="300" step="25" value="100" />
      </div>
      <div class="ctrl">
        <div class="ctrl-lbl"><span>GOMEMLIMIT (6GB Pod)</span><b id="vLim">4.9 GB</b></div>
        <input type="range" id="sLim" min="2.4" max="8.0" step="0.1" value="4.9" />
      </div>
      <div class="ctrl">
        <div class="ctrl-lbl"><span>GOMAXPROCS (limits.cpu=2)</span><b id="vProcs">2 P</b></div>
        <input type="range" id="sProcs" min="2" max="64" step="2" value="2" />
      </div>
    </div>
  </div>

  <div class="grid">
    <div class="card">
      <div class="card-hd">
        <span>Heap Sawtooth &amp; GC Pacer (Container Limit = 6.0 GB)</span>
        <span class="pill ok" id="gcBadge">Mark Assist: 0.2 ms</span>
      </div>
      <svg id="gcSvg" viewBox="0 0 440 210" width="100%" height="auto" role="img" aria-label="Go GC Pacer heap sawtooth chart showing LiveHeap, TargetHeap, GOMEMLIMIT, and 6 GB container OOM threshold"></svg>
    </div>

    <div class="card">
      <div class="card-hd">
        <span>Linux 100ms CFS Period (cpu.max = 200ms / 100ms)</span>
        <span class="pill ok" id="cfsBadge">Throttled: 0 ms</span>
      </div>
      <svg id="cfsSvg" viewBox="0 0 440 210" width="100%" height="auto" role="img" aria-label="Kubernetes Linux CFS 100ms CPU quota timeline showing thread parallelism versus throttling stall"></svg>
    </div>
  </div>

  <div class="status" id="diagText"></div>
</div>

<script>
(function() {
  var sLive = document.getElementById('sLive');
  var sGogc = document.getElementById('sGogc');
  var sLim = document.getElementById('sLim');
  var sProcs = document.getElementById('sProcs');
  var presetBtns = document.querySelectorAll('.preset-btns button');

  function clearActivePreset() {
    for (var i = 0; i < presetBtns.length; i++) presetBtns[i].classList.remove('active');
  }

  function applyPreset(id, live, gogc, lim, procs) {
    clearActivePreset();
    document.getElementById(id).classList.add('active');
    sLive.value = live; sGogc.value = gogc; sLim.value = lim; sProcs.value = procs;
    render();
  }

  document.getElementById('pGolden').addEventListener('click', function() { applyPreset('pGolden', 2.2, 100, 4.9, 2); });
  document.getElementById('pOom').addEventListener('click', function() { applyPreset('pOom', 3.6, 100, 8.0, 2); });
  document.getElementById('pSpiral').addEventListener('click', function() { applyPreset('pSpiral', 4.7, 100, 4.9, 2); });
  document.getElementById('pCfs').addEventListener('click', function() { applyPreset('pCfs', 2.2, 100, 4.9, 64); });

  [sLive, sGogc, sLim, sProcs].forEach(function(el) {
    el.addEventListener('input', function() { clearActivePreset(); render(); });
  });

  function yForGb(gb) {
    // Plot Y: 0 GB -> 186, 8.2 GB -> 16
    return Math.round(186 - (gb / 8.2) * 170);
  }

  function render() {
    var live = parseFloat(sLive.value);
    var gogc = parseInt(sGogc.value, 10);
    var limRaw = parseFloat(sLim.value);
    var limOff = limRaw >= 7.95;
    var gomemlimit = limOff ? Infinity : limRaw;
    var procs = parseInt(sProcs.value, 10);
    var cgroupMem = 6.0;

    document.getElementById('vLive').textContent = live.toFixed(1) + ' GB';
    document.getElementById('vGogc').textContent = gogc + '%';
    document.getElementById('vLim').textContent = limOff ? 'OFF (Inf)' : (limRaw.toFixed(1) + ' GB');
    document.getElementById('vProcs').textContent = procs + ' P';

    var gogcTarget = live * (1 + gogc / 100);
    var rawTarget = Math.min(gomemlimit, gogcTarget);
    // GC Pacer safety valve: if live >= gomemlimit * 0.96, heap still needs minimal runway
    var effectivePeak = Math.max(live + 0.14, rawTarget);
    var headroom = effectivePeak - live;
    var oom = effectivePeak > cgroupMem;
    var spiral = !limOff && (live / gomemlimit >= 0.88);

    // Allocation rate ~ 0.8 GB/s -> cycles in 10s window
    var cycles = Math.min(26, Math.max(2, Math.round((0.8 * 10) / Math.max(0.14, headroom))));
    var assistMs = spiral ? Math.round(18 + (live / gomemlimit - 0.85) * 380) : (headroom < 0.7 ? 9.5 : 0.3);
    if (assistMs < 0.2) assistMs = 0.2;

    // CFS Throttling math: limits.cpu = 2.0 => 200ms quota per 100ms period
    // Under burst, up to min(procs, 32) threads run simultaneously
    var activeThreads = Math.min(procs, 32);
    var burnWallMs = Math.min(100, 200 / activeThreads);
    var throttledMs = Math.max(0, 100 - burnWallMs);

    var p99 = 2.8 + assistMs + throttledMs;

    // Update badges
    var gcBadge = document.getElementById('gcBadge');
    if (oom) {
      gcBadge.textContent = 'OOMKILL 137 (' + effectivePeak.toFixed(1) + 'GB > 6GB)';
      gcBadge.className = 'pill bad';
    } else if (spiral) {
      gcBadge.textContent = 'DEATH SPIRAL (Assist +' + assistMs.toFixed(0) + 'ms)';
      gcBadge.className = 'pill bad';
    } else {
      gcBadge.textContent = 'Target ' + effectivePeak.toFixed(1) + 'GB | Assist +' + assistMs.toFixed(1) + 'ms';
      gcBadge.className = headroom < 0.7 ? 'pill warn' : 'pill ok';
    }

    var cfsBadge = document.getElementById('cfsBadge');
    if (throttledMs > 25) {
      cfsBadge.textContent = 'CFS THROTTLED: ' + throttledMs.toFixed(1) + 'ms / 100ms';
      cfsBadge.className = 'pill bad';
    } else if (throttledMs > 0) {
      cfsBadge.textContent = 'CFS Stall: ' + throttledMs.toFixed(1) + 'ms';
      cfsBadge.className = 'pill warn';
    } else {
      cfsBadge.textContent = 'Zero CFS Throttling (100ms run)';
      cfsBadge.className = 'pill ok';
    }

    var p99Badge = document.getElementById('p99Badge');
    p99Badge.textContent = oom ? 'Pod CrashLoop (Exit 137)' : ('Est. p99 RPC: ' + p99.toFixed(1) + ' ms');
    p99Badge.className = 'pill ' + ((oom || p99 > 40) ? 'bad' : (p99 > 12 ? 'warn' : 'ok'));

    // Draw GC Sawtooth SVG
    var gcOut = [];
    var x0 = 42, x1 = 428, w = x1 - x0;
    gcOut.push('<rect x="' + x0 + '" y="14" width="' + w + '" height="172" fill="var(--panel-alt)" rx="4"/>');

    // OOM danger zone above 6.0 GB
    var yCgroup = yForGb(cgroupMem);
    gcOut.push('<rect x="' + x0 + '" y="14" width="' + w + '" height="' + (yCgroup - 14) + '" fill="rgba(220,38,38,0.11)"/>');
    gcOut.push('<line x1="' + x0 + '" y1="' + yCgroup + '" x2="' + x1 + '" y2="' + yCgroup + '" stroke="var(--bad)" stroke-width="1.4" stroke-dasharray="4,3"/>');
    gcOut.push('<text x="' + (x0 + 5) + '" y="' + (yCgroup - 4) + '" font-size="9" font-weight="700" fill="var(--bad)">cgroup memory.max = 6.0 GB (K8s OOMKill 137)</text>');

    // Y-axis grid labels
    [0, 2, 4, 6, 8].forEach(function(g) {
      var gy = yForGb(g);
      gcOut.push('<text x="36" y="' + (gy + 3) + '" font-size="9" fill="var(--muted)" text-anchor="end">' + g + 'G</text>');
    });

    // LiveHeap baseline fill
    var yLive = yForGb(Math.min(8.1, live));
    gcOut.push('<rect x="' + x0 + '" y="' + yLive + '" width="' + w + '" height="' + (186 - yLive) + '" fill="rgba(37,99,235,0.14)"/>');
    gcOut.push('<line x1="' + x0 + '" y1="' + yLive + '" x2="' + x1 + '" y2="' + yLive + '" stroke="var(--muted)" stroke-dasharray="2,2"/>');
    gcOut.push('<text x="' + (x1 - 5) + '" y="' + (yLive + 11) + '" font-size="8.8" fill="var(--ink)" text-anchor="end">LiveHeap = ' + live.toFixed(1) + ' GB</text>');

    // GOMEMLIMIT line if active
    if (!limOff) {
      var yLim = yForGb(Math.min(8.1, gomemlimit));
      gcOut.push('<line x1="' + x0 + '" y1="' + yLim + '" x2="' + x1 + '" y2="' + yLim + '" stroke="var(--warn)" stroke-width="1.4" stroke-dasharray="5,3"/>');
      gcOut.push('<text x="' + (x0 + 5) + '" y="' + (yLim - 4) + '" font-size="9" font-weight="700" fill="var(--warn)">GOMEMLIMIT = ' + gomemlimit.toFixed(1) + ' GB</text>');
    }

    // Sawtooth path
    var yPeak = yForGb(Math.min(8.1, effectivePeak));
    var stepW = w / cycles;
    var pts = ['M ' + x0 + ' ' + yLive];
    for (var c = 0; c < cycles; c++) {
      var sx = x0 + c * stepW;
      var peakX = sx + stepW * 0.86;
      var endX = sx + stepW;
      pts.push('L ' + peakX.toFixed(1) + ' ' + yPeak);
      pts.push('L ' + endX.toFixed(1) + ' ' + yLive);
    }
    var strokeCol = (oom || spiral) ? 'var(--bad)' : 'var(--accent)';
    gcOut.push('<path d="' + pts.join(' ') + '" fill="none" stroke="' + strokeCol + '" stroke-width="1.8"/>');
    gcOut.push('<text x="235" y="202" font-size="9" fill="var(--muted)" text-anchor="middle">10s Timeline (' + cycles + ' GC cycles | TargetHeap = min(GOMEMLIMIT, Live*(1+GOGC/100)) = ' + effectivePeak.toFixed(2) + ' GB)</text>');
    document.getElementById('gcSvg').innerHTML = gcOut.join('');

    // Draw CFS Quota SVG
    var cfsOut = [];
    var cx0 = 56, cx1 = 426, cw = cx1 - cx0;
    cfsOut.push('<rect x="' + cx0 + '" y="14" width="' + cw + '" height="172" fill="var(--panel-alt)" rx="4"/>');
    var shownRows = Math.min(8, procs);
    var rowH = Math.floor(156 / shownRows);
    var runW = (burnWallMs / 100) * cw;

    if (throttledMs > 0) {
      cfsOut.push('<rect x="' + (cx0 + runW) + '" y="14" width="' + (cw - runW) + '" height="172" fill="rgba(220,38,38,0.12)"/>');
      cfsOut.push('<line x1="' + (cx0 + runW) + '" y1="14" x2="' + (cx0 + runW) + '" y2="186" stroke="var(--bad)" stroke-width="1.4" stroke-dasharray="3,2"/>');
      cfsOut.push('<text x="' + (cx0 + runW + (cw - runW) / 2) + '" y="102" font-size="10" font-weight="700" fill="var(--bad)" text-anchor="middle">CFS THROTTLED (' + throttledMs.toFixed(1) + ' ms)</text>');
      cfsOut.push('<text x="' + (cx0 + runW + (cw - runW) / 2) + '" y="116" font-size="8.8" fill="var(--bad)" text-anchor="middle">200ms quota exhausted in ' + burnWallMs.toFixed(1) + 'ms!</text>');
    }

    for (var r = 0; r < shownRows; r++) {
      var ry = 20 + r * rowH;
      var lbl = (r === shownRows - 1 && procs > shownRows) ? ('..P' + (procs - 1)) : ('P' + r + '/M' + r);
      cfsOut.push('<text x="50" y="' + (ry + Math.min(12, rowH - 3)) + '" font-size="9" fill="var(--muted)" text-anchor="end">' + lbl + '</text>');
      cfsOut.push('<rect x="' + cx0 + '" y="' + ry + '" width="' + Math.max(3, runW - 1) + '" height="' + Math.max(8, rowH - 5) + '" rx="2" fill="var(--good)" opacity="0.85"/>');
    }

    [0, 25, 50, 75, 100].forEach(function(ms) {
      var mx = cx0 + (ms / 100) * cw;
      cfsOut.push('<text x="' + mx + '" y="202" font-size="9" fill="var(--muted)" text-anchor="middle">' + ms + 'ms</text>');
    });
    document.getElementById('cfsSvg').innerHTML = cfsOut.join('');

    // Diagnostic explanation
    var msg = '';
    if (oom) {
      msg = 'DIAGNOSIS: With GOMEMLIMIT disabled/too high, GOGC=' + gogc + '% waits until ' + effectivePeak.toFixed(2) + ' GB before finishing GC, crossing the 6.0 GB container cgroup limit -> Kernel OOMKills the Go pod (Exit 137).';
    } else if (spiral && throttledMs > 0) {
      msg = 'COMPOUND OUTAGE: LiveHeap consumes ' + Math.round((live / gomemlimit) * 100) + '% of GOMEMLIMIT (triggering back-to-back GC + ' + assistMs.toFixed(0) + 'ms Mark Assist) AND GOMAXPROCS=' + procs + ' burns 200ms CFS quota in ' + burnWallMs.toFixed(1) + 'ms!';
    } else if (spiral) {
      msg = 'GC DEATH SPIRAL: LiveHeap (' + live.toFixed(1) + ' GB) is ' + Math.round((live / gomemlimit) * 100) + '% of GOMEMLIMIT (' + gomemlimit.toFixed(1) + ' GB). Only ' + (headroom * 1024).toFixed(0) + ' MB of allocation runway remains—HTTP goroutines stall in runtime.gcAssistAlloc (+' + assistMs.toFixed(0) + ' ms).';
    } else if (throttledMs > 0) {
      msg = 'K8S CFS QUOTA TRAP: ' + activeThreads + ' OS threads burn the 200ms CPU quota in ' + burnWallMs.toFixed(1) + 'ms wall time; Linux CFS freezes ALL goroutines for the remaining ' + throttledMs.toFixed(1) + 'ms of the 100ms period! Match GOMAXPROCS to limits.cpu (Go 1.25+ default / automaxprocs).';
    } else {
      msg = 'HEALTHY OPERATING ENVELOPE: TargetHeap (' + effectivePeak.toFixed(2) + ' GB) stays safely below 6.0 GB cgroup max with ' + headroom.toFixed(2) + ' GB runway, and GOMAXPROCS=' + procs + ' matches the 2-CPU quota with 0ms CFS throttling.';
    }
    document.getElementById('diagText').textContent = msg;
  }

  render();
})();
</script>
</body>
</html>
```

### Catching Rare p99.9 Spikes in Production: Go `trace.FlightRecorder`
Standard `pprof` CPU sampling (`100 Hz`) averages over 30 seconds and completely washes out a single `180 ms` tail-latency stall. Go's **`runtime/trace.FlightRecorder`** (`golang.org/x/exp/trace` -> standard library `runtime/trace` in Go `1.25+`) maintains a `< 1%` overhead **in-memory ring buffer** of the last few seconds of exact goroutine scheduling, syscall, mutex, and `gcAssistAlloc` events—writing a snapshot to disk **only when a request actually breaches your SLA**!

```go
package observability

import (
	"net/http"
	"os"
	"runtime/trace"
	"sync/atomic"
	"time"
)

func LatencyTrapMiddleware(next http.Handler, threshold time.Duration) (http.Handler, error) {
	fr := trace.NewFlightRecorder(trace.FlightRecorderConfig{
		MinAge:   3 * time.Second,
		MaxBytes: 16 << 20, // Cap ring buffer at 16 MB in RAM
	})
	if err := fr.Start(); err != nil {
		return nil, err
	}

	var lastDumpUnixNano atomic.Int64 // Rate-limit dumps to at most 1 per minute

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)

		if elapsed := time.Since(start); elapsed > threshold {
			now := time.Now().UnixNano()
			prev := lastDumpUnixNano.Load()
			if now-prev > int64(time.Minute) && lastDumpUnixNano.CompareAndSwap(prev, now) {
				go func() {
					f, err := os.Create("/tmp/slow-request-flight-trace.out")
					if err != nil {
						return
					}
					defer f.Close()
					_, _ = fr.WriteTo(f) // Inspect via: go tool trace /tmp/slow-request-flight-trace.out
				}()
			}
		}
	}), nil
}
```

---

## 4. Python `asyncio`, `uvloop` & Event-Loop Blocking Detection

Python's `asyncio` runs a **single-threaded cooperative event loop**. Replacing the pure-Python `SelectorEventLoop` with **`uvloop`** (a Cython wrapper over Node.js's C `libuv` library—enabled via `uvicorn --loop uvloop`) delivers a **`2x - 4x` socket/HTTP throughput speedup** out of the box.

### The #1 Python Production Killer: Accidental Event-Loop Blocking
Inside an `async def` coroutine, execution yields **only** at explicit `await` expressions backed by non-blocking OS file descriptors. Calling **any** synchronous I/O or CPU-bound function (`requests.post()`, `boto3` sync client, `psycopg2`, `json.loads()` on a `15 MB` LLM batch response, `tiktoken` encoding, or `Jwt.verify`) blocks the single OS thread—**freezing health checks, SSE token streams, and all `500` concurrent requests on that worker simultaneously!**

Always deploy a lightweight **Event-Loop Lag Watchdog** alongside `loop.slow_callback_duration = 0.05`:

```python
import asyncio
import logging
import sys
import time
import traceback

logger = logging.getLogger("runtime.loop_watchdog")


async def monitor_event_loop_lag(interval: float = 0.1, threshold: float = 0.05) -> None:
    """Detects synchronous calls starving the asyncio loop (>50ms lag) in production."""
    loop = asyncio.get_running_loop()
    while True:
        expected = loop.time() + interval
        await asyncio.sleep(interval)
        lag = loop.time() - expected
        if lag > threshold:
            # Capture current stack or emit Prometheus histogram metric: asyncio_loop_lag_seconds
            logger.warning("Event loop blocked for %.1f ms (threshold %.1f ms)", lag * 1000, threshold * 1000)


# Offloading rule inside async handlers:
# 1. Sync network/disk I/O (releases GIL in C): await asyncio.to_thread(sync_s3_upload, payload)
# 2. Heavy pure-Python CPU (under classic GIL): await loop.run_in_executor(process_pool, cpu_fn, data)
#    OR run on Python 3.14t Free-Threaded / offload to Rust PyO3 with py.allow_threads()!
```

---

## 5. Python 3.13t / 3.14+ Free-Threaded (`No-GIL` / PEP 703) Internals

Classic CPython protected reference counts (`ob_refcnt`) with a single **Global Interpreter Lock (GIL)**: even with `32` `threading.Thread`s on a `32`-core server, only **one thread executed Python bytecode at a time**, switching every `5 ms` (`sys.getswitchinterval()`).

Python `3.13t` introduced experimental `--disable-gil` builds, and **Python `3.14` (`python3.14t`) promoted Free-Threaded Python to officially supported status (PEP 779)** with single-threaded overhead reduced to just **`~5% - 8%`** thanks to Python's specializing adaptive interpreter and three low-level memory breakthroughs:

1. **Biased Reference Counting**: Naive atomic `LOCK XADD` on every `Py_INCREF`/`Py_DECREF` across threads destroys L1/L2 CPU caches (`60+ ns` cache-line ping-pong). Instead, each object records its *owning thread ID*. The owning thread mutates a **local non-atomic refcount** at full single-core speed; other threads mutate a separate shared atomic field, reconciled only when the owner deallocates or hits a GC safepoint!
2. **Immortal Objects (PEP 683)**: Singletons (`None`, `True`, `False`), small integers, and interned code/string constants set a special `ob_refcnt` bit pattern that `Py_INCREF`/`Py_DECREF` treat as a no-op. Threads can read shared constants concurrently with **zero cache-line invalidation**.
3. **Per-Thread `mimalloc` Arenas & Critical Sections**: CPython replaces `pymalloc` with Microsoft's thread-caching **`mimalloc`** allocator and protects built-in containers (`dict`, `list`, `set`) via lightweight per-object locks (`Py_BEGIN_CRITICAL_SECTION`) instead of a process-wide lock.

### Choosing the Right Python Concurrency Model in 2027

| Model | RAM Overhead (8 Workers) | Shared In-Memory State | True Multi-Core CPU? | Best Production Fit |
| :--- | :--- | :--- | :--- | :--- |
| **`asyncio` + `uvloop`** (1 proc/vCPU) | Low–Medium | Per-process only | Via multi-worker Gunicorn/Uvicorn | High-concurrency I/O proxies, LLM SSE streaming gateways, DB CRUD APIs. |
| **`multiprocessing`** | Very High (`8x` copy of PyTorch/tokenizer weights unless `mmap`) | Slow (`pickle` IPC / `SharedMemory`) | Yes (separate OS processes) | Legacy GIL-bound batch jobs isolated from C-extension thread bugs. |
| **Python `3.14t` Free-Threaded** (`ThreadPoolExecutor`) | **Very Low** (`1x` shared address space!) | **Instant direct object sharing** | **Yes** (`~6.5x` speedup on 8 cores for pure Python!) | Multi-threaded data pipelines, shared-memory RAG caches, parallel agent orchestration. |
| **Rust `PyO3` + `rayon`** (Module 04) | **Minimal** (`Zero` Python object boxing) | Zero-copy Rust slices / Arrow | **Yes + SIMD (`25x - 60x` faster!)** | Hot-loop tokenizers, PII regex/AST scanners, crypto, custom vector math. |

> **Critical `3.14t` Production Pitfall — Silent GIL Re-Enablement**: If a `python3.14t` service imports *even one* transitive C/Cython extension compiled without the `Py_MOD_GIL_NOT_USED` slot, CPython logs a runtime warning and **permanently re-enables the GIL across the entire process**, instantly collapsing 16-core throughput back to 1 core! In production containers targeting No-GIL, set **`PYTHON_GIL=0`** (forces keep-disabled or fail-fast audit) and assert `assert not sys._is_gil_enabled()` at service startup!

---

## 6. Zero-Instrumentation Production Debugging with Linux eBPF

Application metrics (`Prometheus`) and distributed traces (`OpenTelemetry`) only measure code paths you explicitly wrapped. When a pod suffers mysterious `200 ms` stalls caused by noisy-neighbor EBS NVMe flushes, Linux kernel TCP SYN/data retransmits, DNS resolver packet drops, or glibc mutex contention, **eBPF (Extended Berkeley Packet Filter)** lets you run sandboxed, JIT-compiled programs directly inside the Linux kernel with **`< 1%` overhead and zero app restarts**.

```html preview title="Zero-Instrumentation Production Debugging with Linux eB"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Zero-Instrumentation Production Debugging with Linux eB</title>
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
      max-width: 2044px;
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
    svg { display: block; width: 100%; min-width: 2044px; }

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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Zero-Instrumentation Production Debugging with Linux eB</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 2044 472" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-go-python-runtime-profiling-ebpf-1-title 03-go-python-runtime-profiling-ebpf-1-desc">
        <title id="03-go-python-runtime-profiling-ebpf-1-title">Zero-Instrumentation Production Debugging with Linux eB</title>
        <desc id="03-go-python-runtime-profiling-ebpf-1-desc">Architecture diagram for 6. Zero-Instrumentation Production Debugging with Linux eB illustrating relationships across Go / Python Production Pod (Unmodified Binary + libssl.so), bpftrace / Parca / Beyla Agent Reads Maps </desc>
        <defs>
          <pattern id="03-go-python-runtime-profiling-ebpf-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-go-python-runtime-profiling-ebpf-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-go-python-runtime-profiling-ebpf-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-go-python-runtime-profiling-ebpf-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-go-python-runtime-profiling-ebpf-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-go-python-runtime-profiling-ebpf-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 1288,218 H 1318 Q 1324,218 1324,224 V 224 Q 1324,230 1330,230 H 1420" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-go-python-runtime-profiling-ebpf-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 1636,222 H 1667 Q 1672,222 1672,217 V 217 Q 1672,212 1677,212 H 1776" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-go-python-runtime-profiling-ebpf-1-arrow)"/>
        <path class="dd-line-muted" d="M 1420,206 H 1348 Q 1340,206 1340,198 V 156 Q 1340,148 1332,148 H 340 Q 332,148 332,156 V 194 Q 332,202 340,202 H 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-go-python-runtime-profiling-ebpf-1-arrow)"/>
        <path class="dd-line-muted" d="M 296,215 H 343 Q 348,215 348,220 V 221 Q 348,226 353,226 H 436" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#03-go-python-runtime-profiling-ebpf-1-arrow)"/>
        <path class="dd-line-muted" d="M 296,237 H 356 Q 364,237 364,245 V 276 Q 364,284 372,284 H 1680 Q 1688,284 1688,276 V 241 Q 1688,233 1696,233 H 1776" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#03-go-python-runtime-profiling-ebpf-1-arrow)"/>
        <path class="dd-line-muted" d="M 1776,191 H 1712 Q 1704,191 1704,183 V 140 Q 1704,132 1696,132 H 660 Q 652,132 652,140 V 195 Q 652,203 660,203 H 748" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-go-python-runtime-profiling-ebpf-1-arrow)"/>
        <path class="dd-line-muted" d="M 616,209 H 660 Q 668,209 668,217 V 217 Q 668,225 676,225 H 748" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-go-python-runtime-profiling-ebpf-1-arrow)"/>
        <path class="dd-line-muted" d="M 944,214 H 980 V 218 H 1076" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-go-python-runtime-profiling-ebpf-1-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 1288,218 H 1318 Q 1324,218 1324,224 V 224 Q 1324,230 1330,230 H 1420"/>
        <rect class="dd-mask" x="1330" y="211" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="1372" y="220" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOAD BYTECODE</text>
        <rect class="dd-mask" x="331" y="207" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="381" y="216" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TRAPS ON FUNCTI…</text>
        <rect class="dd-mask" x="976" y="265" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1026" y="274" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SYSCALLS / NETW…</text>
        <rect class="dd-mask" x="966" y="199" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1016" y="208" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AGGREGATED HIST…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Go / Python Production Pod">
          <rect class="dd-mask" x="72" y="176" width="224" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="72" y="176" width="224" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="80" y="182" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="94" y="191" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="184" y="217" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Go / Python Production Pod</text>
          <text class="dd-txt-muted" x="184" y="235" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Unmodified Binary + libssl.so)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: uprobes / uretprobes">
          <rect class="dd-mask" x="436" y="176" width="180" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="436" y="176" width="180" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="444" y="182" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="458" y="191" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="526" y="215" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">uprobes / uretprobes</text>
          <text class="dd-txt-muted" x="526" y="233" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Go Symbols, Python USDT,</text>
          <text class="dd-txt-muted" x="526" y="246" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SSL_write)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: eBPF Per-CPU Hash Maps">
          <rect class="dd-mask" x="748" y="176" width="196" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="748" y="176" width="196" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="756" y="182" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="770" y="191" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="846" y="217" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">eBPF Per-CPU Hash Maps</text>
          <text class="dd-txt-muted" x="846" y="235" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Perf / Ring Buffers</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: bpftrace / Parca / Beyla Agent">
          <rect class="dd-mask" x="1076" y="176" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="1076" y="176" width="212" height="84" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="1084" y="182" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1098" y="191" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="1182" y="214" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">bpftrace / Parca / Beyla</text>
          <text class="dd-txt-ink" x="1182" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent</text>
          <text class="dd-txt-muted" x="1182" y="247" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Reads Maps and Ring Buffers</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: eBPF Verifier (Bounds and Loop Safety)">
          <rect class="dd-mask" x="1420" y="176" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="1420" y="176" width="216" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="1428" y="182" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="1444" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="1528" y="214" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">eBPF Verifier (Bounds and</text>
          <text class="dd-txt-ink" x="1528" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Loop Safety)</text>
          <text class="dd-txt-muted" x="1528" y="247" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ Native x86_64 / ARM64 JIT</text>
          <text class="dd-wm-accent" x="1628" y="254" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: kprobes / tracepoints">
          <rect class="dd-mask" x="1776" y="168" width="212" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="1776" y="168" width="212" height="96" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="1784" y="174" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1802" y="183" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="1882" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">kprobes / tracepoints</text>
          <text class="dd-txt-muted" x="1882" y="231" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(VFS fsync, tcp_retransmit_skb,</text>
          <text class="dd-txt-muted" x="1882" y="244" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">sched_switch)</text>
        </g>
        <line class="dd-rule" x1="40" y1="420" x2="2004" y2="420" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="436" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="448" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="456" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-optional" x="155" y="448" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="175" y="456" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-focal" x="280" y="448" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="456" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

Why eBPF is safe in production: the **Kernel Verifier** statically proves every eBPF program terminates (bounded loops), never dereferences unchecked/null pointers, and never overflows its `512-byte` stack *before* JIT-compiling it to native machine instructions. Aggregating latency histograms inside **per-CPU eBPF maps** inside the kernel avoids copying millions of raw events to user space.

### Four High-Leverage Production `bpftrace` Recipes

```bash
# 1. VFS / NVMe fsync() Latency Histogram by Process (Catches EBS / Disk IOPS Throttling!)
#    Outputs a power-of-2 microsecond histogram when you press Ctrl-C.
sudo bpftrace -e '
tracepoint:ext4:ext4_sync_file_enter { @start[tid] = nsecs; }
tracepoint:ext4:ext4_sync_file_exit /@start[tid]/ {
    @fsync_us[comm] = hist((nsecs - @start[tid]) / 1000);
    delete(@start[tid]);
}'

# 2. Real-Time Kernel TCP Retransmits with PID, Process Name, and Destination IP:Port
#    Instantly distinguishes "remote service is slow" from "underlying AZ network is dropping packets"
sudo bpftrace -e '
tracepoint:tcp:tcp_retransmit_skb {
    printf("%-8d %-16s %s:%d -> %s:%d (state=%d)\n",
        pid, comm,
        ntop(args->saddr), args->sport,
        ntop(args->daddr), args->dport,
        args->state);
}'

# 3. Zero-Code TLS Cleartext Inspection via User-Space uprobe on OpenSSL (libssl.so)
#    Captures outbound HTTPS/LLM/Webhook payloads BEFORE OpenSSL encrypts them—no MITM proxy needed!
sudo bpftrace -e '
uprobe:/lib/x86_64-linux-gnu/libssl.so.3:SSL_write /comm == "python3" || comm == "envoy"/ {
    printf("[%s pid=%d] %s\n", comm, pid, str(arg1, 120));
}'

# 4. Off-CPU Scheduler Block Profiler (Finds why Go/Python threads sleep: Mutex, Disk, Epoll)
sudo bpftrace -e '
tracepoint:sched:sched_switch {
    if (args->prev_state == 2) { // TASK_UNINTERRUPTIBLE (Disk / Kernel Lock D-State!)
        @dstate_start[args->prev_pid] = nsecs;
    }
    if (@dstate_start[args->next_pid]) {
        @uninterruptible_sleep_us[args->next_comm] = hist((nsecs - @dstate_start[args->next_pid]) / 1000);
        delete(@dstate_start[args->next_pid]);
    }
}'
```

> **Note on Go `uprobe` Return Tracing (`uretprobe`)**: Never attach legacy `uretprobe`s to hot Go functions on older kernels! Because Go dynamically grows and moves goroutine stacks (`runtime.morestack`), a kernel `uretprobe` that overwrites a return address on a Go stack can **crash the Go process (`SIGSEGV`)** when the stack relocates. To measure Go function duration via eBPF safely, attach **`uprobe`s at function entry AND explicit `RET` instruction offsets** (the exact technique used by Grafana Beyla, Cilium, and OpenTelemetry eBPF Go auto-instrumentation).
