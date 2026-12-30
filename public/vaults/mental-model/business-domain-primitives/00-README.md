# Every SaaS & Marketplace Is Built from Six Irreducible Bricks

> [!IMPORTANT]
> **Mental Model Thesis**: Peel back the UI chrome of ten thousand B2B SaaS products, fintech rails, and two-sided marketplaces, and their messy domain rules boil down to **six irreducible primitives**. Master the invariants of these six bricks once, and no unfamiliar industry vertical—from ride-hailing dispatch to metered AI inference—can ever mystify you again.

## Why Domain Nouns Deceive Engineers

Product requirements arrive disguised in industry-specific nouns: *Trips, Surge Fares, Escrows, Seats, Flash-Sale Vouchers, Prompt Credits*. When engineers model those nouns directly as naive CRUD tables, every edge case spawns ad-hoc boolean flags (`is_paid`, `is_refunded_partially`, `has_override`) until combinatorial explosion brings velocity to a halt.

Senior architects run an instant mental X-ray. Under the hood, a loyalty wallet, a warehouse SKU count, and a prepaid LLM credit balance are **isomorphic**: all three reify a conserved quantity governed by an append-only ledger. Once you separate ephemeral domain skin from canonical domain physics, ninety percent of business bugs disappear before a single migration runs.

