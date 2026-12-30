# Frontier LLM Pretraining, Post-Training & Multimodal Internals

## Scope Boundaries & Architectural Position

Most production engineers encounter Large Language Models only *after* weights are frozen—optimizing KV caches, vLLM PagedAttention pools, quantization kernels, and SSE gateways. Yet every serving invariant in 2027 is dictated upstream during **model creation**: why DeepSeek-V3/R1 compresses KV caches by $93\%$ via Multi-Head Latent Attention (MLA), why FP8 checkpoints require $1 \times 128$ tile scaling rather than naive per-tensor scalars, why reasoning models emit $12\text{K}$ self-verification tokens via Clip-Higher GRPO, and how native Omni-models stream duplex speech in $< 200\text{ ms}$ without an ASR-to-TTS cascade.

> [!IMPORTANT]
> **Explicit Vault Scope Boundary**: This track covers **weight synthesis, representation geometry, 4D distributed training physics, RL post-training, and native multimodal fusion**. It directly complements—and intentionally avoids duplicating—**[LLM Inference, AI Gateways & FinOps (`../llm-inference-gateway`)](../llm-inference-gateway/00-README.md)**, which owns frozen-weight serving (`vLLM`/`SGLang`), speculative decoding, Go/Redis SSE gateways, prompt caching, and OpenTelemetry token economics.

| Engineering Concern | Covered Here (`llm-pretraining-posttraining`) | Covered in Companion (`llm-inference-gateway`) | Upstream-to-Downstream Handoff Artifact |
| :--- | :--- | :--- | :--- |
| **Attention & Memory** | RoPE/YaRN frequency math, QK-Norm, Decoupled MLA ($c_t^{KV} = W^{DKV} h_t$) & matrix absorption | PagedAttention block tables, RadixAttention prefix trees, RDMA prefill/decode disaggregation | Latent rank $d_c = 512$ + $d_h^R = 64$ fixes serving KV footprint at $576$ elements/token/layer |
| **Sparsity & Precision** | Fine-grained MoE ($N_r = 256$), Aux-Loss-Free bias routing, FP8 tile/block-scaled WGMMA pretraining | W8A8/NVFP4/AWQ post-training quantization, expert-parallel decode all-to-all scheduling | Native FP8 block-scaled weights eliminate PTQ calibration degradation at serving time |
| **Distributed Systems** | $16\Psi$ AdamW state math, ZeRO/FSDP, Megatron TP, DualPipe PP, Ring/Ulysses Context Parallelism | Continuous batching, chunked prefill, EAGLE-3 speculative decoding, Goodput SLOs | Multi-Token Prediction (MTP) heads trained upstream serve directly as EAGLE/self-draft heads |
| **Alignment & Length** | SFT vs PPO, DPO likelihood displacement, GRPO, DAPO Clip-Higher, Dr. GRPO, RLVR sandboxes | Adaptive thinking effort sweeps, SSE heartbeat framing during long CoT pauses, TPM rate buckets | Unbiased token-level RLVR shapes reasoning trace length distributions ($P_{50}$ vs $P_{99}$ decode budgets) |

---

## The 2027 End-to-End Frontier Training Pipeline

Modern frontier models are no longer produced by a single monolithic pretraining run followed by lightweight RLHF. They emerge from a **six-stage multi-regime curriculum** where optimizer schedules, sequence lengths, data mixtures, and objective functions shift deliberately across phases.

