# Prompt Caching Engineering, Semantic Routing & AI FinOps

In production AI systems, **cost per completed task**—not sticker price per million tokens—is the ground-truth economic metric. A naive multi-turn agent loop running on a mid-tier model with broken prompt caching and unbounded tool schemas routinely costs **4x to 8x more** than a frontier model engineered with >85% prefix cache hits, deferred tool loading, calibrated effort tuning, and tiered subagent routing.

Building directly on the gateway architecture in **[03-ENTERPRISE-LLM-GATEWAY-ARCHITECTURE.md](03-ENTERPRISE-LLM-GATEWAY-ARCHITECTURE.md)**, this module provides the exact architectural blueprints, pricing math, and OpenTelemetry accounting pipelines required to cut enterprise inference spend by **60% to 80%** without sacrificing accuracy.

---

## 1. The Quadratic Agent Loop Problem & 2027 Token Economics

### Why Uncached Agent Loops Explode Quadratically

Every turn $k \in \{1, \dots, N\}$ of an autonomous coding or research agent resends the static system + tool prefix $P_{\text{static}}$ plus all accumulated conversation and tool-result deltas $\Delta_{\text{turn}}$:

$$\text{Total Uncached Input}(N) = \sum_{k=1}^{N} \left(P_{\text{static}} + k \cdot \Delta_{\text{turn}}\right) = N \cdot P_{\text{static}} + \frac{N(N+1)}{2}\Delta_{\text{turn}} = O(N^2)$$

For a 30-turn agent task with $P_{\text{static}} = 12,000$ tokens (system prompt + MCP tool schemas) and $\Delta_{\text{turn}} = 1,500$ tokens:
- **Without Prompt Caching**: $30(12,000) + \frac{30 \times 31}{2}(1,500) = 360,000 + 697,500 = \mathbf{1,057,500\text{ full-price input tokens}}$!
- **With Prefix-Stable Prompt Caching** (where cache reads bill at **0.05x** base input on `claude-opus-5-5` and `claude-sonnet-5-5`): over **94% of those 1.05M input tokens** hit cache reads, slashing effective input spend by **>12x** while also cutting prefill TTFT by 70-85%!

### Reference Anthropic Model Tier Economics (2026-2027 Baseline)

| Model Tier (`model` ID) | Context / Max Out | Base Input (per 1M) | Output (per 1M) | 5m Cache Write (1.25x) | 1h Cache Write (2.0x) | Cache Read Rate | Min Cache Prefix |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`claude-haiku-5-5`** ($\le 100\text{K}$) | 1M / 128K | USD 0.10 | USD 0.50 | USD 0.125 | USD 0.20 | ~0.10x (USD 0.01) | **512 tok** |
| **`claude-sonnet-5-5`** | 1M / 128K | USD 2.00 | USD 10.00 | USD 2.50 | USD 4.00 | **0.05x (USD 0.10)** | **512 tok** |
| **`claude-opus-5-5`** (Default) | 1M / 128K | USD 4.00 | USD 20.00 | USD 5.00 | USD 8.00 | **0.05x (USD 0.20)** | **512 tok** |
| **`claude-fable-5-2`** (Frontier) | 1M / 128K | USD 8.00 | USD 40.00 | USD 10.00 | USD 16.00 | **0.025x (USD 0.20)** | **512 tok** |

*(Note: Always verify live regional/partner rates on Amazon Bedrock and Vertex AI before computing dollar chargebacks; first-party cache reads also do **not** count against standard input-token rate limits on current Claude models.)*

---

## 2. Prompt Caching Engineering: Achieving >85% Hit Rates

### The One Law of Prompt Caching: Byte-Exact Prefix Order

Prompt caching is a **cryptographic prefix hash match** over rendered tokens. The server renders every request in strict order:

$$\texttt{tools} \longrightarrow \texttt{system} \longrightarrow \texttt{messages[0]} \longrightarrow \texttt{messages[1]} \longrightarrow \dots \longrightarrow \texttt{messages[n]}$$

**Any single-byte difference at byte offset $k$ invalidates 100% of cached blocks at positions $\ge k$.** Placing `cache_control` markers without ordering your prompt from *most immutable* to *most volatile* accomplishes nothing except paying a **25% cache-write surcharge** on every request!

### The Four-Layer Stability Architecture

