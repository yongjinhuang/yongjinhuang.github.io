# B2B Pricing Architecture, Packaging & Value Metrics

Pricing in B2B software is not a copywriting exercise for a marketing page; it is a **revenue-capture control system** sitting at the intersection of unit economics, buyer psychology, enterprise procurement governance, and distributed billing infrastructure. A weak pricing architecture leaks margin on power users, stalls bottom-up adoption through premature friction, and turns every renewal cycle into an adversarial procurement fight.

For modern SaaS and AI-native products, pricing architecture must satisfy two coupled invariants simultaneously: a **Gross Margin Floor** that survives variable inference/compute/support costs (targeting $\ge 0.58\text{–}0.68$ for engineered AI-native SaaS and $\ge 0.70\text{–}0.76$ for top-decile hybrid platforms), and a **Net Revenue Retention (NRR / Net Dollar Retention, NDR)** engine that expands organically as customers extract more value:

$$
\text{GM}_i = \frac{R_i - C_{\text{infra}, i} - C_{\text{inference}, i} - C_{\text{support}, i}}{R_i} \ge \text{GM}_{\text{floor}}, \qquad
\text{NRR} = \frac{\text{ARR}_{t-1} + \text{Expansion}_t - \text{Contraction}_t - \text{Churn}_t}{\text{ARR}_{t-1}}
$$

Traditional SaaS enjoyed near-zero marginal cost per additional API request ($\text{GM} \approx 80\%\text{–}85\%$), allowing vendors to price lazily by human headcount and subsidize heavy users with dormant seats. AI-native workloads shatter that assumption: every autonomous agent loop, retrieval pass, and reasoning chain burns real GPU/token COGS while simultaneously reducing the human headcount required to run the workflow.

---

## 1. The Pricing Model Spectrum

B2B monetization sits along a four-point architectural spectrum—moving from **input-anchored** (seats) to **consumption-anchored** (usage), **risk-balanced** (hybrid credit pools), and **output-anchored** (outcomes).

| Dimension | Pure Per-Seat | Pure Usage-Based (PAYG) | Hybrid: Base Fee + Committed Credit Pool | Outcome-Based |
| :--- | :--- | :--- | :--- | :--- |
| **Vendor Revenue Predictability** | High (contracted ARR) | Low (volatile monthly revenue) | High (guaranteed base + commit floor) | Medium-Low (dependent on customer execution) |
| **Buyer / CFO Budget Predictability** | High (headcount-indexed) | Low (bill shock & variance risk) | High (fixed PO cap + soft/hard alerts) | Medium (requires variable budget approval) |
| **Resilience to AI Automation** | **Broken** (success shrinks seats) | High (scales with automated load) | **High** (platform + credit consumption) | **Highest** (directly prices automation output) |
| **Gross Margin Safety (Variable AI COGS)** | **Dangerous** (power users go negative) | High (unit margin locked per call) | **High** (margin controlled via credit weights) | Medium (fails if retries/edge cases spike COGS) |
| **Expansion Friction** | High (shelfware audit at renewal) | Low (frictionless, but taxi-meter drag) | **Optimal** (pre-committed ramp + auto-tiering) | Low (auto-scales with business volume) |
| **ASC 606 Accounting Complexity** | Simple (ratable over term) | Moderate (monthly actuals) | Moderate-High (breakage & rollover rules) | High (variable consideration & dispute reserves) |
| **Best-Fit Product Archetypes** | Collaborative UI workspaces (Figma, Linear) | Infrastructure & APIs (Twilio, AWS, Stripe) | AI copilots, data/observability platforms (Snowflake, Datadog, Cursor Enterprise) | Autonomous resolution workflows (Intercom Fin, chargeback recovery) |

### 1.1 Why Pure Per-Seat Collapses Under AI Automation

Per-seat pricing works only when software is a **human-operated tool** whose value scales linearly with the number of employees staring at a screen. The moment an AI product crosses from *co-pilot* to *autonomous worker*, pure per-seat pricing introduces a structural **seat-compression trap (席位压缩陷阱)**.

Consider a customer with baseline workload $W$ handled by $H_0$ support engineers or analysts at seat price $P_{\text{seat}}$. Suppose your AI product delivers a productivity multiplier $\alpha > 1$ (e.g., $\alpha = 3.0\times$), enabling the customer to process the same workload $W$ with $H_1 = \lceil H_0 / \alpha \rceil$ humans while your backend executes $Q(W)$ automated agent runs at marginal inference cost $c_{\text{run}}$:

$$
R_{\text{seat}}(H_1) = P_{\text{seat}} \cdot \frac{H_0}{\alpha}, \qquad
\text{Gross Profit} = \frac{P_{\text{seat}} H_0}{\alpha} - c_{\text{run}} Q(W)
$$

Notice the double inversion:

1. **Revenue Contraction on Success**: Delivering $3\times$ efficiency cuts your contracted seat count by $67\%$ at the very next renewal. Your best product release becomes your worst contraction event.
2. **Gross Margin Inversion**: While revenue drops by factor $1/\alpha$, inference COGS remains fixed—or *rises* as the remaining operators run background batch agents $24/7$. A power user running $250$ complex agent trajectories per day at $\$0.18$ inference cost per trajectory burns $\$1{,}350/\text{month}$ in raw LLM spend on a $\$49/\text{month}$ seat—producing a **$-2{,}655\%$ gross margin** on your most enthusiastic champion.

> [!WARNING]
> **The Hidden Subsidy Collapse**: Classic SaaS survived flat-rate seats because the 99th-percentile user cost roughly $\$0.40/\text{month}$ more in Postgres/S3 overhead than the median user. With frontier reasoning models and agentic tool loops, the 99th-percentile user can cost $500\times$ the median user. Never launch an unlimited AI feature inside a fixed per-seat tier without hard token/compute budgets or a credit abstraction layer.

### 1.2 Why Pure Usage-Based (PAYG) Scares CFOs & Depresses Usage

The reflexive reaction to per-seat failure is pure Pay-As-You-Go (PAYG) metering. Yet pure PAYG routinely stalls mid-market and enterprise deals for two distinct reasons:

- **FP&A Variance Intolerance**: Enterprise CFOs operate on annual fixed budgets with tight quarterly variance thresholds (typically $\pm 5\%$). A runaway recursive agent loop, an unthrottled CI pipeline, or a sudden traffic spike that turns a forecasted $\$8{,}000$ monthly bill into $\$64{,}000$ triggers immediate executive escalation and vendor replacement.
- **The Taxi-Meter Effect (计价器效应)**: When every prompt, query, or workflow run visibly ticks up a live dollar counter, end users experience micro-hesitation. Instead of experimenting freely and embedding your tool into every team habit, engineers ration usage, build brittle caching wrappers to avoid your API, and resist internal evangelism.

### 1.3 The Hybrid Solution: Base Platform Fee + Committed Credit Pool

The dominant B2B architecture for AI and data-intensive software resolves both failure modes by separating **access & governance** from **elastic compute consumption**:

1. **Base Platform Fee ($P_{\text{base}}$)**: A predictable recurring fee (flat workspace fee or lightweight tiered seat fee) that covers core UI access, integrations, security/compliance posture, and baseline support. This anchors vendor ARR and eliminates zero-dollar dormant accounts.
2. **Committed Credit Pool ($Q_{\text{commit}}$)**: A pre-purchased monthly or annual allowance of abstracted **Platform Credits** priced at a volume-discounted committed rate. End users consume from the shared organizational pool without feeling per-click taxi-meter anxiety.
3. **Graduated Overage & Guardrail Mechanics**: Once consumption crosses $Q_{\text{commit}}$, the customer either draws on metered overage tiers (with automated webhook notifications at $75\%$, $90\%$, and $100\%$), triggers an automatic true-up pack, or hits a configurable soft/hard spend cap set by their admin.

Formally, the customer's billing-period invoice $R(q)$ for consumed credits $q$ across $m$ graduated overage brackets $[l_k, u_k)$ with unit prices $p_k$ is:

$$
R(q) = P_{\text{base}} + P_{\text{commit}} + \sum_{k=1}^{m} p_k \cdot \max\!\Big(0,\; \min(q, u_k) - l_k\Big)
$$

where $l_1 = Q_{\text{commit}}$ and $p_1 \ge p_2 \ge \dots \ge p_m$ (volume discounts reward expansion while incentivizing customers to upgrade their commitment tier before renewal).

#### Why Abstract "Platform Credits" Beat Raw Token Pass-Through

Exposing raw upstream tokens (e.g., "$0.015 per 1K output tokens") locks your pricing page to third-party model vendor mechanics and commoditizes your product into a thin API wrapper. Abstracting heterogeneous compute into a **Credit Rate Card** preserves pricing stability and unlocks margin expansion over time:

| Action Class | Underlying Compute Profile | Credit Weight | Est. Vendor COGS | Effective Price (@ \$0.02/credit) | Unit Gross Margin |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Lightweight Classification / Triage** | Distilled small model (~2K tokens) | `1 credit` | \$0.0015 | \$0.020 | **92.5%** |
| **Document Extraction & RAG Synthesis** | Mid-tier LLM + vector retrieval | `5 credits` | \$0.018 | \$0.100 | **82.0%** |
| **Autonomous Multi-Step Agent Run** | Frontier reasoning + 6 tool calls + sandbox | `25 credits` | \$0.115 | \$0.500 | **77.0%** |
| **Browser / Code-Execution Sandbox (min)** | Ephemeral Firecracker microVM + egress | `4 credits` | \$0.012 | \$0.080 | **85.0%** |

When model inference prices drop $50\%$ year-over-year—or when your engineering team routes $60\%$ of simple sub-tasks to a fine-tuned small model—your **credit price stays unchanged** while your unit gross margin quietly expands from $77\%$ to $88\%$.

### 1.4 Outcome-Based Pricing: Power & Attribution Boundaries

Outcome-based pricing charges strictly for a verified business result (e.g., Intercom Fin charging per successfully resolved customer conversation, or fraud platforms charging a basis-point share of prevented chargebacks). It eliminates buyer skepticism completely—if the software fails, the customer pays nothing.

However, outcome pricing is viable **only when three strict boundary conditions hold**:

1. **Unambiguous Binary Verification**: Both parties agree on an automated, auditable definition of "success" directly inside the software (e.g., ticket closed with zero human escalation within 24 hours).
2. **End-to-End Execution Control**: The vendor's system controls the critical path to the outcome. If success depends on the customer's sales reps following up on leads or updating their CRM, you inherit execution risk you cannot manage.
3. **Bounded Retry COGS**: If achieving one billable outcome occasionally requires 40 failed agent attempts, your unit economics collapse unless failure rates are tightly bounded.

```html preview title="4 Outcome-Based Pricing: Power & Attribution Boundaries"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>4 Outcome-Based Pricing: Power &amp; Attribution Boundaries</title>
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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>4 Outcome-Based Pricing: Power &amp; Attribution Boundaries</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1104" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-b2b-pricing-packaging-and-value-m-0-title 01-b2b-pricing-packaging-and-value-m-0-desc">
        <title id="01-b2b-pricing-packaging-and-value-m-0-title">4 Outcome-Based Pricing: Power &amp; Attribution Boundaries</title>
        <desc id="01-b2b-pricing-packaging-and-value-m-0-desc">Architecture diagram for 1.4 Outcome-Based Pricing: Power &amp; Attribution Boundaries illustrating relationships across Evaluate Product Workload &amp; Buyer Profile, Does AI automation reduce customer headcount?, Is marginal C</desc>
        <defs>
          <pattern id="01-b2b-pricing-packaging-and-value-m-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-b2b-pricing-packaging-and-value-m-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-b2b-pricing-packaging-and-value-m-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-b2b-pricing-packaging-and-value-m-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-b2b-pricing-packaging-and-value-m-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-b2b-pricing-packaging-and-value-m-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 472,104 V 124 H 476 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-0-arrow)"/>
        <path class="dd-line-muted" d="M 438,236 V 248 Q 438,256 430,256 H 356 Q 348,256 348,264 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-0-arrow)"/>
        <path class="dd-line-muted" d="M 314,392 V 412 Q 314,420 306,420 H 234 Q 226,420 226,428 V 512" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-0-arrow)"/>
        <path class="dd-line-muted" d="M 382,392 V 428 Q 382,436 390,436 H 840 Q 848,436 848,444 V 600 Q 848,608 840,608 H 393 Q 385,608 385,616 V 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-0-arrow)"/>
        <path class="dd-line-muted" d="M 506,236 V 264 Q 506,272 514,272 H 590 Q 598,272 598,280 V 316" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-0-arrow)"/>
        <path class="dd-line-muted" d="M 566,400 V 444 Q 566,452 558,452 H 474 Q 466,452 466,460 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-0-arrow)"/>
        <path class="dd-line-muted" d="M 630,400 V 460 Q 630,468 638,468 H 702 Q 710,468 710,476 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-0-arrow)"/>
        <path class="dd-line-link" d="M 742,584 V 616 Q 742,624 734,624 H 616 Q 608,624 608,632 V 684" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-0-arrow-link)"/>
        <path class="dd-line-muted" d="M 678,584 V 632 Q 678,640 670,640 H 614 a 6,6 0 0,0 -12,0 H 391 a 6,6 0 0,0 -12,0 H 319 Q 311,640 311,648 V 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-0-arrow)"/>
        <path class="dd-line-accent" d="M 344,744 V 756 Q 344,764 352,764 H 472 Q 480,764 480,772 V 808" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-b2b-pricing-packaging-and-value-m-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 409,864 V 876 Q 409,884 401,884 H 214 Q 206,884 206,892 V 960" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-0-arrow)"/>
        <path class="dd-line-muted" d="M 462,864 V 895 Q 462,900 457,900 H 457 Q 452,900 452,905 V 960" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-0-arrow)"/>
        <path class="dd-line-muted" d="M 515,864 V 908 Q 515,916 523,916 H 708 Q 716,916 716,924 V 960" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-0-arrow)"/>
        <path data-motion-item data-step="6" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 344,744 V 756 Q 344,764 352,764 H 472 Q 480,764 480,772 V 808"/>
        <rect class="dd-mask" x="343" y="263" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="393" y="272" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (HUMAN-OPERA…</text>
        <rect class="dd-mask" x="234" y="460" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="250" y="469" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="565" y="417" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="615" y="426" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (HEAVY STORA…</text>
        <rect class="dd-mask" x="502" y="253" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="552" y="262" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES (AUTONOMOUS…</text>
        <rect class="dd-mask" x="466" y="433" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="516" y="442" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES (TICKET RES…</text>
        <rect class="dd-mask" x="620" y="449" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="670" y="458" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (MULTI-TOUCH…</text>
        <rect class="dd-mask" x="627" y="605" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="675" y="614" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES (API/INFRA…</text>
        <rect class="dd-mask" x="446" y="621" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="494" y="630" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (ENTERPRISE…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Evaluate Product Workload &amp; Buyer Profile">
          <rect class="dd-mask" x="356" y="48" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="48" width="232" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Evaluate Product Workload &amp;</text>
          <text class="dd-txt-ink" x="472" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Buyer Profile</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Does AI automation reduce">
          <rect class="dd-mask" x="364" y="168" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="364" y="168" width="216" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="372" y="174" width="40" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="392" y="183" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="472" y="205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Does AI automation reduce</text>
          <text class="dd-txt-muted" x="472" y="223" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">customer headcount?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Is marginal COGS per user, Can outcome be verified">
          <rect class="dd-mask" x="240" y="324" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="240" y="324" width="216" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="248" y="330" width="40" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="268" y="339" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="348" y="361" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is marginal COGS per user</text>
          <text class="dd-txt-muted" x="348" y="379" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">near zero?</text>
          <rect class="dd-mask" x="496" y="316" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="496" y="316" width="204" height="84" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="504" y="322" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="524" y="331" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="598" y="355" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Can outcome be verified</text>
          <text class="dd-txt-muted" x="598" y="373" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">automatically with zero ·</text>
          <text class="dd-txt-muted" x="598" y="386" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">attribution disputes?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Pure Per-Seat / Tiered Workspace, Outcome-Based Pricing, Is buyer pure ">
          <rect class="dd-mask" x="128" y="512" width="196" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="128" y="512" width="196" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="226" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pure Per-Seat / Tiered</text>
          <text class="dd-txt-ink" x="226" y="554" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Workspace</text>
          <text class="dd-txt-muted" x="226" y="572" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(e.g., Linear, Figma)</text>
          <rect class="dd-mask" x="364" y="520" width="204" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="364" y="520" width="204" height="60" rx="20" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="466" y="546" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Outcome-Based Pricing</text>
          <text class="dd-txt-muted" x="466" y="564" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Optional Base Platform Floor)</text>
          <rect class="dd-mask" x="608" y="516" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="608" y="516" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="616" y="522" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="636" y="531" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="710" y="553" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is buyer pure Dev/Infra</text>
          <text class="dd-txt-muted" x="710" y="571" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">comfortable with PAYG?</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Hybrid: Base Platform Fee +, Graduated Usage-Based">
          <rect class="dd-mask" x="228" y="684" width="232" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="228" y="684" width="232" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="344" y="710" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hybrid: Base Platform Fee +</text>
          <text class="dd-txt-muted" x="344" y="728" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Committed Credit Pool</text>
          <rect class="dd-mask" x="500" y="684" width="216" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="684" width="216" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="608" y="710" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Graduated Usage-Based</text>
          <text class="dd-txt-muted" x="608" y="728" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with Spend Alerts &amp; Commit Tiers</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Runtime Billing Guardrails">
          <rect class="dd-mask" x="360" y="808" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="360" y="808" width="224" height="56" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="840" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Runtime Billing Guardrails</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: 75% &amp; 90% Pool Alerts, Soft Cap: Auto-Top-Up Pack, Hard Cap: Graceful D">
          <rect class="dd-mask" x="112" y="960" width="188" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="112" y="960" width="188" height="60" rx="20" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="206" y="986" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">75% &amp; 90% Pool Alerts</text>
          <text class="dd-txt-muted" x="206" y="1004" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Slack / Email / Webhook)</text>
          <rect class="dd-mask" x="340" y="960" width="224" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="340" y="960" width="224" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="452" y="986" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Soft Cap: Auto-Top-Up Pack</text>
          <text class="dd-txt-muted" x="452" y="1004" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or Overage Rate</text>
          <rect class="dd-mask" x="604" y="960" width="224" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="604" y="960" width="224" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="716" y="986" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hard Cap: Graceful Degrade</text>
          <text class="dd-txt-muted" x="716" y="1004" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">to Lightweight Model / Queue</text>
        </g>
        <line class="dd-rule" x1="40" y1="1052" x2="920" y2="1052" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1068" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1080" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1088" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="1080" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1088" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-external" x="265" y="1080" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1088" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-optional" x="385" y="1080" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="405" y="1088" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-focal" x="510" y="1080" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="530" y="1088" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 1.5 Production Implementation: Atomic Double-Entry Credit Ledger (PostgreSQL)

Never implement credit balances with naive `UPDATE workspaces SET credits = credits - $1` statements. Concurrent agent workers will create lost updates, retries will double-charge customers, and finance will have no auditable trail for ASC 606 breakage or customer billing disputes. Model credits as an **append-only ledger** paired with idempotency keys and row-level locking on the active grant bucket:

```sql
-- Append-only credit ledger with bucketed grants (committed vs. top-up vs. promotional)
CREATE TABLE credit_grants (
    grant_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id            UUID NOT NULL,
    grant_type        TEXT NOT NULL CHECK (grant_type IN ('committed', 'rollover', 'topup', 'promo')),
    initial_credits   BIGINT NOT NULL CHECK (initial_credits > 0),
    remaining_credits BIGINT NOT NULL CHECK (remaining_credits >= 0),
    priority          SMALLINT NOT NULL, -- Burn expiring committed/promo credits before non-expiring topups
    expires_at        TIMESTAMPTZ NOT NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_credit_grants_burn_order
    ON credit_grants (org_id, priority ASC, expires_at ASC)
    WHERE remaining_credits > 0;

CREATE TABLE credit_operations (
    org_id            UUID NOT NULL,
    idempotency_key   TEXT NOT NULL,
    op_type           TEXT NOT NULL CHECK (op_type IN ('consume', 'grant', 'refund')),
    action_type       TEXT NOT NULL,
    credits_requested BIGINT NOT NULL CHECK (credits_requested > 0),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (org_id, idempotency_key)
);

CREATE TABLE credit_ledger_entries (
    entry_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id            UUID NOT NULL,
    grant_id          UUID REFERENCES credit_grants(grant_id),
    idempotency_key   TEXT NOT NULL,
    action_type       TEXT NOT NULL,           -- e.g., 'agent_run_frontier', 'doc_extract', 'stripe_grant'
    credits_delta     BIGINT NOT NULL CHECK (credits_delta <> 0), -- Negative for consumption, positive for grants/refunds
    is_overage        BOOLEAN NOT NULL DEFAULT FALSE,
    metadata          JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    FOREIGN KEY (org_id, idempotency_key)
        REFERENCES credit_operations(org_id, idempotency_key)
);

CREATE INDEX idx_credit_ledger_org_idem
    ON credit_ledger_entries (org_id, idempotency_key);

-- Atomic idempotent credit drawdown with ordered bucket consumption and overage fallback.
-- Execute under PostgreSQL default READ COMMITTED isolation so a racing duplicate worker
-- observes committed ledger entries immediately after unblocking on the PK conflict.
CREATE OR REPLACE FUNCTION consume_org_credits(
    p_org_id          UUID,
    p_idempotency_key TEXT,
    p_action_type     TEXT,
    p_credits_needed  BIGINT,
    p_allow_overage   BOOLEAN DEFAULT TRUE,
    p_metadata        JSONB DEFAULT '{}'::jsonb
) RETURNS TABLE (consumed_from_pool BIGINT, billed_as_overage BIGINT, duplicate BOOLEAN)
LANGUAGE plpgsql AS $$
DECLARE
    v_remaining_to_debit BIGINT := p_credits_needed;
    v_grant              RECORD;
    v_take               BIGINT;
    v_pool_total         BIGINT := 0;
    v_inserted_rows      INT;
BEGIN
    -- 1. Serialize per-org grant scans & top-ups to prevent phantom-grant races
    PERFORM pg_advisory_xact_lock(hashtextextended(p_org_id::text, 0));

    -- 2. Race-safe idempotency claim via PK conflict (blocks concurrent duplicate workers)
    INSERT INTO credit_operations (org_id, idempotency_key, op_type, action_type, credits_requested)
    VALUES (p_org_id, p_idempotency_key, 'consume', p_action_type, p_credits_needed)
    ON CONFLICT (org_id, idempotency_key) DO NOTHING;

    GET DIAGNOSTICS v_inserted_rows = ROW_COUNT;
    IF v_inserted_rows = 0 THEN
        -- Return the originally committed pool/overage split so crashed workers
        -- retrying downstream Stripe metering do not silently drop overage revenue
        RETURN QUERY
        SELECT
            COALESCE(SUM(CASE WHEN NOT is_overage THEN -credits_delta ELSE 0 END), 0)::BIGINT,
            COALESCE(SUM(CASE WHEN is_overage THEN -credits_delta ELSE 0 END), 0)::BIGINT,
            TRUE
        FROM credit_ledger_entries
        WHERE org_id = p_org_id
          AND idempotency_key = p_idempotency_key;
        RETURN;
    END IF;

    -- 3. Lock active non-expired grants in deterministic burn order (prevents deadlocks)
    FOR v_grant IN
        SELECT grant_id, remaining_credits
        FROM credit_grants
        WHERE org_id = p_org_id
          AND remaining_credits > 0
          AND expires_at > now()
        ORDER BY priority ASC, expires_at ASC, grant_id ASC
        FOR UPDATE
    LOOP
        EXIT WHEN v_remaining_to_debit <= 0;

        v_take := LEAST(v_grant.remaining_credits, v_remaining_to_debit);

        UPDATE credit_grants
        SET remaining_credits = remaining_credits - v_take
        WHERE grant_id = v_grant.grant_id;

        INSERT INTO credit_ledger_entries (
            org_id, grant_id, idempotency_key, action_type, credits_delta, is_overage, metadata
        ) VALUES (
            p_org_id, v_grant.grant_id, p_idempotency_key,
            p_action_type, -v_take, FALSE, p_metadata
        );

        v_pool_total := v_pool_total + v_take;
        v_remaining_to_debit := v_remaining_to_debit - v_take;
    END LOOP;

    -- 4. Enforce hard cap vs. metered overage
    IF v_remaining_to_debit > 0 THEN
        IF NOT p_allow_overage THEN
            RAISE EXCEPTION 'INSUFFICIENT_CREDITS: org % requires % more credits',
                p_org_id, v_remaining_to_debit USING ERRCODE = 'P0002';
        END IF;

        INSERT INTO credit_ledger_entries (
            org_id, grant_id, idempotency_key, action_type, credits_delta, is_overage, metadata
        ) VALUES (
            p_org_id, NULL, p_idempotency_key, p_action_type,
            -v_remaining_to_debit, TRUE, p_metadata
        );
    END IF;

    RETURN QUERY SELECT v_pool_total, v_remaining_to_debit, FALSE;
END;
$$;
```

---

## 2. Choosing the Right Value Metric

Your **Value Metric (价值度量指标)**—the exact unit on which your price scales—is the highest-leverage variable in B2B monetization. Empirical benchmarks across thousands of SaaS companies consistently show that changing the value metric moves expansion revenue and net retention $2\times$ to $4\times$ more than optimizing price levels or tweaking feature gates.

### 2.1 The Three-Test Selection Framework

Every candidate value metric must pass all three tests simultaneously. Failing even one introduces systematic leakage or churn.

<doc-tabs>
<doc-tab title="Test 1: Value Alignment">

**Question**: As the customer's count of metric $M$ increases, does their realized economic value (revenue generated, labor saved, or risk mitigated) increase monotonically?

- **Quantitative Threshold**: Across active customer cohorts, correlation between $\Delta M$ and customer-reported ROI or 12-month logo retention should satisfy $\rho > 0.70$.
- **Failure Mode**: Charging by *database rows* or *raw log gigabytes* when 85% of customer logs are noisy debug chatter. Customers immediately invest engineering sprints to filter out data before sending it to you—turning your value metric into an adversarial tax.
- **Gold Standard**: Stripe (% of GMV), HubSpot (Marketing Contacts—not total CRM records), Datadog (Monitored Infrastructure Hosts + Ingested Spans).

</doc-tab>
<doc-tab title="Test 2: Natural Expansion">

**Question**: Does $M$ grow organically as the customer's business succeeds, driving automatic NRR $> 115\%$ without requiring an account executive to renegotiate the contract every quarter?

- **Quantitative Threshold**: Healthy B2B platforms target $\ge 40\%$ of net-new ARR from existing-customer expansion once past $\$5\text{M}$ ARR.
- **Failure Mode**: Charging by *number of workspaces* or *production environments* (usually fixed at 2–3: staging, prod, DR). A customer can 10x their revenue on your platform while still paying for "1 production environment."
- **Gold Standard**: Monthly Active Users (MAU) for identity platforms (Auth0/Clerk), Monitored Repositories / Active Committers for DevSecOps, Resolved Cases for AI support agents.

</doc-tab>
<doc-tab title="Test 3: Forecastability & Comprehension">

**Question**: Can the economic buyer (VP of Engineering, Head of Ops, CFO) understand the metric in 10 seconds and forecast their next 12-month bill within $\pm 15\%$ before signing the order form?

- **Quantitative Threshold**: Month-over-month coefficient of variation $\text{CV} = \sigma_M / \mu_M < 0.25$ for steady-state accounts, and zero opaque "black-box multipliers."
- **Failure Mode**: Charging by *compute-seconds × memory-GB × token-cache-miss-ratio*. Even if technically exact for your COGS, buyers cannot budget it, procurement stalls for 6 weeks asking for worst-case caps, and sales reps cannot quote a deal without an SE running a simulator.
- **Gold Standard**: Smooth, intuitive business objects (e.g., *Analyzed PRs*, *Tracked Contacts*, *Enriched Accounts*, or *Monthly Credit Tiers* anchored to concrete workflow equivalents like "Includes 5,000 automated invoices/mo").

</doc-tab>
</doc-tabs>

### 2.2 Anti-Pattern Autopsy: Weak vs. High-Leverage Value Metrics

| Product Domain | Weak Value Metric (Anti-Pattern) | Why It Breaks | High-Leverage Value Metric |
| :--- | :--- | :--- | :--- |
| **AI Coding / PR Review Tool** | Per-line of code analyzed or raw tokens | Penalizes monorepos and verbose languages; unpredictable token spikes | **Active Contributing Developers** + **Committed AI Action Credits** |
| **Customer Data / Analytics** | Raw API events ingested | Incentivizes teams to strip telemetry, blinding their own analytics | **Monthly Tracked Users (MTU)** with soft event-per-MTU multiplier |
| **B2B CRM / Marketing Automation** | Total contacts stored in database | Forces customers to delete cold historical leads right before billing cutoff | **Active Marketing Contacts** (contacts emailed/targeted this cycle) |
| **Security & Compliance SaaS** | Number of security admin seats | Only 2–4 security engineers log in even at a 2,000-person enterprise | **Total Protected Employees / Cloud Assets Monitored** |
| **AI Document / Invoice Processing** | Storage gigabytes | A 50-page scanned PDF and a 50-page clean JSON differ $100\times$ in bytes | **Processed Documents / Verified Extractions** |

### 2.3 Empirical Audit: Testing Candidate Value Metrics in SQL

Before locking in a value metric during a pricing overhaul, run a telemetry correlation audit against your existing customer base to verify which usage dimension best tracks retention (value alignment) while exhibiting low month-to-month volatility (forecastability):

```sql
-- Compare candidate value metrics on retention correlation and forecastability (CV)
WITH monthly_usage AS (
    SELECT
        org_id,
        date_trunc('month', event_time) AS usage_month,
        COUNT(DISTINCT user_id) FILTER (WHERE event_type = 'core_action') AS active_seats,
        COUNT(*) FILTER (WHERE event_type = 'workflow_completed')          AS workflows_completed,
        SUM(llm_tokens_total) / 1000.0                                     AS kilo_tokens,
        COUNT(DISTINCT resource_id)                                        AS monitored_assets
    FROM product_events
    WHERE event_time >= now() - INTERVAL '12 months'
    GROUP BY 1, 2
),
org_stats AS (
    SELECT
        u.org_id,
        o.retained_12m::int AS retained_flag,
        o.arr_expansion_ratio,
        AVG(active_seats) AS avg_seats,
        STDDEV_POP(active_seats) / NULLIF(AVG(active_seats), 0) AS cv_seats,
        AVG(workflows_completed) AS avg_workflows,
        STDDEV_POP(workflows_completed) / NULLIF(AVG(workflows_completed), 0) AS cv_workflows,
        AVG(kilo_tokens) AS avg_ktokens,
        STDDEV_POP(kilo_tokens) / NULLIF(AVG(kilo_tokens), 0) AS cv_ktokens,
        AVG(monitored_assets) AS avg_assets,
        STDDEV_POP(monitored_assets) / NULLIF(AVG(monitored_assets), 0) AS cv_assets
    FROM monthly_usage u
    JOIN org_cohorts o ON o.org_id = u.org_id
    GROUP BY 1, 2, 3
    HAVING COUNT(*) >= 6
)
SELECT
    metric_name,
    ROUND(retention_corr::numeric, 3)   AS corr_with_retention,
    ROUND(expansion_corr::numeric, 3)   AS corr_with_expansion,
    ROUND(median_cv::numeric, 3)        AS median_monthly_volatility_cv
FROM (
    SELECT 'active_seats'        AS metric_name,
           CORR(LN(avg_seats + 1), retained_flag)       AS retention_corr,
           CORR(LN(avg_seats + 1), arr_expansion_ratio) AS expansion_corr,
           PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY cv_seats) AS median_cv
    FROM org_stats
    UNION ALL
    SELECT 'workflows_completed',
           CORR(LN(avg_workflows + 1), retained_flag),
           CORR(LN(avg_workflows + 1), arr_expansion_ratio),
           PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY cv_workflows)
    FROM org_stats
    UNION ALL
    SELECT 'kilo_tokens',
           CORR(LN(avg_ktokens + 1), retained_flag),
           CORR(LN(avg_ktokens + 1), arr_expansion_ratio),
           PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY cv_ktokens)
    FROM org_stats
    UNION ALL
    SELECT 'monitored_assets',
           CORR(LN(avg_assets + 1), retained_flag),
           CORR(LN(avg_assets + 1), arr_expansion_ratio),
           PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY cv_assets)
    FROM org_stats
) audit
ORDER BY corr_with_retention DESC;
```

In a typical AI workflow platform, `kilo_tokens` will show high volatility ($\text{CV} \approx 0.65$) and mediocre retention correlation, whereas `workflows_completed` or `monitored_assets` will show strong retention alignment ($\rho > 0.65$) and tight forecastability ($\text{CV} < 0.22$). That empirical gap is your proof to leadership for abstracting tokens behind workflow credits.

---

## 3. Good–Better–Best Packaging & Enterprise Tier Fencing

Packaging determines **who buys what** and **how naturally accounts climb your ACV ladder**. Poor packaging either starves the self-serve tier (destroying PLG acquisition) or gives away enterprise compliance features in Pro (destroying your ability to close six-figure deals).

### 3.1 Anchoring, Decoy Psychology & The 3+1 Tier Architecture

Behavioral economics demonstrates that buyers struggle to evaluate absolute price fairness in isolation; they judge value **comparatively against adjacent options**:

- **Reference Anchoring (价格锚定)**: Displaying a high-ACV tier (e.g., Business at $\$799/\text{month}$ or Enterprise "Custom from $\$36\text{K}/\text{yr}$") shifts the buyer's reference point upward, making the target Pro tier ($\$199/\text{month}$) feel objectively reasonable.
- **Asymmetric Dominance / Decoy Positioning (诱饵效应)**: When **Starter** covers only individual/toy usage (`$49/mo`, `2,500 credits`) and **Pro** unlocks frontier models, core team workflows, and $6\times$ the credit pool (`15,000 credits`) for $\approx 4.1\times$ the price (`$199/mo`)—cutting effective unit credit cost by $32\%$—Pro mathematically dominates Starter for any active team. Well-tuned B2B pricing pages convert **60%–75%** of self-serve buyers directly into the highlighted middle tier.
- **Cognitive Load Cap**: Never exceed **3 self-serve tiers + 1 Enterprise contact-sales tier** (4 columns maximum). Adding a 5th column causes paradox-of-choice abandonment and forces users into endless feature-matrix scrolling.

> [!IMPORTANT]
> **The Golden Rule of Feature Fencing**: Put **100% of core workflow utility** in Pro (and enough in Free/Starter to reach the "Aha!" moment without talking to sales). Never cripple core product quality—like hiding basic search, CSV export, or decent model accuracy—behind Enterprise. Gate **Enterprise** exclusively on **organizational governance, identity lifecycle, security compliance, deployment isolation, and procurement risk transfer**.

### 3.2 Reference B2B SaaS & AI Platform Packaging Matrix

| Attribute | Starter (Self-Serve) | Pro / Growth (Highlighted) | Business / Scale | Enterprise (Sales-Led) |
| :--- | :--- | :--- | :--- | :--- |
| **Target Buyer Persona** | Individual builder / early startup | High-velocity product/ops team (5–30) | Multi-team department (30–150) | CISO / VP Eng / Procurement (150+) |
| **Billing Structure** | \$49 / mo (flat) | \$199 / mo + \$25 / extra seat | \$799 / mo + \$45 / extra seat | Custom Annual (starting \$36K/yr) |
| **Included Credit Pool** | 2,500 credits / mo | 15,000 credits / mo | 75,000 credits / mo | Custom Annual Pool (rollover enabled) |
| **Overage Rate** | Hard cap (upgrade prompt) | \$0.020 / credit (auto-alerts) | \$0.015 / credit | Negotiated volume tier (\$0.008–\$0.012) |
| **Core Workflow & AI Engine** | Full core workflow, standard models | Full core workflow + frontier models + API | Full + priority inference queue + custom evals | Full + dedicated model throughput / ZDR |
| **Collaboration & History** | 1 workspace, 30-day history | Unlimited projects, 1-yr history, Slack/Linear sync | Cross-team workspaces, environments, approvals | Unlimited retention + legal hold policies |
| **Identity & Access Control** | Email + Google/GitHub OAuth | Basic roles (Admin / Member / Viewer) | **SAML 2.0 / OIDC SSO**, custom RBAC roles | **SSO + SCIM 2.0** (Okta/Entra), ABAC, domain capture |
| **Security & Auditability** | TLS 1.3 + AES-256 at rest | SOC 2 report via Trust Center | Immutable Audit Logs (90d), IP allowlists | **SIEM streaming**, CMEK (KMS), HIPAA BAA, EU residency |
| **Deployment & SLA** | Multi-tenant cloud (best effort) | Multi-tenant cloud (99.5% target) | 99.9% SLA + priority support | **99.95%–99.99% SLA**, PrivateLink / Dedicated VPC / BYOC |
| **Commercial & Procurement** | Credit card only | Credit card / ACH | Credit card / ACH / standard MSA | Custom MSA/DPA redlines, PO/Net-30/60, Dedicated TAM |

### 3.3 Why Enterprise Buyers Willingly Pay $3\times$–$5\times$ for Governance Fences

Engineers frequently criticize charging extra for SSO/SAML ("the SSO Tax"). In reality, enterprise pricing is not charging for 40 lines of SAML XML parsing—it is pricing **organizational risk transfer and procurement overhead**:

- **SAML 2.0 / OIDC + SCIM 2.0 (`RFC 7643` / `RFC 7644`)**: Eliminates orphaned accounts when an employee is terminated. One unrevoked ex-employee token can trigger a reportable breach; automated SCIM deprovisioning is a hard compliance mandate for SOC 2 and ISO 27001 audits.
- **Audit Logs & SIEM Export**: Enterprises require tamper-evident `who did what, when, from which IP` logs streamed continuously to Splunk, Datadog, or Snowflake.
- **Zero Data Retention (ZDR) & Private Networking**: Regulated buyers (fintech, healthcare, defense) require contractual guarantees that prompts/outputs are never logged by upstream model providers, coupled with AWS PrivateLink or Bring-Your-Own-Cloud (BYOC) execution planes.
- **Procurement & Legal Burden**: Closing a $\$60\text{K}$ enterprise contract absorbs 15–40 hours of Solutions Engineering, Infosec questionnaire responses (300-row SIG/CAIQ spreadsheets), outside-counsel MSA redlines, and Net-60 collections risk. Your Enterprise floor must cover that fixed Go-To-Market (GTM) cost while preserving $> 75\%$ gross margin.

> [!TIP]
> **Smart SSO Placement**: If you sell a developer-led PLG product, locking basic Google/GitHub OAuth behind Enterprise feels hostile and sparks public backlash. Keep OAuth free everywhere, put **SAML SSO** at the Business/Enterprise boundary (or offer an affordable security add-on for startups undergoing their first SOC 2 audit), and reserve **SCIM automated lifecycle + Domain Enforcement + SIEM + CMEK + Custom MSA** strictly for Enterprise.

### 3.4 Production Code: Declarative Entitlement & Override Registry (TypeScript)

Never scatter `if (org.plan === 'enterprise')` checks across your codebase. When Sales closes a custom Enterprise deal that includes SCIM and EU Residency but *not* Dedicated VPC—or grants a Pro customer a 60-day Audit Log trial—hardcoded tier checks turn into spaghetti. Separate **Plan Templates** from **Capability Entitlements** and per-org **Contract Overrides**:

```typescript
export type PlanTier = 'starter' | 'pro' | 'business' | 'enterprise';

