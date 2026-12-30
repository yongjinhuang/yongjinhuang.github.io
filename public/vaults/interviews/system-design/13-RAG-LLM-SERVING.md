# Design a RAG Pipeline & LLM Serving System

## 1. Requirements Clarification

### Functional Requirements

| Requirement             | Description                                                      |
| ----------------------- | ---------------------------------------------------------------- |
| Document Ingestion      | Upload and process documents (PDF, HTML, Markdown, DOCX)         |
| Chunking & Embedding    | Split documents into chunks, generate vector embeddings          |
| Vector Storage          | Store embeddings in a vector database for fast retrieval         |
| Semantic Retrieval      | Retrieve relevant context given a user query                     |
| Answer Generation       | Generate grounded answers using an LLM with retrieved context    |
| Multi-turn Conversation | Maintain conversational context across turns                     |
| Citation Tracking       | Attribute generated answers to source documents and passages     |
| Feedback Collection     | Collect user ratings (thumbs up/down) for continuous improvement |

### Non-Functional Requirements

| Requirement        | Target                                           |
| ------------------ | ------------------------------------------------ |
| End-to-end latency | < 2 seconds (time to first token < 500ms)        |
| Document scale     | 10 million documents indexed                     |
| Query throughput   | 100K queries/day (~1.2 QPS average, 10 QPS peak) |
| Availability       | 99.9% uptime                                     |
| Freshness          | New documents searchable within 15 minutes       |
| Cost efficiency    | < $0.02 per query average                        |
| Accuracy           | < 5% hallucination rate on factual queries       |

### Scale Estimation

```
Documents:           10M documents
Avg document length: 5 pages ~ 2,500 words ~ 3,500 tokens
Avg chunks/doc:      ~10 chunks (at 256 tokens per chunk)
Total chunks:        100M chunks

Embedding dimensions: 1536 (OpenAI ada-002) or 768 (open-source)
Storage per chunk:
  - Vector:    1536 dims * 4 bytes = 6.1 KB
  - Metadata:  ~0.5 KB
  - Text:      ~1 KB
  - Total:     ~7.6 KB per chunk

Total vector storage: 100M * 6.1 KB = ~610 GB (vectors only)
Total storage:        100M * 7.6 KB = ~760 GB (with metadata + text)

Queries/day:         100K
Tokens per query:    ~2,000 (prompt + context + response)
Total tokens/day:    200M tokens
Monthly token cost:  200M * 30 * $0.003/1K = ~$18,000 (GPT-4 class)
                     200M * 30 * $0.00015/1K = ~$900 (GPT-4o-mini class)

Embedding cost (one-time ingestion):
  100M chunks * 256 tokens * $0.0001/1K = ~$2,560

GPU inference (self-hosted Llama 3.1 70B AWQ INT4 on A100 80GB):
  Baseline (1.2 QPS avg + HA): 4 A100 GPUs (~0.8 QPS/GPU w/ continuous batching)
  Baseline fixed cost:         4 * $2/hr = $8/hr = ~$5,760/month
  Peak burst (10 QPS):         Auto-scale up to 16-20 A100 GPUs (~13 needed + headroom)
```

---

## 2. RAG Architecture Overview

### What is RAG?

Retrieval-Augmented Generation (RAG) is a technique that enhances Large Language Model
(LLM) responses by retrieving relevant information from an external knowledge base before
generating an answer. Instead of relying solely on the model's parametric knowledge (training
data), RAG grounds responses in specific, up-to-date documents.

**Why RAG matters:**

- Reduces hallucinations by providing factual grounding
- Enables domain-specific answers without fine-tuning
- Knowledge can be updated without retraining the model
- Provides verifiable citations to source material
- More cost-effective than fine-tuning for most use cases

### RAG vs Fine-Tuning vs Prompt Engineering

```
+---------------------+------------------+------------------+------------------+
| Dimension           | Prompt Eng.      | RAG              | Fine-Tuning      |
+---------------------+------------------+------------------+------------------+
| Knowledge update    | Manual           | Real-time        | Requires retrain |
| Cost                | Low              | Medium           | High             |
| Implementation time | Hours            | Days             | Weeks            |
| Hallucination ctrl  | Limited          | Strong           | Moderate         |
| Domain adaptation   | Surface-level    | Deep (retrieval) | Deep (weights)   |
| Latency             | Fastest          | +200-500ms       | Same as base     |
| Data privacy        | N/A              | Full control     | Shared w/ vendor |
| Maintenance         | Low              | Medium           | High             |
| Best for            | Simple tasks     | Knowledge-heavy  | Style/behavior   |
+---------------------+------------------+------------------+------------------+
```

**When to use each:**

- **Prompt Engineering**: Simple tasks, formatting, persona control
- **RAG**: Enterprise knowledge bases, documentation Q&A, customer support
- **Fine-Tuning**: Custom tone/style, specialized reasoning, task-specific behavior
- **RAG + Fine-Tuning**: Best of both worlds for complex production systems

### RAG Evolution: Naive vs Advanced vs Modular

```
+-------------------+----------------------------------+---------------------------+
| Naive RAG         | Advanced RAG                     | Modular RAG               |
+-------------------+----------------------------------+---------------------------+
| Simple retrieve   | Pre-retrieval optimization       | Pluggable components      |
|   + generate      | (query rewriting, HyDE)          | (swap any module)         |
|                   |                                  |                           |
| Fixed chunking    | Smart chunking                   | Adaptive chunking         |
|                   | (semantic, parent-child)         | (per-document type)       |
|                   |                                  |                           |
| Single retrieval  | Multi-step retrieval             | Routing between           |
|                   | (retrieve -> rerank -> filter)   | retrieval strategies      |
|                   |                                  |                           |
| No evaluation     | Built-in evaluation              | Feedback loops +          |
|                   | (RAGAS, faithfulness)            | self-improving pipeline   |
|                   |                                  |                           |
| Problems:         | Improvements:                    | Architecture:             |
| - Low relevance   | - Query transformation           | - Agent-based routing     |
| - Hallucinations  | - Hybrid search (dense+sparse)   | - Multi-index strategies  |
| - No citations    | - Cross-encoder reranking        | - Iterative retrieval     |
+-------------------+----------------------------------+---------------------------+
```

### Complete RAG Pipeline

```html preview title="Complete RAG Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Complete RAG Pipeline</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Complete RAG Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1508" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="13-rag-llm-serving-0-0-title 13-rag-llm-serving-0-0-desc">
        <title id="13-rag-llm-serving-0-0-title">Complete RAG Pipeline</title>
        <desc id="13-rag-llm-serving-0-0-desc">Architecture diagram for Complete RAG Pipeline illustrating relationships across Documents (PDF, HTML, MD, DOCX), Parser &amp; Cleaner, Metadata Store, Chunking Engine and 11 related components.</desc>
        <defs>
          <pattern id="13-rag-llm-serving-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="13-rag-llm-serving-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="13-rag-llm-serving-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="13-rag-llm-serving-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="13-rag-llm-serving-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#13-rag-llm-serving-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 378,144 V 177 Q 378,180 381,180 H 381 Q 384,180 384,183 V 264" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#13-rag-llm-serving-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 357,328 V 356 Q 357,364 349,364 H 284 Q 276,364 276,372 V 464" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 403,328 V 372 Q 403,380 411,380 H 472 Q 480,380 480,388 V 464" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 457,528 V 556 Q 457,564 449,564 H 288 Q 280,564 280,572 V 664" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 503,528 V 572 Q 503,580 495,580 H 492 Q 484,580 484,588 V 664" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 476,728 V 760 Q 476,768 468,768 H 396 Q 388,768 388,776 V 852" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 584,140 V 196 H 588 V 264" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 580,328 V 388 Q 580,396 588,396 H 676 Q 684,396 684,404 V 464" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 688,528 V 592 Q 688,596 684,596 H 684 Q 680,596 680,600 V 664" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 692,728 V 776 Q 692,784 684,784 H 600 Q 592,784 592,792 V 852" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 576,916 V 948 Q 576,956 568,956 H 496 Q 488,956 488,964 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,1088 V 1116 Q 472,1124 480,1124 H 484 Q 492,1124 492,1132 V 1192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 468,1256 V 1285 Q 468,1292 475,1292 H 475 Q 482,1292 482,1299 V 1360" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 378,144 V 177 Q 378,180 381,180 H 381 Q 384,180 384,183 V 264"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Documents, User Query">
          <rect class="dd-mask" x="300" y="76" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="76" width="156" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="308" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="322" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="378" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Documents</text>
          <text class="dd-txt-muted" x="378" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(PDF, HTML, MD, DOCX)</text>
          <rect class="dd-mask" x="508" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="508" y="76" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="516" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="532" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="584" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User Query</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Parser &amp; Cleaner, Query Rewriter">
          <rect class="dd-mask" x="304" y="264" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="304" y="264" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="312" y="270" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="328" y="279" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="380" y="307" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Parser &amp; Cleaner</text>
          <text class="dd-wm-accent" x="448" y="322" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="508" y="264" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="264" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="516" y="270" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="530" y="279" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="584" y="307" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query Rewriter</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Metadata Store, Chunking Engine, Embedding Model">
          <rect class="dd-mask" x="200" y="464" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="200" y="464" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="208" y="470" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="226" y="479" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="276" y="507" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Metadata Store</text>
          <rect class="dd-mask" x="404" y="464" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="464" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="470" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="479" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="507" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Chunking Engine</text>
          <rect class="dd-mask" x="608" y="464" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="608" y="464" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="616" y="470" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="630" y="479" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="684" y="507" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Embedding Model</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Chunk Store, Embedding Model, Vector Search">
          <rect class="dd-mask" x="200" y="664" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="200" y="664" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="208" y="670" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="226" y="679" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="276" y="701" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Chunk Store</text>
          <text class="dd-txt-muted" x="276" y="719" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(text + meta)</text>
          <rect class="dd-mask" x="404" y="664" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="664" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="670" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="679" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="480" y="707" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Embedding Model</text>
          <rect class="dd-mask" x="608" y="664" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="608" y="664" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="616" y="670" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="634" y="679" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="684" y="707" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vector Search</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Vector DB, Reranker">
          <rect class="dd-mask" x="304" y="852" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="304" y="852" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="312" y="858" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="326" y="867" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="380" y="889" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vector DB</text>
          <text class="dd-txt-muted" x="380" y="907" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(embeddings)</text>
          <rect class="dd-mask" x="508" y="852" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="852" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="516" y="858" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="530" y="867" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="584" y="895" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reranker</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Context Assembler">
          <rect class="dd-mask" x="400" y="1024" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="1024" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="1030" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="1039" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="1067" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Context Assembler</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: LLM Generator">
          <rect class="dd-mask" x="404" y="1192" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1192" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="1198" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="1207" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="480" y="1235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LLM Generator</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Response + Citations">
          <rect class="dd-mask" x="392" y="1360" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="1360" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="1366" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="414" y="1375" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="482" y="1403" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Response + Citations</text>
        </g>
        <line class="dd-rule" x1="40" y1="1456" x2="920" y2="1456" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1472" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1484" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="1484" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="265" y="1484" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1484" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

## 3. Document Ingestion Pipeline

### Document Parsing

Different document types require specialized parsers:

```
+-------------+---------------------------+----------------------------+
| Format      | Parser/Tool               | Considerations             |
+-------------+---------------------------+----------------------------+
| PDF         | PyMuPDF, pdfplumber,      | Tables, images, multi-col  |
|             | Unstructured, LlamaParse  | layouts need special care  |
| HTML        | BeautifulSoup, Trafilatura| Strip boilerplate, keep    |
|             |                           | semantic structure          |
| Markdown    | markdown-it, remark       | Preserve headers, code     |
|             |                           | blocks, lists              |
| DOCX        | python-docx, Unstructured | Handle styles, tables,     |
|             |                           | embedded images            |
| CSV/Excel   | pandas, openpyxl          | Row-level or table-level   |
|             |                           | chunking                   |
| Code        | tree-sitter, AST parsers  | Function/class level       |
|             |                           | semantic boundaries        |
+-------------+---------------------------+----------------------------+
```

**Document Parsing Pseudocode:**

```python
def parse_document(file_path: str, file_type: str) -> ParsedDocument:
    parser = get_parser(file_type)  # factory pattern

    raw_content = parser.extract_text(file_path)

    metadata = {
        "source": file_path,
        "file_type": file_type,
        "title": parser.extract_title(file_path),
        "author": parser.extract_author(file_path),
        "created_at": parser.extract_date(file_path),
        "page_count": parser.get_page_count(file_path),
        "word_count": len(raw_content.split()),
    }

    # Structured extraction preserves sections, headers, tables
    sections = parser.extract_sections(file_path)

    return ParsedDocument(
        content=raw_content,
        sections=sections,
        metadata=metadata
    )
