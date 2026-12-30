# GEO/AEO (AI Search Optimization) & Compounding Trust Moats

Between 2024 and 2027, technical buyer discovery underwent its largest architectural discontinuity since PageRank replaced human-curated web directories. For two decades, B2B search operated as a **two-hop retrieval market**: a buyer queried an inverted index, scanned ten blue links, clicked three to five vendor pages, and synthesized a shortlist manually. In the **Answer Engine** regime—spanning ChatGPT Search, Perplexity, Claude Web Search, and Google AI Overviews / AI Mode—the synthesis step moves *upstream* into a Retrieval-Augmented Generation (RAG) pipeline. The buyer asks a multi-constraint engineering question (*"Compare Postgres CDC tools for sub-second Snowflake ingestion under USD 2k/mo with SOC 2 Type II and self-hosted VPC deployment"*), receives a pre-filtered three-vendor shortlist with inline citations, and clicks through only to verify pricing, documentation, or security posture.

This shift breaks classical Search Engine Optimization (SEO) assumptions in two non-obvious ways. First, **informational clicks collapse** even when your page retains organic rank #1, because the generative layer absorbs top-of-funnel definitions and how-to steps without sending a click. Second, **commercial citation concentration intensifies**: an AI answer engine rarely lists ten vendors; it surfaces two to four canonical candidates and discards the long tail. If your product is omitted from that synthesized shortlist, your landing page conversion rate is irrelevant—you never entered the buyer's consideration set.

We can formalize expected pipeline generated from Generative Engine Optimization (GEO / 生成式引擎优化) and Answer Engine Optimization (AEO) across an Ideal Customer Profile (ICP) prompt distribution $\mathcal{Q}_{\text{ICP}}$ as a five-stage conditional funnel:

$$
\mathbb{E}[\text{Pipeline}_{\text{GEO}}] = \sum_{q \in \mathcal{Q}_{\text{ICP}}} V_q \cdot P(\text{retrieved} \mid q) \cdot P(\text{cited} \mid \text{retrieved}, q) \cdot P(\text{recommended} \mid \text{cited}, q) \cdot \text{CTR}_{\text{cite}} \cdot \text{CVR}_{\text{visit}\to\text{SQL}} \cdot \text{ACV}
$$

Notice the structural separation between the middle three probabilities. Passing first-stage search retrieval ($P(\text{retrieved} \mid q)$) does not guarantee your passage survives reranking into the prompt context ($P(\text{cited})$); appearing in a trailing footnote does not guarantee the model recommends your brand verbatim as a primary fit ($P(\text{recommended})$). Conversely, when an AI engine *does* recommend your product verbatim after evaluating buyer constraints, the resulting visitor arrives pre-qualified—routinely converting to activated trials or Sales Qualified Leads (SQLs) at **$2\times\text{--}5\times$ the rate of traditional organic search**. Winning this channel is not a copywriting trick; it is an exercise in **information-retrieval engineering, structured entity resolution, off-site consensus building, and uncloneable trust moats**.

---

## 1. Retrieval & Grounding Physics of AI Answer Engines

Treating AI search as a black box leads engineering teams to cargo-cult legacy SEO tactics (keyword density stuffing, thin programmatic glossaries, link-wheel guest posts) that actively degrade visibility inside neural rerankers. To optimize deterministically, you must model the actual distributed retrieval-and-grounding pipeline executing behind every live answer.

### 1.1 End-to-End Answer-Engine RAG & Citation Pipeline

When a buyer submits a commercial or technical prompt, an answer engine first decides whether its **parametric weights (参数化知识)** suffice or whether the query demands **live web grounding (实时检索增强)**—which triggers automatically for comparative vendor selection, current pricing, recent software versions, benchmarks, and post-cutoff events. Once web search triggers, the prompt traverses seven distinct stages:

