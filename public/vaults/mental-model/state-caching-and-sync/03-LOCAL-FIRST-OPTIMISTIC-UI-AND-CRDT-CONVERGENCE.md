# Sync Without Central Locks: Optimistic UI & Commutative CRDTs

> [!IMPORTANT] Mental Model Thesis
> Distributed locks turn the speed of light into UI latency; **commutativity** turns latency into pure algebra. When every mutation is modeled as an associative, commutative, and idempotent join over a semilattice ($a \sqcup b = b \sqcup a$), replicas edit at zero milliseconds while offline and converge to an **isomorphic** state without a central referee.

---

## 1. The Speed-of-Light Tax vs. Algebraic Convergence

Every round-trip between Tokyo and London burns roughly $160\,\text{ms}$ on fiber physics alone. Traditional CRUD apps masquerade as responsive by hiding that round-trip behind spinners, or paper over it with naive optimistic state that violently rolls back whenever two collaborators edit out of lockstep.

Peel back every sync engine—Figma, Linear, Yjs, Automerge, ElectricSQL—and the problem boils down to a single choice: **coordinate in time** (serialize writes through one leader lock) or **commute in math** (design operations whose arrival order cannot change the final state).

```html preview title="Join-Semilattice CRDT vs. Non-Commutative PUT"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Join-Semilattice CRDT vs. Non-Commutative PUT</title>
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
    svg { display: block; width: 100%; min-width: 984px; }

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
    <p class="eyebrow">LOCAL-FIRST SYNC · ALGEBRAIC CONVERGENCE</p>
    <h1>Join-Semilattice CRDT vs. Non-Commutative PUT</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 984 440" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="crdt-vs-put-title crdt-vs-put-desc">
        <title id="crdt-vs-put-title">Join-Semilattice CRDT vs. Non-Commutative PUT</title>
        <desc id="crdt-vs-put-desc">Side-by-side comparison showing commutative CRDT replicas converging at {x, a, b} versus wall-clock PUT clobbering concurrent writes. Key terms: skewed.</desc>
        <defs>
          <pattern id="crdt-vs-put-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="crdt-vs-put-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="crdt-vs-put-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="crdt-vs-put-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="crdt-vs-put-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#crdt-vs-put-dots)" opacity="0.55"/>
<rect class="dd-zone" x="24" y="20" width="456" height="348" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <rect class="dd-mask" x="36" y="14" width="196" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="42" y="23" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.10em" fill="#bf4520">JOIN-SEMILATTICE · a ⊔ b = b ⊔ a</text>
        <rect class="dd-zone" x="504" y="20" width="456" height="348" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <rect class="dd-mask" x="516" y="14" width="196" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="522" y="23" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.10em" fill="#5a6580">NON-COMMUTATIVE PUT · CLOBBER</text>
        <g data-motion-item data-step="1" aria-label="Step 1: Both replicas start from shared base state S0">
        <rect class="dd-mask" x="148" y="292" width="208" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="148" y="292" width="208" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
        <rect class="dd-tag-soft" x="158" y="300" width="36" height="14" rx="2" fill="none" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="176.0" y="310" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#5a6580">BASE</text>
        <text class="dd-txt-ink" x="158" y="330" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Base State S₀ = {x}</text>
        <text class="dd-txt-muted" x="158" y="344" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">common ancestor</text>
        <rect class="dd-mask" x="628" y="292" width="208" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="628" y="292" width="208" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.2"/>
        <rect class="dd-tag-soft" x="638" y="300" width="36" height="14" rx="2" fill="none" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="656.0" y="310" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#5a6580">BASE</text>
        <text class="dd-txt-ink" x="638" y="330" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Base State S₀ = {x}</text>
        <text class="dd-txt-muted" x="638" y="344" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">common ancestor</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Concurrent offline mutations diverge from S0">
        <path class="dd-line-muted" d="M 220 292 L 220 272 Q 220 264 212 264 L 144 264 Q 136 264 136 256 L 136 232" fill="none" stroke="#4f5d75" stroke-width="1.3" marker-end="url(#crdt-vs-put-arrow)"/>
        <path class="dd-line-muted" d="M 284 292 L 284 272 Q 284 264 292 264 L 360 264 Q 368 264 368 256 L 368 232" fill="none" stroke="#4f5d75" stroke-width="1.3" marker-end="url(#crdt-vs-put-arrow)"/>
        <rect class="dd-mask" x="156" y="244" width="44" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="178.0" y="253" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">+ΔA</text>
        <rect class="dd-mask" x="304" y="244" width="44" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="326.0" y="253" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">+ΔB</text>
        <rect class="dd-mask" x="44" y="168" width="184" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="44" y="168" width="184" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <rect class="dd-tag-ink" x="54" y="176" width="66" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="87.0" y="186" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#2d3142">REPLICA A</text>
        <text class="dd-txt-ink" x="54" y="206" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Alice (S₀ ⊔ ΔA)</text>
        <text class="dd-txt-muted" x="54" y="220" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">local = {x, a}</text>
        <rect class="dd-mask" x="276" y="168" width="184" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="276" y="168" width="184" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <rect class="dd-tag-ink" x="286" y="176" width="66" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="319.0" y="186" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#2d3142">REPLICA B</text>
        <text class="dd-txt-ink" x="286" y="206" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Bob (S₀ ⊔ ΔB)</text>
        <text class="dd-txt-muted" x="286" y="220" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">local = {x, b}</text>
        <path class="dd-line-muted" d="M 700 292 L 700 272 Q 700 264 692 264 L 624 264 Q 616 264 616 256 L 616 232" fill="none" stroke="#4f5d75" stroke-width="1.3" marker-end="url(#crdt-vs-put-arrow)"/>
        <path class="dd-line-muted" d="M 764 292 L 764 272 Q 764 264 772 264 L 840 264 Q 848 264 848 256 L 848 232" fill="none" stroke="#4f5d75" stroke-width="1.3" marker-end="url(#crdt-vs-put-arrow)"/>
        <rect class="dd-mask" x="636" y="244" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="660.0" y="253" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">T=101</text>
        <rect class="dd-mask" x="780" y="244" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="804.0" y="253" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">T=102</text>
        <rect class="dd-mask" x="524" y="168" width="184" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-optional" x="524" y="168" width="184" height="64" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1.2" stroke-dasharray="4,3"/>
        <rect class="dd-tag-soft" x="534" y="176" width="36" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="552.0" y="186" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#5a6580">LOST</text>
        <text class="dd-txt-ink" x="534" y="206" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">PUT {x, a} @ t=101</text>
        <text class="dd-txt-muted" x="534" y="220" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">silently overwritten</text>
        <rect class="dd-mask" x="756" y="168" width="184" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="756" y="168" width="184" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <rect class="dd-tag-muted" x="766" y="176" width="48" height="14" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="790.0" y="186" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#4f5d75">WINNER</text>
        <text class="dd-txt-ink" x="766" y="206" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">PUT {x, b} @ t=102</text>
        <text class="dd-txt-muted" x="766" y="220" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">wall-clock last write</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: CRDT replicas exchange deltas and converge to the same apex">
        <path class="dd-line-accent" d="M 136 168 L 136 148 Q 136 140 144 140 L 212 140 Q 220 140 220 132 L 220 112" fill="none" stroke="#bf4520" stroke-width="1.4" stroke-dasharray="5,3" marker-end="url(#crdt-vs-put-arrow-accent)"/>
        <path class="dd-line-accent" d="M 368 168 L 368 148 Q 368 140 360 140 L 292 140 Q 284 140 284 132 L 284 112" fill="none" stroke="#bf4520" stroke-width="1.4" stroke-dasharray="5,3" marker-end="url(#crdt-vs-put-arrow-accent)"/>
        <rect class="dd-mask" x="156" y="120" width="44" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="178.0" y="129" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#bf4520">+ΔB</text>
        <rect class="dd-mask" x="304" y="120" width="44" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="326.0" y="129" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#bf4520">+ΔA</text>
        <rect class="dd-mask" x="132" y="48" width="240" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="132" y="48" width="240" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-tag-focal" x="142" y="56" width="36" height="14" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="160.0" y="66" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#bf4520">APEX</text>
        <text class="dd-txt-ink" x="142" y="86" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Converged Apex {x, a, b}</text>
        <text class="dd-txt-muted" x="142" y="100" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">Idempotent: S ⊔ ΔA = S</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Non-commutative PUT overwrites Alice delta forever">
        <line class="dd-line-soft" x1="616" y1="168" x2="616" y2="140" stroke="#5a6580" stroke-width="1.2" stroke-dasharray="4,3"/>
        <line class="dd-line-soft" x1="604" y1="140" x2="628" y2="140" stroke="#5a6580" stroke-width="1.4"/>
        <rect class="dd-mask" x="584" y="120" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="616.0" y="129" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">DROPPED</text>
        <path class="dd-line-muted" d="M 848 168 L 848 148 Q 848 140 840 140 L 772 140 Q 764 140 764 132 L 764 112" fill="none" stroke="#4f5d75" stroke-width="1.4" marker-end="url(#crdt-vs-put-arrow)"/>
        <rect class="dd-mask" x="780" y="120" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="808.0" y="129" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">CLOBBERS</text>
        <rect class="dd-mask" x="612" y="48" width="240" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-security" x="612" y="48" width="240" height="64" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1.2" stroke-dasharray="4,4"/>
        <rect class="dd-tag-focal" x="622" y="56" width="54" height="14" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="649.0" y="66" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.08em" fill="#bf4520">CLOBBER</text>
        <text class="dd-txt-ink" x="622" y="86" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Broken State {x, b}</text>
        <text class="dd-txt-muted" x="622" y="100" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">Alice&#x27;s ΔA erased forever</text>
        </g>
        <line class="dd-rule" x1="24" y1="392" x2="960" y2="392" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="24" y="416" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" letter-spacing="0.14em" fill="#5a6580">LEGEND</text>
        <rect class="dd-box-focal" x="104" y="406" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="124" y="415" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Converged CRDT apex</text>
        <rect class="dd-box-backend" x="308" y="406" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="328" y="415" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Offline replica</text>
        <rect class="dd-box-optional" x="512" y="406" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="532" y="415" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Lost write</text>
        <rect class="dd-box-security" x="716" y="406" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="736" y="415" font-family="'Geist', system-ui, sans-serif" font-size="10" fill="#4f5d75">Clobbered state</text>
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

---

## 2. Interactive Arena: Split-Brain Offline Collaborators

Sever the trans-oceanic link below, mutate both workspaces concurrently in Tokyo and London, and drop the partition wall. Notice how operations cross the wire in **opposite orders** (`ΔA → ΔB` on Alice, `ΔB → ΔA` on Bob) yet land on the exact same canonical state—unless you switch to Naive Blob `PUT` mode.

```html preview title="Split-Brain Offline Collaborator Arena (Alice & Bob CRDT Merge)"
<style>
  :root {
    --bg-card: #f8fafc;
    --bg-elev: #ffffff;
    --bg-well: #f1f5f9;
    --ink: #0f172a;
    --ink-muted: #64748b;
    --line: #cbd5e1;
    --accent: var(--docs-accent, #0ea5e9);
    --tok: #0ea5e9;
    --lon: #8b5cf6;
    --ok: #10b981;
    --warn: #f59e0b;
    --err: #f43f5e;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-card: #0f172a;
      --bg-elev: #1e293b;
      --bg-well: #090f1d;
      --ink: #f1f5f9;
      --ink-muted: #94a3b8;
      --line: #334155;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-card: #0f172a;
    --bg-elev: #1e293b;
    --bg-well: #090f1d;
    --ink: #f1f5f9;
    --ink-muted: #94a3b8;
    --line: #334155;
  }
  body { margin: 0; padding: 6px; background: transparent; }
  .arena-shell {
    background: var(--bg-card);
    border: 1px solid var(--line);
    border-radius: 14px;
    padding: 14px;
    color: var(--ink);
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    user-select: none;
  }
  .topbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--line);
  }
  .btn-group { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .btn {
    border: 1px solid var(--line);
    background: var(--bg-elev);
    color: var(--ink);
    padding: 6px 10px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 650;
    cursor: pointer;
    transition: all 0.16s ease;
  }
  .btn:hover { border-color: var(--tok); transform: translateY(-1px); }
  .btn.wall-on {
    background: rgba(245, 158, 11, 0.15);
    border-color: var(--warn);
    color: var(--warn);
  }
  .btn.wall-off {
    background: rgba(16, 185, 129, 0.15);
    border-color: var(--ok);
    color: var(--ok);
  }
  .btn.mode-crdt {
    background: rgba(14, 165, 233, 0.14);
    border-color: var(--tok);
    color: var(--tok);
  }
  .btn.mode-lww {
    background: rgba(244, 63, 94, 0.14);
    border-color: var(--err);
    color: var(--err);
  }
  .grid-arena {
    display: grid;
    grid-template-columns: 1fr 142px 1fr;
    gap: 10px;
    align-items: stretch;
  }
  @media (max-width: 680px) {
    .grid-arena { grid-template-columns: 1fr; }
  }
  .peer-card {
    background: var(--bg-elev);
    border: 1px solid var(--line);
    border-radius: 11px;
    padding: 11px;
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  .peer-alice { border-top: 3px solid var(--tok); }
  .peer-bob { border-top: 3px solid var(--lon); }
  .peer-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12.5px;
    font-weight: 700;
  }
  .vclock {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    padding: 2px 6px;
    border-radius: 5px;
    background: var(--bg-well);
    color: var(--ink-muted);
    border: 1px solid var(--line);
  }
  .doc-box {
    background: var(--bg-well);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 8px 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .doc-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
  }
  .pill-tags { display: flex; gap: 4px; flex-wrap: wrap; }
  .tag-chip {
    font-size: 10.5px;
    font-family: ui-monospace, monospace;
    padding: 2px 6px;
    border-radius: 999px;
    background: rgba(14, 165, 233, 0.14);
    color: var(--tok);
    border: 1px solid rgba(14, 165, 233, 0.35);
  }
  .tag-empty { font-size: 11px; color: var(--ink-muted); font-style: italic; }
  .status-pill {
    font-size: 11px;
    font-weight: 700;
    padding: 1.5px 7px;
    border-radius: 6px;
    background: rgba(139, 92, 246, 0.16);
    color: var(--lon);
  }
  .op-controls {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 5px;
  }
  .op-btn {
    border: 1px solid var(--line);
    background: var(--bg-card);
    color: var(--ink);
    border-radius: 7px;
    padding: 5px 7px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    text-align: center;
    transition: background 0.14s, border-color 0.14s;
  }
  .op-btn:hover { border-color: var(--accent); background: var(--bg-well); }
  .conduit {
    background: var(--bg-well);
    border: 1px dashed var(--line);
    border-radius: 11px;
    padding: 8px 6px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    position: relative;
    overflow: hidden;
    min-height: 220px;
  }
  .wall-bar {
    width: 6px;
    flex: 1;
    margin: 6px 0;
    border-radius: 99px;
    transition: all 0.25s ease;
  }
  .wall-bar.blocked {
    background: repeating-linear-gradient(
      45deg,
      #f59e0b,
      #f59e0b 6px,
      #dc2626 6px,
      #dc2626 12px
    );
    box-shadow: 0 0 14px rgba(245, 158, 11, 0.55);
  }
  .wall-bar.open {
    width: 2px;
    background: rgba(16, 185, 129, 0.45);
  }
  .q-badge {
    font-family: ui-monospace, monospace;
    font-size: 10px;
    padding: 3px 6px;
    border-radius: 6px;
    text-align: center;
    width: 100%;
    background: var(--bg-elev);
    border: 1px solid var(--line);
  }
  .fly-packet {
    position: absolute;
    font-family: ui-monospace, monospace;
    font-size: 10px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 99px;
    pointer-events: none;
    white-space: nowrap;
    z-index: 4;
  }
  @keyframes flyRight {
    0% { transform: translateX(-52px); opacity: 0.2; }
    25% { opacity: 1; }
    100% { transform: translateX(52px); opacity: 0; }
  }
  @keyframes flyLeft {
    0% { transform: translateX(52px); opacity: 0.2; }
    25% { opacity: 1; }
    100% { transform: translateX(-52px); opacity: 0; }
  }
  .fly-r {
    top: 38%;
    background: rgba(14, 165, 233, 0.22);
    border: 1px solid var(--tok);
    color: var(--tok);
    animation: flyRight 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }
  .fly-l {
    top: 58%;
    background: rgba(139, 92, 246, 0.22);
    border: 1px solid var(--lon);
    color: var(--lon);
    animation: flyLeft 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }
  .proof-strip {
    margin-top: 10px;
    background: var(--bg-well);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 9px 12px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    font-size: 11.5px;
  }
  .verdict {
    font-family: ui-monospace, monospace;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 6px;
    font-size: 11px;
  }
  .verdict.ok { background: rgba(16, 185, 129, 0.16); color: var(--ok); }
  .verdict.drift { background: rgba(245, 158, 11, 0.16); color: var(--warn); }
  .verdict.bad { background: rgba(244, 63, 94, 0.18); color: var(--err); }
  .algebra-line {
    font-family: ui-monospace, monospace;
    font-size: 11px;
    color: var(--ink-muted);
  }
</style>

<div class="arena-shell">
  <div class="topbar">
    <div class="btn-group">
      <button type="button" id="wallBtn" class="btn wall-on">Partition Wall: OFFLINE (Click to Sync)</button>
      <button type="button" id="modeBtn" class="btn mode-crdt">Engine: Commutative CRDT</button>
    </div>
    <div class="btn-group">
      <button type="button" id="dupBtn" class="btn" title="Replay last merged op to verify a ⊔ a = a">Replay Packet (Idempotence)</button>
      <button type="button" id="resetBtn" class="btn">Reset</button>
    </div>
  </div>

  <div class="grid-arena">
    <div class="peer-card peer-alice">
      <div class="peer-head">
        <span style="color:var(--tok)">Alice · Tokyo (tok)</span>
        <span class="vclock" id="vcAlice">VC [tok:1, lon:1]</span>
      </div>
      <div class="doc-box">
        <div class="doc-row">
          <span>Priority Upvotes (PN)</span>
          <strong id="upAlice" style="font-family:monospace;font-size:14px">2</strong>
        </div>
        <div class="doc-row">
          <span>Status (LWW-HLC)</span>
          <span class="status-pill" id="stAlice">Draft</span>
        </div>
        <div class="doc-row" style="align-items:flex-start;flex-direction:column;gap:4px">
          <span>Tags (OR-Set)</span>
          <div class="pill-tags" id="tagsAlice"></div>
        </div>
      </div>
      <div class="op-controls">
        <button type="button" class="op-btn" data-peer="tok" data-op="upvote">+1 Upvote</button>
        <button type="button" class="op-btn" data-peer="tok" data-op="tag-blocker">Toggle #blocker</button>
        <button type="button" class="op-btn" data-peer="tok" data-op="tag-perf">Toggle #perf</button>
        <button type="button" class="op-btn" data-peer="tok" data-op="status">Cycle Status</button>
      </div>
    </div>

    <div class="conduit" id="conduitBox">
      <div class="q-badge" id="qTok">tok → lon: 0 queued</div>
      <div class="wall-bar blocked" id="wallBar"></div>
      <div style="font-size:10.5px;font-weight:700;color:var(--ink-muted);text-align:center" id="wallCaption">SPLIT-BRAIN</div>
      <div class="q-badge" id="qLon">lon → tok: 0 queued</div>
    </div>

    <div class="peer-card peer-bob">
      <div class="peer-head">
        <span style="color:var(--lon)">Bob · London (lon)</span>
        <span class="vclock" id="vcBob">VC [tok:1, lon:1]</span>
      </div>
      <div class="doc-box">
        <div class="doc-row">
          <span>Priority Upvotes (PN)</span>
          <strong id="upBob" style="font-family:monospace;font-size:14px">2</strong>
        </div>
        <div class="doc-row">
          <span>Status (LWW-HLC)</span>
          <span class="status-pill" id="stBob">Draft</span>
        </div>
        <div class="doc-row" style="align-items:flex-start;flex-direction:column;gap:4px">
          <span>Tags (OR-Set)</span>
          <div class="pill-tags" id="tagsBob"></div>
        </div>
      </div>
      <div class="op-controls">
        <button type="button" class="op-btn" data-peer="lon" data-op="upvote">+1 Upvote</button>
        <button type="button" class="op-btn" data-peer="lon" data-op="tag-blocker">Toggle #blocker</button>
        <button type="button" class="op-btn" data-peer="lon" data-op="tag-perf">Toggle #perf</button>
        <button type="button" class="op-btn" data-peer="lon" data-op="status">Cycle Status</button>
      </div>
    </div>
  </div>

  <div class="proof-strip">
    <span class="verdict ok" id="verdictBadge">CONVERGED · S(tok) == S(lon)</span>
    <span class="algebra-line" id="algebraLog">Try clicking +1 Upvote &amp; Toggle #blocker on BOTH sides while Offline, then Sync!</span>
  </div>
</div>

<script>
(function() {
  var STATUSES = ['Draft', 'Review', 'Ship'];
  var partitioned = true;
  var mode = 'crdt'; // 'crdt' | 'lww'
  var clockCounter = 2;
  var alice, bob, outTok, outLon, lastPacket, lostEdits;

  function freshReplica() {
    return {
      vc: { tok: 1, lon: 1 },
      pn: { tok: 1, lon: 1 },
      naiveUpvotes: 2,
      status: { val: 'Draft', ts: 1, rep: 'lon' },
      orset: {
        entries: { '#blocker': ['seed:1'] },
        tombs: {}
      },
      naiveTags: ['#blocker']
    };
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function activeTags(rep) {
    if (mode === 'lww') return rep.naiveTags.slice().sort();
    var out = [];
    Object.keys(rep.orset.entries).sort().forEach(function(tag) {
      var alive = rep.orset.entries[tag].some(function(dot) { return !rep.orset.tombs[dot]; });
      if (alive) out.push(tag);
    });
    return out;
  }

  function totalUpvotes(rep) {
    return mode === 'lww' ? rep.naiveUpvotes : (rep.pn.tok + rep.pn.lon);
  }

  function applyOp(target, op) {
    target.vc[op.origin] = Math.max(target.vc[op.origin], op.vcVal);
    if (op.kind === 'pn-inc') {
      target.pn[op.origin] = Math.max(target.pn[op.origin], op.val);
    } else if (op.kind === 'orset-add') {
      if (!target.orset.entries[op.tag]) target.orset.entries[op.tag] = [];
      if (target.orset.entries[op.tag].indexOf(op.dot) === -1) {
        target.orset.entries[op.tag].push(op.dot);
      }
    } else if (op.kind === 'orset-rem') {
      op.dots.forEach(function(d) { target.orset.tombs[d] = true; });
    } else if (op.kind === 'lww-status') {
      var cur = target.status;
      if (op.ts > cur.ts || (op.ts === cur.ts && op.origin > cur.rep)) {
        target.status = { val: op.val, ts: op.ts, rep: op.origin };
      }
    } else if (op.kind === 'blob-put') {
      if (op.ts >= target.status.ts) {
        target.naiveUpvotes = op.blob.upvotes;
        target.naiveTags = op.blob.tags.slice();
        target.status = { val: op.blob.status, ts: op.ts, rep: op.origin };
      }
    }
  }

  function spawnFlyPill(dir, label) {
    var box = document.getElementById('conduitBox');
    var el = document.createElement('div');
    el.className = 'fly-packet ' + (dir === 'r' ? 'fly-r' : 'fly-l');
    el.textContent = label;
    box.appendChild(el);
    setTimeout(function() { if (el.parentNode) el.parentNode.removeChild(el); }, 760);
  }

  function flushQueues() {
    var countTok = outTok.length;
    var countLon = outLon.length;
    if (countTok === 0 && countLon === 0) {
      render();
      return;
    }
    var concurrentPutCollision = mode === 'lww' && countTok > 0 && countLon > 0;
    if (concurrentPutCollision) lostEdits = true;
    outTok.forEach(function(op, i) {
      setTimeout(function() { spawnFlyPill('r', op.label); }, i * 90);
      applyOp(bob, op);
      lastPacket = op;
    });
    outLon.forEach(function(op, i) {
      setTimeout(function() { spawnFlyPill('l', op.label); }, i * 90);
      applyOp(alice, op);
      lastPacket = op;
    });
    outTok = [];
    outLon = [];
    render(
      mode === 'crdt'
        ? 'Synced opposite orders: Alice=(S₀⊔ΔA)⊔ΔB, Bob=(S₀⊔ΔB)⊔ΔA → exact semilattice join!'
        : concurrentPutCollision
          ? 'Blob PUT raced on wall-clock: concurrent fields were overwritten instead of merged!'
          : 'Single-writer PUT synced cleanly — mutate BOTH peers while Offline to witness LWW clobbering!'
    );
  }

  function mutate(peerId, action) {
    var src = peerId === 'tok' ? alice : bob;
    var queue = peerId === 'tok' ? outTok : outLon;
    src.vc[peerId] += 1;
    clockCounter += 1;
    var lamport = clockCounter;
    var op = null;

    if (mode === 'lww') {
      if (action === 'upvote') src.naiveUpvotes += 1;
      if (action === 'tag-blocker' || action === 'tag-perf') {
        var t = action === 'tag-blocker' ? '#blocker' : '#perf';
        var idx = src.naiveTags.indexOf(t);
        if (idx >= 0) src.naiveTags.splice(idx, 1); else src.naiveTags.push(t);
      }
      if (action === 'status') {
        var nextS = STATUSES[(STATUSES.indexOf(src.status.val) + 1) % STATUSES.length];
        src.status = { val: nextS, ts: lamport, rep: peerId };
      } else {
        src.status.ts = lamport;
      }
      op = {
        kind: 'blob-put',
        origin: peerId,
        vcVal: src.vc[peerId],
        ts: lamport,
        label: 'PUT@' + lamport,
        blob: { upvotes: src.naiveUpvotes, tags: src.naiveTags.slice(), status: src.status.val }
      };
    } else {
      if (action === 'upvote') {
        src.pn[peerId] += 1;
        op = { kind: 'pn-inc', origin: peerId, vcVal: src.vc[peerId], val: src.pn[peerId], label: 'PN[' + peerId + ']=' + src.pn[peerId] };
      } else if (action === 'tag-blocker' || action === 'tag-perf') {
        var tag = action === 'tag-blocker' ? '#blocker' : '#perf';
        var curTags = activeTags(src);
        if (curTags.indexOf(tag) >= 0) {
          var observed = (src.orset.entries[tag] || []).slice();
          observed.forEach(function(d) { src.orset.tombs[d] = true; });
          op = { kind: 'orset-rem', origin: peerId, vcVal: src.vc[peerId], tag: tag, dots: observed, label: 'rem(' + tag + ')' };
        } else {
          var dot = peerId + ':' + lamport;
          if (!src.orset.entries[tag]) src.orset.entries[tag] = [];
          src.orset.entries[tag].push(dot);
          op = { kind: 'orset-add', origin: peerId, vcVal: src.vc[peerId], tag: tag, dot: dot, label: 'add(' + tag + ')' };
        }
      } else if (action === 'status') {
        var next = STATUSES[(STATUSES.indexOf(src.status.val) + 1) % STATUSES.length];
        src.status = { val: next, ts: lamport, rep: peerId };
        op = { kind: 'lww-status', origin: peerId, vcVal: src.vc[peerId], ts: lamport, val: next, label: 'HLC(' + next + ')' };
      }
    }

    queue.push(op);
    if (!partitioned) {
      flushQueues();
    } else {
      render('Optimistic 0ms local mutation on ' + peerId + '; buffered behind partition wall.');
    }
  }

  function renderTags(elId, tags) {
    var el = document.getElementById(elId);
    el.innerHTML = '';
    if (!tags.length) {
      var sp = document.createElement('span');
      sp.className = 'tag-empty';
      sp.textContent = '(empty set)';
      el.appendChild(sp);
      return;
    }
    tags.forEach(function(t) {
      var c = document.createElement('span');
      c.className = 'tag-chip';
      c.textContent = t;
      el.appendChild(c);
    });
  }

  function sig(rep) {
    return totalUpvotes(rep) + '|' + rep.status.val + '|' + activeTags(rep).join(',');
  }

  function render(customMsg) {
    document.getElementById('vcAlice').textContent = 'VC [tok:' + alice.vc.tok + ', lon:' + alice.vc.lon + ']';
    document.getElementById('vcBob').textContent = 'VC [tok:' + bob.vc.tok + ', lon:' + bob.vc.lon + ']';
    document.getElementById('upAlice').textContent = String(totalUpvotes(alice));
    document.getElementById('upBob').textContent = String(totalUpvotes(bob));
    document.getElementById('stAlice').textContent = alice.status.val;
    document.getElementById('stBob').textContent = bob.status.val;
    renderTags('tagsAlice', activeTags(alice));
    renderTags('tagsBob', activeTags(bob));

    document.getElementById('qTok').textContent = 'tok → lon: ' + outTok.length + ' queued';
    document.getElementById('qLon').textContent = 'lon → tok: ' + outLon.length + ' queued';

    var wallBtn = document.getElementById('wallBtn');
    var wallBar = document.getElementById('wallBar');
    var wallCap = document.getElementById('wallCaption');
    if (partitioned) {
      wallBtn.className = 'btn wall-on';
      wallBtn.textContent = 'Partition Wall: OFFLINE (Click to Sync)';
      wallBar.className = 'wall-bar blocked';
      wallCap.textContent = 'SPLIT-BRAIN';
    } else {
      wallBtn.className = 'btn wall-off';
      wallBtn.textContent = 'Network: ONLINE (Live Gossip — Click to Sever)';
      wallBar.className = 'wall-bar open';
      wallCap.textContent = 'LIVE GOSSIP';
    }

    var modeBtn = document.getElementById('modeBtn');
    modeBtn.className = mode === 'crdt' ? 'btn mode-crdt' : 'btn mode-lww';
    modeBtn.textContent = mode === 'crdt' ? 'Engine: Commutative CRDT' : 'Engine: Naive Blob PUT (Data Loss)';

    var same = sig(alice) === sig(bob);
    var vBadge = document.getElementById('verdictBadge');
    if (same && lostEdits && mode === 'lww') {
      vBadge.className = 'verdict bad';
      vBadge.textContent = 'CLOBBERED · Concurrent Edits Erased!';
    } else if (same) {
      vBadge.className = 'verdict ok';
      vBadge.textContent = 'CONVERGED · S(tok) == S(lon)';
    } else {
      vBadge.className = 'verdict drift';
      vBadge.textContent = 'DIVERGED (Offline Split-Brain)';
    }

    if (customMsg) {
      document.getElementById('algebraLog').textContent = customMsg;
    }
  }

  function resetAll() {
    alice = freshReplica();
    bob = clone(alice);
    outTok = [];
    outLon = [];
    lastPacket = null;
    lostEdits = false;
    clockCounter = 2;
    render('Ready: mutate Alice & Bob concurrently while Offline, then drop the Partition Wall.');
  }

  document.querySelectorAll('.op-btn').forEach(function(b) {
    b.addEventListener('click', function() {
      mutate(b.getAttribute('data-peer'), b.getAttribute('data-op'));
    });
  });

  document.getElementById('wallBtn').addEventListener('click', function() {
    partitioned = !partitioned;
    if (!partitioned) flushQueues();
    else render('Fiber severed: both replicas continue at 0ms optimistic latency.');
  });

  document.getElementById('modeBtn').addEventListener('click', function() {
    mode = mode === 'crdt' ? 'lww' : 'crdt';
    resetAll();
  });

  document.getElementById('dupBtn').addEventListener('click', function() {
    if (!lastPacket) {
      render('Sync at least one operation first, then replay it to test idempotence.');
      return;
    }
    spawnFlyPill('r', 'DUP ' + lastPacket.label);
    spawnFlyPill('l', 'DUP ' + lastPacket.label);
    applyOp(alice, lastPacket);
    applyOp(bob, lastPacket);
    render('Replayed duplicate packet (' + lastPacket.label + '): S ⊔ Δ = S (100% idempotent, no double-counting!).');
  });

  document.getElementById('resetBtn').addEventListener('click', resetAll);
  resetAll();
})();
</script>
```

---

## 3. Optimistic UI Is a Rebase Pipeline, Not a Lie

Even without peer-to-peer gossip, client-server apps like Linear achieve instant feel by splitting **canonical** confirmed state from an **ephemeral** queue of unconfirmed optimistic mutations:

$$
\text{UI}_{\text{visible}} = \text{reduce}\!\left(S_{\text{confirmed}},\; [m_1, m_2, \dots, m_k]\right)
$$

```html preview title="Optimistic UI Is a Rebase Pipeline, Not a Lie"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Optimistic UI Is a Rebase Pipeline, Not a Lie</title>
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
      --motion-total: 4480ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Mental Model</p>
    <h1>Optimistic UI Is a Rebase Pipeline, Not a Lie</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 612" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-local-first-optimistic-ui-and-crd-0-title 03-local-first-optimistic-ui-and-crd-0-desc">
        <title id="03-local-first-optimistic-ui-and-crd-0-title">Optimistic UI Is a Rebase Pipeline, Not a Lie</title>
        <desc id="03-local-first-optimistic-ui-and-crd-0-desc">Sequence diagram for 3. Optimistic UI Is a Rebase Pipeline, Not a Lie illustrating relationships across User Input (0ms), Ephemeral Rebase Queue, Canonical Store / CRDT Log, Remote Peer / Authority.</desc>
        <defs>
          <pattern id="03-local-first-optimistic-ui-and-crd-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-local-first-optimistic-ui-and-crd-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-local-first-optimistic-ui-and-crd-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-local-first-optimistic-ui-and-crd-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-local-first-optimistic-ui-and-crd-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-local-first-optimistic-ui-and-crd-0-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="154" y1="108" x2="154" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="352" y1="108" x2="352" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="556" y1="108" x2="556" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="758" y1="108" x2="758" y2="536" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: User Input to Ephemeral Rebase Queue">
          <line class="dd-line-link" x1="154" y1="152" x2="352" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#03-local-first-optimistic-ui-and-crd-0-arrow-link)"/>
          <rect class="dd-mask" x="191" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="253" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CLICK &quot;+1 UPVOTE&quot; (…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Ephemeral Rebase Queue to User Input">
          <line class="dd-line-muted" x1="352" y1="200" x2="154" y2="200" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-local-first-optimistic-ui-and-crd-0-arrow)"/>
          <rect class="dd-mask" x="195" y="181" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="253" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RENDER S_CONFIRMED…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Ephemeral Rebase Queue to Remote Peer / Authority">
          <line class="dd-line-muted" x1="352" y1="248" x2="758" y2="248" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-local-first-optimistic-ui-and-crd-0-arrow)"/>
          <rect class="dd-mask" x="392" y="229" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="454" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ASYNC TRANSMIT OP #…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Remote Peer / Authority to Canonical Store / CRDT Log">
          <line class="dd-line-muted" x1="758" y1="296" x2="556" y2="296" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#03-local-first-optimistic-ui-and-crd-0-arrow)"/>
          <rect class="dd-mask" x="599" y="277" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="657" y="286" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CONCURRENT PEER OP…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Canonical Store / CRDT Log to Ephemeral Rebase Queue">
          <line class="dd-line-muted" x1="556" y1="344" x2="352" y2="344" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-local-first-optimistic-ui-and-crd-0-arrow)"/>
          <rect class="dd-mask" x="392" y="325" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="454" y="334" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ADVANCE S_CONFIRMED…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Ephemeral Rebase Queue to User Input">
          <line class="dd-line-accent" x1="352" y1="392" x2="154" y2="392" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-local-first-optimistic-ui-and-crd-0-arrow-accent)"/>
          <rect class="dd-mask" x="191" y="373" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="253" y="382" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REBASE [OP #42] ATO…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Remote Peer / Authority to Canonical Store / CRDT Log">
          <line class="dd-line-muted" x1="758" y1="440" x2="556" y2="440" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#03-local-first-optimistic-ui-and-crd-0-arrow)"/>
          <rect class="dd-mask" x="595" y="421" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="657" y="430" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ACK OP #42 COMMITTED</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Canonical Store / CRDT Log to Ephemeral Rebase Queue">
          <line class="dd-line-muted" x1="556" y1="488" x2="352" y2="488" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-local-first-optimistic-ui-and-crd-0-arrow)"/>
          <rect class="dd-mask" x="392" y="469" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="454" y="478" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EVICT OP #42 FROM E…</text>
        </g>
        <rect class="dd-mask" x="84" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="84" y="32" width="140" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="92" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="110" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="154" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User Input</text>
        <text class="dd-txt-muted" x="154" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">0ms</text>
        <rect class="dd-mask" x="280" y="32" width="144" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="280" y="32" width="144" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="288" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="306" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
        <text class="dd-txt-ink" x="352" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ephemeral Rebase</text>
        <text class="dd-txt-ink" x="352" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Queue</text>
        <rect class="dd-mask" x="480" y="32" width="152" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="480" y="32" width="152" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="488" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="506" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
        <text class="dd-txt-ink" x="556" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Canonical Store /</text>
        <text class="dd-txt-ink" x="556" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CRDT Log</text>
        <rect class="dd-mask" x="688" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-security" x="688" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1"/>
        <rect class="dd-tag-focal" x="696" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="712" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
        <text class="dd-txt-ink" x="758" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Remote Peer /</text>
        <text class="dd-txt-ink" x="758" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Authority</text>
        <line class="dd-rule" x1="40" y1="560" x2="920" y2="560" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="576" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="592" x2="68" y2="592" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#03-local-first-optimistic-ui-and-crd-0-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="595" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="592" x2="212" y2="592" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#03-local-first-optimistic-ui-and-crd-0-arrow)"/>
        <text class="dd-txt-muted" x="220" y="595" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="592" x2="352" y2="592" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-local-first-optimistic-ui-and-crd-0-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="595" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>8</span> of 8</span>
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