```

### Chunking Strategies Deep Dive

Chunking is the most critical step in RAG quality. Poor chunking leads to poor retrieval.

#### 1. Fixed-Size Chunking

```
Document: [===========================================================]

Chunks:   [==========] [==========] [==========] [==========] [======]
           500 tokens   500 tokens   500 tokens   500 tokens   remainder

With overlap (50 tokens):
          [==========]
               [==========]
                    [==========]
                         [==========]
```

```python
def fixed_size_chunk(text: str, chunk_size: int = 500, overlap: int = 50) -> list[str]:
    tokens = tokenize(text)
    chunks = []
    start = 0
    while start < len(tokens):
        end = min(start + chunk_size, len(tokens))
        chunks.append(detokenize(tokens[start:end]))
        start += chunk_size - overlap
    return chunks
```

#### 2. Semantic Chunking

Split at natural boundaries (sentences, paragraphs) while respecting a size limit.

```
Document: [Para 1.............] [Para 2.....] [Para 3..................]

Chunks:   [Para 1.............] [Para 2..... | Para 3..................]
          (fits in limit)       (merged to fill chunk size)
```

```python
def semantic_chunk(text: str, max_tokens: int = 512) -> list[str]:
    paragraphs = text.split("\n\n")
    chunks = []
    current_chunk = []
    current_size = 0

    for para in paragraphs:
        para_tokens = count_tokens(para)
        if current_size + para_tokens > max_tokens and current_chunk:
            chunks.append("\n\n".join(current_chunk))
            current_chunk = []
            current_size = 0
        current_chunk.append(para)
        current_size += para_tokens

    if current_chunk:
        chunks.append("\n\n".join(current_chunk))
    return chunks
```

#### 3. Recursive Character Text Splitting (LangChain approach)

```
Attempt split by: ["\n\n", "\n", ". ", " ", ""]
                   paragraphs -> lines -> sentences -> words -> chars

If chunk > max_size:
  Try splitting by first separator
  If still too large, try next separator
  Recursively split until all chunks fit
```

#### 4. Parent-Child Chunking (Small-to-Big)

This is a powerful advanced technique: use small chunks for precise retrieval,
but return the larger parent chunk as context to the LLM.

```
Document Section (Parent - 2000 tokens):
+-----------------------------------------------------------------------+
| "Machine learning is a subset of AI that enables systems to learn     |
|  from data. There are three main types: supervised, unsupervised,     |
|  and reinforcement learning..."                                        |
+-----------------------------------------------------------------------+
        |                    |                    |
        v                    v                    v
  +------------+      +------------+      +------------+
  | Child 1    |      | Child 2    |      | Child 3    |
  | 256 tokens |      | 256 tokens |      | 256 tokens |
  | "ML is a   |      | "supervised|      | "reinforce-|
  |  subset..." |      |  learning."|      |  ment..."  |
  +------------+      +------------+      +------------+
  (indexed for         (indexed for        (indexed for
   retrieval)           retrieval)          retrieval)

Query: "What is supervised learning?"
  -> Matches Child 2 (precise match)
  -> Returns Parent chunk (full context) to LLM
```

```python
def parent_child_chunk(document: str) -> tuple[list[str], list[str]]:
    # Create large parent chunks
    parent_chunks = semantic_chunk(document, max_tokens=2000)

    child_chunks = []
    child_to_parent = {}

    for parent_idx, parent in enumerate(parent_chunks):
        # Create small child chunks from each parent
        children = fixed_size_chunk(parent, chunk_size=256, overlap=32)
        for child in children:
            child_idx = len(child_chunks)
            child_chunks.append(child)
            child_to_parent[child_idx] = parent_idx

    return parent_chunks, child_chunks, child_to_parent
```

#### 5. Sliding Window with Overlap

```
Window size: 512 tokens, Stride: 384 tokens (overlap = 128)

Position:  0        384       768      1152      1536
           |---------|---------|---------|---------|
Chunk 1:   [========512========]
Chunk 2:            [========512========]
Chunk 3:                      [========512========]
Chunk 4:                                [========512========]

Overlap ensures no information falls between chunk boundaries.
```

#### Chunking Strategy Comparison

```
+-------------------+------------+----------+-----------+------------------+
| Strategy          | Retrieval  | Context  | Implement | Best For         |
|                   | Precision  | Quality  | Effort    |                  |
+-------------------+------------+----------+-----------+------------------+
| Fixed-size        | Low-Med    | Low      | Trivial   | Quick prototype  |
| Semantic          | Medium     | Medium   | Low       | General docs     |
| Recursive split   | Medium     | Medium   | Low       | Mixed content    |
| Parent-child      | High       | High     | Medium    | Production RAG   |
| Sliding window    | Med-High   | Medium   | Low       | Dense technical  |
| Agentic (LLM)    | Highest    | Highest  | High      | High-value docs  |
+-------------------+------------+----------+-----------+------------------+
```

**Recommendation for production:** Parent-child chunking with semantic boundaries gives the
best balance of retrieval precision and context quality.

### Metadata Extraction and Enrichment

```python
def enrich_chunk(chunk: str, document_metadata: dict, chunk_idx: int) -> dict:
    return {
        "chunk_id": generate_uuid(),
        "document_id": document_metadata["document_id"],
        "text": chunk,
        "chunk_index": chunk_idx,

        # Document-level metadata
        "source": document_metadata["source"],
        "title": document_metadata["title"],
        "author": document_metadata["author"],
        "created_at": document_metadata["created_at"],
        "category": document_metadata["category"],

        # Chunk-level metadata (auto-extracted)
        "section_header": extract_nearest_header(chunk),
        "token_count": count_tokens(chunk),
        "has_code": contains_code_block(chunk),
        "has_table": contains_table(chunk),
        "language": detect_language(chunk),

        # For filtering in retrieval
        "department": document_metadata.get("department"),
        "access_level": document_metadata.get("access_level", "public"),
    }
```

### Ingestion Pipeline Architecture

```html preview title="Ingestion Pipeline Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ingestion Pipeline Architecture</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Ingestion Pipeline Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 988" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="13-rag-llm-serving-1-1-title 13-rag-llm-serving-1-1-desc">
        <title id="13-rag-llm-serving-1-1-title">Ingestion Pipeline Architecture</title>
        <desc id="13-rag-llm-serving-1-1-desc">Architecture diagram for Ingestion Pipeline Architecture illustrating relationships across Upload API, Message Queue (SQS / Kafka), Worker Pool (Auto-scaled), Parser Service and 4 related components.</desc>
        <defs>
          <pattern id="13-rag-llm-serving-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="13-rag-llm-serving-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="13-rag-llm-serving-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="13-rag-llm-serving-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="13-rag-llm-serving-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#13-rag-llm-serving-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,112 V 132 H 484 V 176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 476,244 V 258 Q 476,264 482,264 H 482 Q 488,264 488,270 V 308" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 472,376 V 388 Q 472,396 480,396 H 484 Q 492,396 492,404 V 440" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 468,504 V 518 Q 468,524 474,524 H 474 Q 480,524 480,530 V 568" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 480,632 V 696" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#13-rag-llm-serving-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 457,760 V 772 Q 457,780 449,780 H 394 Q 386,780 386,788 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 503,760 V 788 Q 503,796 511,796 H 600 Q 608,796 608,804 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-1-1-arrow)"/>
        <path data-motion-item data-step="6" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,632 V 696"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Upload API">
          <rect class="dd-mask" x="404" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Upload API</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Message Queue">
          <rect class="dd-mask" x="404" y="176" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="176" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="182" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="430" y="191" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Message Queue</text>
          <text class="dd-txt-muted" x="480" y="231" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(SQS / Kafka)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Worker Pool">
          <rect class="dd-mask" x="404" y="308" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="308" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="314" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="428" y="323" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="480" y="345" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Worker Pool</text>
          <text class="dd-txt-muted" x="480" y="363" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Auto-scaled)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Parser Service">
          <rect class="dd-mask" x="404" y="440" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="440" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="446" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="455" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="483" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Parser Service</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Chunker Service">
          <rect class="dd-mask" x="404" y="568" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="568" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="574" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="583" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="611" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Chunker Service</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Embedder Service">
          <rect class="dd-mask" x="404" y="696" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="696" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="702" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="428" y="711" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="739" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Embedder Service</text>
          <text class="dd-wm-accent" x="548" y="754" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Chunk Store (PostgreSQL), Vector DB">
          <rect class="dd-mask" x="280" y="840" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="280" y="840" width="212" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="288" y="846" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="302" y="855" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="386" y="883" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Chunk Store (PostgreSQL)</text>
          <rect class="dd-mask" x="532" y="840" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="532" y="840" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="540" y="846" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="554" y="855" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="608" y="883" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vector DB</text>
        </g>
        <line class="dd-rule" x1="40" y1="936" x2="920" y2="936" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="952" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="964" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="972" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="964" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="972" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="964" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="972" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

## 4. Embedding & Vector Storage

### Embedding Models Comparison

```
+--------------------+------+--------+----------+---------+------------------+
| Model              | Dims | MTEB   | Speed    | Cost    | Notes            |
|                    |      | Score  |          |         |                  |
+--------------------+------+--------+----------+---------+------------------+
| OpenAI text-       | 1536 | 61.0   | Fast     | $0.0001 | Most popular,    |
| embedding-3-small  |      |        | (API)    | /1K tok | good baseline    |
+--------------------+------+--------+----------+---------+------------------+
| OpenAI text-       | 3072 | 64.6   | Fast     | $0.00013| Higher quality,  |
| embedding-3-large  |      |        | (API)    | /1K tok | supports MRL     |
+--------------------+------+--------+----------+---------+------------------+
| Cohere embed-v3    | 1024 | 64.5   | Fast     | $0.0001 | Good multilingual|
|                    |      |        | (API)    | /1K tok | support          |
+--------------------+------+--------+----------+---------+------------------+
| Voyage-3           | 1024 | 67.1   | Fast     | $0.00006| Code + text,     |
|                    |      |        | (API)    | /1K tok | cost-effective   |
+--------------------+------+--------+----------+---------+------------------+
| BGE-large-en-v1.5  | 1024 | 64.2   | Medium   | Free    | Open-source,     |
| (BAAI)             |      |        | (GPU)    | (GPU$)  | self-hosted      |
+--------------------+------+--------+----------+---------+------------------+
| GTE-Qwen2-7B       | 3584 | 70.2   | Slow     | Free    | SOTA open-source |
| (Alibaba)          |      |        | (GPU)    | (GPU$)  | needs big GPU    |
+--------------------+------+--------+----------+---------+------------------+
| NV-Embed-v2        | 4096 | 72.3   | Slow     | Free    | NVIDIA, top MTEB |
| (NVIDIA)           |      |        | (GPU)    | (GPU$)  | as of late 2024  |
+--------------------+------+--------+----------+---------+------------------+
| all-MiniLM-L6-v2   | 384  | 56.3   | Fastest  | Free    | Lightweight,     |
| (sentence-transf.) |      |        | (CPU OK) | (CPU$)  | good for MVP     |
+--------------------+------+--------+----------+---------+------------------+
```

### Embedding Dimensions Trade-offs

```
Dimension       384         768        1024        1536        3072+
                 |           |           |           |           |
Quality     Low-Med     Medium      Med-High      High      Highest
Storage     1.5 KB      3.0 KB      4.0 KB       6.1 KB     12.3 KB
Search      Fastest     Fast        Medium        Slower     Slowest
Speed
RAM for     ~36 GB      ~72 GB      ~96 GB       ~144 GB    ~288 GB+
100M vecs
                 |           |           |           |           |
Best for    Prototype   Balanced    Production    Enterprise  Research
            Low-cost    General     High-quality  Max-quality Benchmarks
```

**Matryoshka Representation Learning (MRL):** Modern models like OpenAI text-embedding-3
support truncating embeddings to fewer dimensions (e.g., 1536 -> 512) with graceful quality
degradation. This enables a "try small first, upgrade if needed" approach.

### Vector Database Options

