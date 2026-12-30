# Staff Backend Internals: Storage Engines, Distributed Consistency & Runtime Performance

In 2027, AI coding assistants generate CRUD endpoints, ORM migrations, and cloud boilerplate in seconds. That shift has bifurcated backend engineering compensation and career leverage: commodity API assembly is automated, while engineers who understand **storage engine mechanics, distributed failure invariants, language runtime schedulers, kernel observability, and native FFI hot paths** hold an asymmetric advantage.

When a multi-tenant AI gateway stalls at p99.9, when a Postgres cluster approaches transaction ID wraparound under 25,000 writes/sec, when a payment webhook retry double-credits a wallet, or when a Python `asyncio` service drops throughput by 10x due to a hidden GIL/event-loop stall, frameworks cannot save you. This vault is a dense, production-grade field manual designed for polyglot **Go, Python, and Java/Rust** engineers operating at—or targeting—Staff and Principal Backend / Platform levels.

---

## Curriculum Architecture & Learning Path

```html preview title="Curriculum Architecture & Learning Path"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Curriculum Architecture &amp; Learning Path</title>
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
    <h1>Curriculum Architecture &amp; Learning Path</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 888" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">Curriculum Architecture &amp; Learning Path</title>
        <desc id="00-readme-0-0-desc">Architecture diagram for Curriculum Architecture &amp; Learning Path illustrating relationships across Polyglot Backend Engineer (Go / Python / Java), 01: PostgreSQL Internals and pgvector Heap Pages, MVCC, WAL, PgBouncer, H Key terms: pinpoints.</desc>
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
        <path class="dd-line-accent" d="M 480,116 V 136 H 484 V 180" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 445,280 V 297 Q 445,300 448,300 H 448 Q 451,300 451,303 V 360" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 476,460 V 474 Q 476,480 482,480 H 482 Q 488,480 488,486 V 524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 441,624 V 640 Q 441,644 437,644 H 437 Q 433,644 433,648 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 515,280 V 311 Q 515,316 520,316 H 520 Q 525,316 525,321 V 360" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 511,624 V 660 H 507 V 704" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,116 V 136 H 484 V 180"/>
        <rect class="dd-mask" x="533" y="332" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="583" y="341" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STORAGE INVARIA…</text>
        <rect class="dd-mask" x="515" y="676" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="565" y="685" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PROFILING PINPO…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Polyglot Backend Engineer">
          <rect class="dd-mask" x="372" y="48" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="48" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Polyglot Backend Engineer</text>
          <text class="dd-txt-muted" x="480" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Go / Python / Java)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 01: PostgreSQL Internals and pgvector">
          <rect class="dd-mask" x="368" y="180" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="368" y="180" width="224" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="376" y="186" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="390" y="195" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="480" y="219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">01: PostgreSQL Internals</text>
          <text class="dd-txt-ink" x="480" y="234" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">and pgvector</text>
          <text class="dd-txt-muted" x="480" y="252" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Heap Pages, MVCC, WAL, PgBouncer,</text>
          <text class="dd-txt-muted" x="480" y="265" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Hybrid HNSW</text>
          <text class="dd-wm-accent" x="584" y="274" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 02: Distributed Consistency and Ledgers">
          <rect class="dd-mask" x="364" y="360" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="360" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="366" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="375" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="399" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">02: Distributed Consistency</text>
          <text class="dd-txt-ink" x="480" y="414" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">and Ledgers</text>
          <text class="dd-txt-muted" x="480" y="432" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Double-Entry, Outbox + CDC, Sagas,</text>
          <text class="dd-txt-muted" x="480" y="445" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Fencing Tokens</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 03: Go and Python Runtimes + Linux eBPF">
          <rect class="dd-mask" x="368" y="524" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="368" y="524" width="224" height="100" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="376" y="530" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="394" y="539" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="480" y="563" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">03: Go and Python Runtimes</text>
          <text class="dd-txt-ink" x="480" y="578" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">+ Linux eBPF</text>
          <text class="dd-txt-muted" x="480" y="596" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">GMP, GOMEMLIMIT, No-GIL 3.14t,</text>
          <text class="dd-txt-muted" x="480" y="609" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">bpftrace</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 04: Practical Rust and PyO3 Extensions">
          <rect class="dd-mask" x="364" y="704" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="704" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="710" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="719" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="743" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">04: Practical Rust and PyO3</text>
          <text class="dd-txt-ink" x="480" y="758" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Extensions</text>
          <text class="dd-txt-muted" x="480" y="776" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Zero-Copy Memory, Tokio State</text>
          <text class="dd-txt-muted" x="480" y="789" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Machines, 30x Python FFI</text>
        </g>
        <line class="dd-rule" x1="40" y1="836" x2="920" y2="836" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="852" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="864" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="872" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="864" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="872" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="864" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="872" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-optional" x="385" y="864" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="405" y="872" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

### Clickable Table of Contents

| Module | File | Core Focus | Key Production Artifacts |
| :--- | :--- | :--- | :--- |
| **01** | [01-POSTGRESQL-MVCC-WAL-AND-PGVECTOR.md](01-POSTGRESQL-MVCC-WAL-AND-PGVECTOR.md) | **Storage Engine & Vector Search** | 8 KB page layout, `xmin`/`xmax` visibility, HOT updates, XID wraparound tuning, WAL/FPW amplification, PgBouncer prepared statement multiplexing, `pgvector` HNSW iterative scans, Hybrid BM25 + Dense RRF SQL |
| **02** | [02-DISTRIBUTED-CONSISTENCY-OUTBOX-SAGA.md](02-DISTRIBUTED-CONSISTENCY-OUTBOX-SAGA.md) | **Ledgers, Outbox, Sagas & Locks** | Double-entry immutable SQL ledger, deterministic lock ordering, `SKIP LOCKED` vs CAS, Transactional Outbox + Logical WAL CDC, Saga isolation anomalies, Fencing Tokens, Stripe-grade `Idempotency-Key` state machine |
| **03** | [03-GO-PYTHON-RUNTIME-PROFILING-EBPF.md](03-GO-PYTHON-RUNTIME-PROFILING-EBPF.md) | **Runtimes, Schedulers & eBPF** | Go GMP work-stealing, CFS CPU quota throttling, escape analysis, GC Mark Assist & `GOMEMLIMIT`, Go FlightRecorder, Python `asyncio`/`uvloop` watchdog, Python 3.13t/3.14t free-threaded No-GIL internals, `bpftrace` uprobes/kprobes |
| **04** | [04-RUST-FOR-POLYGLOT-INFRA-AND-PYO3.md](04-RUST-FOR-POLYGLOT-INFRA-AND-PYO3.md) | **Rust & Native PyO3 Hot Paths** | Ownership/lifetimes mapped to Go/Java, stackless `tokio` futures vs goroutines, cancellation safety, zero-copy `serde`/`rkyv`, end-to-end 30x faster `PyO3` + `maturin` + `rayon` native Python extension |

---

## Senior vs. Staff+ Engineering Mental Models

Moving from Senior (L5) to Staff+ (L6/L7) requires shifting from *API-level usage* to *mechanical sympathy*—understanding how abstractions map to disk pages, network packets, CPU caches, and kernel syscalls.

| Dimension | Senior ("Framework Consumer") | Staff+ ("Systems Mechanic") |
| :--- | :--- | :--- |
| **PostgreSQL** | Adds B-tree indexes to slow queries; scales RDS instance size vertically when CPU hits 80%. | Designs `fillfactor` for HOT updates; eliminates `OldestXmin` blockers before XID wraparound; tunes `hnsw.iterative_scan` and WAL checkpoint intervals. |
| **Distributed State** | Wraps `db.Save()` and `kafka.Produce()` in one handler; uses Redis `SET NX EX` locks for critical sections. | Eliminates dual writes via Transactional Outbox + Logical WAL CDC; enforces monotonic Fencing Tokens on storage writes; models money as append-only double-entry postings. |
| **Go Concurrency** | Spawns goroutines freely; leaves GC at defaults until containers OOMKill in Kubernetes. | Aligns `GOMAXPROCS` with Linux CFS quotas; eliminates heap escapes on hot paths; pairs `GOMEMLIMIT` (80-85% of cgroup) with FlightRecorder ring-buffer traces to stop GC Mark Assist spikes. |
| **Python AI/Backend** | Uses FastAPI `async def` everywhere without auditing transitive sync I/O; scales horizontally with dozens of Gunicorn pods. | Runs an event-loop lag watchdog; understands Python 3.14t biased reference counting and C-extension GIL fallback hazards; offloads CPU hot loops to Rust via `PyO3` + `rayon`. |
| **Observability** | Adds structured logs and OpenTelemetry spans, then guesses when tail latency spikes outside instrumented code. | Attaches zero-overhead `bpftrace` kernel/user probes in production to measure VFS `fsync` histograms, TCP retransmits, and TLS cleartext without restarting processes. |

---

## 2027 Latency & Throughput Reference Numbers

Calibrating back-of-the-envelope architecture math requires modern hardware baselines (DDR5, PCIe Gen5 NVMe, AWS Graviton4 / AMD Turin, 25–100 GbE cloud networking):

| Operation | Typical Latency (2027 Server) | Architectural Implication |
| :--- | :--- | :--- |
| L1 / L2 Cache Reference | `0.5 ns` / `3 ns` | Keep hot state compact; avoid pointer-chasing across heap objects (Rust structs / Go value slices > Java/Python boxed objects). |
| L3 Cache Miss -> DDR5 Main RAM | `60 - 90 ns` | Cross-thread atomic refcount increments cause cache-line bouncing; explains why Python 3.14t uses *immortal objects* and *biased refcounting*. |
| Go Goroutine Context Switch | `150 - 300 ns` | ~10x cheaper than OS thread switch (`1.5 - 3 us`) because user-space `P` swaps registers without kernel ring transition. |
| Go `cgo` / Python `PyO3` FFI Call | `60 - 150 ns` | Trivial when amortized over a 1 ms batch; catastrophic if called inside a tight per-item Python loop of 1,000,000 iterations. |
| Local NVMe Gen5 Random 4 KB Read | `15 - 40 us` | Fast enough for DiskANN (`pgvectorscale`) SSD-backed vector traversal without holding 100% of embeddings in DRAM. |
| Cloud Block Storage (`io2` / `gp3`) `fsync` | `250 us - 1.5 ms` | Every synchronous Postgres `COMMIT` pays at least one WAL `fsync` unless batched via `commit_delay` or `synchronous_commit = off`. |
| Intra-AZ Network RTT | `150 - 350 us` | Chaining 20 sequential microservice RPCs adds `5 - 10 ms` at p50 and `40+ ms` at p99 due to tail amplification. |
| Cross-AZ Network RTT | `0.8 - 2.0 ms` | Synchronous quorum replication (Raft / Aurora / Patroni sync standby) sets a hard floor of ~`1.5 - 3 ms` per write transaction. |
| `pgvector` HNSW Query (10M x 1536d `halfvec`) | `2 - 6 ms` (`ef_search=80`) | Requires index graph (`~34 GB` for FP16) resident in `shared_buffers` / OS page cache to avoid random disk thrashing. |

Recall the tail-latency amplification formula when a single user request fans out sequentially or in parallel to $n$ downstream calls, each with independent 99th-percentile failure/slowness probability $p = 0.01$:

$$P(\text{at least one slow call}) = 1 - (1 - p)^n$$

At $n = 1$, only $1\%$ of requests hit the slow path. At $n = 50$ fan-out RPCs (common in chatty microservice or RAG retrieval pipelines), $1 - 0.99^{50} \approx 39.5\%$ of top-level user requests experience p99 degradation. Reducing cross-network hops (e.g., executing hybrid BM25 + HNSW RRF inside a single PostgreSQL query, or running tokenization in-process via `PyO3`) directly collapses $n$.

---

## Production Triage Decision Tree

Use this diagnostic flow when investigating p99 latency spikes, throughput cliffs, or state corruption across a polyglot backend stack:

```html preview title="Production Triage Decision Tree"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Production Triage Decision Tree</title>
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
      --motion-total: 3920ms;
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
      max-width: 1376px;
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
    svg { display: block; width: 100%; min-width: 1376px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Production Triage Decision Tree</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1376 1240" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-1-1-title 00-readme-1-1-desc">
        <title id="00-readme-1-1-title">Production Triage Decision Tree</title>
        <desc id="00-readme-1-1-desc">Architecture diagram for Production Triage Decision Tree illustrating relationships across Production Symptom: p99 Latency Cliff or State Drift, State corruption, duplicate charge, or missing downstream event?, Audit Con</desc>
        <defs>
          <pattern id="00-readme-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 688,108 V 128 H 692 V 172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 651,256 V 268 Q 651,276 643,276 H 568 Q 560,276 560,284 V 340" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 527,416 V 432 Q 527,440 519,440 H 182 Q 174,440 174,448 V 556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 564,416 V 448 Q 564,456 556,456 H 436 Q 428,456 428,464 V 556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 601,416 V 464 Q 601,472 609,472 H 688 Q 696,472 696,480 V 556" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 725,256 V 284 Q 725,292 733,292 H 780 Q 788,292 788,300 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 754,420 V 480 Q 754,488 762,488 H 960 Q 968,488 968,496 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 917,612 V 628 Q 917,636 909,636 H 174 Q 166,636 166,644 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 972,612 V 644 Q 972,652 964,652 H 432 Q 424,652 424,660 V 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1027,612 V 660 Q 1027,668 1019,668 H 708 Q 700,668 700,676 V 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 822,420 V 496 Q 822,504 830,504 H 962 a 6,6 0 0,1 12,0 H 1204 Q 1212,504 1212,512 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1185,616 V 676 Q 1185,684 1177,684 H 958 Q 950,684 950,692 V 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 923,812 V 832 Q 923,840 915,840 H 292 Q 284,840 284,848 V 932" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 985,812 V 848 Q 985,856 977,856 H 560 Q 552,856 552,864 V 932" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1239,616 V 692 Q 1239,700 1231,700 H 1208 Q 1200,700 1200,708 V 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1165,812 V 864 Q 1165,872 1157,872 H 824 Q 816,872 816,880 V 932" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1235,812 V 880 Q 1235,888 1227,888 H 1100 Q 1092,888 1092,896 V 932" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 556,988 V 1000 Q 556,1008 564,1008 H 653 Q 661,1008 661,1016 V 1068" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1096,988 V 1016 Q 1096,1024 1088,1024 H 739 Q 731,1024 731,1032 V 1068" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 651,256 V 268 Q 651,276 643,276 H 568 Q 560,276 560,284 V 340"/>
        <rect class="dd-mask" x="590" y="283" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="606" y="292" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="706" y="273" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="756" y="282" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (LATENCY / T…</text>
        <rect class="dd-mask" x="845" y="469" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="861" y="478" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="967" y="485" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1017" y="494" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (APP CPU / S…</text>
        <rect class="dd-mask" x="1034" y="665" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1068" y="674" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GO SERVICE</text>
        <rect class="dd-mask" x="1247" y="652" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1293" y="661" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PYTHON SERVICE</text>
        <rect class="dd-mask" x="558" y="1015" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="608" y="1024" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UNEXPLAINED SYS…</text>
        <rect class="dd-mask" x="864" y="1005" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="914" y="1014" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UNEXPLAINED SYS…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Production Symptom:">
          <rect class="dd-mask" x="580" y="48" width="216" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="580" y="48" width="216" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="688" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Production Symptom:</text>
          <text class="dd-txt-muted" x="688" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">p99 Latency Cliff or State Drift</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: State corruption, duplicate charge,">
          <rect class="dd-mask" x="572" y="172" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="572" y="172" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="580" y="178" width="40" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="600" y="187" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="688" y="210" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">State corruption, duplicate</text>
          <text class="dd-txt-ink" x="688" y="225" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">charge,</text>
          <text class="dd-txt-muted" x="688" y="243" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or missing downstream event?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Audit Consistency Boundaries, Is latency inside DB wait time">
          <rect class="dd-mask" x="480" y="340" width="160" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="480" y="340" width="160" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="560" y="367" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Audit Consistency</text>
          <text class="dd-txt-ink" x="560" y="382" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Boundaries</text>
          <text class="dd-txt-muted" x="560" y="400" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(See Module 02)</text>
          <rect class="dd-mask" x="680" y="336" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="680" y="336" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="688" y="342" width="40" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="708" y="351" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="788" y="374" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is latency inside DB wait</text>
          <text class="dd-txt-ink" x="788" y="389" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">time</text>
          <text class="dd-txt-muted" x="788" y="407" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or connection acquisition?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Check Dual Writes -&gt; Migrate to Outbox + CDC, Check Redis TTL Lock Race">
          <rect class="dd-mask" x="72" y="556" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="72" y="556" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="174" y="581" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Check Dual Writes -&gt;</text>
          <text class="dd-txt-ink" x="174" y="596" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Migrate to Outbox + CDC</text>
          <rect class="dd-mask" x="316" y="556" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="316" y="556" width="224" height="56" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="428" y="581" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Check Redis TTL Lock Races</text>
          <text class="dd-txt-ink" x="428" y="596" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">-&gt; Add Fencing Tokens</text>
          <rect class="dd-mask" x="580" y="556" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="580" y="556" width="232" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="696" y="581" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Check Balance Drift -&gt;</text>
          <text class="dd-txt-ink" x="696" y="596" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Enforce Double-Entry + FOR…</text>
          <rect class="dd-mask" x="852" y="552" width="232" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="852" y="552" width="232" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="968" y="578" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Audit PostgreSQL and Pooler</text>
          <text class="dd-txt-muted" x="968" y="596" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(See Module 01)</text>
          <rect class="dd-mask" x="1124" y="548" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1124" y="548" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1132" y="554" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1152" y="563" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="1212" y="585" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Which Runtime Hosts</text>
          <text class="dd-txt-muted" x="1212" y="603" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">the Degraded Service?</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Check pg_stat_activity wait_event_type, Check PgBouncer cl_waiting and ">
          <rect class="dd-mask" x="64" y="744" width="204" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="64" y="744" width="204" height="76" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="166" y="771" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Check pg_stat_activity</text>
          <text class="dd-txt-ink" x="166" y="786" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">wait_event_type</text>
          <text class="dd-txt-muted" x="166" y="804" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Lock, LWLock, IO, ClientRead)</text>
          <rect class="dd-mask" x="308" y="752" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="752" width="232" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="424" y="777" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Check PgBouncer cl_waiting</text>
          <text class="dd-txt-ink" x="424" y="792" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">and Prepared Stmt collisions</text>
          <rect class="dd-mask" x="580" y="752" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="580" y="752" width="232" height="56" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="696" y="777" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Check Dead Tuples, HOT</text>
          <text class="dd-txt-ink" x="696" y="792" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ratio, XID age, and WAL FPW…</text>
          <rect class="dd-mask" x="852" y="752" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="852" y="752" width="196" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="950" y="778" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Go Runtime Diagnostics</text>
          <text class="dd-txt-muted" x="950" y="796" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(See Module 03)</text>
          <rect class="dd-mask" x="1088" y="752" width="224" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1088" y="752" width="224" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1200" y="778" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Python Runtime Diagnostics</text>
          <text class="dd-txt-muted" x="1200" y="796" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(See Module 03 and Module 04)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Capture FlightRecorder trace and pprof alloc_space, Inspect gcAssistAll">
          <rect class="dd-mask" x="168" y="932" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="168" y="932" width="232" height="56" rx="20" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="284" y="957" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Capture FlightRecorder trace</text>
          <text class="dd-txt-ink" x="284" y="972" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">and pprof alloc_space</text>
          <rect class="dd-mask" x="440" y="932" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="440" y="932" width="224" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="552" y="957" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Inspect gcAssistAlloc,</text>
          <text class="dd-txt-ink" x="552" y="972" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GOMEMLIMIT ratio, and CFS…</text>
          <rect class="dd-mask" x="704" y="932" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="704" y="932" width="232" height="56" rx="20" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="820" y="957" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Check asyncio loop lag</text>
          <text class="dd-txt-ink" x="820" y="972" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">watchdog for sync blocking…</text>
          <rect class="dd-mask" x="976" y="932" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="976" y="932" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1092" y="957" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Profile with py-spy -&gt;</text>
          <text class="dd-txt-ink" x="1092" y="972" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Offload CPU hot path to Rus…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Attach Linux eBPF / bpftrace">
          <rect class="dd-mask" x="576" y="1068" width="224" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="576" y="1068" width="224" height="88" rx="20" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="688" y="1094" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Attach Linux eBPF /</text>
          <text class="dd-txt-ink" x="688" y="1109" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">bpftrace</text>
          <text class="dd-txt-muted" x="688" y="1127" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">VFS fsync, TCP retransmit, uprobe</text>
          <text class="dd-txt-muted" x="688" y="1140" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">histograms (Module 03)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1188" x2="1336" y2="1188" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1204" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="1216" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1224" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="1216" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1224" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="1216" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="1224" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="385" y="1216" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1224" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-optional" x="495" y="1216" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="515" y="1224" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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

---

## Four-Week Hands-On Mastery Protocol

Reading internals without observing them under synthetic load leaves fragile knowledge. Execute these four focused lab sprints on a local Linux VM or Docker environment (`--privileged` for eBPF labs):

### Week 1: PostgreSQL Storage & Vector Mechanics ([01-POSTGRESQL-MVCC-WAL-AND-PGVECTOR.md](01-POSTGRESQL-MVCC-WAL-AND-PGVECTOR.md))
1. Enable the `pageinspect` and `pg_buffercache` extensions on Postgres 17. Insert, update, and delete rows while inspecting raw `t_xmin`, `t_xmax`, `t_infomask`, and `t_ctid` chains via `heap_page_items(get_raw_page('accounts', 0))`.
2. Benchmark `pgbench` on a table with `fillfactor = 100` (indexed update) versus `fillfactor = 80` (non-indexed update) and verify `n_tup_hot_upd` in `pg_stat_user_tables`.
3. Load 1M 1536-dimensional `halfvec` embeddings, add a selective `tenant_id` filter (`0.2%` of rows), reproduce the classic HNSW under-fetching bug, and fix it with `SET LOCAL hnsw.iterative_scan = relaxed_order`.

### Week 2: Financial Ledgers, Outbox & Idempotency ([02-DISTRIBUTED-CONSISTENCY-OUTBOX-SAGA.md](02-DISTRIBUTED-CONSISTENCY-OUTBOX-SAGA.md))
1. Implement the 3-table immutable double-entry ledger (`ledger_accounts`, `journal_entries`, `ledger_postings`) and hammer concurrent bidirectional transfers (`A -> B` and `B -> A`) across 64 goroutines to verify deterministic lock ordering produces zero deadlocks and zero balance drift.
2. Build an `Idempotency-Key` middleware in Go that survives `kill -9` mid-flight via expiring recovery leases (`locked_until`) and rejects payload tampering with HTTP `422`.

### Week 3: Runtime Schedulers & Kernel eBPF ([03-GO-PYTHON-RUNTIME-PROFILING-EBPF.md](03-GO-PYTHON-RUNTIME-PROFILING-EBPF.md))
1. Run a Go HTTP server inside a container with `--cpus="1.0"` while setting `GOMAXPROCS=16`; measure p99 latency and `cpu.stat` `nr_throttled` before and after fixing `GOMAXPROCS`.
2. Trigger Go `gcAssistAlloc` by allocating large slices inside handlers with `GOMEMLIMIT` set dangerously close to live heap; capture the exact stall with Go's `trace.FlightRecorder`.
3. Run a Python `3.14t` free-threaded build alongside standard `3.14`, benchmark 8-thread CPU hashing/parsing, and inspect `bpftrace` VFS read/fsync latency histograms on the host kernel.

### Week 4: Rust & PyO3 Native Acceleration ([04-RUST-FOR-POLYGLOT-INFRA-AND-PYO3.md](04-RUST-FOR-POLYGLOT-INFRA-AND-PYO3.md))
1. Scaffold a hybrid Python/Rust package with `maturin init --bindings pyo3`.
2. Implement the batch PII redactor and token chunker in Rust using `py.allow_threads` + `rayon::par_iter()`, generate `.pyi` type stubs, and verify a 25x–40x wall-clock speedup and 10x lower p99 variance under `pytest-benchmark` / `locust`.

---

## Polyglot Runtime Selection Matrix (2027)

Modern backend and AI platform teams rarely run a monoculture. Selecting the right runtime per service boundary—or combining Python orchestration with Rust native hot paths—avoids fighting a language's memory model.

| Dimension | Go (1.24+) | Python (3.13 / 3.14t) | Java 21/25 (Virtual Threads + Generational ZGC) | Rust (`tokio` / `PyO3`) |
| :--- | :--- | :--- | :--- | :--- |
| **Concurrency Model** | Preemptive stackful goroutines (`GMP` scheduler, 2 KB stack) | `asyncio` (`uvloop`) cooperative OR `3.14t` OS threads (No-GIL) | Project Loom Virtual Threads (`Continuation` mounted on ForkJoinPool) | Stackless `Future` state machines polled by `tokio` work-stealing runtime |
| **Idle Pod Memory (RSS)** | `20 - 45 MB` | `60 - 150 MB` (`300 MB+` with ML libs) | `220 - 500 MB` (unless GraalVM Native Image) | `8 - 20 MB` |
| **Cold-Start Latency** | `15 - 50 ms` | `200 - 1,200 ms` (import graph bound) | `1.5 - 4.0 s` (JIT warmup required for peak QPS) | `5 - 20 ms` |
| **p99.9 Tail Determinism** | High (`< 1 ms` GC pauses, watch out for Mark Assist) | Moderate (interpreter overhead, C-ext GIL locks, refcount churn) | High with Generational ZGC (`< 1 ms` pauses, higher RAM overhead) | Extreme (zero GC, deterministic RAII `Drop`, predictable cache locality) |
| **Sweet-Spot Tier** | Control planes, API gateways, billing ledgers, K8s operators, CDC workers | AI/LLM agent orchestration, RAG pipelines, eval harnesses, data workflows | Enterprise core banking, Kafka Streams/Flink stateful stream processing | L4/L7 proxies, storage engines, WASM sandboxes, `PyO3` Python native extensions |

---

## Timeout Hierarchy & Capacity Sizing Formulas

Two quantitative formulas prevent 80% of cascading microservice outages before a single line of code reaches production:

### 1. Strict Monotonic Timeout Cascade
Every hop from the edge down to the storage engine must enforce a strictly tighter deadline than its caller, leaving budget for error serialization and retry backoff:

$$T_{\text{CDN / Ingress}} > T_{\text{API Gateway}} > T_{\text{Service Handler}} > T_{\text{Pool Acquire}} + T_{\text{DB statement\_timeout}}$$

Concrete production baseline for a synchronous user-facing API:
- Edge / Load Balancer idle timeout: `15,000 ms`
- API Gateway route timeout: `5,000 ms`
- Upstream RPC client deadline (`context.WithTimeout`): `2,000 ms`
- Connection pool acquisition wait (`pool_timeout`): `250 ms`
- PostgreSQL `statement_timeout`: `1,500 ms` and `idle_in_transaction_session_timeout`: `5,000 ms`

**Failure Mode**: When `statement_timeout` is unset (`0`) while the HTTP client times out at `2,000 ms` and retries 3 times, a single slow sequential scan spawns 4 concurrent runaway Postgres queries, exhausting all database CPU cores within seconds.

### 2. Little's Law & Database Pool Sizing
By Little's Law, average in-flight concurrency $L$ equals arrival rate $\lambda$ multiplied by mean service time $W$:

$$L = \lambda \times W$$

If an API handles $\lambda = 4,000\text{ req/s}$ and each request holds a Postgres transaction for $W = 5\text{ ms}$ (`0.005 s`), you only need $L = 4,000 \times 0.005 = 20$ active database server connections! Sizing `max_connections = 2000` directly on Postgres wastes ~`15 GB` of backend RSS and degrades `ProcArray` snapshot scans. Instead:
- Keep active PostgreSQL server connections bounded near:
  $$\text{ServerPoolSize} \approx (\text{vCPU} \times 2) + \text{Effective I/O Parallelism}$$
  (typically `64` to `200` server connections on a 32-vCPU NVMe instance).
- Multiplex `5,000+` application pod connections onto those `100` Postgres server connections through **PgBouncer in `transaction` mode** (covered in depth in [01-POSTGRESQL-MVCC-WAL-AND-PGVECTOR.md](01-POSTGRESQL-MVCC-WAL-AND-PGVECTOR.md)).

---

## Production Triage & Pre-Launch Audit Checklist

Before signing off on any tier-0 backend architecture review, verify every item below:

| Layer | Pre-Launch Invariant | Reference Module |
| :--- | :--- | :--- |
| **Postgres Storage** | High-update tables set `fillfactor` (`70–85`), index columns avoid volatile status flags, and `autovacuum_vacuum_scale_factor` is tuned (`0.01–0.02`) instead of the `0.20` default. | [01-POSTGRESQL-MVCC-WAL-AND-PGVECTOR.md](01-POSTGRESQL-MVCC-WAL-AND-PGVECTOR.md) |
| **Connection Pooling** | Transaction-mode PgBouncer has `max_prepared_statements` enabled (or driver prepared statements disabled), and `SET LOCAL` replaces session-level `SET`. | [01-POSTGRESQL-MVCC-WAL-AND-PGVECTOR.md](01-POSTGRESQL-MVCC-WAL-AND-PGVECTOR.md) |
| **Vector Retrieval** | Multi-tenant `pgvector` queries enable `hnsw.iterative_scan = relaxed_order` and combine dense cosine similarity with BM25 via RRF in a single SQL CTE. | [01-POSTGRESQL-MVCC-WAL-AND-PGVECTOR.md](01-POSTGRESQL-MVCC-WAL-AND-PGVECTOR.md) |
| **Money & State** | Balances are never mutated without an immutable `ledger_postings` entry; multi-row locks sort `account_id ASC`; no handler dual-writes to DB and Kafka without an Outbox. | [02-DISTRIBUTED-CONSISTENCY-OUTBOX-SAGA.md](02-DISTRIBUTED-CONSISTENCY-OUTBOX-SAGA.md) |
| **Idempotency** | Mutating endpoints require `Idempotency-Key`, store SHA-256 request payload hashes, and enforce monotonic fencing tokens on distributed lease writes. | [02-DISTRIBUTED-CONSISTENCY-OUTBOX-SAGA.md](02-DISTRIBUTED-CONSISTENCY-OUTBOX-SAGA.md) |
| **Go / Python Runtime** | Go pods set `GOMAXPROCS` from cgroup CPU quota and `GOMEMLIMIT` to `80–85%` of container memory; Python `asyncio` pods run an event-loop lag monitor and isolate CPU hot paths. | [03-GO-PYTHON-RUNTIME-PROFILING-EBPF.md](03-GO-PYTHON-RUNTIME-PROFILING-EBPF.md) |
| **Native Acceleration** | Python CPU bottlenecks (`> 20%` flamegraph share in serialization, regex, tokenization, crypto) batch inputs across FFI into a GIL-free `PyO3` + `rayon` Rust extension. | [04-RUST-FOR-POLYGLOT-INFRA-AND-PYO3.md](04-RUST-FOR-POLYGLOT-INFRA-AND-PYO3.md) |

---

## Staff+ RFC & Deep-Dive Calibration Rubric

When defending a system design RFC or interviewing at L6/Staff+ level, reviewers probe past surface buzzwords for mechanical proof:

| Topic | Weak / Surface Answer (L4–L5) | Staff+ Answer With Mechanical Proof (L6+) |
| :--- | :--- | :--- |
| **Database Scaling** | "We will add read replicas and put Redis in front of Postgres when writes get slow." | "Read replicas still replay 100% of primary WAL; our bottleneck is Cold Update index write amplification across 7 B-trees. Dropping the `updated_at` index and setting `fillfactor = 80` converts 92% of writes to HOT updates with on-page pruning." |
| **Event-Driven Reliability** | "We publish a Kafka event right after `tx.Commit()`, with 3 producer retries." | "Local retries fail if the pod OOMKills between `Commit()` and broker ack. We emit `pg_logical_emit_message` inside the same Postgres transaction and stream committed WAL via Debezium, paired with an idempotent consumer `inbox_events` key." |
| **Vector RAG Multi-Tenancy** | "We store embeddings in `pgvector` HNSW and filter `WHERE org_id = ?`." | "Selective `WHERE` predicates starve standard HNSW post-filtering; we switch to `halfvec(1536)` (halving RAM to 39 GB/10M vectors), enable `hnsw.iterative_scan = relaxed_order`, and fuse BM25 + cosine ranks via RRF in one CTE." |
| **Polyglot Performance** | "Python is slow so let's rewrite our entire AI gateway microservice in Rust." | "88% of gateway time is network I/O where `uvloop` is already fast; `py-spy` shows 90% of CPU is in PII regex and chunking. Extracting just that 120-line module into `PyO3` + `rayon` with `py.allow_threads` cuts pod count by 6x in 3 days instead of a 4-month service rewrite." |

---

## Cross-Cutting Architectural Principles

1. **Append-Only Beats In-Place Mutation**: Postgres MVCC tuples, WAL segments, double-entry ledger postings, and CDC event streams all rely on immutable facts. When you mutate state in place without a log, you forfeit auditability, crash recovery, and lock-free read concurrency.
2. **Batch Across Boundaries**: Whether crossing disk (`fsync` group commit), network (SQL CTE combining BM25 + vector RRF instead of two client round-trips), or language FFI (passing a `Vec<String>` batch into `PyO3` instead of calling Rust per token), amortizing boundary crossings is the single cleanest 10x optimization.
3. **Bound Every Queue and Lease**: Unbounded connection pools saturate Postgres `ProcArray`; unbounded goroutine spawns trigger OOMKills; unbounded `IDLE IN TRANSACTION` sessions halt autovacuum; lease locks without monotonic fencing tokens corrupt storage under GC pauses. Every resource needs an explicit capacity limit, timeout, and backpressure signal.
