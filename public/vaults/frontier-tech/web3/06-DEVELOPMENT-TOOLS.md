# Chapter 6: Smart Contract Development Tools

## Introduction

The difference between a productive Web3 developer and a frustrated one is mastery of the tooling. Hardhat and Foundry are the two dominant smart contract development frameworks; understanding both makes you versatile across teams and projects. This chapter covers the complete local development workflow — from project setup through testing, deployment, verification, and CI/CD.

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
      max-width: 1220px;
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
    svg { display: block; width: 100%; min-width: 1220px; }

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
      <svg viewBox="0 0 1220 432" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="06-development-tools-0-0-title 06-development-tools-0-0-desc">
        <title id="06-development-tools-0-0-title">Introduction</title>
        <desc id="06-development-tools-0-0-desc">Architecture diagram for Introduction illustrating relationships across IDE &amp; EDITING VS Code + Solidity, Remix IDE, IntelliJ + Solidity, FRAMEWORKS Hardhat (JS/TS ecosystem), Foundry (Solidity-native), Truffle (legacy),</desc>
        <defs>
          <pattern id="06-development-tools-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="06-development-tools-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="06-development-tools-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="06-development-tools-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="06-development-tools-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#06-development-tools-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="1076" height="316" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">SMART CONTRACT DEVELO…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: IDE &amp; EDITING, FRAMEWORKS, TESTING">
          <rect class="dd-mask" x="88" y="76" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="76" width="204" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="190" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IDE &amp; EDITING</text>
          <text class="dd-txt-muted" x="190" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">VS Code + Solidity, Remix IDE,</text>
          <text class="dd-txt-muted" x="190" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">IntelliJ + Solidity</text>
          <text class="dd-wm-accent" x="284" y="154" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="344" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="76" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="352" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="366" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="460" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FRAMEWORKS</text>
          <text class="dd-txt-muted" x="460" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Hardhat (JS/TS ecosystem), Foundry</text>
          <text class="dd-txt-muted" x="460" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Solidity-native), Truffle (legacy)</text>
          <rect class="dd-mask" x="628" y="76" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="628" y="76" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="636" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="650" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="740" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TESTING</text>
          <text class="dd-txt-muted" x="740" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Unit tests, Mainnet fork testing,</text>
          <text class="dd-txt-muted" x="740" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Fuzz/Invariant testing, Coverage</text>
          <rect class="dd-mask" x="904" y="76" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="904" y="76" width="228" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="912" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="926" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1018" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DEPLOYMENT &amp; VERIFICATION</text>
          <text class="dd-txt-muted" x="1018" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Hardhat Ignition, Foundry scripts,</text>
          <text class="dd-txt-muted" x="1018" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Etherscan verification, Sourcify</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: LOCAL NODES, UTILITIES">
          <rect class="dd-mask" x="364" y="264" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="264" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="270" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="279" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="476" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LOCAL NODES</text>
          <text class="dd-txt-muted" x="476" y="321" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Hardhat Network, Anvil (Foundry),</text>
          <text class="dd-txt-muted" x="476" y="334" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ganache</text>
          <rect class="dd-mask" x="640" y="264" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="640" y="264" width="216" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="648" y="270" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="664" y="279" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="748" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">UTILITIES</text>
          <text class="dd-txt-muted" x="748" y="321" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">OpenZeppelin Contracts, Tenderly</text>
          <text class="dd-txt-muted" x="748" y="334" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(simulation), cast (CLI)</text>
        </g>
        <line class="dd-rule" x1="40" y1="380" x2="1180" y2="380" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="396" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="408" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="408" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="275" y="408" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

## 1. Development Environment Setup

### 1.1 Prerequisites

```bash
# Node.js (v18+ recommended)
node --version

# Git
git --version

# VS Code Extensions
# - "Nomic Foundation Solidity" (Hardhat team, best Solidity support)
# - "Even Better TOML" (for foundry.toml)
```

### 1.2 MetaMask Setup

1. Install MetaMask browser extension
2. Create a wallet (store seed phrase securely — NEVER in code or git)
3. Add test networks: Sepolia (chain ID 11155111)
4. Get testnet ETH from faucets:
   - Google Cloud Web3 Faucet
   - Alchemy Sepolia Faucet
   - Infura Sepolia Faucet

---

## 2. Remix IDE

### 2.1 When to Use Remix

Remix is a browser-based IDE — no installation needed. Use it for:

- Quick prototyping and learning
- Testing small contracts
- Deploying to testnets without a local setup
- Debugging transactions step-by-step

### 2.2 Remix Workflow

```
1. Go to remix.ethereum.org
2. Create a new .sol file in the File Explorer
3. Write your contract
4. Compile (Ctrl+S or Solidity Compiler tab)
5. Deploy (Deploy & Run tab):
   - "Remix VM" for local testing
   - "Injected Provider" for MetaMask (testnet/mainnet)
6. Interact with deployed contract in the UI
7. Debug transactions in the Debugger tab
```

