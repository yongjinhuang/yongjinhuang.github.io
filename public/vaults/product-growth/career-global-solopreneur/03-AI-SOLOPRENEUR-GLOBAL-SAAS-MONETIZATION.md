# AI-Native Solopreneurship: Global Micro-SaaS & Monetization

> **Core Thesis (`出海独立开发核心逻辑`)**: In 2027, coding agents let anyone generate a flashy landing page and a thin ChatGPT wrapper in an afternoon—which means consumer wrappers have **zero moat, brutal churn, and negative unit economics**. As a 9+ YoE Backend & AI Platform Engineer, your unfair advantage is building **deterministic B2B workflow software where vibe-coders break**: strict schema validation, human-in-the-loop (HITL) audit trails, reliable multi-step execution, and idempotent credit accounting—priced in USD to global businesses.

---

## 1. Niche Selection: Escaping the Thin-Wrapper Graveyard

Most first-time indie developers build products for *themselves* (yet another Markdown note app, prompt manager, or generic "Chat with PDF" tool). Consumers and hobbyists haggle over USD 9/month and churn the week a new frontier model drops. Businesses gladly put a corporate card down for **USD 79 to 299/month** if your software eliminates 8 hours of error-prone operational work or prevents a compliance mistake.

### Wrapper Trap vs. Defensible Vertical B2B Workflow Engine

| Dimension | Consumer / Prosumer Wrapper Trap | Vertical B2B AI Workflow Engine (Target) |
| :--- | :--- | :--- |
| **Core Value Proposition** | *"Generate text / summarize PDFs faster"* | *"Convert messy vendor commercial invoices into validated ERP import batches with 0 math errors"* |
| **Buyer & Budget Source** | Individual debit card (discretionary entertainment budget) | Ops Manager, Engineering Lead, Finance Controller (corporate expense card) |
| **Price Floor (ARPU)** | USD 5 to 15 / month | **USD 49 to 299 / month** |
| **Monthly Logo Churn** | 12% to 25% (treadmill of death) | **2.5% to 5.0%** (sticky operational system of record) |
| **Where the LLM Sits** | 90% of the codebase (1 system prompt + chat box) | **20% of the codebase** (surrounded by 80% parsers, deterministic validators, diff UI, webhooks, audit logs) |
| **Platform Risk** | Wiped out by one OpenAI / Anthropic UI update | **Strengthened** by cheaper/better models (your gross margin rises while workflow lock-in stays intact) |

### The 5-Gate Pre-Code Validation Rubric

Never open your IDE for a new SaaS idea until it passes all 5 gates:

1. **Money / Compliance / Labor Proximity**: Does the workflow sit within 1 hop of revenue collection, cost leakage, regulatory compliance, or repetitive B2B back-office labor?
2. **Non-Trivial Determinism Requirement**: Would pasting the input into raw ChatGPT fail in production because the user needs batch processing, cross-row arithmetic reconciliation, domain schema enforcement, RBAC, or webhook delivery?
3. **Existing Budget Proof**: Are companies *already* paying either clunky legacy software (founded 2010–2018 with terrible UX) or human freelancers/VAs on Upwork to do this exact job? *(Competition proves willingness to pay; zero competition usually means zero market.)*
4. **Searchable or Congregating Buyer**: Can you identify 20 exact long-tail Google search phrases (e.g., `"convert packing list pdf to netsuite csv"`) or 3 niche communities where these buyers complain weekly?
5. **14-Day Solo MVP Scope**: Can you ship the single core job-to-be-done in <= 14 days without custom enterprise integrations?

### High-Margin 2027 Archetypes Suited to a Backend + AI Platform Engineer

