# LLM Inference, AI Gateways & FinOps Mastery

## Why Inference and Gateway Economics Is the Top Salary Multiplier in 2027

Between 2023 and 2025, software engineers could command a premium simply by wiring an LLM API into a web backend with a prompt template and a vector database. By 2027, basic agent orchestration is table stakes: coding assistants generate CRUD wrappers, basic LangGraph loops, and naive RAG pipelines in minutes.

The real bottleneck—and the highest-leverage career moat for backend and platform engineers—has shifted decisively downward into **AI Data Plane Engineering, GPU Inference Systems, and Token FinOps**. When an enterprise scales from a 50-user internal prototype to 50,000 autonomous multi-turn agent workflows per hour, three systemic failures occur simultaneously:

1. **Latency Collapse**: Tail Time-to-First-Token (P99 TTFT) spikes past 12 seconds and Inter-Token Latency (ITL) jitters violently because engineers treat Stateful KV-Cached GPU clusters like stateless REST microservices.
2. **Gateway Cascading Outages**: Standard HTTP proxies (vanilla NGINX, Envoy, or naive FastAPI wrappers) drop long-lived Server-Sent Events (SSE) streams, fail to propagate client disconnects to upstream GPUs, or get throttled globally by `429 RateLimitError` bursts due to missing pre-flight token reservation.
3. **Runaway Unit Economics**: Uncached quadratic agent loops ($O(N^2)$ input token growth over $N$ tool turns) and flat frontier-model routing turn a projected USD 8,000 monthly bill into USD 140,000 per month—killing product gross margins before launch.

Engineers who can bridge **GPU serving physics** (vLLM, SGLang, KV cache math, FP8 quantization, speculative decoding) with **distributed systems rigor** (Go/Python SSE gateways, Redis Lua token buckets, prefix-stable prompt caching, semantic cascading, and OpenTelemetry `gen_ai.*` cost ledgers) sit in the scarcest talent bracket in tech. Across Tier-1 AI labs, hyperscalers, and global enterprises in 2027, Staff AI Platform and Inference Infrastructure roles routinely command **USD 280k to 500k+** total compensation (and top-percentile packages globally) because a single architectural optimization directly saves hundreds of thousands of dollars in annual GPU/API spend while halving user-facing latency.

If you already possess strong production fundamentals in **Golang, Python (FastAPI), Kubernetes, Redis, Kafka, and OpenTelemetry**, you already own 70% of the required systems foundation. This vault builds the remaining 30%—giving you end-to-end mastery from HBM memory bandwidth up to enterprise FinOps governance.

---

## The Three-Layer AI Infrastructure Stack

Modern enterprise AI platforms separate concerns across three tightly coupled layers. Mastering how state, backpressure, and token accounting flow across these layers is what distinguishes an AI Platform Architect from an application developer.