---

## 3. Hardhat

### 3.1 Project Setup

```bash
mkdir my-project && cd my-project
npm init -y
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox

# Initialize a new Hardhat project
npx hardhat init
# Select "Create a TypeScript project"
```

### 3.2 Project Structure

```
my-project/
├── contracts/           # Solidity source files
│   └── Lock.sol
├── ignition/            # Deployment modules
│   └── modules/
│       └── Lock.ts
├── test/                # Test files
│   └── Lock.ts
├── hardhat.config.ts    # Configuration
├── package.json
└── tsconfig.json
```

### 3.3 Configuration

```typescript
// hardhat.config.ts
import { HardhatUserConfig } from 'hardhat/config';
import '@nomicfoundation/hardhat-toolbox';

const config: HardhatUserConfig = {
  solidity: {
    version: '0.8.24',
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || '',
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
    hardhat: {
      forking: {
        url: process.env.MAINNET_RPC_URL || '',
        // Fork mainnet at a specific block for reproducible tests
        blockNumber: 19000000,
      },
    },
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY,
  },
};

export default config;
```

### 3.4 Common Commands

```bash
npx hardhat compile              # Compile contracts
npx hardhat test                 # Run tests
npx hardhat test --grep "mint"   # Run specific tests
npx hardhat node                 # Start local node
npx hardhat coverage             # Generate coverage report

# Deploy with Ignition
npx hardhat ignition deploy ignition/modules/Lock.ts --network sepolia

# Verify on Etherscan
npx hardhat verify --network sepolia <CONTRACT_ADDRESS> <CONSTRUCTOR_ARGS>
```

### 3.5 Hardhat Network Features

```
+------------------------------------------------------------------------+
|                    HARDHAT NETWORK                                       |
+------------------------------------------------------------------------+
|                                                                        |
|  MAINNET FORKING                                                       |
|  - Fork any EVM chain at any block number                              |
|  - Test against real contract state (Uniswap, Aave, etc.)             |
|  - Impersonate any address (even whale wallets)                        |
|                                                                        |
|  CONSOLE.LOG                                                           |
|  - import "hardhat/console.sol"                                        |
|  - console.log() from Solidity (development only!)                    |
|  - Automatically stripped in production builds                         |
|                                                                        |
|  TIME/BLOCK MANIPULATION                                               |
|  - await network.provider.send("evm_increaseTime", [3600])            |
|  - await network.provider.send("evm_mine")                            |
|  - Test time-dependent logic (vesting, locks)                         |
|                                                                        |
+------------------------------------------------------------------------+
```

---

## 4. Foundry

### 4.1 Installation

```bash
# Install foundryup
curl -L https://foundry.paradigm.xyz | bash
foundryup

# Verify installation
forge --version
cast --version
anvil --version
chisel --version
```

### 4.2 Project Setup

```bash
forge init my-project
cd my-project
```

```
my-project/
├── src/                 # Solidity source files
│   └── Counter.sol
├── test/                # Test files (in Solidity!)
│   └── Counter.t.sol
├── script/              # Deployment scripts (in Solidity!)
│   └── Counter.s.sol
├── lib/                 # Dependencies (git submodules)
├── foundry.toml         # Configuration
└── remappings.txt       # Import remappings
```

### 4.3 Configuration

```toml
# foundry.toml
[profile.default]
src = "src"
out = "out"
libs = ["lib"]
solc = "0.8.24"
optimizer = true
optimizer_runs = 200

[profile.default.fuzz]
runs = 256
max_test_rejects = 65536

[rpc_endpoints]
sepolia = "${SEPOLIA_RPC_URL}"
mainnet = "${MAINNET_RPC_URL}"

[etherscan]
sepolia = { key = "${ETHERSCAN_API_KEY}" }
```

### 4.4 Writing Tests in Solidity

```solidity
// test/Counter.t.sol
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/Counter.sol";

contract CounterTest is Test {
    Counter public counter;

    function setUp() public {
        counter = new Counter();
        counter.setNumber(0);
    }

    function test_Increment() public {
        counter.increment();
        assertEq(counter.number(), 1);
    }

    function test_SetNumber() public {
        counter.setNumber(42);
        assertEq(counter.number(), 42);
    }

    // Fuzz testing: Foundry generates random inputs
    function testFuzz_SetNumber(uint256 x) public {
        counter.setNumber(x);
        assertEq(counter.number(), x);
    }

    // Test that a function reverts
    function test_RevertWhen_Unauthorized() public {
        vm.prank(address(0xdead)); // Impersonate another address
        vm.expectRevert("Ownable: caller is not the owner");
        counter.setNumber(999);
    }

    // Fork testing
    function test_ForkMainnet() public {
        // Fork mainnet at latest block
        vm.createSelectFork("mainnet");

        // Interact with real deployed contracts
        address usdc = 0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48;
        uint256 totalSupply = IERC20(usdc).totalSupply();
        assertGt(totalSupply, 0);
    }
}
```

