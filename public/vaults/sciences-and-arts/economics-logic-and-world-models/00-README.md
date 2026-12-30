# Macroeconomics, Game Theory & World Mental Models Every Engineer Should Know

> **Purpose**: Software engineers spend years mastering deterministic formal systems—compilers, consensus protocols, type systems, and ACID transactions—yet routinely get blindsided by layoffs, equity dilution, currency devaluation, failed startups, and organizational dysfunction. This vault equips you with the foundational operating models of the non-deterministic world: **monetary plumbing, macroeconomic cycles, microeconomic incentives, strategic game theory, and multidisciplinary decision logic**.

---

## 1. Why Brilliant Engineers Misread the World: Deterministic Code vs. Reflexive Systems

Inside an IDE, identical inputs fed into a pure function produce identical outputs. If a database query is slow, adding the right composite index deterministically drops latency from `420 ms` to `3 ms`. Because engineering rewards linear cause-and-effect rigor, experienced developers unconsciously project three false assumptions onto markets, careers, and organizations:

1. **The Conservation Myth ("Money Is a Fixed Counter in Postgres")**: Engineers intuitively assume banks hold a finite pool of cash deposited by savers and lend out slices of it, or that wealth is a zero-sum pie. In reality, commercial credit expands and contracts endogenously, and asset valuations can evaporate by trillions of USD overnight without a single dollar "moving" into someone else's account.
2. **The Meritocratic Determinism Myth ("Best Architecture Wins")**: Engineers assume the cleanest codebase or highest-accuracy model naturally captures the market. In practice, products live inside **network effects, switching costs, asymmetric information, and CAC-to-LTV unit economics**. Superior technology priced with broken incentives loses to mediocre technology backed by superior distribution and game-theoretic lock-in.
3. **The Stationary Environment Myth ("Observing the Metric Does Not Mutate the System")**: In physics and software benchmarks, measuring CPU temperature does not rewrite the silicon. In human systems, **George Soros's Law of Reflexivity** rules: participants' beliefs alter their actions, which mutate the underlying fundamentals, which feed back into beliefs.

### John Maynard Keynes's Beauty Contest (Higher-Order Belief Loops)

Keynes compared financial markets and strategic competition to a newspaper contest where readers pick the 6 prettiest faces from 100 photographs, and the prize goes to whoever picks the choices closest to **the average preference of all other competitors**:

- **Level-0 Naive Thinker**: "Which face (or tech stack, or stock, or product) do *I* personally like best?"
- **Level-1 Analytical Thinker**: "What does the average participant think is best?"
- **Level-2 Strategic Thinker**: "What does the average participant think the *average participant* thinks?"

When you evaluate startup fundraising, B2B enterprise procurement, real estate, or equity multiples, Level-0 engineering analysis ("our Rust engine uses 40% less RAM") fails whenever buyers are optimizing for Level-2 institutional safety ("nobody gets fired for buying the vendor with SOC2, SLA guarantees, and market-leader signaling").

---

## 2. The Three-Layer World Operating Stack

Just as modern computing separates hardware physics, distributed kernel primitives, and application business logic, real-world outcomes emerge from three interacting layers. Optimizing Layer 3 (personal execution) while ignoring a regime shift in Layer 1 (macro liquidity) is like micro-optimizing a loop inside a pod whose Kubernetes node is being terminated.

