# Production Quantization & Speculative Decoding

In **[01-KV-CACHE-PAGEDATTENTION-VLLM-SGLANG.md](01-KV-CACHE-PAGEDATTENTION-VLLM-SGLANG.md)**, we proved via the Roofline Model that LLM prefill is **compute-bound** (limited by Tensor Core TFLOPS) while decode at low-to-moderate batch sizes is **memory-bandwidth-bound** (limited by HBM TB/s and sequential token dependencies).

**Quantization** and **Speculative Decoding** are the two primary mathematical levers used in production to push past dense BF16 hardware ceilings—but choosing the wrong quantization scheme or enabling speculative decoding at the wrong concurrency level will actively *degrade* server throughput or corrupt reasoning accuracy.

---

## 1. Roofline-Driven Optimization Decision Tree

Before touching model checkpoints or serving flags, map your bottleneck directly to the hardware subsystem it saturates:

```html preview title="Roofline-Driven Optimization Decision Tree"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Roofline-Driven Optimization Decision Tree</title>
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
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>Roofline-Driven Optimization Decision Tree</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 752" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-quantization-speculative-decoding-0-title 02-quantization-speculative-decoding-0-desc">
        <title id="02-quantization-speculative-decoding-0-title">Roofline-Driven Optimization Decision Tree</title>
        <desc id="02-quantization-speculative-decoding-0-desc">Architecture diagram for 1. Roofline-Driven Optimization Decision Tree illustrating relationships across Identify Primary Serving Bottleneck, What violates SLO?, HBM Capacity Bound Shrink Weights + Enable FP8 KV Cache, C</desc>
        <defs>
          <pattern id="02-quantization-speculative-decoding-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-quantization-speculative-decoding-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-quantization-speculative-decoding-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-quantization-speculative-decoding-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-quantization-speculative-decoding-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-quantization-speculative-decoding-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 482,104 V 121 Q 482,124 479,124 H 479 Q 476,124 476,127 V 168" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-quantization-speculative-decoding-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 449,232 V 244 Q 449,252 441,252 H 222 Q 214,252 214,260 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-quantization-speculative-decoding-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,232 V 260 Q 488,268 480,268 H 480 Q 472,268 472,276 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-quantization-speculative-decoding-0-arrow)"/>
        <path class="dd-line-muted" d="M 527,232 V 276 Q 527,284 535,284 H 728 Q 736,284 736,292 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-quantization-speculative-decoding-0-arrow)"/>
        <path class="dd-line-muted" d="M 740,392 V 412 Q 740,420 732,420 H 500 Q 492,420 492,428 V 464" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-quantization-speculative-decoding-0-arrow)"/>
        <path class="dd-line-muted" d="M 454,528 V 540 Q 454,548 446,548 H 366 Q 358,548 358,556 V 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-quantization-speculative-decoding-0-arrow)"/>
        <path class="dd-line-muted" d="M 506,528 V 556 Q 506,564 514,564 H 594 Q 602,564 602,572 V 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-quantization-speculative-decoding-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 482,104 V 121 Q 482,124 479,124 H 479 Q 476,124 476,127 V 168"/>
        <rect class="dd-mask" x="282" y="233" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="332" y="242" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OOM / TOO FEW C…</text>
        <rect class="dd-mask" x="480" y="292" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="530" y="301" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HIGH TTFT ON LO…</text>
        <rect class="dd-mask" x="582" y="265" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="632" y="274" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SLOW ITL / TPOT…</text>
        <rect class="dd-mask" x="356" y="555" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="406" y="564" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOW-MEDIUM BATC…</text>
        <rect class="dd-mask" x="504" y="545" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="554" y="554" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HIGH BATCH (B 6…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Identify Primary Serving Bottleneck">
          <rect class="dd-mask" x="376" y="48" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="48" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Identify Primary Serving</text>
          <text class="dd-txt-ink" x="482" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Bottleneck</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: What violates SLO?">
          <rect class="dd-mask" x="396" y="168" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="396" y="168" width="168" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="404" y="174" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="424" y="183" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="211" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">What violates SLO?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: HBM Capacity Bound, Compute Bound (GEMM), Memory Bandwidth + Serial Bou">
          <rect class="dd-mask" x="112" y="328" width="204" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="112" y="328" width="204" height="72" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="214" y="354" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HBM Capacity Bound</text>
          <text class="dd-txt-muted" x="214" y="372" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Shrink Weights + Enable FP8 KV</text>
          <text class="dd-txt-muted" x="214" y="385" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cache</text>
          <rect class="dd-mask" x="356" y="328" width="232" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="328" width="232" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="354" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Compute Bound (GEMM)</text>
          <text class="dd-txt-muted" x="472" y="372" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Use Weight + Activation Quantization</text>
          <text class="dd-txt-muted" x="472" y="385" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· (FP8 W8A8 or SmoothQuant INT8)</text>
          <rect class="dd-mask" x="628" y="336" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="628" y="336" width="216" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="736" y="361" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Memory Bandwidth + Serial</text>
          <text class="dd-txt-ink" x="736" y="376" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Bound (GEMV)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Concurrency Level?">
          <rect class="dd-mask" x="396" y="464" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="464" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="470" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="424" y="479" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="507" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Concurrency Level?</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: W8A8-FP8 or W4A16-AWQ, W8A8-FP8 Only">
          <rect class="dd-mask" x="256" y="608" width="204" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="256" y="608" width="204" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="358" y="634" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">W8A8-FP8 or W4A16-AWQ</text>
          <text class="dd-txt-muted" x="358" y="652" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ EAGLE-3 Speculative Decoding</text>
          <rect class="dd-mask" x="500" y="608" width="204" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="608" width="204" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="602" y="634" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">W8A8-FP8 Only</text>
          <text class="dd-txt-muted" x="602" y="652" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Disable Speculative Decoding)</text>
        </g>
        <line class="dd-rule" x1="40" y1="700" x2="920" y2="700" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="716" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="728" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="736" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="728" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="736" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="728" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="736" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Critical Distinction: Weight-Only (`W4A16`) vs Weight-and-Activation (`W8A8`)

Many engineers confuse `W4A16` (4-bit weights, 16-bit activations) with `W8A8` (8-bit weights, 8-bit activations). Their hardware execution paths are fundamentally different:

1. **Weight-Only Quantization (`W4A16` — AWQ, GPTQ)**:
   - Weights sit in HBM packed as 4-bit integers (`0.5 bytes/param`, 4x smaller than BF16).
   - During the forward pass, fused CUDA kernels (such as **Marlin**) stream the 4-bit weights from HBM into SRAM registers, **dequantize them on-the-fly back to FP16/BF16**, and execute the matrix multiplication on **16-bit Tensor Cores**.
   - **Result**: Massive speedup at **small batch decode** ($B=1\text{--}16$) because HBM weight traffic drops by ~4x. However, at **large batch or long prefill** ($M \ge 128$), compute becomes the bottleneck, 16-bit Tensor Cores run at standard BF16 TFLOPS, *plus* you pay extra register instructions for dequantization—so `W4A16` actually becomes **slower than BF16/FP8** at high concurrency!
2. **Weight + Activation Quantization (`W8A8` — FP8, SmoothQuant INT8, NVFP4)**:
   - Both weights $W$ and activations $X$ are represented in 8-bit (or 4-bit on Blackwell), so multiplication runs natively on **FP8 / INT8 / FP4 Tensor Cores** at **2x to 4x the TFLOPS** of BF16, *and* HBM weight traffic drops by 2x to 4x simultaneously.
   - **Result**: Accelerates **both compute-bound prefill (TTFT) and bandwidth-bound decode (ITL)** across all batch sizes.

---

## 2. Numerical Formats & Scaling Granularity Under the Hood

### Bit-Layout Comparison Across Inference Data Types

$$\text{Floating Point Value} = (-1)^{\text{sign}} \times 2^{(\text{exponent} - \text{bias})} \times \left(1 + \frac{\text{mantissa}}{2^m}\right)$$

| Format | Total Bits | Sign / Exp / Mantissa | Dynamic Range (Max Normal) | Primary Production Role in 2027 |
| :--- | :--- | :--- | :--- | :--- |
| **BF16** | 16 | `1 / 8 / 7` | $\pm 3.39 \times 10^{38}$ | Training & unquantized reference baseline (same dynamic range as FP32). |
| **FP16** | 16 | `1 / 5 / 10` | $\pm 65,504$ | Legacy inference; prone to activation overflow without careful scaling. |
| **FP8 E4M3** | 8 | `1 / 4 / 3` | $\pm 448$ | **Universal Hopper/Blackwell inference standard** (higher precision via 3 mantissa bits). |
| **FP8 E5M2** | 8 | `1 / 5 / 2` | $\pm 57,344$ | Backward-pass training gradients or extreme-outlier KV tensors. |
| **INT8** | 8 | Symmetric `[-128, 127]` | Uniform linear steps | Pre-Hopper GPUs (A100/A10G) via SmoothQuant; requires outlier smoothing. |
| **INT4** | 4 | Asymmetric `[0, 15]` or `[-8, 7]` | 16 discrete levels | Memory-constrained deployments (`W4A16` AWQ / GPTQ-Marlin). |
| **NVFP4** | 4 (+ scale) | `1 / 2 / 1` + FP8 block scale | $\pm 6.0$ per 16-elem micro-block | Native **Blackwell (B200)** ultra-high-throughput serving (4x BF16 TFLOPS). |

### Scaling Factor Granularities & Overhead Math

To map a high-precision tensor $X$ into quantized target range $[-Q_{\max}, Q_{\max}]$ (where $Q_{\max} = 448$ for FP8 E4M3 or $7$ for symmetric INT4):

$$s = \frac{\max(|X|)}{Q_{\max}}, \qquad X_q = \text{clamp}\left(\text{round}\left(\frac{X}{s}\right), -Q_{\max}, Q_{\max}\right)$$

- **Per-Tensor Scaling**: One scalar FP32 scale $s$ for an entire $[8192, 8192]$ matrix. Zero memory overhead, fastest single Tensor Core GEMM call (`cublasLt`), works well for FP8 E4M3 weights on most dense models, but struggles if a single outlier channel dominates $\max(|X|)$.
- **Per-Channel (Weight) + Per-Token (Activation) Dynamic Scaling**:
  - Weight matrix $W \in \mathbb{R}^{K \times N}$ stores $N$ column scales $s_w \in \mathbb{R}^{1 \times N}$ offline.
  - Activation matrix $X \in \mathbb{R}^{M \times K}$ computes $M$ row scales $s_x \in \mathbb{R}^{M \times 1}$ dynamically on-the-fly in a fused preceding LayerNorm/RMSNorm kernel!
  - Output GEMM recovers exact outer-product scaling at zero extra HBM cost:
    $$Y = (X_q W_q) \odot (s_x \cdot s_w)$$
- **Group-Wise Scaling (`group_size = 128`, used in AWQ/GPTQ INT4)**:
  - Every contiguous block of 128 weights shares one FP16 scale ($2\text{ bytes}$) and one INT4 zero-point ($0.5\text{ bytes}$).
  - Effective bits per weight: $4 + \frac{16 + 4}{128} = \mathbf{4.156\text{ bits/param}}$.

---

## 3. Production Quantization Algorithms Deep Dive

### 3.1 Native FP8 (`W8A8-FP8` + `FP8 KV Cache`)

On NVIDIA Hopper (H100/H200), Ada (L40S), and Blackwell (B200), **dynamic per-token / per-channel FP8 E4M3** (generated via `llm-compressor` with zero calibration data needed for dynamic mode, or 512 calibration samples when calibrating static KV cache scales) is the undisputed production default:
- Retains **99.5% to 99.9%** of BF16 accuracy even on brittle coding, math, and tool-calling benchmarks.
- Cuts weight HBM by **50%**, doubles Tensor Core TFLOPS, and—when paired with calibrated `kv_scale`—cuts KV cache HBM by **50%**.

### 3.2 SmoothQuant (`W8A8-INT8` for A100 / Older Silicon)

Why does naive INT8 `W8A8` fail catastrophically on Transformers above 6.7B parameters? Xiao et al. discovered **systematic emergent activation outliers**: in specific fixed feature channels $j$, activation magnitudes $|X_{:, j}|$ routinely reach $50\text{--}100\times$ larger than all other channels across *every* token. Per-token scaling stretches the INT8 grid to fit that single outlier, crushing 99% of normal channels to `0`! Meanwhile, weights $W_{j, :}$ are flat and easy to quantize.

**SmoothQuant** mathematically migrates quantization difficulty from activations $X$ onto weights $W$ offline via a channel-wise diagonal smoothing vector $s \in \mathbb{R}^K$:

$$Y = X W = \underbrace{\left(X \cdot \text{diag}(s)^{-1}\right)}_{\hat{X}\text{ (smoothed, outlier-free)}} \cdot \underbrace{\left(\text{diag}(s) \cdot W\right)}_{\hat{W}\text{ (folded offline into weights)}}$$

The optimal migration balance factor $\alpha \in [0, 1]$ (typically $\alpha = 0.5$) equalizes dynamic ranges across both matrices:

$$s_j = \frac{\max(|X_{:, j}|)^\alpha}{\max(|W_{j, :}|)^{1-\alpha}}$$

Because $\text{diag}(s)^{-1}$ is fused directly into the preceding LayerNorm/RMSNorm affine weight $\gamma$, SmoothQuant adds **zero runtime latency overhead**.

### 3.3 GPTQ (`W4A16` via Second-Order Hessian Error Compensation)

GPTQ (Frantar et al.) quantizes weight rows one column (or block of 128 columns) at a time while minimizing layer-wise output squared error $\|W X - \hat{W} X\|_2^2$ on a small calibration set (e.g., 128 sequences of 2,048 tokens). When weight $w_q$ is rounded to 4-bit $\text{quant}(w_q)$, GPTQ adjusts all **remaining unquantized weights** $w_{F}$ using the inverse Hessian $H_F^{-1}$, where $H = 2 X X^\top + \lambda I$:

$$\delta_F = -\frac{w_q - \text{quant}(w_q)}{\left[H_F^{-1}\right]_{qq}} \cdot \left(H_F^{-1}\right)_{:, q}$$

Using Cholesky decomposition and lazy block updates, GPTQ quantizes a 70B model in ~2 GPU-hours. In production, always pair GPTQ checkpoints with **Marlin** fused CUDA kernels (`quantization="gptq_marlin"` in vLLM) to avoid slow legacy dequantization paths.

### 3.4 AWQ (Activation-Aware Weight Quantization, `W4A16`)

Lin et al. observed a crucial insight: **not all weights are equally important**, and weight importance is determined by **activation magnitude, not weight magnitude**. Keeping just the top **0.1% to 1% salient weight channels** (those multiplied by the largest activation channels) in FP16 preserves almost all model quality—but mixed-precision FP16+INT4 inside one matrix ruins GPU memory coalescing!

Instead of mixed precision, **AWQ** multiplies salient weight channels by a scale $s > 1$ before uniform INT4 quantization (and fuses $1/s$ into the preceding layer):
- Because rounding error $\Delta = |\text{round}(w \cdot s) - w \cdot s| \le 0.5$ stays bounded while $s > 1$, the effective dequantized error $\Delta / s$ on salient channels shrinks by $1/s$, while non-salient channels comfortably absorb the slight range expansion without clipping.
- AWQ shows better out-of-distribution generalization on coding/instruction tasks than GPTQ because it does not overfit inverse Hessian updates to the calibration text domain.

### Production Quantization Comparison Matrix

| Method | Precision | Weight HBM (70B) | Coding / Tool Eval Retention | Prefill Speedup (TTFT) | Decode Speedup ($B=1$) | High-Batch Throughput ($B=128$) | Minimum GPU Required |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Dense BF16** | `W16A16` | ~140 GB | 100.0% (Baseline) | $1.0\times$ | $1.0\times$ | $1.0\times$ | Any Ampere+ (2x 80GB) |
| **FP8 Dynamic / Static** | `W8A8` + FP8 KV | ~70 GB | **99.6% - 99.9%** | **$1.7\times\text{--}1.9\times$** | **$1.8\times$** | **$2.1\times\text{--}2.6\times$** | Hopper / Ada / Blackwell |
| **SmoothQuant** | `W8A8` INT8 | ~70 GB | 98.5% - 99.2% | $1.5\times\text{--}1.7\times$ | $1.6\times$ | $1.8\times$ | Ampere (A100 / A10G) |
| **AWQ (Marlin)** | `W4A16` (g128) | ~37 GB | 97.5% - 98.8% | $0.90\times$ (dequant cost) | **$2.6\times\text{--}3.2\times$** | $1.1\times\text{--}1.3\times$ | Ampere+ (fits 1x 48/80GB!) |
| **GPTQ (Marlin)** | `W4A16` (g128) | ~37 GB | 97.0% - 98.5% | $0.90\times$ | **$2.6\times\text{--}3.2\times$** | $1.1\times\text{--}1.3\times$ | Ampere+ (fits 1x 48/80GB!) |
| **NVFP4** | `W4A4` (Block) | ~36 GB | 98.8% - 99.4% | **$3.0\times+$** | **$3.1\times+$** | **$3.5\times+$** | Blackwell (B200 / GB200) |

---

## 4. Speculative Decoding: Breaking the Serial Decode Bottleneck

Recall from Module 01 that single-user decode on an H100 has an arithmetic intensity of $I \approx 1\text{ FLOP/Byte}$—meaning verifying **5 tokens in parallel** for one sequence takes almost the **exact same wall-clock time** (~29ms) as generating **1 token**, because streaming the 70B weights from HBM once is the entire bottleneck!

**Speculative Decoding** exploits this unused compute slack via a **Guess-and-Verify** protocol that is **mathematically lossless** (provably identical token distribution to standard autoregressive decoding, even at `temperature > 0`).

### Exact Lossless Rejection Sampling Algorithm

Let $p(x \mid x_{<t})$ be the expensive **Target Model** and $q(x \mid x_{<t})$ be a tiny, fast **Draft Mechanism**:

1. **Draft Phase**: Run $q$ autoregressively $\gamma$ steps (e.g., $\gamma = 4$) to propose draft tokens $\tilde{x}_1, \tilde{x}_2, \dots, \tilde{x}_\gamma$ along with their draft probability distributions $q_1, \dots, q_\gamma$.
2. **Parallel Verification Phase**: Run the large Target Model $p$ **once** on the concatenated sequence $[x_{\text{prefix}}, \tilde{x}_1, \dots, \tilde{x}_\gamma]$. In a single forward pass, $p$ produces **$\gamma + 1$ target distributions** $p_1, p_2, \dots, p_\gamma, p_{\gamma+1}$!
3. **Modified Rejection Sampling** (iterating $i = 1 \dots \gamma$ sequentially on logits):
   - Draw $r_i \sim \text{Uniform}(0, 1)$.
   - **Accept** $\tilde{x}_i$ if $r_i \le \min\left(1, \frac{p_i(\tilde{x}_i)}{q_i(\tilde{x}_i)}\right)$.
   - On the **first rejection** at index $i$: discard $\tilde{x}_i, \dots, \tilde{x}_\gamma$, roll back their KV cache entries, and immediately **resample a guaranteed valid replacement token** $x_i'$ from the adjusted residual distribution:
     $$p_i'(x) = \frac{\max(0, p_i(x) - q_i(x))}{\sum_{v} \max(0, p_i(v) - q_i(v))}$$
   - If **all $\gamma$ tokens are accepted**, sample a **bonus $(\gamma+1)$-th token** directly from $p_{\gamma+1}(x)$! (For greedy decoding `temperature = 0`, this reduces to checking $\tilde{x}_i == \arg\max p_i$, plus taking $\arg\max p_{\gamma+1}$ when all match.)

```html preview title="Exact Lossless Rejection Sampling Algorithm"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Exact Lossless Rejection Sampling Algorithm</title>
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
    <p class="eyebrow">Sequence · Ai Agents</p>
    <h1>Exact Lossless Rejection Sampling Algorithm</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 548" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-quantization-speculative-decoding-1-title 02-quantization-speculative-decoding-1-desc">
        <title id="02-quantization-speculative-decoding-1-title">Exact Lossless Rejection Sampling Algorithm</title>
        <desc id="02-quantization-speculative-decoding-1-desc">Sequence diagram for Exact Lossless Rejection Sampling Algorithm illustrating relationships across Draft Head / EAGLE-3 (Fast), Target 70B Model (1 Parallel Pass), Paged KV Cache.</desc>
        <defs>
          <pattern id="02-quantization-speculative-decoding-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-quantization-speculative-decoding-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-quantization-speculative-decoding-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-quantization-speculative-decoding-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-quantization-speculative-decoding-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-quantization-speculative-decoding-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="258" y1="108" x2="258" y2="472" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="472" y1="108" x2="472" y2="472" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="670" y1="108" x2="670" y2="472" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Draft Head / EAGLE-3 to Draft Head / EAGLE-3">
          <path class="dd-line-link" d="M 258 152 H 294 V 176 H 260" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-quantization-speculative-decoding-1-arrow-link)"/>
          <rect class="dd-mask" x="302" y="158" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="364" y="167" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1. AUTOREGRESSIVELY…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Draft Head / EAGLE-3 to Target 70B Model">
          <line class="dd-line-link" x1="258" y1="208" x2="472" y2="208" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-quantization-speculative-decoding-1-arrow-link)"/>
          <rect class="dd-mask" x="307" y="189" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="365" y="198" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2. SUBMIT PREFIX +…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Target 70B Model to Target 70B Model">
          <path class="dd-line-muted" d="M 472 256 H 508 V 280 H 474" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-quantization-speculative-decoding-1-arrow)"/>
          <rect class="dd-mask" x="516" y="262" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="578" y="271" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">3. SINGLE GEMM FORW…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Target 70B Model to Target 70B Model">
          <path class="dd-line-muted" d="M 472 312 H 508 V 336 H 474" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-quantization-speculative-decoding-1-arrow)"/>
          <rect class="dd-mask" x="516" y="318" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="578" y="327" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4. VERIFY: ACCEPT &#x27;…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Target 70B Model to Target 70B Model">
          <path class="dd-line-muted" d="M 472 368 H 508 V 392 H 474" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-quantization-speculative-decoding-1-arrow)"/>
          <rect class="dd-mask" x="516" y="374" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="578" y="383" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">5. RESAMPLE REPLACE…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Target 70B Model to Paged KV Cache">
          <line class="dd-line-accent" x1="472" y1="424" x2="670" y2="424" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-quantization-speculative-decoding-1-arrow-accent)"/>
          <rect class="dd-mask" x="509" y="405" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="571" y="414" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">6. COMMIT 4 ACCEPTE…</text>
        </g>
        <rect class="dd-mask" x="172" y="32" width="172" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="172" y="32" width="172" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="180" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="198" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="258" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Draft Head / EAGLE-3</text>
        <text class="dd-txt-muted" x="258" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Fast</text>
        <rect class="dd-mask" x="400" y="32" width="144" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="400" y="32" width="144" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="408" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="422" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
        <text class="dd-txt-ink" x="472" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Target 70B Model</text>
        <text class="dd-txt-muted" x="472" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">1 Parallel Pass</text>
        <rect class="dd-mask" x="600" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="600" y="32" width="140" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="608" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="626" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
        <text class="dd-txt-ink" x="670" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Paged KV Cache</text>
        <line class="dd-rule" x1="40" y1="496" x2="920" y2="496" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="512" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="528" x2="68" y2="528" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-quantization-speculative-decoding-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="531" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="528" x2="212" y2="528" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-quantization-speculative-decoding-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="531" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="528" x2="352" y2="528" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-quantization-speculative-decoding-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="531" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### Expected Speedup & Acceptance Rate Math