```html preview title="Surface Domain Skin vs. Six Irreducible Bricks"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Surface Domain Skin vs. Six Irreducible Bricks</title>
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
      max-width: 1040px;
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
    svg { display: block; width: 100%; min-width: 1040px; }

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
    <p class="eyebrow">BUSINESS DOMAIN PRIMITIVES · DOMAIN X-RAY</p>
    <h1>Surface Domain Skin vs. Six Irreducible Bricks</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1040 412" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="domain-xray-six-bricks-title domain-xray-six-bricks-desc">
        <title id="domain-xray-six-bricks-title">Surface Domain Skin vs. Six Irreducible Bricks</title>
        <desc id="domain-xray-six-bricks-desc">Every surface product noun compiles down to six orthogonal canonical business primitives. Key terms: bespoke.</desc>
        <defs>
          <pattern id="domain-xray-six-bricks-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="domain-xray-six-bricks-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="domain-xray-six-bricks-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="domain-xray-six-bricks-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="domain-xray-six-bricks-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#domain-xray-six-bricks-dots)" opacity="0.55"/>
<g data-motion-item data-step="1" aria-label="Step 1: Surface Domain Skin (10% ephemeral nouns)">
  <rect class="dd-zone" x="32" y="24" width="976" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
  <rect class="dd-mask" x="48" y="30" width="328" height="14" rx="2" fill="#f5f5f5"/>
  <text class="dd-txt-soft" x="56" y="40" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" letter-spacing="0.12em">SURFACE DOMAIN SKIN · 10% EPHEMERAL NOUNS</text>
  <rect class="dd-mask" x="48" y="60" width="176" height="60" rx="6" fill="#f5f5f5"/>
  <rect class="dd-box-input" x="48" y="60" width="176" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
  <text class="dd-txt-ink" x="136" y="86" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Request Ride</text>
  <text class="dd-txt-muted" x="136" y="104" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Mobility UI</text>
  <rect class="dd-mask" x="240" y="60" width="176" height="60" rx="6" fill="#f5f5f5"/>
  <rect class="dd-box-input" x="240" y="60" width="176" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
  <text class="dd-txt-ink" x="328" y="86" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Checkout Cart</text>
  <text class="dd-txt-muted" x="328" y="104" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Commerce UI</text>
  <rect class="dd-mask" x="432" y="60" width="176" height="60" rx="6" fill="#f5f5f5"/>
  <rect class="dd-box-input" x="432" y="60" width="176" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
  <text class="dd-txt-ink" x="520" y="86" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Share Workspace</text>
  <text class="dd-txt-muted" x="520" y="104" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Collab SaaS</text>
  <rect class="dd-mask" x="624" y="60" width="176" height="60" rx="6" fill="#f5f5f5"/>
  <rect class="dd-box-input" x="624" y="60" width="176" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
  <text class="dd-txt-ink" x="712" y="86" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Claim Flash Deal</text>
  <text class="dd-txt-muted" x="712" y="104" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Marketplace</text>
  <rect class="dd-mask" x="816" y="60" width="176" height="60" rx="6" fill="#f5f5f5"/>
  <rect class="dd-box-input" x="816" y="60" width="176" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
  <text class="dd-txt-ink" x="904" y="86" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600" text-anchor="middle">Stream Tokens</text>
  <text class="dd-txt-muted" x="904" y="104" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">AI Metering</text>
</g>
<g data-motion-item data-step="2" aria-label="Step 2: Surface flows compile down to canonical primitives">
  <line class="dd-line-muted" x1="196" y1="136" x2="196" y2="190" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="4,3" marker-end="url(#domain-xray-six-bricks-arrow)"/>
  <line class="dd-line-muted" x1="520" y1="136" x2="520" y2="190" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="4,3" marker-end="url(#domain-xray-six-bricks-arrow)"/>
  <line class="dd-line-muted" x1="844" y1="136" x2="844" y2="190" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="4,3" marker-end="url(#domain-xray-six-bricks-arrow)"/>
  <rect class="dd-mask" x="532" y="156" width="92" height="16" rx="2" fill="#f5f5f5"/>
  <text class="dd-txt-muted" x="578" y="167" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.10em">COMPILES TO</text>
</g>
<g data-motion-item data-step="3" aria-label="Step 3: Canonical Domain Physics (Six Irreducible Bricks)">
  <rect class="dd-zone" x="32" y="192" width="976" height="140" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
  <rect class="dd-mask" x="48" y="198" width="404" height="14" rx="2" fill="#f5f5f5"/>
  <text class="dd-txt-soft" x="56" y="208" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" letter-spacing="0.12em">CANONICAL DOMAIN PHYSICS · 90% INVARIANTS (6 BRICKS)</text>
  <rect class="dd-mask" x="48" y="228" width="144" height="88" rx="6" fill="#f5f5f5"/>
  <rect class="dd-box-security" x="48" y="228" width="144" height="88" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1.2" stroke-dasharray="4,4"/>
  <rect class="dd-tag-focal" x="60" y="240" width="40" height="16" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
  <text class="dd-txt-accent" x="80" y="251" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.06em">AUTH</text>
  <text class="dd-txt-ink" x="60" y="280" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">1. Identity</text>
  <text class="dd-txt-muted" x="60" y="298" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">RBAC &amp; ReBAC</text>
  <rect class="dd-mask" x="208" y="228" width="144" height="88" rx="6" fill="#f5f5f5"/>
  <rect class="dd-box-backend" x="208" y="228" width="144" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
  <rect class="dd-tag-ink" x="220" y="240" width="40" height="16" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
  <text class="dd-txt-ink" x="240" y="251" fill="#2d3142" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.06em">FSM</text>
  <text class="dd-txt-ink" x="220" y="280" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">2. Lifecycle</text>
  <text class="dd-txt-muted" x="220" y="298" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">State transitions</text>
  <rect class="dd-mask" x="368" y="228" width="144" height="88" rx="6" fill="#f5f5f5"/>
  <rect class="dd-box-focal" x="368" y="228" width="144" height="88" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
  <rect class="dd-tag-focal" x="380" y="240" width="40" height="16" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
  <text class="dd-txt-accent" x="400" y="251" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.06em">CORE</text>
  <text class="dd-txt-accent" x="380" y="280" fill="#bf4520" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">3. Ledger</text>
  <text class="dd-txt-muted" x="380" y="298" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Double-entry law</text>
  <rect class="dd-mask" x="528" y="228" width="144" height="88" rx="6" fill="#f5f5f5"/>
  <rect class="dd-box-backend" x="528" y="228" width="144" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
  <rect class="dd-tag-ink" x="540" y="240" width="40" height="16" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
  <text class="dd-txt-ink" x="560" y="251" fill="#2d3142" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.06em">SAGA</text>
  <text class="dd-txt-ink" x="540" y="280" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">4. Async Saga</text>
  <text class="dd-txt-muted" x="540" y="298" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Outbox &amp; rollback</text>
  <rect class="dd-mask" x="688" y="228" width="144" height="88" rx="6" fill="#f5f5f5"/>
  <rect class="dd-box-security" x="688" y="228" width="144" height="88" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1.2" stroke-dasharray="4,4"/>
  <rect class="dd-tag-focal" x="700" y="240" width="40" height="16" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
  <text class="dd-txt-accent" x="720" y="251" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.06em">GATE</text>
  <text class="dd-txt-ink" x="700" y="280" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">5. Policy Gate</text>
  <text class="dd-txt-muted" x="700" y="298" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Plan &amp; quotas</text>
  <rect class="dd-mask" x="848" y="228" width="144" height="88" rx="6" fill="#f5f5f5"/>
  <rect class="dd-box-store" x="848" y="228" width="144" height="88" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
  <rect class="dd-tag-muted" x="860" y="240" width="40" height="16" rx="2" fill="none" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
  <text class="dd-txt-muted" x="880" y="251" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.06em">LOG</text>
  <text class="dd-txt-ink" x="860" y="280" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">6. Audit Log</text>
  <text class="dd-txt-muted" x="860" y="298" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Bitemporal trail</text>
</g>
<line class="dd-rule" x1="32" y1="356" x2="1008" y2="356" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<text class="dd-txt-soft" x="32" y="380" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" letter-spacing="0.14em">LEGEND</text>
<rect class="dd-box-input" x="104" y="370" width="16" height="12" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.1"/>
<text class="dd-txt-muted" x="128" y="379" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Surface UI noun</text>
<rect class="dd-box-backend" x="240" y="370" width="16" height="12" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1.1"/>
<text class="dd-txt-muted" x="264" y="379" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Core engine brick</text>
<rect class="dd-box-focal" x="388" y="370" width="16" height="12" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.1"/>
<text class="dd-txt-muted" x="412" y="379" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Conserved ledger core</text>
<rect class="dd-box-security" x="560" y="370" width="16" height="12" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1.1" stroke-dasharray="4,4"/>
<text class="dd-txt-muted" x="584" y="379" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Authz / quota boundary</text>
<rect class="dd-box-store" x="736" y="370" width="16" height="12" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.1"/>
<text class="dd-txt-muted" x="760" y="379" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Immutable record</text>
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

---

## Interactive Blueprint: Deconstruct Any Product into Six Bricks

Click any real-world product below to fire an architectural X-ray. Watch how seemingly unrelated apps light up exact combinations of the **Six Universal Business Primitives**—and click any brick card to inspect its core invariant and naive failure mode.

```html preview title="Product Deconstructor: Click Any App to Reveal Its 6 Underlying Bricks"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  :root {
    --bg: #f8fafc;
    --panel: #ffffff;
    --panel-alt: #f1f5f9;
    --ink: #0f172a;
    --muted: #475569;
    --border: rgba(15, 23, 42, 0.12);
    --accent: var(--docs-accent, #0284c7);
    --trace-idle: rgba(100, 116, 139, 0.22);
    --c-id: #8b5cf6;
    --c-fsm: #0ea5e9;
    --c-ldg: #10b981;
    --c-sag: #f59e0b;
    --c-pol: #f43f5e;
    --c-aud: #6366f1;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0c1017;
      --panel: #151b26;
      --panel-alt: #1d2533;
      --ink: #e2e8f0;
      --muted: #94a3b8;
      --border: rgba(255, 255, 255, 0.11);
      --trace-idle: rgba(148, 163, 184, 0.18);
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0c1017;
    --panel: #151b26;
    --panel-alt: #1d2533;
    --ink: #e2e8f0;
    --muted: #94a3b8;
    --border: rgba(255, 255, 255, 0.11);
    --trace-idle: rgba(148, 163, 184, 0.18);
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    height: auto;
    background: var(--bg);
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    font-size: 13px;
    line-height: 1.45;
  }
  .shell {
    padding: 16px 18px;
    max-width: 960px;
    margin: 0 auto;
  }
  .app-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    margin-bottom: 14px;
  }
  .app-btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 7px 12px;
    border-radius: 9px;
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--ink);
    font-size: 12.5px;
    font-weight: 650;
    cursor: pointer;
    transition: all 0.18s ease;
  }
  .app-btn:hover {
    border-color: var(--accent);
    transform: translateY(-1px);
  }
  .app-btn.active {
    background: var(--ink);
    color: var(--bg);
    border-color: var(--ink);
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.16);
  }
  .app-dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: var(--accent);
  }
  .app-btn.active .app-dot {
    background: #38bdf8;
    box-shadow: 0 0 8px #38bdf8;
  }
  .stage {
    display: grid;
    grid-template-columns: 235px 54px 1fr;
    align-items: stretch;
    gap: 0;
  }
  @media (max-width: 720px) {
    .stage {
      grid-template-columns: 1fr;
      gap: 10px;
    }
    .conduit-svg { display: none; }
  }
  .hub-card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
    overflow: hidden;
  }
  .hub-tag {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--accent);
    margin-bottom: 4px;
  }
  .hub-title {
    font-size: 16px;
    font-weight: 800;
    margin: 0 0 6px 0;
    letter-spacing: -0.01em;
  }
  .hub-surface {
    background: var(--panel-alt);
    border-radius: 8px;
    padding: 8px 10px;
    margin-bottom: 10px;
    border-left: 3px solid var(--accent);
  }
  .hub-label {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    color: var(--muted);
    letter-spacing: 0.04em;
  }
  .hub-action {
    font-size: 12px;
    font-weight: 600;
    margin-top: 2px;
  }
  .hub-xray {
    font-size: 12px;
    color: var(--muted);
    line-height: 1.45;
  }
  .conduit-svg {
    width: 54px;
    height: 100%;
    min-height: 290px;
    overflow: visible;
  }
  .trace-bg {
    fill: none;
    stroke: var(--trace-idle);
    stroke-width: 1.6;
  }
  .trace-glow {
    fill: none;
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-dasharray: 8 10;
    animation: flowPulse 1.15s linear infinite;
    opacity: 0;
    transition: opacity 0.25s ease;
  }
  .trace-glow.lit { opacity: 0.95; }
  @keyframes flowPulse {
    from { stroke-dashoffset: 36; }
    to { stroke-dashoffset: 0; }
  }
  .bricks-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
  }
  @media (max-width: 520px) {
    .bricks-grid { grid-template-columns: 1fr; }
  }
  .brick {
    background: var(--panel);
    border: 1.5px solid var(--border);
    border-radius: 11px;
    padding: 10px 12px;
    cursor: pointer;
    transition: transform 0.18s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    position: relative;
  }
  .brick:hover {
    transform: translateY(-1px);
  }
  .brick.lit {
    border-color: var(--brick-color);
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--brick-color) 32%, transparent),
                0 6px 18px -8px color-mix(in srgb, var(--brick-color) 45%, transparent);
  }
  .brick.selected {
    background: color-mix(in srgb, var(--brick-color) 9%, var(--panel));
  }
  .brick-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    margin-bottom: 4px;
  }
  .brick-name {
    font-size: 12.5px;
    font-weight: 750;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .brick-code {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10px;
    font-weight: 700;
    padding: 1px 5px;
    border-radius: 4px;
    background: color-mix(in srgb, var(--brick-color) 16%, transparent);
    color: var(--brick-color);
  }
  .role-pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 9.5px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--brick-color) 15%, transparent);
    color: var(--brick-color);
    text-transform: uppercase;
  }
  .brick-mapping {
    font-size: 11.5px;
    color: var(--muted);
    line-height: 1.38;
  }
  .inspector {
    margin-top: 12px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 10px 14px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  @media (max-width: 640px) {
    .inspector { grid-template-columns: 1fr; gap: 8px; }
  }
  .insp-col-label {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    margin-bottom: 2px;
  }
  .insp-good { color: #10b981; }
  .insp-bad { color: #f43f5e; }
  .insp-text {
    font-size: 12px;
    color: var(--ink);
  }
</style>
</head>
<body>
<div class="shell">
  <div class="app-bar" id="appBar" role="tablist" aria-label="Select a product to X-ray"></div>

  <div class="stage">
    <div class="hub-card" id="hubCard"></div>

    <svg class="conduit-svg" viewBox="0 0 54 300" preserveAspectRatio="none" aria-hidden="true">
      <path id="bg-0" class="trace-bg" d="M 0 150 C 26 150, 22 45, 54 45" />
      <path id="bg-1" class="trace-bg" d="M 0 150 C 28 150, 24 62, 54 62" />
      <path id="bg-2" class="trace-bg" d="M 0 150 C 24 150, 26 142, 54 142" />
      <path id="bg-3" class="trace-bg" d="M 0 150 C 26 150, 28 158, 54 158" />
      <path id="bg-4" class="trace-bg" d="M 0 150 C 26 150, 22 242, 54 242" />
      <path id="bg-5" class="trace-bg" d="M 0 150 C 28 150, 24 258, 54 258" />

      <path id="gl-0" class="trace-glow" stroke="var(--c-id)" d="M 0 150 C 26 150, 22 45, 54 45" />
      <path id="gl-1" class="trace-glow" stroke="var(--c-fsm)" d="M 0 150 C 28 150, 24 62, 54 62" />
      <path id="gl-2" class="trace-glow" stroke="var(--c-ldg)" d="M 0 150 C 24 150, 26 142, 54 142" />
      <path id="gl-3" class="trace-glow" stroke="var(--c-sag)" d="M 0 150 C 26 150, 28 158, 54 158" />
      <path id="gl-4" class="trace-glow" stroke="var(--c-pol)" d="M 0 150 C 26 150, 22 242, 54 242" />
      <path id="gl-5" class="trace-glow" stroke="var(--c-aud)" d="M 0 150 C 28 150, 24 258, 54 258" />
    </svg>

    <div class="bricks-grid" id="bricksGrid"></div>
  </div>

  <div class="inspector" id="inspector"></div>
</div>

<script>
(function () {
  var BRICKS = [
    {
      id: 'identity',
      code: 'B1',
      name: 'Identity & Capabilities',
      color: 'var(--c-id)',
      invariant: 'Every mutation resolves (Principal, Capability, Resource) before domain execution.',
      antipattern: 'Scattered if (user.isAdmin) checks hardcoded inside controller routes.'
    },
    {
      id: 'fsm',
      code: 'B2',
      name: 'State Lifecycle',
      color: 'var(--c-fsm)',
      invariant: 'Illegal state transitions are unrepresentable; state advances only via guarded events.',
      antipattern: 'Six independent nullable booleans creating 64 mostly-impossible row combinations.'
    },
    {
      id: 'ledger',
      code: 'B3',
      name: 'Double-Entry Ledger',
      color: 'var(--c-ldg)',
      invariant: 'Sum of all signed postings equals zero; balances are never overwritten in place.',
      antipattern: 'UPDATE accounts SET balance = balance - 50 losing money on timeout or retry.'
    },
    {
      id: 'saga',
      code: 'B4',
      name: 'Async Saga Workflow',
      color: 'var(--c-sag)',
      invariant: 'Every external step is idempotent and paired with a deterministic compensating action.',
      antipattern: 'Synchronous 4-service HTTP chain with dual-writes and zero rollback path.'
    },
    {
      id: 'policy',
      code: 'B5',
      name: 'Policy & Quota Gate',
      color: 'var(--c-pol)',
      invariant: 'Admission checks (rate, risk, entitlement) shed excess load before touching hot state.',
      antipattern: 'Letting flash-sale bots stampede PostgreSQL row locks before checking limits.'
    },
    {
      id: 'audit',
      code: 'B6',
      name: 'Bitemporal Audit Log',
      color: 'var(--c-aud)',
      invariant: 'Separates Event Time from Recorded Time so "state as-of Tuesday" is always replayable.',
      antipattern: 'Overwriting updated_at and mutating rows until billing disputes become unprovable.'
    }
  ];

  var APPS = [
    {
      id: 'uber',
      name: 'Uber Trip',
      domain: 'Two-Sided Dispatch',
      surface: 'Rider taps "Request Comfort ($24.80)"',
      xray: 'Coordinates ephemeral rider-driver matching with a card pre-auth hold, trip state machine, and split payout settlement.',
      roles: ['SCOPED', 'CORE ENGINE', 'ESCROW SPLIT', 'CORE ENGINE', 'SURGE GATE', 'GPS + FARE LOG'],
      mappings: [
        'Rider OAuth token + verified driver regional operating capability.',
        'REQUESTED -> DRIVER_ASSIGNED -> ARRIVED -> IN_PROGRESS -> COMPLETED.',
        'Pre-auth $24.80 hold -> split $19.10 Driver Payable + $5.70 Platform Take.',
        'Match driver -> lock card hold -> dispatch push -> compensate on cancel.',
        'Fraud velocity check + geo-fenced airport pickup eligibility.',
        'Immutable fare recalculation & toll dispute trail.'
      ]
    },
    {
      id: 'stripe',
      name: 'Stripe Checkout',
      domain: 'Fintech Payment Rails',
      surface: 'Merchant calls POST /v1/payment_intents',
      xray: 'Turns flaky card-network messages and duplicate webhooks into balanced, penny-exact merchant settlements.',
      roles: ['RESTRICTED KEY', 'INTENT FSM', 'CORE ENGINE', 'WEBHOOK SAGA', 'RADAR RISK', 'CORE ENGINE'],
      mappings: [
        'Scoped rk_live secret key + Connect account on_behalf_of delegation.',
        'requires_payment_method -> processing -> requires_capture -> succeeded.',
        'Clearing Receivable -> Merchant Pending -> Payout Transit -> Fee Revenue.',
        'Card network auth -> Outbox webhook delivery -> Chargeback reversal saga.',
        'Radar ML fraud score + card-testing velocity circuit breaker.',
        'Bitemporal settlement cutoff ledger for T+2 bank reconciliation.'
      ]
    },
    {
      id: 'notion',
      name: 'Notion Workspace',
      domain: 'Collaborative B2B SaaS',
      surface: 'Guest clicks "Share Block + Upgrade Team"',
      xray: 'Reifies recursive graph permissions (ReBAC), seat-prorated subscription billing, and enterprise compliance logs.',
      roles: ['CORE ENGINE', 'SUBSCRIPTION', 'SEAT PRORATION', 'PROVISIONING', 'CORE ENGINE', 'SOC2 TRAIL'],
      mappings: [
        'Relationship-Based Access Control inheriting Workspace -> Teamspace -> Block.',
        'Trialing -> Active -> Past_Due -> Grace_Period -> Read_Only_Locked.',
        'Prorated seat credit memo when members join or leave mid-cycle.',
        'Invoice charge -> unlock AI add-on -> sync SCIM directory groups.',
        'Plan entitlement gate (guest cap, file upload size, API RPS).',
        'Enterprise audit log of external link shares and permission grants.'
      ]
    },
    {
      id: 'shopee',
      name: 'Shopee Flash Sale',
      domain: 'High-Contention Commerce',
      surface: '500k users tap "Buy Now" on 1,000 AirPods',
      xray: 'Absorbs a thundering herd at the edge, reserves scarce SKU inventory without overselling, and unwinds unpaid carts.',
      roles: ['DEVICE + UID', 'ORDER + TTL', 'SKU LEDGER', 'CORE ENGINE', 'CORE ENGINE', 'PROMO LEDGER'],
      mappings: [
        'Authenticated buyer UID bound to anti-bot device attestation.',
        'RESERVED_CART (10m TTL) -> PAID -> PACKED -> SHIPPED -> ESCROW_RELEASED.',
        'SKU On-Hand -> Reserved Hold (-1) + Voucher Pool debit; zero oversell.',
        'Reserve SKU -> deduct voucher -> await payment -> auto-release on TTL expiry.',
        'Edge token-bucket admission + max-1-per-buyer campaign quota gate.',
        'Append-only campaign subsidy trace for merchant settlement audits.'
      ]
    },
    {
      id: 'aigateway',
      name: 'AI Token Gateway',
      domain: 'Metered Inference API',
      surface: 'Agent streams POST /v1/messages (max_tokens=16k)',
      xray: 'Pre-authorizes worst-case token spend before GPU dispatch, meters streaming chunks, and settles exact micro-cents.',
      roles: ['ORG API KEY', 'STREAM LIFECYCLE', 'CORE ENGINE', 'FALLBACK SAGA', 'CORE ENGINE', 'USAGE LEDGER'],
      mappings: [
        'Org workspace API key scoped to allowed model IDs and spend ceiling.',
        'QUEUED -> PRE_HELD -> STREAMING -> SETTLED (or ABORTED_PARTIAL).',
        'Pre-hold max_tokens budget; release unused delta on [DONE] frame.',
        'Primary region 529 overloaded -> failover provider -> idempotent usage post.',
        'Dual RPM + TPM token-bucket backpressure & prompt-size guardrail.',
        'Per-request prompt/cached/completion token ledger for FinOps chargeback.'
      ]
    }
  ];

  var activeAppIdx = 0;
  var selectedBrickIdx = 2; // Default inspect Double-Entry Ledger

  var appBar = document.getElementById('appBar');
  var hubCard = document.getElementById('hubCard');
  var bricksGrid = document.getElementById('bricksGrid');
  var inspector = document.getElementById('inspector');

  function render() {
    var app = APPS[activeAppIdx];

    appBar.innerHTML = APPS.map(function (a, i) {
      return '<button type="button" class="app-btn ' + (i === activeAppIdx ? 'active' : '') + '" data-app="' + i + '">' +
        '<span class="app-dot"></span>' + a.name + '</button>';
    }).join('');

    hubCard.innerHTML =
      '<div>' +
        '<div class="hub-tag">' + app.domain + '</div>' +
        '<h3 class="hub-title">' + app.name + '</h3>' +
        '<div class="hub-surface">' +
          '<div class="hub-label">User Surface Action</div>' +
          '<div class="hub-action">' + app.surface + '</div>' +
        '</div>' +
        '<div class="hub-xray">' + app.xray + '</div>' +
      '</div>' +
      '<div style="margin-top:10px;font-size:11px;color:var(--muted);font-family:ui-monospace,monospace;">6/6 PRIMITIVES ENGAGED</div>';

    bricksGrid.innerHTML = BRICKS.map(function (b, i) {
      var isSelected = i === selectedBrickIdx;
      return '<div class="brick lit ' + (isSelected ? 'selected' : '') + '" style="--brick-color:' + b.color + '" data-brick="' + i + '">' +
        '<div class="brick-top">' +
          '<span class="brick-name"><span class="brick-code">' + b.code + '</span>' + b.name + '</span>' +
          '<span class="role-pill">' + app.roles[i] + '</span>' +
        '</div>' +
        '<div class="brick-mapping">' + app.mappings[i] + '</div>' +
      '</div>';
    }).join('');

    for (var k = 0; k < 6; k++) {
      var gl = document.getElementById('gl-' + k);
      if (gl) {
        gl.classList.remove('lit');
        void gl.offsetWidth;
        gl.classList.add('lit');
      }
    }

    var sb = BRICKS[selectedBrickIdx];
    inspector.innerHTML =
      '<div>' +
        '<div class="insp-col-label insp-good">' + sb.code + ' ' + sb.name + ' — Invariant Law</div>' +
        '<div class="insp-text">' + sb.invariant + '</div>' +
      '</div>' +
      '<div>' +
        '<div class="insp-col-label insp-bad">Naive CRUD Failure Mode</div>' +
        '<div class="insp-text">' + sb.antipattern + '</div>' +
      '</div>';
  }

  appBar.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-app]');
    if (!btn) return;
    activeAppIdx = Number(btn.getAttribute('data-app'));
    render();
  });

  bricksGrid.addEventListener('click', function (e) {
    var card = e.target.closest('[data-brick]');
    if (!card) return;
    selectedBrickIdx = Number(card.getAttribute('data-brick'));
    render();
  });

  render();
})();
</script>
</body>
</html>
```

---

## Taxonomy of the Six Universal Primitives

Every feature ticket your product manager writes maps onto one or more branches of this canonical mindmap:

```html preview title="Taxonomy of the Six Universal Primitives"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Taxonomy of the Six Universal Primitives</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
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
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1000px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 960px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">BUSINESS DOMAIN PRIMITIVES · TAXONOMY TREE</p>
    <h1>Taxonomy of the Six Universal Primitives</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 824" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="six-primitives-taxonomy-title six-primitives-taxonomy-desc">
        <title id="six-primitives-taxonomy-title">Taxonomy of the Six Universal Primitives</title>
        <desc id="six-primitives-taxonomy-desc">Three-tier taxonomy mapping the six universal business primitives to eighteen concrete SaaS and marketplace capabilities.</desc>
        <defs>
          <pattern id="six-primitives-taxonomy-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="six-primitives-taxonomy-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="six-primitives-taxonomy-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="six-primitives-taxonomy-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="six-primitives-taxonomy-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#six-primitives-taxonomy-dots)" opacity="0.55"/>
