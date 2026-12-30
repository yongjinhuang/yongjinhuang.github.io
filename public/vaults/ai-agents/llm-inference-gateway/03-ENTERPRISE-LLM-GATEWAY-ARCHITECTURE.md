# Engineering an Enterprise High-Throughput AI Gateway

An **Enterprise AI Gateway** is the unified data plane sitting between internal applications, autonomous agents, and SDKs (`LangChain`, `Claude SDK`, `OpenAI SDK`) on the north side, and heterogeneous upstream inference providers (Anthropic Claude API, AWS Bedrock Mantle, Google Vertex AI, OpenAI, and self-hosted vLLM/SGLang GPU pools) on the south side.

Standard Layer-7 HTTP API gateways (vanilla NGINX, Kong, or AWS API Gateway) were engineered for 20ms stateless JSON RPCs. Put them in front of LLM traffic and they fail immediately: connections hold open for 30 to 300 seconds, proxy response buffers swallow SSE token streams, TCP idle timeouts sever adaptive-thinking pauses, RPM rate limiters miss 120K-token context bombs, and aborted client tabs leave zombie GPU generations burning thousands of dollars.

---

## 1. Gateway Architecture: Go Data Plane vs Python Control Plane

### Runtime Selection Trade-offs (Golang vs Python/FastAPI)

| Architectural Concern | Golang (`net/http` / `http2`) | Python (`FastAPI` / `uvicorn` + `httpx`) | Production Verdict (2027) |
| :--- | :--- | :--- | :--- |
| **Concurrent SSE Streams** | Goroutines start at **2-4 KiB** stack; 25,000 open 90-second SSE streams use $<250\text{ MB}$ RAM with sub-millisecond GC pauses. | Single-threaded `asyncio` event loop per worker; Pydantic JSON validation + chunk re-encoding saturates 1 CPU core at ~800-1,500 active high-tok/s streams. | **Go** wins decisively above 1,000 concurrent streams per pod; **FastAPI** (multi-worker `uvloop` + `orjson`) is great up to ~500 concurrent streams per pod. |
| **Memory Zero-Copy Streaming** | `bufio.Reader` / `io.CopyBuffer` slices bytes directly through pooled `sync.Pool` buffers without per-chunk heap churn. | Every SSE line creates Python `str`/`dict` objects unless carefully bypassed as raw `bytes`. | **Go** cuts P99 gateway-added TTFT overhead to **$<0.8\text{ ms}$** vs $4\text{--}15\text{ ms}$ in Python. |
| **Tokenizer & Guardrail Ecosystem** | Requires Rust FFI (`tiktoken-rs` / `tokenizers`) or sidecar RPC for ML classifiers. | Native HuggingFace `tokenizers`, ONNX Runtime, Pydantic schemas, and official AI SDK parity. | **Hybrid Architecture**: Go hot-path proxy + Python control plane / async guardrail & eval services (or Rust/Go with embedded ONNX). |

### Reference Enterprise AI Gateway Data Flow