export interface OrgEntitlements {
  readonly includedSeats: number;
  readonly monthlyCreditPool: number;
  readonly allowOverage: boolean;
  readonly overageUnitPriceMicroUsd: number; // Integer micro-USD (1_000_000 = $1.00) to avoid fractional-cent floats
  readonly auditLogRetentionDays: number;
  readonly features: {
    readonly frontierModels: boolean;
    readonly samlSso: boolean;
    readonly scimProvisioning: boolean;
    readonly customRbac: boolean;
    readonly siemStreaming: boolean;
    readonly cmekEncryption: boolean;
    readonly zeroDataRetention: boolean;
    readonly privateLinkVpc: boolean;
  };
}

export const BASE_PLAN_ENTITLEMENTS: Record<PlanTier, OrgEntitlements> = {
  starter: {
    includedSeats: 3,
    monthlyCreditPool: 2_500,
    allowOverage: false,
    overageUnitPriceMicroUsd: 0,
    auditLogRetentionDays: 7,
    features: {
      frontierModels: false,
      samlSso: false,
      scimProvisioning: false,
      customRbac: false,
      siemStreaming: false,
      cmekEncryption: false,
      zeroDataRetention: false,
      privateLinkVpc: false,
    },
  },
  pro: {
    includedSeats: 10,
    monthlyCreditPool: 15_000,
    allowOverage: true,
    overageUnitPriceMicroUsd: 20_000, // $0.020/credit
    auditLogRetentionDays: 30,
    features: {
      frontierModels: true,
      samlSso: false,
      scimProvisioning: false,
      customRbac: false,
      siemStreaming: false,
      cmekEncryption: false,
      zeroDataRetention: false,
      privateLinkVpc: false,
    },
  },
  business: {
    includedSeats: 30,
    monthlyCreditPool: 75_000,
    allowOverage: true,
    overageUnitPriceMicroUsd: 15_000, // $0.015/credit
    auditLogRetentionDays: 90,
    features: {
      frontierModels: true,
      samlSso: true,
      scimProvisioning: false,
      customRbac: true,
      siemStreaming: false,
      cmekEncryption: false,
      zeroDataRetention: false,
      privateLinkVpc: false,
    },
  },
  enterprise: {
    includedSeats: 100,
    monthlyCreditPool: 300_000,
    allowOverage: true,
    overageUnitPriceMicroUsd: 10_000, // $0.010/credit
    auditLogRetentionDays: 365,
    features: {
      frontierModels: true,
      samlSso: true,
      scimProvisioning: true,
      customRbac: true,
      siemStreaming: true,
      cmekEncryption: true,
      zeroDataRetention: true,
      privateLinkVpc: true,
    },
  },
};