### 4.5 Foundry Cheat Codes (vm)

```solidity
// Time manipulation
vm.warp(block.timestamp + 1 days);     // Set block.timestamp
vm.roll(block.number + 100);            // Set block.number

// Address manipulation
vm.prank(alice);                         // Next call is from alice
vm.startPrank(alice);                    // All subsequent calls from alice
vm.stopPrank();                          // Stop impersonation

// Expecting events and reverts
vm.expectEmit(true, true, false, true);  // Check indexed params
emit Transfer(alice, bob, 100);          // Expected event
vm.expectRevert("Insufficient balance"); // Expect next call to revert

// Deal ETH or tokens
vm.deal(alice, 100 ether);              // Give alice 100 ETH
deal(address(usdc), alice, 1000e6);     // Give alice 1000 USDC

// Snapshots
uint256 snapshot = vm.snapshot();        // Save state
vm.revertTo(snapshot);                   // Restore state

// Labels for trace output
vm.label(alice, "Alice");
vm.label(address(usdc), "USDC");
```

### 4.6 Common Foundry Commands

```bash
forge build                          # Compile
forge test                           # Run all tests
forge test -vvvv                     # Verbose output (show traces)
forge test --match-test "testMint"   # Run specific test
forge test --fork-url $RPC_URL       # Fork testing
forge coverage                       # Coverage report
forge snapshot                       # Gas snapshot

# Cast: CLI for interacting with chains
cast call 0x... "balanceOf(address)" 0xAlice --rpc-url $RPC
cast send 0x... "transfer(address,uint256)" 0xBob 100 --private-key $KEY
cast abi-encode "transfer(address,uint256)" 0xBob 100
cast sig "transfer(address,uint256)"  # Returns: 0xa9059cbb
cast block latest --rpc-url $RPC     # Get latest block info

# Anvil: Local node
anvil                                # Start local node at port 8545
anvil --fork-url $MAINNET_RPC        # Fork mainnet locally
```

---

## 5. Testing Strategies

### 5.1 Test Pyramid for Smart Contracts

```
         /\
        /  \         E2E Tests (Tenderly, staging deploy)
       /    \        - Test on real testnet
      /------\       - Full deployment pipeline
     /        \
    / Integr.  \     Integration Tests (fork testing)
   /   Tests    \    - Fork mainnet, test against real state
  /              \   - Test protocol interactions
 /----------------\
/   Unit Tests     \ Unit Tests (local, fast)
/                    \ - Test individual functions
/____________________\ - Mock external contracts
                       - Fuzz with random inputs
```

### 5.2 Hardhat Test (TypeScript)

```typescript
// test/MyToken.test.ts
import { expect } from 'chai';
import { ethers } from 'hardhat';
import { loadFixture } from '@nomicfoundation/hardhat-toolbox/network-helpers';

describe('MyToken', function () {
  async function deployFixture() {
    const [owner, alice, bob] = await ethers.getSigners();
    const MyToken = await ethers.getContractFactory('MyToken');
    const token = await MyToken.deploy('MyToken', 'MTK');
    return { token, owner, alice, bob };
  }

  describe('Deployment', function () {
    it('should set the right name and symbol', async function () {
      const { token } = await loadFixture(deployFixture);
      expect(await token.name()).to.equal('MyToken');
      expect(await token.symbol()).to.equal('MTK');
    });

    it('should mint initial supply to owner', async function () {
      const { token, owner } = await loadFixture(deployFixture);
      const balance = await token.balanceOf(owner.address);
      expect(balance).to.equal(ethers.parseEther('1000000'));
    });
  });

  describe('Transfers', function () {
    it('should transfer tokens between accounts', async function () {
      const { token, owner, alice } = await loadFixture(deployFixture);
      const amount = ethers.parseEther('100');

      await token.transfer(alice.address, amount);
      expect(await token.balanceOf(alice.address)).to.equal(amount);
    });

    it('should revert on insufficient balance', async function () {
      const { token, alice, bob } = await loadFixture(deployFixture);
      await expect(
        token.connect(alice).transfer(bob.address, 1n)
      ).to.be.revertedWithCustomError(token, 'ERC20InsufficientBalance');
    });

    it('should emit Transfer event', async function () {
      const { token, owner, alice } = await loadFixture(deployFixture);
      const amount = ethers.parseEther('50');

      await expect(token.transfer(alice.address, amount))
        .to.emit(token, 'Transfer')
        .withArgs(owner.address, alice.address, amount);
    });
  });
});
```

---