```html preview title="The Four-Layer Stability Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Four-Layer Stability Architecture</title>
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
      max-width: 1280px;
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
    svg { display: block; width: 100%; min-width: 1280px; }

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
    <p class="eyebrow">Steps · Ai Agents</p>
    <h1>The Four-Layer Stability Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-semantic-routing-prompt-caching-f-0-title 04-semantic-routing-prompt-caching-f-0-desc">
        <title id="04-semantic-routing-prompt-caching-f-0-title">The Four-Layer Stability Architecture</title>
        <desc id="04-semantic-routing-prompt-caching-f-0-desc">Steps diagram for The Four-Layer Stability Architecture illustrating relationships across Layer 0: Tools Array Deterministically Sorted Names + defer_loading for Rare Tools, Layer 1: Top-Level System Frozen Core Instruct</desc>
        <defs>
          <pattern id="04-semantic-routing-prompt-caching-f-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-semantic-routing-prompt-caching-f-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-semantic-routing-prompt-caching-f-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-semantic-routing-prompt-caching-f-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-semantic-routing-prompt-caching-f-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-semantic-routing-prompt-caching-f-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Layer 0: Tools Array">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 0: Tools Array</text>
          <text class="dd-txt-muted" x="192" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Deterministically Sorted Names · +</text>
          <text class="dd-txt-muted" x="192" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">defer_loading for Rare Tools</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Layer 1: Top-Level System">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 1: Top-Level System</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Frozen Core Instructions · Explicit</text>
          <text class="dd-txt-muted" x="416" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Breakpoint 1</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Layer 2: Session Context">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 2: Session Context</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Repo Map / Static Docs · Explicit</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Breakpoint 2</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Layer 3: Append-Only Histo…">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 3: Append-Only Histo…</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Prior Turns + Unmodified Thinking ·</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Top-Level Auto Cache</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Layer 4: Volatile Turn Tail">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 4: Volatile Turn Tail</text>
          <text class="dd-txt-muted" x="1088" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">New User Input + Mid-Turn · role:</text>
          <text class="dd-txt-muted" x="1088" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">system Reminders</text>
        </g>
        <line class="dd-rule" x1="80" y1="476" x2="1200" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="80" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-box-backend" cx="88" cy="518" r="6" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="102" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stage</text>
        <circle class="dd-box-focal" cx="188" cy="518" r="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="202" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Focal transformation</text>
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

1. **Layer 0 — Frozen, Canonicalized Tool Definitions (`tools`)**:
   - Tools render at position `0`—ahead of `system`! Adding, removing, or changing the iteration order of a Python `set` or Go `map` of tools invalidates the **entire prompt cache**.
   - **Rule**: Sort `tools` alphabetically by `name`, serialize JSON schemas with `sort_keys=True`, and keep the toolset identical across the entire session. If you have 80 MCP tools (>10K schema tokens), declare `tool_search_tool_bm25_20251119` and mark rare tools `defer_loading: true` up front rather than dynamically mutating `tools` per turn.
2. **Layer 1 — Frozen Global System Prompt (`system`, Explicit Breakpoint #1)**:
   - Never interpolate timestamps (`datetime.now()`), user names, feature flags, or session UUIDs into top-level `system`. Put an explicit `{"type": "ephemeral"}` breakpoint on the final block of `system`—this caches `tools + system` across **every user and every conversation** in that workspace!
3. **Layer 2 — Session-Static Context (`messages[0]`, Explicit Breakpoint #2)**:
   - Put project-level context (`CLAUDE.md`, schema DDL, pinned RAG files) in the first user message block with explicit `cache_control: {"type": "ephemeral"}`, ahead of the first question.
4. **Layer 3 & 4 — Append-Only History + Mid-Conversation `role: "system"` Updates**:
   - Enable **top-level automatic caching** (`cache_control: {"type": "ephemeral"}` at the root of `messages.create()`) alongside your explicit system breakpoint so the moving conversation tail caches automatically each turn.
   - **How to inject dynamic state mid-session without breaking cache OR Preserved Thinking**: On `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`, and `claude-fable-5-2`, append `{"role": "system", "content": "Current UTC date: 2026-11-25. Mode: read-only."}` directly to the end of `messages[]` (after the latest `user` message)—**never** edit top-level `system` or mutate/prune earlier turns! Editing earlier turns invalidates both the KV prefix cache *and* triggers Preserved Thinking's history-editing check. For one-turn reminders in a tool loop, use `clear_at: "next_user_message"` (or append a text block after `tool_result` and leave earlier copies untouched).

### TTL Break-Even Math & `max_tokens: 0` Keep-Alives

A cache read refreshes the entry's TTL at zero extra write cost, measured from the **start** of the request:

- **5-Minute TTL (`{"type": "ephemeral"}`)**: Writes at $1.25\times$, reads at $0.05\times$ (Opus 5.5 / Sonnet 5.5). Break-even occurs on just the **2nd request**:
  $$1.25 + 0.05 = \mathbf{1.30\times} < 2.00\times \text{ (uncached)}$$
- **1-Hour TTL (`{"type": "ephemeral", "ttl": "1h"}`)**: Writes at $2.00\times$. Break-even requires at least **3 requests** ($2.00 + 0.05 + 0.05 = \mathbf{2.10\times} < 3.00\times$). Note: if mixing explicit 1h and 5m breakpoints, **1h breakpoints must precede 5m breakpoints**.
- **The `max_tokens: 0` Idle Keep-Alive Trick**: When a human developer pauses for 12 minutes reviewing a diff on a 120K-token cached Opus 5.5 / Fable 5.2 session, paying $2.0\times$ up front on every write hurts if most turns are $<5$ minutes apart. Instead, keep the default 5-minute TTL and, if a live IDE/Studio session sits idle at `t = 4m15s`, send a background **non-streaming** (`stream=False`) request with the exact cached prefix and `max_tokens: 0`. It generates zero output tokens, resets the 5-minute TTL clock, and costs only a tiny `0.05x` / `0.025x` cache read!

### The Seven Silent Cache Invalidators Checklist

| Silent Invalidator | Symptom in `response.usage` | Architectural Fix |
| :--- | :--- | :--- |
| **`datetime.now()` / UUID in `system`** | `cache_read_input_tokens == 0` on every request | Move timestamps/session state into a trailing `{"role": "system", ...}` inside `messages[]`. |
| **Non-deterministic JSON / Tool Order** | Random 50% hit/miss oscillation across pods | Canonicalize tool array sort order and `json.dumps(..., sort_keys=True)`. |
| **Automatic Cache on Unique One-Shot RAG** | High `cache_creation_input_tokens` every call, near-zero reads | Put explicit `cache_control` at the end of the *shared* prefix, leaving the unique question uncached. |
| **Deleting Injected Reminders Next Turn** | Cache rebuilds from turn $k-1$ every step + dropped thinking | Keep `messages[]` strictly append-only; use `clear_at: "next_user_message"` beta or keep text blocks. |
| **Top-Level `effort` / `thinking` Toggle** | Full messages-cache miss mid-conversation | Pin `thinking` + `effort` per session, or use mid-conversation `role: "system"` with `content: []` and `output_config: {effort: ...}`. |
| **>20-Block Lookback Window Overflow** | Sudden full rewrite after a turn with >20 sequential blocks | Place an intermediate explicit breakpoint every ~15 blocks (parallel `tool_use` runs collapse to 1 slot). |
| **Multi-Workspace Key Sharding** | Hit rate drops linearly as $1/K$ across $K$ API workspaces | Caches are workspace-isolated; route a conversation/tenant stickily to one workspace! |

### Production Prefix-Stable Assembler & Cache Verification Probe (Python)

```python
import hashlib
import json
from typing import Any
import anthropic