<line class="dd-line-muted" x1="216" y1="388" x2="248" y2="388" stroke="#4f5d75" stroke-width="1.2"/>
<line class="dd-line-muted" x1="248" y1="80" x2="248" y2="700" stroke="#4f5d75" stroke-width="1.2"/>
<line class="dd-line-muted" x1="248" y1="80" x2="280" y2="80" stroke="#4f5d75" stroke-width="1.2"/>
<line class="dd-line-muted" x1="492" y1="80" x2="524" y2="80" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="44" x2="524" y2="116" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="44" x2="556" y2="44" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="80" x2="556" y2="80" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="116" x2="556" y2="116" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="248" y1="204" x2="280" y2="204" stroke="#4f5d75" stroke-width="1.2"/>
<line class="dd-line-muted" x1="492" y1="204" x2="524" y2="204" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="168" x2="524" y2="240" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="168" x2="556" y2="168" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="204" x2="556" y2="204" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="240" x2="556" y2="240" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="248" y1="328" x2="280" y2="328" stroke="#4f5d75" stroke-width="1.2"/>
<line class="dd-line-muted" x1="492" y1="328" x2="524" y2="328" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="292" x2="524" y2="364" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="292" x2="556" y2="292" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="328" x2="556" y2="328" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="364" x2="556" y2="364" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="248" y1="452" x2="280" y2="452" stroke="#4f5d75" stroke-width="1.2"/>
<line class="dd-line-muted" x1="492" y1="452" x2="524" y2="452" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="416" x2="524" y2="488" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="416" x2="556" y2="416" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="452" x2="556" y2="452" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="488" x2="556" y2="488" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="248" y1="576" x2="280" y2="576" stroke="#4f5d75" stroke-width="1.2"/>
<line class="dd-line-muted" x1="492" y1="576" x2="524" y2="576" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="540" x2="524" y2="612" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="540" x2="556" y2="540" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="576" x2="556" y2="576" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="612" x2="556" y2="612" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="248" y1="700" x2="280" y2="700" stroke="#4f5d75" stroke-width="1.2"/>
<line class="dd-line-muted" x1="492" y1="700" x2="524" y2="700" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="664" x2="524" y2="736" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="664" x2="556" y2="664" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="700" x2="556" y2="700" stroke="#4f5d75" stroke-width="1.1"/>
<line class="dd-line-muted" x1="524" y1="736" x2="556" y2="736" stroke="#4f5d75" stroke-width="1.1"/>
<rect class="dd-mask" x="280" y="46" width="212" height="68" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="280" y="46" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="292" y="56" width="26" height="16" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="305" y="67" fill="#2d3142" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle">01</text>
<text class="dd-txt-ink" x="292" y="88" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">Identity &amp; Capabilities</text>
<text class="dd-txt-muted" x="292" y="104" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Authz &amp; delegation</text>
<rect class="dd-mask" x="556" y="28" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="28" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="48" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">Workspace RBAC &amp; ReBAC</text>
<rect class="dd-mask" x="556" y="64" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="64" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="84" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">Scoped API Keys &amp; OAuth</text>
<rect class="dd-mask" x="556" y="100" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="100" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="120" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">Delegated Support Impersonation</text>
<rect class="dd-mask" x="280" y="170" width="212" height="68" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="280" y="170" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="292" y="180" width="26" height="16" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="305" y="191" fill="#2d3142" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle">02</text>
<text class="dd-txt-ink" x="292" y="212" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">State Lifecycle</text>
<text class="dd-txt-muted" x="292" y="228" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Deterministic FSMs</text>
<rect class="dd-mask" x="556" y="152" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="152" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="172" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">Order &amp; Ride Status FSM</text>
<rect class="dd-mask" x="556" y="188" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="188" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="208" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">Subscription Dunning &amp; Grace</text>
<rect class="dd-mask" x="556" y="224" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="224" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="244" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">Approval Gate Transitions</text>
<rect class="dd-mask" x="280" y="294" width="212" height="68" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="280" y="294" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="292" y="304" width="26" height="16" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="305" y="315" fill="#2d3142" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle">03</text>
<text class="dd-txt-ink" x="292" y="336" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">Double-Entry Ledger</text>
<text class="dd-txt-muted" x="292" y="352" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Conserved balances</text>
<rect class="dd-mask" x="556" y="276" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="276" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="296" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">Fintech Wallets &amp; Escrow</text>
<rect class="dd-mask" x="556" y="312" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="312" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="332" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">Loyalty Points &amp; Credits</text>
<rect class="dd-mask" x="556" y="348" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="348" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="368" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">SKU Inventory Reservations</text>
<rect class="dd-mask" x="280" y="418" width="212" height="68" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="280" y="418" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="292" y="428" width="26" height="16" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="305" y="439" fill="#2d3142" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle">04</text>
<text class="dd-txt-ink" x="292" y="460" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">Async Saga Workflow</text>
<text class="dd-txt-muted" x="292" y="476" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Reliable orchestration</text>
<rect class="dd-mask" x="556" y="400" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="400" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="420" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">Transactional Outbox Relay</text>
<rect class="dd-mask" x="556" y="436" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="436" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="456" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">Forward &amp; Compensating Steps</text>
<rect class="dd-mask" x="556" y="472" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="472" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="492" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">Idempotent Webhook Ingestion</text>
<rect class="dd-mask" x="280" y="542" width="212" height="68" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="280" y="542" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="292" y="552" width="26" height="16" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="305" y="563" fill="#2d3142" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle">05</text>
<text class="dd-txt-ink" x="292" y="584" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">Policy &amp; Quota Gate</text>
<text class="dd-txt-muted" x="292" y="600" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Admission &amp; metering</text>
<rect class="dd-mask" x="556" y="524" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="524" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="544" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">SaaS Plan Entitlements</text>
<rect class="dd-mask" x="556" y="560" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="560" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="580" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">Token Bucket Backpressure</text>
<rect class="dd-mask" x="556" y="596" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="596" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="616" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">Fraud Velocity Admission</text>
<rect class="dd-mask" x="280" y="666" width="212" height="68" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-backend" x="280" y="666" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
<rect class="dd-tag-ink" x="292" y="676" width="26" height="16" rx="2" fill="none" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
<text class="dd-txt-ink" x="305" y="687" fill="#2d3142" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle">06</text>
<text class="dd-txt-ink" x="292" y="708" fill="#2d3142" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">Bitemporal Audit Log</text>
<text class="dd-txt-muted" x="292" y="724" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Immutable history</text>
<rect class="dd-mask" x="556" y="648" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="648" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="668" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">SOC2 Compliance Trail</text>
<rect class="dd-mask" x="556" y="684" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="684" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="704" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">Retroactive Fee Adjustments</text>
<rect class="dd-mask" x="556" y="720" width="372" height="32" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-external" x="556" y="720" width="372" height="32" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="0.9"/>
<text class="dd-txt-ink" x="572" y="740" fill="#2d3142" font-size="11" font-family="'Geist', system-ui, sans-serif" font-weight="500">Point-in-Time Dispute Replay</text>
<rect class="dd-mask" x="32" y="348" width="184" height="80" rx="6" fill="#f5f5f5"/>
<rect class="dd-box-focal" x="32" y="348" width="184" height="80" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.4"/>
<rect class="dd-tag-focal" x="44" y="360" width="40" height="16" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
<text class="dd-txt-accent" x="64" y="371" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" text-anchor="middle" letter-spacing="0.06em">ROOT</text>
<text class="dd-txt-accent" x="44" y="396" fill="#bf4520" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">Six Business</text>
<text class="dd-txt-accent" x="44" y="412" fill="#bf4520" font-size="12" font-family="'Geist', system-ui, sans-serif" font-weight="600">Primitives</text>
<line class="dd-rule" x1="32" y1="772" x2="928" y2="772" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
<text class="dd-txt-soft" x="32" y="796" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" font-weight="600" letter-spacing="0.14em">LEGEND</text>
<rect class="dd-box-focal" x="104" y="786" width="16" height="12" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.1"/>
<text class="dd-txt-muted" x="128" y="795" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Canonical taxonomy root</text>
<rect class="dd-box-backend" x="288" y="786" width="16" height="12" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1.1"/>
<text class="dd-txt-muted" x="312" y="795" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Irreducible primitive (6)</text>
<rect class="dd-box-external" x="480" y="786" width="16" height="12" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1.1"/>
<text class="dd-txt-muted" x="504" y="795" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Concrete product capability (18)</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## Naive CRUD Thinking vs. Staff Primitive Thinking