```html preview title="The Three-Layer AI Infrastructure Stack"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Three-Layer AI Infrastructure Stack</title>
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
    <h1>The Three-Layer AI Infrastructure Stack</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1404" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">The Three-Layer AI Infrastructure Stack</title>
        <desc id="00-readme-0-0-desc">Architecture diagram for The Three-Layer AI Infrastructure Stack illustrating relationships across Semantic and Effort Router (Haiku 5.5 / Sonnet 5.5 / Opus 5.5), Prefix-Stable Prompt Assembler (85%+ Cache Hit Rate), OTe</desc>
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
        <rect class="dd-zone" x="352" y="252" width="256" height="520" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="364" y="256" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="430" y="265" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">LAYER 2: HIGH-THROUGH…</text>
        <path class="dd-line-muted" d="M 622,160 V 188 Q 622,196 614,196 H 522 Q 514,196 514,204 V 280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 364,152 V 204 Q 364,212 372,212 H 438 Q 446,212 446,220 V 280" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,364 V 400 H 484 V 468" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 476,568 V 598 Q 476,604 482,604 H 482 Q 488,604 488,610 V 672" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 455,756 V 784 Q 455,792 447,792 H 354 Q 346,792 346,800 V 884" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 350,952 V 988 Q 350,996 358,996 H 464 Q 472,996 472,1004 V 1064" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 492,1148 V 1176 Q 492,1184 484,1184 H 476 Q 468,1184 468,1192 V 1252" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 505,756 V 800 Q 505,808 513,808 H 600 Q 608,808 608,816 V 876" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 476,568 V 598 Q 476,604 482,604 H 482 Q 488,604 488,610 V 672"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Semantic and Effort Router, Prefix-Stable Prompt Assembler">
          <rect class="dd-mask" x="248" y="84" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="248" y="84" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="256" y="90" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="272" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="364" y="121" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Semantic and Effort Router</text>
          <text class="dd-txt-muted" x="364" y="139" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Haiku 5.5 / Sonnet 5.5 / Opus 5.5)</text>
          <rect class="dd-mask" x="532" y="76" width="180" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="532" y="76" width="180" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="540" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="558" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="622" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Prefix-Stable Prompt</text>
          <text class="dd-txt-ink" x="622" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Assembler</text>
          <text class="dd-txt-muted" x="622" y="147" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(85%+ Cache Hit Rate)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Canonical Protocol Normalizer">
          <rect class="dd-mask" x="372" y="280" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="280" width="216" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="286" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="295" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="480" y="318" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Canonical Protocol</text>
          <text class="dd-txt-ink" x="480" y="333" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Normalizer</text>
          <text class="dd-txt-muted" x="480" y="351" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Responses API and Messages API)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Redis + Lua Distributed Rate Limiter">
          <rect class="dd-mask" x="368" y="468" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="468" width="224" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="474" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="394" y="483" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="480" y="507" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis + Lua Distributed</text>
          <text class="dd-txt-ink" x="480" y="522" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rate Limiter</text>
          <text class="dd-txt-muted" x="480" y="540" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Pre-Estimated vs Post-Reconciled</text>
          <text class="dd-txt-muted" x="480" y="553" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">TPM)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: SSE Stream Relay, Disconnect Cancel">
          <rect class="dd-mask" x="400" y="672" width="160" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="400" y="672" width="160" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="408" y="678" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="426" y="687" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="710" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SSE Stream Relay,</text>
          <text class="dd-txt-ink" x="480" y="725" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Disconnect Cancel</text>
          <text class="dd-txt-muted" x="480" y="743" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and TTFT-Aware Hedging</text>
          <text class="dd-wm-accent" x="552" y="750" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: OTel gen_ai.* Cost Ledger, vLLM PagedAttention and">
          <rect class="dd-mask" x="500" y="876" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="500" y="876" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="508" y="882" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="522" y="891" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="608" y="915" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OTel gen_ai.* Cost Ledger</text>
          <text class="dd-txt-muted" x="608" y="933" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Per-Tenant and Per-Agent</text>
          <text class="dd-txt-muted" x="608" y="946" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Attribution)</text>
          <rect class="dd-mask" x="244" y="884" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="244" y="884" width="204" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="252" y="890" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="266" y="899" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="346" y="921" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">vLLM PagedAttention and</text>
          <text class="dd-txt-muted" x="346" y="939" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SGLang RadixAttention KV Pool</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Disaggregated Prefill and Decode">
          <rect class="dd-mask" x="372" y="1064" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="1064" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="1070" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="1079" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="1102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Disaggregated Prefill and</text>
          <text class="dd-txt-ink" x="480" y="1117" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Decode</text>
          <text class="dd-txt-muted" x="480" y="1135" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(RDMA / NVLink KV Transfer)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: FP8 W8A8 Quantization and">
          <rect class="dd-mask" x="372" y="1252" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="1252" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="1258" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="1267" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="1289" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FP8 W8A8 Quantization and</text>
          <text class="dd-txt-muted" x="480" y="1307" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">EAGLE-3 Speculative Decoding</text>
        </g>
        <line class="dd-rule" x1="40" y1="1352" x2="920" y2="1352" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1368" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1380" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1388" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="1380" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1388" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="1380" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1388" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## Curriculum Roadmap & Table of Contents

Work through the four technical modules sequentially. Each module builds directly on the mathematical models and systems invariants established in the preceding chapter.

```html preview title="Curriculum Roadmap & Table of Contents"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Curriculum Roadmap &amp; Table of Contents</title>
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
    <h1>Curriculum Roadmap &amp; Table of Contents</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-1-1-title 00-readme-1-1-desc">
        <title id="00-readme-1-1-title">Curriculum Roadmap &amp; Table of Contents</title>
        <desc id="00-readme-1-1-desc">Steps diagram for Curriculum Roadmap &amp; Table of Contents illustrating relationships across 00-README 2027 AI Platform Roadmap, 01-KV-CACHE-PAGEDATTENTION Roofline, KV Math, vLLM and SGLang, 02-QUANTIZATION-SPECULATIVE FP</desc>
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
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: README">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">README</text>
          <text class="dd-txt-muted" x="192" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2027 AI Platform Roadmap</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: KV-CACHE-PAGEDATTENTION">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">KV-CACHE-PAGEDATTENTION</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Roofline, KV Math, vLLM and SGLang</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: QUANTIZATION-SPECULATIVE">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">QUANTIZATION-SPECULATIVE</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">FP8, AWQ, EAGLE and Goodput SLOs</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: ENTERPRISE-LLM-GATEWAY">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ENTERPRISE-LLM-GATEWAY</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SSE Proxy, Redis Lua TPM and</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Failover</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: SEMANTIC-ROUTING-FINOPS">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SEMANTIC-ROUTING-FINOPS</text>
          <text class="dd-txt-muted" x="1088" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Prompt Caching, Cascades and OTel</text>
          <text class="dd-txt-muted" x="1088" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cost</text>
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

