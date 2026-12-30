# Turning Mental Models into Agent Prompts, Types & Harnesses

> [!TIP]
> **Mental Model Thesis**: An AI coding agent is a high-velocity stochastic compiler over your specification: feed it a vague vibe, and it will synthesize the median GitHub race condition at a thousand tokens per second. In the post-syntax era, human leverage shifts from typing control flow to reifying **irreducible invariants** across canonical prompts, algebraic types, and deterministic verification harnesses.

---

## 1. Why Vibe Prompts Drift Into Production Landmines

Ask an unguided coding agent for a "wallet endpoint," and its autoregressive weights gravitate toward tutorial-grade happy paths—mutable floating-point columns, unguarded `READ COMMITTED` reads, and retry handlers that silently double-charge on network timeouts. Syntax compiles on the first try, unit tests paper over concurrency seams, and six weeks later a thundering herd pushes balances out of lockstep.

Mental models compress a combinatorial explosion of failure states into **four or five canonical nouns**. Naming *double-entry immutable ledger*, *idempotent mutation key*, or *commutative CRDT op-log* collapses ambiguous probability mass before a single token of implementation is emitted—and pairing that vocabulary with algebraic types and deterministic hooks turns probabilistic generation into verifiable engineering.

```html preview title="Why Vibe Prompts Drift Into Production Landmines"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Why Vibe Prompts Drift Into Production Landmines</title>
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
    <p class="eyebrow">Architecture · Mental Model</p>
    <h1>Why Vibe Prompts Drift Into Production Landmines</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 792" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-steering-ai-agents-with-architect-0-title 04-steering-ai-agents-with-architect-0-desc">
        <title id="04-steering-ai-agents-with-architect-0-title">Why Vibe Prompts Drift Into Production Landmines</title>
        <desc id="04-steering-ai-agents-with-architect-0-desc">Architecture diagram for 1. Why Vibe Prompts Drift Into Production Landmines illustrating relationships across Human Mental Model (Conservation Laws &amp; Pareto Coordinates), Invariant Prompt Spec (Canonical Nouns + Explici Key terms: Counterexample.</desc>
        <defs>
          <pattern id="04-steering-ai-agents-with-architect-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-steering-ai-agents-with-architect-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-steering-ai-agents-with-architect-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-steering-ai-agents-with-architect-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-steering-ai-agents-with-architect-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-steering-ai-agents-with-architect-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 425,104 V 116 Q 425,124 417,124 H 216 Q 208,124 208,132 V 200" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-steering-ai-agents-with-architect-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,104 V 140 H 484 V 200" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-steering-ai-agents-with-architect-0-arrow)"/>
        <path class="dd-line-muted" d="M 535,104 V 148 Q 535,156 543,156 H 744 Q 752,156 752,164 V 200" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-steering-ai-agents-with-architect-0-arrow)"/>
        <path class="dd-line-muted" d="M 212,256 V 268 Q 212,276 220,276 H 468 Q 476,276 476,284 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-steering-ai-agents-with-architect-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,256 V 284 Q 488,292 496,292 H 523 Q 531,292 531,300 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-steering-ai-agents-with-architect-0-arrow)"/>
        <path class="dd-line-accent" d="M 472,424 V 436 Q 472,444 480,444 H 484 Q 492,444 492,452 V 520" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-steering-ai-agents-with-architect-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 756,256 V 300 Q 756,308 764,308 H 880 Q 888,308 888,316 V 452 Q 888,460 880,460 H 553 Q 545,460 545,468 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-steering-ai-agents-with-architect-0-arrow)"/>
        <path class="dd-line-muted" d="M 439,520 V 484 Q 439,476 431,476 H 80 Q 72,476 72,468 V 332 Q 72,324 80,324 H 413 Q 421,324 421,332 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-steering-ai-agents-with-architect-0-arrow)"/>
        <path class="dd-line-muted" d="M 468,588 V 601 Q 468,608 475,608 H 475 Q 482,608 482,615 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-steering-ai-agents-with-architect-0-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 472,424 V 436 Q 472,444 480,444 H 484 Q 492,444 492,452 V 520"/>
        <rect class="dd-mask" x="206" y="457" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="256" y="466" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VIOLATION: COUN…</text>
        <rect class="dd-mask" x="490" y="624" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="538" y="633" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ALL INVARIANTS…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Human Mental Model (Conservation Laws &amp; Pareto…">
          <rect class="dd-mask" x="364" y="48" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="48" width="232" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Human Mental Model</text>
          <text class="dd-txt-ink" x="480" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Conservation Laws &amp; Pareto…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Invariant Prompt Spec (Canonical Nouns + Explicit…, Algebraic Domain Ty">
          <rect class="dd-mask" x="92" y="200" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="92" y="200" width="232" height="56" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="208" y="225" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Invariant Prompt Spec</text>
          <text class="dd-txt-ink" x="208" y="240" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Canonical Nouns + Explicit…</text>
          <rect class="dd-mask" x="364" y="200" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="200" width="232" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="225" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Algebraic Domain Types</text>
          <text class="dd-txt-ink" x="480" y="240" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Illegal States Unrepresent…</text>
          <rect class="dd-mask" x="636" y="200" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="636" y="200" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="752" y="225" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Deterministic Harness</text>
          <text class="dd-txt-ink" x="752" y="240" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Property Tests + AST Lint…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: AI Coding Agent (High-Velocity Candidate Sy…">
          <rect class="dd-mask" x="364" y="368" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="368" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="393" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AI Coding Agent</text>
          <text class="dd-txt-ink" x="480" y="408" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(High-Velocity Candidate Sy…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Compiler + Property Test + Hook Gate">
          <rect class="dd-mask" x="368" y="520" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="368" y="520" width="224" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="376" y="526" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="396" y="535" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="558" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Compiler + Property Test +</text>
          <text class="dd-txt-ink" x="480" y="573" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hook Gate</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Production-Safe Module (Bounded Blast Radius)">
          <rect class="dd-mask" x="384" y="652" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="652" width="196" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="677" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Production-Safe Module</text>
          <text class="dd-txt-ink" x="482" y="692" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Bounded Blast Radius)</text>
        </g>
        <line class="dd-rule" x1="40" y1="740" x2="920" y2="740" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="756" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="768" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="776" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="768" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="776" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-store" x="265" y="768" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="776" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="768" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="776" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

---

## 2. Live Studio: Prompt-to-Architecture Trajectory Simulator

Select any of three real engineering tasks below, then toggle between the **Vibe Prompt** and the **Mental-Model Prompt** (side by side) to watch how stochastic agent rollouts propagate through state space—either detonating red production landmines or locking onto a narrow emerald manifold guarded by **Types + Property Tests + Hooks**.

```html preview title="Prompt-to-Architecture Trajectory Simulator: Vibe Prompt vs Mental-Model Specification"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg-card: #f8fafc;
    --bg-stage: #f1f5f9;
    --bg-elev: #ffffff;
    --fg-main: #0f172a;
    --fg-muted: #64748b;
    --border-col: #cbd5e1;
    --vibe-col: #e11d48;
    --vibe-soft: rgba(225, 29, 72, 0.10);
    --spec-col: #059669;
    --spec-soft: rgba(16, 185, 129, 0.11);
    --gate-col: #0284c7;
    --canvas-bg: #ffffff;
    --grid-col: rgba(148, 163, 184, 0.20);
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-card: #0b1120;
      --bg-stage: #070d19;
      --bg-elev: #111827;
      --fg-main: #f1f5f9;
      --fg-muted: #94a3b8;
      --border-col: #1e293b;
      --vibe-col: #fb7185;
      --vibe-soft: rgba(244, 63, 94, 0.13);
      --spec-col: #34d399;
      --spec-soft: rgba(16, 185, 129, 0.14);
      --gate-col: #38bdf8;
      --canvas-bg: #070d19;
      --grid-col: rgba(148, 163, 184, 0.12);
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-card: #0b1120;
    --bg-stage: #070d19;
    --bg-elev: #111827;
    --fg-main: #f1f5f9;
    --fg-muted: #94a3b8;
    --border-col: #1e293b;
    --vibe-col: #fb7185;
    --vibe-soft: rgba(244, 63, 94, 0.13);
    --spec-col: #34d399;
    --spec-soft: rgba(16, 185, 129, 0.14);
    --gate-col: #38bdf8;
    --canvas-bg: #070d19;
    --grid-col: rgba(148, 163, 184, 0.12);
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    background: transparent;
    color: var(--fg-main);
    padding: 2px;
  }

  .studio {
    background: var(--bg-card);
    border: 1px solid var(--border-col);
    border-radius: 14px;
    overflow: hidden;
  }

  .topbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    padding: 10px 12px;
    background: var(--bg-stage);
    border-bottom: 1px solid var(--border-col);
  }

  .task-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .task-btn, .burst-btn {
    font-size: 11.5px;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: 8px;
    border: 1px solid var(--border-col);
    background: var(--bg-elev);
    color: var(--fg-muted);
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .task-btn:hover, .burst-btn:hover { color: var(--fg-main); }
  .task-btn.active {
    background: var(--gate-col);
    border-color: var(--gate-col);
    color: #ffffff;
  }
  :root[data-theme="dark"] .task-btn.active, .dark .task-btn.active {
    color: #04111f;
  }
  .burst-btn {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    color: var(--fg-main);
  }

  .prompt-duel {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    padding: 11px 12px 0;
  }
  @media (max-width: 640px) {
    .prompt-duel { grid-template-columns: 1fr; }
  }

  .p-card {
    text-align: left;
    padding: 9px 11px;
    border-radius: 10px;
    border: 1.5px solid var(--border-col);
    background: var(--bg-elev);
    cursor: pointer;
    transition: all 0.16s ease;
  }
  .p-card.vibe.selected {
    border-color: var(--vibe-col);
    background: var(--vibe-soft);
  }
  .p-card.spec.selected {
    border-color: var(--spec-col);
    background: var(--spec-soft);
  }
  .p-tag {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 10.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin-bottom: 4px;
  }
  .p-card.vibe .p-tag { color: var(--vibe-col); }
  .p-card.spec .p-tag { color: var(--spec-col); }
  .p-quote {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
    line-height: 1.4;
    color: var(--fg-main);
  }

  .canvas-box {
    margin: 10px 12px;
    border-radius: 11px;
    border: 1px solid var(--border-col);
    background: var(--canvas-bg);
    overflow: hidden;
    position: relative;
  }
  canvas {
    display: block;
    width: 100%;
    height: 258px;
  }

  .hud-strip {
    display: grid;
    grid-template-columns: 1.3fr 1fr 0.8fr;
    gap: 8px;
    padding: 9px 12px 11px;
    border-top: 1px solid var(--border-col);
    background: var(--bg-stage);
    font-size: 11.5px;
  }
  @media (max-width: 640px) {
    .hud-strip { grid-template-columns: 1fr; }
  }
  .hud-cell {
    background: var(--bg-elev);
    border: 1px solid var(--border-col);
    border-radius: 8px;
    padding: 6px 9px;
  }
  .hud-lbl {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--fg-muted);
    margin-bottom: 2px;
  }
  .hud-val {
    font-weight: 700;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
  }