Assume average token acceptance rate $\alpha \in [0, 1]$ and draft-to-target single-step latency ratio $c = \frac{T_{\text{draft}}}{T_{\text{target}}}$:

$$\mathbb{E}[\text{Tokens per Target Pass}] = \frac{1 - \alpha^{\gamma + 1}}{1 - \alpha}, \qquad \text{Net Wall-Clock Speedup} = \frac{1 - \alpha^{\gamma + 1}}{(1 - \alpha)(1 + \gamma \cdot c)}$$

**Worked Numbers ($\gamma = 5, c = 0.04$)**:
- If $\alpha = 0.85$ (typical on code generation, JSON tool calls, or SQL synthesis with EAGLE-3):
  - $\mathbb{E}[\text{Tokens}] = \frac{1 - 0.85^6}{1 - 0.85} = \frac{1 - 0.377}{0.15} = \mathbf{4.15\text{ tokens/step}}$.
  - $\text{Net Speedup} = \frac{4.15}{1 + 5(0.04)} = \frac{4.15}{1.20} = \mathbf{3.46\times}$ faster streaming tok/s!
- If $\alpha = 0.35$ (creative open-ended fiction with poorly aligned draft model, $c = 0.12$):
  - $\mathbb{E}[\text{Tokens}] = \frac{1 - 0.35^6}{0.65} = 1.53$, and $\text{Net Speedup} = \frac{1.53}{1.60} = \mathbf{0.96\times}$ (**net slowdown!**).