```html preview title="1 End-to-End Answer-Engine RAG & Citation Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 End-to-End Answer-Engine RAG &amp; Citation Pipeline</title>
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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>1 End-to-End Answer-Engine RAG &amp; Citation Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1676" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-geo-aeo-ai-search-and-trust-moats-0-title 04-geo-aeo-ai-search-and-trust-moats-0-desc">
        <title id="04-geo-aeo-ai-search-and-trust-moats-0-title">1 End-to-End Answer-Engine RAG &amp; Citation Pipeline</title>
        <desc id="04-geo-aeo-ai-search-and-trust-moats-0-desc">Architecture diagram for 1.1 End-to-End Answer-Engine RAG &amp; Citation Pipeline illustrating relationships across Buyer Multi-Constraint Prompt (e.g., Postgres CDC under USD 2k/mo + SOC 2), 1. Search Intent Classifier &amp; Qu</desc>
        <defs>
          <pattern id="04-geo-aeo-ai-search-and-trust-moats-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-geo-aeo-ai-search-and-trust-moats-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-geo-aeo-ai-search-and-trust-moats-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-geo-aeo-ai-search-and-trust-moats-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-geo-aeo-ai-search-and-trust-moats-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-geo-aeo-ai-search-and-trust-moats-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,148 V 168 H 484 V 212" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-geo-aeo-ai-search-and-trust-moats-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 421,296 V 308 Q 421,316 413,316 H 218 Q 210,316 210,324 V 392" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-geo-aeo-ai-search-and-trust-moats-0-arrow)"/>
        <path class="dd-line-muted" d="M 476,296 V 327 Q 476,332 471,332 H 471 Q 466,332 466,337 V 392" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-geo-aeo-ai-search-and-trust-moats-0-arrow)"/>
        <path class="dd-line-muted" d="M 531,296 V 340 Q 531,348 539,348 H 728 Q 736,348 736,356 V 392" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-geo-aeo-ai-search-and-trust-moats-0-arrow)"/>
        <path class="dd-line-muted" d="M 214,476 V 488 Q 214,496 222,496 H 428 Q 436,496 436,504 V 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-geo-aeo-ai-search-and-trust-moats-0-arrow)"/>
        <path class="dd-line-muted" d="M 470,476 V 504 Q 470,512 478,512 H 482 Q 490,512 490,520 V 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-geo-aeo-ai-search-and-trust-moats-0-arrow)"/>
        <path class="dd-line-muted" d="M 740,476 V 520 Q 740,528 732,528 H 552 Q 544,528 544,536 V 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-geo-aeo-ai-search-and-trust-moats-0-arrow)"/>
        <path class="dd-line-muted" d="M 494,672 V 689 Q 494,692 491,692 H 490 Q 487,692 487,695 V 736" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-geo-aeo-ai-search-and-trust-moats-0-arrow)"/>
        <path class="dd-line-muted" d="M 473,820 V 836 Q 473,840 477,840 H 478 Q 482,840 482,844 V 884" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-geo-aeo-ai-search-and-trust-moats-0-arrow)"/>
        <path class="dd-line-muted" d="M 482,984 V 1004 H 480 V 1048" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-geo-aeo-ai-search-and-trust-moats-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,1132 V 1196" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-geo-aeo-ai-search-and-trust-moats-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,1280 V 1344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-geo-aeo-ai-search-and-trust-moats-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,1428 V 1492" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-geo-aeo-ai-search-and-trust-moats-0-arrow)"/>
        <path data-motion-item data-step="1" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,148 V 168 H 484 V 212"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Buyer Multi-Constraint Prompt, 1. Search Intent Classifier &amp;">
          <rect class="dd-mask" x="364" y="48" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="48" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="386" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="480" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Buyer Multi-Constraint</text>
          <text class="dd-txt-ink" x="480" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Prompt</text>
          <text class="dd-txt-muted" x="480" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(e.g., Postgres CDC under USD 2k/mo +</text>
          <text class="dd-txt-muted" x="480" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SOC 2)</text>
          <rect class="dd-mask" x="364" y="212" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="212" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="218" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="227" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="250" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Search Intent Classifier</text>
          <text class="dd-txt-ink" x="480" y="265" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">&amp;</text>
          <text class="dd-txt-muted" x="480" y="283" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Query Fan-Out Planner</text>
          <text class="dd-wm-accent" x="588" y="290" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Sub-Query A: Category Shortlist, Sub-Query B: Pricing &amp; Limits, Sub-Que">
          <rect class="dd-mask" x="108" y="392" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="108" y="392" width="204" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="116" y="398" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="130" y="407" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="210" y="430" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sub-Query A: Category</text>
          <text class="dd-txt-ink" x="210" y="445" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shortlist</text>
          <text class="dd-txt-muted" x="210" y="463" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(best postgres cdc tools 2026)</text>
          <rect class="dd-mask" x="352" y="392" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="352" y="392" width="228" height="84" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="360" y="398" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="374" y="407" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="466" y="430" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sub-Query B: Pricing &amp;</text>
          <text class="dd-txt-ink" x="466" y="445" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Limits</text>
          <text class="dd-txt-muted" x="466" y="463" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(vendor X vs Y pricing throughput)</text>
          <rect class="dd-mask" x="620" y="392" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="620" y="392" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="628" y="398" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="642" y="407" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="736" y="431" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sub-Query C: Peer Consensus</text>
          <text class="dd-txt-muted" x="736" y="449" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(reddit hackernews postgres cdc</text>
          <text class="dd-txt-muted" x="736" y="462" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">issues)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 2. Hybrid First-Stage Retrieval">
          <rect class="dd-mask" x="368" y="572" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="572" width="228" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="578" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="394" y="587" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="482" y="611" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. Hybrid First-Stage</text>
          <text class="dd-txt-ink" x="482" y="626" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Retrieval</text>
          <text class="dd-txt-muted" x="482" y="644" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(BM25 Lexical + Dense Vector ANN +</text>
          <text class="dd-txt-muted" x="482" y="657" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Freshness)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 3. Reciprocal Rank Fusion (RRF)">
          <rect class="dd-mask" x="372" y="736" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="372" y="736" width="216" height="84" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="380" y="742" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="396" y="751" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="480" y="774" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. Reciprocal Rank Fusion</text>
          <text class="dd-txt-ink" x="480" y="789" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(RRF)</text>
          <text class="dd-txt-muted" x="480" y="807" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&amp; Domain Authority Prior</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 4. HTML Fetch, Boilerplate Strip, 5. Cross-Encoder Reranker">
          <rect class="dd-mask" x="368" y="884" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="884" width="228" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="890" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="899" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="482" y="923" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4. HTML Fetch, Boilerplate</text>
          <text class="dd-txt-ink" x="482" y="938" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Strip</text>
          <text class="dd-txt-muted" x="482" y="956" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&amp; Atomic Passage Chunking (200-500</text>
          <text class="dd-txt-muted" x="482" y="969" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">tok)</text>
          <rect class="dd-mask" x="372" y="1048" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="1048" width="216" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="1054" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="1063" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="1087" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">5. Cross-Encoder Reranker</text>
          <text class="dd-txt-muted" x="480" y="1105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Query-Passage Entailment &amp;</text>
          <text class="dd-txt-muted" x="480" y="1118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Information Gain)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: 6. Context Budget Packing">
          <rect class="dd-mask" x="372" y="1196" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="1196" width="216" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="1202" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="1211" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="1235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">6. Context Budget Packing</text>
          <text class="dd-txt-muted" x="480" y="1253" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Top 8-20 Passages + Entity</text>
          <text class="dd-txt-muted" x="480" y="1266" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Triangulation)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: 7. Grounded LLM Synthesis">
          <rect class="dd-mask" x="372" y="1344" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="1344" width="216" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="1350" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="1359" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="480" y="1383" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">7. Grounded LLM Synthesis</text>
          <text class="dd-txt-muted" x="480" y="1401" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&amp; Inline Verbatim Citation</text>
          <text class="dd-txt-muted" x="480" y="1414" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Attribution</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Final Answer: 2-4 Shortlisted Vendors">
          <rect class="dd-mask" x="392" y="1492" width="176" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="392" y="1492" width="176" height="100" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="400" y="1498" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="414" y="1507" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="480" y="1531" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Final Answer: 2-4</text>
          <text class="dd-txt-ink" x="480" y="1546" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shortlisted Vendors</text>
          <text class="dd-txt-muted" x="480" y="1564" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ Inline Citation Links +</text>
          <text class="dd-txt-muted" x="480" y="1577" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Comparison Table</text>
        </g>
        <line class="dd-rule" x1="40" y1="1624" x2="920" y2="1624" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1640" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="1652" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1660" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="1652" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1660" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="270" y="1652" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="1660" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-security" x="390" y="1652" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="410" y="1660" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-backend" x="520" y="1652" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="540" y="1660" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

Every failure to appear in an AI recommendation maps cleanly to a drop-off at one of these stages:

1. **Query Fan-Out (查询扇出) Mismatch**: Frontier search orchestration (Google AI Mode, ChatGPT Search, Perplexity Deep Research, Claude Web Search) decomposes a complex prompt into 3–12 parallel sub-queries covering category lists, pricing pages, documentation limits, and Reddit/HN peer sentiment. If your site only targets broad head terms and lacks structured pricing, integration, and constraint-specific pages, you miss the sub-queries that actually determine shortlist inclusion.
2. **Fetch & Extraction Drop**: Live retrieval fetchers enforce tight latency budgets (typically 800 ms–3,000 ms) and overwhelmingly parse **raw HTTP HTML without executing client-side JavaScript**. If your WAF challenges the bot with a CAPTCHA/403, or your React SPA returns an empty `<div id="root"></div>`, your page drops out at Stage 4 with zero passages extracted.
3. **Chunk-Boundary Context Loss**: HTML-to-Markdown extractors split documents along heading and block boundaries into 200–500 token passages. A paragraph that reads *"It outperforms legacy tools by 5x while keeping costs low"* loses its referent when detached from the page title and gets scored as low-salience fluff by the cross-encoder.
4. **Cross-Encoder & Consensus Rejection**: Even if retrieved, a vendor blog post making unverified superlative claims loses in Stage 5–6 to a passage backed by concrete metrics, reproducible test parameters, and corroborating third-party threads.

### 1.2 Hybrid Scoring, Reciprocal Rank Fusion & Passage Salience

Modern answer engines combine sparse lexical retrieval (**Okapi BM25**) with dense semantic embeddings inside a multi-retriever fusion layer. Understanding the math clarifies why *both* exact technical nomenclature and semantic clarity are non-negotiable.

First-stage lexical relevance scores exact term matches with term-frequency saturation ($k_1 \approx 1.2\text{--}2.0$) and document-length normalization ($b \approx 0.75$):

$$
\text{BM25}(q, d) = \sum_{t \in q} \text{IDF}(t) \cdot \frac{f(t, d) \cdot (k_1 + 1)}{f(t, d) + k_1 \cdot \left(1 - b + b \cdot \frac{|d|}{\text{avgdl}}\right)}, \qquad \text{IDF}(t) = \ln\!\left(\frac{N - n(t) + 0.5}{n(t) + 0.5} + 1\right)
$$

Dense retrieval computes vector similarity $\cos(\mathbf{e}_q, \mathbf{e}_p)$ between the query embedding and passage embeddings indexed in HNSW or IVF-PQ structures, capturing conceptual intent even when vocabulary diverges (e.g., matching *"zero-downtime schema evolution"* to *"expand-and-contract online DDL"*). Because lexical and dense scores live on incompatible scales, pipelines merge candidate lists via **Reciprocal Rank Fusion (RRF)** (Cormack et al., 2009):

$$
\text{RRF}(p) = \sum_{r \in \mathcal{R}} \frac{w_r}{k + \text{rank}_r(p)}, \qquad k = 60
$$

where $\mathcal{R}$ is the set of rankers (BM25, dense bi-encoder, freshness/recency index, entity-graph authority). A passage that ranks high on *both* exact technical terms (exact SKU names, RFC numbers, protocol versions, error strings, pricing units) and semantic framing climbs steeply in RRF, whereas cute marketing metaphors (*"Supercharge your data symphony"*) score poorly on both.

Following RRF, a **Cross-Encoder Reranker** jointly attends over `[CLS] query [SEP] passage [SEP]`. Unlike bi-encoders, cross-encoders directly measure **entailment and information density**: does this 300-token chunk actually answer the sub-query with verifiable facts, or is it 250 words of throat-clearing preamble? Empirical evaluation from the landmark **GEO study** (Aggarwal et al., KDD 2024, Princeton / Georgia Tech / Allen Institute / IIT Delhi) quantified this effect across generative engines:

- Adding **concrete quantitative statistics**, **authoritative source citations**, and **crisp domain-specific phrasing** lifted subjective impression and citation visibility by **30%–40%**.
- Legacy **keyword stuffing** *degraded* generative visibility by **~10%**, because cross-encoders and LLM generators penalize unnatural, low-entropy repetition.

> [!IMPORTANT]
> **Parametric Priors vs. Live RAG Grounding (Dual-Layer Visibility)**: Every commercial brand occupies two distinct representations inside an AI ecosystem. **Parametric memory** (baked into foundation model weights via pre-training and post-training corpora like Common Crawl, GitHub, Stack Exchange, and licensed datasets) dictates which brands the model *unpromptedly recalls* when generating query fan-out sub-queries (`"Compare Fivetran vs Airbyte vs Debezium"`). **Live RAG grounding** (fetched at inference time via search indexes) validates current pricing, specs, benchmarks, and peer sentiment. If you neglect parametric brand presence, you rarely enter brand-specific fan-out queries; if you neglect live RAG crawlability, the model hallucinates stale 2023 pricing or omits you from live comparative tables.

### 1.3 Answer-Engine Architecture Matrix (2026–2027)

Different answer engines rely on distinct crawl infrastructures, citation rules, and third-party weighting biases. Do not optimize solely for one engine's quirks:

| Answer Engine | Primary Search / Index Backbone | Live Web Crawler(s) | JS Execution on Retrieval | Outbound Attribution Signal | Dominant Source Biases |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ChatGPT Search** | OpenAI web index + Bing index + licensed feeds | `OAI-SearchBot` (index), `ChatGPT-User` (on-demand) | Minimal / raw HTML preferred | Appends `?utm_source=chatgpt.com` + `Referer: https://chatgpt.com/` | Official docs, authoritative comparison tables, G2/review hubs, Reddit, high-DR technical publications |
| **Perplexity (Sonar)** | Proprietary hybrid index + real-time web fetchers | `PerplexityBot` (index), `Perplexity-User` (on-demand) | Raw HTML; strict latency timeout | `Referer: https://www.perplexity.ai/` | Dense quantitative benchmarks, GitHub repos, Reddit/HN consensus, structured technical specs |
| **Claude Web Search** | Web search API + real-time page extraction | `Claude-SearchBot` (index), `Claude-User` (on-demand) | Raw HTML extraction | `Referer: https://claude.ai/` (varies by client/API) | Primary technical docs, RFCs, reproducible benchmarks, transparent architecture & pricing specs |
| **Google AI Overviews / AI Mode** | Core Google Search index + Knowledge Graph + Gemini fan-out | `Googlebot` (indexing & AIO; `Google-Extended` is training-only) | Full deferred Chromium WRS (slow queue) | `Referer: https://www.google.com/` (blended with organic; `#:~:text=` scroll-to-text fragments) | E-E-A-T authority, Schema.org Knowledge Graph alignment, Reddit/forum consensus, clean Core Web Vitals |

---

## 2. Actionable GEO / AEO Engineering Checklist

Converting retrieval physics into shipping code requires treating your public web surface (marketing site, `/docs`, `/pricing`, `/compare/*`, `/benchmarks/*`) as a **machine-first API for RAG pipelines** that simultaneously reads cleanly for Staff-engineer buyers.

### 2.1 Passage Architecture: Atomic Answers, Semantic Tables & Verifiable Benchmarks

Because Stage 4 chunks every page into self-contained passages before Stage 5 reranking, author every commercial and technical page around **chunk-level self-sufficiency (分块自洽性)**:

1. **Front-Loaded BLUF (Bottom Line Up Front) Answer Blocks**: Place a crisp 40–70 word direct answer immediately below every H2/H3 heading. Explicitly name the subject entity, the mechanism, and the quantitative boundary—never open a section with an anaphoric pronoun (*"It handles this seamlessly"*).
   - *Weak (loses context when chunked)*: `"Our platform solves this bottleneck with next-generation streaming intelligence that scales effortlessly as your team grows."`
   - *Strong (RAG-extractable atomic passage)*: `"PulseCDC streams PostgreSQL 14–17 logical replication (pgoutput) into Snowflake and BigQuery at median end-to-end latency of 420 ms (p99 1.3 s) on a 16-vCPU worker, priced at USD 0.12 per GB ingested with zero per-seat fees and SOC 2 Type II certification."`
2. **Semantic HTML Comparison Matrices (No Icon-Only Cells)**: When building `/compare/[competitor]` or feature-matrix pages, render native `<table>` elements with explicit `<thead>`, `<th scope="col">`, and `<th scope="row">`. Never communicate capabilities solely via `<svg>` checkmarks or color-coded dots: HTML-to-Markdown converters strip unlabeled SVGs into blank cells (`| | |`), erasing your differentiation from the RAG context window. Write explicit values (`"Native (pgoutput WAL)"`, `"Polling only (min 5 min)"`, `"USD 1,200/mo flat"`).
3. **Methodology-Anchored Quantitative Claims**: Every performance or cost figure must pair four fields inside the same paragraph or table row: **(a) metric + percentile**, **(b) workload/dataset**, **(c) hardware & software version**, and **(d) test date**. Cross-encoders and synthesis LLMs strongly prefer dated, falsifiable measurements (`"Measured 2026-09 on AWS c7i.4xlarge, Postgres 16.4, 100M rows"`) over undated adjectives.
4. **Honest Boundary & Trade-Off Statements**: Explicitly include a *"When NOT to choose [Product]"* subsection. Besides dramatically lifting buyer trust (as established in Module 03), boundary clauses map directly to constraint-based prompts (*"Does Tool X support Oracle 11g?"*), preventing negative hallucinations and increasing citation fidelity on the workloads you *do* win.