</style>
</head>
<body>
<div class="studio">
  <div class="topbar">
    <div class="task-tabs" id="taskTabs">
      <button type="button" class="task-btn active" data-task="wallet">1. Build a Wallet API</button>
      <button type="button" class="task-btn" data-task="search">2. Add Real-Time Search</button>
      <button type="button" class="task-btn" data-task="sync">3. Sync Offline Notes</button>
    </div>
    <button type="button" class="burst-btn" id="burstBtn">↻ Spawn 16 Rollouts</button>
  </div>

  <div class="prompt-duel">
    <button type="button" class="p-card vibe selected" id="btnVibe">
      <div class="p-tag"><span>● Vibe Prompt (High Entropy)</span><span id="vibeState">ACTIVE</span></div>
      <div class="p-quote" id="vibeText"></div>
    </button>
    <button type="button" class="p-card spec" id="btnSpec">
      <div class="p-tag"><span>◆ Mental-Model Spec (Guarded Manifold)</span><span id="specState">Click to Engage</span></div>
      <div class="p-quote" id="specText"></div>
    </button>
  </div>

  <div class="canvas-box">
    <canvas id="simCanvas" width="760" height="258"></canvas>
  </div>

  <div class="hud-strip">
    <div class="hud-cell">
      <div class="hud-lbl">Active Verification Harness</div>
      <div class="hud-val" id="hudGates"></div>
    </div>
    <div class="hud-cell">
      <div class="hud-lbl">Primary Failure Seam</div>
      <div class="hud-val" id="hudSeam"></div>
    </div>
    <div class="hud-cell">
      <div class="hud-lbl">Rollout Survival Rate</div>
      <div class="hud-val" id="hudRate"></div>
    </div>
  </div>
