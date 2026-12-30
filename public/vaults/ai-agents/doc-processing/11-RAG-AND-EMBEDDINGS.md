# Chapter 11: RAG and Embeddings

## Introduction

Retrieval-Augmented Generation (RAG) is the technique that makes LLMs useful for document processing at scale. Instead of trying to fit entire documents into a prompt, you split documents into chunks, convert them to embeddings (numerical vectors), store them in a vector database, and retrieve only the most relevant chunks when answering a question. This chapter covers the complete RAG pipeline from document chunking to production deployment.

```html preview title="Introduction"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Introduction</title>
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
      max-width: 2252px;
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
    svg { display: block; width: 100%; min-width: 2252px; }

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
    <h1>Introduction</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 2252 436" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-rag-and-embeddings-0-0-title 11-rag-and-embeddings-0-0-desc">
        <title id="11-rag-and-embeddings-0-0-title">Introduction</title>
        <desc id="11-rag-and-embeddings-0-0-desc">Architecture diagram for Introduction illustrating relationships across 1. Load Documents (PDF, DOCX, HTML), 2. Chunk (Overlapping segments), 3. Embed (OpenAI, Voyage, Cohere, BGE), 4. Store in Vector DB (pgvector, Pinec</desc>
        <defs>
          <pattern id="11-rag-and-embeddings-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="11-rag-and-embeddings-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="11-rag-and-embeddings-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="11-rag-and-embeddings-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="11-rag-and-embeddings-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#11-rag-and-embeddings-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 232,130 H 260 Q 268,130 268,138 V 170 Q 268,178 276,178 H 364" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-rag-and-embeddings-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 524,182 H 556 Q 560,182 560,178 V 178 Q 560,174 564,174 H 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-rag-and-embeddings-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 856,186 H 884 Q 892,186 892,178 V 178 Q 892,170 900,170 H 988" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-rag-and-embeddings-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 228,232 H 276 Q 284,232 284,240 V 276 Q 284,284 292,284 H 1212 Q 1220,284 1220,276 V 197 Q 1220,189 1228,189 H 1316" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#11-rag-and-embeddings-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 1548,192 H 1578 Q 1584,192 1584,186 V 186 Q 1584,180 1590,180 H 1680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-rag-and-embeddings-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1884,180 H 1920 V 178 H 2016" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-rag-and-embeddings-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1184,178 H 1231 Q 1236,178 1236,173 V 172 Q 1236,167 1241,167 H 1316" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#11-rag-and-embeddings-0-0-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 228,232 H 276 Q 284,232 284,240 V 276 Q 284,284 292,284 H 1212 Q 1220,284 1220,276 V 197 Q 1220,189 1228,189 H 1316"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: 1. Load Documents, 5. User Query">
          <rect class="dd-mask" x="72" y="96" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="72" y="96" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="80" y="102" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="94" y="111" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="152" y="133" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Load Documents</text>
          <text class="dd-txt-muted" x="152" y="151" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(PDF, DOCX, HTML)</text>
          <rect class="dd-mask" x="76" y="200" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="76" y="200" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="84" y="206" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="100" y="215" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="152" y="243" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">5. User Query</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 2. Chunk">
          <rect class="dd-mask" x="364" y="144" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="144" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="150" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="388" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="444" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. Chunk</text>
          <text class="dd-txt-muted" x="444" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Overlapping segments)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 3. Embed">
          <rect class="dd-mask" x="656" y="144" width="200" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="144" width="200" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="756" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. Embed</text>
          <text class="dd-txt-muted" x="756" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(OpenAI, Voyage, Cohere, BGE)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 4. Store in Vector DB">
          <rect class="dd-mask" x="988" y="136" width="196" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="988" y="136" width="196" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="996" y="142" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1010" y="151" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="1086" y="175" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4. Store in Vector DB</text>
          <text class="dd-txt-muted" x="1086" y="193" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(pgvector, Pinecone, Qdrant,</text>
          <text class="dd-txt-muted" x="1086" y="206" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Weaviate)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 6. Vector Similarity Search">
          <rect class="dd-mask" x="1316" y="144" width="232" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="1316" y="144" width="232" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="1324" y="150" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="1340" y="159" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="1432" y="193" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">6. Vector Similarity Search</text>
          <text class="dd-wm-accent" x="1540" y="214" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: 7. Cross-Encoder Rerank">
          <rect class="dd-mask" x="1680" y="148" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1680" y="148" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1688" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1702" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1782" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">7. Cross-Encoder Rerank</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: 8. LLM Generate with Citations">
          <rect class="dd-mask" x="2016" y="144" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="2016" y="144" width="180" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="2024" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="2038" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="2106" y="182" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">8. LLM Generate with</text>
          <text class="dd-txt-ink" x="2106" y="197" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Citations</text>
        </g>
        <line class="dd-rule" x1="40" y1="384" x2="2212" y2="384" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="400" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="412" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="420" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="412" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="420" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-store" x="265" y="412" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="420" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="412" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="420" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## 1. Document Chunking

### 1.1 Why Chunking Matters

```
THE CHUNKING PROBLEM