export interface ContractOverride {
  includedSeats?: number;
  monthlyCreditPool?: number;
  allowOverage?: boolean;
  overageUnitPriceMicroUsd?: number;
  auditLogRetentionDays?: number;
  features?: Partial<OrgEntitlements['features']>;
  expiresAt?: Date;
}

export function resolveEntitlements(
  tier: PlanTier,
  overrides: ContractOverride[] = [],
  now: Date = new Date()
): OrgEntitlements {
  const base = BASE_PLAN_ENTITLEMENTS[tier];
  let merged: OrgEntitlements = { ...base, features: { ...base.features } };

  for (const ov of overrides) {
    if (ov.expiresAt && ov.expiresAt <= now) continue;
    merged = {
      ...merged,
      includedSeats: ov.includedSeats ?? merged.includedSeats,
      monthlyCreditPool: ov.monthlyCreditPool ?? merged.monthlyCreditPool,
      allowOverage: ov.allowOverage ?? merged.allowOverage,
      overageUnitPriceMicroUsd: ov.overageUnitPriceMicroUsd ?? merged.overageUnitPriceMicroUsd,
      auditLogRetentionDays: ov.auditLogRetentionDays ?? merged.auditLogRetentionDays,
      features: { ...merged.features, ...(ov.features ?? {}) },
    };
  }
  return merged;
}
```

---

## 4. Willingness-to-Pay (WTP) Research & Empirical Price Discovery

Guessing prices in a founder conference room or copying a competitor's pricing page guarantees mispricing: competitors frequently misprice their own products, or operate under completely different CAC and gross-margin structures. Rigorous B2B teams combine three complementary methods—**Van Westendorp** for acceptable price range, **Gabor-Granger** for revenue/profit elasticity, and **Mom Test interviews** for real budget authority.

### 4.1 Van Westendorp Price Sensitivity Meter (PSM)

Designed by Dutch economist Peter van Westendorp (1976), the PSM avoids direct "What would you pay?" anchoring bias by asking qualified target buyers (minimum $n \ge 40$ per buyer segment) **four ordered boundary questions** for a clearly described product bundle:

1. **Too Cheap ($p_{\text{tc}}$)**: *"At what price would you consider this product so inexpensive that you would question its reliability or security?"*
2. **Bargain / Good Value ($p_{\text{c}}$)**: *"At what price would you consider this product a bargain—great value for the money?"*
3. **Getting Expensive ($p_{\text{e}}$)**: *"At what price does this product start to feel expensive, though you would still consider buying it?"*
4. **Too Expensive ($p_{\text{te}}$)**: *"At what price is this product so expensive that you would not consider buying it regardless of value?"*

Enforce strict respondent monotonicity ($p_{\text{tc}} < p_{\text{c}} < p_{\text{e}} < p_{\text{te}}$) at survey submission time to filter out speeders and gibberish responses. From the empirical distributions across respondents, construct four cumulative functions of candidate price $p$:

$$
\begin{aligned}
\text{TooCheap}(p) &= P(p_{\text{tc}} \ge p) \quad (\text{monotonically decreasing}) \\
\text{NotCheap}(p) &= P(p_{\text{c}} < p) \quad (\text{monotonically increasing}) \\
\text{NotExpensive}(p) &= P(p_{\text{e}} > p) \quad (\text{monotonically decreasing}) \\
\text{TooExpensive}(p) &= P(p_{\text{te}} \le p) \quad (\text{monotonically increasing})
\end{aligned}
$$

Their four intersections define the buyer segment's **Acceptable Price Range (APR)**:

- **PMC (Point of Marginal Cheapness)**: $\text{TooCheap}(p) = \text{NotCheap}(p)$. Below this price, lost sales due to quality skepticism exceed gains from cheapness.
- **PME (Point of Marginal Expensiveness)**: $\text{TooExpensive}(p) = \text{NotExpensive}(p)$. Above this price, buyer resistance accelerates sharply.
- **OPP (Optimal Price Point)**: $\text{TooCheap}(p) = \text{TooExpensive}(p)$. Minimizes total rejection from both ends.
- **IDP (Indifference Price Point)**: $\text{NotCheap}(p) = \text{NotExpensive}(p)$. The market's perceived "normal" price anchor.

Because $p_{\text{tc}} < p_{\text{c}} < p_{\text{e}} < p_{\text{te}}$, it is mathematically guaranteed that $\text{PMC} \le \{\text{OPP}, \text{IDP}\} \le \text{PME}$.

> [!WARNING]
> **Van Westendorp Does Not Maximize Profit**: The **OPP** minimizes *price objection*, not *revenue*. In B2B SaaS with strong product differentiation, the profit-maximizing price almost always lies in the upper half of the Acceptable Price Range—between **IDP** and **PME**. Extend Van Westendorp with the **Newton–Miller–Smith (NMS)** follow-up (asking 1–5 purchase likelihood at each respondent's Bargain and Expensive points) or transition directly to Gabor-Granger to locate the true revenue peak.

### 4.2 Gabor-Granger Demand & Revenue Elasticity

When testing discrete price points for a specific tier (e.g., $\$99, \$149, \$199, \$249, \$299, \$399/\text{month}$), Gabor-Granger measures direct purchase intent along an adaptive price staircase:

1. Show a respondent a randomly chosen starting price $p_k$ from your ladder and ask their probability of purchasing within the next 6 months (typically mapping "Definitely Buy" $\to 0.85$, "Probably Buy" $\to 0.45$, others $\to 0$ to correct for hypothetical survey optimism).
2. If they accept $p_k$, step upward ($p_{k+1}$) until they reject; if they reject, step downward ($p_{k-1}$) until they accept.
3. Aggregate acceptance probabilities across all respondents to form the empirical demand curve $D(p)$, then solve for both revenue-maximizing and **gross-profit-maximizing** prices given variable COGS $c_{\text{var}}$ per account:

$$
p^*_{\text{rev}} = \arg\max_{p}\; p \cdot D(p), \qquad
p^*_{\text{profit}} = \arg\max_{p}\; (p - c_{\text{var}}) \cdot D(p)
$$

At the continuous optimum, the **Lerner Index** links optimal gross margin directly to the point price elasticity of demand $\varepsilon(p) = \frac{p}{D(p)}\frac{dD}{dp}$:

$$
\frac{p^* - c_{\text{var}}}{p^*} = -\frac{1}{\varepsilon(p^*)}
$$

If demand is inelastic ($\lvert \varepsilon \rvert = 1.4$), your optimal margin is $1/1.4 \approx 71\%$; raising price by $20\%$ sacrifices far less volume than the revenue gained per retained customer.

### 4.3 Production Python Analysis Script: Van Westendorp & Gabor-Granger Solver

```python
from dataclasses import dataclass
import numpy as np


