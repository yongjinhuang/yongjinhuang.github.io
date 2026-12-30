# RAG Systems (Retrieval-Augmented Generation)

A complete guide to building RAG pipelines -- from document ingestion to evaluation.
Covers chunking strategies, embedding models, vector databases, retrieval techniques,
and production evaluation metrics with full Python implementations.

---

## Table of Contents

1. [What Is RAG and Why It Matters](#what-is-rag-and-why-it-matters)
2. [End-to-End RAG Architecture](#end-to-end-rag-architecture)
3. [Document Ingestion](#document-ingestion)
4. [Chunking Strategies](#chunking-strategies)
5. [Embedding Models](#embedding-models)
6. [Vector Databases](#vector-databases)
7. [Similarity Search](#similarity-search)
8. [Retrieval Strategies](#retrieval-strategies)
9. [Complete RAG Implementation](#complete-rag-implementation)
10. [Evaluation Metrics](#evaluation-metrics)
11. [Common Interview Questions](#common-interview-questions)
12. [Quick Reference](#quick-reference)

---

## What Is RAG and Why It Matters

RAG augments an LLM's knowledge by retrieving relevant documents from an external
knowledge base before generating a response. Instead of relying solely on what the model
memorized during training, RAG grounds answers in specific, up-to-date sources.

### RAG vs Fine-Tuning vs Prompt Engineering

```
+---------------------+------------------+------------------+------------------+
| Dimension           | Prompt Eng.      | RAG              | Fine-Tuning      |
+---------------------+------------------+------------------+------------------+
| Knowledge update    | Manual           | Real-time        | Requires retrain |
| Cost                | Low              | Medium           | High             |
| Implementation time | Hours            | Days-Weeks       | Weeks-Months     |
| Hallucination ctrl  | Limited          | Strong           | Moderate         |
| Domain adaptation   | Surface-level    | Deep (retrieval) | Deep (weights)   |
| Latency overhead    | None             | +200-500ms       | None             |
| Data privacy        | N/A              | Full control     | Shared w/ vendor |
| Maintenance         | Low              | Medium           | High             |
| Best for            | Simple tasks     | Knowledge-heavy  | Style/behavior   |
+---------------------+------------------+------------------+------------------+
```

**When to use RAG:**

- Enterprise knowledge bases (internal docs, wikis, policies)
- Customer support with product-specific knowledge
- Legal/medical/financial domain Q&A
- Any scenario where knowledge changes frequently
- When you need citations and source attribution

---

## End-to-End RAG Architecture

```html preview title="End-to-End RAG Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>End-to-End RAG Architecture</title>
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
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>End-to-End RAG Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1856" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-rag-systems-0-0-title 03-rag-systems-0-0-desc">
        <title id="03-rag-systems-0-0-title">End-to-End RAG Architecture</title>
        <desc id="03-rag-systems-0-0-desc">Architecture diagram for End-to-End RAG Architecture illustrating relationships across Documents (PDF, HTML, MD, DOCX), Parser &amp; Cleaner, Chunking Engine, Embedding Model and 10 related components.</desc>
        <defs>
          <pattern id="03-rag-systems-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-rag-systems-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-rag-systems-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-rag-systems-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-rag-systems-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-rag-systems-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 358,144 V 177 Q 358,180 361,180 H 361 Q 364,180 364,183 V 264" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 368,328 V 356 Q 368,364 360,364 H 360 Q 352,364 352,372 V 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 337,512 V 540 Q 337,548 345,548 H 364 Q 372,548 372,556 V 648" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 383,512 V 556 Q 383,564 391,564 H 556 Q 564,564 564,572 V 648" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 348,712 V 740 Q 348,748 356,748 H 452 Q 460,748 460,756 V 832" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 568,140 V 192 Q 568,196 564,196 H 564 Q 560,196 560,200 V 264" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 572,328 V 372 Q 572,380 564,380 H 564 Q 556,380 556,388 V 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 576,512 V 572 Q 576,580 584,580 H 652 Q 660,580 660,588 V 928 Q 660,936 652,936 H 472 Q 464,936 464,944 V 1036" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-rag-systems-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 456,1100 V 1130 Q 456,1136 462,1136 H 462 Q 468,1136 468,1142 V 1204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 452,1268 V 1296 Q 452,1304 460,1304 H 464 Q 472,1304 472,1312 V 1372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 476,1436 V 1464 Q 476,1472 468,1472 H 456 Q 448,1472 448,1480 V 1540" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 460,1604 V 1640 H 462 V 1708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 460,900 V 944 Q 460,952 452,952 H 437 Q 429,952 429,960 V 1036" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#03-rag-systems-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 552,712 V 756 Q 552,764 560,764 H 668 Q 676,764 676,772 V 960 Q 676,968 668,968 H 507 Q 499,968 499,976 V 1036" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#03-rag-systems-0-0-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 576,512 V 572 Q 576,580 584,580 H 652 Q 660,580 660,588 V 928 Q 660,936 652,936 H 472 Q 464,936 464,944 V 1036"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Documents, Parser &amp; Cleaner, User Query">
          <rect class="dd-mask" x="280" y="76" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="76" width="156" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="288" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="302" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="358" y="113" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Documents</text>
          <text class="dd-txt-muted" x="358" y="131" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(PDF, HTML, MD, DOCX)</text>
          <rect class="dd-mask" x="284" y="264" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="284" y="264" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="292" y="270" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="306" y="279" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="360" y="307" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Parser &amp; Cleaner</text>
          <rect class="dd-mask" x="488" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="488" y="76" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="496" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="512" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="564" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User Query</text>
          <rect class="dd-mask" x="488" y="264" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="264" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="496" y="270" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="510" y="279" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="564" y="307" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query Rewriter</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Chunking Engine, Embedding Model">
          <rect class="dd-mask" x="284" y="448" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="284" y="448" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="292" y="454" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="306" y="463" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="360" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Chunking Engine</text>
          <rect class="dd-mask" x="488" y="448" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="448" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="496" y="454" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="510" y="463" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="564" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Embedding Model</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Embedding Model, Metadata Store">
          <rect class="dd-mask" x="284" y="648" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="284" y="648" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="292" y="654" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="306" y="663" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="360" y="691" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Embedding Model</text>
          <rect class="dd-mask" x="488" y="648" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="488" y="648" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="496" y="654" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="510" y="663" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="564" y="691" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Metadata Store</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Vector DB">
          <rect class="dd-mask" x="384" y="832" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="384" y="832" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="392" y="838" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="406" y="847" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="460" y="869" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vector DB</text>
          <text class="dd-txt-muted" x="460" y="887" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(embeddings)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Vector Search, Reranker">
          <rect class="dd-mask" x="384" y="1036" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="1036" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="1042" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="408" y="1051" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="460" y="1079" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vector Search</text>
          <text class="dd-wm-accent" x="528" y="1094" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="384" y="1204" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1204" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="1210" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="406" y="1219" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="460" y="1247" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reranker</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Context Assembler">
          <rect class="dd-mask" x="384" y="1372" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1372" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="1378" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="406" y="1387" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="464" y="1415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Context Assembler</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: LLM Generator">
          <rect class="dd-mask" x="384" y="1540" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1540" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="1546" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="406" y="1555" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="460" y="1583" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LLM Generator</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Response + Citations">
          <rect class="dd-mask" x="372" y="1708" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="1708" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="1714" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="1723" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="462" y="1751" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Response + Citations</text>
        </g>
        <line class="dd-rule" x1="40" y1="1804" x2="920" y2="1804" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1820" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1832" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1840" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="1832" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1840" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-store" x="265" y="1832" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1840" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="1832" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="1840" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## Document Ingestion

### Parsing Different Document Types

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class ParsedDocument:
    content: str
    metadata: dict
    source: str

def parse_document(file_path: str) -> ParsedDocument:
    """Parse document based on file extension."""
    ext = file_path.rsplit(".", 1)[-1].lower()

    parsers = {
        "pdf": parse_pdf,
        "html": parse_html,
        "md": parse_markdown,
        "txt": parse_text,
        "docx": parse_docx,
    }

    parser = parsers.get(ext)
    if parser is None:
        raise ValueError(f"Unsupported file type: {ext}")

    return parser(file_path)


def parse_pdf(file_path: str) -> ParsedDocument:
    """Parse PDF using PyMuPDF."""
    import fitz  # PyMuPDF

    doc = fitz.open(file_path)
    pages = []
    for page in doc:
        pages.append(page.get_text())

    return ParsedDocument(
        content="\n\n".join(pages),
        metadata={
            "source": file_path,
            "type": "pdf",
            "pages": len(doc),
            "title": doc.metadata.get("title", ""),
        },
        source=file_path,
    )


def parse_html(file_path: str) -> ParsedDocument:
    """Parse HTML, extracting main content."""
    from bs4 import BeautifulSoup

    with open(file_path, "r", encoding="utf-8") as f:
        soup = BeautifulSoup(f.read(), "html.parser")

    # Remove script and style elements
    for tag in soup(["script", "style", "nav", "footer", "header"]):
        tag.decompose()

    text = soup.get_text(separator="\n", strip=True)

    return ParsedDocument(
        content=text,
        metadata={
            "source": file_path,
            "type": "html",
            "title": soup.title.string if soup.title else "",
        },
        source=file_path,
    )
```

### Document Parsing Tools Comparison

| Tool               | Best For        | Strengths                  | Weaknesses                  |
| ------------------ | --------------- | -------------------------- | --------------------------- |
| **PyMuPDF (fitz)** | PDF             | Fast, handles most PDFs    | Struggles with scanned docs |
| **pdfplumber**     | PDF with tables | Great table extraction     | Slower than PyMuPDF         |
| **Unstructured**   | Multi-format    | Handles 20+ formats        | Heavy dependency            |
| **LlamaParse**     | Complex PDFs    | AI-powered parsing         | API cost, latency           |
| **BeautifulSoup**  | HTML            | Flexible, well-known       | Manual boilerplate removal  |
| **Trafilatura**    | Web pages       | Auto-extracts main content | May miss structured data    |
| **python-docx**    | DOCX            | Native Word support        | No complex layouts          |

---

## Chunking Strategies

Chunking determines how documents are split into pieces for embedding and retrieval.
This is the single most impactful decision in RAG quality.

### 1. Fixed-Size Chunking

Split by token/character count with optional overlap.

```python
import tiktoken

def fixed_size_chunk(
    text: str,
    chunk_size: int = 512,
    chunk_overlap: int = 50,
    model: str = "gpt-4o",
) -> list[str]:
    """Split text into fixed-size chunks with overlap."""
    enc = tiktoken.encoding_for_model(model)
    tokens = enc.encode(text)
    chunks = []
    start = 0

    while start < len(tokens):
        end = min(start + chunk_size, len(tokens))
        chunk_tokens = tokens[start:end]
        chunks.append(enc.decode(chunk_tokens))
        start += chunk_size - chunk_overlap

    return chunks
```

**Pros:** Simple, predictable chunk sizes, easy to reason about cost.
**Cons:** Splits mid-sentence/paragraph, loses semantic coherence.

### 2. Recursive Character Chunking

Split at natural boundaries (paragraphs, sentences, words) recursively.

```python
def recursive_chunk(
    text: str,
    chunk_size: int = 1000,
    chunk_overlap: int = 200,
    separators: list[str] | None = None,
) -> list[str]:
    """Recursively split text at natural boundaries."""
    if separators is None:
        separators = ["\n\n", "\n", ". ", " ", ""]

    chunks = []
    current_sep = separators[0]
    remaining_seps = separators[1:]

    # Split on current separator
    parts = text.split(current_sep) if current_sep else list(text)

    current_chunk: list[str] = []
    current_length = 0

    for part in parts:
        part_with_sep = part + current_sep if current_sep else part
        part_length = len(part_with_sep)

        if current_length + part_length > chunk_size and current_chunk:
            # Current chunk is full, save it
            chunk_text = current_sep.join(current_chunk) if current_sep else "".join(current_chunk)

            if len(chunk_text) > chunk_size and remaining_seps:
                # Chunk still too large, recurse with finer separator
                sub_chunks = recursive_chunk(
                    chunk_text, chunk_size, chunk_overlap, remaining_seps
                )
                chunks.extend(sub_chunks)
            else:
                chunks.append(chunk_text)

            # Keep overlap
            overlap_parts: list[str] = []
            overlap_len = 0
            for p in reversed(current_chunk):
                p_len = len(p + current_sep) if current_sep else len(p)
                if overlap_len + p_len > chunk_overlap:
                    break
                overlap_parts.insert(0, p)
                overlap_len += p_len
            current_chunk = overlap_parts
            current_length = overlap_len

        current_chunk.append(part)
        current_length += part_length

    # Handle remaining text
    if current_chunk:
        remaining_text = current_sep.join(current_chunk) if current_sep else "".join(current_chunk)
        chunks.append(remaining_text)

    return chunks
```

**Pros:** Respects natural boundaries, better semantic coherence.
**Cons:** Variable chunk sizes, more complex implementation.

### 3. Semantic Chunking

Split based on embedding similarity between sentences. Group semantically similar
sentences together.

```python
import numpy as np
from openai import OpenAI

def semantic_chunk(
    text: str,
    threshold: float = 0.5,
    max_chunk_size: int = 1000,
) -> list[str]:
    """Split text into semantically coherent chunks."""
    client = OpenAI()

    # Split into sentences
    sentences = [s.strip() for s in text.split(". ") if s.strip()]

    # Get embeddings for each sentence
    response = client.embeddings.create(
        model="text-embedding-3-small",
        input=sentences,
    )
    embeddings = [item.embedding for item in response.data]

    # Calculate similarity between consecutive sentences
    chunks = []
    current_chunk = [sentences[0]]

    for i in range(1, len(sentences)):
        sim = cosine_similarity(embeddings[i - 1], embeddings[i])

        chunk_text = ". ".join(current_chunk)
        if sim < threshold or len(chunk_text) > max_chunk_size:
            chunks.append(chunk_text + ".")
            current_chunk = [sentences[i]]
        else:
            current_chunk.append(sentences[i])

    if current_chunk:
        chunks.append(". ".join(current_chunk) + ".")

    return chunks


def cosine_similarity(a: list[float], b: list[float]) -> float:
    a_arr = np.array(a)
    b_arr = np.array(b)
    return float(np.dot(a_arr, b_arr) / (np.linalg.norm(a_arr) * np.linalg.norm(b_arr)))
```

**Pros:** Best semantic coherence, adaptive to content.
**Cons:** Requires embedding API calls during chunking (cost), slower.

### Chunking Strategy Comparison

```
+---------------------+--------+----------+---------+---------+
| Strategy            | Quality| Speed    | Cost    | Best For|
+---------------------+--------+----------+---------+---------+
| Fixed-size          | Low    | Fastest  | Free    | Quick   |
|                     |        |          |         | MVP     |
| Recursive character | Medium | Fast     | Free    | General |
|                     |        |          |         | purpose |
| Semantic            | High   | Slow     | $$      | High    |
|                     |        |          |         | quality |
| Parent-child        | High   | Medium   | $       | Complex |
| (hierarchical)      |        |          |         | docs    |
+---------------------+--------+----------+---------+---------+
```

### Chunk Size Guidelines

| Document Type         | Recommended Size | Overlap | Reasoning                  |
| --------------------- | ---------------- | ------- | -------------------------- |
| Technical docs        | 512-1024 tokens  | 50-100  | Dense info, need context   |
| Legal contracts       | 256-512 tokens   | 100-150 | Precise retrieval needed   |
| Customer support FAQs | 128-256 tokens   | 20-50   | Short, focused answers     |
| Long-form articles    | 512-1024 tokens  | 100-200 | Preserve narrative flow    |
| Code documentation    | 256-512 tokens   | 50      | Function-level granularity |

---

## Embedding Models

Embeddings convert text into dense vectors in a high-dimensional space where semantically
similar texts are close together.

### Popular Embedding Models (2025)

| Model                           | Dimensions | Max Tokens | MTEB Score | Cost (per 1M tokens) |
| ------------------------------- | ---------- | ---------- | ---------- | -------------------- |
| text-embedding-3-large (OpenAI) | 3072       | 8191       | 64.6       | $0.13                |
| text-embedding-3-small (OpenAI) | 1536       | 8191       | 62.3       | $0.02                |
| Cohere Embed v3                 | 1024       | 512        | 64.5       | $0.10                |
| BGE-large-en-v1.5               | 1024       | 512        | 63.5       | Free (self-hosted)   |
| E5-mistral-7b-instruct          | 4096       | 32768      | 66.6       | Free (self-hosted)   |
| Voyage-3                        | 1024       | 32000      | 67.1       | $0.06                |
| Jina Embeddings v3              | 1024       | 8192       | 65.5       | $0.02                |

### Generating Embeddings

```python
from openai import OpenAI

client = OpenAI()

def get_embeddings(texts: list[str], model: str = "text-embedding-3-small") -> list[list[float]]:
    """Generate embeddings for a list of texts."""
    # OpenAI allows batching up to 2048 inputs
    response = client.embeddings.create(
        model=model,
        input=texts,
    )
    return [item.embedding for item in response.data]


# Single text
embedding = get_embeddings(["What is machine learning?"])[0]
print(f"Dimensions: {len(embedding)}")  # 1536 for text-embedding-3-small

# Batch processing
texts = ["Document chunk 1...", "Document chunk 2...", "Document chunk 3..."]
embeddings = get_embeddings(texts)
```

### Open-Source Embeddings with Sentence-Transformers

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("BAAI/bge-large-en-v1.5")

texts = ["What is machine learning?", "ML is a subset of AI"]
embeddings = model.encode(texts, normalize_embeddings=True)

# Compute similarity
similarity = embeddings[0] @ embeddings[1]
print(f"Similarity: {similarity:.4f}")
```

---

## Vector Databases

Vector databases store embeddings and enable fast similarity search at scale.

### Vector Database Comparison

```
+------------------+------------+----------+--------+-----------+----------+
| Database         | Type       | Hosting  | Scale  | Best For  | Filters  |
+------------------+------------+----------+--------+-----------+----------+
| Pinecone         | Managed    | Cloud    | 1B+    | Production| Yes      |
| Weaviate         | Self/Cloud | Both     | 100M+  | Hybrid    | Yes      |
| Qdrant           | Self/Cloud | Both     | 100M+  | Performance| Yes     |
| ChromaDB         | Embedded   | Local    | 1M     | Prototyping| Yes     |
| pgvector         | Extension  | Self     | 10M    | Postgres  | Yes      |
| Milvus           | Self/Cloud | Both     | 1B+    | Large scale| Yes     |
| FAISS            | Library    | In-memory| 1B+    | Research  | No       |
+------------------+------------+----------+--------+-----------+----------+
```

### ChromaDB (Prototyping / Small Scale)

```python
import chromadb

client = chromadb.Client()

collection = client.create_collection(
    name="documents",
    metadata={"hnsw:space": "cosine"},
)

# Add documents with embeddings
collection.add(
    ids=["doc1", "doc2", "doc3"],
    documents=[
        "Python is a programming language",
        "Machine learning uses algorithms to learn from data",
        "Docker containers package applications",
    ],
    metadatas=[
        {"source": "wiki", "topic": "programming"},
        {"source": "textbook", "topic": "ml"},
        {"source": "docs", "topic": "devops"},
    ],
)

# Query
results = collection.query(
    query_texts=["What is ML?"],
    n_results=2,
    where={"topic": "ml"},  # Metadata filter
)
print(results["documents"])
```

### pgvector (Production with PostgreSQL)

```python
import psycopg2
from pgvector.psycopg2 import register_vector

conn = psycopg2.connect("postgresql://localhost/mydb")
register_vector(conn)

cur = conn.cursor()

# Create table with vector column
cur.execute("""
    CREATE TABLE IF NOT EXISTS documents (
        id SERIAL PRIMARY KEY,
        content TEXT NOT NULL,
        embedding vector(1536),
        metadata JSONB,
        created_at TIMESTAMP DEFAULT NOW()
    )
""")

# Create HNSW index for fast similarity search
cur.execute("""
    CREATE INDEX IF NOT EXISTS documents_embedding_idx
    ON documents USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 200)
""")

# Insert document
import numpy as np
embedding = np.random.rand(1536).tolist()  # Replace with real embedding
cur.execute(
    "INSERT INTO documents (content, embedding, metadata) VALUES (%s, %s, %s)",
    ("Document text here", embedding, '{"source": "wiki"}'),
)

# Similarity search
query_embedding = np.random.rand(1536).tolist()
cur.execute("""
    SELECT content, 1 - (embedding <=> %s::vector) AS similarity
    FROM documents
    ORDER BY embedding <=> %s::vector
    LIMIT 5
""", (query_embedding, query_embedding))

results = cur.fetchall()
conn.commit()
```

### Pinecone (Managed Production)

```python
from pinecone import Pinecone

pc = Pinecone(api_key="your-api-key")

index = pc.Index("documents")

# Upsert vectors
index.upsert(
    vectors=[
        {
            "id": "doc1",
            "values": [0.1, 0.2, ...],  # 1536-dim embedding
            "metadata": {"source": "wiki", "topic": "ml", "date": "2025-01-15"},
        },
    ],
    namespace="production",
)

# Query with metadata filter
results = index.query(
    vector=[0.1, 0.2, ...],  # query embedding
    top_k=5,
    namespace="production",
    filter={"topic": {"$eq": "ml"}},
    include_metadata=True,
)

for match in results["matches"]:
    print(f"Score: {match['score']:.4f}, ID: {match['id']}")
```

---

## Similarity Search

### Distance Metrics

| Metric             | Formula            | Range       | Best For               | Notes                  |
| ------------------ | ------------------ | ----------- | ---------------------- | ---------------------- | --- | --- | --- | --- | --- | ------ | -------------------- | --------------------------- |
| **Cosine**         | 1 - (A . B)/(      |             | A                      |                        | \*  |     | B   |     | )   | [0, 2] | Most text embeddings | Normalized, direction-based |
| **Dot Product**    | A . B              | (-inf, inf) | When magnitude matters | Faster than cosine     |
| **L2 (Euclidean)** | sqrt(sum((A-B)^2)) | [0, inf)    | Spatial similarity     | Sensitive to magnitude |

**Rule of thumb:** Use cosine similarity for text embeddings. Most embedding models are
designed to work best with cosine distance.

### Approximate Nearest Neighbors (ANN)

Exact nearest neighbor search is O(n) per query. ANN algorithms trade accuracy for
speed, enabling sub-millisecond search over billions of vectors.

```
+---------------------+---------+------------+----------+------------------+
| Algorithm           | Speed   | Memory     | Accuracy | Used By          |
+---------------------+---------+------------+----------+------------------+
| HNSW                | Fast    | High       | 99%+     | pgvector, Qdrant |
| IVF (Inverted File) | Medium  | Medium     | 95%+     | FAISS, Milvus    |
| Product Quantization| Fastest | Lowest     | 90%+     | FAISS            |
| ScaNN               | Fast    | Medium     | 98%+     | Google           |
+---------------------+---------+------------+----------+------------------+
```

**HNSW (Hierarchical Navigable Small World)** is the most popular for production:

- Build time: O(n log n)
- Query time: O(log n)
- Recall: 95-99%+ with proper tuning

---

## Retrieval Strategies

### 1. Basic Vector Search (Naive RAG)

```python
def basic_retrieval(query: str, collection, top_k: int = 5) -> list[str]:
    """Simple vector similarity search."""
    results = collection.query(
        query_texts=[query],
        n_results=top_k,
    )
    return results["documents"][0]
```

### 2. Hybrid Search (Dense + Sparse)

Combine semantic (dense) search with keyword (sparse) search for better recall.

```python
def hybrid_search(
    query: str,
    dense_results: list[dict],
    sparse_results: list[dict],
    alpha: float = 0.7,
) -> list[dict]:
    """Combine dense (semantic) and sparse (keyword) search results.

    alpha: weight for dense results (1.0 = all dense, 0.0 = all sparse)
    """
    # Normalize scores to [0, 1] range
    all_docs = {}

    for doc in dense_results:
        all_docs[doc["id"]] = {
            "dense_score": doc["score"],
            "sparse_score": 0.0,
            "content": doc["content"],
        }

    for doc in sparse_results:
        if doc["id"] in all_docs:
            all_docs[doc["id"]]["sparse_score"] = doc["score"]
        else:
            all_docs[doc["id"]] = {
                "dense_score": 0.0,
                "sparse_score": doc["score"],
                "content": doc["content"],
            }

    # Compute hybrid score
    scored = []
    for doc_id, doc in all_docs.items():
        hybrid_score = alpha * doc["dense_score"] + (1 - alpha) * doc["sparse_score"]
        scored.append({
            "id": doc_id,
            "score": hybrid_score,
            "content": doc["content"],
        })

    return sorted(scored, key=lambda x: x["score"], reverse=True)
```

### 3. Reranking

Use a cross-encoder to rerank initial retrieval results for higher precision.

```python
from sentence_transformers import CrossEncoder

reranker = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-12-v2")

def rerank_results(
    query: str,
    documents: list[str],
    top_k: int = 5,
) -> list[dict]:
    """Rerank retrieved documents using a cross-encoder."""
    pairs = [(query, doc) for doc in documents]
    scores = reranker.predict(pairs)

    ranked = sorted(
        zip(documents, scores),
        key=lambda x: x[1],
        reverse=True,
    )

    return [
        {"content": doc, "score": float(score)}
        for doc, score in ranked[:top_k]
    ]
```

### 4. Maximal Marginal Relevance (MMR)

Reduce redundancy in retrieved results by penalizing documents similar to already
selected ones.

```python
import numpy as np

def mmr_search(
    query_embedding: list[float],
    document_embeddings: list[list[float]],
    documents: list[str],
    top_k: int = 5,
    lambda_param: float = 0.7,
) -> list[str]:
    """Select diverse, relevant documents using MMR."""
    query_vec = np.array(query_embedding)
    doc_vecs = np.array(document_embeddings)

    # Compute query-document similarities
    query_sims = doc_vecs @ query_vec / (
        np.linalg.norm(doc_vecs, axis=1) * np.linalg.norm(query_vec)
    )

    selected_indices: list[int] = []
    remaining = list(range(len(documents)))

    for _ in range(min(top_k, len(documents))):
        best_score = -float("inf")
        best_idx = -1

        for idx in remaining:
            relevance = query_sims[idx]

            # Max similarity to already selected documents
            if selected_indices:
                selected_vecs = doc_vecs[selected_indices]
                doc_sims = selected_vecs @ doc_vecs[idx] / (
                    np.linalg.norm(selected_vecs, axis=1) * np.linalg.norm(doc_vecs[idx])
                )
                max_sim_to_selected = float(np.max(doc_sims))
            else:
                max_sim_to_selected = 0.0

            mmr_score = lambda_param * relevance - (1 - lambda_param) * max_sim_to_selected

            if mmr_score > best_score:
                best_score = mmr_score
                best_idx = idx

        selected_indices.append(best_idx)
        remaining.remove(best_idx)

    return [documents[i] for i in selected_indices]
```

### 5. Query Transformation

Improve retrieval by transforming the user query before searching.

```python
def query_expansion(client, query: str) -> list[str]:
    """Generate multiple query variations for better recall."""
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        temperature=0.7,
        messages=[
            {
                "role": "system",
                "content": "Generate 3 alternative phrasings of the user query "
                           "for document retrieval. Return one per line.",
            },
            {"role": "user", "content": query},
        ],
    )
    variations = response.choices[0].message.content.strip().split("\n")
    return [query] + [v.strip() for v in variations if v.strip()]


def hyde_query(client, query: str) -> str:
    """HyDE: Generate a hypothetical document that would answer the query,
    then use that document's embedding for retrieval."""
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        temperature=0,
        messages=[
            {
                "role": "system",
                "content": "Write a short paragraph that would be a perfect "
                           "answer to the following question. Write it as if "
                           "it were an excerpt from a document.",
            },
            {"role": "user", "content": query},
        ],
    )
    return response.choices[0].message.content
```

### Retrieval Strategy Decision Guide

```html preview title="Retrieval Strategy Decision Guide"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Retrieval Strategy Decision Guide</title>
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
      max-width: 1576px;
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
    svg { display: block; width: 100%; min-width: 1576px; }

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
    <h1>Retrieval Strategy Decision Guide</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1576 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-rag-systems-1-1-title 03-rag-systems-1-1-desc">
        <title id="03-rag-systems-1-1-title">Retrieval Strategy Decision Guide</title>
        <desc id="03-rag-systems-1-1-desc">Architecture diagram for Retrieval Strategy Decision Guide illustrating relationships across What is your retrieval quality issue?, Low Recall (Missing relevant docs), Low Precision (Too many irrelevant docs), Redundant </desc>
        <defs>
          <pattern id="03-rag-systems-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-rag-systems-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-rag-systems-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-rag-systems-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-rag-systems-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-rag-systems-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 244,171 H 256 Q 264,171 264,163 V 116 Q 264,108 272,108 H 376" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-rag-systems-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 244,192 H 276 Q 280,192 280,196 V 196 Q 280,200 284,200 H 360" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 244,212 H 288 Q 296,212 296,220 V 284 Q 296,292 304,292 H 384" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 244,233 H 304 Q 312,233 312,241 V 364 Q 312,372 320,372 H 576 Q 584,372 584,364 V 212 Q 584,204 592,204 H 680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 552,112 H 592 Q 600,112 600,120 V 380 Q 600,388 608,388 H 868 Q 876,388 876,380 V 100 Q 876,92 884,92 H 980" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 564,196 H 608 Q 616,196 616,204 V 396 Q 616,404 624,404 H 884 Q 892,404 892,396 V 224 Q 892,216 900,216 H 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 544,296 H 578 a 6,6 0 0,1 12,0 H 594 a 6,6 0 0,1 12,0 H 624 Q 632,296 632,304 V 412 Q 632,420 640,420 H 900 Q 908,420 908,412 V 332 Q 908,324 916,324 H 980" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 856,208 H 870 a 6,6 0 0,1 12,0 H 916 Q 924,208 924,216 V 428 Q 924,436 932,436 H 1216 Q 1224,436 1224,428 V 196 Q 1224,188 1232,188 H 1296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-rag-systems-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 244,171 H 256 Q 264,171 264,163 V 116 Q 264,108 272,108 H 376"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: What is your retrieval quality issue?">
          <rect class="dd-mask" x="48" y="144" width="196" height="116" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="48" y="144" width="196" height="116" rx="20" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="146" y="199" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">What is your retrieval</text>
          <text class="dd-txt-ink" x="146" y="214" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">quality issue?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Low Recall (Missing relevant docs), Low Precision (Too many irrelevant ">
          <rect class="dd-mask" x="376" y="80" width="176" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="80" width="176" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="464" y="105" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Low Recall (Missing</text>
          <text class="dd-txt-ink" x="464" y="120" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">relevant docs)</text>
          <rect class="dd-mask" x="360" y="172" width="204" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="172" width="204" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="197" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Low Precision (Too many</text>
          <text class="dd-txt-ink" x="462" y="212" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">irrelevant docs)</text>
          <rect class="dd-mask" x="384" y="264" width="160" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="264" width="160" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="464" y="296" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redundant Results</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Good Retrieval, Bad Generation">
          <rect class="dd-mask" x="680" y="172" width="176" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="680" y="172" width="176" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="768" y="197" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Good Retrieval, Bad</text>
          <text class="dd-txt-ink" x="768" y="212" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Generation</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: - Hybrid search (dense + sparse BM25), - Add cross-encoder reranking, -">
          <rect class="dd-mask" x="980" y="48" width="212" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="980" y="48" width="212" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1086" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">- Hybrid search (dense +</text>
          <text class="dd-txt-ink" x="1086" y="89" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">sparse BM25)</text>
          <text class="dd-txt-muted" x="1086" y="107" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Query expansion / HyDE · -</text>
          <text class="dd-txt-muted" x="1086" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Increase top_k</text>
          <rect class="dd-mask" x="972" y="172" width="232" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="972" y="172" width="232" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1088" y="198" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">- Add cross-encoder</text>
          <text class="dd-txt-ink" x="1088" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">reranking</text>
          <text class="dd-txt-muted" x="1088" y="231" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Add metadata filters · - Decrease</text>
          <text class="dd-txt-muted" x="1088" y="244" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">chunk size</text>
          <rect class="dd-mask" x="980" y="296" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="980" y="296" width="216" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1088" y="321" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">- Use MMR (lambda = 0.5 -</text>
          <text class="dd-txt-ink" x="1088" y="336" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">0.7)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: - Ground prompt (&#x27;only use provided context&#x27;)">
          <rect class="dd-mask" x="1296" y="156" width="224" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="1296" y="156" width="224" height="88" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="1408" y="182" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">- Ground prompt (&#x27;only use</text>
          <text class="dd-txt-ink" x="1408" y="197" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">provided context&#x27;)</text>
          <text class="dd-txt-muted" x="1408" y="215" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Require inline citations · -</text>
          <text class="dd-txt-muted" x="1408" y="228" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Upgrade generator LLM</text>
        </g>
        <line class="dd-rule" x1="40" y1="508" x2="1536" y2="508" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="524" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="536" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="544" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="536" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="544" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="275" y="536" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="544" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

## Complete RAG Implementation

```python
import json
from dataclasses import dataclass
from openai import OpenAI

@dataclass(frozen=True)
class RetrievedChunk:
    content: str
    source: str
    score: float

@dataclass(frozen=True)
class RAGResponse:
    answer: str
    sources: list[RetrievedChunk]
    model: str
    tokens_used: int


class RAGPipeline:
    """Production-ready RAG pipeline."""

    def __init__(
        self,
        embedding_model: str = "text-embedding-3-small",
        generation_model: str = "gpt-4o",
        top_k: int = 5,
        rerank: bool = True,
    ):
        self.client = OpenAI()
        self.embedding_model = embedding_model
        self.generation_model = generation_model
        self.top_k = top_k
        self.rerank = rerank
        # In production, use a real vector DB
        self._chunks: list[dict] = []
        self._embeddings: list[list[float]] = []

    def ingest(self, documents: list[dict]) -> int:
        """Ingest documents: chunk, embed, and store."""
        all_chunks = []
        for doc in documents:
            chunks = recursive_chunk(doc["content"], chunk_size=512, chunk_overlap=50)
            for chunk in chunks:
                all_chunks.append({
                    "content": chunk,
                    "source": doc["source"],
                    "metadata": doc.get("metadata", {}),
                })

        # Batch embed all chunks
        texts = [c["content"] for c in all_chunks]
        embeddings = self._embed(texts)

        self._chunks.extend(all_chunks)
        self._embeddings.extend(embeddings)

        return len(all_chunks)

    def query(self, question: str) -> RAGResponse:
        """Run the full RAG pipeline."""
        # Step 1: Embed the query
        query_embedding = self._embed([question])[0]

        # Step 2: Retrieve top-k chunks
        retrieved = self._retrieve(query_embedding, self.top_k * 2)

        # Step 3: Rerank (optional)
        if self.rerank and len(retrieved) > self.top_k:
            retrieved = self._rerank(question, retrieved)[:self.top_k]
        else:
            retrieved = retrieved[:self.top_k]

        # Step 4: Generate answer
        context = "\n\n---\n\n".join(
            f"[Source: {r.source}]\n{r.content}" for r in retrieved
        )

        response = self.client.chat.completions.create(
            model=self.generation_model,
            temperature=0,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "Answer the question based ONLY on the provided context. "
                        "If the context does not contain enough information, say "
                        "'I don't have enough information to answer this.' "
                        "Cite your sources using [Source: filename] format."
                    ),
                },
                {
                    "role": "user",
                    "content": f"Context:\n{context}\n\nQuestion: {question}",
                },
            ],
        )

        return RAGResponse(
            answer=response.choices[0].message.content,
            sources=retrieved,
            model=self.generation_model,
            tokens_used=response.usage.total_tokens,
        )

    def _embed(self, texts: list[str]) -> list[list[float]]:
        """Generate embeddings for texts."""
        response = self.client.embeddings.create(
            model=self.embedding_model,
            input=texts,
        )
        return [item.embedding for item in response.data]

    def _retrieve(
        self, query_embedding: list[float], top_k: int
    ) -> list[RetrievedChunk]:
        """Retrieve top-k chunks by cosine similarity."""
        import numpy as np

        query_vec = np.array(query_embedding)
        doc_vecs = np.array(self._embeddings)

        similarities = doc_vecs @ query_vec / (
            np.linalg.norm(doc_vecs, axis=1) * np.linalg.norm(query_vec)
        )

        top_indices = np.argsort(similarities)[::-1][:top_k]

        return [
            RetrievedChunk(
                content=self._chunks[i]["content"],
                source=self._chunks[i]["source"],
                score=float(similarities[i]),
            )
            for i in top_indices
        ]

    def _rerank(
        self, query: str, chunks: list[RetrievedChunk]
    ) -> list[RetrievedChunk]:
        """Rerank using LLM-based scoring."""
        scored = []
        for chunk in chunks:
            response = self.client.chat.completions.create(
                model="gpt-4o-mini",
                temperature=0,
                messages=[
                    {
                        "role": "system",
                        "content": "Rate how relevant this passage is to the query "
                                   "on a scale of 0-10. Respond with just the number.",
                    },
                    {
                        "role": "user",
                        "content": f"Query: {query}\n\nPassage: {chunk.content}",
                    },
                ],
            )
            try:
                score = float(response.choices[0].message.content.strip())
            except ValueError:
                score = 5.0
            scored.append(RetrievedChunk(
                content=chunk.content,
                source=chunk.source,
                score=score,
            ))

        return sorted(scored, key=lambda x: x.score, reverse=True)


# Usage
pipeline = RAGPipeline()

# Ingest documents
pipeline.ingest([
    {"content": "Python is a high-level programming language...", "source": "python-docs.md"},
    {"content": "Docker containers package applications...", "source": "docker-guide.md"},
])

# Query
result = pipeline.query("How do I containerize a Python application?")
print(result.answer)
for source in result.sources:
    print(f"  [{source.source}] (score: {source.score:.3f})")
```

---

## Evaluation Metrics

### Retrieval Metrics

| Metric          | What It Measures                             | Formula                               |
| --------------- | -------------------------------------------- | ------------------------------------- |
| **Recall@k**    | Fraction of relevant docs retrieved in top k | relevant_retrieved / total_relevant   |
| **Precision@k** | Fraction of retrieved docs that are relevant | relevant_retrieved / k                |
| **MRR**         | Rank of first relevant result                | 1 / rank_of_first_relevant            |
| **nDCG@k**      | Ranked relevance quality                     | normalized discounted cumulative gain |
| **Hit Rate**    | Whether any relevant doc appears in top k    | 1 if any relevant in top k, else 0    |

### Generation Metrics (RAGAS Framework)

```python
# Using RAGAS for RAG evaluation
from ragas import evaluate
from ragas.metrics import (
    faithfulness,
    answer_relevancy,
    context_precision,
    context_recall,
)
from datasets import Dataset

eval_data = {
    "question": ["What is Python?", "How do containers work?"],
    "answer": ["Python is a programming language...", "Containers use OS-level..."],
    "contexts": [
        ["Python is a high-level programming language created by Guido..."],
        ["Docker containers package applications with their dependencies..."],
    ],
    "ground_truth": [
        "Python is a high-level, interpreted programming language.",
        "Containers use OS-level virtualization to package applications.",
    ],
}

dataset = Dataset.from_dict(eval_data)

results = evaluate(
    dataset,
    metrics=[faithfulness, answer_relevancy, context_precision, context_recall],
)

print(results)
# {'faithfulness': 0.92, 'answer_relevancy': 0.87,
#  'context_precision': 0.85, 'context_recall': 0.90}
```

### Key RAGAS Metrics Explained

| Metric                | What It Measures                                          | Good Score |
| --------------------- | --------------------------------------------------------- | ---------- |
| **Faithfulness**      | Is the answer grounded in the context? (no hallucination) | > 0.85     |
| **Answer Relevancy**  | Is the answer relevant to the question?                   | > 0.80     |
| **Context Precision** | Are retrieved docs relevant to the question?              | > 0.80     |
| **Context Recall**    | Does context contain all info needed for ground truth?    | > 0.85     |

---

## Common Interview Questions

### Q1: Walk me through how a RAG pipeline works end-to-end.

**Answer:** A RAG pipeline has two phases. The ingestion phase (offline): documents are
parsed, split into chunks (typically 256-1024 tokens with overlap), each chunk is
converted to a vector embedding using a model like text-embedding-3-small, and the
embeddings plus chunk text are stored in a vector database. The query phase (online):
the user question is embedded using the same model, similar chunks are retrieved via
approximate nearest neighbor search (typically HNSW), optionally reranked using a
cross-encoder, and the top-k chunks are assembled into a context prompt. The LLM then
generates an answer grounded in the retrieved context, ideally with citations.

### Q2: How do you choose a chunking strategy?

**Answer:** Start with recursive character chunking (split at paragraphs, then sentences)
with 512-token chunks and 50-100 token overlap. This works well for 80% of use cases. Use
smaller chunks (256 tokens) for precise retrieval (legal, medical) and larger chunks
(1024) for narrative content. If quality is insufficient, try semantic chunking based on
embedding similarity between sentences. For structured documents, use parent-child
chunking where small chunks are retrieved but the parent (larger context) is passed to
the LLM. Always measure with Recall@k -- chunk size is the single most impactful
parameter on RAG quality.

### Q3: When would you use hybrid search over pure vector search?

**Answer:** Hybrid search combines dense (semantic) and sparse (keyword/BM25) retrieval.
Use it when: (1) queries contain specific terms, names, or codes that must match exactly
(sparse search excels here), (2) you need both semantic understanding and keyword
precision, (3) your evaluation shows pure vector search has low recall. The alpha
parameter controls the balance (0.7 means 70% semantic, 30% keyword). Most production
RAG systems use hybrid search because it consistently outperforms either method alone.
Weaviate and Qdrant support hybrid search natively.

### Q4: How do you evaluate a RAG system?

**Answer:** Evaluate at three levels. (1) Retrieval quality: use Recall@k, MRR, and
precision@k -- create a test set of questions with known relevant documents and measure
whether retrieval finds them. (2) Generation quality: use RAGAS metrics -- faithfulness
(is the answer grounded in context?), answer relevancy (is the answer relevant?), context
precision/recall. (3) End-to-end: human evaluation on a sample, A/B testing in production,
user feedback (thumbs up/down). Track hallucination rate as a key metric -- even 5%
hallucination is too high for most enterprise use cases.

### Q5: How do you handle RAG at scale (millions of documents)?

**Answer:** Several strategies: (1) Use a managed vector database (Pinecone, Qdrant Cloud)
with HNSW indexing for sub-millisecond search at billion-scale. (2) Partition by namespace
or tenant for multi-tenant applications. (3) Use metadata filters to narrow the search
space before vector search. (4) Implement a two-stage retrieval: fast ANN search for
top-100, then cross-encoder reranking for top-5. (5) Cache frequent queries and their
retrieved contexts. (6) Use async ingestion pipelines with message queues for document
processing. (7) Monitor embedding drift -- retrain or re-embed periodically.

---

## Quick Reference

### RAG Pipeline Checklist

```
Ingestion:
  [ ] Document parsing (PDF, HTML, MD, DOCX)
  [ ] Chunking strategy selected and tuned
  [ ] Embedding model chosen
  [ ] Vector database provisioned
  [ ] Metadata extraction and storage
  [ ] Deduplication logic

Query:
  [ ] Query preprocessing / rewriting
  [ ] Embedding generation (same model as ingestion)
  [ ] Vector search with appropriate top_k
  [ ] Reranking (if precision matters)
  [ ] Context assembly with source tracking
  [ ] LLM generation with grounding instructions
  [ ] Citation extraction

Evaluation:
  [ ] Test dataset with ground truth
  [ ] Retrieval metrics (Recall@k, MRR)
  [ ] Generation metrics (faithfulness, relevancy)
  [ ] Hallucination monitoring
  [ ] Latency and cost tracking
```

### Cost Estimation Template

```
Documents:           1M documents
Avg chunks/doc:      10
Total chunks:        10M

Embedding cost (one-time):
  10M chunks * 256 tokens * $0.02/1M = $51.20

Vector storage (pgvector):
  10M * 1536 dims * 4 bytes = ~60 GB

Query cost (per query):
  Embedding:   256 tokens * $0.02/1M = $0.000005
  Retrieval:   ~free (vector DB query)
  Reranking:   5 * 256 tokens * $0.15/1M = $0.000192
  Generation:  ~2000 tokens * $10/1M = $0.020
  Total:       ~$0.02 per query

Monthly cost at 10K queries/day:
  300K queries * $0.02 = $6,000/month
```