When AI coding agents generate business logic without domain constraints, they default to **stateful row mutation**—papering over distributed race conditions until balances drift out of lockstep.

| Business Brick | Naive CRUD Trap (Leaky Abstraction) | Mature Primitive Invariant (Single Source of Truth) |
| :--- | :--- | :--- |
| **1. Identity & Capabilities** | Scattering `if (user.role === 'admin')` across 40 handlers | Policy decision point evaluating `(Principal, Capability, Resource)` |
| **2. State Lifecycle** | Five nullable booleans (`is_paid`, `is_canceled`, `is_shipped`) | Explicit finite state machine where illegal states cannot be represented |
| **3. Double-Entry Ledger** | `UPDATE wallets SET balance = balance - 100` in place | Append-only balanced postings ($\sum \Delta = 0$) plus two-phase holds |
| **4. Async Saga Workflow** | `await chargeStripe(); await sendEmail()` with dual-write gaps | Transactional outbox + idempotency keys + compensating rollbacks |
| **5. Policy & Quota Gate** | Querying `COUNT(*)` on primary Postgres tables per request | Atomic token-bucket admission and declarative entitlement matrices |
| **6. Bitemporal Audit Log** | Overwriting rows with `updated_at = NOW()` | Dual timelines (`valid_at` vs `recorded_at`) preserving historical truth |