```
+-------------+-----------+--------+--------+-----------+--------------------+
| Database    | Type      | Scale  | Cost   | Filtering | Key Feature        |
+-------------+-----------+--------+--------+-----------+--------------------+
| Pinecone    | Managed   | 1B+    | $$     | Good      | Serverless option, |
|             | Cloud     |        |        |           | easy to start      |
+-------------+-----------+--------+--------+-----------+--------------------+
| Weaviate    | Managed / | 1B+    | $-$$   | Excellent | Multi-modal,       |
|             | Self-host |        |        |           | GraphQL API        |
+-------------+-----------+--------+--------+-----------+--------------------+
| Qdrant      | Managed / | 1B+    | $-$$   | Excellent | Rust-based, fast   |
|             | Self-host |        |        |           | filtering + search |
+-------------+-----------+--------+--------+-----------+--------------------+
| Milvus      | Self-host | 10B+   | $      | Good      | Highest scale,     |
| (Zilliz)    | / Managed |        |        |           | GPU-accelerated    |
+-------------+-----------+--------+--------+-----------+--------------------+
| pgvector    | Extension | 10M    | $      | Excellent | Postgres native,   |
|             | (Postgres)|        |        | (SQL!)    | simple ops         |
+-------------+-----------+--------+--------+-----------+--------------------+
| ChromaDB    | Embedded  | 1M     | Free   | Basic     | Local dev,         |
|             |           |        |        |           | prototyping        |
+-------------+-----------+--------+--------+-----------+--------------------+
| FAISS       | Library   | 1B+    | Free   | None      | Facebook, fastest  |
|             | (in-mem)  |        | (RAM$) | (manual)  | pure vector search |
+-------------+-----------+--------+--------+-----------+--------------------+
| Elasticsearch| Self-host| 1B+   | $-$$   | Excellent | Existing infra,    |
| (kNN)       | / Managed |       |        | (full BM25)| hybrid search     |
+-------------+-----------+--------+--------+-----------+--------------------+
```

**Decision guide:**

- **Startup/Prototype**: pgvector (if < 10M vectors) or ChromaDB (local dev)
- **Production (managed)**: Pinecone or Qdrant Cloud
- **Production (self-hosted, max control)**: Qdrant or Milvus
- **Already using Postgres**: pgvector with proper indexing
- **Need hybrid search**: Elasticsearch or Weaviate

### Indexing Algorithms

#### HNSW (Hierarchical Navigable Small World)

The most popular indexing algorithm for vector search. Builds a multi-layer graph
where higher layers have fewer, more spread-out nodes for fast navigation, and
lower layers are denser for precise search.

```
Layer 3 (sparse):     A ---- D
                      |
Layer 2 (medium):     A --- B ---- D --- F
                      |     |      |
Layer 1 (dense):      A - B - C - D - E - F - G - H
                      |   |   |   |   |   |   |   |
Layer 0 (all nodes):  A-B-C-D-E-F-G-H-I-J-K-L-M-N-O-P

Search: Start at top layer, greedily navigate to nearest node,
        drop to next layer, repeat until Layer 0.

Parameters:
  M  = max connections per node (16-64, higher = better recall, more RAM)
  ef = beam width during search (50-200, higher = better recall, slower)
```

```
+--------+------------+---------+----------+-----------+
| Algo   | Build Time | Query   | Memory   | Recall    |
+--------+------------+---------+----------+-----------+
| HNSW   | Slow       | Fastest | Highest  | ~99%      |
| IVF    | Medium     | Fast    | Medium   | ~95%      |
| PQ     | Medium     | Fast    | Lowest   | ~90%      |
| IVF+PQ | Medium     | Fast    | Low      | ~93%      |
| Flat   | None       | Slowest | Baseline | 100%      |
+--------+------------+---------+----------+-----------+
```

#### IVF (Inverted File Index)

Partitions the vector space into clusters. At query time, only search the nearest clusters.

```
Vector Space partitioned into K clusters:

  Cluster 1: [v1, v5, v12, v23, ...]
  Cluster 2: [v2, v8, v15, v31, ...]
  Cluster 3: [v3, v6, v19, v28, ...]
  ...
  Cluster K: [v4, v11, v22, v30, ...]

Query: embed(query) -> find nearest nprobe clusters -> search within them
  nprobe = 1:  fast but may miss relevant results
  nprobe = 10: slower but higher recall
```

#### Product Quantization (PQ)

Compresses vectors to reduce memory. Splits each vector into sub-vectors,
quantizes each sub-vector to nearest centroid from a codebook.

```
Original vector (1536 dims, 6144 bytes):
[0.12, 0.45, 0.78, ..., 0.33, 0.91, 0.56]

Split into 192 sub-vectors of 8 dims each:
[0.12,0.45,...] [0.78,0.21,...] ... [0.33,0.91,...]

Quantize each to nearest centroid (256 centroids = 1 byte each):
[42] [187] [5] ... [201]

Compressed: 192 bytes (32x compression!)
```

### Hybrid Search: Dense + Sparse

Combine semantic vector search with traditional keyword search (BM25) for
best-of-both-worlds retrieval.

```
User Query: "How does the TCP three-way handshake work?"

Dense Search (semantic):                 Sparse Search (BM25 keyword):
  1. [0.92] TCP connection setup guide     1. [8.5] TCP three-way handshake RFC
  2. [0.89] Network handshake protocols    2. [7.2] SYN SYN-ACK ACK explained
  3. [0.85] HTTP connection lifecycle      3. [6.8] TCP handshake timeout config
  4. [0.82] WebSocket handshake            4. [5.1] Handshake protocol overview

Reciprocal Rank Fusion (RRF):
  score(doc) = sum( 1 / (k + rank_dense) + 1 / (k + rank_sparse) )
  k = 60 (constant to reduce impact of outlier ranks)

Final fused ranking:
  1. TCP three-way handshake RFC        (strong keyword + good semantic)
  2. TCP connection setup guide         (strong semantic + decent keyword)
  3. Network handshake protocols        (good semantic)
  4. SYN SYN-ACK ACK explained          (good keyword)
```

```python
def hybrid_search(query: str, top_k: int = 10, alpha: float = 0.7) -> list[dict]:
    """
    alpha controls dense vs sparse weighting.
    alpha=1.0 = pure dense, alpha=0.0 = pure sparse
    """
    query_embedding = embed(query)

    # Dense retrieval
    dense_results = vector_db.search(query_embedding, top_k=top_k * 2)

    # Sparse retrieval (BM25)
    sparse_results = bm25_index.search(query, top_k=top_k * 2)

    # Reciprocal Rank Fusion
    scores = {}
    k = 60
    for rank, doc in enumerate(dense_results):
        scores[doc.id] = scores.get(doc.id, 0) + alpha * (1 / (k + rank + 1))
    for rank, doc in enumerate(sparse_results):
        scores[doc.id] = scores.get(doc.id, 0) + (1 - alpha) * (1 / (k + rank + 1))

    # Sort by fused score
    ranked = sorted(scores.items(), key=lambda x: x[1], reverse=True)
    return [fetch_document(doc_id) for doc_id, _ in ranked[:top_k]]
```

---

## 5. Retrieval & Reranking

### Similarity Metrics

```
+------------------+-------------------+----------------------------+----------+
| Metric           | Formula           | Properties                 | Use When |
+------------------+-------------------+----------------------------+----------+
| Cosine           | A.B / (|A|*|B|)   | Magnitude-invariant,       | Default  |
| Similarity       |                   | range [-1, 1]              | choice   |
+------------------+-------------------+----------------------------+----------+
| Dot Product      | A.B               | Magnitude-sensitive,       | Normalized|
|                  |                   | unbounded                  | vectors  |
+------------------+-------------------+----------------------------+----------+
| Euclidean (L2)   | sqrt(sum((a-b)^2))| Distance (lower = closer), | When     |
|                  |                   | unbounded                  | magnitude|
|                  |                   |                            | matters  |
+------------------+-------------------+----------------------------+----------+
```

Most embedding models are trained with cosine similarity. Use cosine unless
the model documentation specifies otherwise.

### Reranking with Cross-Encoder Models

Bi-encoder (embedding model) is fast but imprecise. Cross-encoder is slow but
highly accurate. Use a two-stage pipeline:

```
Stage 1: Bi-Encoder (fast, retrieve top-100)

  Query  ---> [Encoder] ---> query_vec  ---|
                                           |--> cosine similarity
  Doc_i  ---> [Encoder] ---> doc_vec_i ----|

  Speed: ~1ms per 1M documents (with index)
  Quality: Good but not great

Stage 2: Cross-Encoder (slow, rerank top-100 to top-10)

  (Query, Doc_i) ---> [Cross-Encoder] ---> relevance_score_i

  Speed: ~50ms per (query, doc) pair
  Quality: Excellent (sees query+doc together)

Pipeline:
  Bi-Encoder: 10M docs -> Top 100
  Cross-Encoder: Top 100 -> Top 10 (reranked)
  Total added latency: ~100 * 50ms / batch = ~200ms (batched on GPU)
```

**Popular reranker models:**

- Cohere Rerank v3 (API, best quality)
- BGE-Reranker-v2-m3 (open-source, multilingual)
- cross-encoder/ms-marco-MiniLM-L-12-v2 (lightweight, fast)

```python
def retrieve_and_rerank(query: str, top_k: int = 5) -> list[Chunk]:
    # Stage 1: Fast retrieval
    query_embedding = embed_model.encode(query)
    candidates = vector_db.search(query_embedding, top_k=100)

    # Stage 2: Precise reranking
    pairs = [(query, chunk.text) for chunk in candidates]
    rerank_scores = cross_encoder.predict(pairs)

    # Combine and sort
    scored_chunks = list(zip(candidates, rerank_scores))
    scored_chunks.sort(key=lambda x: x[1], reverse=True)

    return [chunk for chunk, score in scored_chunks[:top_k]]
```

### Query Transformation Techniques

#### HyDE (Hypothetical Document Embeddings)

Instead of embedding the query directly, ask the LLM to generate a hypothetical
answer, then embed THAT to find similar real documents.

```
User Query: "What causes aurora borealis?"

Step 1: LLM generates hypothetical answer:
  "The aurora borealis is caused by charged particles from the sun
   interacting with Earth's magnetosphere. Solar wind carries electrons
   and protons that collide with atmospheric gases..."

Step 2: Embed the hypothetical answer (not the original query)

Step 3: Search vector DB with hypothetical embedding
  -> Finds documents about solar wind, magnetosphere, atmospheric science

Why it works: The hypothetical answer is in the same "language" as the
stored documents, leading to better semantic matches than the question form.
```

```python
def hyde_retrieval(query: str, top_k: int = 5) -> list[Chunk]:
    # Generate hypothetical document
    hypothesis = llm.generate(
        f"Write a detailed passage that would answer: {query}"
    )

    # Embed the hypothetical document
    hypo_embedding = embed_model.encode(hypothesis)

    # Search with hypothetical embedding
    return vector_db.search(hypo_embedding, top_k=top_k)
```

#### Multi-Query Retrieval

Generate multiple reformulations of the original query to improve recall.

```
Original: "How to optimize database queries?"

Generated variants:
  1. "Database query performance tuning techniques"
  2. "SQL optimization best practices"
  3. "How to make slow database queries faster"
  4. "Index strategies for query optimization"

Retrieve top-K for each variant, then deduplicate and union results.
```

#### Step-Back Prompting

For specific questions, first ask a more general question to retrieve broader context.

```
Original: "What was the GDP of France in Q3 2024?"

Step-back: "What are the economic indicators of France in 2024?"

Retrieves broader economic context, which likely contains the specific answer.
```

### Retrieval Pipeline