LLMs have context windows (e.g., 200K tokens for Claude).
But stuffing entire documents wastes tokens and reduces accuracy.

Instead:
  1. Split documents into meaningful chunks (500-1000 tokens each)
  2. Embed each chunk as a vector
  3. At query time, retrieve only the 5-20 most relevant chunks
  4. Send those chunks as context to the LLM

Chunk too small:  Lose context, answers lack detail
Chunk too large:  Dilute relevance, waste tokens
Overlap:          Prevents information loss at chunk boundaries
```

### 1.2 Chunking Strategies

```python
def chunk_by_characters(text: str, chunk_size: int = 1000, overlap: int = 200) -> list[str]:
    """Simple character-based chunking with overlap."""
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end]
        chunks.append(chunk)
        start += chunk_size - overlap
    return chunks

def chunk_by_sentences(text: str, max_chunk_size: int = 1000) -> list[str]:
    """Chunk by sentence boundaries for better coherence."""
    import re
    sentences = re.split(r'(?<=[.!?])\s+', text)

    chunks = []
    current_chunk = ""
    for sentence in sentences:
        if len(current_chunk) + len(sentence) > max_chunk_size and current_chunk:
            chunks.append(current_chunk.strip())
            current_chunk = sentence
        else:
            current_chunk += " " + sentence
    if current_chunk.strip():
        chunks.append(current_chunk.strip())
    return chunks

def chunk_by_paragraphs(text: str, max_chunk_size: int = 1500) -> list[str]:
    """Chunk by paragraph boundaries."""
    paragraphs = text.split("\n\n")
    chunks = []
    current_chunk = ""

    for para in paragraphs:
        para = para.strip()
        if not para:
            continue
        if len(current_chunk) + len(para) > max_chunk_size and current_chunk:
            chunks.append(current_chunk.strip())
            current_chunk = para
        else:
            current_chunk += "\n\n" + para

    if current_chunk.strip():
        chunks.append(current_chunk.strip())
    return chunks
```

### 1.3 Recursive Text Splitting

```python
def recursive_split(text: str, chunk_size: int = 1000, overlap: int = 200) -> list[str]:
    """Split text recursively by decreasing separator priority."""
    separators = ["\n\n", "\n", ". ", " ", ""]

    def _split(text: str, separators: list[str]) -> list[str]:
        if len(text) <= chunk_size:
            return [text] if text.strip() else []

        sep = separators[0]
        remaining_seps = separators[1:] if len(separators) > 1 else [""]

        if sep:
            parts = text.split(sep)
        else:
            # Character-level split as last resort
            return chunk_by_characters(text, chunk_size, overlap)

        chunks = []
        current = ""
        for part in parts:
            test = current + sep + part if current else part
            if len(test) > chunk_size and current:
                chunks.append(current.strip())
                current = part
            else:
                current = test

        if current.strip():
            chunks.append(current.strip())

        # Recursively split any chunks that are still too large
        final = []
        for chunk in chunks:
            if len(chunk) > chunk_size:
                final.extend(_split(chunk, remaining_seps))
            else:
                final.append(chunk)
        return final

    return _split(text, separators)