- **Cross-Border Supply Chain & Trade Document Reconciliation**: Parsing heterogeneous freight forwarder bills of lading, commercial invoices, and customs packing lists into strict customs/ERP schemas with automated line-item sum verification and side-by-side HITL exception approval.
- **LLM Gateway Cost & Regression Guardrail SaaS for Mid-Market Teams**: Lightweight OpenTelemetry ingest + CI eval runner that catches prompt latency spikes, schema drift, and runaway tenant token burn before startups get hit with surprise USD 10k API bills.
- **Automated Security Questionnaire & Vendor Compliance Mapper**: Grounding SOC2 / ISO27001 / GDPR vendor questionnaires strictly against a company's approved policy vault with mandatory sentence-level source citations and human reviewer sign-off.
- **Multi-Channel POS / E-Commerce Payout & Chargeback Reconciler**: Reconciling Stripe/Shopify/delivery-platform payouts, fee deductions, and automated dispute evidence packets for multi-location operators.

---

## 2. The Lean 1-Person Production Stack (Zero-Ops Until USD 10k MRR)

Senior backend engineers routinely sabotage their own solopreneur startups by deploying Kubernetes, Helm, Kafka, microservices, and custom auth before earning USD 1. **Enforce strict architectural minimalism**: use boring managed primitives for web/auth/storage, and concentrate 100% of your custom engineering on the **AI execution engine and billing safety**.