```html preview title="The 2027 End-to-End Frontier Training Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The 2027 End-to-End Frontier Training Pipeline</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Ai Agents</p>
    <h1>The 2027 End-to-End Frontier Training Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">The 2027 End-to-End Frontier Training Pipeline</title>
        <desc id="00-readme-0-0-desc">Steps diagram for The 2027 End-to-End Frontier Training Pipeline illustrating relationships across 1. Data Curation MinHash LSH + Classifier Tiers (15T-30T tok), 2. Base Pretraining MoE + MLA + MTP 4K-8K ctx, FP8, 3. Mid</desc>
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
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="88" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="272" y="188" width="184" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="456" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="4" data-index="4" data-focal="true" x="640" y="188" width="184" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="640" y1="188" x2="824" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="640" y1="236" x2="824" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="824" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="6" data-index="6" x="1008" y="188" width="184" height="48" fill="rgba(45,49,66,0.09)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Data Curation">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="180" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="180" y1="128" x2="180" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="180" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="180" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="168" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="180" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Data Curation</text>
          <text class="dd-txt-muted" x="180" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">MinHash LSH + Classifier ·</text>
          <text class="dd-txt-muted" x="180" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Tiers (15T-30T tok)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Base Pretraining">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="364" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="364" y1="128" x2="364" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="364" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="364" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="352" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="364" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Base Pretraining</text>
          <text class="dd-txt-muted" x="364" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">MoE + MLA + MTP · 4K-8K ctx,</text>
          <text class="dd-txt-muted" x="364" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">FP8</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Mid-Training">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="548" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="548" y1="128" x2="548" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="548" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="548" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="536" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="548" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mid-Training</text>
          <text class="dd-txt-muted" x="548" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">YaRN 8K-&gt;128K-&gt;1M ·</text>
          <text class="dd-txt-muted" x="548" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">STEM/Code Annealing</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Cold-Start SFT">
          <text class="dd-txt-accent" data-role="number" data-step="4" x="732" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-accent" x1="732" y1="128" x2="732" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="732" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="4" data-focal="true" cx="732" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="720" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-accent" x="732" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cold-Start SFT</text>
          <text class="dd-txt-muted" x="732" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Curated CoT, Tool IR · &amp;</text>
          <text class="dd-txt-muted" x="732" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Safety Rubrics</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: RLVR &amp; GRPO/DAPO">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="916" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="916" y1="128" x2="916" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="916" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="916" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="904" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="916" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RLVR &amp; GRPO/DAPO</text>
          <text class="dd-txt-muted" x="916" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Math/SWE Verifiers + ·</text>
          <text class="dd-txt-muted" x="916" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Preference Polish</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Native Multimodal">
          <text class="dd-txt-muted" data-role="number" data-step="6" x="1100" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">06</text>
          <line class="dd-line-muted" x1="1100" y1="128" x2="1100" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1100" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="6" cx="1100" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1088" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878" /></svg>
          <text class="dd-txt-ink" x="1100" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Native Multimodal</text>
          <text class="dd-txt-muted" x="1100" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2D-RoPE ViT, RVQ Audio · &amp;</text>
          <text class="dd-txt-muted" x="1100" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">MoT Diffusion</text>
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

<doc-steps>
<doc-step title="Stage 1 — Petabyte Curation & Synthetic Annealing Pools">

Raw CommonCrawl petabytes undergo URL/boilerplate stripping, exact substring + global **MinHash LSH** deduplication, FastText/BERT quality-tier filtering, and domain re-weighting—augmented by trillions of verifier-checked synthetic STEM, theorem-proving, and repository-level code trajectories.

</doc-step>
<doc-step title="Stage 2 — FP8 Sparse MoE + MLA Base Pretraining">

Trained at $4\text{K}\text{--}8\text{K}$ context length under a **Warmup-Stable-Decay (WSD)** schedule using fine-grained shared+routed MoE, Auxiliary-Loss-Free bias balancing, Multi-Token Prediction (MTP), and tile/block-scaled FP8 GEMMs across 4D-parallel GPU clusters.

</doc-step>
<doc-step title="Stage 3 — Long-Context Mid-Training & Cooldown Annealing">

During the WSD decay phase (final $10\text{--}15\%$ of tokens), high-quality code, math, and long-document packs replace noisy web text while RoPE base frequencies expand via **YaRN / ABF** ($b: 10^4 \to 10^6\text{--}10^7$) under Ring/Ulysses Context Parallelism up to $128\text{K}\text{--}1\text{M}+$ tokens.

</doc-step>
<doc-step title="Stage 4 — Rejection-Sampled SFT & Format Cold-Start">

Packed, masked supervised fine-tuning (`assistant`-only loss masks) instills canonical chat delimiters, deterministic tool-call schemas, and clean `<think>...</think>` cold-start trajectories (~$10\text{K}\text{--}500\text{K}$ curated traces) before large-scale reinforcement learning.

</doc-step>
<doc-step title="Stage 5 — RLVR (GRPO / DAPO / Dr. GRPO) & General RLHF">

On-policy rollout groups interact with deterministic sandboxes (compilers, unit tests, symbolic math verifiers) optimized via **DAPO / Dr. GRPO** to induce self-correction, backtracking, and test-time scaling, followed by general rubric/constitutional RLHF for tone and open-ended helpfulness.

</doc-step>
<doc-step title="Stage 6 — Early-Fusion Omni & Unified World Modeling">

Rather than bolting frozen vision encoders onto late adapters alone, frontier architectures interleave **2D/M-RoPE native-resolution visual patches**, **12.5 Hz RVQ semantic+acoustic audio tokens**, and **Transfusion / Mixture-of-Transformers (MoT)** continuous flow-matching latents inside one unified sequence.

</doc-step>
</doc-steps>

---

## First-Principles FLOPs ($C \approx 6ND$), Chinchilla & Overtraining Physics

### Why Pretraining Costs $6ND$ FLOPs (and $8ND$ with Full Recompute)

For a dense Transformer with $N$ non-embedding parameters (or **active parameters** $N_{\text{act}}$ per token in a Sparse MoE) trained on $D$ tokens, matrix multiplications dominate compute when sequence length $S \ll d_{\text{model}}$:

1. **Forward Pass ($\approx 2N$ FLOPs/token)**: Every active weight $w_{ij}$ executes one multiply-accumulate ($2$ FLOPs) per token.
2. **Backward Pass ($\approx 4N$ FLOPs/token)**: Backpropagation requires *two* GEMMs per linear layer—computing input activation gradients $\frac{\partial \mathcal{L}}{\partial x} = \frac{\partial \mathcal{L}}{\partial y} W^\top$ ($2N$ FLOPs) and weight gradients $\frac{\partial \mathcal{L}}{\partial W} = x^\top \frac{\partial \mathcal{L}}{\partial y}$ ($2N$ FLOPs).
3. **Activation Checkpointing Tax ($+0\text{ to }+2N$ FLOPs/token)**: Full layer recomputation re-runs the forward pass during backprop, raising compute to $C \approx 8 N_{\text{act}} D$. Selective checkpointing (recomputing only attention softmax/dropout while retaining GEMM outputs) keeps total compute near **$C \approx 6.2 N_{\text{act}} D$**.

Given a cluster of $G$ GPUs with peak Tensor Core throughput $F_{\text{peak}}$ and achieved **Model FLOPs Utilization ($\text{MFU} \in [0.35, 0.58]$)**, wall-clock training duration is:

$$T_{\text{days}} = \frac{6 N_{\text{act}} D}{G \cdot F_{\text{peak}} \cdot \text{MFU} \cdot 86{,}400}$$

### Chinchilla Compute-Optimality vs 2027 Inference-Optimal Overtraining

Hoffmann et al. (Chinchilla) modeled validation cross-entropy loss as a power-law sum over irreducible data entropy $E$, model capacity $N$, and token count $D$:

$$L(N, D) = E + \frac{A}{N^\alpha} + \frac{B}{D^\beta}, \qquad (E \approx 1.69,\; A \approx 406.4,\; B \approx 410.7,\; \alpha \approx 0.34,\; \beta \approx 0.28)$$

Minimizing $L(N, D)$ subject to a *training-only* budget $C_{\text{train}} = 6ND$ yields roughly equal scaling exponents and the classic rule **$D_{\text{opt}} \approx 20 N$**. However, Chinchilla ignores **lifetime inference compute** $C_{\text{infer}} = 2 N D_{\text{infer}}$ across trillions of served production tokens! Minimizing $L(N, D_{\text{train}})$ subject to **Total Lifecycle FLOPs**:

$$C_{\text{lifecycle}} = 6 N D_{\text{train}} + 2 N D_{\text{infer}}$$

pushes optimal model size $N^*$ dramatically smaller and optimal token multiplier $D_{\text{train}} / N^*$ into the **$150\times \text{ to } 2{,}000\times$ overtraining regime**:

| Model Archetype | Total Params ($N_{\text{tot}}$) | Active Params ($N_{\text{act}}$) | Training Tokens ($D$) | Ratio ($D / N_{\text{act}}$) | Training FLOPs ($6 N_{\text{act}} D$) | Est. H800/H100 Cost (@ USD 2.20/hr, 45% MFU) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Chinchilla-70B (2022)** | $70\text{B}$ | $70\text{B}$ | $1.4\text{T}$ | $20\times$ (Chinchilla) | $5.88 \times 10^{23}$ | ~USD 2.1M |
| **Llama-3-8B (Overtrained Dense)** | $8\text{B}$ | $8\text{B}$ | $15.0\text{T}$ | **$1{,}875\times$** | $7.20 \times 10^{23}$ | ~USD 2.6M |
| **DeepSeek-V3 (FP8 MoE + MLA)** | $671\text{B}$ | $37\text{B}$ | $14.8\text{T}$ | **$400\times$** | $3.29 \times 10^{24}$ | ~USD 5.6M (FP8 ~55% eff.) |
| **Frontier Dense-405B** | $405\text{B}$ | $405\text{B}$ | $15.6\text{T}$ | $38.5\times$ | $3.79 \times 10^{25}$ | ~USD 135M |

> [!WARNING]
> **The Data-Wall & Diminishing-Return Limit**: Beyond $D/N \approx 2{,}000\times$, $\partial L / \partial D \propto D^{-(\beta+1)}$ flattens while multi-epoch repetition over finite high-quality text (>4 epochs) degrades generalization rapidly (Muennighoff et al.). Sub-10B models in 2027 therefore switch from raw cross-entropy overtraining to **logit/hidden-state distillation + RLVR** once $D$ crosses $15\text{T}\text{--}25\text{T}$ tokens.

```html preview title="Figure 1 — Parametric Iso-Loss Contours & Lifecycle Inference-Optimal Overtraining"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: var(--docs-bg, #ffffff);
    color: var(--docs-fg, #1e293b);
    font-family: Georgia, 'Cambria', 'Times New Roman', serif;
    padding: 18px 20px 14px;
    line-height: 1.45;
  }
  .fig-frame {
    border-top: 1.5px solid var(--docs-heading, #0f172a);
    border-bottom: 1px solid var(--docs-border, #cbd5e1);
    padding: 12px 0 10px;
  }
  .fig-kicker {
    font-family: ui-monospace, 'JetBrains Mono', monospace;
    font-size: 10.5px;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--docs-muted, #64748b);
    margin-bottom: 3px;
  }
  .fig-title {
    font-size: 17px;
    font-weight: 700;
    color: var(--docs-heading, #0f172a);
    margin-bottom: 4px;
  }
  .fig-subtitle {
    font-size: 13px;
    color: var(--docs-muted, #64748b);
    font-style: italic;
    margin-bottom: 12px;
  }
  .controls-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 18px;
    align-items: center;
    padding: 8px 0 10px;
    border-top: 1px solid var(--docs-border, #cbd5e1);
    border-bottom: 1px solid var(--docs-border, #cbd5e1);
    margin-bottom: 10px;
    font-family: ui-monospace, 'JetBrains Mono', monospace;
    font-size: 11.5px;
  }
  .ctrl {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1 1 230px;
  }
  .ctrl label {
    color: var(--docs-muted, #64748b);
    white-space: nowrap;
  }
  .ctrl input[type="range"] {
    flex: 1;
    accent-color: var(--docs-accent, #0ea5e9);
    cursor: pointer;
  }
  .ctrl .val {
    color: var(--docs-heading, #0f172a);
    font-weight: 600;
    min-width: 74px;
    text-align: right;
  }
  canvas {
    width: 100%;
    height: 310px;
    display: block;
  }
  .fig-caption {
    margin-top: 10px;
    padding-top: 8px;
    border-top: 1px dotted var(--docs-border, #cbd5e1);
    font-size: 12.5px;
    color: var(--docs-fg, #334155);
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 8px;
  }
  .eq-readout {
    font-family: ui-monospace, 'JetBrains Mono', monospace;
    font-size: 11.5px;
    color: var(--docs-accent, #0ea5e9);
  }
</style>
</head>
<body>
<div class="fig-frame">
  <div class="fig-kicker">Figure 1 &middot; Scaling Law Geometry &amp; Lifecycle Compute Allocation</div>
  <div class="fig-title">Chinchilla Iso-Loss Contours vs. Inference-Amortized Overtraining Shift</div>
  <div class="fig-subtitle">Parametric surface L(N, D) = 1.69 + 406.4 &middot; N<sup>&minus;0.34</sup> + 410.7 &middot; D<sup>&minus;0.28</sup> under fixed target validation loss vs. lifetime served tokens D<sub>infer</sub>.</div>

  <div class="controls-bar">
    <div class="ctrl">
      <label for="lossTarget">Target Loss L*:</label>
      <input id="lossTarget" type="range" min="1.86" max="2.25" step="0.01" value="1.96">
      <span class="val" id="lossVal">1.96 nats</span>
    </div>
    <div class="ctrl">
      <label for="inferLog">Lifetime Served D<sub>infer</sub>:</label>
      <input id="inferLog" type="range" min="11.0" max="15.3" step="0.1" value="14.3">
      <span class="val" id="inferVal">200T tok</span>
    </div>
  </div>

  <canvas id="isoCanvas"></canvas>

  <div class="fig-caption">
    <span id="narrativeOut">At fixed target quality L*, rising inference demand shifts optimal active parameters N* smaller along the iso-loss contour.</span>
    <span class="eq-readout" id="mathOut"></span>
  </div>
</div>

<script>
(function() {
  var canvas = document.getElementById('isoCanvas');
  var ctx = canvas.getContext('2d');
  var lossInput = document.getElementById('lossTarget');
  var inferInput = document.getElementById('inferLog');
  var lossValEl = document.getElementById('lossVal');
  var inferValEl = document.getElementById('inferVal');
  var mathOut = document.getElementById('mathOut');
  var narrativeOut = document.getElementById('narrativeOut');

  var E = 1.69, A = 406.4, B = 410.7, ALPHA = 0.34, BETA = 0.28;

  function theme() {
    var cs = getComputedStyle(document.documentElement);
    var dark = document.documentElement.classList.contains('dark') || document.documentElement.dataset.theme === 'dark';
    return {
      dark: dark,
      accent: cs.getPropertyValue('--docs-accent').trim() || '#0ea5e9',
      fg: cs.getPropertyValue('--docs-fg').trim() || (dark ? '#e2e8f0' : '#1e293b'),
      heading: cs.getPropertyValue('--docs-heading').trim() || (dark ? '#f8fafc' : '#0f172a'),
      muted: cs.getPropertyValue('--docs-muted').trim() || (dark ? '#94a3b8' : '#64748b'),
      border: cs.getPropertyValue('--docs-border').trim() || (dark ? '#334155' : '#cbd5e1')
    };
  }

  function fmtCount(x) {
    if (x >= 1e15) return (x / 1e15).toFixed(1) + 'P';
    if (x >= 1e12) return (x / 1e12).toFixed(1) + 'T';
    if (x >= 1e9) return (x / 1e9).toFixed(1) + 'B';
    return (x / 1e6).toFixed(0) + 'M';
  }

  function dForLoss(N, L) {
    var rem = L - E - A * Math.pow(N, -ALPHA);
    if (rem <= 1e-5) return Infinity;
    return Math.pow(B / rem, 1 / BETA);
  }

  function solveOptima(Ltarget, Dinfer) {
    var bestTrain = { c: Infinity, n: 0, d: 0 };
    var bestLife = { c: Infinity, n: 0, d: 0 };
    for (var i = 0; i <= 500; i++) {
      var logN = 8.5 + (i / 500) * 3.5;
      var N = Math.pow(10, logN);
      var D = dForLoss(N, Ltarget);
      if (!isFinite(D) || D > 1e16) continue;
      var cTrain = 6 * N * D;
      var cLife = cTrain + 2 * N * Dinfer;
      if (cTrain < bestTrain.c) bestTrain = { c: cTrain, n: N, d: D };
      if (cLife < bestLife.c) bestLife = { c: cLife, n: N, d: D };
    }
    return { train: bestTrain, life: bestLife };
  }

  function draw() {
    var t = theme();
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    var W = Math.max(320, rect.width);
    var H = 310;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    var Ltarget = parseFloat(lossInput.value);
    var Dinfer = Math.pow(10, parseFloat(inferInput.value));
    lossValEl.textContent = Ltarget.toFixed(2) + ' nats';
    inferValEl.textContent = fmtCount(Dinfer) + ' tok';

    var opt = solveOptima(Ltarget, Dinfer);
    var stacked = W < 620;

    // Left panel: Log-Log (N, D) Contour Plane
    var p1 = {
      x: 52, y: 24,
      w: stacked ? W - 68 : Math.floor(W * 0.56) - 66,
      h: stacked ? 132 : H - 62
    };
    // Right panel: Lifecycle FLOPs vs Active Params N along L = L*
    var p2 = {
      x: stacked ? 52 : Math.floor(W * 0.56) + 34,
      y: stacked ? 182 : 24,
      w: stacked ? W - 68 : W - Math.floor(W * 0.56) - 48,
      h: stacked ? 102 : H - 62
    };

    var logNMin = 8.7, logNMax = 11.8;
    var logDMin = 9.8, logDMax = 14.3;
    function mapX1(logN) { return p1.x + ((logN - logNMin) / (logNMax - logNMin)) * p1.w; }
    function mapY1(logD) { return p1.y + p1.h - ((logD - logDMin) / (logDMax - logDMin)) * p1.h; }

    // Subtle scientific grid & axes for Panel 1
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 0.7;
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = t.muted;
    [9, 10, 11].forEach(function(ln) {
      var x = mapX1(ln);
      ctx.beginPath(); ctx.moveTo(x, p1.y); ctx.lineTo(x, p1.y + p1.h); ctx.stroke();
      var lbl = ln === 9 ? '1B' : (ln === 10 ? '10B' : '100B');
      ctx.fillText(lbl, x - 10, p1.y + p1.h + 14);
    });
    [10, 11, 12, 13, 14].forEach(function(ld) {
      var y = mapY1(ld);
      ctx.beginPath(); ctx.moveTo(p1.x, y); ctx.lineTo(p1.x + p1.w, y); ctx.stroke();
      var lbl = ld === 10 ? '10B' : (ld === 11 ? '100B' : (ld === 12 ? '1T' : (ld === 13 ? '10T' : '100T')));
      ctx.fillText(lbl, p1.x - 34, y + 3);
    });

    // Chinchilla D = 20N reference ray
    ctx.save();
    ctx.beginPath(); ctx.rect(p1.x, p1.y, p1.w, p1.h); ctx.clip();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = t.muted;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(mapX1(8.7), mapY1(8.7 + Math.log10(20)));
    ctx.lineTo(mapX1(11.8), mapY1(11.8 + Math.log10(20)));
    ctx.stroke();

    // Background iso-loss contours
    var levels = [2.22, 2.10, 2.00, 1.92, 1.86];
    ctx.setLineDash([]);
    levels.forEach(function(lv) {
      ctx.beginPath();
      var started = false;
      for (var k = 0; k <= 160; k++) {
        var ln = logNMin + (k / 160) * (logNMax - logNMin);
        var d = dForLoss(Math.pow(10, ln), lv);
        if (!isFinite(d)) continue;
        var ld = Math.log10(d);
        if (ld > logDMax + 0.5) continue;
        var cx = mapX1(ln), cy = mapY1(ld);
        if (!started) { ctx.moveTo(cx, cy); started = true; } else { ctx.lineTo(cx, cy); }
      }
      ctx.strokeStyle = t.border;
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Active L* contour highlighted in accent
    ctx.beginPath();
    var stActive = false;
    for (var m = 0; m <= 200; m++) {
      var lnA = logNMin + (m / 200) * (logNMax - logNMin);
      var dA = dForLoss(Math.pow(10, lnA), Ltarget);
      if (!isFinite(dA)) continue;
      var ldA = Math.log10(dA);
      if (ldA > logDMax + 0.6) continue;
      var ax = mapX1(lnA), ay = mapY1(ldA);
      if (!stActive) { ctx.moveTo(ax, ay); stActive = true; } else { ctx.lineTo(ax, ay); }
    }
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Empirical landmarks
    var landmarks = [
      { name: 'Chinchilla-70B', n: 7e10, d: 1.4e12 },
      { name: 'Llama3-8B (15T)', n: 8e9, d: 1.5e13 },
      { name: 'DS-V3 (37B act)', n: 3.7e10, d: 1.48e13 }
    ];
    ctx.font = 'italic 10.5px Georgia, serif';
    landmarks.forEach(function(lm) {
      var lx = mapX1(Math.log10(lm.n)), ly = mapY1(Math.log10(lm.d));
      ctx.fillStyle = t.muted;
      ctx.beginPath(); ctx.arc(lx, ly, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillText(lm.name, lx + 5, ly - 4);
    });

    // Plot Train-Optimal vs Lifecycle-Optimal points on L*
    if (opt.train.n > 0) {
      var tx = mapX1(Math.log10(opt.train.n)), ty = mapY1(Math.log10(opt.train.d));
      ctx.fillStyle = t.heading;
      ctx.beginPath(); ctx.arc(tx, ty, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    if (opt.life.n > 0) {
      var ox = mapX1(Math.log10(opt.life.n)), oy = mapY1(Math.log10(opt.life.d));
      ctx.fillStyle = t.accent;
      ctx.beginPath(); ctx.arc(ox, oy, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = t.heading;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();

    // Hairline axes for Panel 1
    ctx.strokeStyle = t.heading;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y); ctx.lineTo(p1.x, p1.y + p1.h); ctx.lineTo(p1.x + p1.w, p1.y + p1.h);
    ctx.stroke();
    ctx.font = 'italic 11.5px Georgia, serif';
    ctx.fillStyle = t.heading;
    ctx.fillText('a. Iso-Loss Plane: Active Params N vs. Training Tokens D', p1.x, p1.y - 7);
    if (!stacked) {
      ctx.fillStyle = t.muted;
      ctx.fillText('Active Parameters N (log scale)', p1.x + p1.w * 0.28, p1.y + p1.h + 30);
    }

    // Panel 2: U-shaped FLOPs cost along iso-loss curve L*
    var ptsTrain = [], ptsLife = [];
    var minLogC = Infinity, maxLogC = -Infinity;
    for (var q = 0; q <= 180; q++) {
      var ln2 = logNMin + (q / 180) * (logNMax - logNMin);
      var n2 = Math.pow(10, ln2);
      var d2 = dForLoss(n2, Ltarget);
      if (!isFinite(d2) || d2 > 1e15 || d2 < 1e9) continue;
      var lcT = Math.log10(6 * n2 * d2);
      var lcL = Math.log10(6 * n2 * d2 + 2 * n2 * Dinfer);
      ptsTrain.push({ ln: ln2, lc: lcT });
      ptsLife.push({ ln: ln2, lc: lcL });
      if (lcT < minLogC) minLogC = lcT;
      if (lcL > maxLogC) maxLogC = lcL;
    }
    minLogC = Math.floor(minLogC * 2) / 2 - 0.15;
    maxLogC = Math.min(minLogC + 2.4, maxLogC + 0.1);

    function mapX2(ln) { return p2.x + ((ln - logNMin) / (logNMax - logNMin)) * p2.w; }
    function mapY2(lc) { return p2.y + p2.h - ((lc - minLogC) / (maxLogC - minLogC)) * p2.h; }

    ctx.save();
    ctx.beginPath(); ctx.rect(p2.x, p2.y, p2.w, p2.h); ctx.clip();
    // Train-only FLOPs dashed curve
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = t.muted;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ptsTrain.forEach(function(pt, idx) {
      var x = mapX2(pt.ln), y = mapY2(pt.lc);
      if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Lifecycle FLOPs solid accent curve
    ctx.setLineDash([]);
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ptsLife.forEach(function(pt, idx) {
      var x = mapX2(pt.ln), y = mapY2(pt.lc);
      if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();

    if (opt.train.n > 0) {
      var tx2 = mapX2(Math.log10(opt.train.n));
      var ty2 = mapY2(Math.log10(opt.train.c));
      ctx.fillStyle = t.heading;
      ctx.beginPath(); ctx.arc(tx2, ty2, 4, 0, Math.PI * 2); ctx.fill();
    }
    if (opt.life.n > 0) {
      var ox2 = mapX2(Math.log10(opt.life.n));
      var oy2 = mapY2(Math.log10(opt.life.c));
      ctx.fillStyle = t.accent;
      ctx.beginPath(); ctx.arc(ox2, oy2, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = t.heading; ctx.lineWidth = 1.1; ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = t.heading;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p2.x, p2.y); ctx.lineTo(p2.x, p2.y + p2.h); ctx.lineTo(p2.x + p2.w, p2.y + p2.h);
    ctx.stroke();
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = t.muted;
    [9, 10, 11].forEach(function(ln) {
      var x = mapX2(ln);
      ctx.fillText(ln === 9 ? '1B' : (ln === 10 ? '10B' : '100B'), x - 9, p2.y + p2.h + 14);
    });
    ctx.font = 'italic 11.5px Georgia, serif';
    ctx.fillStyle = t.heading;
    ctx.fillText('b. Total FLOPs along Iso-Loss L* (Dashed: 6ND | Solid: +2ND_infer)', p2.x, p2.y - 7);

    var ratioLife = opt.life.d / opt.life.n;
    var ratioTrain = opt.train.d / opt.train.n;
    narrativeOut.textContent = 'Chinchilla train-only optimum: N = ' + fmtCount(opt.train.n) + ', D = ' + fmtCount(opt.train.d) + ' (' + Math.round(ratioTrain) + 'x). Lifecycle optimum: N* = ' + fmtCount(opt.life.n) + ', D* = ' + fmtCount(opt.life.d) + ' (' + Math.round(ratioLife) + 'x overtrained).';
    mathOut.textContent = 'D*/N* = ' + ratioLife.toFixed(0) + ' tok/param | Train FLOPs: ' + opt.life.c.toExponential(2);
  }

  lossInput.addEventListener('input', draw);
  inferInput.addEventListener('input', draw);
  window.addEventListener('resize', draw);
  window.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'docs-host-theme') setTimeout(draw, 20);
  });
  draw();
})();
</script>
</body>
</html>
```

---

## Complete Module Index

<doc-cards cols="2">
<doc-card title="01 · Transformer Architecture, RoPE, MLA & MoE" icon="cpu" badge="Architecture" href="./01-TRANSFORMER-ARCHITECTURE-ROPE-MLA-AND-MOE.md">

Byte-BPE vocab tradeoffs, Pre-RMSNorm + QK-Norm, SwiGLU $\frac{8}{3}d$ math, RoPE & YaRN wavelength scaling, DeepSeek Decoupled MLA matrix absorption, Aux-Loss-Free fine-grained MoE, and Multi-Token Prediction (MTP).

</doc-card>
<doc-card title="02 · Scaling Laws, 4D Parallelism & FP8 Pretraining" icon="bolt" badge="Distributed Systems" href="./02-SCALING-LAWS-4D-PARALLELISM-AND-FP8-PRETRAINING.md">

MinHash LSH deduplication, exact $16\Psi$ mixed-precision AdamW memory accounting, ZeRO/FSDP + Megatron TP + Bidirectional DualPipe PP + Ring/Ulysses CP, Muon Newton-Schulz optimizer, and FP8 tile/block-scaled GEMMs.

</doc-card>
<doc-card title="03 · Post-Training: RLHF, PPO, DPO, GRPO & RLVR" icon="beaker" badge="Alignment & Reasoning" href="./03-POST-TRAINING-RLHF-PPO-DPO-GRPO-AND-RLVR.md">

SFT memorization vs RL generalization, 4-model PPO + GAE, DPO implicit rewards & likelihood displacement, DeepSeek-R1 GRPO, DAPO Clip-Higher & Dynamic Sampling, Dr. GRPO unbiased token loss, and verifiable RLVR sandboxes.

</doc-card>
<doc-card title="04 · Multimodal: VLMs, Audio-Omni & World Models" icon="globe" badge="Native Multimodal" href="./04-MULTIMODAL-ARCHITECTURES-VLM-OMNI-AND-WORLD-MODELS.md">

SigLIP, AnyRes vs Native-Res NaViT + 2D/M-RoPE, Pixel-Shuffle compression, sub-250ms full-duplex RVQ speech codecs (Mimi/Moshi), and Transfusion / Mixture-of-Transformers (MoT) hybrid causal + flow-matching diffusion.

</doc-card>
</doc-cards>