```

### 1.4 Semantic Chunking

```python
def semantic_chunk(text: str, embedding_model, threshold: float = 0.5) -> list[str]:
    """Split text where the topic changes (semantic similarity drops)."""
    sentences = [s.strip() for s in text.split(". ") if s.strip()]
    if len(sentences) <= 1:
        return [text]

    # Embed all sentences
    embeddings = embedding_model.encode(sentences)

    # Find breakpoints where similarity drops
    breakpoints = []
    for i in range(1, len(embeddings)):
        sim = cosine_similarity(embeddings[i-1], embeddings[i])
        if sim < threshold:
            breakpoints.append(i)

    # Build chunks from breakpoints
    chunks = []
    start = 0
    for bp in breakpoints:
        chunk = ". ".join(sentences[start:bp]) + "."
        chunks.append(chunk)
        start = bp
    chunks.append(". ".join(sentences[start:]) + ".")
    return chunks

def cosine_similarity(a, b):
    import numpy as np
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))
```

---

## 2. Text Embeddings

### 2.1 What Are Embeddings?

```
EMBEDDINGS EXPLAINED

Text:      "The cat sat on the mat"
Embedding: [0.012, -0.034, 0.056, ..., 0.089]  (1536 dimensions)

Similar text -> similar vectors -> small cosine distance:
  "The cat sat on the mat"     ↔  "A feline rested on a rug"     = 0.92 similarity
  "The cat sat on the mat"     ↔  "Stock prices rose yesterday"  = 0.11 similarity

This is how vector search works:
  1. Embed the query
  2. Find document chunks with most similar embeddings
  3. Return top-k results
```

### 2.2 OpenAI Embeddings

```python
from openai import OpenAI

client = OpenAI()

def embed_texts(texts: list[str], model: str = "text-embedding-3-small") -> list[list[float]]:
    """Generate embeddings for a list of texts."""
    response = client.embeddings.create(
        model=model,
        input=texts,
    )
    return [item.embedding for item in response.data]

# Usage
embeddings = embed_texts(["Hello world", "Document processing is fun"])
print(f"Dimensions: {len(embeddings[0])}")  # 1536 for text-embedding-3-small
```

### 2.3 Local Embeddings with sentence-transformers

```python
from sentence_transformers import SentenceTransformer

# Free, runs locally, no API key needed
model = SentenceTransformer("all-MiniLM-L6-v2")  # 384 dimensions, fast

def embed_local(texts: list[str]) -> list[list[float]]:
    """Generate embeddings locally (free, no API)."""
    return model.encode(texts).tolist()

# Usage
embeddings = embed_local(["Hello world", "Document processing"])
print(f"Dimensions: {len(embeddings[0])}")  # 384
```

### 2.4 Embedding Model Comparison

```
EMBEDDING MODEL COMPARISON

Model                        Dims    Speed     Quality   Cost
──────────────────────────────────────────────────────────────────
OpenAI text-embedding-3-small 1536   Fast      Good      $0.02/1M tokens
OpenAI text-embedding-3-large 3072   Medium    Best      $0.13/1M tokens
Voyage AI voyage-3            1024   Fast      Excellent $0.06/1M tokens
Cohere embed-v3               1024   Fast      Excellent $0.10/1M tokens
all-MiniLM-L6-v2 (local)     384    Very fast Fair      Free
BGE-large (local)             1024   Medium    Good      Free
E5-large-v2 (local)           1024   Medium    Good      Free
```

---

## 3. Vector Databases

### 3.1 Chroma (Local / Embedded)

```python
# pip install chromadb
import chromadb