```html preview title="Retrieval Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Retrieval Pipeline</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Retrieval Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1424" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="13-rag-llm-serving-2-2-title 13-rag-llm-serving-2-2-desc">
        <title id="13-rag-llm-serving-2-2-title">Retrieval Pipeline</title>
        <desc id="13-rag-llm-serving-2-2-desc">Architecture diagram for Retrieval Pipeline illustrating relationships across Query, Query Router (Simple vs Complex vs Multi-hop), Direct Embed, Query Rewriter (multi-query) and 8 related components.</desc>
        <defs>
          <pattern id="13-rag-llm-serving-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="13-rag-llm-serving-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="13-rag-llm-serving-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="13-rag-llm-serving-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="13-rag-llm-serving-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#13-rag-llm-serving-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 449,112 V 124 Q 449,132 441,132 H 364 Q 356,132 356,140 V 200" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#13-rag-llm-serving-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 309,268 V 288 Q 309,296 301,296 H 288 Q 280,296 280,304 V 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 360,268 V 304 Q 360,312 368,312 H 464 Q 472,312 472,320 V 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 411,268 V 320 Q 411,328 419,328 H 466 a 6,6 0 0,1 12,0 H 656 Q 664,328 664,336 V 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 284,452 V 468 Q 284,476 292,476 H 433 Q 441,476 441,484 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 468,456 V 488 Q 468,492 472,492 H 472 Q 476,492 476,496 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 668,456 V 500 Q 668,508 660,508 H 519 Q 511,508 511,516 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,616 V 628 Q 480,636 472,636 H 470 Q 462,636 462,644 V 680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 495,112 V 140 Q 495,148 503,148 H 590 Q 598,148 598,156 V 192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 458,748 V 762 Q 458,768 452,768 H 451 Q 445,768 445,774 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 602,276 V 336 Q 602,344 610,344 H 658 a 6,6 0 0,1 12,0 H 752 Q 760,344 760,352 V 776 Q 760,784 752,784 H 515 Q 507,784 507,792 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 465,928 V 940 Q 465,948 473,948 H 476 Q 484,948 484,956 V 992" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,1060 V 1080 H 470 V 1124" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 470,1208 V 1228 H 472 V 1272" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-2-2-arrow)"/>
        <path data-motion-item data-step="1" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 449,112 V 124 Q 449,132 441,132 H 364 Q 356,132 356,140 V 200"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Query, Query Router, BM25 Keyword Search">
          <rect class="dd-mask" x="396" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query</text>
          <rect class="dd-mask" x="248" y="200" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="248" y="200" width="216" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="256" y="206" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="272" y="215" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="356" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query Router</text>
          <text class="dd-txt-muted" x="356" y="255" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Simple vs Complex vs Multi-hop)</text>
          <text class="dd-wm-accent" x="456" y="262" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="504" y="192" width="188" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="192" width="188" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="512" y="198" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="526" y="207" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="598" y="231" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">BM25 Keyword Search</text>
          <text class="dd-txt-muted" x="598" y="249" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(sparse retrieval for exact</text>
          <text class="dd-txt-muted" x="598" y="262" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">matches)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Direct Embed, Query Rewriter, HyDE Generator">
          <rect class="dd-mask" x="204" y="388" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="204" y="388" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="212" y="394" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="226" y="403" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="280" y="431" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Direct Embed</text>
          <rect class="dd-mask" x="396" y="388" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="388" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="394" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="403" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="425" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query Rewriter</text>
          <text class="dd-txt-muted" x="472" y="443" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(multi-query)</text>
          <rect class="dd-mask" x="588" y="388" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="588" y="388" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="596" y="394" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="610" y="403" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="664" y="425" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HyDE Generator</text>
          <text class="dd-txt-muted" x="664" y="443" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(hypothetical doc)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Embedding Model">
          <rect class="dd-mask" x="396" y="552" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="552" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="558" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="567" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="472" y="595" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Embedding Model</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Vector Database Search">
          <rect class="dd-mask" x="356" y="680" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="356" y="680" width="228" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="364" y="686" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="378" y="695" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="470" y="717" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vector Database Search</text>
          <text class="dd-txt-muted" x="470" y="735" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(ANN search with metadata filters)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Reciprocal Rank Fusion (RRF)">
          <rect class="dd-mask" x="372" y="828" width="196" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="828" width="196" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="834" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="470" y="867" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reciprocal Rank Fusion</text>
          <text class="dd-txt-ink" x="470" y="882" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(RRF)</text>
          <text class="dd-txt-muted" x="470" y="900" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(merge dense + sparse -&gt; Top</text>
          <text class="dd-txt-muted" x="470" y="913" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">50-100)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Cross-Encoder Reranker">
          <rect class="dd-mask" x="372" y="992" width="200" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="992" width="200" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="998" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="1007" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="1029" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cross-Encoder Reranker</text>
          <text class="dd-txt-muted" x="472" y="1047" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(precise scoring -&gt; Top 5-10)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Post-Processing">
          <rect class="dd-mask" x="364" y="1124" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="1124" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="1130" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="1139" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="470" y="1163" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Post-Processing</text>
          <text class="dd-txt-muted" x="470" y="1181" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Deduplication · - Diversity &amp;</text>
          <text class="dd-txt-muted" x="470" y="1194" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Metadata filter</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Retrieved Chunks ready for Context Assembly">
          <rect class="dd-mask" x="360" y="1272" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="1272" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="368" y="1278" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="382" y="1287" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="1310" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Retrieved Chunks ready for</text>
          <text class="dd-txt-ink" x="472" y="1325" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Context Assembly</text>
        </g>
        <line class="dd-rule" x1="40" y1="1372" x2="920" y2="1372" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1388" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1400" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1408" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1400" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1408" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1400" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1408" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

## 6. Context Assembly & Prompt Engineering

### Context Window Management

Modern LLMs have varying context windows. You must fit: system prompt + retrieved
chunks + conversation history + user query within the limit.

```
Model Context Budgets:
+-------------------+----------+--------------------------------------+
| Model             | Context  | Practical Budget                     |
+-------------------+----------+--------------------------------------+
| GPT-4o            | 128K     | System: 2K, Context: 80K,           |
|                   |          | History: 20K, Query: 1K, Output: 16K|
+-------------------+----------+--------------------------------------+
| Claude 3.5 Sonnet | 200K     | System: 2K, Context: 120K,          |
|                   |          | History: 40K, Query: 1K, Output: 8K |
+-------------------+----------+--------------------------------------+
| Llama 3.1 70B     | 128K     | System: 2K, Context: 60K,           |
|                   |          | History: 20K, Query: 1K, Output: 4K |
+-------------------+----------+--------------------------------------+
| Mistral Large     | 128K     | System: 2K, Context: 60K,           |
|                   |          | History: 20K, Query: 1K, Output: 4K |
+-------------------+----------+--------------------------------------+

Note: Using full context window degrades quality. Stay under 60-70% for best results.
```

### Prompt Template Design

```python
SYSTEM_PROMPT = """You are a helpful assistant that answers questions based on
the provided context. Follow these rules strictly:

1. ONLY use information from the provided context to answer
2. If the context does not contain enough information, say "I don't have enough
   information to answer that question based on the available documents."
3. Cite your sources using [Source: document_title, page X] format
4. Be concise but thorough
5. If information from multiple sources conflicts, acknowledge the discrepancy"""

def build_prompt(query: str, chunks: list[Chunk], history: list[Message]) -> str:
    # Format retrieved context
    context_parts = []
    for i, chunk in enumerate(chunks):
        context_parts.append(
            f"[Document {i+1}: {chunk.metadata['title']}]\n{chunk.text}\n"
        )
    context_str = "\n---\n".join(context_parts)

    # Format conversation history
    history_str = ""
    for msg in history[-10:]:  # Last 10 turns
        history_str += f"{msg.role}: {msg.content}\n"

    # Assemble final prompt
    return f"""{SYSTEM_PROMPT}

## Retrieved Context
{context_str}

## Conversation History
{history_str}

## Current Question
{query}

Please answer based on the context provided above. Cite sources."""
```

### Lost-in-the-Middle Problem

Research shows LLMs pay more attention to information at the beginning and end of
the context, often ignoring the middle. Mitigation strategies:

```
Naive ordering (poor):
  [Chunk 1 (most relevant)]
  [Chunk 2]
  [Chunk 3]          <-- LLM may ignore these
  [Chunk 4]          <-- LLM may ignore these
  [Chunk 5 (least relevant)]

Better: Interleaved ordering
  [Chunk 1 (most relevant)]    -- Beginning (high attention)
  [Chunk 3]
  [Chunk 5 (least relevant)]   -- Middle (low attention, OK for least relevant)
  [Chunk 4]
  [Chunk 2 (2nd most relevant)] -- End (high attention)

Best: Reduce to fewer, highly relevant chunks
  [Chunk 1] [Chunk 2] [Chunk 3]  -- Only include truly relevant chunks

  Fewer chunks = less middle = less information loss
```

### Citation and Source Tracking

```python
def generate_with_citations(query: str, chunks: list[Chunk]) -> dict:
    # Number each source in the prompt
    prompt = build_prompt_with_numbered_sources(query, chunks)

    response = llm.generate(prompt)

    # Extract citation references from response
    citations = extract_citations(response.text)  # e.g., [1], [2], [3]

    # Map citations to source documents
    source_map = {}
    for citation_num in citations:
        chunk = chunks[citation_num - 1]
        source_map[citation_num] = {
            "document_id": chunk.metadata["document_id"],
            "title": chunk.metadata["title"],
            "page": chunk.metadata.get("page"),
            "text_excerpt": chunk.text[:200],
            "url": chunk.metadata.get("url"),
        }

    return {
        "answer": response.text,
        "citations": source_map,
        "chunks_used": len(chunks),
        "model": response.model,
        "tokens_used": response.usage,
    }
```

---

## 7. LLM Serving Infrastructure

### Model Serving Options

```
+------------------+---------+--------+----------+----------+----------------+
| Platform         | Latency | Cost   | Privacy  | Custom.  | Best For       |
+------------------+---------+--------+----------+----------+----------------+
| OpenAI API       | Low     | Medium | Low      | Low      | Quick start,   |
| (GPT-4o/4o-mini) |         |        | (data    |          | general use    |
|                  |         |        |  shared) |          |                |
+------------------+---------+--------+----------+----------+----------------+
| Anthropic API    | Low     | Medium | Medium   | Low      | Complex reason,|
| (Claude 3.5/4)   |         |        |          |          | long context   |
+------------------+---------+--------+----------+----------+----------------+
| Google Vertex AI | Low     | Medium | Medium   | Medium   | GCP ecosystem, |
| (Gemini 2)       |         |        |          |          | multi-modal    |
+------------------+---------+--------+----------+----------+----------------+
| vLLM             | Medium  | Low    | Full     | Full     | Self-hosted    |
| (self-hosted)    |         | (GPU$) |          |          | production     |
+------------------+---------+--------+----------+----------+----------------+
| TGI (HuggingFace)| Medium  | Low    | Full     | Full     | HF models,     |
| (self-hosted)    |         | (GPU$) |          |          | easy setup     |
+------------------+---------+--------+----------+----------+----------------+
| TensorRT-LLM    | Lowest  | Low    | Full     | Full     | Max throughput |
| (NVIDIA)         |         | (GPU$) |          |          | NVIDIA GPUs    |
+------------------+---------+--------+----------+----------+----------------+
| Ollama           | Medium  | Free   | Full     | Limited  | Local dev,     |
| (local)          |         |        |          |          | prototyping    |
+------------------+---------+--------+----------+----------+----------------+
| Together.ai /    | Low     | Low-   | Medium   | Medium   | Open model     |
| Fireworks /      |         | Med    |          |          | APIs without   |
| Groq             |         |        |          |          | managing GPUs  |
+------------------+---------+--------+----------+----------+----------------+
```

### Inference Optimization Techniques

#### KV Cache

During autoregressive generation, each new token needs attention over all previous
tokens. The KV cache stores the Key and Value matrices so they do not need to be
recomputed for every new token.

```
Without KV Cache (naive):
  Token 1: Compute K,V for [token1]               -> output token2
  Token 2: Compute K,V for [token1, token2]        -> output token3
  Token 3: Compute K,V for [token1, token2, token3] -> output token4
  ... (quadratic in sequence length!)

With KV Cache:
  Token 1: Compute K1,V1, cache them               -> output token2
  Token 2: Compute K2,V2, cache them, attend to K1V1+K2V2  -> output token3
  Token 3: Compute K3,V3, cache them, attend to all cached  -> output token4
  ... (linear in sequence length!)

Memory cost (Grouped-Query Attention, GQA):
  KV bytes = 2 (K+V) * num_layers * num_kv_heads * head_dim * seq_len * 2 bytes (FP16)
  For Llama 3 70B (80 layers, 8 KV heads, head_dim=128) at 4K context:
    2 * 80 * 8 * 128 * 4096 * 2 = 1,342,177,280 B ≈ 1.25 GB per request
    (8x smaller than naive 64-head MHA, which would take ~10 GB per request)
```

#### Continuous Batching

Traditional batching waits for all requests in a batch to complete. Continuous
batching dynamically adds/removes requests as they finish.

```
Traditional Batching:
  Req A: [============]            (12 tokens)
  Req B: [=====================]   (21 tokens)
  Req C: [========]                (8 tokens)

  Req C finishes at token 8, but GPU waits for Req B (21 tokens)
  GPU utilization: ~65%

Continuous Batching:
  Req A: [============]
  Req B: [=====================]
  Req C: [========]
  Req D:           [===========]    (starts when C finishes)
  Req E:             [=========]    (starts when A finishes)

  GPU utilization: ~95%
```

#### Speculative Decoding

Use a small "draft" model to generate several candidate tokens quickly, then
verify them in parallel with the large model.

```
Draft Model (1B params, fast):
  Generates: "The capital of France is Paris, which is"
             token1 token2 token3 token4 token5 token6 token7

Large Model (70B params, slow but accurate):
  Verifies all 7 tokens in ONE forward pass
  Accepts: "The capital of France is Paris" (5 tokens accepted)
  Rejects: ", which is" (diverges at token 6)

  Result: 5 tokens generated in ~1 forward pass of large model
  Speedup: ~3-4x for well-matched draft/target pairs
```

#### Quantization

Reduce model precision to save memory and increase speed.

```
+----------+--------+-----------+----------+----------------------------+
| Method   | Bits   | Model Size| Quality  | Notes                      |
|          |        | Reduction | Loss     |                            |
+----------+--------+-----------+----------+----------------------------+
| FP16     | 16-bit | 2x vs FP32| None    | Standard for inference     |
| INT8     | 8-bit  | 2x vs FP16| Minimal | Good balance               |
| INT4     | 4-bit  | 4x vs FP16| Small   | Most popular for serving   |
| GPTQ     | 4-bit  | 4x vs FP16| Small   | One-shot, good for GPU     |
| AWQ      | 4-bit  | 4x vs FP16| Smallest| Activation-aware, better   |
| GGUF     | 2-6bit | Varies    | Varies  | CPU-friendly (llama.cpp)   |
+----------+--------+-----------+----------+----------------------------+