### Complete Module Index

| Module | Core Focus | Key Engineering Artifacts Covered |
| :--- | :--- | :--- |
| **[01-KV-CACHE-PAGEDATTENTION-VLLM-SGLANG.md](01-KV-CACHE-PAGEDATTENTION-VLLM-SGLANG.md)** | **GPU Serving Internals & KV Cache Physics** | Prefill (compute-bound GEMM) vs Decode (bandwidth-bound GEMV); H100/B200 Roofline ridge points; exact MHA/GQA/MLA KV cache byte formulas; Continuous Batching & Chunked Prefill; vLLM PagedAttention block tables; SGLang RadixAttention prefix trees; Disaggregated Prefill/Decode over RDMA. |
| **[02-QUANTIZATION-SPECULATIVE-DECODING.md](02-QUANTIZATION-SPECULATIVE-DECODING.md)** | **Numerical Precision, Speculation & Benchmarking** | FP8 (E4M3/E5M2), NVFP4, SmoothQuant INT8 math, GPTQ Hessian compensation, and AWQ salient-channel scaling; lossless rejection sampling math for Speculative Decoding; Prompt Lookup, Medusa, and EAGLE-3; high-batch speculation degradation; benchmarking TTFT, ITL, TPOT, and SLO Goodput. |
| **[03-ENTERPRISE-LLM-GATEWAY-ARCHITECTURE.md](03-ENTERPRISE-LLM-GATEWAY-ARCHITECTURE.md)** | **High-Throughput AI Gateway Engineering (Go & Python)** | Canonical IR bridging OpenAI Responses API and Anthropic Messages API; zero-buffering SSE framing, heartbeats, and upstream disconnect cancellation in Go; atomic two-phase Redis + Lua token-bucket rate limiting (pre-flight reservation + post-stream reconciliation); TTFT-aware hedged requests and multi-provider circuit breaking. |
| **[04-SEMANTIC-ROUTING-PROMPT-CACHING-FINOPS.md](04-SEMANTIC-ROUTING-PROMPT-CACHING-FINOPS.md)** | **Prompt Caching, Model Cascading & AI FinOps** | Prefix-match invariants (`tools` -> `system` -> `messages`); 4-layer prompt architecture for $>85\%$ cache hit rates; mid-conversation `role: "system"` operator injection; 5m vs 1h TTL break-even math & `max_tokens: 0` keep-alives; effort sweeps vs Haiku/Sonnet/Opus semantic cascades; OpenTelemetry `gen_ai.*` span accounting & cutting spend by 60-80%. |

---

## End-to-End Request Lifecycle in a Production AI Data Plane

Before diving into individual chapters, anchor your mental model on what actually happens during a single 15-second streaming agent turn in a well-engineered enterprise gateway:

| Stage | Target Latency Budget | Critical Mechanism | What Goes Wrong in Naive Systems |
| :--- | :--- | :--- | :--- |
| **1. Auth & Context Extraction** | $< 2\text{ ms}$ | Extract tenant, workspace, RBAC scope, and W3C `traceparent` / `baggage` headers. | Missing tenant attribution makes chargeback and noisy-neighbor isolation impossible. |
| **2. Prefix-Stable Normalization** | $< 3\text{ ms}$ | Deterministic JSON key sorting (`sort_keys=True`), frozen tool ordering, explicit `cache_control` placement. | Injecting `datetime.now()` or unsorted tool schemas invalidates 50K cached prefix tokens on every call. |
| **3. Two-Phase Token Reservation** | $< 1.5\text{ ms}$ | Single-RTT Redis Lua script reserves estimated input + P90 output budget against tenant TPM/RPM buckets. | Checking RPM only lets 10 concurrent 120K-context requests exhaust org-wide upstream TPM limits immediately. |
| **4. Tier & Locality Routing** | $< 5\text{ ms}$ | Route to sticky workspace/prefix shard (SGLang Radix router or consistent-hashed provider key) and select effort/model tier. | Round-robin load balancing scatters identical prefixes across isolated KV caches, halving cache hit rates. |
| **5. Upstream Prefill & TTFT Guard** | $150\text{--}800\text{ ms}$ | Monitor upstream TTFT timer; trigger hedged fallback only *before* first delta flushes downstream; emit `: ping` SSE comments. | Waiting 60s on a wedged upstream node or retrying mid-stream after partial JSON has already reached the client. |
| **6. Streaming Decode & Abort Sync** | $2\text{--}45\text{ s}$ | Flush SSE chunks immediately (`X-Accel-Buffering: no`); bind `req.Context().Done()` to cancel upstream HTTP stream on client abort. | User closes browser tab after 1s, but gateway keeps reading 32K thinking + output tokens from upstream. |
| **7. Reconciliation & OTel Sink** | Async ($< 1\text{ ms}$ inline) | Refund unused reserved tokens to Redis Lua bucket; emit deduplicated `gen_ai.usage.*` cost ledger entry to ClickHouse/OTLP. | Double-counting `gen_ai.usage.input_tokens` alongside `cache_read` tokens, inflating reported FinOps spend by 80%. |

---

## The 2027 AI Engineering Competency Matrix

Use this rubric to benchmark your current architectural depth and prepare for Staff/Principal system design interviews:

| Dimension | Level 1: Application Wrapper Engineer | Level 2: Senior AI Backend Engineer | Level 3: Staff AI Platform / Inference Engineer |
| :--- | :--- | :--- | :--- |
| **GPU Bottlenecks** | Treats LLM latency as a black-box network call ("the model is slow"). | Understands prefill vs decode and chooses smaller models for lower latency. | Computes exact HBM bandwidth roofline, KV bytes/token for GQA/MLA, and tunes `max_num_batched_tokens` + chunked prefill for Goodput SLOs. |
| **Quantization & Speedup** | Uses default hosted precision or downloads random GGUF files locally. | Deploys AWQ/GPTQ 4-bit models to fit smaller GPUs. | Selects FP8 W8A8 + FP8 KV cache on Hopper/Blackwell, deploys EAGLE-3 speculative decoding, and gates speculation off above batch-size crossover. |
| **Gateway Streaming** | Buffers full response or uses basic FastAPI `StreamingResponse` without backpressure. | Streams SSE end-to-end with Nginx buffering disabled and custom error events. | Implements zero-alloc Go SSE framing, SSE keep-alive comments during adaptive thinking pauses, and instant upstream context cancellation on client disconnect. |
| **Rate Limiting** | Uses fixed-window requests-per-minute (RPM) middleware per IP/user. | Tracks cumulative tokens in Postgres/Redis after responses finish. | Runs atomic Redis + Lua two-phase token-bucket reservation (pre-estimated input + P90 output) with post-stream refund/overdraft reconciliation. |
| **Prompt Caching** | Never sets `cache_control`, or puts timestamps in the system prompt. | Adds basic prompt caching on static system prompts. | Architects 4-layer stability prefixes, uses mid-conversation `role: "system"` updates to protect Preserved Thinking + KV caches, and monitors `cache_read` hit ratios $>85\%$. |
| **Model Routing** | Hardcodes a single frontier model across every call and subagent. | Manually routes chat to a small model and coding to a large model. | Sweeps `output_config.effort` inside one cache namespace first, then deploys calibrated embedding/classifier routers + verifier-gated escalation cascades. |
| **Observability & FinOps** | Checks the monthly provider invoice at the end of the billing cycle. | Logs `input_tokens` and `output_tokens` in application stdout logs. | Propagates W3C `traceparent` + `baggage` (`tenant.id`, `agent.name`), reconciles OTel `gen_ai.usage.*` vs provider billing schemas, and enforces per-tenant task budgets. |