```html preview title="The Lean 1-Person Production Stack"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Lean 1-Person Production Stack</title>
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
      max-width: 1228px;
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
    svg { display: block; width: 100%; min-width: 1228px; }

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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>The Lean 1-Person Production Stack</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1228 476" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-ai-solopreneur-global-saas-moneti-0-title 03-ai-solopreneur-global-saas-moneti-0-desc">
        <title id="03-ai-solopreneur-global-saas-moneti-0-title">The Lean 1-Person Production Stack</title>
        <desc id="03-ai-solopreneur-global-saas-moneti-0-desc">Architecture diagram for 2. The Lean 1-Person Production Stack (Zero-Ops Until USD illustrating relationships across Global B2B Buyer, Next.js App Router (Vercel / Cloudflare), Supabase PostgreSQL (Relational + pgvector </desc>
        <defs>
          <pattern id="03-ai-solopreneur-global-saas-moneti-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-ai-solopreneur-global-saas-moneti-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-ai-solopreneur-global-saas-moneti-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-ai-solopreneur-global-saas-moneti-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-ai-solopreneur-global-saas-moneti-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-ai-solopreneur-global-saas-moneti-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 232,144 H 272 Q 280,144 280,152 V 184 Q 280,192 288,192 H 352" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-ai-solopreneur-global-saas-moneti-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 520,175 H 532 Q 540,175 540,167 V 90 Q 540,82 548,82 H 644" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-ai-solopreneur-global-saas-moneti-0-arrow)"/>
        <path class="dd-line-muted" d="M 520,196 H 551 Q 556,196 556,191 V 191 Q 556,186 561,186 H 644" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-ai-solopreneur-global-saas-moneti-0-arrow)"/>
        <path class="dd-line-muted" d="M 520,217 H 564 Q 572,217 572,225 V 278 Q 572,286 580,286 H 636" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#03-ai-solopreneur-global-saas-moneti-0-arrow)"/>
        <path class="dd-line-muted" d="M 852,290 H 864 Q 872,290 872,282 V 146 Q 872,138 880,138 H 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-ai-solopreneur-global-saas-moneti-0-arrow)"/>
        <path class="dd-line-muted" d="M 852,314 H 880 Q 888,314 888,306 V 254 Q 888,246 896,246 H 944" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-ai-solopreneur-global-saas-moneti-0-arrow)"/>
        <path class="dd-line-link" d="M 260,250 H 288 Q 296,250 296,258 V 352 Q 296,360 304,360 H 580 Q 588,360 588,352 V 318 Q 588,310 596,310 H 636" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#03-ai-solopreneur-global-saas-moneti-0-arrow-link)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 232,144 H 272 Q 280,144 280,152 V 184 Q 280,192 288,192 H 352"/>
        <rect class="dd-mask" x="271" y="173" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="307" y="182" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTPS + SSE</text>
        <rect class="dd-mask" x="544" y="63" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="592" y="72" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AUTH + RLS CRUD</text>
        <rect class="dd-mask" x="539" y="167" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="589" y="176" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SIGNED PRESIGNE…</text>
        <rect class="dd-mask" x="464" y="246" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="514" y="255" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ASYNC JOB / SSE…</text>
        <rect class="dd-mask" x="764" y="226" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="814" y="235" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ATOMIC CREDIT L…</text>
        <rect class="dd-mask" x="392" y="341" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="442" y="350" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">IDEMPOTENT WEBH…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Global B2B Buyer, Paddle / Lemon Squeezy / Stripe">
          <rect class="dd-mask" x="80" y="112" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="80" y="112" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="88" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="102" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="156" y="155" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global B2B Buyer</text>
          <rect class="dd-mask" x="48" y="212" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="48" y="212" width="212" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="56" y="218" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="70" y="227" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="154" y="250" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Paddle / Lemon Squeezy /</text>
          <text class="dd-txt-ink" x="154" y="265" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stripe</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Next.js App Router">
          <rect class="dd-mask" x="352" y="144" width="168" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="352" y="144" width="168" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="360" y="150" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="376" y="159" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="436" y="195" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Next.js App Router</text>
          <text class="dd-txt-muted" x="436" y="213" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Vercel / Cloudflare)</text>
          <text class="dd-wm-accent" x="512" y="234" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Supabase PostgreSQL, Cloudflare R2, FastAPI AI Worker Service">
          <rect class="dd-mask" x="644" y="48" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="644" y="48" width="204" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="652" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="666" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="746" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Supabase PostgreSQL</text>
          <text class="dd-txt-muted" x="746" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Relational + pgvector + Auth)</text>
          <rect class="dd-mask" x="644" y="152" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="644" y="152" width="196" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="652" y="158" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="670" y="167" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="742" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cloudflare R2</text>
          <text class="dd-txt-muted" x="742" y="207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Zero-Egress Object Storage)</text>
          <rect class="dd-mask" x="636" y="256" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="636" y="256" width="216" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="644" y="262" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="660" y="271" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="744" y="295" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FastAPI AI Worker Service</text>
          <text class="dd-txt-muted" x="744" y="313" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Python 3.12 + Pydantic v2 on</text>
          <text class="dd-txt-muted" x="744" y="326" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Railway/Fly)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Managed Redis, LiteLLM / OpenRouter">
          <rect class="dd-mask" x="972" y="108" width="172" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="972" y="108" width="172" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="980" y="114" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="998" y="123" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="1058" y="145" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Managed Redis</text>
          <text class="dd-txt-muted" x="1058" y="163" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Rate Limit + arq Queue)</text>
          <rect class="dd-mask" x="944" y="212" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="944" y="212" width="228" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="952" y="218" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="966" y="227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="1058" y="249" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LiteLLM / OpenRouter</text>
          <text class="dd-txt-muted" x="1058" y="267" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Primary + Backup Frontier Models)</text>
        </g>
        <line class="dd-rule" x1="40" y1="424" x2="1188" y2="424" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="440" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="452" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="460" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-external" x="155" y="452" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="460" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-focal" x="275" y="452" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="460" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="395" y="452" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="460" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Why This Exact Split Wins for One Person
- **Next.js + Tailwind + shadcn/ui**: Gives you static marketing/pSEO pages (instant Core Web Vitals for Google) and a reactive authenticated console in one TypeScript repo.
- **Supabase (PostgreSQL)**: Eliminates auth boilerplate while giving you real ACID transactions for billing ledgers and `pgvector` for hybrid BM25 + vector search in a single database.
- **Dedicated FastAPI Service**: Keeps long-running SSE agent streams, OCR/PDF parsing, and Pydantic structured-output validation off serverless 30-second timeout limits without Kubernetes overhead (~USD 5 to 20/month on Railway or Fly.io).

### Production Blueprint: Idempotent LLM Credit Ledger (`Freeze -> Settle -> Rollback`)

The #1 operational killer of solo AI SaaS products is **runaway API token drain** from double-clicked requests, script abuse, or upstream timeouts after partial generation. Reuse enterprise billing discipline with a single PostgreSQL transactional ledger:

```sql
CREATE TABLE workspace_wallets (
    workspace_id UUID PRIMARY KEY,
    available_credits BIGINT NOT NULL CHECK (available_credits >= 0),
    frozen_credits    BIGINT NOT NULL DEFAULT 0 CHECK (frozen_credits >= 0),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE credit_ledger_entries (
    idempotency_key   TEXT PRIMARY KEY,
    workspace_id      UUID NOT NULL REFERENCES workspace_wallets(workspace_id),
    phase             TEXT NOT NULL CHECK (phase IN ('FREEZE', 'SETTLE', 'ROLLBACK')),
    delta_available   BIGINT NOT NULL,
    delta_frozen      BIGINT NOT NULL,
    actual_cost       BIGINT NOT NULL DEFAULT 0,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

```python
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

class InsufficientCreditsError(Exception):
    pass

async def freeze_credits(
    db: AsyncSession, workspace_id: str, request_id: str, max_credits: int
) -> None:
    """Atomically reserve worst-case credits BEFORE dispatching any upstream LLM call."""
    async with db.begin():
        # Idempotency check: safe if client retries with same request_id
        existing = await db.execute(
            text("SELECT 1 FROM credit_ledger_entries WHERE idempotency_key = :key"),
            {"key": f"{request_id}:freeze"},
        )
        if existing.scalar_one_or_none():
            return

        res = await db.execute(
            text("""
                UPDATE workspace_wallets
                   SET available_credits = available_credits - :amt,
                       frozen_credits    = frozen_credits + :amt,
                       updated_at        = NOW()
                 WHERE workspace_id = :wid
                   AND available_credits >= :amt
                RETURNING available_credits
            """),
            {"wid": workspace_id, "amt": max_credits},
        )
        if res.scalar_one_or_none() is None:
            raise InsufficientCreditsError("Insufficient workspace credits")

        await db.execute(
            text("""
                INSERT INTO credit_ledger_entries
                    (idempotency_key, workspace_id, phase, delta_available, delta_frozen)
                VALUES (:key, :wid, 'FREEZE', -:amt, :amt)
            """),
            {"key": f"{request_id}:freeze", "wid": workspace_id, "amt": max_credits},
        )

async def settle_or_rollback_credits(
    db: AsyncSession, workspace_id: str, request_id: str, reserved: int, actual: int
) -> None:
    """Consume actual credits used and refund unused reservation atomically."""
    charged = min(reserved, max(0, actual))
    refund = reserved - charged
    phase = "ROLLBACK" if charged == 0 else "SETTLE"

    async with db.begin():
        existing = await db.execute(
            text("SELECT 1 FROM credit_ledger_entries WHERE idempotency_key = :key"),
            {"key": f"{request_id}:final"},
        )
        if existing.scalar_one_or_none():
            return

        await db.execute(
            text("""
                UPDATE workspace_wallets
                   SET available_credits = available_credits + :refund,
                       frozen_credits    = frozen_credits - :reserved,
                       updated_at        = NOW()
                 WHERE workspace_id = :wid
            """),
            {"wid": workspace_id, "refund": refund, "reserved": reserved},
        )
        await db.execute(
            text("""
                INSERT INTO credit_ledger_entries
                    (idempotency_key, workspace_id, phase, delta_available, delta_frozen, actual_cost)
                VALUES (:key, :wid, :phase, :refund, -:reserved, :charged)
            """),
            {
                "key": f"{request_id}:final",
                "wid": workspace_id,
                "phase": phase,
                "refund": refund,
                "reserved": reserved,
                "charged": charged,
            },
        )
```

---

## 3. Global Payment Infrastructure & Entity Compliance (`出海收款合规路径`)

Stripe does not currently support direct Mainland China personal/company onboarding for standard global SaaS subscriptions, and selling software globally triggers complex **EU VAT, UK VAT, and US State Sales Tax** nexus rules. Follow a staged architecture so you never spend USD 2,000 incorporating before validating product-market fit.

```html preview title="Global Payment Infrastructure & Entity Compliance"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Global Payment Infrastructure &amp; Entity Compliance</title>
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
      --motion-total: 1680ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>Global Payment Infrastructure &amp; Entity Compliance</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 508" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-ai-solopreneur-global-saas-moneti-1-title 03-ai-solopreneur-global-saas-moneti-1-desc">
        <title id="03-ai-solopreneur-global-saas-moneti-1-title">Global Payment Infrastructure &amp; Entity Compliance</title>
        <desc id="03-ai-solopreneur-global-saas-moneti-1-desc">3. Global Payment Infrastructure &amp; Entity Compliance (出海收款：Architecture图，展示 Current SaaS Revenue Stage?, Merchant of Record (MoR) Paddle / Lemon Squeezy / Polar.sh / Creem, Hong Kong Limited Company Airwallex / HSBC Busi</desc>
        <defs>
          <pattern id="03-ai-solopreneur-global-saas-moneti-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-ai-solopreneur-global-saas-moneti-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-ai-solopreneur-global-saas-moneti-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-ai-solopreneur-global-saas-moneti-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-ai-solopreneur-global-saas-moneti-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-ai-solopreneur-global-saas-moneti-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 425,104 V 116 Q 425,124 417,124 H 220 Q 212,124 212,132 V 200" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-ai-solopreneur-global-saas-moneti-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 480,104 V 137 Q 480,140 483,140 H 483 Q 486,140 486,143 V 200" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-ai-solopreneur-global-saas-moneti-1-arrow)"/>
        <path class="dd-line-muted" d="M 535,104 V 148 Q 535,156 543,156 H 742 Q 750,156 750,164 V 200" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-ai-solopreneur-global-saas-moneti-1-arrow)"/>
        <path class="dd-line-muted" d="M 216,272 V 286 Q 216,292 222,292 H 222 Q 228,292 228,298 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-ai-solopreneur-global-saas-moneti-1-arrow)"/>
        <path class="dd-line-muted" d="M 490,272 V 300 Q 490,308 482,308 H 446 Q 438,308 438,316 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-ai-solopreneur-global-saas-moneti-1-arrow)"/>
        <path class="dd-line-muted" d="M 754,272 V 316 Q 754,324 746,324 H 696 Q 688,324 688,332 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-ai-solopreneur-global-saas-moneti-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 425,104 V 116 Q 425,124 417,124 H 220 Q 212,124 212,132 V 200"/>
        <rect class="dd-mask" x="270" y="131" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="318" y="140" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PHASE 1: USD 0…</text>
        <rect class="dd-mask" x="494" y="164" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="544" y="173" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PHASE 2A: USD 3…</text>
        <rect class="dd-mask" x="592" y="137" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="642" y="146" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PHASE 2B: USD 5…</text>
        <rect class="dd-mask" x="236" y="324" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="286" y="333" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MOR HANDLES GLO…</text>
        <rect class="dd-mask" x="446" y="332" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="494" y="341" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">8.25% TWO-TIER…</text>
        <rect class="dd-mask" x="671" y="305" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="721" y="314" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MANDATORY ANNUA…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Current SaaS Revenue Stage?">
          <rect class="dd-mask" x="364" y="48" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="48" width="232" height="56" rx="20" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Current SaaS Revenue Stage?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Merchant of Record (MoR), Hong Kong Limited Company, US LLC or Delaware">
          <rect class="dd-mask" x="96" y="200" width="232" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="96" y="200" width="232" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="212" y="226" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Merchant of Record (MoR)</text>
          <text class="dd-txt-muted" x="212" y="244" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Paddle / Lemon Squeezy / Polar.sh /</text>
          <text class="dd-txt-muted" x="212" y="257" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Creem</text>
          <rect class="dd-mask" x="368" y="200" width="228" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="200" width="228" height="72" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="226" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hong Kong Limited Company</text>
          <text class="dd-txt-muted" x="482" y="244" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Airwallex / HSBC Business + Stripe</text>
          <text class="dd-txt-muted" x="482" y="257" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">HK</text>
          <rect class="dd-mask" x="636" y="200" width="228" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="636" y="200" width="228" height="72" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="750" y="226" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">US LLC or Delaware C-Corp</text>
          <text class="dd-txt-muted" x="750" y="244" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stripe Atlas / Firstbase + Mercury +</text>
          <text class="dd-txt-muted" x="750" y="257" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stripe US</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Ship in 48 Hours, Clean Long-Term Asset Vehicle, Maximum US Buyer Conve">
          <rect class="dd-mask" x="152" y="368" width="152" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="152" y="368" width="152" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="228" y="400" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ship in 48 Hours</text>
          <rect class="dd-mask" x="344" y="368" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="368" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="438" y="393" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Clean Long-Term Asset</text>
          <text class="dd-txt-ink" x="438" y="408" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vehicle</text>
          <rect class="dd-mask" x="572" y="368" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="572" y="368" width="232" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="688" y="400" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Maximum US Buyer Conversion</text>
        </g>
        <line class="dd-rule" x1="40" y1="456" x2="920" y2="456" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="472" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="484" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="484" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="484" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-external" x="385" y="484" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

### Side-by-Side Entity & Payment Rail Comparison

| Dimension | Track 1: Merchant of Record (Paddle / Lemon Squeezy / Polar) | Track 2: Hong Kong Limited (`香港有限公司` + Stripe HK) | Track 3: US Single-Member LLC / Stripe Atlas C-Corp |
| :--- | :--- | :--- | :--- |
| **Upfront Setup Cost** | **USD 0** | HKD 4,500 to 8,000 (~USD 600–1,000) | USD 350–500 (Firstbase / Stripe Atlas) |
| **Annual Maintenance Cost** | **USD 0** | HKD 7,000 to 12,000/yr (Company Secretary + CPA Audit) | LLC: USD 300–600/yr (Agent + Form 5472 CPA); C-Corp: USD 800–1,800+/yr |
| **Transaction Fee** | ~5.0% + USD 0.50 (+ 1%–2% payout FX) | ~3.4% + HKD 2.35 (Stripe HK) | **2.9% + USD 0.30** (Stripe US — lowest card fee) |
| **Global EU VAT / US Sales Tax** | **100% Automated by MoR** (MoR is legal seller on invoice) | Your responsibility once crossing country thresholds (use Stripe Tax) | Your responsibility once crossing US state economic nexus thresholds |
| **Corporate USD Virtual Cards** | No (must pay OpenAI/AWS via separate card) | **Yes** (Airwallex / HSBC corporate cards pay AWS/Anthropic seamlessly) | **Yes** (Mercury corporate Visa/Mastercard) |
| **Critical Compliance Trap** | Strict onboarding review: bans fake scarcity, NSFW, copyright scraping, or unfinished landing pages without working demo | Must complete annual **audited financial statements** (`做账审计`) even if profit is small; keep every SaaS/LLM invoice | **Foreign-owned US Single-Member LLC MUST file IRS Form 5472 + pro-forma 1120 every April 15—even with USD 0 revenue! Late penalty is USD 25,000!** |

### Practical Onboarding Checklist to Pass MoR / Stripe Risk Review on Attempt #1
1. **Live Production Domain + Work Email**: Never apply with a `gmail.com` or `foxmail.com` address; configure `founder@yourdomain.com` (Cloudflare Email Routing + Resend/Google Workspace) with valid SPF/DKIM/DMARC.
2. **Mandatory Legal Footer Pages**: Publish clear `/terms`, `/privacy`, `/refund-policy` (offer a no-questions-asked 7-day or 14-day refund window to prevent chargebacks—a >0.75% chargeback rate gets any Stripe/MoR account terminated), and visible support email.
3. **Demonstrable Product Utility**: Record a 90-second unedited Loom demo link directly on the landing page or application form proving your AI workflow actually exists and processes user data safely.

---

## 4. Distribution Engineering: Repeatable Acquisition Loops

Engineers fail at marketing because they treat marketing as "tweeting once on launch day." Treat customer acquisition as an **engineered funnel with compounding SEO assets and deterministic outreach loops**. Enforce the **50/50 Rule**: spend 50% of your weekly 7-hour build budget on product code and 50% on distribution assets.

### Loop 1: Free Deterministic Micro-Tools + Programmatic SEO (pSEO)
Instead of writing generic AI blog posts that nobody reads, build **10 to 30 free, no-signup single-purpose browser/API utilities** targeting high-intent B2B bottom-of-funnel queries:
- *If your paid SaaS reconciles logistics invoices*: ship free tools at `/tools/hs-code-validator`, `/tools/commercial-invoice-json-schema-checker`, `/tools/incoterms-landed-cost-calculator`.
- Each tool solves 1 immediate micro-problem in 5 seconds and presents a natural contextual CTA: *"Processing 50+ vendor PDFs per week? Automate batch extraction + ERP validation -> Start 7-Day Trial."*
- Expose clean JSON-LD structured data, deterministic benchmark tables, and `llms.txt` documentation so both Google Search and AI answer engines (ChatGPT Search, Perplexity, Claude) cite your domain as the canonical reference (**Generative Engine Optimization / GEO**).

### Loop 2: Problem-First Launches on Reddit, Hacker News (`Show HN`), and X
Reddit moderators ruthlessly ban self-promotional links, while Hacker News rewards deep technical transparency.
- **On Reddit** (niche operational subreddits like `r/supplychain`, `r/MSP`, `r/accounting`, `r/devops`, `r/ecommerce`): Spend 2 weeks answering complex workflow questions genuinely with zero links. Then post a **benchmark or teardown** (*"We benchmarked 4 OCR + LLM pipelines across 300 skewed customs invoices—here are the exact failure modes and how to fix table-spanning line items"*), mentioning your tool naturally only at the bottom or when asked.
- **On Hacker News (`Show HN`)**: Lead with **architecture, hard edge cases, and interactive no-login sandbox**. Engineers upvote honest engineering (*"Why naive JSON-mode failed on 18-page PDFs and how we combined pdfplumber bounding boxes with Pydantic validators"*).

### Loop 3: Ecosystem & Protocol Piggybacking
Publish lightweight open-source connectors where high-intent users already browse daily:
- An official **MCP (Model Context Protocol) server** in public MCP registries connecting Claude/Cursor to your vertical validation API.
- **GitHub Actions Marketplace**, **Shopify App Store**, **Linear / Slack / Notion** integration directories—piggybacking on platforms that already have built-in B2B search traffic.

---

## 5. SaaS Pricing Architecture & Churn Mathematics

### The 3-Tier B2B Value-Metric Pricing Structure

Never offer an "Unlimited AI" flat tier, and avoid pure per-token metering (B2B buyers hate unpredictable monthly bills). Price on **business outcomes / processed documents / active seats** with clear credit allowances:

| Tier | Monthly Price | Annual Price (2 Months Free) | Included Allowance | Strategic Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Starter** | USD 49 / mo | USD 490 / yr | 250 validated workflows/mo, 1 workspace, CSV/JSON export | Low-friction solo operator entry; self-serve credit card swipe |
| **Growth (Anchor)** | **USD 119 / mo** | **USD 1,190 / yr** | 1,000 workflows/mo, 5 team seats, HITL review queue, webhooks | Primary revenue engine (~65% of customers); 85%+ gross margin |
| **Scale / Pro** | USD 299 / mo | USD 2,990 / yr | 3,500 workflows/mo, unlimited seats, SSO, custom schema rules, priority SLA | High-ARPU expansion tier that drives Net Dollar Retention > 100% |

### Essential SaaS Unit Economics Formulas

1. **LLM-Adjusted SaaS Gross Margin** (Target $\ge 80\%$):
   $$\text{GM} = \frac{\text{ARPU} - (C_{\text{LLM}} + C_{\text{infra}} + C_{\text{payment}})}{\text{ARPU}}$$
   *Rule of Thumb*: Keep average monthly LLM token COGS ($C_{\text{LLM}}$) below **8% to 12% of ARPU** via prompt caching, small-model routing for classification, and frontier models strictly for hard reasoning steps.

2. **The Asymptotic MRR Ceiling Equation** (Why Churn Dictates Destiny):
   If you acquire $\Delta M_{\text{new}}$ in new monthly recurring revenue every month and lose a fraction $c$ of existing MRR each month, your business hits a mathematical ceiling where monthly churn equals monthly new sales:
   $$\text{MRR}_{\max} = \frac{\Delta M_{\text{new}}}{c}$$

3. **Customer Lifetime Value ($\text{LTV}$) & Payback Period**:
   $$\text{LTV} = \frac{\text{ARPU} \times \text{GM}}{c}, \qquad \text{Target } \frac{\text{LTV}}{\text{CAC}} \ge 3.0$$

### Proof by Math: Consumer Wrapper vs. B2B Workflow Engine

Suppose two solo engineers each acquire **25 new paying customers every single month**:

| Metric | Engineer A: Consumer AI Wrapper | Engineer B: Vertical B2B Workflow SaaS |
| :--- | :--- | :--- |
| **Monthly Price ($\text{ARPU}$)** | USD 9 | USD 99 |
| **New Customers / Month** | 25 | 25 |
| **New MRR Added / Month ($\Delta M_{\text{new}}$)** | USD 225 / mo | USD 2,475 / mo |
| **Monthly Churn Rate ($c$)** | 15.0% (avg tenure: 6.7 months) | 3.5% (avg tenure: 28.6 months) |
| **Month-12 Active MRR** | ~USD 1,280 / mo | **~USD 24,500 / mo** |
| **Mathematical MRR Ceiling ($\text{MRR}_{\max}$)** | **USD 1,500 / mo** (permanently stuck!) | **USD 70,714 / mo** (USD 848k ARR!) |
| **Support Burden** | Hundreds of angry USD 9 consumers | ~250 professional B2B accounts |

**Takeaway**: Identical engineering effort and identical monthly signup count (25/month) produce **USD 1,280/mo vs. USD 24,500/mo** at Month 12 solely because of **B2B ARPU and low workflow churn**.

---

## 6. The 30-Day Zero-to-First-USD Execution Checklist

- **Days 1–4 (Problem & Buyer Discovery)**: Shortlist 3 vertical B2B workflows. Extract 50 real complaints from Reddit, G2 2-star reviews of legacy B2B tools, and Upwork job postings where companies pay humans USD 500+ repeatedly for structured data/compliance work.
- **Days 5–7 (Smoke Test & Concierge Proof)**: Build a landing page with concrete before/after workflow artifacts + sample input/output downloader. Message 20 target operators offering to process their messy batch free to validate edge cases.
- **Days 8–18 (Core Engine MVP)**: Scaffold `Next.js + Supabase + FastAPI` with the atomic credit ledger above. Implement **one** killer end-to-end loop (Upload -> AI Parse + Deterministic Schema Check -> Side-by-Side HITL Review -> Export/Webhook). Cut every secondary feature.
- **Days 19–21 (MoR Payment & Legal Live)**: Configure custom domain email, `/terms`, `/privacy`, `/refund-policy`, and connect Paddle / Lemon Squeezy with Starter (USD 49) + Growth (USD 119) + Annual toggle.
- **Days 22–30 (Distribution Sprint)**: Ship 3 free micro-tools on `/tools/*` for long-tail search intent, publish an architectural teardown on Hacker News / Reddit, and iterate weekly with your first 5 paying customers until retention locks in.

---

> **Curriculum Loop Complete**: Return to **[00-README.md](00-README.md)** to review how your **AI Platform Day Job**, **[Global MNC / USD Remote Mobility](01-GLOBAL-MNC-AND-USD-REMOTE-PLAYBOOK.md)**, and **[Staff-Level English Leadership](02-STAFF-ENGLISH-COMMUNICATION-AND-RFCS.md)** reinforce this Micro-SaaS engine into an undefeatable 2027 career portfolio.