def build_chroma_collection(chunks: list[str], metadatas: list[dict] = None):
    """Create a Chroma vector store from text chunks."""
    client = chromadb.Client()  # In-memory
    # Or: client = chromadb.PersistentClient(path="./chroma_db")

    collection = client.create_collection(
        name="documents",
        metadata={"hnsw:space": "cosine"},
    )

    collection.add(
        documents=chunks,
        metadatas=metadatas or [{"index": i} for i in range(len(chunks))],
        ids=[f"chunk_{i}" for i in range(len(chunks))],
    )

    return collection

def search_chroma(collection, query: str, n_results: int = 5) -> list[dict]:
    """Search for similar chunks."""
    results = collection.query(
        query_texts=[query],
        n_results=n_results,
    )

    output = []
    for i in range(len(results["documents"][0])):
        output.append({
            "text": results["documents"][0][i],
            "distance": results["distances"][0][i],
            "metadata": results["metadatas"][0][i],
        })
    return output
```

### 3.2 pgvector (PostgreSQL)

```python
import psycopg2
from pgvector.psycopg2 import register_vector

def setup_pgvector(conn_string: str, dimension: int = 1536):
    """Set up pgvector table."""
    conn = psycopg2.connect(conn_string)
    register_vector(conn)
    cur = conn.cursor()

    cur.execute("CREATE EXTENSION IF NOT EXISTS vector")
    cur.execute(f"""
        CREATE TABLE IF NOT EXISTS document_chunks (
            id SERIAL PRIMARY KEY,
            content TEXT NOT NULL,
            embedding vector({dimension}),
            metadata JSONB,
            created_at TIMESTAMP DEFAULT NOW()
        )
    """)
    cur.execute("""
        CREATE INDEX IF NOT EXISTS chunks_embedding_idx
        ON document_chunks USING ivfflat (embedding vector_cosine_ops)
        WITH (lists = 100)
    """)
    conn.commit()
    return conn

def insert_chunks(conn, chunks: list[str], embeddings: list[list[float]], metadatas: list[dict] = None):
    """Insert chunks with embeddings into pgvector."""
    cur = conn.cursor()
    for i, (chunk, emb) in enumerate(zip(chunks, embeddings)):
        meta = metadatas[i] if metadatas else {}
        cur.execute(
            "INSERT INTO document_chunks (content, embedding, metadata) VALUES (%s, %s, %s)",
            (chunk, emb, json.dumps(meta)),
        )
    conn.commit()

def search_pgvector(conn, query_embedding: list[float], limit: int = 5) -> list[dict]:
    """Search for similar chunks using cosine distance."""
    cur = conn.cursor()
    cur.execute("""
        SELECT content, metadata, 1 - (embedding <=> %s::vector) as similarity
        FROM document_chunks
        ORDER BY embedding <=> %s::vector
        LIMIT %s
    """, (query_embedding, query_embedding, limit))

    results = []
    for content, metadata, similarity in cur.fetchall():
        results.append({"content": content, "metadata": metadata, "similarity": similarity})
    return results
```

---

## 4. Complete RAG Pipeline

### 4.1 Document Ingestion

```python
import fitz
from pathlib import Path