---

## Self-Hosted GPUs vs Managed Cloud APIs: The 2027 Break-Even Model

One of the most common executive questions a Staff AI Platform Engineer must answer is: *"When should we keep calling Anthropic / OpenAI / Bedrock APIs via our AI Gateway versus spinning up our own Kubernetes vLLM / SGLang H200 GPU pools?"*

Never answer this ideologically. Compute the **Utilization-Adjusted Cost per Million Effective Tokens**:

$$\text{Self-Hosted Cost per 1M Out Tok} = \frac{\text{Hourly Node Cost (USD/hr)}}{\text{Goodput}_{\text{out}} \text{ (tok/s)} \times 3600 \times u_{\text{diurnal}}} \times 10^6$$

Where $u_{\text{diurnal}} \in [0.20, 0.85]$ is your real 24-hour average cluster utilization (accounting for night/weekend troughs and headroom reserved for traffic spikes).

### Worked Break-Even Comparison (70B-Class Dense / MoE Open-Weight vs Managed Tier)

Assume a reserved 2x NVIDIA H200 (141GB) node costs **USD 6.80 / hour** (~USD 4,960 / month) running `Qwen3-72B-FP8` on SGLang with chunked prefill, achieving a sustainable **SLO Goodput** of `1,850 output tok/s` + `7,400 input tok/s` at peak:

| Traffic Profile | Sustained Utilization ($u_{\text{diurnal}}$) | Effective Self-Hosted Cost (per 1M Out Tok) | Managed `claude-haiku-5-5` / `sonnet-5-5` Equivalent | Architectural Recommendation |
| :--- | :--- | :--- | :--- | :--- |
| **Spiky Internal Tools** (<5M tok/day, 9am-6pm only) | $8\%$ | **USD 12.76 / 1M** (+ DevOps on-call overhead) | **USD 0.50 to USD 10.00 / 1M** (with 85%+ prompt cache hits) | **100% Managed API via Gateway**. Self-hosting loses money on idle night/weekend GPU hours. |
| **Steady B2B SaaS** (80M tok/day, multi-region) | $42\%$ | **USD 2.43 / 1M** | **USD 0.50 (Haiku) / USD 10.00 (Sonnet)** | **Hybrid Gateway Split**: Self-host high-volume open-weight extraction/RAG; route complex reasoning to `claude-sonnet-5-5` / `claude-opus-5-5`. |
| **24/7 Async Batch + High-Scale Agent Fleet** (>400M tok/day) | $78\%$ | **USD 1.31 / 1M** | Batch API at 50% off or committed throughput | **Base-Load + Burst Architecture**: Size self-hosted GPU base pool for P40 diurnal trough ($u \approx 85\%$); burst peak traffic above P40 through the AI Gateway to cloud APIs! |

> **The Base-Load + Cloud-Burst Pattern**: Because your AI Gateway normalizes protocols ([Module 03](03-ENTERPRISE-LLM-GATEWAY-ARCHITECTURE.md)), you never have to choose 100% self-hosted or 100% cloud API. Provision fixed-size self-hosted SGLang/vLLM nodes for your predictable 24/7 baseline (keeping GPUs 85% saturated) and automatically spill burst concurrency over to managed cloud endpoints whenever queue depth or P95 TTFT approaches SLO thresholds.

---

## Core Formulas & Production SLO Quick-Reference Card

Keep these five equations and target thresholds at your fingertips during design reviews and Staff interviews:

### Essential Inference & Gateway Equations