@dataclass(frozen=True)
class VanWestendorpResult:
    pmc: float  # Lower bound of Acceptable Price Range
    opp: float  # Optimal Price Point (minimum total resistance)
    idp: float  # Indifference Price Point
    pme: float  # Upper bound of Acceptable Price Range


def _first_crossing(grid: np.ndarray, dec_curve: np.ndarray, inc_curve: np.ndarray) -> float:
    """Linearly interpolate the intersection of a decreasing and an increasing CDF curve."""
    diff = dec_curve - inc_curve
    idx = np.where(diff <= 0)[0]
    if len(idx) == 0:
        return float(grid[-1])
    i = int(idx[0])
    if i == 0:
        return float(grid[0])
    # Linear interpolation between grid[i-1] and grid[i]
    x0, x1 = grid[i - 1], grid[i]
    y0, y1 = diff[i - 1], diff[i]
    return float(x0 + (0.0 - y0) * (x1 - x0) / (y1 - y0))


def compute_van_westendorp(
    too_cheap: np.ndarray,
    cheap: np.ndarray,
    expensive: np.ndarray,
    too_expensive: np.ndarray,
    steps: int = 1000,
) -> VanWestendorpResult:
    # Filter strictly monotonic respondents only (tc < c < e < te)
    valid = (too_cheap < cheap) & (cheap < expensive) & (expensive < too_expensive)
    tc, c, e, te = too_cheap[valid], cheap[valid], expensive[valid], too_expensive[valid]
    if len(tc) < 20:
        raise ValueError(f"Insufficient valid respondents ({len(tc)}); collect n >= 40 per segment.")

    grid = np.linspace(float(tc.min()), float(te.max()), steps)

    # Vectorized empirical survival / CDF curves
    too_cheap_curve = (tc[:, None] >= grid[None, :]).mean(axis=0)      # Decreasing
    not_cheap_curve = (c[:, None] < grid[None, :]).mean(axis=0)        # Increasing
    not_expensive_curve = (e[:, None] > grid[None, :]).mean(axis=0)    # Decreasing
    too_expensive_curve = (te[:, None] <= grid[None, :]).mean(axis=0)  # Increasing

    return VanWestendorpResult(
        pmc=_first_crossing(grid, too_cheap_curve, not_cheap_curve),
        opp=_first_crossing(grid, too_cheap_curve, too_expensive_curve),
        idp=_first_crossing(grid, not_expensive_curve, not_cheap_curve),
        pme=_first_crossing(grid, not_expensive_curve, too_expensive_curve),
    )