### 2.2 Authoritative JSON-LD Schema.org Entity Graph

While raw prose feeds dense passage embeddings, **JSON-LD (`application/ld+json`)** feeds deterministic Knowledge Graph entity resolution—linking your domain, organization, software product, technical documentation, pricing offers, and off-site identities (`sameAs`) into a single unambiguous entity graph.

Avoid spraying disconnected schema snippets across templates. Emit a unified `@graph` using stable `@id` fragment URIs (`#organization`, `#software`, `#article`, `#faq`) so every parser resolves references cleanly, and **strictly mirror visible page text** (embedding hidden FAQ text not rendered in the visible DOM violates structured-data spam guidelines):

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://pulsecdc.dev/#organization",
      "name": "PulseCDC",
      "url": "https://pulsecdc.dev",
      "logo": {
        "@type": "ImageObject",
        "url": "https://pulsecdc.dev/brand/logo-512.png",
        "width": 512,
        "height": 512
      },
      "foundingDate": "2024-03-01",
      "sameAs": [
        "https://github.com/pulsecdc/pulsecdc",
        "https://www.linkedin.com/company/pulsecdc",
        "https://www.g2.com/products/pulsecdc/reviews",
        "https://www.crunchbase.com/organization/pulsecdc",
        "https://www.wikidata.org/wiki/Q123456789"
      ]
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://pulsecdc.dev/#software",
      "name": "PulseCDC",
      "applicationCategory": "DeveloperApplication",
      "applicationSubCategory": "Change Data Capture & Data Integration",
      "operatingSystem": "Linux, Kubernetes, Docker, AWS VPC, GCP GKE",
      "softwareVersion": "2.4.1",
      "url": "https://pulsecdc.dev",
      "downloadUrl": "https://github.com/pulsecdc/pulsecdc/releases",
      "publisher": { "@id": "https://pulsecdc.dev/#organization" },
      "featureList": [
        "PostgreSQL 14-17 pgoutput logical replication",
        "Sub-second Snowflake Snowpipe Streaming and BigQuery Storage Write API",
        "Zero-downtime DDL schema evolution with dead-letter routing",
        "BYOC Kubernetes deployment with SOC 2 Type II compliance"
      ],
      "offers": [
        {
          "@type": "Offer",
          "name": "Open-Source Core (Apache-2.0)",
          "price": "0",
          "priceCurrency": "USD",
          "url": "https://pulsecdc.dev/pricing"
        },
        {
          "@type": "Offer",
          "name": "Team Cloud",
          "price": "499",
          "priceCurrency": "USD",
          "priceSpecification": {
            "@type": "UnitPriceSpecification",
            "price": "499",
            "priceCurrency": "USD",
            "referenceQuantity": {
              "@type": "QuantitativeValue",
              "value": 1,
              "unitCode": "MON"
            }
          },
          "description": "Includes 4 TB/month CDC ingestion; USD 0.12/GB metered overage",
          "url": "https://pulsecdc.dev/pricing"
        }
      ]
    },
    {
      "@type": "TechArticle",
      "@id": "https://pulsecdc.dev/benchmarks/postgres-to-snowflake-cdc-2026#article",
      "headline": "PostgreSQL to Snowflake CDC Benchmark: PulseCDC 2.4 vs Debezium vs Fivetran (2026)",
      "description": "Reproducible throughput, p99 end-to-end replication latency, WAL slot memory overhead, and monthly TCO across 100M-row OLTP workloads.",
      "datePublished": "2026-09-14T00:00:00Z",
      "dateModified": "2026-11-20T00:00:00Z",
      "author": {
        "@type": "Person",
        "name": "Elena Rostova",
        "jobTitle": "Principal Distributed Systems Engineer",
        "url": "https://pulsecdc.dev/authors/elena-rostova",
        "sameAs": ["https://github.com/erostova"]
      },
      "publisher": { "@id": "https://pulsecdc.dev/#organization" },
      "about": { "@id": "https://pulsecdc.dev/#software" },
      "mainEntityOfPage": "https://pulsecdc.dev/benchmarks/postgres-to-snowflake-cdc-2026"
    },
    {
      "@type": "FAQPage",
      "@id": "https://pulsecdc.dev/benchmarks/postgres-to-snowflake-cdc-2026#faq",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "What is PulseCDC p99 latency from PostgreSQL WAL commit to Snowflake queryable row?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "On a sustained 25,000 events/sec pgbench workload running on AWS c7i.4xlarge (PostgreSQL 16.4), PulseCDC 2.4.1 achieved 420 ms median and 1,310 ms p99 end-to-end commit-to-queryable latency using Snowpipe Streaming."
          }
        },
        {
          "@type": "Question",
          "name": "Does PulseCDC support Bring-Your-Own-Cloud (BYOC) deployment inside a private AWS VPC?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes. PulseCDC ships a single-binary Helm chart that executes the entire data plane inside the customer's AWS VPC or GCP project so row payloads never traverse vendor infrastructure."
          }
        }
      ]
    }
  ]
}
</script>
```

> [!TIP]
> **Schema Hygiene in Static & SSR Builds**: Validate every emitted JSON-LD payload in CI against `schema-dts` TypeScript types and run a build-time assertion confirming `dateModified` reflects real git commit timestamps (never auto-bumping `dateModified = new Date()` on every deploy, which search engines quickly detect and discount as freshness spoofing).

### 2.3 Rendering Physics: Zero JS-Only Content Hiding & Latency Budgets

The single most common engineering bug silently killing GEO visibility is **client-side content hiding**. Even in Next.js or Remix applications, teams routinely fetch pricing tiers inside `useEffect`, lazily mount comparison tabs only when clicked, or gate benchmark tables behind client-only charting libraries (`<canvas>` / Recharts SVG with no underlying HTML `<table>`).

Because `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Perplexity-User`, `Claude-SearchBot`, and `Claude-User` do **not** execute client-side JavaScript bundles during retrieval—and enforce aggressive socket read timeouts—any content missing from the initial HTTP `200 OK` HTML payload effectively does not exist to AI answer engines.

Enforce four non-negotiable rendering invariants:

1. **Full SSR or Static HTML (`output: 'export'` / ISR)**: All commercial copy, pricing tables, comparison matrices, documentation code blocks, and JSON-LD must serialize into the initial HTML byte stream.
2. **DOM-Present Interactive Components**: For tabs, accordions, and `<details>` disclosures, render all panel contents in the SSR HTML (using CSS visibility / `<details>` semantics) rather than conditionally unmounting inactive panels in React state.
3. **Sub-200 ms Edge TTFB**: Real-time user-triggered fetchers (`ChatGPT-User`, `Claude-User`, `Perplexity-User`) race against user-perceived response latency. Serve marketing, comparison, pricing, and documentation routes from CDN edge cache with `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400` and clean `ETag` / `Last-Modified` validators.
4. **Deterministic Non-JS Verification Gate**: Run an automated CI smoke check fetching critical routes as a raw HTTP client (zero JS execution) and asserting that core entity assertions, pricing numbers, and JSON-LD nodes appear verbatim:

```bash
#!/usr/bin/env bash
# scripts/verify_geo_ssr.sh — Verify zero JS-only hiding and sub-300ms TTFB for AI crawlers
set -euo pipefail

URL="${1:-https://pulsecdc.dev/pricing}"
UA="OAI-SearchBot/1.0; +https://openai.com/searchbot"

TMP_HTML=$(mktemp)
trap 'rm -f "$TMP_HTML"' EXIT

METRICS=$(curl -sS -L -A "$UA" \
  -H "Accept: text/html,application/xhtml+xml" \
  -o "$TMP_HTML" \
  -w "status=%{http_code} ttfb=%{time_starttransfer} total=%{time_total} bytes=%{size_download}" \
  "$URL")

echo "[GEO-SSR] $URL -> $METRICS"

# 1. Enforce HTTP 200 (catch accidental Cloudflare/WAF 403/429 bot challenges)
echo "$METRICS" | grep -q "status=200" || { echo "FAIL: Non-200 response for AI crawler"; exit 1; }

# 2. Verify JSON-LD structured entity graph exists in initial raw HTML
grep -q 'application/ld+json' "$TMP_HTML" || { echo "FAIL: Missing JSON-LD in raw HTML"; exit 1; }

# 3. Verify critical pricing/spec numbers are SSR-rendered, not hydrated via client fetch()
grep -Eq '(499|0\.12|SOC 2 Type II)' "$TMP_HTML" || { echo "FAIL: Key commercial facts missing from raw HTML"; exit 1; }