<tabs>
  <tab title="Surface Syntax Illusion (Naive Blob Clobber)">

```typescript
// ANTI-PATTERN: Overwrites remote fields & double-counts on network retry
async function upvoteNaive(issue: Issue) {
  const next = { ...issue, upvotes: issue.upvotes + 1 };
  setIssue(next); // Flickers & rolls back if another field changed remotely!
  await fetch(`/issues/${issue.id}`, { method: 'PUT', body: JSON.stringify(next) });
}
```

  </tab>
  <tab title="Underlying Invariant Reality (Semilattice Join)">

```typescript
// INVARIANT: Associative + Commutative + Idempotent join (a ⊔ b = b ⊔ a)
function joinPNCounter(a: Record<ReplicaId, number>, b: Record<ReplicaId, number>) {
  const merged = { ...a };
  for (const [replica, count] of Object.entries(b)) {
    merged[replica] = Math.max(merged[replica] ?? 0, count); // Monotonic max!
  }
  return merged; // Retrying 10x or arriving out-of-order yields identical state
}
```

  </tab>
</tabs>

---

## 4. Choosing the Right CRDT vs. Escape Hatches

CRDTs are not free magic; under the hood, every CRDT trades **metadata overhead** (vector clocks, causal dots, or tombstones) to buy lock-free **determinism**:

| Data Shape | CRDT Archetype | Algebraic Trick | Hidden Tax & Escape Hatch |
| :--- | :--- | :--- | :--- |
| **Counters / Likes** | **PN-Counter** | Separate per-replica `P` and `N` monotonic slots merged via `max` | $O(\text{replicas})$ map size; compact inactive peers via epoch snapshots |
| **Scalar Fields** | **LWW-Register (HLC)** | Hybrid Logical Clock `(hlc, replicaId)` total order | Loser field value is discarded; scope registers per-property, never per-document |
| **Tags / Membership** | **OR-Set (Add-Wins)** | Unique birth dots `(replica, seq)`; remove tombstones only observed dots | Prune tombstones once causal stability proves all replicas saw the delete |
| **Rich Text / Lists** | **Fugue / RGA / YATA** | Fractional causal tree IDs interleaving concurrent character runs | Compress run-length spans in WASM (`Yjs` / `Automerge`) to amortize RAM |

<cards cols="2">
  <card title="Where Commutative Sync Shines" icon="sparkles" badge="AP / Local-First">

Collaborative editors, issue trackers, shopping carts, canvas whiteboards, and offline mobile field tools where availability and zero-millisecond input trump global serialization. Pair local operation streams with [Immutable Append Logs & MVCC Time-Travel](./02-IMMUTABLE-APPEND-LOGS-AND-MVCC-TIME-TRAVEL.md) and [Server Cache vs. Client State (SWR)](./01-SERVER-CACHE-VS-CLIENT-STATE-STALE-WHILE-REVALIDATE.md) so causal history and remote leases never drift.

  </card>
  <card title="Where CRDTs Are a Leaky Abstraction" icon="shield" badge="CP / Linearizable">

**Never** model scarce inventory, bank balances, or seat reservations as an unguarded CRDT. Two offline ATMs withdrawing $\$80$ from a $\$100$ balance commute right into $-\$60$. Scarce invariants require a single source of truth with admission control—see [Queues, Contention & Little’s Law](./04-CONCURRENCY-CONTENTION-QUEUES-AND-LITTLES-LAW.md) and the [State, Caching & Sync Index](./00-README.md).

  </card>
</cards>