```html preview title="The Three-Layer World Operating Stack"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Three-Layer World Operating Stack</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Sciences And Arts</p>
    <h1>The Three-Layer World Operating Stack</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 740" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">The Three-Layer World Operating Stack</title>
        <desc id="00-readme-0-0-desc">Architecture diagram for 2. The Three-Layer World Operating Stack illustrating relationships across Layer 1: Macroeconomic Plumbing and Liquidity Gravity Central Bank Rates, Credit Expansion, Inflation, Sovereign Debt an</desc>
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
        <path class="dd-line-accent" d="M 488,148 V 160 Q 488,168 496,168 H 517 Q 525,168 525,176 V 228" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 492,328 V 344 Q 492,348 488,348 H 488 Q 484,348 484,352 V 392" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 496,492 V 504 Q 496,512 504,512 H 514 Q 522,512 522,520 V 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-link" d="M 454,572 V 536 Q 454,528 446,528 H 360 Q 352,528 352,520 V 192 Q 352,184 360,184 H 443 Q 451,184 451,192 V 228" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow-link)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 488,148 V 160 Q 488,168 496,168 H 517 Q 525,168 525,176 V 228"/>
        <rect class="dd-mask" x="533" y="192" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="583" y="201" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SETS COST OF CA…</text>
        <rect class="dd-mask" x="492" y="364" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="542" y="373" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SHAPES MARKET S…</text>
        <rect class="dd-mask" x="530" y="536" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="578" y="545" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GOVERNS CAREER…</text>
        <rect class="dd-mask" x="360" y="350" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="410" y="359" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WALK-AWAY CAPIT…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Layer 1: Macroeconomic Plumbing and Liquidity Grav…">
          <rect class="dd-mask" x="372" y="48" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="48" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 1: Macroeconomic</text>
          <text class="dd-txt-ink" x="488" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Plumbing and Liquidity Grav…</text>
          <text class="dd-txt-muted" x="488" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Central Bank Rates, Credit Expansion,</text>
          <text class="dd-txt-muted" x="488" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Inflation, Sovereign Debt and FX</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Layer 2: Microeconomic Mechanics and Game Theory">
          <rect class="dd-mask" x="372" y="228" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="372" y="228" width="232" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="380" y="234" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="396" y="243" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="488" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 2: Microeconomic</text>
          <text class="dd-txt-ink" x="488" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mechanics and Game Theory</text>
          <text class="dd-txt-muted" x="488" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Marginal Utility, Comparative</text>
          <text class="dd-txt-muted" x="488" y="313" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Advantage, Nash Equilibria and Asymm…</text>
          <text class="dd-wm-accent" x="596" y="322" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Layer 3: Epistemic Logic and Decision Architecture">
          <rect class="dd-mask" x="372" y="392" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="392" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="398" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="407" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="488" y="431" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 3: Epistemic Logic and</text>
          <text class="dd-txt-ink" x="488" y="446" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Decision Architecture</text>
          <text class="dd-txt-muted" x="488" y="464" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ergodicity, Bayesian Base Rates,</text>
          <text class="dd-txt-muted" x="488" y="477" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Second-Order Thinking and Inversion</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Compounding Engineering Leverage">
          <rect class="dd-mask" x="380" y="572" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="380" y="572" width="216" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="388" y="578" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="587" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="610" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Compounding Engineering</text>
          <text class="dd-txt-ink" x="488" y="625" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Leverage</text>
          <text class="dd-txt-muted" x="488" y="643" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Anti-Fragile Personal Wealth</text>
        </g>
        <line class="dd-rule" x1="40" y1="688" x2="920" y2="688" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="704" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="716" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="716" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="716" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Rosetta Stone: Translating Software Systems to Economic Reality

Software engineers already understand feedback loops, bottlenecks, and adversarial protocols. Use this translation matrix to map familiar distributed-systems primitives onto economic reality:

| Distributed Systems Concept | Economic & World-Model Equivalent | Real-World Mechanism |
| :--- | :--- | :--- |
| **Global Backpressure / Rate Limiter** | **Central Bank Policy Interest Rate ($r_f$)** | Raising the risk-free rate increases the discount penalty on distant cash flows, throttling speculative capital and speculative hiring across the entire economy. |
| **Connection Pool Exhaustion & Cascading Timeout** | **Liquidity Crisis / Bank Run / Deleveraging** | A solvent institution with illiquid long-duration assets fails instantly if short-term creditors simultaneously demand redemption (e.g., Silicon Valley Bank in 2023). |
| **Write-Ahead Log Double-Entry State** | **Endogenous Commercial Bank Money Creation** | Issuing a loan simultaneously appends an asset (`Loan`) and a liability (`Deposit`) to the banking ledger; repaying debt deletes broad money supply. |
| **Byzantine Fault Tolerance (BFT)** | **Mechanism Design & Incentive Compatibility** | Assume rational actors optimize their own payoff; design rules where selfish optimization produces globally desirable system state without relying on benevolence. |
| **RL Reward Hacking / Overfitting** | **Goodhart's Law & Cobra Effects** | Optimizing a proxy metric (lines of code, sprint velocity, test coverage, click-through rate) destroys its correlation with true business value. |
| **Cryptographic Attestation / Strict Type Schema** | **Costly Signaling in Lemon Markets** | When buyers cannot verify quality cheaply, unverified claims ("cheap talk") collapse trust; costly, hard-to-fake proofs separate Plums from Lemons. |
| **Amdahl's Law / Diminishing Speedup** | **Diminishing Marginal Utility & Marginal Return** | The tenth unit of optimization on a non-bottleneck subsystem yields near-zero value while consuming full engineering opportunity cost. |
| **P99.9 Cascading Outage / Unhandled Panic** | **Non-Ergodic Ruin (Absorbing Barrier)** | A single catastrophic tail event (`wealth = 0`, legal breach, burnout collapse) permanently terminates future compounding regardless of high historical average returns. |

---

## 3. Expected Value vs. Ergodicity: The Most Important Math Outside Computer Science

In university probability courses, engineers are taught to maximize **Expected Value** ($E[X]$):

$$E[X] = \sum_{i=1}^{n} p_i x_i$$

If Bet A offers a $50\%$ chance to gain $+80\%$ and a $50\%$ chance to lose $-60\%$, its arithmetic expected return per round is:

$$E[r] = 0.5(+0.80) + 0.5(-0.60) = +0.10 \text{ (+10\% per round)}$$

A naive expected-value optimizer joyfully commits $100\%$ of net worth to this bet repeatedly. **What actually happens over time?**

### Ensemble Average vs. Time Average (Ole Peters's Ergodicity Insight)

- **Ensemble Average (Parallel Universes)**: Imagine $10,000$ clones of you each play 100 rounds independently. A tiny handful of ultra-lucky clones win 80 times and become trillionaires, pulling the *cross-sectional mean* upward by $+10\%$ per round.
- **Time Average (Your Single Actual Life)**: You do not get to average your bank account with lucky clones in parallel universes. You live sequentially along **one single timeline**, where returns multiply rather than add!

After one win ($+80\%$) and one loss ($-60\%$):

$$W_2 = W_0 \times (1 + 0.80) \times (1 - 0.60) = W_0 \times 1.80 \times 0.40 = 0.72 \, W_0$$

Despite a $+10\%$ arithmetic expected value per round, **two balanced rounds wiped out $28\%$ of your wealth!** Over $2N$ balanced rounds, your wealth converges deterministically toward zero: $(0.72)^N \to 0$.

A system is **ergodic** only when the average across many parallel actors at one snapshot equals the sequential time-average of a single actor over time. **Wealth, career reputation, startup runway, and physical health are strictly non-ergodic** because they contain **absorbing barriers** (bankruptcy, career-ending ethical breaches, irreversible health collapse) from which $0 \times \text{anything} = 0$.

### Volatility Drag & Geometric Compounding Formula

For any sequential compounding process with arithmetic mean return $\mu$ and standard deviation (volatility) $\sigma$, the realized long-run geometric growth rate $g$ is governed by:

$$g \approx \mu - \frac{\sigma^2}{2}$$

Notice the $-\frac{\sigma^2}{2}$ penalty (**volatility drag**): variance enters *squared*. Cutting catastrophic drawdowns adds more to your 20-year terminal wealth than chasing speculative upside spikes:

| Scenario | Odd Year Return | Even Year Return | Arithmetic Mean ($\mu$) | 2-Year Multiplier | 20-Year Terminal Wealth on USD 100k |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Steady Compounder** | `+10%` | `+10%` | `+10.0%` | `1.210x` | **USD 672,750** |
| **Moderate Swing** | `+30%` | `-10%` | `+10.0%` | `1.170x` | **USD 480,683** |
| **Boom-and-Bust Speculator** | `+60%` | `-40%` | `+10.0%` | `0.960x` | **USD 66,483** (Lost 33.5%!) |
| **Leveraged Wipeout** | `+100%` | `-100%` | `0.0%` | `0.000x` | **USD 0** (Game Over in Year 2) |

### The Kelly Criterion for Optimal Bet Sizing

Claude Shannon and John Kelly proved at Bell Labs (using information theory) how to turn a positive-EV non-ergodic game into maximum long-run geometric growth without risking ruin. If a bet wins net odds $b$ (gain $b$ per unit risked) with probability $p$ and loses the stake with probability $q = 1 - p$, the optimal fraction $f^*$ of capital to risk is:

$$f^* = \frac{bp - q}{b} = p - \frac{q}{b}$$

In our earlier game ($p = 0.5$, gain $+80\%$ vs. loss $-60\%$), generalized Kelly sizing ($f^* = \frac{p}{a} - \frac{q}{b} = \frac{0.5}{0.6} - \frac{0.5}{0.8} \approx 20.8\%$ of bankroll, or continuous Kelly $f^* = \frac{\mu}{\sigma^2}$) turns two balanced rounds from a $-28\%$ loss into a $+2.08\%$ compounding gain ($1.1667 \times 0.875 = 1.0208$) while mathematically guaranteeing zero probability of hitting zero. In engineering and life, **never bet 100% of your liquidity, reputation, or database availability on a single unhedged rollout**—even when $E[X] > 0$. Always use canary deployments, cash reserves, and fractional sizing (practitioners typically use **Half-Kelly**, $0.5 f^*$, to buffer estimation error in $p$).

---

## 4. Epistemic Hygiene: Logic, Base Rates & High-Cost Cognitive Bugs

Before applying economic or game-theoretic models, an engineer must debug how evidence itself is filtered. Most bad architectural and financial decisions stem from eight recurring logical errors:

### 1. Necessary vs. Sufficient Conditions ($A \implies B \not\equiv B \implies A$)
- **Formal Structure**: "Every enduring USD 10B SaaS company obsessed over customer experience ($S \implies C$)" does **not** imply "Obsessing over customer experience guarantees a USD 10B company ($C \implies S$)."
- **Engineering Trap**: Copying Google's microservices monorepo tooling (`B`) expecting Google's engineering velocity (`A`), when Google adopted `B` only as a necessary survival tax *because* it already had 30,000 engineers and USD 200B in search monopoly cash flow.

### 2. Survivorship Bias (Abraham Wald's Bullet-Hole Inversion)
During WWII, Allied analysts mapped bullet holes on returning bombers—concentrated on the fuselage and wings—and proposed armoring those heavily hit areas. Statistician Abraham Wald inverted the dataset: **the missing data was the planes that never returned**. Planes hit in the cockpit or engines crashed into the ocean; returning with wing holes proved wings could *survive* hits.
- **Career & Startup Application**: Never study only the habits of college-dropout billionaires or startups that "bet the company on a rewrite and won." Query the denominator—the graveyard of 95% of companies that took the exact same risk and died silently.

### 3. Bayesian Base-Rate Anchoring
Whenever a vivid anecdote or flashy demo tempts you, anchor on the prior base rate $P(H)$ before updating on new evidence $E$:

$$P(H \mid E) = \frac{P(E \mid H) \, P(H)}{P(E \mid H) \, P(H) + P(E \mid \neg H) \, P(\neg H)}$$

- **Concrete Example**: Suppose $2\%$ of Series-A startups eventually yield life-changing employee equity ($P(H) = 0.02$). A charismatic founder has Tier-1 VC backing—a trait shared by $80\%$ of eventual winners ($P(E \mid H) = 0.80$), yet also shared by $15\%$ of startups whose common stock still ends up worth zero after liquidation preferences ($P(E \mid \neg H) = 0.15$). Your true posterior probability is:

$$P(H \mid E) = \frac{0.80 \times 0.02}{(0.80 \times 0.02) + (0.15 \times 0.98)} = \frac{0.016}{0.016 + 0.147} \approx 9.8\%$$

It improved $5\times$ over random chance, yet **common-stock failure remains over 90% likely**. Price your base salary vs. illiquid options accordingly!

### 4. Chesterton's Fence (Respecting Legacy Constraints)
G. K. Chesterton's rule: *Never tear down a fence blocking a road until you can state clearly why the original builders erected it.*
- **Engineering & Policy Equivalent**: That "ugly 80-line regex parser" in your billing service or a seemingly bureaucratic central-bank reserve requirement is almost always scar tissue from an expensive historical outage. Understand the historical failure mode *first*; only then replace the mechanism safely.

### Summary Matrix of Epistemic Traps

| Cognitive / Logical Bug | Typical Engineering Symptom | Financial / Career Symptom | Algorithmic Fix |
| :--- | :--- | :--- | :--- |
| **Zero-Sum Fallacy** | Hoarding internal knowledge so peers do not look stronger | Viewing trade, delegation, or co-founding as fixed-pie | Optimize total surplus expansion via Comparative Advantage |
| **Nominal Money Illusion** | Celebrating a 4% raise during 6% inflation (`-2%` real pay cut) | Holding idle cash at 2% interest while real purchasing power erodes | Convert every figure to after-tax, inflation-adjusted real units |
| **Lucretius Problem** | Sizing connection pools for *yesterday's* peak QPS + 5% | Assuming worst historical drawdown is the worst *possible* drawdown | Stress-test for 3x historical peak and structural regime breaks |
| **Narrative Fallacy** | Post-hoc rationalizing a lucky race-condition dodge as "clean design" | Confusing a bull-market beta tailwind (2020–2021) with personal genius | Separate decision quality ex-ante from outcome luck ex-post |
| **Hyperbolic Discounting** | Skipping schema migrations to ship 2 days faster, creating 6 months of tech debt | Trading long-term equity/skills compounding for short-term title vanity | Apply explicit multi-year discount factor to recurring maintenance costs |

---

## 5. Gaussian Worlds vs. Power-Law Worlds (Mediocristan vs. Extremistan)

Engineers frequently apply Gaussian (normal distribution) intuition—means, standard deviations, and `3-sigma` assumptions—to domains governed by **Pareto Power Laws**:

$$P(X > x) \propto x^{-\alpha}$$

Understanding which probability distribution governs the game you are playing changes every strategic choice:

| Property | Gaussian / Thin-Tailed Domain (*Mediocristan*) | Power-Law / Fat-Tailed Domain (*Extremistan*) |
| :--- | :--- | :--- |
| **Mathematical Tail Decay** | Exponential decay $e^{-x^2/2\sigma^2}$; `6-sigma` events essentially never occur | Polynomial decay $x^{-\alpha}$; extreme outliers dominate the entire cumulative sum |
| **Impact of Largest Sample** | Adding the tallest human on Earth to a room of 1,000 people barely moves the average height | Adding one billionaire or one viral open-source repo to a sample of 1,000 accounts for 95%+ of the total |
| **Classic Examples** | Caloric intake, human height, hourly consulting billings, CRUD ticket throughput | Venture capital returns, SaaS category market share, open-source stars, distributed outage blast radii, equity wealth |
| **Optimal Payoff Structure** | Concave / bounded upside: optimize consistency, utilization rate, and variance reduction | Convex / asymmetric upside (**Barbell Strategy**): cap maximum downside strictly while taking many low-cost shots at uncapped upside |
| **Fatal Engineering Error** | Taking wild unhedged gambles on core database durability | Capping your upside via hourly billing while absorbing uncapped liability or burnout |

### Nassim Taleb's Barbell Strategy for Software Engineers

Instead of sitting in the "fragile middle" (100% net worth and income tied to one mid-tier employer in a single currency with mediocre growth and non-zero layoff risk), split your exposure across two extremes:

1. **85%–90% Hyper-Conservative Foundation**: Multi-currency liquid emergency reserves, low-cost broad global equity/short-term sovereign treasury allocation, rock-solid core distributed-systems reliability skills, and protected physiological health.
2. **10%–15% Convex Uncapped Optionality**: Shipping proprietary B2B Micro-SaaS software, publishing high-leverage technical writing/open-source infrastructure, or negotiating liquid/low-strike equity in high-conviction technical platforms—where the **maximum loss is capped at bounded time/capital**, while the upside scales via power laws without linear labor hours.

---

## 6. Charlie Munger's Latticework: The 5-Gate Decision Checklist & Case Study

Single-model specialists suffer from Abraham Maslow's hammer syndrome: to a database engineer, an organizational trust problem looks like a missing schema; to a pure macro trader, every company looks like an interest-rate derivative; to a naive developer, pricing power looks like feature count.

Before committing to a major decision—**accepting an employment offer, launching a B2B SaaS, investing savings, buying real estate, or leading a 6-month platform architecture migration**—pass it through all five multidisciplinary lenses:

1. **Macro Gate (Layer 1)**: Where are we in the interest-rate and credit cycle? Is capital cheap and expanding, or expensive and contracting? Which currency am I earning in vs. spending in?
2. **Micro Unit-Economics Gate (Layer 2A)**: What is the true opportunity cost (including foregone alternatives)? Does marginal benefit exceed marginal cost at current scale, or am I trapped in sunk-cost defense?
3. **Game-Theoretic & Incentive Gate (Layer 2B)**: Who are the other players, and what are *their* payoff matrices? Is this a one-shot zero-sum extraction game (avoid or demand upfront collateral) or an iterated positive-sum trust game? Which metrics will get Goodhart-gamed?
4. **Information Asymmetry Gate (Layer 2C)**: What does my counterparty know that I do not (adverse selection, liquidation preferences, hidden tech debt)? Am I relying on "cheap talk" promises or costly, verifiable signals?
5. **Ergodicity & Inversion Gate (Layer 3)**: Does a worst-case outcome introduce an irreversible absorbing barrier? If this decision fails catastrophically 24 months from now, what 3 causes killed it—and can I eliminate them today?

### Worked Synthesis Example: Evaluating Two Competing Senior Engineering Offers

Suppose an engineer in a `4.5%` interest-rate regime receives two offers:
- **Offer A (Hype Series-B AI Wrapper Startup)**: Base `USD 135,000` + nominal paper options quoted at `"USD 120,000/yr"` based on a 2021-style `45x ARR` valuation (`USD 900M` post-money on `USD 20M` ARR with `35%` gross margin and `2x` preferred liquidation overhang).
- **Offer B (Profitable Global Infrastructure MNC / Series-D Platform)**: Base `USD 175,000` + `USD 55,000/yr` in liquid public RSUs (or tender-verified secondary liquidity), `78%` gross margins, positive free cash flow.

| Evaluation Lens | Offer A (Overvalued Wrapper Startup) | Offer B (Cash-Flow Infrastructure Platform) |
| :--- | :--- | :--- |
| **Layer 1: Macro DCF Gravity** | At `4.5%` risk-free rates, public SaaS peers trade at `6x–10x` ARR; company must grow `4.5x` just to grow into its last private valuation before common options go in-the-money. | Priced on real free cash flow yield; resilient to sovereign yield-curve tightening and venture funding freezes. |
| **Layer 2A: Micro Gross Margin** | Variable LLM token inference costs eat `65%` of revenue; scaling users scales compute burn almost linearly. | High software operating leverage; incremental enterprise tenants carry `approx. 80%` gross contribution margin. |
| **Layer 2C: Asymmetric Info** | Investors hold `1x–2x` senior preferred liquidation preference; in a `USD 400M` acquisition, VCs get paid first and common employee options can clear near `USD 0`. | Public quarterly filings or audited liquid RSUs eliminate hidden cap-table seniority traps (**costly verified signal**). |
| **Layer 3: Ergodic Decision** | Accepting `USD 40k/yr` lower cash salary essentially buys overpriced out-of-the-money lottery tickets in a single illiquid employer. | Captures `USD 230k/yr` liquid capital to fund a personal Barbell Strategy while compounding Staff infrastructure credentials. |

### Fast Diagnostic Routing: Which World Model Solves Your Current Bottleneck?

When facing a concrete engineering, product, or financial dilemma, jump straight to the governing model:

| Real-World Symptom You Observe | Governing Economic / Logical Model | Where to Dive Deep |
| :--- | :--- | :--- |
| Profitable tech firm freezes headcount or slashes SaaS multiples despite `25%` YoY revenue growth | **DCF Duration Gravity & Risk-Free Yield Shift ($r_f$)** | [01-MONEY-INTEREST-RATES-INFLATION-AND-FX.md](01-MONEY-INTEREST-RATES-INFLATION-AND-FX.md) (Sec. 2) |
| Salary rose `15%` over 3 years yet international travel, GPUs, or housing feel harder to afford | **Fisher Real Return Equation & FX Impossible Trinity** | [01-MONEY-INTEREST-RATES-INFLATION-AND-FX.md](01-MONEY-INTEREST-RATES-INFLATION-AND-FX.md) (Sec. 4 & 5) |
| AI agent product gains thousands of active users while cloud GPU gross margins turn negative | **Positive Marginal Cost vs. Flat-Seat Adverse Selection** | [02-MICROECONOMICS-GAME-THEORY-AND-MENTAL-MODELS.md](02-MICROECONOMICS-GAME-THEORY-AND-MENTAL-MODELS.md) (Sec. 1 & 5) |
| Staff engineer works `65h/week` reviewing every script because juniors code slower | **David Ricardo's Law of Comparative Advantage** | [02-MICROECONOMICS-GAME-THEORY-AND-MENTAL-MODELS.md](02-MICROECONOMICS-GAME-THEORY-AND-MENTAL-MODELS.md) (Sec. 2) |
| Shared monorepo CI degrades, teams hoard resources, or a client keeps expanding unpaid scope | **Iterated Prisoner's Dilemma, Generous Tit-for-Tat & Mechanism Design** | [02-MICROECONOMICS-GAME-THEORY-AND-MENTAL-MODELS.md](02-MICROECONOMICS-GAME-THEORY-AND-MENTAL-MODELS.md) (Sec. 3) |
| Engineering KPIs (`95%` coverage, high velocity, zero Sev-1s) look green while customers churn | **Goodhart's Law & Paired Tension Metrics** | [02-MICROECONOMICS-GAME-THEORY-AND-MENTAL-MODELS.md](02-MICROECONOMICS-GAME-THEORY-AND-MENTAL-MODELS.md) (Sec. 4) |
| Strong resume or enterprise B2B product gets ignored amid a flood of AI-generated competitors | **Akerlof's Lemon Market & Spence's Costly Signaling** | [02-MICROECONOMICS-GAME-THEORY-AND-MENTAL-MODELS.md](02-MICROECONOMICS-GAME-THEORY-AND-MENTAL-MODELS.md) (Sec. 5) |

---

## 7. Curriculum Navigation & Complete Vault Index

Work through this vault in order. Each module builds directly on the primitives introduced before it:

```html preview title="Curriculum Navigation & Complete Vault Index"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Curriculum Navigation &amp; Complete Vault Index</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Sciences And Arts</p>
    <h1>Curriculum Navigation &amp; Complete Vault Index</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-1-1-title 00-readme-1-1-desc">
        <title id="00-readme-1-1-title">Curriculum Navigation &amp; Complete Vault Index</title>
        <desc id="00-readme-1-1-desc">Steps diagram for 7. Curriculum Navigation &amp; Complete Vault Index illustrating relationships across 00-README.md Reflexivity, Ergodicity, Power Laws and the 3-Layer World Stack, 01-MONEY-INTEREST-RATES-INFLATION-AND-FX.m</desc>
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
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="192" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="416" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="640" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="640" y1="188" x2="864" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="640" y1="236" x2="864" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="864" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: README.md">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="304" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="304" y1="128" x2="304" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="304" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="304" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="292" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="304" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">README.md</text>
          <text class="dd-txt-muted" x="304" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Reflexivity, Ergodicity, Power Laws</text>
          <text class="dd-txt-muted" x="304" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· and the 3-Layer World Stack</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: MONEY-INTEREST-RATES-INFLA…">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="528" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="528" y1="128" x2="528" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="528" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="528" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="516" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="528" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MONEY-INTEREST-RATES-INFLA…</text>
          <text class="dd-txt-muted" x="528" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Credit Ledgers, Central Bank</text>
          <text class="dd-txt-muted" x="528" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Gravity, · Inflation, FX Trilemma…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: MICROECONOMICS-GAME-THEORY…">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="752" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="752" y1="128" x2="752" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="752" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="752" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="740" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="752" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MICROECONOMICS-GAME-THEORY…</text>
          <text class="dd-txt-muted" x="752" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Marginal Cost, Comparative</text>
          <text class="dd-txt-muted" x="752" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Advantage, · Prisoner Dilemma, Goo…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Real-World Engineering">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="976" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="976" y1="128" x2="976" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="976" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="976" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="964" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="976" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Real-World Engineering</text>
          <text class="dd-txt-muted" x="976" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Wealth Execution</text>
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