def optimize_gabor_granger(
    price_ladder: np.ndarray,
    max_wtp_per_respondent: np.ndarray,
    variable_cogs_per_account: float,
    optimism_discount: float = 0.70,
) -> dict[str, float]:
    """Compute demand curve, revenue peak, and variable-COGS-adjusted gross profit peak."""
    demand = np.array([(max_wtp_per_respondent >= p).mean() * optimism_discount for p in price_ladder])
    expected_rev = price_ladder * demand
    expected_gp = (price_ladder - variable_cogs_per_account) * demand

    rev_idx = int(np.argmax(expected_rev))
    gp_idx = int(np.argmax(expected_gp))
    return {
        "revenue_optimal_price": float(price_ladder[rev_idx]),
        "revenue_at_opt": float(expected_rev[rev_idx]),
        "profit_optimal_price": float(price_ladder[gp_idx]),
        "gross_profit_at_opt": float(expected_gp[gp_idx]),
        "demand_at_profit_opt": float(demand[gp_idx]),
    }
```

### 4.4 Mom Test Interviews: Extracting Real Budget Without Asking Hypotheticals

Quantitative surveys fail when you have fewer than 30 target enterprise buyers (e.g., selling $\$150\text{K}$ infrastructure software to Fortune 500 CISOs). In low-$N$ B2B markets, run **Mom Test** discovery interviews—never pitch your price first, and never ask future hypotheticals. Interrogate **past spending behavior, budget buckets, and approval thresholds**:

| Weak Question (Generates Polite Lies) | Mom Test Question (Extracts Hard Budget Signal) | Exact Pricing Intelligence Uncovered |
| :--- | :--- | :--- |
| *"Would you pay \$500/month for an AI incident triage tool?"* | *"Walk me through the last two tools your engineering team bought this year—what were they, how much did they cost, and whose budget did they come out of?"* | Real budget pool (Engineering Ops vs. Security), actual ACV comfort zone, and internal sponsor title. |
| *"How much is solving this problem worth to you?"* | *"How many engineer-hours per week are currently burned on on-call triage, and have you tried hiring or buying software to fix it in the past 12 months?"* | Quantified cost of status quo (anchoring ROI at $5\times$–$10\times$ your ACV) and proof of urgent willingness to spend. |
| *"Would annual billing be a dealbreaker?"* | *"At what dollar threshold do you have to pull in Procurement, Legal, or the CFO for sign-off versus putting it on a corporate card?"* | Exact **discretionary spend cliffs** (e.g., $\$10\text{K}$ VP card limit, $\$25\text{K}$ Director PO, $\$50\text{K}+$ formal RFP). Price Pro/Business right below the friction cliff. |
| *"Do you like our 3 pricing tiers?"* | *"When you renewed Datadog or Snowflake last quarter, what part of the invoice made your CFO push back?"* | Exact value-metric anxiety and required guardrail features (caps, rollover, committed tiers). |

---

## 5. Cash-Flow, Expansion Mechanics & Billing Infrastructure

Pricing strategy is realized only when cash lands in your bank account, churn stays compressed, and billing systems scale without engineering regressions.

### 5.1 Annual Prepay Math vs. Monthly Churn & Cost of Capital

Almost every B2B SaaS company offers a **15%–20% annual prepay discount** (often framed as *"2 months free"*, i.e., $d = 2/12 \approx 16.67\%$). Many founders copy this number blindly without verifying whether they are giving away margin or buying high-return retention.

Let $P_m$ be the monthly subscription price, $c_m$ the monthly logo churn rate on month-to-month plans, and $r_m$ the firm's monthly cost of capital (e.g., $r_a = 12\%$ annual WACC $\implies r_m \approx 0.95\%$). Define the monthly survival-discount factor $\lambda = \frac{1 - c_m}{1 + r_m}$.

The **Expected 12-Month Net Present Value (NPV)** of a monthly contract compared against an upfront annual contract with discount $d$ is:

$$
\text{NPV}_{\text{monthly}} = P_m \sum_{t=0}^{11} \lambda^t = P_m \cdot \frac{1 - \lambda^{12}}{1 - \lambda}, \qquad
\text{NPV}_{\text{annual}} = 12 P_m (1 - d)
$$

Setting $\text{NPV}_{\text{annual}} = \text{NPV}_{\text{monthly}}$ yields the exact **Break-Even Annual Discount $d^*$**:

$$
d^* = 1 - \frac{1}{12} \cdot \frac{1 - \lambda^{12}}{1 - \lambda}, \qquad \lambda = \frac{1 - c_m}{1 + r_m}
$$

| Monthly Churn Rate ($c_m$) | Implied Annualized Churn ($1-(1-c_m)^{12}$) | Expected 12-Mo NPV Multiple (at $r_a = 12\%$) | Exact Break-Even Discount ($d^*$) | Verdict on Offering 16.67% ("2 Months Free") |
| :---: | :---: | :---: | :---: | :--- |
| **1.0%** (Enterprise) | 11.4% | $10.80\times P_m$ | **10.0%** | Over-discounting; cap annual discount at **8%–10%** (or make Annual the *only* option) |
| **2.0%** (Mid-Market) | 21.5% | $10.25\times P_m$ | **14.6%** | Slightly aggressive; justified if cash funds immediate CAC payback |
| **3.0%** (SMB SaaS) | 30.6% | $9.73\times P_m$ | **18.9%** | **Strongly NPV-positive** (+2.2% net NPV gain plus Day-1 cash) |
| **5.0%** (Self-Serve PLG) | 46.0% | $8.78\times P_m$ | **26.8%** | **Massive arbitrage** (+10.1% net NPV gain; aggressively push annual at checkout) |
| **8.0%** (High-Churn Prosumer) | 63.2% | $7.58\times P_m$ | **36.9%** | **Critical survival lever** (consider 20%–25% annual discount) |

Beyond direct NPV arbitrage, annual prepay yields three second-order compounding advantages:

1. **Instant CAC Payback**: Collecting 12 months upfront turns a 9-month CAC payback period into **Day-1 negative working capital**, allowing you to self-fund growth without dilutive equity financing.
2. **Involuntary Churn Elimination**: Monthly credit cards fail at $2\%\text{–}4\%$ per billing cycle due to expirations and fraud holds. Annual billing cuts payment-failure touchpoints by $12\times$.
3. **Adoption Runway**: Buyers locked into an annual commitment invest the onboarding effort required to integrate your product deeply before their next renewal decision, structurally lowering Year-2 churn.

> [!NOTE]
> **Cash Flow vs. ASC 606 Revenue Recognition**: Collecting a $\$24{,}000$ annual prepay on January 1 puts $\$24{,}000$ into your operating bank account immediately, but GAAP/ASC 606 prohibits booking it as January revenue. You record $\$24{,}000$ as a **Deferred Revenue (递延收入)** liability on the balance sheet and recognize $\$2{,}000/\text{month}$ ratably over 12 months as performance obligations are delivered.

### 5.2 Multi-Year Contracts, Price Escalators & Ramp Deals

For deals above $\$50\text{K}$ ACV, shift from 1-year renewals to **2- or 3-year Total Contract Value (TCV)** structures with built-in expansion mechanics:

- **Automatic Renewal Escalators (价格递增条款)**: Embed a standard `5%` to `7%` annual uplift clause (or `CPI + 3%`, whichever is greater) in the MSA. If Procurement pushes back, trade a **capped renewal uplift** (e.g., *"capped at 5% upon renewal"*) in exchange for a 3-year commitment—never give away a permanent price freeze.
- **Contracted Ramp Schedules (阶梯爬坡合同)**: When a 500-person enterprise wants to pilot with 50 seats first, do not sign a tiny 1-year pilot that forces a full re-sale in Month 12. Structure a 3-year ramp: Year 1 = 50 seats ($\$30\text{K}$), Year 2 = 150 seats ($\$81\text{K}$), Year 3 = 350 seats ($\$168\text{K}$). The buyer gets phased budget alignment; you lock in contractual expansion ARR.

### 5.3 Grandfathering vs. Clean Price-Increase Playbook

Every high-growth B2B company eventually outgrows its early pricing. Handling legacy accounts poorly triggers either a social-media PR crisis or permanent operational debt (**SKU Sprawl**—maintaining 19 legacy billing plans with bespoke entitlement bugs for five years).

| Strategy | When to Use | Hidden Risk |
| :--- | :--- | :--- |
| **Permanent Grandfathering** | Tiny cohort of $< 50$ earliest design-partner believers (< 2% of ARR) | Fatal if applied broadly: fractures codebase, poisons NRR, creates toxic resentment when new buyers learn legacy peers pay $70\%$ less. |
| **Time-Boxed Legacy Grace Period (6–12 mo)** | **Default B2B Gold Standard** for established SMB/Mid-Market bases | Requires clean automated sunset dates in Stripe/billing engine so grace periods do not silently linger forever. |
| **Clean Migration + Value Offset** | When packaging changes substantially (e.g., bundling previously paid add-ons or AI credits into the new tier) | Fails if perceived value-add looks cosmetic; must pair with genuine capability upgrade. |

<doc-steps>
<doc-step title="Step 1: Segment Accounts by Utilization, Tenure & Risk (Day -90)">

Export all active accounts into four cohorts: (1) High-value Strategic Enterprise (top 20% ARR), (2) Healthy High-Utilization SMB/Mid-Market, (3) Recently Signed ($< 90$ days—exclude from immediate hike to avoid bait-and-switch backlash), and (4) Low-Utilization At-Risk accounts. Model expected logo churn sensitivity per cohort before finalizing rates.

</doc-step>
<doc-step title="Step 2: Ship Anchoring Value First & Prepare Migration Tooling (Day -75)">

Never raise prices in a vacuum right after a major outage or months of stagnation. Pair the pricing update with tangible shipped capabilities (faster models, new integrations, upgraded SLAs) and verify your billing migration scripts in staging—especially proration logic, active coupons, and annual renewal dates.

</doc-step>
<doc-step title="Step 3: Executive Pre-Briefing for Strategic Accounts (Day -60)">

Account Managers and founders personally contact the top 20% of ARR accounts *before* any mass email goes out. Frame the change around roadmap investment and offer a **12-month legacy rate lock** if they renew early or upgrade to an annual/multi-year contract before the cutoff date.

</doc-step>
<doc-step title="Step 4: Direct, Zero-Fluff Customer Notice with Annual Bridge Offer (Day -45 to -60)">

Send a concise, plain-text email from the CEO/Founder (never hidden inside a monthly marketing newsletter) containing exactly four elements: (1) Exact old price vs. new price and effective renewal date, (2) Concrete product value added since they joined, (3) **The Bridge Offer**—*"Lock in your current rate for the next 12 months by switching to annual billing before [Date]"* (this routinely converts $20\%\text{–}35\%$ of monthly customers into annual prepay in a single week!), and (4) A direct reply path for hardship cases.

</doc-step>
<doc-step title="Step 5: Automated Cutover, Churn-Save Monitoring & SKU Retirement (Day 0 to +30)">

Execute scheduled subscription migrations on each customer's natural renewal cycle (never mid-cycle). Instrument a live dashboard tracking cancellation reasons, support ticket sentiment, and bridge-offer conversion. Once legacy plans reach zero active subscriptions, archive legacy Price IDs in your billing provider so no zombie SKU can ever be assigned again.

</doc-step>
</doc-steps>

### 5.4 Billing Architecture: Merchant of Record (MoR) vs. Stripe Billing

As soon as you sell cross-border SaaS or hybrid credit plans, you face a fundamental architectural fork: own the payment/tax stack directly (**Stripe Billing + Tax**), outsource legal seller liability to a **Merchant of Record (MoR)**, or assemble a **Composable Enterprise Billing Stack** (dedicated metering engine + Stripe + ERP).

| Architectural Dimension | Merchant of Record (Paddle, FastSpring, Lemon Squeezy) | Stripe Billing + Stripe Tax | Composable Stack (Orb / Lago / Metronome + Stripe + NetSuite) |
| :--- | :--- | :--- | :--- |
| **Legal Seller of Record** | **The MoR** (MoR's name appears on invoice/card statement) | **Your Company** | **Your Company** |
| **Global VAT / GST / US Economic Nexus** | 100% handled & remitted under MoR's tax IDs | Calculated by Stripe Tax; **you** must register & file in each jurisdiction | Calculated via Avalara/Anrok/Stripe Tax; **you** file |
| **Typical All-In Cost** | **5.0% + \$0.50** per transaction (higher on international/wire) | **2.9% + \$0.30** cards + **0.7%** Billing + **0.5%** Tax (+1.5% intl/FX) $\approx 4.1\%\text{–}5.6\%$ | Metering SaaS (\$1K–\$5K/mo) + Stripe processing (~2.9% cards, **0.8% capped \$5 ACH**) |
| **Complex Hybrid / Credit-Pool Metering** | Limited (rigid subscription + basic add-ons) | Good (Stripe Billing Meters + Credit Grants APIs) | **Best-in-Class** (SQL-defined pricing, real-time burndown, rollover, custom ramps) |
| **Enterprise PO, ACH, Wire & Net-60** | Clunky (procurement hates buying through a third-party reseller) | Strong (Stripe Invoicing, ACH Direct Debit, Wire) | **Enterprise-Grade** (native CPQ sync, ASC 606 rev-rec schedules, NetSuite sync) |
| **Vendor Lock-In & Migration Pain** | **High** (MoR owns payment tokens & tax relationship) | Low-Moderate (standard card portability via Stripe) | Low (decoupled metering ledger from payment rails) |
| **Optimal Stage** | Bootstrapped / global SMB PLG ($< \$2\text{M}$ ARR) avoiding tax compliance overhead | Seed to Series B B2B SaaS ($\$0\text{–}\$15\text{M}$ ARR) | High-volume usage/AI SaaS & Enterprise ($\$5\text{M}+$ ARR, complex negotiated order forms) |

> [!TIP]
> **The ACH Margin Hack for Enterprise Invoices**: Never let a $\$50{,}000$ annual enterprise invoice run on a corporate Amex card at $3.2\%$ ($\$1{,}600$ burned in interchange fees on a single transaction). Configure Stripe Invoicing or your ERP to default all invoices above $\$2{,}500$ to **ACH Direct Debit / Wire Transfer**, where Stripe caps ACH fees at **$\$5.00$ flat**—saving $99.7\%$ in payment processing fees.

```html preview title="4 Billing Architecture: Merchant of Record (MoR) vs. Str"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>4 Billing Architecture: Merchant of Record (MoR) vs. Str</title>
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
    <h1>4 Billing Architecture: Merchant of Record (MoR) vs. Str</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1516" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-b2b-pricing-packaging-and-value-m-1-title 01-b2b-pricing-packaging-and-value-m-1-desc">
        <title id="01-b2b-pricing-packaging-and-value-m-1-title">4 Billing Architecture: Merchant of Record (MoR) vs. Str</title>
        <desc id="01-b2b-pricing-packaging-and-value-m-1-desc">Architecture diagram for 5.4 Billing Architecture: Merchant of Record (MoR) vs. Str illustrating relationships across Agent / API Workers, Event Bus / Queue (Kafka / SQS), Deduplicating Meter Ingest, Hybrid Credit Ledger</desc>
        <defs>
          <pattern id="01-b2b-pricing-packaging-and-value-m-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-b2b-pricing-packaging-and-value-m-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-b2b-pricing-packaging-and-value-m-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-b2b-pricing-packaging-and-value-m-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-b2b-pricing-packaging-and-value-m-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-b2b-pricing-packaging-and-value-m-1-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="384" y="60" width="208" height="280" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="396" y="64" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="462" y="73" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">APPLICATION &amp; AI EXEC…</text>
        <rect class="dd-zone" x="268" y="400" width="440" height="468" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="280" y="404" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="346" y="413" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">RATING, CREDIT LEDGER…</text>
        <rect class="dd-zone" x="124" y="928" width="732" height="332" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="136" y="932" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="202" y="941" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">SETTLEMENT, TAX &amp; REV…</text>
        <path class="dd-line-muted" d="M 488,152 V 188 H 492 V 256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-1-arrow)"/>
        <path class="dd-line-muted" d="M 484,324 V 354 Q 484,360 490,360 H 490 Q 496,360 496,366 V 428" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-1-arrow)"/>
        <path class="dd-line-muted" d="M 480,492 V 520 Q 480,528 488,528 H 492 Q 500,528 500,536 V 596" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-1-arrow)"/>
        <path class="dd-line-muted" d="M 454,664 V 692 Q 454,700 446,700 H 376 Q 368,700 368,708 V 784" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-1-arrow)"/>
        <path class="dd-line-muted" d="M 522,664 V 708 Q 522,716 530,716 H 590 Q 598,716 598,724 V 784" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-1-arrow)"/>
        <path class="dd-line-accent" d="M 602,852 V 880 Q 602,888 594,888 H 484 Q 476,888 476,896 V 956" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-b2b-pricing-packaging-and-value-m-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 435,1024 V 1052 Q 435,1060 427,1060 H 238 Q 230,1060 230,1068 V 1160" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-1-arrow)"/>
        <path class="dd-line-link" d="M 488,1024 V 1068 Q 488,1076 480,1076 H 478 Q 470,1076 470,1084 V 1168" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-1-arrow-link)"/>
        <path class="dd-line-muted" d="M 541,1024 V 1084 Q 541,1092 549,1092 H 730 Q 738,1092 738,1100 V 1168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-1-arrow)"/>
        <path class="dd-line-muted" d="M 466,1232 V 1272 Q 466,1280 474,1280 H 511 Q 519,1280 519,1288 V 1364" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-b2b-pricing-packaging-and-value-m-1-arrow)"/>
        <path class="dd-line-muted" d="M 461,1364 V 1304 Q 461,1296 453,1296 H 112 Q 104,1296 104,1288 V 32 Q 104,24 112,24 H 480 Q 488,24 488,32 V 88" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#01-b2b-pricing-packaging-and-value-m-1-arrow)"/>
        <path data-motion-item data-step="6" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 602,852 V 880 Q 602,888 594,888 H 484 Q 476,888 476,896 V 956"/>
        <rect class="dd-mask" x="500" y="216" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="550" y="225" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">IDEMPOTENT USAG…</text>
        <rect class="dd-mask" x="361" y="681" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="411" y="690" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">75% / 90% / 100…</text>
        <rect class="dd-mask" x="510" y="697" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="560" y="706" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AGGREGATED OVER…</text>
        <rect class="dd-mask" x="478" y="1116" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="528" y="1125" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SIGNED WEBHOOKS…</text>
        <rect class="dd-mask" x="527" y="1316" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="577" y="1325" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UPDATE TIER &amp; G…</text>
        <rect class="dd-mask" x="112" y="654" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="160" y="663" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SUB-MS FEATURE…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Agent / API Workers">
          <rect class="dd-mask" x="400" y="88" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="88" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="94" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="103" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="488" y="131" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent / API Workers</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Event Bus / Queue">
          <rect class="dd-mask" x="408" y="256" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="408" y="256" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="416" y="262" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="434" y="271" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="488" y="293" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Bus / Queue</text>
          <text class="dd-txt-muted" x="488" y="311" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Kafka / SQS)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Deduplicating Meter Ingest">
          <rect class="dd-mask" x="376" y="428" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="428" width="224" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="434" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="443" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="471" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Deduplicating Meter Ingest</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Hybrid Credit Ledger">
          <rect class="dd-mask" x="380" y="596" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="380" y="596" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="388" y="602" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="406" y="611" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="488" y="633" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hybrid Credit Ledger</text>
          <text class="dd-txt-muted" x="488" y="651" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Committed Pool + Overage Rules)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Spend Guardrails &amp;, Stripe Billing Meters">
          <rect class="dd-mask" x="284" y="784" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="284" y="784" width="168" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="292" y="790" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="306" y="799" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
          <text class="dd-txt-ink" x="368" y="821" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Spend Guardrails &amp;</text>
          <text class="dd-txt-muted" x="368" y="839" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Customer Webhooks</text>
          <rect class="dd-mask" x="504" y="784" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="504" y="784" width="188" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="512" y="790" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="526" y="799" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="598" y="821" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stripe Billing Meters</text>
          <text class="dd-txt-muted" x="598" y="839" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">/ Rating Engine</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Stripe Billing &amp; Invoicing">
          <rect class="dd-mask" x="376" y="956" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="376" y="956" width="224" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="384" y="962" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="400" y="971" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="488" y="993" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stripe Billing &amp; Invoicing</text>
          <text class="dd-txt-muted" x="488" y="1011" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Cards / ACH / Wire)</text>
          <text class="dd-wm-accent" x="592" y="1018" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Stripe Tax / Anrok / Avalara, Entitlement Sync Service, ERP / ASC 606 S">
          <rect class="dd-mask" x="140" y="1160" width="180" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="140" y="1160" width="180" height="84" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="148" y="1166" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="162" y="1175" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="230" y="1198" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stripe Tax / Anrok /</text>
          <text class="dd-txt-ink" x="230" y="1213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Avalara</text>
          <text class="dd-txt-muted" x="230" y="1231" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(VAT &amp; US Nexus)</text>
          <rect class="dd-mask" x="372" y="1168" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="1168" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="1174" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="1183" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="478" y="1211" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Entitlement Sync Service</text>
          <rect class="dd-mask" x="636" y="1168" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="636" y="1168" width="204" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="644" y="1174" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="662" y="1183" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="738" y="1205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ERP / ASC 606 Subledger</text>
          <text class="dd-txt-muted" x="738" y="1223" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Deferred → Recognized Rev)</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Org Entitlement Cache">
          <rect class="dd-mask" x="396" y="1364" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="396" y="1364" width="188" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="404" y="1370" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="422" y="1379" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="490" y="1401" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Org Entitlement Cache</text>
          <text class="dd-txt-muted" x="490" y="1419" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Postgres + Redis)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1464" x2="920" y2="1464" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1480" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1492" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1500" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="1492" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1500" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-security" x="265" y="1492" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="285" y="1500" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-external" x="395" y="1492" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="1500" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-focal" x="515" y="1492" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="535" y="1500" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 5.5 Production Code: Stripe Hybrid Subscription & Idempotent Usage Metering (TypeScript)