1. **Hardware Roofline Ridge Point**:
   $$I_{\text{ridge}} = \frac{\text{Peak Tensor TFLOPS}}{\text{Peak HBM Bandwidth (TB/s)}} \quad (\approx 295\text{ FLOPs/B on H100 BF16}, \approx 591\text{ on H100 FP8})$$
2. **GQA KV Cache Footprint per Token**:
   $$\text{Bytes/Token} = 2 \times L \times n_{\text{kv\_heads}} \times d_{\text{head}} \times b_{\text{dtype}}$$
3. **Lossless Speculative Decoding Net Speedup**:
   $$\text{Speedup} = \frac{1 - \alpha^{\gamma + 1}}{(1 - \alpha)(1 + \gamma \cdot c)}$$
4. **Two-Phase Gateway Pre-Flight Token Reservation**:
   $$R_{\text{est}} = T_{\text{in, est}} + \min\left(\text{max\_tokens}, \hat{O}_{P90}^{\text{tenant, route}}\right), \qquad \text{Refund} = R_{\text{est}} - T_{\text{actual}}$$
5. **Effective Input Multiplier Under Prompt Caching** (hit ratio $h \in [0,1]$, write fraction $w$, read multiplier $r = 0.05$):
   $$M_{\text{input}} = (1 - h - w) \cdot 1.0 + w \cdot 1.25 + h \cdot r \quad (\text{at } h=0.88, w=0.06 \implies M_{\text{input}} = \mathbf{0.179\times}\text{ base price!})$$

### Production Alerting & SLO Reference Thresholds (2027)

| Subsystem Metric | Healthy Target | Warning Threshold | Page / Sev-2 Threshold | Primary Remediation |
| :--- | :--- | :--- | :--- | :--- |
| **Interactive Chat P95 TTFT** | $< 450\text{ ms}$ | $650\text{ ms}$ | $> 1,200\text{ ms}$ | Check prefix cache hit rate, chunked prefill size, or trigger pre-token hedging. |
| **Streaming Decode P95 ITL** | $< 30\text{ ms}$ | $45\text{ ms}$ | $> 80\text{ ms}$ | Check `num_preemptions_total`, batch-size speculation crossover, or disaggregate P/D. |
| **vLLM / SGLang KV Pool Usage** | $55\%\text{--}80\%$ | $> 85\%$ | $> 95\%$ | Enable FP8 KV cache, tighten gateway max-concurrency semaphore, or autoscale replicas. |
| **Gateway Added Proxy Overhead** | $< 2.0\text{ ms}$ | $8.0\text{ ms}$ | $> 25.0\text{ ms}$ | Profile JSON re-serialization or Redis RTT; move SSE hot path to zero-alloc Go. |
| **Agent Loop Prompt Cache Hit %** | $> 85\%$ | $< 70\%$ | $< 40\%$ | Diff adjacent request JSON payloads to catch silent prefix invalidators ([Module 04](04-SEMANTIC-ROUTING-PROMPT-CACHING-FINOPS.md)). |
| **Orphaned Upstream Stream Ratio** | $< 0.1\%$ | $> 1.0\%$ | $> 3.0\%$ | Verify client `Context.Canceled` propagates `RST_STREAM` to upstream HTTP client. |

---

## Six-Week Deliberate Practice Execution Plan

To turn this curriculum into muscle memory and portfolio-grade proof of competence, execute the following build sequence:

1. **Week 1 — KV Cache Math & Serving Internals ([Module 01](01-KV-CACHE-PAGEDATTENTION-VLLM-SGLANG.md))**
   - Write a 100-line Python CLI calculator that takes any HuggingFace `config.json` (`num_hidden_layers`, `num_key_value_heads`, `head_dim`, `hidden_size`) and target GPU SKU (A100 80GB, H100 80GB, H200 141GB) and outputs exact weight footprint, per-token KV bytes, max concurrent 32K sequences, and theoretical decode tok/s ceiling.
   - Deploy both `vllm` (with `--enable-prefix-caching --enable-chunked-prefill`) and `sglang` on an ephemeral cloud GPU (RunPod / Modal / AWS `g6e` or `p5`) and inspect prefix cache hit metrics under multi-turn agent load.