### Evolution of Speculative Architectures (2024 to 2027)

| Speculation Architecture | Extra VRAM Overhead | Typical $\alpha$ (Code / Agents) | How It Works & Operational Pros / Cons |
| :--- | :--- | :--- | :--- |
| **Standalone Draft Model** (e.g., 1B drafting 70B) | +2 GB + separate KV | $0.65\text{--}0.75$ | Requires identical tokenizer family; awkward TP mismatch (70B runs $TP=4$, 1B runs slower across $TP=4$ due to NCCL latency). |
| **Prompt Lookup / N-gram** (`ngram` in vLLM) | **0 MB** | $0.75+$ on edits/RAG, $0.20$ on chat | Searches prompt + prior output for matching $n$-gram suffixes and copies the next $k$ tokens. Free 2.5x win for code diffs & RAG citations! |
| **Medusa** | ~1-2% params | $0.70\text{--}0.78$ | Attaches $K$ independent MLP heads to target's top hidden state; verifies candidate trees via custom tree-attention mask. |
| **EAGLE-2 / EAGLE-3** | ~2-4% params (1 Transformer layer) | **$0.82\text{--}0.90$** | Autoregresses at the **feature (hidden-state) level** conditioned on sampled token embeddings + multi-layer target features, with dynamic draft trees. **2027 gold standard.** |
| **Native MTP (Multi-Token Prediction)** | Built into checkpoint (e.g., DeepSeek-V3) | **$0.85\text{--}0.90$** | Trained natively from pretraining to predict $t+1, t+2$ sequentially; zero separate calibration needed at serving time. |