---

## Deep-Dive Field Guides in This Folder

Explore how to engineer these bricks so partial failures, duplicate retries, and concurrent requests never corrupt domain state:

<cards cols="2">
  <card title="Double-Entry Ledgers, Holds & Conservation Laws" icon="chart" badge="Brick 03" href="./01-DOUBLE-ENTRY-LEDGERS-WALLETS-POINTS-AND-INVENTORY.md">

  Why `UPDATE balance` is a ticking time bomb—and how wallets, escrow holds, SKU inventory, and AI token quotas obey identical zero-sum accounting laws.

  </card>
  <card title="Workflows, Sagas, Outbox & Webhook Idempotency" icon="bolt" badge="Brick 04" href="./02-WORKFLOWS-SAGAS-OUTBOX-AND-WEBHOOK-IDEMPOTENCY.md">

  How to orchestrate multi-service checkouts, survive network timeouts with compensating transactions, eliminate dual-writes, and deflect duplicate webhooks.

  </card>
  <card title="Identity, Capabilities, RBAC/ReBAC & Tenant Walls" icon="shield" badge="Brick 01" href="./03-IDENTITY-CAPABILITIES-RBAC-REBAC-AND-TENANT-WALLS.md">

  How authentication, relationship-based access graphs, scoped capabilities, and row-level tenant boundaries isolate blast radius across multi-tenant SaaS.

  </card>
  <card title="Business Clocks, Bitemporal Ledgers & Entitlement Quotas" icon="clock" badge="Bricks 05 & 06" href="./04-TIME-ZONES-BILLING-PRORATION-AND-ENTITLEMENT-GATES.md">

  Why `updated_at` loses pennies across DST shifts—and how UTC instants, IANA wall clocks, 2D bitemporal planes, and grace leases govern SaaS billing.

  </card>
</cards>

> [!TIP]
> **The Design Litmus Test**: Before reviewing or prompting any new backend service, ask two questions: *Which of the six bricks is this code silently re-inventing?* and *What invariant breaks if the process crashes halfway through line 12 or receives the same request twice?*