```html preview title="Reference Enterprise AI Gateway Data Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reference Enterprise AI Gateway Data Flow</title>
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
      max-width: 2504px;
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
    svg { display: block; width: 100%; min-width: 2504px; }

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
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>Reference Enterprise AI Gateway Data Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 2504 384" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-enterprise-llm-gateway-architectu-0-title 03-enterprise-llm-gateway-architectu-0-desc">
        <title id="03-enterprise-llm-gateway-architectu-0-title">Reference Enterprise AI Gateway Data Flow</title>
        <desc id="03-enterprise-llm-gateway-architectu-0-desc">Architecture diagram for Reference Enterprise AI Gateway Data Flow illustrating relationships across Agent / SDK Client (Responses or Messages API), 1. Auth, Workspace RBAC and W3C Trace Context, 2. Canonical IR Normaliz</desc>
        <defs>
          <pattern id="03-enterprise-llm-gateway-architectu-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-enterprise-llm-gateway-architectu-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-enterprise-llm-gateway-architectu-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-enterprise-llm-gateway-architectu-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-enterprise-llm-gateway-architectu-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-enterprise-llm-gateway-architectu-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 256,166 H 276 V 170 H 348" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-enterprise-llm-gateway-architectu-0-arrow)"/>
        <path class="dd-line-muted" d="M 552,162 H 566 Q 572,162 572,168 V 168 Q 572,174 578,174 H 644" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-enterprise-llm-gateway-architectu-0-arrow)"/>
        <path class="dd-line-muted" d="M 868,158 H 880 Q 888,158 888,166 V 170 Q 888,178 896,178 H 960" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-enterprise-llm-gateway-architectu-0-arrow)"/>
        <path class="dd-line-muted" d="M 1192,154 H 1206 Q 1212,154 1212,160 V 160 Q 1212,166 1218,166 H 1284" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-enterprise-llm-gateway-architectu-0-arrow)"/>
        <path class="dd-line-muted" d="M 1488,155 H 1500 Q 1508,155 1508,147 V 122 Q 1508,114 1516,114 H 1584" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-enterprise-llm-gateway-architectu-0-arrow)"/>
        <path class="dd-line-muted" d="M 1488,177 H 1516 Q 1524,177 1524,185 V 210 Q 1524,218 1532,218 H 1580" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-enterprise-llm-gateway-architectu-0-arrow)"/>
        <path class="dd-line-accent" d="M 1808,118 H 1824 Q 1832,118 1832,126 V 160 Q 1832,168 1840,168 H 1912" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-enterprise-llm-gateway-architectu-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 1812,222 H 1840 Q 1848,222 1848,214 V 197 Q 1848,189 1856,189 H 1912" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-enterprise-llm-gateway-architectu-0-arrow)"/>
        <path class="dd-line-muted" d="M 1912,147 H 1872 Q 1864,147 1864,139 V 68 Q 1864,60 1856,60 H 32 Q 24,60 24,68 V 158 Q 24,166 32,166 H 68" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-enterprise-llm-gateway-architectu-0-arrow)"/>
        <path class="dd-line-muted" d="M 2124,168 H 2144 V 166 H 2216" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-enterprise-llm-gateway-architectu-0-arrow)"/>
        <path data-motion-item data-step="7" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 1808,118 H 1824 Q 1832,118 1832,126 V 160 Q 1832,168 1840,168 H 1912"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Agent / SDK Client">
          <rect class="dd-mask" x="68" y="132" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="68" y="132" width="188" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="76" y="138" width="28" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="90" y="147" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="162" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent / SDK Client</text>
          <text class="dd-txt-muted" x="162" y="187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Responses or Messages API)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 1. Auth, Workspace RBAC">
          <rect class="dd-mask" x="348" y="132" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="348" y="132" width="204" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="356" y="138" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="372" y="147" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="450" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Auth, Workspace RBAC</text>
          <text class="dd-txt-muted" x="450" y="187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and W3C Trace Context</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 2. Canonical IR Normalizer">
          <rect class="dd-mask" x="644" y="132" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="644" y="132" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="652" y="138" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="666" y="147" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="756" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. Canonical IR Normalizer</text>
          <text class="dd-txt-muted" x="756" y="187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Deterministic Prefix Sort)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 3. Redis + Lua Token Bucket">
          <rect class="dd-mask" x="960" y="132" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="960" y="132" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="968" y="138" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="986" y="147" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="1076" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. Redis + Lua Token Bucket</text>
          <text class="dd-txt-muted" x="1076" y="187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Pre-Flight TPM and Concurrency)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 4. Tier, Cache-Locality">
          <rect class="dd-mask" x="1284" y="128" width="204" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1284" y="128" width="204" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1292" y="134" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1310" y="143" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="1386" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4. Tier, Cache-Locality</text>
          <text class="dd-txt-muted" x="1386" y="187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Circuit-Breaker Router</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Anthropic 1P / Self-Hosted SGLang, AWS Bedrock Mantle / Vertex AI">
          <rect class="dd-mask" x="1584" y="80" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1584" y="80" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1592" y="86" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1606" y="95" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1696" y="118" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Anthropic 1P / Self-Hosted</text>
          <text class="dd-txt-ink" x="1696" y="133" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SGLang</text>
          <rect class="dd-mask" x="1580" y="184" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1580" y="184" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1588" y="190" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1602" y="199" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1696" y="222" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AWS Bedrock Mantle / Vertex</text>
          <text class="dd-txt-ink" x="1696" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AI</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: 5. Zero-Buffer SSE Relay">
          <rect class="dd-mask" x="1912" y="120" width="212" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="1912" y="120" width="212" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="1920" y="126" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="1936" y="135" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="2018" y="171" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">5. Zero-Buffer SSE Relay</text>
          <text class="dd-txt-muted" x="2018" y="189" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ Heartbeat + Disconnect Cancel</text>
          <text class="dd-wm-accent" x="2116" y="210" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: 6. Post-Stream Redis Refund">
          <rect class="dd-mask" x="2216" y="132" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="2216" y="132" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="2224" y="138" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="2242" y="147" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="2332" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">6. Post-Stream Redis Refund</text>
          <text class="dd-txt-muted" x="2332" y="187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ OTel gen_ai.* Cost Sink</text>
        </g>
        <line class="dd-rule" x1="40" y1="332" x2="2464" y2="332" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="348" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="360" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-security" x="150" y="360" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="170" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-backend" x="280" y="360" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="395" y="360" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="505" y="360" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="525" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

---

## 2. Protocol Normalization: OpenAI Responses API & Anthropic Messages API

In 2027, internal agent teams expect a single gateway URL supporting both **OpenAI's stateful/item-based Responses API (`POST /v1/responses`)** and **Anthropic's block-based Messages API (`POST /v1/messages`)**. Translating naively via lossy legacy `chat/completions` shims strips critical capabilities (`thinking` signatures, `cache_control` breakpoints, server-side compaction blocks, and `stop_details` refusal metadata).

### Canonical Internal Representation (IR) Mapping

| Semantic Concept | OpenAI Responses API (`/v1/responses`) | Anthropic Messages API (`/v1/messages`) | Gateway Normalization Rule |
| :--- | :--- | :--- | :--- |
| **System Instructions** | `instructions` (string) or `role: "developer"` items | Top-level `system` block array + mid-conversation `role: "system"` | Keep static prefix in top-level `system` with `cache_control`; map dynamic turn updates to mid-turn `role: "system"`. |
| **Reasoning Control** | `reasoning: {effort: "low"\|"medium"\|"high", summary: "auto"}` | `thinking: {type: "adaptive", display: "summarized"}` + `output_config: {effort: ...}` | Never emit deprecated `budget_tokens` or `temperature` on Claude 5.x/4.7+; omit `thinking: disabled` on Opus 5.5 / Fable 5.2. |
| **Tool Definitions** | `tools: [{type: "function", name, parameters, strict: true}]` | `tools: [{name, description, input_schema, strict: true, eager_input_streaming: true}]` | Canonicalize JSON Schema key order (`sort_keys`) so serialized bytes never drift across pods and break prompt cache! |
| **Opaque State Replay** | `reasoning` item with `encrypted_content` / `previous_response_id` | `thinking` block (`signature`) & `compaction` block | **Never strip or mutate!** Store/echo opaque blocks byte-for-byte on follow-up turns to satisfy Preserved Thinking checks. |
| **SSE Text Delta** | `event: response.output_text.delta` | `event: content_block_delta` (`type: "text_delta"`) | Emit native stream framing matching the north-bound route (`/v1/responses` vs `/v1/messages`) requested by caller. |
| **SSE Tool Call Stream** | `event: response.function_call_arguments.delta` | `event: content_block_delta` (`type: "input_json_delta"`) | Stream `partial_json` chunks eagerly without server-side buffering; validate complete JSON at `message_stop` / `response.completed`. |
| **Final Token Accounting** | `response.completed` -> `response.usage` (`input_tokens_details.cached_tokens`) | `message_start` (input/cache usage) + `message_delta` (cumulative `output_tokens`) | Merge Anthropic's `message_start` and final `message_delta` usage counters into one unified `GatewayUsageRecord` before settlement! |

> **Subtle Anthropic Streaming Accounting Trap**: Unlike OpenAI (which emits the full `usage` object once in the final event), Anthropic's SSE stream emits `input_tokens`, `cache_creation_input_tokens`, and `cache_read_input_tokens` in **`message_start`**, and emits the final cumulative `output_tokens` in **`message_delta`** right before `message_stop`. If your gateway parser only reads `message_delta`, your recorded input and cache tokens will be `0` on every single request!

---

## 3. SSE Framing, Heartbeats & Client Disconnect Propagation

Three non-negotiable engineering rules govern streaming LLM proxies:

1. **Disable Every Proxy Buffer in the Chain**: Set `Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-cache, no-transform`, `Connection: keep-alive`, and `X-Accel-Buffering: no` (critical if an ingress NGINX sits ahead of the gateway). Call `http.Flusher.Flush()` immediately after every SSE event frame (`\n\n`).
2. **Emit SSE Comment Heartbeats During Adaptive Thinking**: On `claude-opus-5-5` or `claude-fable-5-2` at `high`/`xhigh` effort with default `display: "omitted"`, the model may reason silently for **25 to 90 seconds** before emitting the first visible text token. AWS ALBs, Cloudflare proxies, and corporate NAT firewalls routinely kill idle TCP streams at 60 seconds. Sending `: keepalive 1732512000\n\n` (an RFC 8895 SSE comment starting with `:`) every **15 seconds** keeps TCP sockets alive while being 100% ignored by every compliant SSE client SDK!
3. **Propagate Client Disconnects Upstream Immediately**: When a user hits "Stop Generating", closes their IDE tab, or a parent orchestrator cancels a timed-out subagent, the downstream TCP connection closes (`r.Context().Done()` fires). Because your upstream HTTP request shares `r.Context()`, Go's HTTP transport immediately closes the upstream stream (`RST_STREAM` in HTTP/2), halting GPU decode steps on self-hosted vLLM/SGLang or stopping further upstream token generation within milliseconds.

### Production Go SSE Relay with Heartbeats, TTFT/ITL Metrics & Abort Propagation

```go
package gateway