### The Batch-Size Crossover Trap (Critical Interview & Production Gotcha)

Speculative decoding **is not free compute**—every rejected draft token wasted target FLOPs!
- At **$B = 4$** with $\gamma = 4$, the target model processes $4 \times 5 = 20$ tokens ($I \approx 20 \ll I_{\text{ridge}} = 295$). Those extra 16 verification FLOPs sit completely inside idle memory-bandwidth slack, giving a **2.5x speedup**.
- At **$B = 96$** concurrent sequences, standard decode is already at $I \approx 96$. Multiplying token load by $5\times$ ($96 \times 5 = 480$ tokens/step) pushes the GPU **past the Roofline ridge point into the compute-bound regime**! Now target step time jumps by $2.5\times$, destroying ITL for everyone and lowering cluster throughput.
- **Production Rule**: Configure `--speculative-disable-by-batch-size 32` (supported natively in vLLM/SGLang) so the scheduler automatically bypasses draft generation whenever active batch size exceeds the hardware crossover threshold!

---

## 5. Rigorous LLM Serving Benchmarking: TTFT, ITL, TPOT & Goodput

Never accept a single "tokens per second" number in a benchmark report without asking *which* tokens/sec and *at what P99 SLO*.

### Canonical Latency & Throughput Metrics

1. **TTFT (Time to First Token)**: $t_{\text{first\_token}} - t_{\text{request\_sent}}$. Measures network queuing + prefill compute. Interactive chat SLO: **P95 $\le 500\text{ ms}$**; coding agent with 32K cached context: **P95 $\le 800\text{ ms}$**.
2. **ITL (Inter-Token Latency)**: $t_{k} - t_{k-1}$ for each individual step $k \ge 2$. Captures stalls/hiccups caused by unchunked prefills or KV preemptions. Human reading speed is ~8-10 tok/s ($100\text{ ms}$), while crisp streaming UI requires **P95 ITL $\le 35\text{--}45\text{ ms}$** (>25 tok/s).
3. **TPOT (Time Per Output Token)**: $\frac{t_{\text{last\_token}} - t_{\text{first\_token}}}{N_{\text{out}} - 1}$. Request-averaged decode speed (smooths out single-frame spikes—always inspect **both** P99 ITL and P95 TPOT!).
4. **Output Throughput**: $\frac{\sum N_{\text{out}}}{\text{Benchmark Duration}}$ across the whole node (determines **USD per 1M generated tokens**).
5. **SLO Goodput (The Ultimate Metric)**: Maximum sustainable requests/second (or output tok/s) where **$\ge 95\%$ of requests simultaneously satisfy both the TTFT SLA and the TPOT/ITL SLA**. Raising batch size from 64 to 256 might increase raw throughput by 18% while crashing SLO Goodput to **zero** because P95 TPOT crosses 90ms!