### Clickable Table of Contents

1. **[00-README.md](00-README.md) — Macroeconomics, Game Theory & World Mental Models Every Engineer Should Know** *(Current Document)*
   - Deterministic code vs. George Soros's Reflexivity and Keynes's Beauty Contest; the 3-Layer World Operating Stack; Distributed-Systems-to-Economics Rosetta Stone; Expected Value vs. Non-Ergodic Time Averages, Volatility Drag ($g \approx \mu - \sigma^2/2$), and the Kelly Criterion; Gaussian vs. Pareto Power-Law regimes and Taleb's Barbell Strategy; Wald's Survivorship Bias, Bayesian Base Rates, Chesterton's Fence, and a 5-Gate Offer Evaluation Case Study.
2. **[01-MONEY-INTEREST-RATES-INFLATION-AND-FX.md](01-MONEY-INTEREST-RATES-INFLATION-AND-FX.md) — How Money, Banking & Macro Cycles Actually Work**
   - Double-entry endogenous money creation by commercial banks vs. Central Bank base reserves ($M_0$ vs. $M_2$); Central Bank interest rates as DCF valuation gravity ($PV = \sum \text{FCF}_t / (1+r)^t$) and why ZIRP-to-tightening shifts trigger SaaS multiple compression and tech layoffs; Equation of Exchange ($MV = PY$), Inflation vs. Fisher's Debt-Deflation Spiral; Mundell-Fleming's Impossible Trinity in FX markets (USD vs. HKD peg vs. RMB managed regime); Bond duration mechanics (the SVB duration mismatch autopsy), Equity total-return decomposition, and Fisher's after-tax real compounding math.