import (
	"bufio"
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"time"
)

type StreamMetrics struct {
	TTFT            time.Duration
	TotalDuration   time.Duration
	ChunkCount      int
	ClientAborted   bool
	Usage           TokenUsage
}

func ProxySSEStream(
	w http.ResponseWriter,
	r *http.Request,
	upstreamClient *http.Client,
	upstreamReq *http.Request,
	parseUsage func(line []byte, u *TokenUsage),
	reconcileTokens func(ctx context.Context, m StreamMetrics),
) error {
	flusher, ok := w.(http.Flusher)
	if !ok {
		http.Error(w, "streaming unsupported", http.StatusInternalServerError)
		return errors.New("response writer does not implement http.Flusher")
	}

	start := time.Now()
	// Bind upstream lifecycle directly to downstream client request context!
	// When client disconnects, r.Context() cancels -> upstream HTTP/2 stream aborts immediately.
	upstreamReq = upstreamReq.WithContext(r.Context())

	resp, err := upstreamClient.Do(upstreamReq)
	if err != nil {
		if errors.Is(r.Context().Err(), context.Canceled) {
			reconcileTokens(context.Background(), StreamMetrics{ClientAborted: true, TotalDuration: time.Since(start)})
			return nil
		}
		return fmt.Errorf("upstream request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		w.Header().Set("Content-Type", resp.Header.Get("Content-Type"))
		w.WriteHeader(resp.StatusCode)
		_, _ = io.Copy(w, io.LimitReader(resp.Body, 1<<20))
		reconcileTokens(context.Background(), StreamMetrics{TotalDuration: time.Since(start)})
		return fmt.Errorf("upstream status %d", resp.StatusCode)
	}

	// Anti-buffering SSE response headers
	h := w.Header()
	h.Set("Content-Type", "text/event-stream; charset=utf-8")
	h.Set("Cache-Control", "no-cache, no-transform")
	h.Set("Connection", "keep-alive")
	h.Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)
	flusher.Flush()

	var metrics StreamMetrics
	defer func() {
		metrics.TotalDuration = time.Since(start)
		if errors.Is(r.Context().Err(), context.Canceled) {
			metrics.ClientAborted = true
		}
		// Always settle Redis token reservation on a detached background context with 2s timeout
		settleCtx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
		defer cancel()
		reconcileTokens(settleCtx, metrics)
	}()

	type scanResult struct {
		line []byte
		err  error
	}
	linesCh := make(chan scanResult, 16)
	go func() {
		defer close(linesCh)
		reader := bufio.NewReaderSize(resp.Body, 64*1024)
		for {
			line, err := reader.ReadBytes('\n')
			if len(line) > 0 {
				cp := bytes.Clone(line)
				select {
				case linesCh <- scanResult{line: cp}:
				case <-r.Context().Done():
					return
				}
			}
			if err != nil {
				if err != io.EOF {
					select {
					case linesCh <- scanResult{err: err}:
					case <-r.Context().Done():
					}
				}
				return
			}
		}
	}()

	heartbeat := time.NewTicker(15 * time.Second)
	defer heartbeat.Stop()

	for {
		select {
		case <-r.Context().Done():
			return nil
		case <-heartbeat.C:
			// RFC 8895 SSE comment keeps ALBs / firewalls alive during long thinking pauses
			_, _ = w.Write([]byte(": keepalive\n\n"))
			flusher.Flush()
		case item, open := <-linesCh:
			if !open {
				return nil
			}
			if item.err != nil {
				return item.err
			}
			if bytes.HasPrefix(item.line, []byte("data: ")) {
				if metrics.TTFT == 0 {
					metrics.TTFT = time.Since(start)
				}
				metrics.ChunkCount++
				parseUsage(bytes.TrimPrefix(item.line, []byte("data: ")), &metrics.Usage)
			}
			if _, werr := w.Write(item.line); werr != nil {
				return werr
			}
			// Flush immediately on SSE frame boundary (\n after data line)
			if bytes.Equal(item.line, []byte("\n")) || bytes.Equal(item.line, []byte("\r\n")) {
				flusher.Flush()
			}
		}
	}
}
```

---

## 4. Distributed Redis + Lua Token-Bucket Rate Limiting (Two-Phase TPM/RPM)

### The Streaming Rate-Limit Paradox

Traditional API rate limiters deduct `1` unit at request admission. For LLMs, deducting only *after* a 45-second stream finishes creates a fatal **thundering-herd TOCTOU vulnerability**: a runaway agent loop can fire 200 concurrent requests at $t=0$ while recorded spend is still `0`, blowing past your tenant quota and exhausting your organization's upstream provider TPM ceiling! Conversely, permanently charging `input_tokens + max_tokens` (where `max_tokens = 64000`) penalizes every user who sets a safe backstop but only generates 350 tokens.

### Solution: Atomic Two-Phase Reservation & Post-Stream Reconciliation

```html preview title="Solution: Atomic Two-Phase Reservation & Post-Stream Recon"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Solution: Atomic Two-Phase Reservation &amp; Post-Stream Recon</title>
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
    <p class="eyebrow">Sequence · Ai Agents</p>
    <h1>Solution: Atomic Two-Phase Reservation &amp; Post-Stream Recon</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 620" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-enterprise-llm-gateway-architectu-1-title 03-enterprise-llm-gateway-architectu-1-desc">
        <title id="03-enterprise-llm-gateway-architectu-1-title">Solution: Atomic Two-Phase Reservation &amp; Post-Stream Recon</title>
        <desc id="03-enterprise-llm-gateway-architectu-1-desc">Sequence diagram for Solution: Atomic Two-Phase Reservation &amp; Post-Stream Recon illustrating relationships across Agent Client, AI Gateway, Redis Cluster (Lua Atomic Bucket), Upstream LLM Provider.</desc>
        <defs>
          <pattern id="03-enterprise-llm-gateway-architectu-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-enterprise-llm-gateway-architectu-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-enterprise-llm-gateway-architectu-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-enterprise-llm-gateway-architectu-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-enterprise-llm-gateway-architectu-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-enterprise-llm-gateway-architectu-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="142" y1="108" x2="142" y2="544" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="338" y1="108" x2="338" y2="544" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="534" y1="108" x2="534" y2="544" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="750" y1="108" x2="750" y2="544" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Agent Client to AI Gateway">
          <line class="dd-line-link" x1="142" y1="152" x2="338" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#03-enterprise-llm-gateway-architectu-1-arrow-link)"/>
          <rect class="dd-mask" x="178" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="240" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /V1/MSGS (STRE…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: AI Gateway to AI Gateway">
          <path class="dd-line-muted" d="M 338 200 H 374 V 224 H 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-enterprise-llm-gateway-architectu-1-arrow)"/>
          <rect class="dd-mask" x="382" y="206" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="444" y="215" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FAST TOKEN ESTIMATE…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: AI Gateway to Redis Cluster">
          <line class="dd-line-muted" x1="338" y1="256" x2="534" y2="256" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-enterprise-llm-gateway-architectu-1-arrow)"/>
          <rect class="dd-mask" x="374" y="237" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="436" y="246" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EVAL RESERVE.LUA (D…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Redis Cluster to AI Gateway">
          <line class="dd-line-muted" x1="534" y1="304" x2="338" y2="304" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#03-enterprise-llm-gateway-architectu-1-arrow)"/>
          <rect class="dd-mask" x="378" y="285" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="436" y="294" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ALLOWED (LEASE_ID,…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: AI Gateway to Upstream LLM Provider">
          <line class="dd-line-muted" x1="338" y1="352" x2="750" y2="352" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-enterprise-llm-gateway-architectu-1-arrow)"/>
          <rect class="dd-mask" x="374" y="333" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="436" y="342" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OPEN UPSTREAM SSE S…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Upstream LLM Provider to AI Gateway">
          <line class="dd-line-muted" x1="750" y1="400" x2="338" y2="400" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#03-enterprise-llm-gateway-architectu-1-arrow)"/>
          <rect class="dd-mask" x="378" y="381" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="436" y="390" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STREAM MSG_START +…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: AI Gateway to Agent Client">
          <line class="dd-line-accent" x1="338" y1="448" x2="142" y2="448" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-enterprise-llm-gateway-architectu-1-arrow-accent)"/>
          <rect class="dd-mask" x="190" y="429" width="100" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="240" y="438" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RELAY SSE CHUNKS</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: AI Gateway to Redis Cluster">
          <line class="dd-line-muted" x1="338" y1="496" x2="534" y2="496" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-enterprise-llm-gateway-architectu-1-arrow)"/>
          <rect class="dd-mask" x="378" y="477" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="436" y="486" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EVAL RECONCILE.LUA…</text>
        </g>
        <rect class="dd-mask" x="72" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="72" y="32" width="140" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="80" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="98" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="142" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent Client</text>
        <rect class="dd-mask" x="268" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="268" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="276" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="292" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="338" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AI Gateway</text>
        <rect class="dd-mask" x="464" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="464" y="32" width="140" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="472" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="490" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
        <text class="dd-txt-ink" x="534" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Cluster</text>
        <text class="dd-txt-muted" x="534" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Lua Atomic Bucket</text>
        <rect class="dd-mask" x="660" y="32" width="180" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="660" y="32" width="180" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="668" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="682" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
        <text class="dd-txt-ink" x="750" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Upstream LLM Provider</text>
        <line class="dd-rule" x1="40" y1="568" x2="920" y2="568" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="584" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="600" x2="68" y2="600" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#03-enterprise-llm-gateway-architectu-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="603" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="600" x2="212" y2="600" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#03-enterprise-llm-gateway-architectu-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="603" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="600" x2="352" y2="600" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-enterprise-llm-gateway-architectu-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="603" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