echo "[GEO-SSR] PASS: Raw HTML contains entity graph and commercial facts."
```

### 2.4 Crawler Policy (`robots.txt`), Bot Taxonomy & `llms.txt` Conventions

A widespread operational catastrophe occurs when security or DevOps teams flip a single CDN toggle ("Block All AI Scrapers") to protect proprietary content from model training—unknowingly blocking **live search indexers** and **user-triggered retrieval fetchers** at the same time. Blocking a *training* crawler opts you out of future foundation-model pre-training; blocking a *search* or *user-fetch* crawler deletes your brand from live buyer recommendations today.

Separate AI user-agents cleanly into **three operational tiers**:

| Crawler User-Agent | Operator | Functional Tier | Recommended B2B SaaS Policy | Verification Mechanism |
| :--- | :--- | :--- | :--- | :--- |
| **`OAI-SearchBot`** | OpenAI | **Live Search Indexing** (ChatGPT Search; explicitly excluded from foundation model training) | **ALLOW** on all public docs, pricing, benchmarks, comparisons | Published CIDR JSON (`openai.com/searchbot.json`) |
| **`ChatGPT-User`** | OpenAI | **User-Triggered Real-Time Fetch** (live browsing / actions initiated by a buyer) | **ALLOW** + low-latency CDN cache | Published CIDR JSON (`openai.com/chatgpt-user.json`) |
| **`GPTBot`** | OpenAI | **Foundation Model Training** | **ALLOW** for public B2B docs/positioning (builds parametric priors); disallow only proprietary paywalled datasets | Published CIDR JSON (`openai.com/gptbot.json`) |
| **`Claude-SearchBot`** | Anthropic | **Live Search Indexing** (improves Claude web search results) | **ALLOW** on all public commercial & technical surfaces | Anthropic published IP ranges / FCrDNS |
| **`Claude-User`** | Anthropic | **User-Triggered Real-Time Fetch** (explicit prompt fetch by Claude user) | **ALLOW** + fast edge TTFB | Anthropic published IP ranges |
| **`ClaudeBot`** | Anthropic | **Foundation Model Training** | **ALLOW** on public marketing/docs; disallow private/staging paths | Anthropic published IP ranges |
| **`PerplexityBot`** | Perplexity | **Live Search Indexing** | **ALLOW** on all public surfaces | Published CIDR JSON (`perplexity.ai/perplexitybot.json`) |
| **`Perplexity-User`** | Perplexity | **User-Triggered Real-Time Fetch** | **ALLOW** | Published CIDR JSON (`perplexity.ai/perplexity-user.json`) |
| **`Googlebot`** | Google | **Core Search + AI Overviews / AI Mode** | **ALLOW** (blocking removes you from Google entirely) | FCrDNS (`*.googlebot.com` / `*.google.com`) |
| **`Google-Extended`** | Google | **Gemini / Vertex AI Training Opt-Out Token** (does *not* impact Search or AI Overviews) | **ALLOW** if seeking parametric recall; **DISALLOW** only for strict IP/publisher licensing boundaries | `robots.txt` token only (uses Googlebot infra) |
| **`Applebot` / `Applebot-Extended`** | Apple | Search/Spotlight vs. Apple Intelligence training | **ALLOW** `Applebot`; policy-decide `Applebot-Extended` | FCrDNS (`*.applebot.apple.com`) |
| **`CCBot`** | Common Crawl | Open archival web corpus (upstream seed for open-weight models) | **ALLOW** on public docs/benchmarks | AWS EC2 `us-east-1` IP ranges (no dedicated `*.commoncrawl.org` FCrDNS; verify via AWS `ip-ranges.json` + UA) |

> [!WARNING]
> **The Cloudflare / WAF Silent Blackout**: Many B2B teams configure an open `robots.txt` yet receive zero AI search citations because their CDN WAF ("AI Labyrinth", "Bot Fight Mode", or managed ASN rules) intercepts `OAI-SearchBot`, `PerplexityBot`, or `Claude-SearchBot` with HTTP `403 Forbidden` or a JavaScript Managed Challenge before the request ever reaches origin. Always audit **edge WAF firewall events** for verified AI search bots—not just `robots.txt`.

Pair explicit `robots.txt` governance with an **`llms.txt`** index (the convention proposed by Jeremy Howard / `llmstxt.org`) and clean Markdown mirrors for coding agents and MCP doc fetchers:

<doc-tabs>
<doc-tab title="1. Production robots.txt (Search & Agent Friendly)">

```text
# /robots.txt — Explicit tiered governance for search, live AI retrieval, and training bots

# Core Search & AI Live Retrieval Indexers (Explicitly Allowed)
User-agent: Googlebot
User-agent: Bingbot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: Applebot
Allow: /
Disallow: /app/
Disallow: /api/internal/
Disallow: /auth/
Disallow: /billing/

# Foundation Model Training Crawlers
# Strategy for B2B SaaS: Allow public docs, pricing, and benchmarks so parametric
# weights learn accurate product facts. Under RFC 9309 Section 2.2.1, named User-agent
# groups do NOT inherit Disallow rules from User-agent: *, so repeat private paths explicitly.
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: CCBot
Allow: /
Allow: /docs/
Allow: /benchmarks/
Allow: /pricing
Allow: /compare/
Disallow: /app/
Disallow: /api/
Disallow: /auth/
Disallow: /billing/
Disallow: /search?

# Default fallback
User-agent: *
Allow: /
Disallow: /app/
Disallow: /api/internal/
Disallow: /auth/

Sitemap: https://pulsecdc.dev/sitemap-index.xml
```

</doc-tab>
<doc-tab title="2. Production /llms.txt (Agent & Docs Index)">

```markdown
# PulseCDC

> PulseCDC is a sub-second PostgreSQL-to-Warehouse Change Data Capture (CDC) engine built in Rust, supporting Apache-2.0 self-hosted core and BYOC Kubernetes cloud deployment with SOC 2 Type II compliance.

Key verified facts:
- Source engine: PostgreSQL 14-17 (`pgoutput` logical replication, zero triggers).
- Destinations: Snowflake (Snowpipe Streaming), BigQuery (Storage Write API), Apache Iceberg, Kafka.
- Pricing: Open-Source Core (USD 0); Team Cloud (USD 499/mo incl. 4 TB, USD 0.12/GB overage); Enterprise BYOC (custom annual, VPC data plane).
- Latency benchmark (2026-09, c7i.4xlarge, 25k events/s): 420 ms p50, 1,310 ms p99.