### Reproducible Production Benchmark Commands

```bash
# 1. Serve Qwen3-32B-FP8 with EAGLE-3 Speculative Decoding + Dynamic Batch Cutoff
vllm serve Qwen/Qwen3-32B-Instruct-FP8 \
  --kv-cache-dtype fp8 \
  --speculative-config '{
    "method": "eagle3",
    "model": "yuhuili/EAGLE3-Qwen3-32B",
    "num_speculative_tokens": 4,
    "disable_by_batch_size": 32
  }' \
  --enable-prefix-caching \
  --enable-chunked-prefill \
  --max-num-batched-tokens 4096

# 2. Sweep realistic agentic traffic (8K shared prefix + 2K unique input, 512 output)
#    and evaluate Goodput against TTFT <= 600ms and TPOT <= 35ms
vllm bench serve \
  --backend openai-chat \
  --base-url http://127.0.0.1:8000 \
  --model Qwen/Qwen3-32B-Instruct-FP8 \
  --dataset-name prefix_repetition \
  --prefix-repetition-prefix-len 8192 \
  --prefix-repetition-suffix-len 2048 \
  --prefix-repetition-num-prefixes 8 \
  --prefix-repetition-output-len 512 \
  --num-prompts 500 \
  --request-rate 12 \
  --goodput ttft:600 tpot:35 \
  --percentile-metrics ttft,tpot,itl,e2el \
  --metric-percentiles 50,95,99
```