1. **Phase 1 — Pre-Flight Reservation (`ADMIT`)**:
   - Estimate input tokens rapidly ($\approx \text{UTF-8 bytes} / 3.6$ or local `tiktoken` / Rust BPE in $<0.5\text{ ms}$).
   - Instead of reserving full `max_tokens = 64000`, reserve an adaptive output budget:
     $$R_{\text{est}} = T_{\text{in, est}} + \min(\text{max\_tokens}, \hat{O}_{P90}^{\text{tenant, model}})$$
     (where $\hat{O}_{P90}$ defaults to e.g. `2048` and tracks a rolling EWMA of actual output tokens for that route).
   - Atomically check and decrement **RPM bucket**, **TPM bucket**, and **In-Flight Concurrency Semaphore** (with a self-healing TTL lease in case a gateway pod crashes mid-stream!) in **one single Redis Lua `EVALSHA` call**.
2. **Phase 2 — Post-Stream Settlement (`RECONCILE`)**:
   - In a `defer` / `finally` block (guaranteed to run on normal completion, upstream error, *or* client disconnect):
   - Compute actual rate-limit-counted tokens $T_{\text{actual}}$ (note: on Anthropic API, `cache_read_input_tokens` do **not** count against upstream ITPM limits on current Claude 4.x/5.x models—so cache hits refund almost the entire input reservation!).
   - If the client disconnected before `message_delta`, approximate $T_{\text{out}} \approx \text{emitted\_text\_chunks} \times 1.3$ plus a conservative thinking margin.
   - Compute $\Delta = R_{\text{est}} - T_{\text{actual}}$. If $\Delta > 0$, **refund** $\Delta$ back to the token bucket (clamped to `burst_capacity`). If $\Delta < 0$ (a huge 30K generation exceeded $P_{90}$), **deduct the overdraft** $|\Delta|$ from the bucket (allowing temporary negative balance so that tenant pauses briefly on the *next* request without killing the in-flight response).