## Core Documentation
- [Architecture & WAL Decoding Internals](https://pulsecdc.dev/docs/architecture.md): How PulseCDC decodes pgoutput WAL frames with bounded heap memory.
- [Quickstart: Postgres to Snowflake in 5 Minutes](https://pulsecdc.dev/docs/quickstart-snowflake.md): CLI setup, logical slot config, and Snowpipe Streaming key-pair auth.
- [DDL Schema Evolution & Dead-Letter Queues](https://pulsecdc.dev/docs/schema-evolution.md): Exact behavior on ALTER TABLE, type widening, and breaking drops.

## Pricing, Security & Comparisons
- [Transparent Pricing & Volume Calculator](https://pulsecdc.dev/pricing.md): Flat platform tiers, per-GB metering math, and egress breakdown.
- [PulseCDC vs Debezium vs Fivetran Benchmark](https://pulsecdc.dev/benchmarks/postgres-to-snowflake-cdc-2026.md): Reproducible Docker harness, p99 latency, and TCO models.
- [Security Posture & BYOC Architecture](https://pulsecdc.dev/security.md): SOC 2 Type II scope, VPC data-plane isolation, encryption, and GDPR DPA.

## Optional
- [Full Concatenated Documentation](https://pulsecdc.dev/llms-full.txt): Single-file Markdown bundle of all public technical docs for IDE and agent context ingestion.
- [Changelog & Release Notes](https://pulsecdc.dev/changelog.md): Versioned release history and breaking-change notices.
```

</doc-tab>
<doc-tab title="3. Markdown Content Negotiation Middleware (Next.js / Edge)">

```typescript
// middleware.ts (or proxy.ts in Next.js 16+) — Serve clean Markdown when AI agents negotiate Accept: text/markdown
import { NextResponse, type NextRequest } from 'next/server';

const DOCS_PREFIXES = ['/docs', '/benchmarks', '/pricing', '/security'];

/** Parse RFC 9110 Accept quality weight (q-value) for an exact media type. */
function acceptQuality(acceptHeader: string, targetType: string): number {
  let best = 0;
  for (const rawPart of acceptHeader.split(',')) {
    const [mediaType, ...params] = rawPart.trim().toLowerCase().split(';');
    if (mediaType.trim() !== targetType) continue;
    const qParam = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    const q = qParam ? Number.parseFloat(qParam.slice(2)) : 1.0;
    if (!Number.isNaN(q) && q > best) best = q;
  }
  return best;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isDocRoute = DOCS_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  if (!isDocRoute || pathname.endsWith('.md')) {
    return NextResponse.next();
  }

  const accept = req.headers.get('accept') ?? '';
  const mdQuality = acceptQuality(accept, 'text/markdown');
  const htmlQuality = acceptQuality(accept, 'text/html');

  // Respect RFC 9110 q-values (e.g., "Accept: text/markdown, text/html;q=0.9, */*;q=0.8")
  if (mdQuality > 0 && mdQuality >= htmlQuality) {
    const mdUrl = req.nextUrl.clone();
    mdUrl.pathname = `${pathname.replace(/\/$/, '')}.md`;
    const res = NextResponse.rewrite(mdUrl);
    res.headers.set('Vary', 'Accept');
    res.headers.set('Content-Type', 'text/markdown; charset=utf-8');
    return res;
  }

  // CRITICAL: Emit Vary: Accept on the HTML branch too so CDNs do not poison
  // text/markdown agent fetches with cached browser HTML responses.
  const res = NextResponse.next();
  res.headers.set('Vary', 'Accept');
  return res;
}

export const config = {
  matcher: ['/docs/:path*', '/benchmarks/:path*', '/pricing', '/security'],
};
```

</doc-tab>
</doc-tabs>

> [!NOTE]
> **Honest Engineering Reality on `llms.txt`**: As of 2026, major consumer search crawlers (`Googlebot`, `OAI-SearchBot`, `PerplexityBot`) still treat clean SSR HTML, `sitemap.xml`, and Schema.org JSON-LD as their primary discovery backbone—not `llms.txt` alone. However, `llms.txt` and `.md` endpoints have become the **de facto integration standard for developer AI workflows** (Cursor, Claude Code, Windsurf, MCP documentation servers, and enterprise internal RAG bots). Generating `/llms.txt` and `/llms-full.txt` automatically at build time from your Markdown docs takes under 40 lines of script, costs zero ongoing maintenance, and pays compounding dividends across agentic developer adoption.

---

## 3. Off-Site Consensus & Entity Authority

A fatal mistake engineering founders make after completing an on-site GEO checklist is assuming their own domain can win AI recommendations single-handedly. Answer engines are trained via Reinforcement Learning from Human Feedback (RLHF) and grounded-citation rubrics to **distrust uncorroborated vendor self-promotion**. If `pulsecdc.dev` is the only domain on the internet claiming *"PulseCDC is the fastest Postgres CDC tool"*, the synthesis model either omits the claim entirely or hedges it into uselessness (*"According to the vendor's website..."*).

### 3.1 Multi-Source Consensus Triangulation Physics

When answering comparative commercial prompts (*"What is the most reliable self-hosted alternative to Fivetran?"*), query fan-out deliberately pulls from **independent corroboration clusters**—forums, code repositories, package registries, peer-review directories, and third-party engineering blogs. We can model the effective authority of entity $e$ for claim $c$ as a blend of first-party clarity and **time-decayed, cluster-diversified third-party consensus**:

$$
\mathcal{A}(e, c) = \alpha \cdot \text{Clarity}_{\text{1P}}(e, c) + (1 - \alpha) \cdot \sum_{k=1}^{K} \left( \max_{s \in \mathcal{C}_k} \big[ w_s \cdot \text{Polarity}(s, e, c) \cdot e^{-\lambda \Delta t_s} \big] \right) \cdot \ln\!\left(1 + |\mathcal{C}_k|\right)
$$

where $\mathcal{C}_k$ denotes independent domain clusters (e.g., Reddit, GitHub, Hacker News, G2, AWS Marketplace, independent engineering blogs), $w_s$ is the domain trust weight, $\text{Polarity}(s, e, c) \in [-1, +1]$ captures whether independent practitioners confirm or contradict the vendor's claim, and $\ln(1 + |\mathcal{C}_k|)$ reflects diminishing marginal returns within a single cluster. Ten repetitive PR wire syndications on low-trust press-release sites collapse into negligible weight; **one detailed migration postmortem on an independent engineering blog + one candid Hacker News thread + a 4.8/5 G2 profile with 30 verified reviews + an active GitHub repo** triangulate into an ironclad citation signal.

### 3.2 High-Weight Off-Site Corroboration Surfaces

Not all off-site mentions carry equal retrieval weight. Allocate engineering and DevRel energy proportionally to the seven surfaces that answer engines disproportionately retrieve and cite:

| Off-Site Surface | Why Answer Engines Weight It Heavily | Signals Extracted by RAG / Rerankers | Durable Engineering Play (Zero Spam) |
| :--- | :--- | :--- | :--- |
| **Reddit** (`r/dataengineering`, `r/devops`, `r/PostgreSQL`, `r/SaaS`) | High human-vetted comparative signal; explicit indexing/licensing partnerships across major AI search providers | Candid trade-offs, pricing complaints, real production failure modes, peer recommendations | Answer genuine troubleshooting threads with full affiliation disclosure (`"Disclosure: I'm an engineer on X"`); link reproducible gists, never landing pages |
| **Hacker News & Lobsters** | Highest signal-to-noise technical scrutiny on the web; heavily indexed in both parametric training corpora and live search | Architecture credibility, benchmark validity, founder technical competence, honest limitations | Ship `Show HN` launches backed by architecture deep-dives, open-source code, and live reproducible benchmarks; engage constructively with hard technical critiques |
| **GitHub** (Repos, READMEs, Releases, Discussions, Awesome Lists) | Primary source of truth for developer tooling; structured metadata (stars, commit cadence, license, issue close velocity) | Ecosystem maturity, SDK language support, breaking changes, enterprise adoption clues | Keep `README.md` structurally aligned with your `/docs` positioning; maintain clean `CHANGELOG.md` and fast maintainer response times on high-intent issues |
| **Review & Cloud Marketplaces** (G2, Gartner Peer Insights, AWS/GCP Marketplace) | Structured commercial metadata (segment fit, pricing sentiment, pros/cons, compliance tags) targeted directly by B2B fan-out queries | Mid-market vs. enterprise fit, support SLA reality, hidden cost complaints, competitor switching pairs | Trigger lightweight review requests automatically right after a customer's **first verified production milestone** (never incentivized spam); keep AWS/GCP Marketplace specs synchronized |
| **Ecosystem & Partner Docs** (Postgres Wiki, Snowflake Partners, CNCF Landscape, Terraform Registry) | High domain authority + unambiguous canonical entity association (`PulseCDC` co-occurring with `Snowflake` and `PostgreSQL`) | Verified integration compatibility, production readiness, category taxonomy placement | Contribute high-craft native Terraform providers, Helm charts, and official integration tutorials upstream to partner documentation hubs |
| **Independent Engineering Blogs & Conference Talks** | Unbiased practitioner validation; high information gain compared to vendor marketing copy | Real migration deltas (cost/latency before vs. after), operational gotchas | Co-author technical migration teardowns with design partners (engineer-to-engineer, published on *their* engineering blog with real graphs) |
| **Canonical Knowledge Graphs** (Wikidata, Crunchbase, OpenCorporates, PyPI/npm/crates.io) | Resolves entity ambiguity (`sameAs` linkage) when multiple projects share similar names | Exact founding year, headquarters, package download velocity, category classification | Maintain consistent brand naming, domain, description, and cross-linked `sameAs` URLs across all registries |

> [!WARNING]
> **The Permanent Poisoning Effect of Astroturfing**: Buying fake Reddit accounts, running undisclosed sock-puppet comments, or flooding G2 with templated AI-generated reviews creates asymmetric catastrophic downside in the GEO era. Technical communities rapidly expose astroturfing in high-engagement callout threads—and because answer engines index and summarize those threads verbatim, your brand inherits a permanent AI caveat (*"Note: Several Reddit and Hacker News users have flagged Vendor X for undisclosed promotional accounts"*). Never trade long-term entity trust for short-term comment volume.

### 3.3 Playbook: Building Citeable Technical Artifacts People Naturally Reference

<doc-steps>
<doc-step title="Step 1: Map Your Category's 'Unanswered Quantitative Questions'">

Audit the top 30 technical objections and comparative questions your prospects ask in discovery calls, GitHub Issues, and niche subreddits where existing web results are outdated, vague, or vendor-biased (e.g., *"What is the actual Snowflake credit burn of Snowpipe Streaming vs COPY INTO at 5k vs 50k rows/sec?"*).

</doc-step>
<doc-step title="Step 2: Publish an Open, Reproducible Reference Artifact">

Build a standalone, Apache-2.0 or MIT repository containing the benchmark harness, Terraform/Docker setup, raw CSV/JSON measurements, and an honest technical write-up. Include at least two incumbents fairly—and document the exact parameter regimes where an incumbent beats your product.

</doc-step>
<doc-step title="Step 3: Distribute Into High-Trust Peer Graphs (Technical Value First)">

Share the methodology and raw findings on Hacker News, relevant subreddits, and specialized Discord/Slack engineering communities as a technical post—not a product pitch. Invite engineers to submit PRs tuning competitor configurations. When a competitor's engineer submits a tuning PR and you merge it and re-run the benchmark, your credibility skyrockets both with humans and in indexed comment threads.

</doc-step>
<doc-step title="Step 4: Cross-Link Into Your Canonical Entity Graph">

Link the GitHub benchmark repo, the canonical `/benchmarks/...` page (with `TechArticle` + `SoftwareApplication` JSON-LD), your `/llms.txt`, and partner integration docs bidirectionally so answer engines fuse first-party specs and third-party community discussion onto the exact same entity node.

</doc-step>
</doc-steps>

---

## 4. Compounding Trust Moats in an AI-Slop Market

As established in Module 00, when frontier coding agents drive the marginal cost of software synthesis and generic marketing copy toward zero ($\text{MC}_{\text{code}} \to 0$, $\text{MC}_{\text{content}} \to 0$), every surface signal that can be generated in an afternoon suffers rapid inflation and collapses to zero trust value. Buyers and AI retrieval systems alike face a flood of **AI-slop lookalikes**: glossy Tailwind landing pages, fabricated "10x faster" badges, synthetic blog farms, and opaque "Book a Demo" walls.

Durable defensibility migrates to **high-replication-cost, verifiable trust artifacts**—assets that require real production runtime, real engineering scars, real open-source community scrutiny, and genuine commercial transparency to produce. Crucially, the exact same trust assets that convert skeptical VP Engineering and CISO buyers simultaneously serve as the **highest-salience citation magnets** for AI answer engines:

```html preview title="Compounding Trust Moats in an AI-Slop Market"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Compounding Trust Moats in an AI-Slop Market</title>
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
      max-width: 1616px;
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
    svg { display: block; width: 100%; min-width: 1616px; }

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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>Compounding Trust Moats in an AI-Slop Market</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1616 544" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-geo-aeo-ai-search-and-trust-moats-1-title 04-geo-aeo-ai-search-and-trust-moats-1-desc">
        <title id="04-geo-aeo-ai-search-and-trust-moats-1-title">Compounding Trust Moats in an AI-Slop Market</title>
        <desc id="04-geo-aeo-ai-search-and-trust-moats-1-desc">Architecture diagram for 4. Compounding Trust Moats in an AI-Slop Market illustrating relationships across Open-Source Core &amp; Local-First CLI Wedge, Git-Versioned Reproducible Benchmark Harnesses, Radical Pricing Transpa</desc>
        <defs>
          <pattern id="04-geo-aeo-ai-search-and-trust-moats-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-geo-aeo-ai-search-and-trust-moats-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-geo-aeo-ai-search-and-trust-moats-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-geo-aeo-ai-search-and-trust-moats-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-geo-aeo-ai-search-and-trust-moats-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-geo-aeo-ai-search-and-trust-moats-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 276,130 H 324 Q 332,130 332,138 V 400 Q 332,408 340,408 H 660 Q 668,408 668,400 V 242 Q 668,234 676,234 H 764" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-geo-aeo-ai-search-and-trust-moats-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 940,238 H 972 Q 976,238 976,234 V 234 Q 976,230 980,230 H 1072" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-geo-aeo-ai-search-and-trust-moats-1-arrow)"/>
        <path class="dd-line-muted" d="M 1260,242 H 1288 Q 1296,242 1296,234 V 234 Q 1296,226 1304,226 H 1392" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-geo-aeo-ai-search-and-trust-moats-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 276,130 H 324 Q 332,130 332,138 V 400 Q 332,408 340,408 H 660 Q 668,408 668,400 V 242 Q 668,234 676,234 H 764"/>
        <rect class="dd-mask" x="450" y="415" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="500" y="424" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MULTI-SOURCE TR…</text>
        <rect class="dd-mask" x="962" y="211" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1012" y="220" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VERBATIM SHORTL…</text>
        <rect class="dd-mask" x="1282" y="207" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1332" y="216" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VERIFIES CLAIMS…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Open-Source Core &amp;, Git-Versioned Reproducible, Off-Site Independent">
          <rect class="dd-mask" x="100" y="200" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="100" y="200" width="168" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="108" y="206" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="124" y="215" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="184" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Open-Source Core &amp;</text>
          <text class="dd-txt-muted" x="184" y="255" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local-First CLI Wedge</text>
          <rect class="dd-mask" x="72" y="304" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="72" y="304" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="80" y="310" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="94" y="319" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="184" y="341" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Git-Versioned Reproducible</text>
          <text class="dd-txt-muted" x="184" y="359" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Benchmark Harnesses</text>
          <rect class="dd-mask" x="96" y="96" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="96" y="96" width="180" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="104" y="102" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="118" y="111" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="186" y="133" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Off-Site Independent</text>
          <text class="dd-txt-muted" x="186" y="151" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Consensus Graph</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Radical Pricing Transparency &amp;, Blameless Public Postmortems &amp;, Public ">
          <rect class="dd-mask" x="428" y="80" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="428" y="80" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="436" y="86" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="450" y="95" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="530" y="118" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Radical Pricing</text>
          <text class="dd-txt-ink" x="530" y="133" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Transparency &amp;</text>
          <text class="dd-txt-muted" x="530" y="151" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Deterministic Cost Calculators</text>
          <rect class="dd-mask" x="436" y="200" width="184" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="436" y="200" width="184" height="84" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="444" y="206" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="462" y="215" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="528" y="238" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Blameless Public</text>
          <text class="dd-txt-ink" x="528" y="253" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Postmortems &amp;</text>
          <text class="dd-txt-muted" x="528" y="271" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Live Reliability Telemetry</text>
          <rect class="dd-mask" x="436" y="320" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="436" y="320" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="444" y="326" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="458" y="335" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="530" y="357" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Public Trust Center</text>
          <text class="dd-txt-muted" x="530" y="375" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(SOC 2, BYOC Diagrams, ZDR)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Answer-Engine RAG &amp;">
          <rect class="dd-mask" x="764" y="200" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="764" y="200" width="176" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="772" y="206" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="788" y="215" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="852" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Answer-Engine RAG &amp;</text>
          <text class="dd-txt-muted" x="852" y="255" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Parametric Memory Priors</text>
          <text class="dd-wm-accent" x="932" y="262" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: High-Intent Technical Buyers">
          <rect class="dd-mask" x="1072" y="192" width="188" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1072" y="192" width="188" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1080" y="198" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1094" y="207" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1166" y="230" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">High-Intent Technical</text>
          <text class="dd-txt-ink" x="1166" y="245" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Buyers</text>
          <text class="dd-txt-muted" x="1166" y="263" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Pre-Qualified Visits)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 2x-5x Conversion &amp;">
          <rect class="dd-mask" x="1392" y="200" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1392" y="200" width="168" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1400" y="206" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1414" y="215" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1476" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2x-5x Conversion &amp;</text>
          <text class="dd-txt-muted" x="1476" y="255" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Shorter Security Review</text>
        </g>
        <line class="dd-rule" x1="40" y1="492" x2="1576" y2="492" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="508" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="520" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="520" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-optional" x="265" y="520" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="285" y="528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-focal" x="390" y="520" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="410" y="528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 4.1 Anatomy of the Five Compounding Trust Moats

#### 1. Open-Source Core & Local-First CLI Wedge
In an era of brittle "weekend AI wrappers," publishing an inspectable Apache-2.0/MIT core, SDK, or single-binary CLI collapses buyer skepticism faster than any sales deck. Engineers can run `brew install pulsecdc && pulsecdc bench --local` in 90 seconds without talking to an SDR. From a GEO perspective, an active GitHub repository generates structured release history, issue-resolution proof, Stack Overflow / Reddit troubleshooting trails, and package registry download curves that closed-source competitors cannot manufacture.

#### 2. Public Reproducible Benchmarks (The Falsifiability Moat)
Most vendor benchmarks are unverified bar charts with truncated y-axes. A **reproducible benchmark moat** publishes:
- Pinned versions of every tested system (`PulseCDC 2.4.1`, `Debezium 2.7.3.Final`, `PostgreSQL 16.4`).
- Exact cloud instance SKUs, kernel/filesystem settings (`c7i.4xlarge`, `ext4`, `nvme`, `shared_buffers=8GB`).
- One-command execution (`make bench-all`) producing raw latency histograms (`p50`, `p95`, `p99`, `p99.9`), peak RSS memory, CPU utilization, and **dollar cost per million events**.
- Explicit disclosure of failure regimes where your system is *not* optimal.

Falsifiability is the ultimate anti-slop filter: an AI wrapper cannot fake a reproducible benchmark repository because the first engineer who runs `make bench-all` will expose the discrepancy publicly.

#### 3. Radical Pricing Transparency & Interactive Cost Calculators
Hiding B2B pricing behind `"Contact Sales"` used to be standard enterprise sales theater. Under AI search, opaque pricing is actively self-sabotaging:
- When a buyer prompts *"Best observability or CDC tools under USD 2,000/month"*, answer engines filter for vendors with **explicit, parseable pricing tiers and unit formulas**. Opaque vendors either get excluded or suffer wildly inaccurate third-party estimates scraped from angry forum posts.
- Pair a clean, SSR-rendered pricing table (with explicit metered overage rates and enterprise tier boundaries from Module 01) with a **client-interactive, URL-shareable TCO calculator** (whose default reference scenarios are *also* pre-rendered in static HTML tables so crawlers index concrete dollar outputs for common workloads like 1 TB/mo, 10 TB/mo, and 100 TB/mo).

#### 4. Blameless Public Technical Postmortems & Engineering Candor
Following the operational precedent set by Cloudflare, Stripe, Fly.io, and GitHub, publishing thorough, blameless **Root Cause Analyses (RCAs)** after significant production incidents builds disproportionate authority. A genuine postmortem—complete with exact failure timelines, flamegraphs, lock-contention traces, blast-radius quantification, and structural architectural fixes—proves two things simultaneously: **(a) you operate at real production scale**, and **(b) your engineering leadership tells the truth under pressure**. Postmortems routinely earn thousands of authentic organic views, backlinks, and Hacker News discussions, elevating domain authority across every adjacent commercial query.

#### 5. Verifiable Security & Architecture Transparency
Enterprise buyers frequently ask AI assistants *"Is [Vendor] SOC 2 Type II compliant, does it support EU data residency, and does it train models on customer data?"* Publish a crawlable, un-gated public `/security` overview (linked to your gated Trust Center NDA bundle from Module 02) explicitly stating:
- Current certification scope & audit window (SOC 2 Type II, ISO 27001, HIPAA BAA eligibility).
- Concrete data-flow boundaries (control plane vs. BYOC data plane, encryption ciphers AES-256-GCM / TLS 1.3).
- Subprocessor list with exact geographic regions and Zero Data Retention (ZDR) AI provider agreements.

### 4.2 Cloneable Surface Signals vs. Compounding Trust Moats

| Dimension | Cloneable Surface Signal (AI-Slop Parity) | Compounding Trust Moat (High Replication Cost) | Half-Life | GEO Citation Impact |
| :--- | :--- | :--- | :---: | :--- |
| **Product Claims** | `"10x faster AI-powered pipeline"` hero copy | Git-versioned `make bench` repo with raw p99 histograms & cloud SKU cost math | Years (refreshed per major release) | Very High (cited verbatim in comparative answers) |
| **SEO / Content** | 500 LLM-generated glossary posts (`"What is CDC?"`) | 25 deep architecture teardowns, real migration case studies, & verified BoFU matrices | Years (compounding backlinks) | High (survives information-gain reranking) |
| **Pricing** | `"Custom Enterprise Pricing — Book a Call"` | Transparent unit pricing + interactive TCO calculator + pre-rendered workload tables | Continuous | High (wins budget-constrained buyer prompts) |
| **Credibility** | Generic stock logos & unattributed 1-line quotes | Named engineering postmortems, public status history, live GitHub issue velocity | Years | Very High (drives multi-source off-site consensus) |
| **Security** | `"Enterprise-grade security"` footer badge | Public `/security` architecture spec, subprocessor table, ZDR contract clauses, SOC 2 Type II | Annual renewal | Medium–High (eliminates procurement disqualification) |

---

## 5. Measuring GEO, Share-of-Model & Funnel Attribution

Traditional web analytics breaks under AI discovery because of the **Dark AI Traffic (暗流量)** gap. A Staff engineer asks Perplexity or Claude to shortlist Postgres CDC vendors on Tuesday afternoon, reads your cited latency metrics directly inside the chat window without clicking a citation link, discusses the shortlist in internal Slack on Wednesday, and types `pulsecdc.dev` directly into Chrome on Thursday. Standard last-click attribution classifies that high-intent buyer as `Direct / (none)`—hiding the true ROI of your GEO and trust-moat investments.

Solving attribution requires **four complementary instrumentation layers**: (1) synthetic **Share-of-Model** eval harnesses, (2) **edge server-log AI crawler analytics**, (3) **self-reported attribution (HDYHAU)**, and (4) **PostHog cohort activation & revenue tracking**.

### 5.1 Share-of-Model (SoM), Weighted Reciprocal Rank & Citation Accuracy

Never evaluate GEO performance by typing one prompt into ChatGPT once a month. Because LLM decoding and live search fan-out are stochastic, single-shot checks have massive variance. Instead, run a versioned, stratified prompt evaluation suite $\mathcal{P}$ weekly across target engines (ChatGPT Search, Perplexity, Claude Web Search, Google AI Mode), executing $K \ge 5$ independent runs per prompt:

- **Share of Model ($\text{SoM}$)**: Fraction of trials where your brand $b$ appears in the recommended shortlist:

$$
\text{SoM}(b) = \frac{1}{|\mathcal{P}| \cdot K} \sum_{p \in \mathcal{P}} \sum_{k=1}^{K} \mathbb{I}\!\left[b \in \text{Recommended}(p, k)\right]
$$

- **Weighted Reciprocal Rank ($\text{WRR}$)**: Rewards appearing #1 or #2 in a shortlist rather than buried #6:

$$
\text{WRR}(b) = \frac{1}{|\mathcal{P}| \cdot K} \sum_{p \in \mathcal{P}} \sum_{k=1}^{K} \frac{\mathbb{I}\!\left[b \in \text{RankList}(p, k)\right]}{\text{rank}_{p,k}(b)}
$$

- **Citation Accuracy Rate ($\text{CAR}$)**: Fraction of brand mentions whose stated pricing, capabilities, and compliance claims are factually accurate (detecting **commercial hallucinations**, such as an engine claiming your product lacks SOC 2 or still uses an obsolete 2024 pricing model).
- **Wilson 95% Confidence Interval**: Prevents teams from over-reacting to week-over-week stochastic noise on small prompt sets ($n = |\mathcal{P}| \cdot K$, $z = 1.96$):

$$
p_{\text{Wilson}} = \frac{\hat{p} + \frac{z^2}{2n} \pm z\sqrt{\frac{\hat{p}(1-\hat{p})}{n} + \frac{z^2}{4n^2}}}{1 + \frac{z^2}{n}}
$$

#### Production Share-of-Model Scoring & Drift Monitor (Python)

```python
#!/usr/bin/env python3
"""geo_som_eval.py — Score Share-of-Model (SoM), WRR, Citation Share, and Wilson 95% CIs."""
from __future__ import annotations

import json
import math
import re
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlparse


@dataclass(frozen=True)
class TrialRecord:
    prompt_id: str
    intent_bucket: str          # "category_shortlist" | "competitor_alt" | "constraint_fit"
    engine: str                 # "chatgpt_search" | "perplexity" | "claude_search" | "google_aio"
    response_text: str
    cited_urls: list[str]
    ordered_brands: list[str]   # Parsed top-to-bottom shortlist from response_text
    factual_errors: list[str]   # Judge-verified hallucinated pricing/spec claims about target brand


def wilson_ci(successes: int, n: int, z: float = 1.96) -> tuple[float, float]:
    """Compute Wilson score confidence interval for binomial proportion."""
    if n == 0:
        return (0.0, 0.0)
    p_hat = successes / n
    denom = 1.0 + (z * z) / n
    center = (p_hat + (z * z) / (2.0 * n)) / denom
    margin = (z / denom) * math.sqrt((p_hat * (1.0 - p_hat) / n) + (z * z) / (4.0 * n * n))
    return (max(0.0, center - margin), min(1.0, center + margin))


def evaluate_brand(
    trials: list[TrialRecord],
    target_brand: str,
    target_domain: str,
) -> dict[str, dict[str, float | int | list[float]]]:
    brand_lower = target_brand.lower()
    domain_lower = target_domain.lower().removeprefix("www.")

    by_engine: dict[str, list[TrialRecord]] = {}
    for t in trials:
        by_engine.setdefault(t.engine, []).append(t)

    report: dict[str, dict[str, float | int | list[float]]] = {}
    for engine, group in sorted(by_engine.items()):
        n = len(group)
        recommended_hits = 0
        cited_1p_hits = 0
        wrr_sum = 0.0
        accurate_mentions = 0

        for rec in group:
            norm_brands = [b.lower() for b in rec.ordered_brands]
            mentioned = brand_lower in norm_brands or bool(
                re.search(rf"\b{re.escape(brand_lower)}\b", rec.response_text, re.IGNORECASE)
            )
            if mentioned:
                recommended_hits += 1
                if not rec.factual_errors:
                    accurate_mentions += 1
                if brand_lower in norm_brands:
                    rank = norm_brands.index(brand_lower) + 1
                    wrr_sum += 1.0 / rank

            hosts = {
                (urlparse(u).hostname or "").lower().removeprefix("www.")
                for u in rec.cited_urls
            }
            if any(h == domain_lower or h.endswith(f".{domain_lower}") for h in hosts if h):
                cited_1p_hits += 1

        som = recommended_hits / n if n else 0.0
        ci_low, ci_high = wilson_ci(recommended_hits, n)
        report[engine] = {
            "trials": n,
            "share_of_model": round(som, 4),
            "som_ci_95": [round(ci_low, 4), round(ci_high, 4)],
            "weighted_reciprocal_rank": round(wrr_sum / n, 4) if n else 0.0,
            "first_party_citation_rate": round(cited_1p_hits / n, 4) if n else 0.0,
            "factual_accuracy_on_mentions": (
                round(accurate_mentions / recommended_hits, 4) if recommended_hits else 0.0
            ),
        }
    return report


if __name__ == "__main__":
    raw = json.loads(Path("evals/weekly_geo_trials.json").read_text(encoding="utf-8"))
    records = [TrialRecord(**item) for item in raw]
    summary = evaluate_brand(records, target_brand="PulseCDC", target_domain="pulsecdc.dev")
    print(json.dumps(summary, indent=2))
```

### 5.2 Edge Server-Log AI Crawler & Referral Analytics

Client-side browser telemetry (Google Analytics, PostHog JS, Segment) is structurally blind to AI crawlers because crawlers rarely execute JavaScript. Monitor crawl health directly from **edge CDN / reverse-proxy access logs** (Cloudflare Logpush, AWS CloudFront Real-Time Logs, Fastly, or NGINX JSON logs) ingested into ClickHouse, BigQuery, or PostgreSQL.

> [!IMPORTANT]
> **Always Verify Crawler Identity Before Trusting User-Agent Strings**: Scrapers routinely spoof `OAI-SearchBot` or `Googlebot` User-Agent headers to bypass rate limits. During log enrichment (or at the CDN edge via Cloudflare's verified-bot classification / CIDR lookup tables), cross-check `client_ip` against published provider JSON ranges (`openai.com/searchbot.json`, `perplexity.ai/perplexitybot.json`, Anthropic/Google published CIDRs) and tag rows with `is_verified_bot = TRUE`.

```sql
-- PostgreSQL 14+ Edge Log Audit (for ClickHouse, substitute countIf() and quantile(0.95)()):
-- Diagnose AI crawler coverage, WAF false-positive blocks (403/429), and origin TTFB p95
WITH classified_requests AS (
  SELECT
    date_trunc('day', event_ts) AS day,
    request_path,
    http_status,
    origin_ttfb_ms,
    CASE
      WHEN user_agent ILIKE '%OAI-SearchBot%'    AND is_verified_bot THEN 'OAI-SearchBot (Index)'
      WHEN user_agent ILIKE '%ChatGPT-User%'     AND is_verified_bot THEN 'ChatGPT-User (Live Fetch)'
      WHEN user_agent ILIKE '%GPTBot%'           AND is_verified_bot THEN 'GPTBot (Training)'
      WHEN user_agent ILIKE '%PerplexityBot%'    AND is_verified_bot THEN 'PerplexityBot (Index)'
      WHEN user_agent ILIKE '%Perplexity-User%'  AND is_verified_bot THEN 'Perplexity-User (Live Fetch)'
      WHEN user_agent ILIKE '%Claude-SearchBot%' AND is_verified_bot THEN 'Claude-SearchBot (Index)'
      WHEN user_agent ILIKE '%Claude-User%'      AND is_verified_bot THEN 'Claude-User (Live Fetch)'
      WHEN user_agent ILIKE '%ClaudeBot%'        AND is_verified_bot THEN 'ClaudeBot (Training)'
      ELSE NULL
    END AS ai_crawler
  FROM edge_access_logs
  WHERE event_ts >= NOW() - INTERVAL '30 days'
)
SELECT
  ai_crawler,
  COUNT(*) AS total_fetches,
  COUNT(DISTINCT request_path) AS distinct_urls_crawled,
  ROUND(100.0 * COUNT(*) FILTER (WHERE http_status = 200) / COUNT(*), 2) AS pct_http_200,
  COUNT(*) FILTER (WHERE http_status IN (403, 429)) AS waf_blocked_requests,
  COUNT(*) FILTER (WHERE http_status >= 500) AS server_5xx_errors,
  ROUND(PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY origin_ttfb_ms)::numeric, 1) AS ttfb_p95_ms
FROM classified_requests
WHERE ai_crawler IS NOT NULL
GROUP BY ai_crawler
ORDER BY total_fetches DESC;
```

Watch three early-warning operational alerts from this table:
1. **`waf_blocked_requests > 0`** on `OAI-SearchBot`, `PerplexityBot`, or `Claude-SearchBot`: indicates a CDN/WAF rule regression silently choking your live AI visibility.
2. **`ttfb_p95_ms > 1000`** on `ChatGPT-User`, `Claude-User`, or `Perplexity-User`: indicates live user-fetch timeouts—add edge caching immediately.
3. **Surge in `ChatGPT-User` / `Claude-User` / `Perplexity-User` fetches on `/pricing` and `/compare/*`**: acts as a **leading buyer-intent signal** (often preceding enterprise demo requests by 3–14 days).

### 5.3 Closing the Attribution Loop: Self-Reported HDYHAU + PostHog Cohort Instrumentation

To bridge clickable AI citations and dark-traffic direct visits into actual revenue attribution, combine **immutable first-touch referrer capture** with a single low-friction **"How did you hear about us?" (HDYHAU)** onboarding prompt, piped into **PostHog** (or your warehouse) so you can compare **activation, retention, and ACV by acquisition channel**.

<doc-tabs>
<doc-tab title="1. PostHog First-Touch AI Attribution & HDYHAU Instrumentation (TypeScript)">

```typescript
// lib/analytics/geo-attribution.ts
import posthog from 'posthog-js';

export type AcquisitionChannel =
  | 'ai_chatgpt'
  | 'ai_perplexity'
  | 'ai_claude'
  | 'ai_gemini_google'
  | 'ai_other'
  | 'organic_search'
  | 'community_hn_reddit'
  | 'github_oss'
  | 'direct_or_unknown';

const AI_REFERRER_MAP: Array<[RegExp, AcquisitionChannel]> = [
  [/(?:^|\.)(chatgpt\.com|chat\.openai\.com)$/i, 'ai_chatgpt'],
  [/(?:^|\.)perplexity\.ai$/i, 'ai_perplexity'],
  [/(?:^|\.)claude\.ai$/i, 'ai_claude'],
  [/(?:^|\.)(gemini\.google\.com|copilot\.microsoft\.com)$/i, 'ai_gemini_google'],
  [/(?:^|\.)(you\.com|phind\.com|kagi\.com)$/i, 'ai_other'],
];

function parseHostSafe(rawUrl: string): string | null {
  if (!rawUrl) return null;
  try {
    return new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function classifyLandingTouch(urlStr: string, referrerStr: string): {
  channel: AcquisitionChannel;
  utmSource: string | null;
  referrerHost: string | null;
} {
  let utmSource: string | null = null;
  try {
    utmSource = new URL(urlStr).searchParams.get('utm_source')?.toLowerCase() ?? null;
  } catch {
    utmSource = null;
  }
  const referrerHost = parseHostSafe(referrerStr);

  // ChatGPT Search explicitly appends ?utm_source=chatgpt.com even when Referer is stripped
  if (utmSource === 'chatgpt.com' || utmSource === 'chatgpt') {
    return { channel: 'ai_chatgpt', utmSource, referrerHost };
  }
  if (utmSource === 'perplexity' || utmSource === 'perplexity.ai') {
    return { channel: 'ai_perplexity', utmSource, referrerHost };
  }
  if (utmSource === 'claude' || utmSource === 'claude.ai') {
    return { channel: 'ai_claude', utmSource, referrerHost };
  }

  if (referrerHost) {
    for (const [pattern, channel] of AI_REFERRER_MAP) {
      if (pattern.test(referrerHost)) {
        return { channel, utmSource, referrerHost };
      }
    }
    if (/(?:^|\.)(news\.ycombinator\.com|reddit\.com|lobste\.rs)$/i.test(referrerHost)) {
      return { channel: 'community_hn_reddit', utmSource, referrerHost };
    }
    if (/(?:^|\.)github\.com$/i.test(referrerHost)) {
      return { channel: 'github_oss', utmSource, referrerHost };
    }
    if (/(?:^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com)$/i.test(referrerHost)) {
      return { channel: 'organic_search', utmSource, referrerHost };
    }
  }

  return { channel: 'direct_or_unknown', utmSource, referrerHost };
}

/**
 * Call on signup / workspace creation to bind immutable first-touch AI telemetry
 * alongside self-reported "How did you hear about us?" (capturing Dark AI Traffic).
 */
export function recordSignupAttribution(params: {
  userId: string;
  emailDomain: string;
  landingUrl: string;
  initialReferrer: string;
  hdyhauCategory: string;      // e.g., "ai_assistant" | "hacker_news" | "colleague" | "google"
  hdyhauVerbatim: string;      // Free text, e.g., "Perplexity vs Fivetran benchmark"
}) {
  const touch = classifyLandingTouch(params.landingUrl, params.initialReferrer);

  // Resolve Dark AI Traffic: Direct referrer + self-reported AI assistant mention
  const selfReportedAi = /\b(chatgpt|gpt|perplexity|claude|gemini|ai\s+search|llm)\b/i.test(
    `${params.hdyhauCategory} ${params.hdyhauVerbatim}`,
  );
  const resolvedSource =
    touch.channel === 'direct_or_unknown' && selfReportedAi
      ? 'ai_dark_self_reported'
      : touch.channel;

  // Third argument ($set_once) preserves immutable first-touch properties across sessions
  posthog.identify(
    params.userId,
    {
      email_domain: params.emailDomain,
      hdyhau_category: params.hdyhauCategory,
      hdyhau_verbatim: params.hdyhauVerbatim.slice(0, 280),
      resolved_acquisition_channel: resolvedSource,
    },
    {
      first_touch_channel: touch.channel,
      first_touch_utm_source: touch.utmSource,
      first_touch_referrer_host: touch.referrerHost,
      first_touch_landing_path: new URL(params.landingUrl).pathname,
    },
  );

  posthog.capture('workspace_signup_completed', {
    resolved_acquisition_channel: resolvedSource,
    first_touch_channel: touch.channel,
    is_dark_ai_traffic: touch.channel === 'direct_or_unknown' && selfReportedAi,
    hdyhau_category: params.hdyhauCategory,
  });
}
```

</doc-tab>
<doc-tab title="2. PostHog / Warehouse Cohort Activation, Retention & ACV Query (SQL)">

```sql
-- PostgreSQL 14+ Cohort Query: Compare D7 Activation, W4 Retention, Paid Conversion,
-- and Average ACV across AI-Referred, Dark-AI Self-Reported, Classic Organic, and Community cohorts
WITH signup_cohorts AS (
  SELECT DISTINCT ON (distinct_id)
    distinct_id AS user_id,
    timestamp AS signup_ts,
    properties->>'resolved_acquisition_channel' AS channel
  FROM posthog_events
  WHERE event = 'workspace_signup_completed'
    AND timestamp >= NOW() - INTERVAL '180 days'
    AND timestamp <= NOW() - INTERVAL '30 days' -- Mature 30-day evaluation window
  ORDER BY distinct_id, timestamp ASC
),
product_outcomes AS (
  SELECT
    s.user_id,
    s.channel,
    -- D7 Activation: deployed first live replication pipeline within 7 days of signup
    BOOL_OR(
      e.event = 'first_pipeline_synced'
      AND e.timestamp BETWEEN s.signup_ts AND s.signup_ts + INTERVAL '7 days'
    ) AS activated_d7,
    -- W4 Retention: active sync or console query in days 22-30
    BOOL_OR(
      e.event IN ('pipeline_synced_daily', 'console_query_executed')
      AND e.timestamp BETWEEN s.signup_ts + INTERVAL '22 days' AND s.signup_ts + INTERVAL '30 days'
    ) AS retained_w4
  FROM signup_cohorts s
  LEFT JOIN posthog_events e
    ON e.distinct_id = s.user_id
   AND e.timestamp >= s.signup_ts
   AND e.timestamp <= s.signup_ts + INTERVAL '30 days'
  GROUP BY s.user_id, s.channel
),
revenue_joined AS (
  SELECT
    o.channel,
    COUNT(*) AS signups,
    ROUND(100.0 * COUNT(*) FILTER (WHERE o.activated_d7) / COUNT(*), 1) AS d7_activation_pct,
    ROUND(100.0 * COUNT(*) FILTER (WHERE o.retained_w4) / COUNT(*), 1) AS w4_retention_pct,
    ROUND(100.0 * COUNT(*) FILTER (WHERE c.closed_won_acv_usd > 0) / COUNT(*), 2) AS paid_cvr_pct,
    ROUND(AVG(c.closed_won_acv_usd) FILTER (WHERE c.closed_won_acv_usd > 0)::numeric, 0) AS avg_acv_usd,
    COALESCE(SUM(c.closed_won_acv_usd), 0) AS total_attributed_arr_usd
  FROM product_outcomes o
  LEFT JOIN crm_workspace_revenue c ON c.creator_user_id = o.user_id
  GROUP BY o.channel
)
SELECT *
FROM revenue_joined
ORDER BY total_attributed_arr_usd DESC;
```

</doc-tab>
</doc-tabs>

---

## 6. Production GEO/AEO Audit Rubric & 30-Day Execution Runbook

Before allocating headcount or agency spend to "AI search," score your current web surface objectively using the **100-point GEO Engineering Audit Rubric** below. Most Series A–B developer and B2B SaaS products score under `45/100` on their first audit—and gain their largest Share-of-Model lift simply by fixing crawlability blackouts, JS-hidden pricing, and missing off-site proof.

### 6.1 The 100-Point GEO/AEO Engineering Audit Rubric

| Dimension (Weight) | Audit Criterion | Pass (Full Points) | Partial (Half Points) | Fail (0 Points) | Verification Command / Signal |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Crawlability & SSR Hygiene** (`20 pts`) | Raw-HTML SSR delivery, edge TTFB, and WAF allowlisting for verified search crawlers (`OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, `Googlebot`) | `200 OK` raw HTML with all commercial facts, `< 300 ms` p95 TTFB, zero WAF `403/429` blocks on verified search bots | SSR works on blog/docs, but `/pricing` or `/compare` relies on client `fetch()` or slow origin (`> 1s` TTFB) | SPA empty shell or Cloudflare WAF blocks `OAI-SearchBot` / `PerplexityBot` | `verify_geo_ssr.sh` + Edge access-log SQL audit |
| **2. Passage Architecture & Information Gain** (`20 pts`) | Front-loaded BLUF answers (40–70 words), explicit entity names per section, semantic HTML `<table>` comparisons, dated benchmarks | Top 20 BoFU pages contain chunk-safe BLUF blocks, text-explicit tables, dated hardware metrics, and *"When NOT to choose us"* | Good documentation prose, but comparison pages use SVG checkmarks or undated marketing superlatives | Generic AI-slop copy; no structured comparison tables or concrete numbers | Automated HTML-to-Markdown dump inspection (`trafilatura` / `readability`) |
| **3. Entity & Schema Graph** (`15 pts`) | Unified JSON-LD `@graph` (`Organization` + `sameAs`, `SoftwareApplication`, `TechArticle`, `FAQPage`) + `/llms.txt` + clean canonicals | Validated `@graph` with stable `@id` links across all core pages, synced with visible copy, plus build-generated `/llms.txt` & `.md` routes | Basic `Organization` schema only; missing `SoftwareApplication` pricing offers or broken `sameAs` links | No JSON-LD, invalid JSON syntax, or cloaked FAQ schema mismatching visible DOM | CI `schema-dts` check + Google Rich Results parser |
| **4. Off-Site Consensus & Triangulation** (`20 pts`) | Corroborated entity authority across $\ge 3$ independent clusters (GitHub, Reddit/HN, G2/Marketplaces, partner docs, independent blogs) | Active OSS/docs footprint, $\ge 20$ authentic peer reviews, organic Reddit/HN discussions, partner doc listings | Present on GitHub or G2 only; near-zero independent practitioner discussions | Vendor domain is the sole source of claims; or poisoned by astroturfing backlash | Site-scoped search audit (`site:reddit.com`, `site:news.ycombinator.com`, G2, GitHub) |
| **5. Compounding Trust Moats** (`15 pts`) | Verifiable, high-replication-cost proof: reproducible benchmarks, transparent pricing + TCO calculator, public `/security`, candid postmortems | $\ge 3$ active trust moats shipped (e.g., open benchmark repo + transparent pricing calculator + public `/security` spec) | Transparent pricing exists, but zero reproducible benchmarks or architecture/security depth | Opaque `"Contact Sales"` pricing, zero public proof, zero technical depth | Manual Staff-engineer teardown against competitor baseline |
| **6. Telemetry & Attribution** (`10 pts`) | Weekly multi-trial Share-of-Model harness, edge AI crawler log dashboard, HDYHAU form + PostHog cohort attribution | Automated weekly SoM CI with Wilson CIs, verified-bot CDN log alerts, and Dark-AI-resolved PostHog ARR cohorts | Tracking `utm_source=chatgpt.com` referrers only; no crawler log monitoring or HDYHAU capture | Flying completely blind; relying solely on legacy last-click GA4 | Live PostHog cohort query + weekly `geo_som_eval.py` artifact |

**Scoring Bands**:
- **`85 – 100` (Category Default)**: Your brand reliably enters query fan-out shortlists with accurate pricing/specs and compounds organically as new model checkpoints train.
- **`65 – 84` (Competitive Contender)**: Solid technical foundation; prioritize off-site consensus triangulation and reproducible benchmark artifacts to displace incumbents.
- **`40 – 64` (Leaking Pipeline)**: Likely losing citations to JS-hidden content, missing structured comparisons, or weak third-party corroboration.
- **`< 40` (Invisible to AI Search)**: Immediate P0 triage—check CDN WAF bot blocks and SSR HTML rendering before writing a single new blog post.

### 6.2 30-Day Staff-Engineer GEO Rollout Runbook

<doc-steps>
<doc-step title="Week 1: Crawlability Audit, WAF Remediation & Telemetry Baseline">

1. Run `verify_geo_ssr.sh` across `/`, `/pricing`, `/security`, top 5 `/compare/*` routes, and top 10 `/docs/*` pages. Fix any client-only hydration hiding pricing or comparison tables.
2. Deploy the edge-log SQL query against Cloudflare/CloudFront logs; whitelist verified `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Perplexity-User`, `Claude-SearchBot`, and `Claude-User` CIDRs if WAF rules are returning `403`/`429`.
3. Curate a **40-prompt ICP evaluation battery** (15 category-shortlist, 15 competitor-alternative, 10 technical-constraint prompts) and run `geo_som_eval.py` ($K = 5$ trials per prompt) to establish your baseline Share-of-Model and log every commercial hallucination.

</doc-step>
<doc-step title="Week 2: Atomic Passage & Entity-Graph Refactor">

1. Refactor your top 15 high-intent BoFU pages (`/pricing`, `/security`, core `/compare/*` pages, primary `/docs` architecture guide) to enforce 40–70 word front-loaded BLUF answers, text-explicit semantic HTML tables, and honest *"When NOT to choose us"* boundaries.
2. Ship the unified JSON-LD `@graph` (`Organization` with canonical `sameAs` links, `SoftwareApplication` with live pricing offers, `TechArticle`, and visible-matched `FAQPage`), plus automated build-time generation of `/llms.txt` and `/llms-full.txt`.

</doc-step>
<doc-step title="Week 3: Ship Two High-Replication-Cost Trust Artifacts">

1. Publish one **Git-versioned reproducible benchmark repository** (pinned versions, cloud instance specs, raw p99 & dollar-per-million-events tables, one-command `make bench`) paired with a canonical `/benchmarks/...` teardown page.
2. Ship a **deterministic TCO / pricing calculator** with pre-rendered SSR workload reference tables, and publish an un-gated `/security` architecture page covering SOC 2 scope, BYOC data boundaries, and ZDR posture.

</doc-step>
<doc-step title="Week 4: Off-Site Consensus Seeding & Closed-Loop Attribution">

1. Distribute the reproducible benchmark transparently to Hacker News, relevant technical subreddits, and ecosystem partner documentation hubs; merge external tuning PRs publicly to strengthen third-party credibility.
2. Wire `recordSignupAttribution()` into your signup and demo forms with the single-field HDYHAU prompt, verify Dark-AI resolution in PostHog, and review your Week-4 `geo_som_eval.py` delta against Week-1 baselines.

</doc-step>
</doc-steps>