class RAGPipeline:
    """Complete RAG pipeline for document Q&A."""

    def __init__(self, embedding_model, llm_client, vector_store):
        self.embedding_model = embedding_model
        self.llm = llm_client
        self.store = vector_store

    def ingest(self, filepath: str):
        """Ingest a document into the vector store."""
        # Step 1: Extract text
        text = self._extract_text(filepath)

        # Step 2: Chunk
        chunks = recursive_split(text, chunk_size=800, overlap=100)

        # Step 3: Add metadata
        filename = Path(filepath).name
        metadatas = [{"source": filename, "chunk_index": i} for i in range(len(chunks))]

        # Step 4: Embed and store
        embeddings = self.embedding_model.encode(chunks).tolist()
        self.store.add(chunks, embeddings, metadatas)

        return len(chunks)

    def query(self, question: str, top_k: int = 5) -> str:
        """Answer a question using RAG."""
        # Step 1: Embed the question
        query_emb = self.embedding_model.encode([question]).tolist()[0]

        # Step 2: Retrieve relevant chunks
        results = self.store.search(query_emb, limit=top_k)

        # Step 3: Build context
        context = "\n\n---\n\n".join([r["content"] for r in results])
        sources = [r["metadata"]["source"] for r in results]

        # Step 4: Generate answer with LLM
        prompt = f"""Answer the question based on the provided context.
If the answer is not in the context, say "I don't have enough information."

Context:
{context}

Question: {question}

Answer:"""

        answer = self.llm.generate(prompt)

        return {
            "answer": answer,
            "sources": list(set(sources)),
            "chunks_used": len(results),
        }

    def _extract_text(self, filepath: str) -> str:
        ext = Path(filepath).suffix.lower()
        if ext == ".pdf":
            doc = fitz.open(filepath)
            text = "\n".join(page.get_text() for page in doc)
            doc.close()
            return text
        elif ext == ".txt":
            return Path(filepath).read_text(encoding="utf-8")
        elif ext == ".docx":
            from docx import Document
            doc = Document(filepath)
            return "\n".join(p.text for p in doc.paragraphs)
        else:
            raise ValueError(f"Unsupported format: {ext}")
```

### 4.2 Using with Claude

```python
import anthropic
from sentence_transformers import SentenceTransformer
import chromadb

class SimpleRAG:
    """Simple RAG system using local embeddings + Chroma + Claude."""

    def __init__(self):
        self.embedder = SentenceTransformer("all-MiniLM-L6-v2")
        self.chroma = chromadb.Client()
        self.collection = self.chroma.create_collection("docs")
        self.claude = anthropic.Anthropic()
        self._doc_count = 0

    def add_document(self, text: str, source: str = "unknown"):
        chunks = recursive_split(text, chunk_size=800, overlap=100)
        ids = [f"doc_{self._doc_count}_{i}" for i in range(len(chunks))]
        self._doc_count += 1

        self.collection.add(
            documents=chunks,
            metadatas=[{"source": source, "chunk": i} for i in range(len(chunks))],
            ids=ids,
        )
        return len(chunks)

    def ask(self, question: str, top_k: int = 5) -> str:
        results = self.collection.query(query_texts=[question], n_results=top_k)
        context = "\n\n".join(results["documents"][0])

        message = self.claude.messages.create(
            model="claude-sonnet-4-5-20250514",
            max_tokens=2048,
            system="Answer questions using only the provided context. Cite sources when possible.",
            messages=[{
                "role": "user",
                "content": f"Context:\n{context}\n\nQuestion: {question}",
            }],
        )
        return message.content[0].text

# Usage
rag = SimpleRAG()

# Ingest documents
import fitz
doc = fitz.open("company_handbook.pdf")
text = "\n".join(page.get_text() for page in doc)
doc.close()
rag.add_document(text, source="company_handbook.pdf")

# Ask questions
answer = rag.ask("What is the company's PTO policy?")
print(answer)
```

---

## 5. Advanced RAG Techniques

### 5.1 Reranking

```python
def rerank_results(query: str, results: list[dict], top_n: int = 3) -> list[dict]:
    """Rerank search results using a cross-encoder model."""
    from sentence_transformers import CrossEncoder
    reranker = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")

    pairs = [(query, r["content"]) for r in results]
    scores = reranker.predict(pairs)

    for i, score in enumerate(scores):
        results[i]["rerank_score"] = float(score)

    results.sort(key=lambda x: x["rerank_score"], reverse=True)
    return results[:top_n]