3. **[02-MICROECONOMICS-GAME-THEORY-AND-MENTAL-MODELS.md](02-MICROECONOMICS-GAME-THEORY-AND-MENTAL-MODELS.md) — Microeconomics, Game Theory & Multidisciplinary Thinking**
   - Marginal utility, zero-marginal-cost software vs. positive-marginal-cost AI token economics, Opportunity Cost, and defeating the Sunk-Cost Fallacy; David Ricardo's Comparative Advantage with a worked Staff-vs-Mid-Level engineering delegation proof; One-Shot Prisoner's Dilemma, Nash Equilibrium, Axelrod's Iterated Generous Tit-for-Tat trust protocol, and Mechanism Design; Goodhart's Law and paired counter-metric architecture; Akerlof's Market for Lemons, Adverse Selection, Moral Hazard, and Spence's Costly Signaling; Second-Order Consequence Tracing and Jacobi's Inversion (*Via Negativa* pre-mortems).

### Foundational Primary Reading Stack (High-Signal Originals)

- **Monetary Mechanics & Debt Cycles**: Michael McLeay, Amar Radia & Ryland Thomas (*Money Creation in the Modern Economy*, Bank of England Quarterly Bulletin); Ray Dalio (*Principles for Navigating Big Debt Crises*); Richard Koo (*The Holy Grail of Macroeconomics: Lessons from Japan's Great Recession*).
- **Game Theory & Information Economics**: Robert Axelrod (*The Evolution of Cooperation*); Thomas Schelling (*The Strategy of Conflict*); George Akerlof (*The Market for "Lemons"*).
- **Ergodicity, Risk & Multidisciplinary Thinking**: Charlie Munger (*Poor Charlie's Almanack*); Howard Marks (*The Most Important Thing*); Ole Peters (*The Ergodicity Problem in Economics*, Nature Physics); Nassim Nicholas Taleb (*Fooled by Randomness* and *Antifragile*).