### Production Redis Lua Script & Python FastAPI Integration

```lua
-- rate_limit_two_phase.lua
-- KEYS[1]: bucket hash key  e.g. "rl:{tenant_42}:claude-sonnet-5-5"
-- KEYS[2]: active leases zset e.g. "rl:{tenant_42}:leases"
-- ARGV[1]: mode ("reserve" | "reconcile")
-- ARGV[2]: now_ms
-- ARGV[3]: tpm_rate_per_sec (e.g. 200000 / 60 = 3333.33)
-- ARGV[4]: tpm_burst_capacity (e.g. 200000)
-- ARGV[5]: rpm_rate_per_sec (e.g. 1000 / 60 = 16.67)
-- ARGV[6]: rpm_burst_capacity (e.g. 1000)
-- ARGV[7]: max_concurrent_streams (e.g. 50)
-- ARGV[8]: token_delta (reserve: estimated_tokens; reconcile: reserved - actual)
-- ARGV[9]: lease_id (UUID)
-- ARGV[10]: lease_ttl_ms (e.g. 300000 = 5 min crash-recovery expiry)

local bucket = KEYS[1]
local leases = KEYS[2]
local mode = ARGV[1]
local now = tonumber(ARGV[2])
local tpm_rate = tonumber(ARGV[3])
local tpm_cap = tonumber(ARGV[4])
local rpm_rate = tonumber(ARGV[5])
local rpm_cap = tonumber(ARGV[6])
local max_conc = tonumber(ARGV[7])
local delta = tonumber(ARGV[8])
local lease_id = ARGV[9]
local lease_ttl = tonumber(ARGV[10])

-- 1. Garbage-collect expired zombie stream leases from crashed gateway pods
redis.call("ZREMRANGEBYSCORE", leases, "-inf", now)

-- 2. Load & refill continuous token buckets (TPM and RPM)
local state = redis.call("HMGET", bucket, "tpm_tokens", "rpm_tokens", "last_ms")
local tpm_tokens = tonumber(state[1]) or tpm_cap
local rpm_tokens = tonumber(state[2]) or rpm_cap
local last_ms = tonumber(state[3]) or now

local elapsed_sec = math.max(0, (now - last_ms) / 1000.0)
tpm_tokens = math.min(tpm_cap, tpm_tokens + elapsed_sec * tpm_rate)
rpm_tokens = math.min(rpm_cap, rpm_tokens + elapsed_sec * rpm_rate)

if mode == "reserve" then
    local active = redis.call("ZCARD", leases)
    if active >= max_conc then
        return {0, "concurrency_exceeded", 1000, math.floor(tpm_tokens)}
    end
    if rpm_tokens < 1.0 then
        local retry_ms = math.ceil(((1.0 - rpm_tokens) / rpm_rate) * 1000)
        return {0, "rpm_exceeded", retry_ms, math.floor(tpm_tokens)}
    end
    if tpm_tokens < delta then
        local retry_ms = math.ceil(((delta - tpm_tokens) / tpm_rate) * 1000)
        return {0, "tpm_exceeded", retry_ms, math.floor(tpm_tokens)}
    end

    tpm_tokens = tpm_tokens - delta
    rpm_tokens = rpm_tokens - 1.0
    redis.call("HMSET", bucket, "tpm_tokens", tpm_tokens, "rpm_tokens", rpm_tokens, "last_ms", now)
    redis.call("PEXPIRE", bucket, 120000)
    redis.call("ZADD", leases, now + lease_ttl, lease_id)
    redis.call("PEXPIRE", leases, lease_ttl + 60000)
    return {1, "ok", 0, math.floor(tpm_tokens)}
else
    -- mode == "reconcile": release lease; positive delta refunds unused reservation, negative delta charges overdraft
    local removed = redis.call("ZREM", leases, lease_id)
    if removed == 1 then
        tpm_tokens = math.min(tpm_cap, tpm_tokens + delta)
        redis.call("HMSET", bucket, "tpm_tokens", tpm_tokens, "rpm_tokens", rpm_tokens, "last_ms", now)
        redis.call("PEXPIRE", bucket, 120000)
    end
    return {1, "reconciled", 0, math.floor(tpm_tokens)}
end
```