def canonicalize_tools(tools: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Guarantees byte-identical tool schema rendering across distributed workers."""
    sorted_tools = sorted(tools, key=lambda t: t["name"])
    return [json.loads(json.dumps(t, sort_keys=True)) for t in sorted_tools]

def build_cached_messages_request(
    *,
    model: str = "claude-opus-5-5",
    static_system_prompt: str,
    tools: list[dict[str, Any]],
    history: list[dict[str, Any]],
    new_user_text: str,
    operator_note: str | None = None,
    effort: str = "high",
) -> dict[str, Any]:
    messages = list(history)  # Append-only: never mutate prior turns or strip thinking blocks!
    messages.append({"role": "user", "content": new_user_text})
    if operator_note:
        # Mid-conversation system message preserves cached history prefix and thinking blocks
        messages.append({"role": "system", "content": operator_note})

    return {
        "model": model,
        "max_tokens": 64000,
        "thinking": {"type": "adaptive"},
        "output_config": {"effort": effort},
        "cache_control": {"type": "ephemeral"},  # Auto-caches growing conversation tail
        "tools": canonicalize_tools(tools),
        "system": [
            {
                "type": "text",
                "text": static_system_prompt,
                "cache_control": {"type": "ephemeral"},  # Explicit Breakpoint #1 on shared trunk
            }
        ],
        "messages": messages,
    }

def compute_cache_hit_ratio(usage: anthropic.types.Usage) -> float:
    # CRITICAL: Anthropic usage.input_tokens is ONLY the uncached remainder!
    total_input = (
        usage.input_tokens
        + (usage.cache_creation_input_tokens or 0)
        + (usage.cache_read_input_tokens or 0)
    )
    if total_input == 0:
        return 0.0
    return (usage.cache_read_input_tokens or 0) / total_input
```

---

## 3. Effort Tuning, Semantic Routers & Model Cascading

### First Rule of 2027 Model Routing: Never Switch Models Mid-Conversation!

Many outdated 2024 blog posts advocate routing Turn 1 to Opus, Turn 2 to Haiku, and Turn 3 back to Sonnet inside the **same conversation**. In 2027, **that is an anti-pattern**:
1. **Prompt caches are strictly model-scoped**: Switching from `claude-opus-5-5` to `claude-haiku-5-5` on Turn 5 with a 60K-token history forces a **cold 60K uncached prefill**, and switching back on Turn 6 misses any turns added in between.
2. **Preserved Thinking Isolation**: Earlier models cannot read newer frontier thinking blocks (and vice versa across incompatible tiers), silently dropping accumulated reasoning context.

Instead, apply routing across **three cache-safe boundaries**:

1. **Boundary A — Intra-Session Effort Scaling (Zero Cache Loss)**:
   - Keep the main agent loop pinned on one strong model (`claude-opus-5-5` or `claude-sonnet-5-5`).
   - Sweep `output_config.effort` (`"low"`, `"medium"`, `"high"`, `"xhigh"`) against your eval set first! Lowering effort on routine turns (via mid-conversation `{"role": "system", "content": [], "output_config": {"effort": "low"}}` under `mid-conversation-output-config-2026-07-01`) slashes thinking + output tokens by 40-65% while keeping 100% of the prompt cache warm.
2. **Boundary B — Turn-0 Semantic & Complexity Routing (Stateless / New Session Kickoff)**:
   - Classify incoming independent tasks at **Turn 0** before any session cache exists:

```html preview title="First Rule of 2027 Model Routing: Never Switch Models Mid"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>First Rule of 2027 Model Routing: Never Switch Models Mid</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>First Rule of 2027 Model Routing: Never Switch Models Mid</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1072" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-semantic-routing-prompt-caching-f-1-title 04-semantic-routing-prompt-caching-f-1-desc">
        <title id="04-semantic-routing-prompt-caching-f-1-title">First Rule of 2027 Model Routing: Never Switch Models Mid</title>
        <desc id="04-semantic-routing-prompt-caching-f-1-desc">Architecture diagram for First Rule of 2027 Model Routing: Never Switch Models Mid illustrating relationships across Incoming Request / New Agent Task, Extract Fast Features (under 4ms) Token Count + Embedding + ModernBE</desc>
        <defs>
          <pattern id="04-semantic-routing-prompt-caching-f-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-semantic-routing-prompt-caching-f-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-semantic-routing-prompt-caching-f-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-semantic-routing-prompt-caching-f-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-semantic-routing-prompt-caching-f-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-semantic-routing-prompt-caching-f-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 470,104 V 124 H 474 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-semantic-routing-prompt-caching-f-1-arrow)"/>
        <path class="dd-line-accent" d="M 466,256 V 269 Q 466,276 473,276 H 473 Q 480,276 480,283 V 320" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-semantic-routing-prompt-caching-f-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 423,384 V 396 Q 423,404 415,404 H 350 Q 342,404 342,412 V 480" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-semantic-routing-prompt-caching-f-1-arrow)"/>
        <path class="dd-line-muted" d="M 462,384 V 412 Q 462,420 470,420 H 588 Q 596,420 596,428 V 480" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-semantic-routing-prompt-caching-f-1-arrow)"/>
        <path class="dd-line-muted" d="M 501,384 V 428 Q 501,436 509,436 H 590 a 6,6 0 0,1 12,0 H 716 Q 724,436 724,444 V 848 Q 724,856 716,856 H 515 Q 507,856 507,864 V 916" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-semantic-routing-prompt-caching-f-1-arrow)"/>
        <path class="dd-line-muted" d="M 346,552 V 564 Q 346,572 354,572 H 437 Q 445,572 445,580 V 632" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-semantic-routing-prompt-caching-f-1-arrow)"/>
        <path class="dd-line-muted" d="M 600,552 V 580 Q 600,588 592,588 H 527 Q 519,588 519,596 V 632" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-semantic-routing-prompt-caching-f-1-arrow)"/>
        <path class="dd-line-muted" d="M 438,700 V 712 Q 438,720 430,720 H 346 Q 338,720 338,728 V 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-semantic-routing-prompt-caching-f-1-arrow)"/>
        <path class="dd-line-muted" d="M 512,700 V 728 Q 512,736 520,736 H 580 Q 588,736 588,744 V 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-semantic-routing-prompt-caching-f-1-arrow)"/>
        <path class="dd-line-muted" d="M 592,836 V 864 Q 592,872 584,872 H 513 a 6,6 0 0,0 -12,0 H 449 Q 441,872 441,880 V 916" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-semantic-routing-prompt-caching-f-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 466,256 V 269 Q 466,276 473,276 H 473 Q 480,276 480,283 V 320"/>
        <rect class="dd-mask" x="332" y="411" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="382" y="420" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">S UNDER 0.25: E…</text>
        <rect class="dd-mask" x="481" y="401" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="529" y="410" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">S 0.25 TO 0.78…</text>
        <rect class="dd-mask" x="732" y="640" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="782" y="649" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">S 0.78 OR ABOVE…</text>
        <rect class="dd-mask" x="370" y="727" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="388" y="736" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PASS</text>
        <rect class="dd-mask" x="500" y="717" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="550" y="726" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FAIL (RETRY ONC…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Incoming Request / New Agent Task">
          <rect class="dd-mask" x="372" y="48" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="372" y="48" width="196" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Incoming Request / New</text>
          <text class="dd-txt-ink" x="470" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent Task</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Extract Fast Features (under 4ms)">
          <rect class="dd-mask" x="376" y="168" width="188" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="168" width="188" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="194" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Extract Fast Features</text>
          <text class="dd-txt-ink" x="470" y="209" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(under 4ms)</text>
          <text class="dd-txt-muted" x="470" y="227" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Token Count + Embedding +</text>
          <text class="dd-txt-muted" x="470" y="240" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ModernBERT Head</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Complexity Score s">
          <rect class="dd-mask" x="388" y="320" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="388" y="320" width="168" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="396" y="326" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="416" y="335" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="472" y="363" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Complexity Score s</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Tier 1: claude-haiku-5-5, Tier 2: claude-sonnet-5-5">
          <rect class="dd-mask" x="236" y="480" width="212" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="236" y="480" width="212" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="342" y="506" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tier 1: claude-haiku-5-5</text>
          <text class="dd-txt-muted" x="342" y="524" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(USD 0.10 / USD 0.50 per MTok,</text>
          <text class="dd-txt-muted" x="342" y="537" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">effort: low)</text>
          <rect class="dd-mask" x="488" y="480" width="216" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="480" width="216" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="596" y="506" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tier 2: claude-sonnet-5-5</text>
          <text class="dd-txt-muted" x="596" y="524" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(USD 2.00 / USD 10.00 per MTok,</text>
          <text class="dd-txt-muted" x="596" y="537" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">effort: medium/high)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Deterministic Gate">
          <rect class="dd-mask" x="356" y="632" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="632" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="364" y="638" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="384" y="647" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="472" y="669" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Deterministic Gate</text>
          <text class="dd-txt-muted" x="472" y="687" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(JSON Schema / SQL AST / Unit Test)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Return Verified Result, Escalate Tier or Re-Run at Higher Effort">
          <rect class="dd-mask" x="240" y="780" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="240" y="780" width="196" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="338" y="812" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return Verified Result</text>
          <rect class="dd-mask" x="476" y="780" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="476" y="780" width="224" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="588" y="805" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Escalate Tier or Re-Run at</text>
          <text class="dd-txt-ink" x="588" y="820" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Higher Effort</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Tier 3: claude-opus-5-5">
          <rect class="dd-mask" x="364" y="916" width="212" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="916" width="212" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="942" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tier 3: claude-opus-5-5</text>
          <text class="dd-txt-muted" x="470" y="960" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(USD 4.00 / USD 20.00 per MTok,</text>
          <text class="dd-txt-muted" x="470" y="973" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">effort: xhigh)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1020" x2="920" y2="1020" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1036" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1048" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1048" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1048" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1056" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

3. **Boundary C — Subagent Fan-Out & Advisor Delegation**:
   - **Orchestrator-Worker**: A `claude-opus-5-5` lead agent spawns stateless `claude-haiku-5-5` / `claude-sonnet-5-5` subagents to read 40 log files or summarize search results, returning compact 200-token digests into the lead's context.
   - **Advisor Pattern**: Run the main executor loop on `claude-sonnet-5-5` and attach `claude-opus-5-5` via the **Advisor tool** so the executor consults Opus only at high-uncertainty architectural forks.

### Comparing Semantic Router Architectures

| Router Mechanism | Gateway Latency | Routing Accuracy | Best Use Case & Pitfalls |
| :--- | :--- | :--- | :--- |
| **Deterministic Task Metadata** | $< 0.1\text{ ms}$ | **100%** (explicit) | Route by known endpoint/workflow (`autocomplete` -> Haiku, `pr_review` -> Sonnet/Opus). **Always use first where app knows task type!** |
| **Embedding Centroid Router** (`BGE-small` / ONNX) | $2\text{--}5\text{ ms}$ (CPU) | $78\%\text{--}85\%$ | Fast intent clustering (FAQ vs SQL vs Code), but cosine similarity struggles to distinguish *easy* Python bug from *hard* concurrency race! |
| **Calibrated MLP / ModernBERT Router** (RouteLLM style) | $4\text{--}8\text{ ms}$ (ONNX) | **$88\%\text{--}93\%$** | Trained on historical `(prompt, cheap_pass, expensive_pass)` eval pairs to predict $P(\text{Sonnet solves}) \ge \tau$; tune threshold $\tau$ continuously. |
| **Verifier-Gated Cascade** | $+1$ turn on ~12% failures | **Matches Frontier** | Run cheap cell first whenever a cheap deterministic checker exists (Pydantic strict schema, SQL `EXPLAIN`, compiler/pytest); escalate only failures! |

### Reference Python Implementation: Cache-Safe Tier & Effort Router

```python
from dataclasses import dataclass
from typing import Literal
import numpy as np

EffortLevel = Literal["low", "medium", "high", "xhigh"]

@dataclass(frozen=True)
class RouteDecision:
    model: str
    effort: EffortLevel
    reason: str

class CacheSafeComplexityRouter:
    """
    Routes Turn-0 requests across Haiku / Sonnet / Opus using calibrated complexity scores,
    while keeping in-flight multi-turn sessions pinned to their initial model to preserve
    both the workspace KV prompt cache and Preserved Thinking blocks!
    """

    def __init__(self, weights: np.ndarray, bias: float, t_haiku: float = 0.25, t_opus: float = 0.78):
        self.weights = weights
        self.bias = bias
        self.t_haiku = t_haiku
        self.t_opus = t_opus

    def score_complexity(self, embedding: np.ndarray) -> float:
        logit = float(np.dot(embedding, self.weights) + self.bias)
        return 1.0 / (1.0 + np.exp(-logit))

    def route(
        self,
        *,
        embedding: np.ndarray,
        existing_session_model: str | None = None,
        explicit_task_kind: str | None = None,
    ) -> RouteDecision:
        # 1. Never switch models mid-session: scale effort instead!
        if existing_session_model is not None:
            s = self.score_complexity(embedding)
            effort: EffortLevel = "low" if s < 0.30 else ("medium" if s < 0.70 else "high")
            return RouteDecision(
                model=existing_session_model,
                effort=effort,
                reason="pinned_session_model_for_cache_continuity",
            )

        # 2. Deterministic application-level routes win before ML classification
        if explicit_task_kind in {"classify", "extract_tags", "subagent_file_scan"}:
            return RouteDecision("claude-haiku-5-5", "low", f"deterministic:{explicit_task_kind}")
        if explicit_task_kind in {"architecture_review", "incident_root_cause"}:
            return RouteDecision("claude-opus-5-5", "xhigh", f"deterministic:{explicit_task_kind}")

        # 3. Calibrated embedding classifier head for Turn-0 kickoff
        s = self.score_complexity(embedding)
        if s < self.t_haiku:
            return RouteDecision("claude-haiku-5-5", "low", f"score={s:.3f}<{self.t_haiku}")
        if s < self.t_opus:
            effort = "medium" if s < 0.55 else "high"
            return RouteDecision("claude-sonnet-5-5", effort, f"score={s:.3f}_mid_tier")
        return RouteDecision("claude-opus-5-5", "high", f"score={s:.3f}>={self.t_opus}")
```

---

## 4. Enterprise AI FinOps & OpenTelemetry (`gen_ai.*`) Cost Accounting

### End-to-End Trace & Attribution Propagation

To attribute every fraction of a cent to a specific **Tenant, Cost Center, Agent Name, and Feature**, inject W3C **`traceparent`** (with sampled flag `01`) and **`baggage`** headers at the AI Gateway:
- `traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01`
- `baggage: user.id=usr_9812a,tenant.id=org_acme,agent.workflow=supply_chain_copilot` *(never put raw emails or PII inside `user.id` or `conversation_id`!)*

### Critical FinOps Bug: OTel `gen_ai.usage.input_tokens` vs Messages API `usage.input_tokens`

This discrepancy causes more broken FinOps dashboards in 2027 than any other bug:

| Field Source | Semantics of `input_tokens` | Exact Uncached Input Formula |
| :--- | :--- | :--- |
| **Anthropic Messages API JSON** (`response.usage`) | **Uncached remainder ONLY** (`input_tokens` excludes cache reads and writes!) | $T_{\text{uncached}} = \texttt{usage.input\_tokens}$ |
| **OpenTelemetry GenAI Span** (`gen_ai.usage.*`) | **TOTAL input tokens** (`gen_ai.usage.input_tokens` **ALREADY INCLUDES** `cache_read` and `cache_write`!) | $T_{\text{uncached}} = \texttt{gen\_ai.usage.input\_tokens} - \texttt{gen\_ai.usage.cache\_read.input\_tokens} - \texttt{gen\_ai.usage.cache\_write.input\_tokens}$ |

Furthermore, when both **SDK Tracing** (`span.kind == CLIENT`) and **API Tracing** (`span.kind == SERVER`) are enabled, both emit an `anthropic.messages.create` span for the same request!
- **Deduplication Rules**:
  1. Sum **only one source** per request (prefer `SERVER` spans from `service.name = "claude-platform"`, or filter strictly `span.kind == CLIENT` if using SDK-only tracing).
  2. Deduplicate at-least-once OTLP deliveries by `(trace_id, span_id)`.
  3. Add server-side `anthropic.compaction` span tokens (`anthropic.usage.compaction.input_tokens` / `output_tokens`), which are excluded from SDK `gen_ai.usage.*` attributes!

### Exact Per-Request Dollar Cost Formula

$$\text{Cost}_{\text{USD}} = \frac{T_{\text{uncached}} \cdot R_{\text{in}} + T_{\text{w5m}} \cdot (1.25 R_{\text{in}}) + T_{\text{w1h}} \cdot (2.0 R_{\text{in}}) + T_{\text{read}} \cdot R_{\text{read}} + T_{\text{out}} \cdot R_{\text{out}}}{10^6} \times M_{\text{tier}}$$

Where $M_{\text{tier}} = 0.5$ for **Message Batches API** (50% discount stacks on top of cache reads and writes!) and $M_{\text{tier}} = 2.0$ for `speed: "fast"` on Opus 5.5 / Fable 5.2.

### Production ClickHouse / PostgreSQL FinOps Attribution Rollup Query

```sql
-- Daily Per-Tenant, Per-Agent Cost, Cache Efficiency & Task Unit Economics
WITH deduped_spans AS (
    SELECT DISTINCT ON (trace_id, span_id)
        event_date,
        tenant_id,
        agent_workflow,
        task_id,
        model_id,
        is_batch,
        -- Subtract cache reads/writes from OTel gen_ai.usage.input_tokens!
        GREATEST(0, gen_ai_input_tokens - cache_read_tokens - cache_write_5m_tokens - cache_write_1h_tokens) AS uncached_in,
        cache_write_5m_tokens,
        cache_write_1h_tokens,
        cache_read_tokens,
        gen_ai_output_tokens AS output_tok,
        ttft_ms
    FROM otel_genai_spans
    WHERE event_date >= CURRENT_DATE - INTERVAL '30 days'
      AND span_name IN ('anthropic.messages.create', 'anthropic.compaction')
      AND span_kind = 'SERVER'
)
SELECT
    tenant_id,
    agent_workflow,
    COUNT(DISTINCT task_id) AS completed_tasks,
    ROUND(
        100.0 * SUM(cache_read_tokens)
        / NULLIF(SUM(uncached_in + cache_write_5m_tokens + cache_write_1h_tokens + cache_read_tokens), 0),
        2
    ) AS cache_hit_pct,
    PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY ttft_ms) AS p95_ttft_ms,
    ROUND(SUM(
        (
            uncached_in * p.input_usd_per_m
            + cache_write_5m_tokens * (1.25 * p.input_usd_per_m)
            + cache_write_1h_tokens * (2.00 * p.input_usd_per_m)
            + cache_read_tokens * p.cache_read_usd_per_m
            + output_tok * p.output_usd_per_m
        ) / 1e6 * (CASE WHEN is_batch THEN 0.5 ELSE 1.0 END)
    )::numeric, 2) AS total_spend_usd,
    ROUND((SUM(
        (
            uncached_in * p.input_usd_per_m
            + cache_write_5m_tokens * (1.25 * p.input_usd_per_m)
            + cache_write_1h_tokens * (2.00 * p.input_usd_per_m)
            + cache_read_tokens * p.cache_read_usd_per_m
            + output_tok * p.output_usd_per_m
        ) / 1e6 * (CASE WHEN is_batch THEN 0.5 ELSE 1.0 END)
    ) / NULLIF(COUNT(DISTINCT task_id), 0))::numeric, 4) AS usd_per_task
FROM deduped_spans s
JOIN model_pricing_catalog p ON s.model_id = p.model_id
GROUP BY tenant_id, agent_workflow
ORDER BY total_spend_usd DESC;
```

---

## 5. 30-Day Playbook: Cutting Enterprise Spend by 76% (Worked Waterfall)

Apply optimizations strictly in **Free Wins -> Effort/Budgets -> Model Routing** order so quality never regresses silently. Below is a representative enterprise waterfall starting from a **USD 100,000 / month** unoptimized multi-agent deployment (running 100% uncached `claude-opus-5-5` at `high` effort across interactive copilots, MCP tool loops, and nightly analytics):

| Step | Lever Applied | Type | Quality Impact | Monthly Bill After Step | Incremental Saving |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **0. Baseline** | Uncached `claude-opus-5-5`, 35 MCP tools inlined, `datetime.now()` in `system`, synchronous nightly jobs | — | 91.4% Eval Pass | **USD 100,000** | — |
| **1. Prefix-Stable Caching** | Fix `datetime.now()` -> mid-turn `role: "system"`, sort tools, add explicit `system` + auto tail `cache_control` (achieves 87% cache read hit rate) | **Free Win** | **91.4%** (0.0% loss, -68% TTFT) | **USD 52,000** | -USD 48,000 (-48%) |
| **2. Progressive Input Hygiene** | Enable `tool_search_tool_bm25` + `defer_loading: true` on 30 rare MCP tools; cap image inputs to `1280x720`; audit prompt cruft | **Free Win** | **91.8%** (+0.4% less distraction) | **USD 43,500** | -USD 8,500 (-16%) |
| **3. Async Batch API Offload** | Move nightly report synthesis, backfill, and CI eval runs (30% of remaining volume) to Message Batches API (-50% stacked on cache!) | **Free Win** | **91.8%** (async <24h window) | **USD 37,000** | -USD 6,500 (-15%) |
| **4. Effort Sweep & Task Budgets** | Sweep `output_config.effort` -> set routine chat/RAG routes to `medium`/`low`; attach `task_budget: {total: 64000}` on runaway loops | **Tradeoff** (Eval-verified) | **91.3%** (-0.5%, within noise) | **USD 29,200** | -USD 7,800 (-21%) |
| **5. Tiered Kickoff & Subagents** | Route extraction/file-scan subagents to `claude-haiku-5-5` and standard CRUD coding tasks to `claude-sonnet-5-5` with verifier escalation | **Tradeoff** (Eval-verified) | **91.5%** (+0.2% via verifier retry) | **USD 23,800** | -USD 5,400 (-18%) |

**Net Result**: Monthly inference spend drops from **USD 100,000 to USD 23,800 (-76.2%)**, P95 TTFT drops from `2.4s` to `0.65s`, and end-to-end eval pass rate holds steady at **91.5%**.

Return to **[00-README.md](00-README.md)** to review the full six-week execution plan and Staff interview diagnostic checklist.