Llama 70B memory requirements:
  FP16:  ~140 GB (2x A100 80GB)
  INT8:  ~70 GB  (1x A100 80GB)
  INT4:  ~35 GB  (1x A100 40GB or 1x A6000)
```

#### Flash Attention

Optimized attention mechanism that reduces memory from O(n^2) to O(n) by
tiling the computation and avoiding materializing the full attention matrix.

```
Standard Attention:
  Compute S = Q * K^T  (n x n matrix, stored in HBM)  -- O(n^2) memory
  Compute P = softmax(S)
  Compute O = P * V

Flash Attention:
  Process Q, K, V in tiles/blocks
  Never materialize full n x n matrix
  Keep running statistics for softmax in SRAM
  Result: Same output, O(n) memory, 2-4x faster
```

### Streaming Responses (Server-Sent Events)

```python
# Server-side (FastAPI)
from fastapi import FastAPI
from fastapi.responses import StreamingResponse

app = FastAPI()

async def stream_rag_response(query: str):
    # Retrieve context (non-streaming)
    chunks = await retrieve_and_rerank(query)
    prompt = build_prompt(query, chunks)

    # Stream LLM response token by token
    async for token in llm.stream(prompt):
        yield f"data: {json.dumps({'token': token})}\n\n"

    # Send citations at the end
    citations = build_citations(chunks)
    yield f"data: {json.dumps({'citations': citations})}\n\n"
    yield "data: [DONE]\n\n"

@app.get("/api/chat")
async def chat(query: str):
    return StreamingResponse(
        stream_rag_response(query),
        media_type="text/event-stream"
    )
```

```javascript
// Client-side (JavaScript)
const eventSource = new EventSource(
  `/api/chat?query=${encodeURIComponent(query)}`
);

eventSource.onmessage = (event) => {
  if (event.data === '[DONE]') {
    eventSource.close();
    return;
  }
  const data = JSON.parse(event.data);
  if (data.token) {
    appendToResponse(data.token);
  }
  if (data.citations) {
    renderCitations(data.citations);
  }
};
```

### GPU Provisioning and Auto-Scaling

```
Sizing for Llama 3.1 70B (AWQ INT4 on A100 80GB):

Single A100 80GB capacity & throughput:
  - Model weights (INT4): ~35 GB; remaining ~37 GB (at 0.9 util) holds ~24 KV-cache slots (4K ctx @ 1.25 GB each)
  - Aggregate decode throughput with vLLM PagedAttention + continuous batching: ~400 tokens/sec/GPU
  - Average response: 500 output tokens -> ~0.80 QPS per GPU

Replica sizing (1.2 QPS avg, 10 QPS peak):
  - Baseline / HA floor (1.2 QPS avg): 4 A100 GPUs (~3.2 QPS capacity) -> 4 * $2/hr = ~$5,760/month
  - Peak burst (10 QPS): 10 / 0.80 = 12.5 -> 16 GPUs (at ~78% utilization; HPA maxReplicas = 20)
  - If sustained 10 QPS 24/7: 16 * $2/hr = $32/hr = ~$23,040/month

Auto-scaling policy:
  Scale-up trigger:   p95 latency > 3s OR GPU utilization > 70%
  Scale-down trigger: GPU utilization < 30% for 5 minutes
  Min replicas: 4 (baseline 1.2 QPS + multi-AZ HA)
  Max replicas: 20 (handles >10 QPS peak with headroom)
  Scale increment: 4 GPUs at a time

Alternative with GPT-4o-mini API:
  10 QPS * 2000 tokens * $0.00015/1K = $0.003/sec = ~$7,776/month
  (Much simpler ops, but less control)
```

---

## 8. Data Model

### Relational Schema (PostgreSQL)

```sql
-- Documents table: stores original document metadata
CREATE TABLE documents (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           TEXT NOT NULL,
    source_url      TEXT,
    file_type       VARCHAR(20) NOT NULL,  -- 'pdf', 'html', 'markdown', 'docx'
    file_size_bytes BIGINT,
    page_count      INTEGER,
    word_count      INTEGER,
    author          TEXT,
    category        TEXT,
    department      TEXT,
    access_level    VARCHAR(20) DEFAULT 'public',
    ingestion_status VARCHAR(20) DEFAULT 'pending',  -- pending, processing, completed, failed
    error_message   TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    ingested_at     TIMESTAMPTZ
);

CREATE INDEX idx_documents_category ON documents(category);
CREATE INDEX idx_documents_status ON documents(ingestion_status);
CREATE INDEX idx_documents_created ON documents(created_at);

-- Chunks table: stores document chunks with embeddings (using pgvector)
CREATE TABLE chunks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id     UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    chunk_index     INTEGER NOT NULL,
    text            TEXT NOT NULL,
    token_count     INTEGER NOT NULL,
    embedding       vector(1536),  -- pgvector column

    -- Metadata for filtering
    section_header  TEXT,
    page_number     INTEGER,
    has_code        BOOLEAN DEFAULT FALSE,
    has_table       BOOLEAN DEFAULT FALSE,

    -- Parent-child chunking support
    parent_chunk_id UUID REFERENCES chunks(id),
    chunk_level     VARCHAR(10) DEFAULT 'leaf',  -- 'parent', 'leaf'

    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- HNSW index for vector search
CREATE INDEX idx_chunks_embedding ON chunks
    USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 200);

CREATE INDEX idx_chunks_document ON chunks(document_id);
CREATE INDEX idx_chunks_parent ON chunks(parent_chunk_id);

-- Conversations table: multi-turn chat sessions
CREATE TABLE conversations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL,
    title           TEXT,
    model_id        VARCHAR(100) NOT NULL,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_conversations_user ON conversations(user_id);