Notice the `{tenant_42}` Redis hash tag in both `KEYS[1]` and `KEYS[2]`: in **Redis Cluster**, wrapping the tenant ID in curly braces `{...}` guarantees both keys hash to the **exact same CRC16 hash slot**, preventing `CROSSSLOT Keys in request don't hash to the same slot` runtime errors!

```python
import time
import uuid
from contextlib import asynccontextmanager
from fastapi import HTTPException
from redis.asyncio import Redis

class TwoPhaseTokenLimiter:
    def __init__(self, redis: Redis, script_sha: str):
        self.redis = redis
        self.script_sha = script_sha

    @asynccontextmanager
    async def acquire(
        self,
        tenant_id: str,
        model: str,
        est_input_tokens: int,
        est_output_p90: int = 2048,
        tpm_limit: int = 400_000,
        rpm_limit: int = 1_200,
        max_concurrent: int = 64,
    ):
        bucket_key = f"rl:{{{tenant_id}}}:{model}"
        lease_key = f"rl:{{{tenant_id}}}:{model}:leases"
        lease_id = uuid.uuid4().hex
        reserved = est_input_tokens + est_output_p90
        now_ms = int(time.time() * 1000)

        allowed, reason, retry_ms, _ = await self.redis.evalsha(
            self.script_sha,
            2,
            bucket_key,
            lease_key,
            "reserve",
            now_ms,
            tpm_limit / 60.0,
            tpm_limit,
            rpm_limit / 60.0,
            rpm_limit,
            max_concurrent,
            reserved,
            lease_id,
            300_000,
        )
        if not allowed:
            raise HTTPException(
                status_code=429,
                detail={"error": reason, "retry_after_ms": retry_ms},
                headers={"Retry-After": str(max(1, retry_ms // 1000))},
            )

        settlement = {"actual_tokens": reserved}
        try:
            yield settlement
        finally:
            refund_delta = reserved - settlement["actual_tokens"]
            await self.redis.evalsha(
                self.script_sha,
                2,
                bucket_key,
                lease_key,
                "reconcile",
                int(time.time() * 1000),
                tpm_limit / 60.0,
                tpm_limit,
                rpm_limit / 60.0,
                rpm_limit,
                max_concurrent,
                refund_delta,
                lease_id,
                300_000,
            )
```