Stripe's Billing Meters API (`billing.meterEvents.create`) cleanly separates real-time event reporting from invoice rating. Below is a production-grade pattern for emitting idempotent overage events and syncing subscription webhooks without race conditions:

```typescript
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-02-24.acacia',
});

/**
 * 1. Report metered overage credits idempotently to Stripe Billing Meters.
 *    Only emit units that exceeded the org's committed credit pool.
 */
export async function reportOverageCreditsToStripe(params: {
  stripeCustomerId: string;
  overageCredits: number;
  ledgerEntryId: string;
  occurredAt: Date;
}): Promise<void> {
  if (params.overageCredits <= 0) return;

  await stripe.billing.meterEvents.create(
    {
      event_name: 'ai_platform_credit_overage',
      identifier: params.ledgerEntryId, // Stripe deduplicates within 24h window on identifier
      timestamp: Math.floor(params.occurredAt.getTime() / 1000),
      payload: {
        stripe_customer_id: params.stripeCustomerId,
        value: String(params.overageCredits),
      },
    },
    {
      idempotencyKey: `meter_${params.ledgerEntryId}`,
    }
  );
}

/**
 * 2. Provision a Hybrid Subscription (Base Platform Fee + Metered Overage Price)
 *    with automatic tax calculation.
 *    CRITICAL STRIPE CONSTRAINT: All items on one Stripe Subscription MUST share
 *    the same recurring interval (e.g., both monthly, or both annual with annual
 *    true-up). To combine an Annual Base Fee with Monthly Metered Overages,
 *    create two linked subscriptions (one annual base + one monthly metered).
 */
export async function createHybridSubscription(params: {
  stripeCustomerId: string;
  basePlatformPriceId: string;   // e.g., Pro Monthly $199/mo (interval: 'month')
  meteredOveragePriceId: string; // e.g., Monthly graduated overage meter price (interval: 'month')
  orgId: string;
  idempotencyKey: string;
}): Promise<Stripe.Subscription> {
  return stripe.subscriptions.create(
    {
      customer: params.stripeCustomerId,
      items: [
        { price: params.basePlatformPriceId, quantity: 1 },
        { price: params.meteredOveragePriceId },
      ],
      automatic_tax: { enabled: true },
      payment_behavior: 'default_incomplete',
      payment_settings: {
        payment_method_types: ['card', 'us_bank_account'], // Enable low-fee ACH
        save_default_payment_method: 'on_subscription',
      },
      metadata: {
        org_id: params.orgId,
        base_platform_price_id: params.basePlatformPriceId,
        pricing_schema_version: '2026-v2',
      },
      expand: ['latest_invoice.payment_intent'],
    },
    { idempotencyKey: params.idempotencyKey }
  );
}

/**
 * 3. Webhook Handler: Grant committed credit pool strictly on subscription_create
 *    or subscription_cycle invoice.paid events (never on subscription_update
 *    proration invoices or unpaid subscription.created events).
 */
export async function handleStripeWebhook(rawBody: Buffer, signature: string): Promise<void> {
  const event = stripe.webhooks.constructEvent(
    rawBody,
    signature,
    process.env.STRIPE_WEBHOOK_SECRET!
  );

  if (event.type === 'invoice.paid') {
    const invoice = event.data.object as Stripe.Invoice;
    if (
      invoice.billing_reason !== 'subscription_create' &&
      invoice.billing_reason !== 'subscription_cycle'
    ) {
      return; // Ignore mid-cycle proration or one-off manual invoices
    }

    const meta = invoice.subscription_details?.metadata;
    const orgId = meta?.org_id;
    const basePriceId = meta?.base_platform_price_id;
    if (!orgId) return;

    // Match the recurring base platform line item explicitly — lines.data[0] on a
    // hybrid invoice may be a prior-period metered overage line whose period.end is in the past
    const baseLine = invoice.lines.data.find(
      (line) =>
        line.type === 'subscription' &&
        (!basePriceId || line.price?.id === basePriceId) &&
        !line.proration
    );
    if (!baseLine?.period?.end) return;

    // Idempotent credit grant keyed strictly by Stripe invoice ID
    await grantCommittedCreditsIdempotent({
      orgId,
      grantSourceKey: `stripe_invoice:${invoice.id}`,
      periodEnd: new Date(baseLine.period.end * 1000),
    });
  }
}

declare function grantCommittedCreditsIdempotent(args: {
  orgId: string;
  grantSourceKey: string;
  periodEnd: Date;
}): Promise<void>;
```