-- Messages table: individual messages within a conversation
CREATE TABLE messages (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    role            VARCHAR(20) NOT NULL,  -- 'user', 'assistant', 'system'
    content         TEXT NOT NULL,

    -- RAG metadata
    chunks_retrieved UUID[],           -- array of chunk IDs used
    retrieval_scores FLOAT[],          -- similarity scores
    model_id        VARCHAR(100),
    prompt_tokens   INTEGER,
    completion_tokens INTEGER,
    latency_ms      INTEGER,

    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_messages_conversation ON messages(conversation_id);

-- Feedback table: user ratings for answer quality
CREATE TABLE feedback (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id      UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL,
    rating          SMALLINT CHECK (rating IN (-1, 1)),  -- thumbs down/up
    feedback_text   TEXT,
    feedback_type   VARCHAR(50),  -- 'hallucination', 'irrelevant', 'helpful', 'wrong_source'
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_feedback_message ON feedback(message_id);
CREATE INDEX idx_feedback_rating ON feedback(rating);
```

### Vector DB Schema (for dedicated vector databases like Qdrant)

```json
{
  "collection_name": "document_chunks",
  "vectors": {
    "size": 1536,
    "distance": "Cosine"
  },
  "payload_schema": {
    "document_id": "keyword",
    "title": "text",
    "text": "text",
    "chunk_index": "integer",
    "section_header": "text",
    "category": "keyword",
    "department": "keyword",
    "access_level": "keyword",
    "created_at": "datetime",
    "has_code": "bool",
    "page_number": "integer",
    "parent_chunk_id": "keyword"
  },
  "optimizers_config": {
    "indexing_threshold": 20000
  },
  "hnsw_config": {
    "m": 16,
    "ef_construct": 200,
    "full_scan_threshold": 10000
  }
}
```

---

## 9. High-Level Architecture

### Full System Architecture

```html preview title="Full System Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Full System Architecture</title>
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
      max-width: 1136px;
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
    svg { display: block; width: 100%; min-width: 1136px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Full System Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1136 1492" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="13-rag-llm-serving-3-3-title 13-rag-llm-serving-3-3-desc">
        <title id="13-rag-llm-serving-3-3-title">Full System Architecture</title>
        <desc id="13-rag-llm-serving-3-3-desc">Architecture diagram for Full System Architecture illustrating relationships across Web App (React), API Clients, API Gateway (Auth, Rate Limit, Load Balance), Chat/Query API (Sync, Streaming) and 15 related components.</desc>
        <defs>
          <pattern id="13-rag-llm-serving-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="13-rag-llm-serving-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="13-rag-llm-serving-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="13-rag-llm-serving-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="13-rag-llm-serving-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#13-rag-llm-serving-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 464,112 V 124 Q 464,132 472,132 H 518 Q 526,132 526,140 V 192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 656,112 V 140 Q 656,148 648,148 H 602 Q 594,148 594,156 V 192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 530,260 V 272 Q 530,280 522,280 H 460 Q 452,280 452,288 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 598,260 V 288 Q 598,296 606,296 H 652 Q 660,296 660,304 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 456,408 V 421 Q 456,428 463,428 H 463 Q 470,428 470,435 V 488" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#13-rag-llm-serving-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 412,552 V 568 Q 412,576 404,576 H 276 Q 268,576 268,584 V 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 445,552 V 585 Q 445,592 452,592 H 453 Q 460,592 460,599 V 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 272,748 V 764 Q 272,772 264,772 H 125 Q 117,772 117,780 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 448,748 V 780 Q 448,788 440,788 H 171 Q 163,788 163,796 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 479,552 V 600 Q 479,608 487,608 H 644 Q 652,608 652,616 V 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 629,752 V 796 Q 629,804 621,804 H 340 Q 332,804 332,812 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 675,752 V 812 Q 675,820 667,820 H 554 Q 546,820 546,828 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 664,408 V 444 H 668 V 488" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 672,556 V 616 Q 672,624 680,624 H 840 Q 848,624 848,632 V 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 823,752 V 828 Q 823,836 815,836 H 768 Q 760,836 760,844 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 873,752 V 844 Q 873,852 881,852 H 956 Q 964,852 964,860 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 968,960 V 976 Q 968,984 960,984 H 566 Q 558,984 558,992 V 1028" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 512,552 V 632 Q 512,640 520,640 H 646 a 6,6 0 0,1 12,0 H 842 a 6,6 0 0,1 12,0 H 1064 Q 1072,640 1072,648 V 1108 Q 1072,1116 1064,1116 H 589 Q 581,1116 581,1124 V 1176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 562,1096 V 1124 Q 562,1132 554,1132 H 531 Q 523,1132 523,1140 V 1176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 568,1260 V 1273 Q 568,1280 561,1280 H 561 Q 554,1280 554,1287 V 1324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-3-3-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 456,408 V 421 Q 456,428 463,428 H 463 Q 470,428 470,435 V 488"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Web App (React), API Clients, API Gateway">
          <rect class="dd-mask" x="388" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="388" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="396" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="412" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="464" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Web App (React)</text>
          <rect class="dd-mask" x="580" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="580" y="48" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="588" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="604" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="656" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Clients</text>
          <rect class="dd-mask" x="452" y="192" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="452" y="192" width="216" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="460" y="198" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="476" y="207" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="560" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
          <text class="dd-txt-muted" x="560" y="247" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Auth, Rate Limit, Load Balance)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Chat/Query API, Document Upload API">
          <rect class="dd-mask" x="376" y="340" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="340" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="346" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="355" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="452" y="377" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Chat/Query API</text>
          <text class="dd-txt-muted" x="452" y="395" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Sync, Streaming)</text>
          <rect class="dd-mask" x="568" y="340" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="568" y="340" width="176" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="576" y="346" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="590" y="355" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="656" y="377" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Document Upload API</text>
          <text class="dd-txt-muted" x="656" y="395" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Async)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Orchestrator Service, Message Queue">
          <rect class="dd-mask" x="372" y="488" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="372" y="488" width="180" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="380" y="494" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="396" y="503" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="462" y="531" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Orchestrator Service</text>
          <text class="dd-wm-accent" x="544" y="546" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="592" y="488" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="592" y="488" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="600" y="494" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="618" y="503" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="668" y="525" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Message Queue</text>
          <text class="dd-txt-muted" x="668" y="543" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Kafka / SQS)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Embed Service, Reranker Service, LLM Gateway">
          <rect class="dd-mask" x="192" y="684" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="192" y="684" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="200" y="690" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="214" y="699" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="268" y="727" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Embed Service</text>
          <rect class="dd-mask" x="384" y="684" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="684" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="690" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="406" y="699" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="460" y="727" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reranker Service</text>
          <rect class="dd-mask" x="576" y="684" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="576" y="684" width="152" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="584" y="690" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="598" y="699" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="652" y="721" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LLM Gateway</text>
          <text class="dd-txt-muted" x="652" y="739" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Router + Fallback)</text>
          <rect class="dd-mask" x="768" y="684" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="768" y="684" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="776" y="690" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="792" y="699" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="848" y="721" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ingestion Workers</text>
          <text class="dd-txt-muted" x="848" y="739" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Auto-scaled)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Vector Database, OpenAI API, Self-hosted vLLM (GPU)">
          <rect class="dd-mask" x="64" y="896" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="64" y="896" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="72" y="902" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="86" y="911" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="140" y="933" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vector Database</text>
          <text class="dd-txt-muted" x="140" y="951" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Qdrant / Pinecone)</text>
          <rect class="dd-mask" x="256" y="896" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="256" y="896" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="264" y="902" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="278" y="911" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="332" y="939" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OpenAI API</text>
          <rect class="dd-mask" x="448" y="896" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="448" y="896" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="456" y="902" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="470" y="911" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="546" y="939" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Self-hosted vLLM (GPU)</text>
          <rect class="dd-mask" x="684" y="896" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="684" y="896" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="692" y="902" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="706" y="911" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="760" y="939" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Parser Service</text>
          <rect class="dd-mask" x="876" y="896" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="876" y="896" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="884" y="902" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="898" y="911" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="964" y="939" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Embedding Batch Svc</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Vector Database (write path)">
          <rect class="dd-mask" x="460" y="1028" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="460" y="1028" width="196" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="468" y="1034" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="482" y="1043" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="558" y="1066" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vector Database (write</text>
          <text class="dd-txt-ink" x="558" y="1081" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">path)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: PostgreSQL">
          <rect class="dd-mask" x="468" y="1176" width="184" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="468" y="1176" width="184" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="476" y="1182" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="490" y="1191" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="560" y="1215" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="560" y="1233" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(documents, conversations,</text>
          <text class="dd-txt-muted" x="560" y="1246" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">messages, feedback)</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Monitoring &amp; Evaluation">
          <rect class="dd-mask" x="456" y="1324" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="456" y="1324" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="464" y="1330" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="478" y="1339" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="558" y="1363" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Monitoring &amp; Evaluation</text>
          <text class="dd-txt-muted" x="558" y="1381" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Prometheus, Grafana, RAGAS,</text>
          <text class="dd-txt-muted" x="558" y="1394" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">LangSmith)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1440" x2="1096" y2="1440" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1456" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1468" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1476" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="1468" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1476" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-security" x="265" y="1468" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="285" y="1476" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-optional" x="395" y="1468" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="415" y="1476" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-focal" x="520" y="1468" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="540" y="1476" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Orchestrator Service (Core Logic)

```python
class RAGOrchestrator:
    def __init__(self, config: RAGConfig):
        self.embed_service = EmbeddingService(config.embed_model)
        self.vector_db = VectorDBClient(config.vector_db_url)
        self.reranker = RerankerService(config.reranker_model)
        self.llm_gateway = LLMGateway(config.llm_config)
        self.cache = SemanticCache(config.cache_config)

    async def query(self, request: QueryRequest) -> QueryResponse:
        # Step 0: Check semantic cache
        cached = await self.cache.get(request.query)
        if cached:
            return cached

        # Step 1: Query transformation (optional)
        queries = await self.transform_query(request.query)

        # Step 2: Embed query(ies)
        query_embeddings = await self.embed_service.encode_batch(queries)

        # Step 3: Vector search (parallel for multi-query)
        all_candidates = []
        for embedding in query_embeddings:
            candidates = await self.vector_db.search(
                embedding=embedding,
                top_k=50,
                filters=request.filters
            )
            all_candidates.extend(candidates)

        # Step 4: Deduplicate
        unique_candidates = deduplicate_by_id(all_candidates)

        # Step 5: Rerank
        reranked = await self.reranker.rerank(
            query=request.query,
            documents=unique_candidates,
            top_k=request.context_chunks or 5
        )

        # Step 6: Handle parent-child (fetch parent if using leaf chunks)
        context_chunks = await self.resolve_parent_chunks(reranked)

        # Step 7: Build prompt
        prompt = build_prompt(
            query=request.query,
            chunks=context_chunks,
            history=request.conversation_history,
            system_prompt=request.system_prompt
        )

        # Step 8: Generate response (streaming)
        response = await self.llm_gateway.generate(
            prompt=prompt,
            model=request.model_id,
            stream=request.stream,
            max_tokens=request.max_tokens
        )

        # Step 9: Build response with citations
        result = QueryResponse(
            answer=response.text,
            citations=build_citations(context_chunks),
            model=response.model,
            usage=response.usage,
            retrieval_scores=[c.score for c in reranked]
        )

        # Step 10: Cache result
        await self.cache.set(request.query, result)

        return result
```

### LLM Gateway with Fallback

```python
class LLMGateway:
    """Routes requests to appropriate LLM provider with fallback."""

    def __init__(self, config: LLMConfig):
        self.providers = {
            "openai": OpenAIProvider(config.openai_key),
            "anthropic": AnthropicProvider(config.anthropic_key),
            "self_hosted": VLLMProvider(config.vllm_endpoint),
        }
        self.routing_strategy = config.routing_strategy
        self.fallback_order = config.fallback_order

    async def generate(self, prompt: str, model: str, **kwargs) -> LLMResponse:
        provider = self.resolve_provider(model)

        for attempt_provider in self.get_fallback_chain(provider):
            try:
                response = await attempt_provider.generate(
                    prompt=prompt,
                    model=model,
                    timeout=30,
                    **kwargs
                )
                return response
            except RateLimitError:
                # Try next provider
                continue
            except TimeoutError:
                # Try next provider
                continue
            except Exception as e:
                log_error(f"LLM provider error: {e}")
                continue

        raise AllProvidersFailedError("All LLM providers exhausted")

    def resolve_provider(self, model: str) -> str:
        """Route based on model name or smart routing."""
        if model.startswith("gpt"):
            return "openai"
        elif model.startswith("claude"):
            return "anthropic"
        elif self.routing_strategy == "cost_optimized":
            return "self_hosted"  # Cheapest first
        elif self.routing_strategy == "latency_optimized":
            return self.lowest_latency_provider()
        return self.fallback_order[0]
```

---

## 10. Evaluation & Monitoring

### RAG Evaluation Metrics

#### Retrieval Metrics

```
+-------------------+-----------------------------------------------------+
| Metric            | Description                                         |
+-------------------+-----------------------------------------------------+
| Recall@K          | % of relevant docs found in top-K results           |
|                   | Higher = finding more relevant content               |
+-------------------+-----------------------------------------------------+
| MRR (Mean         | Average of 1/rank of first relevant result           |
| Reciprocal Rank)  | Higher = relevant docs appearing earlier              |
+-------------------+-----------------------------------------------------+
| NDCG (Normalized  | Measures ranking quality considering position         |
| Discounted        | Higher = better ordering of relevant results         |
| Cumulative Gain)  |                                                     |
+-------------------+-----------------------------------------------------+
| Hit Rate          | % of queries where at least one relevant doc found   |
|                   | Basic but useful sanity check                        |
+-------------------+-----------------------------------------------------+
```

```python
def recall_at_k(retrieved_ids: list[str], relevant_ids: set[str], k: int) -> float:
    """What fraction of relevant documents were found in top-K?"""
    retrieved_set = set(retrieved_ids[:k])
    return len(retrieved_set & relevant_ids) / len(relevant_ids)

def mrr(retrieved_ids: list[str], relevant_ids: set[str]) -> float:
    """Mean Reciprocal Rank: 1/position of first relevant result."""
    for rank, doc_id in enumerate(retrieved_ids, start=1):
        if doc_id in relevant_ids:
            return 1.0 / rank
    return 0.0
```

#### Generation Metrics

```
+-------------------+-----------------------------------------------------+
| Metric            | Description                                         |
+-------------------+-----------------------------------------------------+
| Faithfulness      | Is the answer supported by the retrieved context?   |
|                   | (Measures hallucination rate)                       |
+-------------------+-----------------------------------------------------+
| Answer Relevance  | Does the answer actually address the question?      |
+-------------------+-----------------------------------------------------+
| Context Relevance | Are the retrieved chunks relevant to the question?  |
+-------------------+-----------------------------------------------------+
| Context Precision | Of the retrieved chunks, what % were actually used? |
+-------------------+-----------------------------------------------------+
| Answer            | How complete is the answer vs ground truth?         |
| Correctness       |                                                     |
+-------------------+-----------------------------------------------------+
```

### RAGAS Framework

RAGAS (Retrieval Augmented Generation Assessment) is the standard evaluation
framework for RAG systems. It uses LLMs to evaluate LLM outputs.

```python
from ragas import evaluate
from ragas.metrics import (
    faithfulness,
    answer_relevancy,
    context_precision,
    context_recall,
)

# Prepare evaluation dataset
eval_data = {
    "question": ["What is machine learning?", "How does TCP work?"],
    "answer": [generated_answer_1, generated_answer_2],
    "contexts": [retrieved_chunks_1, retrieved_chunks_2],
    "ground_truth": [expected_answer_1, expected_answer_2],
}

# Run evaluation
results = evaluate(
    dataset=eval_data,
    metrics=[
        faithfulness,        # Is answer grounded in context?
        answer_relevancy,    # Does answer address the question?
        context_precision,   # Are retrieved chunks relevant?
        context_recall,      # Do retrieved chunks cover the answer?
    ],
)

# Results:
# faithfulness:      0.92  (92% of claims supported by context)
# answer_relevancy:  0.88  (88% relevant to question)
# context_precision: 0.75  (75% of chunks were actually useful)
# context_recall:    0.85  (85% of needed info was retrieved)
```

### Online Monitoring Dashboard

```
+------------------------------------------------------------------+
|                    RAG System Dashboard                           |
+------------------------------------------------------------------+
|                                                                  |
|  Latency (p50/p95/p99)         Throughput                        |
|  +---------------------------+ +---------------------------+     |
|  | p50: 1.2s  p95: 2.8s     | | Queries/min: 72           |     |
|  | p99: 4.1s                 | | Embeddings/min: 72        |     |
|  |  Retrieval: 180ms (avg)   | | Tokens/min: 144K          |     |
|  |  Reranking: 200ms (avg)   | |                           |     |
|  |  LLM gen:   850ms (avg)   | |                           |     |
|  +---------------------------+ +---------------------------+     |
|                                                                  |
|  Token Usage                    Error Rates                      |
|  +---------------------------+ +---------------------------+     |
|  | Input:  1.2M tokens/hr    | | LLM errors: 0.3%          |     |
|  | Output: 350K tokens/hr    | | Vector DB errors: 0.01%   |     |
|  | Cost:   $1.82/hr          | | Timeout rate: 0.5%        |     |
|  | Cached: 23% hit rate      | | Empty retrieval: 2.1%     |     |
|  +---------------------------+ +---------------------------+     |
|                                                                  |
|  User Feedback                  Retrieval Quality                |
|  +---------------------------+ +---------------------------+     |
|  | Thumbs up:   78%          | | Avg chunks retrieved: 5.2 |     |
|  | Thumbs down: 12%          | | Avg rerank score: 0.73    |     |
|  | No feedback: 10%          | | Empty result rate: 2.1%   |     |
|  | Regen rate:  8%           | | Avg relevance: 0.81       |     |
|  +---------------------------+ +---------------------------+     |
+------------------------------------------------------------------+
```

### Alerts Configuration

```yaml
# alerting-rules.yaml
alerts:
  - name: high_latency
    condition: p95_latency > 3000ms
    for: 5m
    severity: warning

  - name: critical_latency
    condition: p99_latency > 8000ms
    for: 2m
    severity: critical

  - name: high_hallucination_rate
    condition: faithfulness_score < 0.85
    for: 15m
    severity: warning

  - name: low_retrieval_quality
    condition: avg_rerank_score < 0.5
    for: 10m
    severity: warning

  - name: high_empty_retrieval
    condition: empty_retrieval_rate > 5%
    for: 5m
    severity: critical

  - name: cost_spike
    condition: hourly_token_cost > 2x_rolling_average
    for: 30m
    severity: warning

  - name: gpu_saturation
    condition: gpu_utilization > 90%
    for: 5m
    severity: warning
```

---

## 11. Scaling

### Vector DB Sharding and Replication

```
Sharding Strategy for 100M chunks:

Option 1: Hash-based sharding (uniform distribution)
  Shard key: hash(document_id) % num_shards

  +----------+  +----------+  +----------+  +----------+
  | Shard 0  |  | Shard 1  |  | Shard 2  |  | Shard 3  |
  | 25M vecs |  | 25M vecs |  | 25M vecs |  | 25M vecs |
  +----------+  +----------+  +----------+  +----------+
  Query fans out to ALL shards, results merged

Option 2: Category-based sharding (query routing)
  Shard key: document.category

  +----------+  +----------+  +----------+  +----------+
  |Engineering|  |  Legal   |  |  Sales   |  |  Other   |
  | 30M vecs |  | 20M vecs |  | 25M vecs |  | 25M vecs |
  +----------+  +----------+  +----------+  +----------+
  Query routed to relevant shard(s) only -- faster!

Replication (for availability):
  Each shard has 2-3 replicas
  Writes go to primary, reads load-balanced across replicas

  Primary  --->  Replica 1
           --->  Replica 2
```

### Embedding Batch Processing

```
Real-time (single documents):
  Upload -> Parse -> Chunk -> Embed -> Store
  Latency: ~10-30 seconds per document

Batch pipeline (bulk ingestion):
  +--------+    +--------+    +--------+    +--------+
  | S3     |--->| Spark/ |--->| Embed  |--->| Bulk   |
  | Bucket |    | Flink  |    | Service|    | Insert |
  +--------+    +--------+    +--------+    +--------+
                  |              |
                  | Parallel     | GPU Batch
                  | Processing   | (256 docs/batch)
                  |              |
  Throughput: ~10K documents/minute with 4 GPUs

  Batch embedding optimization:
    - Sort chunks by length (minimize padding)
    - Batch size 256-512 for GPU efficiency
    - Use multiple embedding model replicas
```

### LLM Inference Auto-Scaling

```
                    Auto-Scaling Architecture

  +----------------------------------------------------+
  |                 Load Balancer                       |
  +----+-----+-----+-----+-----+-----+-----+-----+---+
       |     |     |     |     |     |     |     |
       v     v     v     v     v     v     v     v
  +------+ +------+ +------+ +------+ +------+ +------+
  |vLLM  | |vLLM  | |vLLM  | |vLLM  | |vLLM  | |vLLM  |
  |Pod 1 | |Pod 2 | |Pod 3 | |Pod 4 | |Pod 5 | |Pod 6 |
  |A100  | |A100  | |A100  | |A100  | |A100  | |A100  |
  +------+ +------+ +------+ +------+ +------+ +------+
  [--- Min: 4 pods --------]  [--- Scaled up pods ----]

  Kubernetes HPA (Horizontal Pod Autoscaler):
    metric: custom/gpu_utilization
    target: 70%
    minReplicas: 4
    maxReplicas: 20
    scaleUp:
      stabilizationWindowSeconds: 60
      policies:
        - type: Pods
          value: 4          # Add 4 pods at a time
          periodSeconds: 60
    scaleDown:
      stabilizationWindowSeconds: 300  # Wait 5 min before scaling down
      policies:
        - type: Pods
          value: 2
          periodSeconds: 120
```

### Semantic Cache

Cache responses for semantically similar queries to avoid redundant LLM calls.

```
Query: "What is the capital of France?"
  -> Embed query -> Check cache (cosine > 0.95 threshold)
  -> Cache MISS -> Retrieve -> Generate -> Cache result

Query: "What's France's capital city?"
  -> Embed query -> Check cache
  -> Cache HIT (cosine similarity = 0.97 with cached query)
  -> Return cached response instantly

Implementation:
  +----------+     +--------------+     +--------+
  | Query    |---->| Semantic     |---->| Cache  |
  | Embedding|     | Similarity   |     | Hit?   |
  +----------+     | (cosine>0.95)|     +---+----+
                   +--------------+         |
                                      Yes   |   No
                                      +-----+-----+
                                      v           v
                                  Return       Full RAG
                                  Cached       Pipeline
                                  Response     (then cache)
```

```python
class SemanticCache:
    def __init__(self, threshold: float = 0.95, ttl_hours: int = 24):
        self.threshold = threshold
        self.ttl = timedelta(hours=ttl_hours)
        self.cache_db = VectorDBClient("cache_collection")

    async def get(self, query: str) -> QueryResponse | None:
        query_embedding = await embed(query)
        results = await self.cache_db.search(
            embedding=query_embedding,
            top_k=1,
            score_threshold=self.threshold
        )
        if results and results[0].score >= self.threshold:
            cached = results[0]
            if datetime.now() - cached.created_at < self.ttl:
                return QueryResponse.from_cache(cached)
        return None

    async def set(self, query: str, response: QueryResponse) -> None:
        query_embedding = await embed(query)
        await self.cache_db.upsert(
            id=generate_uuid(),
            embedding=query_embedding,
            payload={
                "query": query,
                "response": response.to_dict(),
                "created_at": datetime.now().isoformat(),
            }
        )
```

### Multi-Tenant Isolation

```
Tenant Isolation Strategies:

1. Collection-per-tenant (strong isolation):
   +------------------+  +------------------+  +------------------+
   | Tenant A         |  | Tenant B         |  | Tenant C         |
   | Collection       |  | Collection       |  | Collection       |
   | (own index)      |  | (own index)      |  | (own index)      |
   +------------------+  +------------------+  +------------------+
   Pros: Full isolation, per-tenant scaling, easy deletion
   Cons: More resources, index per tenant

2. Shared collection + metadata filter (cost-efficient):
   +-----------------------------------------------------+
   | Shared Collection                                    |
   | [tenant_id=A, ...] [tenant_id=B, ...] [tenant_id=C]|
   +-----------------------------------------------------+
   All queries include: filter={"tenant_id": request.tenant_id}
   Pros: Efficient, simple
   Cons: Noisy neighbor, harder to delete tenant data

3. Hybrid (recommended for production):
   Large tenants (>1M chunks): Dedicated collection
   Small tenants (<1M chunks): Shared collection with filters
```

---

## 12. Cost Optimization

### Token Cost Analysis

```
Per-Query Cost Breakdown (GPT-4o):

Component          | Tokens  | Rate         | Cost
-------------------+---------+--------------+----------
System prompt      | 500     | $2.50/1M in  | $0.00125
Retrieved context  | 2,000   | $2.50/1M in  | $0.00500
Conversation hist. | 500     | $2.50/1M in  | $0.00125
User query         | 50      | $2.50/1M in  | $0.000125
Output             | 500     | $10.00/1M out| $0.00500
-------------------+---------+--------------+----------
Total per query    | 3,550   |              | $0.01263

Daily (100K queries):                        $1,263
Monthly:                                     $37,875

With GPT-4o-mini instead:
Input:  3,050 tokens * $0.15/1M  = $0.000458
Output: 500 tokens * $0.60/1M    = $0.000300
Total per query:                   $0.000758
Monthly (100K/day):                $2,273  (15x cheaper)

Self-hosted Llama 70B (INT4, 4x A100):
GPU cost: $5,760/month (fixed)
Per query: $5,760 / 3M queries = $0.00192
Monthly:   $5,760 (fixed, cheaper above ~1.5M queries/month)
```

### Cost Optimization Strategies

```
Strategy                    | Savings  | Effort | Trade-off
----------------------------+----------+--------+---------------------------
Semantic caching            | 20-40%   | Low    | Slightly stale responses
Smaller model for simple Qs | 30-50%   | Medium | Need query classifier
Reduce context chunks       | 10-20%   | Low    | May miss information
Shorter system prompts      | 5-10%    | Low    | Less instruction following
Batch embedding (off-peak)  | 20-30%   | Low    | Higher ingestion latency
MRL (reduced dimensions)    | 30-50%   | Low    | Slightly lower recall
  on embedding storage      |          |        |
Quantized self-hosted model | 60-80%   | High   | Operational complexity
Output token limits         | 10-30%   | Low    | Truncated responses
```

### Query Routing (Cost-Aware)

```python
class CostAwareRouter:
    """Route queries to the most cost-effective model."""

    MODELS = {
        "simple": {
            "model": "gpt-4o-mini",
            "cost_per_1k_in": 0.00015,
            "cost_per_1k_out": 0.0006,
        },
        "complex": {
            "model": "gpt-4o",
            "cost_per_1k_in": 0.0025,
            "cost_per_1k_out": 0.01,
        },
        "reasoning": {
            "model": "claude-3-5-sonnet",
            "cost_per_1k_in": 0.003,
            "cost_per_1k_out": 0.015,
        },
    }

    async def classify_query(self, query: str) -> str:
        """Use a cheap model to classify query complexity."""
        classification = await cheap_llm.classify(
            query,
            categories=["simple", "complex", "reasoning"]
        )
        return classification

    async def route(self, query: str) -> str:
        complexity = await self.classify_query(query)
        return self.MODELS[complexity]["model"]
```

### Embedding Cost Optimization

```
Batch vs Real-time Embedding:

Real-time (per-document):
  - Immediate availability (< 30s)
  - Higher cost due to API overhead
  - Good for: urgent documents, user uploads

Batch (hourly/daily):
  - Delayed availability (hours)
  - 20-30% cheaper (batch API pricing, GPU utilization)
  - Good for: bulk ingestion, periodic updates

Hybrid approach:
  - Real-time for high-priority documents
  - Batch for bulk/low-priority content
  - Scheduled re-embedding for updated documents
```

---

## 13. Deployment Architecture

### Production Deployment (Kubernetes)

```html preview title="Production Deployment (Kubernetes)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Production Deployment (Kubernetes)</title>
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
      max-width: 1172px;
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
    svg { display: block; width: 100%; min-width: 1172px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Production Deployment (Kubernetes)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1172 856" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="13-rag-llm-serving-4-4-title 13-rag-llm-serving-4-4-desc">
        <title id="13-rag-llm-serving-4-4-title">Production Deployment (Kubernetes)</title>
        <desc id="13-rag-llm-serving-4-4-desc">Architecture diagram for Production Deployment (Kubernetes) illustrating relationships across CloudFront / CDN, Route 53 / Cloud DNS, Application Load Balancer, API Pods (x6) | Embed Svc (x2) | Rerank Svc (x2) and 8 rela</desc>
        <defs>
          <pattern id="13-rag-llm-serving-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="13-rag-llm-serving-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="13-rag-llm-serving-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="13-rag-llm-serving-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="13-rag-llm-serving-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#13-rag-llm-serving-4-4-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="576" y="268" width="452" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="588" y="272" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="654" y="281" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">KUBERNETES CLUSTER (U…</text>
        <rect class="dd-zone" x="324" y="440" width="452" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="336" y="444" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="402" y="453" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">KUBERNETES CLUSTER (U…</text>
        <path class="dd-line-accent" d="M 168,140 V 172 Q 168,180 176,180 H 1040 Q 1048,180 1048,188 V 564 Q 1048,572 1040,572 H 386 Q 378,572 378,580 V 696" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#13-rag-llm-serving-4-4-arrow-accent)"/>
        <path class="dd-line-muted" d="M 386,140 V 188 Q 386,196 394,196 H 1056 Q 1064,196 1064,204 V 580 Q 1064,588 1056,588 H 454 Q 446,588 446,596 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 630,144 V 204 Q 630,212 638,212 H 1042 a 6,6 0 0,1 12,0 H 1072 Q 1080,212 1080,220 V 596 Q 1080,604 1072,604 H 658 Q 650,604 650,612 V 688" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 896,144 V 220 Q 896,228 904,228 H 1042 a 6,6 0 0,1 12,0 H 1058 a 6,6 0 0,1 12,0 H 1088 Q 1096,228 1096,236 V 612 Q 1096,620 1088,620 H 730 Q 722,620 722,628 V 688" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#13-rag-llm-serving-4-4-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 168,140 V 172 Q 168,180 176,180 H 1040 Q 1048,180 1048,188 V 564 Q 1048,572 1040,572 H 386 Q 378,572 378,580 V 696"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: CloudFront / CDN, Route 53 / Cloud DNS, Qdrant Cluster (3-node, replica">
          <rect class="dd-mask" x="92" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="92" y="76" width="152" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="100" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="118" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="168" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CloudFront / CDN</text>
          <rect class="dd-mask" x="296" y="76" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="296" y="76" width="180" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="304" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="318" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="386" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Route 53 / Cloud DNS</text>
          <rect class="dd-mask" x="528" y="76" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="76" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="536" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="550" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="630" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Qdrant Cluster (3-node,</text>
          <text class="dd-txt-ink" x="630" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">replicated)</text>
          <rect class="dd-mask" x="784" y="76" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="784" y="76" width="224" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="792" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="806" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="896" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL RDS (Multi-AZ +</text>
          <text class="dd-txt-ink" x="896" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Read Replicas)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: API Pods (x6) | Embed Svc (x2) | Rerank Svc (x2), GPU Node Pool, Redis ">
          <rect class="dd-mask" x="592" y="296" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="592" y="296" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="600" y="302" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="614" y="311" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="700" y="334" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Pods (x6) | Embed Svc</text>
          <text class="dd-txt-ink" x="700" y="349" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(x2) | Rerank Svc (x2)</text>
          <rect class="dd-mask" x="860" y="296" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="860" y="296" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="868" y="302" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="882" y="311" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="936" y="333" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GPU Node Pool</text>
          <text class="dd-txt-muted" x="936" y="351" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">vLLM Pods (4x A100)</text>
          <rect class="dd-mask" x="88" y="296" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="88" y="296" width="204" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="96" y="302" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="114" y="311" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="190" y="334" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Cluster (Semantic</text>
          <text class="dd-txt-ink" x="190" y="349" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cache)</text>
          <rect class="dd-mask" x="344" y="296" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="296" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="352" y="302" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="370" y="311" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="442" y="334" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka / SQS (Ingestion</text>
          <text class="dd-txt-ink" x="442" y="349" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Queue)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: API Pods (x6) | Embed Svc (x2) | Rerank Svc (x2), GPU Node Pool">
          <rect class="dd-mask" x="340" y="468" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="340" y="468" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="348" y="474" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="362" y="483" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="448" y="506" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Pods (x6) | Embed Svc</text>
          <text class="dd-txt-ink" x="448" y="521" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(x2) | Rerank Svc (x2)</text>
          <rect class="dd-mask" x="608" y="468" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="608" y="468" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="616" y="474" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="630" y="483" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="684" y="505" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GPU Node Pool</text>
          <text class="dd-txt-muted" x="684" y="523" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">vLLM Pods (4x A100)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Application Load Balancer, Observability">
          <rect class="dd-mask" x="304" y="696" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="304" y="696" width="216" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="312" y="702" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="328" y="711" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="412" y="739" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Application Load Balancer</text>
          <text class="dd-wm-accent" x="512" y="754" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="572" y="688" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="572" y="688" width="228" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="580" y="694" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="594" y="703" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="686" y="727" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Observability</text>
          <text class="dd-txt-muted" x="686" y="745" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Prometheus + Grafana + PagerDuty |</text>
          <text class="dd-txt-muted" x="686" y="758" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ELK | Jaeger | LangSmith</text>
        </g>
        <line class="dd-rule" x1="40" y1="804" x2="1132" y2="804" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="820" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-external" x="40" y="832" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="840" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-backend" x="160" y="832" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="840" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="832" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="840" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="385" y="832" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="840" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Kubernetes Resource Definitions

```yaml
# vllm-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: vllm-serving
spec:
  replicas: 4
  selector:
    matchLabels:
      app: vllm
  template:
    metadata:
      labels:
        app: vllm
    spec:
      nodeSelector:
        nvidia.com/gpu.product: 'A100'
      containers:
        - name: vllm
          image: vllm/vllm-openai:latest
          args:
            - '--model=meta-llama/Llama-3.1-70B-Instruct'
            - '--quantization=awq'
            - '--tensor-parallel-size=1'
            - '--max-model-len=8192'
            - '--gpu-memory-utilization=0.9'
          resources:
            limits:
              nvidia.com/gpu: 1
              memory: '96Gi'
              cpu: '16'
            requests:
              nvidia.com/gpu: 1
              memory: '80Gi'
              cpu: '8'
          ports:
            - containerPort: 8000
          readinessProbe:
            httpGet:
              path: /health
              port: 8000
            initialDelaySeconds: 120
            periodSeconds: 10
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: vllm-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: vllm-serving
  minReplicas: 4
  maxReplicas: 20
  metrics:
    - type: Pods
      pods:
        metric:
          name: gpu_utilization
        target:
          type: AverageValue
          averageValue: '70'
```

### Multi-Region Considerations

```
Active-Active Multi-Region:

Region A (us-east-1, Primary)          Region B (us-west-2, Secondary)
+----------------------------+         +----------------------------+
| Full RAG stack             |         | Full RAG stack             |
| API + Embedding + LLM     |         | API + Embedding + LLM     |
+----------------------------+         +----------------------------+
         |                                       |
         v                                       v
+----------------------------+         +----------------------------+
| Vector DB (Primary)       |  <--->  | Vector DB (Replica)       |
| PostgreSQL (Primary)      |  <--->  | PostgreSQL (Read Replica) |
+----------------------------+  Async  +----------------------------+
                                Repl.

Routing: GeoDNS routes users to nearest region
Writes: Always go to primary region, replicated async
Reads: Served from nearest region
Failover: If Region A down, Region B promotes to primary

Latency benefit: 50-100ms reduction for users in western US
Cost: ~1.8x of single region (shared vector DB replication)
```

---

## 14. Common Interview Follow-ups

### How to Handle Hallucinations?

**Multi-layered approach:**

1. **Retrieval grounding**: Only answer from retrieved context (strict prompt instructions)
2. **Faithfulness checking**: Post-generation LLM call to verify claims against context
3. **Confidence scoring**: Ask the LLM to rate its confidence; low confidence triggers "I don't know"
4. **Citation enforcement**: Require inline citations; reject answers without them
5. **Guardrails**: Use NeMo Guardrails or similar to filter hallucinated content

```python
async def check_faithfulness(answer: str, context: list[str]) -> float:
    """Use LLM to verify each claim in the answer is supported by context."""
    claims = await extract_claims(answer)  # Split answer into individual claims

    supported_count = 0
    for claim in claims:
        is_supported = await llm.classify(
            f"Is this claim supported by the context?\n"
            f"Claim: {claim}\n"
            f"Context: {' '.join(context)}\n"
            f"Answer: YES or NO"
        )
        if is_supported == "YES":
            supported_count += 1

    return supported_count / len(claims) if claims else 0.0
```

### How to Update the Knowledge Base in Real-Time?

```
Real-time update pipeline:

1. Document change detected (webhook, file watcher, API upload)
2. Change event published to message queue
3. Worker consumes event:
   a. Re-parse changed document
   b. Diff chunking (only re-chunk changed sections)
   c. Re-embed changed chunks
   d. Upsert to vector DB (atomic: delete old + insert new)
   e. Invalidate semantic cache entries for affected documents
4. Metadata update in PostgreSQL

Incremental vs Full Re-index:
  - Small edit (typo fix): Re-embed only affected chunks
  - Major rewrite: Re-chunk and re-embed entire document
  - Schema change: Full re-index (background job, zero-downtime swap)
```

### How to Handle Multi-Modal RAG (Images + Text)?

```
Multi-modal RAG Pipeline:

Document with images:
  [Text paragraph 1]
  [Image: architecture diagram]
  [Text paragraph 2]
  [Table with data]

Processing:
  1. Extract images from documents (PyMuPDF, pdf2image)
  2. Generate image descriptions using vision model (GPT-4V, LLaVA)
  3. Create text chunks: original text + image descriptions
  4. Embed everything as text (unified embedding space)

  OR (advanced):
  1. Use multi-modal embeddings (CLIP, Nomic Embed Vision)
  2. Store text and image embeddings in same vector space
  3. Retrieve both text and image chunks
  4. Pass images directly to multi-modal LLM for generation

Architecture change:
  +--------+    +--------+    +--------+    +--------+
  | Images |    | Tables |    | Text   |    | Code   |
  +---+----+    +---+----+    +---+----+    +---+----+
      |             |             |             |
      v             v             v             v
  +---+----+    +---+----+    +---+----+    +---+----+
  | Vision |    | Table  |    | Text   |    | Code   |
  | Model  |    | Parser |    | Parser |    | Parser |
  +---+----+    +---+----+    +---+----+    +---+----+
      |             |             |             |
      v             v             v             v
      +---------+---+----+-------+------+------+
                |  Unified Embedding Space |
                +--------------------------+
```

### How to Implement Conversational Memory?

```
Approach 1: Sliding Window (simple)
  Keep last N messages in prompt context.
  Pros: Simple, bounded cost
  Cons: Loses early context

Approach 2: Summary Memory (balanced)
  Periodically summarize older messages into a running summary.

  Messages: [M1, M2, M3, M4, M5, M6, M7, M8, M9, M10]

  After 5 messages:
  Summary: "User asked about ML basics, we discussed supervised learning..."
  Active:  [M6, M7, M8, M9, M10]

  Prompt: [System] + [Summary] + [M6-M10] + [Retrieved Context] + [Query]

Approach 3: RAG over conversation history
  Embed each message and store in a per-session vector store.
  At query time, retrieve relevant past messages alongside document chunks.

Implementation:
```

```python
class ConversationMemory:
    def __init__(self, max_messages: int = 20, summary_threshold: int = 10):
        self.max_messages = max_messages
        self.summary_threshold = summary_threshold

    async def get_context(self, conversation_id: str) -> str:
        messages = await db.get_messages(conversation_id)

        if len(messages) <= self.max_messages:
            return format_messages(messages)

        # Summarize older messages
        older = messages[:-self.summary_threshold]
        recent = messages[-self.summary_threshold:]

        summary = await llm.summarize(
            f"Summarize this conversation so far:\n{format_messages(older)}"
        )

        return f"Previous conversation summary:\n{summary}\n\nRecent messages:\n{format_messages(recent)}"
```

### How to Evaluate RAG Quality at Scale?

```
Automated Evaluation Pipeline:

1. Golden Dataset (human-curated):
   - 500-1000 question/answer/context triples
   - Updated quarterly
   - Covers edge cases and common queries

2. Synthetic Evaluation (LLM-generated):
   - Generate questions from documents using LLM
   - Create expected answers from ground truth
   - Scale to 10K+ test cases automatically

3. Continuous Evaluation:
   - Run RAGAS metrics on 5% of production traffic (shadow eval)
   - Track metrics over time for regression detection
   - Alert on metric drops

4. Human-in-the-Loop:
   - Sample low-confidence responses for human review
   - Use feedback to improve retrieval and generation
   - Periodically audit a random sample

Metrics Dashboard:
  +------------------------------------------+
  | Weekly RAG Quality Report                 |
  +------------------------------------------+
  | Faithfulness:   0.92 (+0.02 vs last week)|
  | Relevance:      0.88 (-0.01)             |
  | Context Recall: 0.85 (+0.03)             |
  | Hallucination:  4.2% (-0.8%)             |
  | User Satisfaction: 82% (+2%)             |
  +------------------------------------------+
```

### How to Handle Conflicting Information in Documents?

```
Strategy 1: Temporal Priority
  - Always prefer the most recently updated document
  - Include document dates in metadata and prompt

Strategy 2: Source Authority
  - Assign trust scores to document sources
  - Official docs > internal wikis > user-generated content
  - Weight retrieval scores by source authority

Strategy 3: Explicit Conflict Detection
  - Post-retrieval: Use LLM to detect conflicting claims
  - Present both perspectives to the user with sources

  Example response:
  "According to the 2024 policy document, the limit is $5,000.
   However, the 2023 handbook states $3,000. The more recent
   policy (2024) likely supersedes the earlier document.
   [Source: Policy v3.2, Jan 2024] [Source: Handbook v2.0, Mar 2023]"

Strategy 4: Retrieval-Time Deduplication
  - Detect near-duplicate chunks from different document versions
  - Keep only the most recent version
  - Log conflicts for admin review
```

---

## Summary: Interview Checklist

When designing a RAG system in an interview, make sure to cover:

```
+---+------------------------------------------------------------------+
| # | Topic                                                            |
+---+------------------------------------------------------------------+
| 1 | Requirements: scale, latency, accuracy, cost constraints         |
+---+------------------------------------------------------------------+
| 2 | Ingestion: parsing, chunking strategy (parent-child recommended) |
+---+------------------------------------------------------------------+
| 3 | Embedding: model choice, dimensions, batch vs real-time          |
+---+------------------------------------------------------------------+
| 4 | Vector DB: selection rationale, indexing (HNSW), hybrid search   |
+---+------------------------------------------------------------------+
| 5 | Retrieval: multi-query, reranking, metadata filtering            |
+---+------------------------------------------------------------------+
| 6 | Context assembly: prompt design, lost-in-middle, citations       |
+---+------------------------------------------------------------------+
| 7 | LLM serving: API vs self-hosted, optimization (KV cache, quant.) |
+---+------------------------------------------------------------------+
| 8 | Streaming: SSE for token-by-token output                         |
+---+------------------------------------------------------------------+
| 9 | Evaluation: RAGAS metrics, online monitoring, feedback loops      |
+---+------------------------------------------------------------------+
|10 | Scaling: sharding, caching (semantic cache), auto-scaling GPUs   |
+---+------------------------------------------------------------------+
|11 | Cost: model routing, caching, quantization, batch processing     |
+---+------------------------------------------------------------------+
|12 | Edge cases: hallucinations, conflicts, multi-modal, real-time    |
+---+------------------------------------------------------------------+
```

**Key differentiators in interviews:**

- Mention parent-child chunking (shows depth beyond naive RAG)
- Discuss hybrid search (dense + sparse) over pure vector search
- Bring up semantic caching as a cost/latency optimization
- Mention cross-encoder reranking as a precision booster
- Discuss RAGAS framework for evaluation (shows production awareness)
- Consider cost-aware model routing (shows business acumen)
- Address the lost-in-the-middle problem (shows research awareness)