## 6. Deployment and Verification

### 6.1 Hardhat Ignition Module

```typescript
// ignition/modules/MyToken.ts
import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

const MyTokenModule = buildModule('MyTokenModule', (m) => {
  const initialOwner = m.getParameter('initialOwner');
  const token = m.contract('MyToken', ['MyToken', 'MTK']);
  return { token };
});

export default MyTokenModule;
```

```bash
# Deploy to Sepolia
npx hardhat ignition deploy ignition/modules/MyToken.ts \
  --network sepolia \
  --parameters '{"MyTokenModule": {"initialOwner": "0x..."}}'
```

### 6.2 Foundry Deployment Script

```solidity
// script/Deploy.s.sol
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/MyToken.sol";

contract DeployScript is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployerPrivateKey);

        MyToken token = new MyToken("MyToken", "MTK");
        console.log("Token deployed at:", address(token));

        vm.stopBroadcast();
    }
}
```

```bash
# Deploy with Foundry
forge script script/Deploy.s.sol:DeployScript \
  --rpc-url $SEPOLIA_RPC_URL \
  --broadcast \
  --verify \
  --etherscan-api-key $ETHERSCAN_API_KEY
```

---

## 7. OpenZeppelin

### 7.1 Contracts Library

OpenZeppelin provides audited, battle-tested implementations of common patterns:

```bash
# Install for Hardhat
npm install @openzeppelin/contracts

# Install for Foundry
forge install OpenZeppelin/openzeppelin-contracts
```

```
KEY OPENZEPPELIN CONTRACTS

Token Standards:    ERC20, ERC721, ERC1155, ERC4626
Access Control:     Ownable, AccessControl, Governor
Security:           ReentrancyGuard, Pausable, Multicall
Proxy:              TransparentProxy, UUPSUpgradeable, Clones
Utils:              SafeERC20, MerkleProof, ECDSA, Strings
Governance:         Governor, TimelockController, Votes
```

### 7.2 OpenZeppelin Wizard

Use the web-based Wizard at wizard.openzeppelin.com to generate contract boilerplate:

1. Select contract type (ERC-20, ERC-721, Governor, etc.)
2. Toggle features (Mintable, Burnable, Pausable, Permit, etc.)
3. Copy generated code into your project

---

## 8. CI/CD for Smart Contracts

### 8.1 GitHub Actions Workflow

```yaml
# .github/workflows/test.yml
name: Smart Contract CI

on: [push, pull_request]

jobs:
  foundry-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          submodules: recursive

      - name: Install Foundry
        uses: foundry-rs/foundry-toolchain@v1

      - name: Build
        run: forge build --sizes

      - name: Run Tests
        run: forge test -vvv

      - name: Run Coverage
        run: forge coverage

      - name: Gas Snapshot
        run: forge snapshot --check
```

---

## 9. Worked Problems

### Problem 1: Debug a Failing Foundry Test

```solidity
// This test fails. Why?
function test_Transfer() public {
    token.mint(alice, 100);
    vm.prank(alice);
    token.transfer(bob, 50);
    assertEq(token.balanceOf(bob), 50);  // FAILS
}

// Solution: alice was never given approval/minting might require owner role.
// Run with -vvvv to see the full trace:
// forge test --match-test test_Transfer -vvvv
// The trace shows: "Ownable: caller is not the owner" during mint()
// Fix: add vm.prank(owner) before mint
```

---

## Appendix: Tool Comparison Matrix

```
+------------------------------------------------------------------------+
|              HARDHAT vs FOUNDRY vs REMIX                                |
+------------------------------------------------------------------------+
| Feature           | Hardhat        | Foundry         | Remix           |
|-------------------|----------------|-----------------|-----------------|
| Language          | JavaScript/TS  | Solidity         | Browser UI      |
| Test language     | JS/TS (Mocha)  | Solidity         | Solidity/JS     |
| Speed             | Moderate       | Very fast        | N/A             |
| Fuzz testing      | Plugin         | Built-in         | No              |
| Fork testing      | Yes            | Yes              | Limited         |
| Gas reporting     | Plugin         | Built-in         | Per-tx only     |
| Debugging         | console.log    | Traces (-vvvv)   | Step debugger   |
| Deployment        | Ignition       | Scripts          | UI deploy       |
| Verification      | Plugin         | Built-in         | Plugin          |
| Dependencies      | npm            | git submodules   | URL imports     |
| Learning curve    | Lower (JS)    | Higher (Solidity)| Lowest          |
| Best for          | JS/TS teams   | Solidity purists | Learning/proto  |
+------------------------------------------------------------------------+

Recommendation:
- Beginners: Start with Remix, then Hardhat
- Experienced: Use Foundry for testing, Hardhat for deployment/scripts
- Many teams use BOTH: Foundry for tests, Hardhat for TypeScript tooling
```