---

## 5.5 Production Quantization Recipe (`llm-compressor` FP8 + Calibrated KV Scales)

In 2027, avoid ad-hoc unmaintained quantization scripts; use the unified `llm-compressor` pipeline (native to vLLM's `compressed-tensors` format) so weight scales, activation schemes, and calibrated FP8 KV cache scales serialize cleanly into HuggingFace `config.json`:

```python
from datasets import load_dataset
from transformers import AutoModelForCausalLM, AutoTokenizer
from llmcompressor import oneshot
from llmcompressor.modifiers.quantization import QuantizationModifier

MODEL_ID = "Qwen/Qwen3-32B-Instruct"
OUTPUT_DIR = "./Qwen3-32B-Instruct-FP8-KV"

model = AutoModelForCausalLM.from_pretrained(MODEL_ID, torch_dtype="auto", device_map="auto")
tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)

# Representative domain calibration samples (crucial for accurate KV cache outlier scaling!)
raw_ds = load_dataset("HuggingFaceH4/ultrachat_200k", split="train_sft[:512]")
calib_ds = raw_ds.map(
    lambda row: {
        "text": tokenizer.apply_chat_template(row["messages"], tokenize=False)
    }
)

# W8A8 Dynamic FP8 E4M3 on Linear Layers + Calibrated Static FP8 KV Cache Scales
# Notice we explicitly exclude lm_head (and *.mlp.gate on MoE models)!
recipe = QuantizationModifier(
    targets="Linear",
    scheme="FP8_DYNAMIC",
    ignore=["lm_head", "re:.*mlp\\.gate$"],
    kv_cache_scheme={
        "num_bits": 8,
        "type": "float",
        "strategy": "tensor",
        "dynamic": False,
        "symmetric": True,
    },
)

oneshot(
    model=model,
    dataset=calib_ds,
    recipe=recipe,
    max_seq_length=4096,
    num_calibration_samples=512,
    output_dir=OUTPUT_DIR,
)
tokenizer.save_pretrained(OUTPUT_DIR)
```

### Quick Python Calculator: Speculative Decoding Crossover Check

Before turning on speculative decoding in production, run this sanity check against your observed acceptance rate $\alpha$ and GPU Roofline ridge point:

```python
def speculative_net_speedup(
    alpha: float,
    gamma: int = 4,
    draft_to_target_cost: float = 0.04,
    active_batch_size: int = 8,
    gpu_ridge_point: float = 295.0,  # H100 BF16 = 295, H200 BF16 = 206
) -> dict[str, float | bool]:
    expected_tokens = (1.0 - alpha ** (gamma + 1)) / (1.0 - alpha)
    effective_tokens_in_pass = active_batch_size * (gamma + 1)

    # Once batch * (gamma + 1) exceeds ridge point, target forward pass time scales up linearly!
    compute_penalty = max(1.0, effective_tokens_in_pass / gpu_ridge_point)
    step_overhead = compute_penalty + gamma * draft_to_target_cost
    speedup = expected_tokens / step_overhead

    return {
        "expected_tokens_per_step": round(expected_tokens, 2),
        "compute_bound_penalty": round(compute_penalty, 2),
        "net_wallclock_speedup": round(speedup, 2),
        "should_enable_speculation": speedup > 1.10,
    }
```

---

## 6. Pitfalls & Failure Modes Checklist

- **Quantizing Small MoE Routers or Vision Projectors**: Never quantize MoE gating routers (`gate` linear layer) or multimodal ViT projection layers to INT4/FP8—keep router gates in FP32/BF16 (`ignore=["*.mlp.gate"]`), or expert routing entropy collapses.
- **Using FP8 KV Cache Without Calibrated `kv_scale` on Outliers**: Some attention heads exhibit large Key RoPE magnitudes; running `--kv-cache-dtype fp8` with default scale `1.0` instead of calibrated per-layer scales degrades needle-in-a-haystack retrieval past 32K tokens.
- **Evaluating Quantization Only on WikiText Perplexity**: A bad INT4 quantization frequently changes perplexity by only `0.15` while dropping multi-step tool-JSON schema validity or SWE-bench coding pass rates by **8% to 14%**. Always benchmark on your domain's structured-output and coding evals.
- **Mismatching Draft Temperature and Target Temperature**: Speculative rejection sampling requires $q_i(x)$ and $p_i(x)$ to have identical temperature/top-p transformations applied before computing $p_i(x) / q_i(x)$; mismatched sampling wrappers break lossless convergence and collapse acceptance rate $\alpha$.

Next, see **[03-ENTERPRISE-LLM-GATEWAY-ARCHITECTURE.md](03-ENTERPRISE-LLM-GATEWAY-ARCHITECTURE.md)** to architect the distributed proxy data plane that sits in front of these GPU clusters and cloud APIs.
