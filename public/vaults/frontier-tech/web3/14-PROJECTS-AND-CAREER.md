# Chapter 14: Projects and Career

## Introduction

The best way to learn Web3 development is to build. This chapter provides five progressively complex projects that exercise every skill from the previous chapters, followed by career guidance for the various roles in the Web3 ecosystem. Each project includes requirements, architecture decisions, and the key learning outcomes.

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
      --motion-total: 1600ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="2" data-step-current="2" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>Introduction</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 572" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="14-projects-and-career-0-0-title 14-projects-and-career-0-0-desc">
        <title id="14-projects-and-career-0-0-title">Introduction</title>
        <desc id="14-projects-and-career-0-0-desc">Architecture diagram for Introduction illustrating relationships across 1. ERC-20 Token + Staking DApp (Solidity, Foundry/Hardhat, viem, React), 2. NFT Collection + Marketplace (ERC-721, IPFS metadata, minting), 3. Const</desc>
        <defs>
          <pattern id="14-projects-and-career-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="14-projects-and-career-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="14-projects-and-career-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="14-projects-and-career-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="14-projects-and-career-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#14-projects-and-career-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="60" y="188" width="256" height="264" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="72" y="192" width="60" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="102" y="201" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">BEGINNER</text>
        <rect class="dd-zone" x="420" y="120" width="256" height="264" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="432" y="124" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="472" y="133" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">INTERMEDIATE</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 1. ERC-20 Token + Staking DApp, 2. NFT Collection + Marketplace, 5. Mul">
          <rect class="dd-mask" x="76" y="216" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="76" y="216" width="224" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="84" y="222" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="100" y="231" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="188" y="255" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. ERC-20 Token + Staking</text>
          <text class="dd-txt-ink" x="188" y="270" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DApp</text>
          <text class="dd-txt-muted" x="188" y="288" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Solidity, Foundry/Hardhat, viem,</text>
          <text class="dd-txt-muted" x="188" y="301" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">React)</text>
          <text class="dd-wm-accent" x="292" y="310" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="76" y="352" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="76" y="352" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="84" y="358" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="98" y="367" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="188" y="390" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. NFT Collection +</text>
          <text class="dd-txt-ink" x="188" y="405" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Marketplace</text>
          <text class="dd-txt-muted" x="188" y="423" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(ERC-721, IPFS metadata, minting)</text>
          <rect class="dd-mask" x="72" y="80" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="72" y="80" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="80" y="86" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="94" y="95" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="188" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">5. Multi-Asset Lending</text>
          <text class="dd-txt-ink" x="188" y="134" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Protocol</text>
          <text class="dd-txt-muted" x="188" y="152" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Collateral factors, Chainlink</text>
          <text class="dd-txt-muted" x="188" y="165" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">oracles, liquidations, flash loans…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 3. Constant-Product DEX (AMM), 4. On-Chain DAO Governance">
          <rect class="dd-mask" x="444" y="148" width="204" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="444" y="148" width="204" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="452" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="466" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="546" y="187" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. Constant-Product DEX</text>
          <text class="dd-txt-ink" x="546" y="202" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(AMM)</text>
          <text class="dd-txt-muted" x="546" y="220" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Uniswap V2 x*y=k, LP tokens,</text>
          <text class="dd-txt-muted" x="546" y="233" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">slippage)</text>
          <rect class="dd-mask" x="436" y="284" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="436" y="284" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="444" y="290" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="458" y="299" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="548" y="323" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4. On-Chain DAO Governance</text>
          <text class="dd-txt-muted" x="548" y="341" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(ERC20Votes, Governor,</text>
          <text class="dd-txt-muted" x="548" y="354" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">TimelockController)</text>
        </g>
        <line class="dd-rule" x1="40" y1="520" x2="920" y2="520" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="536" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="548" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="556" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="548" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="556" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>2</span> of 2</span>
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

## 1. Project 1: ERC-20 Token + DApp

### 1.1 Requirements

Build a complete ERC-20 token with a minting DApp frontend.

```
FEATURES:
  Smart Contract:
  - ERC-20 token with ERC-2612 permit
  - Owner can mint new tokens
  - Anyone can burn their own tokens
  - Maximum supply cap
  - Pausable by owner

  Frontend:
  - Connect wallet (RainbowKit)
  - Display token balance
  - Mint tokens (owner only)
  - Transfer tokens to another address
  - Approve + TransferFrom flow

  Testing:
  - Foundry unit tests (100% coverage on core functions)
  - Fuzz testing for transfer edge cases
  - Fork test against mainnet USDC for comparison
```

### 1.2 Architecture

```
Project Structure:
contracts/
  src/
    MyToken.sol          (ERC-20 + Permit + Ownable + Pausable)
  test/
    MyToken.t.sol        (Foundry tests)
  script/
    Deploy.s.sol         (Deployment script)

frontend/
  src/
    app/
      page.tsx           (Main DApp page)
      providers.tsx      (wagmi + RainbowKit setup)
    components/
      MintForm.tsx       (Mint tokens — owner only)
      TransferForm.tsx   (Transfer tokens)
      BalanceDisplay.tsx (Show balance)
    wagmi.ts             (Chain config)
```

### 1.3 Key Learning Outcomes

- Solidity fundamentals (types, functions, modifiers, events)
- OpenZeppelin contract inheritance
- Foundry testing and deployment
- wagmi hooks for contract interaction
- Transaction lifecycle in the UI

---

## 2. Project 2: NFT Collection

### 2.1 Requirements

```
FEATURES:
  Smart Contract:
  - ERC-721 collection with configurable supply (10,000)
  - Whitelist minting with Merkle proofs (early access)
  - Public mint with price (0.05 ETH)
  - Reveal mechanism (hidden metadata until reveal)
  - Royalties (ERC-2981)
  - Withdraw funds to owner

  Off-chain:
  - Generate metadata JSON for each token
  - Upload images + metadata to IPFS (Pinata)
  - Merkle tree generation for whitelist

  Frontend:
  - Mint page with connect wallet
  - Gallery showing minted NFTs
  - Whitelist checker (am I on the list?)
```

### 2.2 Key Smart Contract Code

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract MyNFTCollection is ERC721, Ownable {
    uint256 public constant MAX_SUPPLY = 10_000;
    uint256 public constant MINT_PRICE = 0.05 ether;
    uint256 public constant MAX_PER_WALLET = 3;

    bytes32 public merkleRoot;
    string private _baseTokenURI;
    string private _hiddenURI;
    bool public revealed;
    bool public whitelistMintActive;
    bool public publicMintActive;

    uint256 private _nextTokenId;
    mapping(address => uint256) public mintCount;

    error MaxSupplyReached();
    error InsufficientPayment();
    error MaxPerWalletExceeded();
    error MintNotActive();
    error InvalidProof();

    constructor(bytes32 _merkleRoot, string memory hiddenURI)
        ERC721("MyNFT", "MNFT")
        Ownable(msg.sender)
    {
        merkleRoot = _merkleRoot;
        _hiddenURI = hiddenURI;
    }

    function whitelistMint(bytes32[] calldata proof) external payable {
        if (!whitelistMintActive) revert MintNotActive();
        if (_nextTokenId >= MAX_SUPPLY) revert MaxSupplyReached();
        if (msg.value < MINT_PRICE) revert InsufficientPayment();
        if (mintCount[msg.sender] >= MAX_PER_WALLET) revert MaxPerWalletExceeded();

        bytes32 leaf = keccak256(bytes.concat(keccak256(abi.encode(msg.sender))));
        if (!MerkleProof.verify(proof, merkleRoot, leaf)) revert InvalidProof();

        mintCount[msg.sender]++;
        _safeMint(msg.sender, _nextTokenId++);
    }

    function publicMint() external payable {
        if (!publicMintActive) revert MintNotActive();
        if (_nextTokenId >= MAX_SUPPLY) revert MaxSupplyReached();
        if (msg.value < MINT_PRICE) revert InsufficientPayment();
        if (mintCount[msg.sender] >= MAX_PER_WALLET) revert MaxPerWalletExceeded();

        mintCount[msg.sender]++;
        _safeMint(msg.sender, _nextTokenId++);
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        if (!revealed) return _hiddenURI;
        return string(abi.encodePacked(_baseTokenURI, Strings.toString(tokenId), ".json"));
    }

    function reveal(string calldata baseURI) external onlyOwner {
        _baseTokenURI = baseURI;
        revealed = true;
    }

    function withdraw() external onlyOwner {
        (bool success,) = owner().call{value: address(this).balance}("");
        require(success);
    }
}
```

---

## 3. Project 3: Decentralized Exchange (AMM)

### 3.1 Requirements

```
FEATURES:
  Smart Contracts:
  - Factory contract (creates trading pairs)
  - Pair contract (holds liquidity, executes swaps)
  - Router contract (user-facing, handles multi-hop swaps)
  - Constant product formula (x * y = k)
  - 0.3% trading fee to LPs
  - LP token minting/burning

  Frontend:
  - Swap interface (select tokens, input amount, see output)
  - Add/remove liquidity interface
  - Pool info (reserves, price, your LP share)
  - Price impact warning for large trades

  Testing:
  - Invariant test: k never decreases (excluding fees)
  - Fuzz test: any sequence of swaps/mints/burns
  - Fork test: compare output with Uniswap V2
```

### 3.2 Core AMM Logic

```solidity
// Simplified swap function
function swap(uint256 amountIn, uint256 minAmountOut, bool zeroForOne) external {
    (uint256 reserveIn, uint256 reserveOut) = zeroForOne
        ? (reserve0, reserve1)
        : (reserve1, reserve0);

    // Calculate output with 0.3% fee
    uint256 amountInWithFee = amountIn * 997;
    uint256 amountOut = (amountInWithFee * reserveOut) /
        (reserveIn * 1000 + amountInWithFee);

    require(amountOut >= minAmountOut, "Slippage");

    // Transfer tokens
    IERC20(zeroForOne ? token0 : token1).transferFrom(msg.sender, address(this), amountIn);
    IERC20(zeroForOne ? token1 : token0).transfer(msg.sender, amountOut);

    // Update reserves
    _update();

    emit Swap(msg.sender, amountIn, amountOut, zeroForOne);
}
```

### 3.3 Key Learning Outcomes

- DeFi protocol architecture
- Mathematical invariants (constant product)
- LP token mechanics
- Slippage and price impact
- Multi-contract system design

---

## 4. Project 4: DAO Governance

### 4.1 Requirements

```
FEATURES:
  Smart Contracts:
  - Governance token (ERC-20 + ERC20Votes)
  - Governor contract (proposals, voting, execution)
  - Timelock controller (delay before execution)
  - Treasury contract (holds DAO funds)

  Governance Flow:
  1. Token holders delegate voting power
  2. Anyone with enough tokens can create a proposal
  3. 3-day voting period
  4. If passed (quorum + majority): queued in timelock
  5. After 2-day timelock delay: executable by anyone

  Frontend:
  - Proposal list with status
  - Create proposal form
  - Vote (For / Against / Abstain)
  - Delegate voting power
  - Treasury balance display
```

### 4.2 Governor Setup

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/governance/Governor.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorSettings.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorCountingSimple.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorVotes.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorVotesQuorumFraction.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorTimelockControl.sol";

contract MyGovernor is
    Governor,
    GovernorSettings,
    GovernorCountingSimple,
    GovernorVotes,
    GovernorVotesQuorumFraction,
    GovernorTimelockControl
{
    constructor(IVotes _token, TimelockController _timelock)
        Governor("MyDAO")
        GovernorSettings(
            7200,    // 1 day voting delay (blocks)
            50400,   // 1 week voting period (blocks)
            100e18   // 100 tokens to propose
        )
        GovernorVotes(_token)
        GovernorVotesQuorumFraction(4) // 4% quorum
        GovernorTimelockControl(_timelock)
    {}
}
```

---

## 5. Project 5: Lending Protocol

### 5.1 Requirements

```
FEATURES:
  Smart Contracts:
  - Multi-asset lending pool
  - Variable interest rates (utilization-based)
  - Over-collateralized borrowing (150% min)
  - Liquidation engine (5% bonus to liquidators)
  - Chainlink oracle integration for prices
  - Flash loan support
  - Interest-bearing receipt tokens (aTokens)

  Security:
  - Reentrancy guards on all external functions
  - Oracle staleness checks
  - Liquidation health factor calculations
  - Fuzz testing with Foundry (1000+ runs)
  - Invariant testing (total debt <= total collateral * LTV)

  This is a capstone project combining everything:
  - Token standards (ERC-20, ERC-4626)
  - DeFi mechanics (interest, liquidation)
  - Oracle integration (Chainlink)
  - Security patterns (CEI, reentrancy guard)
  - Gas optimization (storage packing, unchecked)
  - Frontend (wagmi, multi-contract interaction)
```

---

## 6. Career Paths

### 6.1 Role Comparison

```
+------------------------------------------------------------------------+
|                    WEB3 CAREER PATHS                                    |
+------------------------------------------------------------------------+
|                                                                        |
|  SMART CONTRACT DEVELOPER                                              |
|  Salary: $120K-250K  |  Demand: Very High                             |
|  Skills: Solidity, Foundry/Hardhat, EVM internals, testing             |
|  Entry: Build 2-3 projects, contribute to OpenZeppelin                 |
|                                                                        |
|  PROTOCOL ENGINEER                                                     |
|  Salary: $150K-350K  |  Demand: High                                  |
|  Skills: Advanced Solidity, DeFi math, mechanism design, auditing      |
|  Entry: Study Uniswap/Aave source code, build a DEX or lending proto  |
|                                                                        |
|  SMART CONTRACT AUDITOR                                                |
|  Salary: $150K-500K+ |  Demand: Very High                             |
|  Skills: EVM bytecode, attack patterns, formal verification            |
|  Entry: Solve CTFs (Ethernaut, Damn Vulnerable DeFi), join Code4rena  |
|                                                                        |
|  DAPP FRONTEND DEVELOPER                                               |
|  Salary: $100K-200K  |  Demand: High                                  |
|  Skills: React/Next.js, wagmi/ethers.js, wallet integration           |
|  Entry: Build DApp frontends, contribute to open-source DApps         |
|                                                                        |
|  BLOCKCHAIN INFRA ENGINEER                                             |
|  Salary: $130K-280K  |  Demand: Medium-High                           |
|  Skills: Go/Rust, P2P networking, consensus protocols, DevOps          |
|  Entry: Contribute to Geth/Reth, run validators, build indexers        |
|                                                                        |
|  ZK ENGINEER                                                           |
|  Salary: $150K-400K  |  Demand: High (growing fast)                   |
|  Skills: Cryptography, Circom/Noir/Halo2, math (algebra, polynomials) |
|  Entry: Study ZK theory, build circuits, contribute to ZK projects     |
|                                                                        |
+------------------------------------------------------------------------+
```

### 6.2 Learning Platforms

| Platform                 | Type                 | Best For                  |
| ------------------------ | -------------------- | ------------------------- |
| CryptoZombies            | Interactive tutorial | Solidity beginners        |
| Ethernaut (OpenZeppelin) | Security CTF         | Smart contract security   |
| Damn Vulnerable DeFi     | Security CTF         | DeFi-specific attacks     |
| Speedrun Ethereum        | Project-based        | Building DApps end-to-end |
| Alchemy University       | Full curriculum      | Structured Web3 education |
| Updraft (Cyfrin)         | Video courses        | Patrick Collins teaching  |
| Node Guardians           | Gamified quests      | Intermediate Solidity     |

### 6.3 Communities and Job Boards

```
COMMUNITIES:
  Ethereum R&D Discord         Core protocol discussions
  Foundry Telegram             Foundry tooling support
  OpenZeppelin Forum           Smart contract security
  ETHGlobal                    Hackathons (best way to get hired)

JOB BOARDS:
  crypto.jobs                  Largest Web3 job board
  web3.career                  Web3-specific roles
  Cryptocurrency Jobs          Established board
  AngelList Web3               Startup roles
  Protocol-specific (apply directly to Uniswap, Aave, etc.)

HOW TO GET HIRED:
  1. Build portfolio projects (deploy on testnet)
  2. Contribute to open-source (OpenZeppelin, Foundry, wagmi)
  3. Win or place in hackathons (ETHGlobal, Devfolio)
  4. Write technical blog posts (Mirror, dev.to)
  5. Compete in audit contests (Code4rena, Sherlock)
  6. Get active on Ethereum R&D Discord / Twitter (X)
```

### 6.4 Interview Preparation

```
COMMON WEB3 INTERVIEW TOPICS

Smart Contract Developer:
  - Explain the EVM execution model (stack, memory, storage)
  - What is reentrancy? Write a vulnerable contract and fix it
  - Explain proxy patterns (Transparent vs UUPS)
  - How does Uniswap V2 constant product formula work?
  - Gas optimization: rewrite this contract to use less gas
  - Explain ERC-4626 vault mechanics
  - Live coding: implement an ERC-20 from scratch

Security Auditor:
  - Find the bug in this contract (timed exercise)
  - Explain flash loan attacks with examples
  - What is MEV? How do sandwich attacks work?
  - Walk through a real exploit (Euler, Curve, Nomad)
  - Write a proof-of-concept exploit in Foundry

Frontend Developer:
  - Explain the transaction lifecycle from user click to finality
  - How does wagmi handle optimistic updates?
  - What happens when a user rejects a transaction?
  - How do you handle chain switching?
  - Build a simple DApp in 2 hours (live coding)

Infrastructure:
  - Explain Ethereum's consensus mechanism post-Merge
  - What is EIP-4844 and how do blobs work?
  - How does The Graph index data?
  - Design a monitoring system for a DeFi protocol
```

---

## Appendix: Project Complexity Guide

```
PROJECT DIFFICULTY AND SKILLS MAP

Project 1: ERC-20 Token + DApp              Difficulty: ★★☆☆☆
  Chapters used: 04, 06, 09
  New skills: Solidity basics, Foundry, wagmi

Project 2: NFT Collection                   Difficulty: ★★★☆☆
  Chapters used: 02, 04, 06, 07, 09
  New skills: Merkle proofs, IPFS, metadata, minting

Project 3: DEX (AMM)                        Difficulty: ★★★★☆
  Chapters used: 04, 05, 06, 08, 09, 10
  New skills: DeFi math, multi-contract systems, LP tokens

Project 4: DAO Governance                   Difficulty: ★★★★☆
  Chapters used: 04, 05, 06, 07, 09
  New skills: Governance, delegation, timelocks, proposals

Project 5: Lending Protocol                 Difficulty: ★★★★★
  Chapters used: ALL
  New skills: Interest models, liquidation, oracles, flash loans

RECOMMENDED ORDER:
  Week 1-2:  Project 1 (learn basics)
  Week 3-4:  Project 2 (add complexity)
  Week 5-7:  Project 3 (DeFi fundamentals)
  Week 8-9:  Project 4 (governance)
  Week 10-14: Project 5 (capstone)
```