```

### 5.2 Hybrid Search (Vector + Keyword)

```python
def hybrid_search(query: str, collection, bm25_index, top_k: int = 10) -> list[dict]:
    """Combine vector search with BM25 keyword search."""
    # Vector search
    vector_results = collection.query(query_texts=[query], n_results=top_k)

    # BM25 keyword search
    tokenized_query = query.lower().split()
    bm25_scores = bm25_index.get_scores(tokenized_query)

    # Reciprocal Rank Fusion (RRF)
    scores = {}
    k = 60  # RRF constant

    for rank, doc_id in enumerate(vector_results["ids"][0]):
        scores[doc_id] = scores.get(doc_id, 0) + 1 / (k + rank + 1)

    bm25_ranked = sorted(enumerate(bm25_scores), key=lambda x: x[1], reverse=True)[:top_k]
    for rank, (doc_idx, _) in enumerate(bm25_ranked):
        doc_id = f"chunk_{doc_idx}"
        scores[doc_id] = scores.get(doc_id, 0) + 1 / (k + rank + 1)

    # Sort by combined score
    ranked = sorted(scores.items(), key=lambda x: x[1], reverse=True)
    return ranked[:top_k]
```

---

## 6. Worked Problems

### Problem: Document Q&A System

```python
import fitz
import chromadb
from sentence_transformers import SentenceTransformer
from pathlib import Path

def build_document_qa(pdf_dir: str):
    """Build a Q&A system over a directory of PDFs."""
    embedder = SentenceTransformer("all-MiniLM-L6-v2")
    client = chromadb.PersistentClient(path="./qa_db")

    # Check if collection exists
    try:
        collection = client.get_collection("documents")
        print("Using existing index")
    except Exception:
        collection = client.create_collection("documents")

        # Ingest all PDFs
        doc_id = 0
        for pdf_path in Path(pdf_dir).glob("*.pdf"):
            doc = fitz.open(str(pdf_path))
            text = "\n".join(page.get_text() for page in doc)
            doc.close()

            chunks = recursive_split(text, chunk_size=800, overlap=100)
            if not chunks:
                continue

            ids = [f"doc_{doc_id}_{i}" for i in range(len(chunks))]
            metadatas = [{"source": pdf_path.name, "chunk": i} for i in range(len(chunks))]

            collection.add(documents=chunks, metadatas=metadatas, ids=ids)
            doc_id += 1
            print(f"Indexed {pdf_path.name}: {len(chunks)} chunks")

    return collection

# Interactive Q&A
collection = build_document_qa("./documents/")
while True:
    question = input("\nQuestion (q to quit): ")
    if question.lower() == "q":
        break

    results = collection.query(query_texts=[question], n_results=5)
    print("\nRelevant passages:")
    for i, (doc, meta) in enumerate(zip(results["documents"][0], results["metadatas"][0])):
        print(f"\n[{i+1}] Source: {meta['source']}")
        print(f"    {doc[:200]}...")
```

---

## Appendix: RAG Cheat Sheet

```
RAG & EMBEDDINGS CHEAT SHEET

Chunking:
  Character:  Simple, fast, may break mid-sentence
  Sentence:   Respects boundaries, better coherence
  Recursive:  Try paragraph -> sentence -> character
  Semantic:   Split where topic changes (requires embeddings)
  Size:       500-1000 tokens typical, 100-200 overlap

Embedding Models:
  Cloud:  OpenAI text-embedding-3-small (1536d, best balance)
  Cloud:  Voyage AI voyage-3 (1024d, high quality)
  Local:  all-MiniLM-L6-v2 (384d, fast, free)
  Local:  BGE-large (1024d, good quality, free)

Vector Databases:
  Chroma:    Local/embedded, easy setup, good for prototyping
  pgvector:  PostgreSQL extension, production-ready
  Pinecone:  Managed cloud, auto-scaling
  Qdrant:    Self-hosted or cloud, fast
  Weaviate:  Multi-modal, GraphQL API

RAG Pipeline:
  1. Extract text from documents
  2. Split into overlapping chunks (800 tokens, 100 overlap)
  3. Embed chunks with embedding model
  4. Store in vector database
  5. On query: embed question -> vector search -> get top-k chunks
  6. Send chunks as context to LLM
  7. LLM generates answer with citations

Advanced:
  Reranking:     Cross-encoder rescoring of search results
  Hybrid search: Vector + BM25 keyword, combine with RRF
  Metadata:      Filter by source, date, document type
  Multi-query:   Generate multiple query variations
```