---

## 6. Quarterly Pricing Architecture Audit & Red-Flag Diagnostics

Pricing is never "set and forget." As product capabilities expand, upstream model costs fall, and your ICP moves upmarket, pricing architecture drifts out of calibration. Run this quantitative diagnostic every quarter across Product, Engineering, Finance, and Sales:

| Diagnostic Metric | Healthy Benchmark | Red-Flag Threshold | Root Cause & Architectural Remediation |
| :--- | :---: | :---: | :--- |
| **Gross Margin of Top 5% Power Users** | $\ge 55\%$ | $< 20\%$ (or negative) | Uncapped AI usage inside flat-rate seats. Introduce credit pool weights, model routing, or hard overage brackets. |
| **Self-Serve Tier Mix (Middle/Pro Share)** | $55\%\text{–}75\%$ | $> 80\%$ in lowest tier | Starter tier is too generous (cannibalizing Pro) or Pro value differentiation is weak. Tighten Starter quota; strengthen Pro team multipliers. |
| **Sales Discount Dispersion (Std Dev)** | $< 8\%$ off list | $> 25\%$ ad-hoc discounting | Pricing page lacks credibility or reps lack packaging give-gets. Enforce approval matrix: any discount $> 15\%$ requires multi-year term or annual upfront prepay. |
| **Zero-Pushback Win Rate on Price** | $15\%\text{–}25\%$ pushback | $< 5\%$ buyers ever mention price | You are severely underpriced (leaving $30\%\text{–}60\%$ ARR on the table). Run Gabor-Granger study and test a $25\%\text{–}40\%$ list increase for net-new cohorts. |
| **Overage-to-Commit Upgrade Rate** | $> 40\%$ within 2 cycles | $< 10\%$ (or chronic bill complaints) | Overage unit rate is cheaper than or equal to committed tier, or spend alerts are missing. Price overage $20\%\text{–}35\%$ above committed unit rate and automate mid-cycle upgrade nudges at $85\%$ utilization. |
| **Annual Prepay Share (Paid Accounts)** | $> 50\%$ SMB, $> 90\%$ Ent | $< 25\%$ | Annual toggle is buried at checkout or discount sits below break-even $d^*$. Default pricing page toggle to Annual and highlight exact dollar savings. |
| **Active Legacy SKUs in Billing DB** | $\le 2$ generations | $\ge 5$ legacy plan tables | Indefinite grandfathering accumulated technical debt. Schedule a 90-day sunset playbook with annual lock-in bridge offers. |

Treat your pricing page, entitlement engine, and billing ledger with the same architectural rigor as your primary database schema: instrument every state transition, measure elasticity empirically rather than by intuition, and design every tier boundary so that your customers' commercial growth automatically compounds your own.