2. **Week 2 — Quantization & Speculative Goodput ([Module 02](02-QUANTIZATION-SPECULATIVE-DECODING.md))**
   - Benchmark a BF16 baseline vs `W8A8-FP8` (with `--kv-cache-dtype fp8`) vs `W4A16-AWQ` using `vllm bench serve` across concurrency levels $c \in \{1, 8, 32, 128\}$.
   - Enable EAGLE-3 or N-gram prompt-lookup speculative decoding, plot P95 TPOT vs total output tok/s, and empirically observe the batch-size crossover point where speculation stops helping.
3. **Week 3 — Protocol Normalization & SSE Hot Path ([Module 03](03-ENTERPRISE-LLM-GATEWAY-ARCHITECTURE.md))**
   - Build a unified Go or FastAPI gateway endpoint that accepts a canonical request schema and translates seamlessly between OpenAI's `/v1/responses` stream events and Anthropic's `/v1/messages` SSE stream events (`thinking_delta`, `text_delta`, `input_json_delta`).
   - Verify with `curl --no-buffer` and simulated `kill -9` client disconnects that upstream streams terminate within 5ms of client socket closure.
4. **Week 4 — Redis Lua Token Buckets & Multi-Provider Resilience ([Module 03](03-ENTERPRISE-LLM-GATEWAY-ARCHITECTURE.md))**
   - Implement the atomic Redis Lua two-phase reserve-and-reconcile rate limiter and load-test it with 500 concurrent requests to verify zero race-condition overdrafts.
   - Add a sliding-window circuit breaker and TTFT-hedged failover from primary first-party API to secondary cloud provider (Bedrock Mantle / Vertex AI).
5. **Week 5 — Prefix-Stable Caching & Semantic Cascades ([Module 04](04-SEMANTIC-ROUTING-PROMPT-CACHING-FINOPS.md))**
   - Build a `PromptAssembler` with automated silent-invalidator unit tests (asserting byte-identical overlap across consecutive turns and $>85\%$ `cache_read_input_tokens` on a 20-turn tool loop).
   - Run a systematic `output_config.effort` sweep (`low`, `medium`, `high`, `xhigh`) on a 30-case golden evaluation set and plot the accuracy-vs-cost Pareto frontier.
6. **Week 6 — OpenTelemetry Cost Ledger & FinOps Dashboard ([Module 04](04-SEMANTIC-ROUTING-PROMPT-CACHING-FINOPS.md))**
   - Wire OpenTelemetry `gen_ai.*` span collection with W3C `baggage` propagation into ClickHouse or PostgreSQL and build a SQL view tracking cost per completed task, cache savings ratio, and P95 TTFT per tenant and agent workflow.

---

## High-Signal Staff Interview Diagnostic Questions

When interviewing for Senior/Staff AI Infrastructure, Platform, or Agentic Systems roles, expect questions framed around production trade-offs rather than textbook definitions. By completing all four modules in this vault, you will be able to answer each of these from first principles:

- *"Our multi-turn coding agent p99 TTFT jumped from 600ms to 9 seconds when we enabled RAG context injection in the system prompt, and our monthly API bill tripled. Walk me through how you diagnose and fix both issues."* (Prefix invalidation + KV cache recomputation — covered in Modules 01 and 04).
- *"Why does doubling GPU FLOPs barely change single-user streaming token generation speed, while FP8 weight quantization nearly doubles it?"* (Roofline memory-bandwidth bound GEMV vs compute-bound GEMM — covered in Modules 01 and 02).
- *"How do you enforce strict per-tenant tokens-per-minute (TPM) limits on streaming LLM calls when you don't know how many output or thinking tokens the model will generate until the stream ends?"* (Two-phase Redis Lua pre-reservation and post-stream settlement — covered in Module 03).
- *"When an upstream LLM provider stalls silently before emitting the first token versus mid-way through streaming a tool-call JSON payload, how must your gateway's retry and hedging logic differ?"* (Pre-first-byte hedging vs post-flush stream state irreversibility — covered in Module 03).
- *"Why can routing turns inside a single conversation between Sonnet and Haiku actually cost more and degrade reasoning compared to keeping the conversation on Opus/Sonnet with dynamic effort?"* (Model-scoped prompt caches and Preserved Thinking invalidation — covered in Module 04).