---

## 5. Resilience Engineering: Hedged Requests, Circuit Breakers & Multi-Provider Failover

### Rule 1: Only Hedge or Retry *Before* the First Downstream Event Flushes

In microservice RPCs, idempotent `GET` retries are trivial. In SSE token streaming, **once a single `content_block_delta` has been flushed to the caller, transparent server-side failover is impossible**—you cannot stitch Token 48 from Vertex AI onto Token 47 from Anthropic 1P because autoregressive trajectories diverge!

Therefore, split gateway timeout & retry guards into two strict phases:
- **Pre-First-Token Phase (Safe to Retry / Hedge)**:
  - Set an aggressive **Connection + Header + First-Event Deadline** (or **TTFT Hedge Timer** at the route's P98 TTFT, e.g., `2,500 ms` for non-thinking routes; `15,000 ms` for HTTP `200` + `message_start` header arrival on adaptive thinking routes).
  - If Primary returns `429 RateLimitError`, `500/502/503`, `529 Overloaded`, or breaches the `message_start` header deadline before any bytes flush downstream, cancel Primary and immediately dispatch to Secondary!
- **Mid-Stream Phase (Never Silently Splice)**:
  - If the upstream connection drops after 200 tokens have streamed to the client, emit a structured SSE `event: error` (`{"type": "error", "error": {"type": "api_error", "message": "upstream_stream_interrupted"}}`) and close cleanly so the SDK/agent harness can retry the turn cleanly from its intact message history.

### Rule 2: Classify Errors Precisely Inside Sliding-Window Circuit Breakers

Never trip a provider circuit breaker on **caller errors**!

| Upstream Signal | Trip Circuit Breaker? | Gateway Action |
| :--- | :--- | :--- |
| **`400 BadRequestError` / `422`** | **NEVER** | Return `400` directly to caller (e.g., invalid schema or unsupported param). Failing over to Bedrock will just `400` again! |
| **`200 OK` + `stop_reason: "refusal"`** | **NEVER** | Safety classifier refusal (not infra outage). Use Anthropic's server-side `fallbacks: "default"` (`server-side-fallback-2026-07-01`) or SDK `BetaRefusalFallbackMiddleware`. |
| **`429 RateLimitError`** | **Quota-State Trip** | Read `retry-after` / `anthropic-ratelimit-tokens-reset`; mark *that specific credential/region* cooling down until `reset_at` and route immediately to overflow workspace or Bedrock Mantle / Vertex AI. |
| **`500` / `502` / `503` / `529 Overloaded` / Connect Timeout** | **YES** (Trip if error rate $>20\%$ over 20-req rolling window) | Transition `CLOSED -> OPEN` (30s cooldown) -> `HALF_OPEN` (allow 2 canary probes); fail over traffic to healthy secondary region/cloud. |

### Multi-Provider Failover Compatibility Checklist (Anthropic 1P <-> AWS Bedrock Mantle <-> GCP Vertex)

When failing over a Claude request across clouds, normalize these subtle provider differences inside your gateway adapter—never leak them to application teams:

1. **Model Identifier Translation**:
   - First-party Claude API & GCP Vertex AI: `"claude-opus-5-5"`, `"claude-sonnet-5-5"`.
   - AWS Bedrock Mantle endpoint: requires `"anthropic."` prefix (`"anthropic.claude-opus-5-5"`).
2. **Prompt Cache Isolation**:
   - Prompt caches are **strictly isolated per provider, region, and workspace**. Failing over 10% of traffic during a transient blip pays a one-time cold cache write on the backup provider—so use **sticky primary affinity** (`Primary -> Backup`) rather than splitting 50/50 round-robin across two clouds!
3. **Feature Parity Guard**:
   - Some beta headers or server-hosted tools differ across clouds (e.g., Vertex AI supports basic `web_search_20250305` rather than dynamic `web_search_20260209`; Managed Agents sessions are not on Bedrock/Vertex). Maintain a static capability matrix in the gateway router so requests using 1P-only features fail over across 1P workspaces/keys rather than hitting a guaranteed `400` on a partner cloud.

Next, see **[04-SEMANTIC-ROUTING-PROMPT-CACHING-FINOPS.md](04-SEMANTIC-ROUTING-PROMPT-CACHING-FINOPS.md)** to turn your gateway into an economic multiplier via $>85\%$ prompt cache hit engineering, effort/model cascading, and OpenTelemetry `gen_ai.*` cost accounting.