</div>

<script>
(function() {
  var TASKS = {
    wallet: {
      vibe: '"Make a user balance endpoint that adds or deducts funds."',
      spec: '"Double-entry immutable ledger + integer minor units + idempotency key + SELECT FOR UPDATE."',
      gates: "Branded Cents Type · Ledger Zero-Sum Property Test · No-Float Lint Hook",
      vibeGates: "Happy-Path HTTP 200 Mock Test Only",
      seam: "Concurrent Debit Race & Retry Double-Charge",
      mines: [
        { rx: 0.34, ry: 0.23, label: "Double-Spend Race" },
        { rx: 0.56, ry: 0.79, label: "Retry Duplicate Debit" },
        { rx: 0.75, ry: 0.25, label: "IEEE-754 Float Drift" }
      ]
    },
    search: {
      vibe: '"Add live search results that update as the user types."',
      spec: '"AbortController token cancellation + monotonic requestSeq guard + bounded concurrency backpressure."',
      gates: "Discriminated Async State · Out-of-Order Fuzz Test · Query Limit Hook",
      vibeGates: "Manual Localhost Keystroke Check",
      seam: "Slow Prefix Overwriting Newer Query + DB Herd",
      mines: [
        { rx: 0.35, ry: 0.77, label: "Stale Response Overwrite" },
        { rx: 0.55, ry: 0.22, label: "DB Thundering Herd" },
        { rx: 0.76, ry: 0.75, label: "Unbounded LIKE Scan" }
      ]
    },
    sync: {
      vibe: '"Save notes offline in localStorage and sync when back online."',
      spec: '"Append-only op-log + Hybrid Logical Clock + commutative CRDT merge + idempotent replay."',
      gates: "HLC Timestamp Branded Type · Commutativity Property Test · Schema Migration Check",
      vibeGates: "Single-Tab Online Smoke Test",
      seam: "Last-Write-Wins Wipe & Wall-Clock Skew",
      mines: [
        { rx: 0.36, ry: 0.24, label: "Silent LWW Data Wipe" },
        { rx: 0.57, ry: 0.78, label: "Client Clock Skew Bug" },
        { rx: 0.75, ry: 0.26, label: "Split-Brain ID Collision" }
      ]
    }
  };

  var curTask = "wallet";
  var mode = "vibe"; // "vibe" | "spec"
  var canvas = document.getElementById("simCanvas");
  var ctx = canvas.getContext("2d");

  var agents = [];
  var ripples = [];
  var stats = { landed: 0, crashed: 0 };

  function syncPalette() {
    var cs = getComputedStyle(document.documentElement);
    return {
      bg: cs.getPropertyValue("--canvas-bg").trim() || "#070d19",
      fg: cs.getPropertyValue("--fg-main").trim() || "#f1f5f9",
      muted: cs.getPropertyValue("--fg-muted").trim() || "#94a3b8",
      grid: cs.getPropertyValue("--grid-col").trim() || "rgba(148,163,184,0.15)",
      vibe: cs.getPropertyValue("--vibe-col").trim() || "#fb7185",
      spec: cs.getPropertyValue("--spec-col").trim() || "#34d399",
      gate: cs.getPropertyValue("--gate-col").trim() || "#38bdf8"
    };
  }
  var pal = syncPalette();

  window.addEventListener("message", function(e) {
    if (e.data && e.data.type === "docs-host-theme") {
      setTimeout(function() { pal = syncPalette(); }, 20);
    }
  });
  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function() {
      pal = syncPalette();
    });
  }

  function resizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    if (rect.width < 10) return;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnAgent(delayFrames) {
    var h = canvas.getBoundingClientRect().height || 258;
    var cy = h / 2;
    var targetMineIdx = Math.random() < 0.78 ? Math.floor(Math.random() * 3) : -1;
    agents.push({
      x: 54,
      y: cy + (Math.random() - 0.5) * 12,
      vy: (Math.random() - 0.5) * 1.9,
      speed: 2.2 + Math.random() * 1.1,
      delay: delayFrames || 0,
      targetMine: targetMineIdx,
      trail: [],
      alive: true,
      deadFrames: 0
    });
  }

  function resetSimulation() {
    agents = [];
    ripples = [];
    stats = { landed: 0, crashed: 0 };
    for (var i = 0; i < 16; i++) {
      spawnAgent(i * 9);
    }
    updateHud();
  }

  function updateHud() {
    var t = TASKS[curTask];
    document.getElementById("vibeText").textContent = t.vibe;
    document.getElementById("specText").textContent = t.spec;
    document.getElementById("btnVibe").classList.toggle("selected", mode === "vibe");
    document.getElementById("btnSpec").classList.toggle("selected", mode === "spec");
    document.getElementById("vibeState").textContent = mode === "vibe" ? "ACTIVE" : "Click to Engage";
    document.getElementById("specState").textContent = mode === "spec" ? "ACTIVE" : "Click to Engage";

    var gatesEl = document.getElementById("hudGates");
    var rateEl = document.getElementById("hudRate");
    document.getElementById("hudSeam").textContent = t.seam;

    if (mode === "vibe") {
      gatesEl.textContent = t.vibeGates;
      gatesEl.style.color = "var(--vibe-col)";
    } else {
      gatesEl.textContent = t.gates;
      gatesEl.style.color = "var(--spec-col)";
    }

    var tot = stats.landed + stats.crashed;
    if (tot === 0) {
      rateEl.textContent = mode === "spec" ? "100% Guarded" : "Sampling...";
    } else {
      var pct = Math.round((stats.landed / tot) * 100);
      rateEl.textContent = pct + "% Safe (" + stats.crashed + " Landmines)";
    }
    rateEl.style.color = mode === "spec" ? "var(--spec-col)" : "var(--vibe-col)";
  }

  var gateLabels = ["Types", "Prop Tests", "AST Hooks"];
  var gateX = [0.28, 0.52, 0.74];

  function tick() {
    var rect = canvas.getBoundingClientRect();
    var W = rect.width || 720;
    var H = rect.height || 258;
    var cy = H / 2;
    var startX = 54;
    var endX = W - 64;
    var t = TASKS[curTask];

    ctx.clearRect(0, 0, W, H);

    // Subtle state-space coordinate grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (var gx = 60; gx < W; gx += 56) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
    }
    for (var gy = 32; gy < H; gy += 48) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }

    // Draw cone or emerald manifold
    if (mode === "vibe") {
      ctx.fillStyle = "rgba(244, 63, 94, 0.055)";
      ctx.beginPath();
      ctx.moveTo(startX, cy - 10);
      ctx.lineTo(endX, 14);
      ctx.lineTo(endX, H - 14);
      ctx.lineTo(startX, cy + 10);
      ctx.closePath();
      ctx.fill();
    } else {
      var band = 20;
      ctx.fillStyle = "rgba(16, 185, 129, 0.11)";
      ctx.fillRect(startX, cy - band, endX - startX, band * 2);
      ctx.strokeStyle = pal.spec;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(startX, cy - band); ctx.lineTo(endX, cy - band);
      ctx.moveTo(startX, cy + band); ctx.lineTo(endX, cy + band);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw 3 deterministic guardrail gates
      gateX.forEach(function(rx, idx) {
        var x = startX + (endX - startX) * rx;
        ctx.strokeStyle = pal.gate;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, cy - band - 10);
        ctx.lineTo(x, cy - band + 4);
        ctx.moveTo(x, cy + band - 4);
        ctx.lineTo(x, cy + band + 10);
        ctx.stroke();
        ctx.fillStyle = pal.gate;
        ctx.font = "700 10px -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(gateLabels[idx], x, cy - band - 14);
      });
    }

    // Draw red production landmines
    var mines = t.mines.map(function(m) {
      return { x: startX + (endX - startX) * m.rx, y: H * m.ry, label: m.label };
    });
    mines.forEach(function(m) {
      var dimmed = mode === "spec";
      ctx.save();
      ctx.globalAlpha = dimmed ? 0.42 : 0.95;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 13, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(244, 63, 94, 0.18)";
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = pal.vibe;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(m.x, m.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = pal.vibe;
      ctx.fill();

      ctx.font = "700 10.5px -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = pal.fg;
      var ly = m.y < cy ? m.y - 18 : m.y + 25;
      ctx.fillText("✕ " + m.label, m.x, ly);
      ctx.restore();
    });

    // Update & draw agents
    for (var i = 0; i < agents.length; i++) {
      var a = agents[i];
      if (a.delay > 0) { a.delay--; continue; }

      if (a.alive) {
        a.x += a.speed;
        if (mode === "vibe") {
          if (a.targetMine >= 0) {
            var tm = mines[a.targetMine];
            if (a.x < tm.x + 8) {
              var dy = tm.y - a.y;
              a.vy += dy * 0.0045 + (Math.random() - 0.5) * 0.32;
            }
          } else {
            a.vy += (cy - a.y) * 0.002 + (Math.random() - 0.5) * 0.45;
          }
          a.vy *= 0.94;
          a.y += a.vy;
          a.y = Math.max(16, Math.min(H - 16, a.y));

          // Check landmine collision
          for (var k = 0; k < mines.length; k++) {
            var dx = a.x - mines[k].x;
            var dym = a.y - mines[k].y;
            if (dx * dx + dym * dym < 185) {
              a.alive = false;
              a.deadFrames = 16;
              stats.crashed++;
              ripples.push({ x: mines[k].x, y: mines[k].y, r: 5, maxR: 28, col: pal.vibe });
              updateHud();
              break;
            }
          }
        } else {
          // Guarded manifold: stochastic drift gets clamped & reflected by verification corridor
          a.vy += (Math.random() - 0.5) * 0.75;
          a.y += a.vy;
          var maxOff = 16;
          if (a.y < cy - maxOff) {
            a.y = cy - maxOff;
            a.vy = Math.abs(a.vy) * 0.65;
            ripples.push({ x: a.x, y: a.y, r: 2, maxR: 11, col: pal.gate });
          } else if (a.y > cy + maxOff) {
            a.y = cy + maxOff;
            a.vy = -Math.abs(a.vy) * 0.65;
            ripples.push({ x: a.x, y: a.y, r: 2, maxR: 11, col: pal.gate });
          }
          a.vy += (cy - a.y) * 0.035;
          a.vy *= 0.88;
        }

        a.trail.push({ x: a.x, y: a.y });
        if (a.trail.length > 28) a.trail.shift();

        if (a.alive && a.x >= endX) {
          a.alive = false;
          stats.landed++;
          ripples.push({ x: endX, y: a.y, r: 4, maxR: 20, col: pal.spec });
          updateHud();
          agents.splice(i, 1);
          spawnAgent(6);
          i--;
          continue;
        }
      } else {
        a.deadFrames--;
        if (a.deadFrames <= 0) {
          agents.splice(i, 1);
          spawnAgent(4);
          i--;
          continue;
        }
      }

      // Draw trail
      if (a.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(a.trail[0].x, a.trail[0].y);
        for (var p = 1; p < a.trail.length; p++) {
          ctx.lineTo(a.trail[p].x, a.trail[p].y);
        }
        ctx.strokeStyle = mode === "spec" ? pal.spec : pal.vibe;
        ctx.globalAlpha = a.alive ? 0.45 : 0.45 * (a.deadFrames / 16);
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (a.alive) {
        ctx.beginPath();
        ctx.arc(a.x, a.y, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = mode === "spec" ? pal.spec : pal.vibe;
        ctx.fill();
      }
    }

    // Draw shockwave / deflection ripples
    for (var r = ripples.length - 1; r >= 0; r--) {
      var rp = ripples[r];
      rp.r += 1.25;
      var alpha = Math.max(0, 1 - rp.r / rp.maxR);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = rp.col;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      if (rp.r >= rp.maxR) ripples.splice(r, 1);
    }

    // Origin & Target anchors
    ctx.fillStyle = pal.gate;
    ctx.beginPath(); ctx.arc(startX, cy, 8, 0, Math.PI * 2); ctx.fill();
    ctx.font = "700 10.5px -apple-system, sans-serif";
    ctx.fillStyle = pal.fg;
    ctx.textAlign = "left";
    ctx.fillText("Prompt", 12, cy - 13);
    ctx.fillText("Origin", 12, cy + 1);

    ctx.fillStyle = pal.spec;
    ctx.beginPath(); ctx.arc(endX, cy, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.fg;
    ctx.textAlign = "right";
    ctx.fillText("Ship-Safe", W - 8, cy - 14);
    ctx.fillText("Manifold", W - 8, cy);

    requestAnimationFrame(tick);
  }

  document.getElementById("btnVibe").addEventListener("click", function() {
    mode = "vibe";
    resetSimulation();
  });
  document.getElementById("btnSpec").addEventListener("click", function() {
    mode = "spec";
    resetSimulation();
  });
  document.getElementById("burstBtn").addEventListener("click", function() {
    resetSimulation();
  });
  document.querySelectorAll("#taskTabs .task-btn").forEach(function(btn) {
    btn.addEventListener("click", function() {
      document.querySelectorAll("#taskTabs .task-btn").forEach(function(b) { b.classList.remove("active"); });
      btn.classList.add("active");
      curTask = btn.getAttribute("data-task");
      resetSimulation();
    });
  });

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  resetSimulation();
  requestAnimationFrame(tick);
})();
</script>
</body>
</html>
```

---

## 3. Code X-Ray: Mutable Balance Illusion vs. Reified Ledger Type

Prose instructions alone are a leaky abstraction under long-context drift; types and database constraints never forget. Contrast what an unconstrained prompt emits versus what happens when you bake conservation invariants into the domain boundary first:

<tabs>
  <tab title="Vibe Output (Mutable Float & Race Window)">

```typescript
// Compiles cleanly, passes a single-threaded mock test, and loses real money:
export async function withdraw(userId: string, amount: number) {
  const user = await db.users.findUnique({ where: { id: userId } });
  if (user.balance >= amount) { // <- TOCTOU race under concurrent requests!
    await db.users.update({ data: { balance: user.balance - amount } });
  }
}
```

  </tab>
  <tab title="Mental-Model Output (Illegal States Unrepresentable)">

```typescript
type MinorCents = bigint & { readonly __brand: "PositiveMinorCents" };
type IdempotencyKey = string & { readonly __brand: "IdempotencyKey" };

// Single source of truth: append-only zero-sum entry + row lock + dedupe key
export async function postWithdrawal(
  tx: SerializableTx, acctId: AccountId, cents: MinorCents, key: IdempotencyKey
): Promise<LedgerEntry> {
  await tx.lockAccountForUpdate(acctId);
  return tx.appendBalancedPosting({ debit: acctId, credit: HOUSE_VAULT, cents, key });
}
```

  </tab>
</tabs>

| Engineering Domain | Vibe Phrase (High Drift) | Mental-Model Vocabulary | Deterministic Harness Gate |
| :--- | :--- | :--- | :--- |
| **Money & Billing** | `"Track user wallet balance"` | **Double-entry immutable ledger**, integer minor units, idempotency key | Property test: $\sum \text{debits} - \sum \text{credits} \equiv 0$ across random interleavings |
| **Async Search & UI** | `"Fetch live results on input"` | **Monotonic sequence token**, `AbortSignal`, discriminated union state | Fuzz test: slow earlier promise never overwrites newer query state |
| **Distributed Retries** | `"Retry failed RPC calls"` | **Exponential backoff + full jitter**, retry budget, circuit breaker | Deterministic clock sim verifying zero metastable retry amplification |
| **Offline Local Sync** | `"Merge edits when online"` | **Hybrid Logical Clock**, append-only op-log, **commutative** CRDT | Property test: $f(a, b) = f(b, a)$ and $f(f(s, x), x) = f(s, x)$ |

---

## 4. The Four-Stage Closed-Loop Harness

Steering agents reliably in 2027 boils down to **inversion of control**: stop reviewing 800 lines of syntax by eye, and start authoring the narrow funnel that candidate diffs must survive.

<steps>
  <step title="Pin Your Coordinates on the Pareto Frontier">

State explicitly what you are trading away—whether synchronous quorum consistency or edge read speed from [Pareto Frontiers & Trade-Off Triangles](./03-FUNDAMENTAL-TRADEOFF-TRIANGLES-AND-PARETO-CURVES.md)—so the agent does not invent silent compromises under the hood.

  </step>
  <step title="Carve Deep Seams & Branded Domain Types">

Write the 20 lines of `.d.ts` interfaces, branded scalars, and discriminated unions *before* delegating implementation, applying the narrow-waist discipline from [Leaky Abstractions & Deep Modules](./02-LEAKY-ABSTRACTIONS-DEEP-MODULES-AND-SEAM-DESIGN.md).

  </step>
  <step title="Assert Conservation Laws with Property-Based Tests">

One twenty-line `fast-check` or `Hypothesis` invariant—commutativity, idempotence, or zero-sum balance conservation—catches edge cases across ten thousand adversarial schedules that example-based mocks paper over.

  </step>
  <step title="Close the Loop with Deterministic Hooks & AST Gates">

Wire typecheckers, custom lint rules (banning raw `number` currency or unbounded `Promise.all`), and chaos tests into pre-commit hooks so broken candidate diffs bounce back to the agent automatically.

  </step>
</steps>

> [!IMPORTANT]
> **The 2027 Division of Labor**: Let AI agents amortize the mechanical cost of syntax, framework adapters, and boilerplate migrations. Humans own **ontology, invariants, failure boundaries, and taste**—the irreducible mental models that keep software anchored to reality when everything else accelerates.

<cards cols="2">
  <card title="Previous: Pareto Frontiers & Trilemmas" icon="chart" badge="03 · Trade-Offs" href="./03-FUNDAMENTAL-TRADEOFF-TRIANGLES-AND-PARETO-CURVES.md">

Navigate PACELC, RUM storage engines, and Reversibility vs. Blast Radius before locking trade-off coordinates into your agent specification.

  </card>
  <card title="Feedback Loops & Metastable Storms" icon="bolt" badge="01 · Dynamics" href="./01-FEEDBACK-LOOPS-RETRY-STORMS-AND-METASTABLE-FAILURES.md">

Ensure AI-generated retry handlers, autoscalers, and caches never trigger runaway thundering herds under transient overload.

  </card>
  <card title="Leaky Abstractions & Deep Modules" icon="cpu" badge="02 · Boundaries" href="./02-LEAKY-ABSTRACTIONS-DEEP-MODULES-AND-SEAM-DESIGN.md">

Design narrow, high-leverage module seams that bound context window bloat and blast radius for both human teams and coding agents.

  </card>
  <card title="Auditing AI Diffs by Structural Lenses" icon="shield" badge="Code X-Ray" href="../ai-era-code-xray/04-AUDITING-AI-DIFFS-BY-STRUCTURAL-LENSES.md">

Pair proactive invariant harnesses with ninety-second structural pull-request X-ray reviews across state, time, and side-effect seams.

  </card>
</cards>
