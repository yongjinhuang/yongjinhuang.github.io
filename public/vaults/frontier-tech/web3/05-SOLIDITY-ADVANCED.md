# Chapter 5: Advanced Solidity

## Introduction

Once you can write basic contracts, you need to master the patterns that enable upgradeable systems, gas efficiency, and complex protocol design. Production DeFi protocols like Uniswap, Aave, and Compound use advanced Solidity patterns extensively — proxy contracts for upgradeability, inline assembly for gas savings, and sophisticated access control for multi-million dollar treasuries.

This chapter covers the advanced patterns that separate a junior Solidity developer from a senior protocol engineer: inline assembly (Yul), proxy patterns, gas optimization, design patterns, access control, meta-transactions, and low-level EVM interactions.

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
      max-width: 1240px;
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
    svg { display: block; width: 100%; min-width: 1240px; }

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
      <svg viewBox="0 0 1240 432" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-solidity-advanced-0-0-title 05-solidity-advanced-0-0-desc">
        <title id="05-solidity-advanced-0-0-title">Introduction</title>
        <desc id="05-solidity-advanced-0-0-desc">Architecture diagram for Introduction illustrating relationships across PROXY PATTERNS Transparent Proxy, UUPS (EIP-1822), Beacon Proxy, Diamond (EIP-2535), Minimal Clones (EIP-1167), GAS OPTIMIZATION Storage packing, un</desc>
        <defs>
          <pattern id="05-solidity-advanced-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-solidity-advanced-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-solidity-advanced-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-solidity-advanced-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-solidity-advanced-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-solidity-advanced-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="1096" height="316" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">ADVANCED SOLIDITY PAT…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: PROXY PATTERNS, GAS OPTIMIZATION, INLINE ASSEMBLY (YUL)">
          <rect class="dd-mask" x="88" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="76" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="204" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PROXY PATTERNS</text>
          <text class="dd-txt-muted" x="204" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Transparent Proxy, UUPS (EIP-1822),</text>
          <text class="dd-txt-muted" x="204" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Beacon Proxy, Diamond (EIP-2535), Mi…</text>
          <text class="dd-wm-accent" x="312" y="154" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="372" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="76" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="488" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GAS OPTIMIZATION</text>
          <text class="dd-txt-muted" x="488" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Storage packing, unchecked{} blocks,</text>
          <text class="dd-txt-muted" x="488" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">calldata vs memory, Custom errors, B…</text>
          <rect class="dd-mask" x="656" y="76" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="656" y="76" width="212" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="664" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="682" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="762" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INLINE ASSEMBLY (YUL)</text>
          <text class="dd-txt-muted" x="762" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">mstore / mload, sstore / sload,</text>
          <text class="dd-txt-muted" x="762" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">calldataload, Bit manipulation</text>
          <rect class="dd-mask" x="920" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="920" y="76" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="928" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="942" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1036" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DESIGN PATTERNS</text>
          <text class="dd-txt-muted" x="1036" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Checks-Effects-Interactions (CEI),</text>
          <text class="dd-txt-muted" x="1036" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pull over Push, Commit-Reveal, Facto…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: ACCESS CONTROL, META-TRANSACTIONS">
          <rect class="dd-mask" x="360" y="264" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="360" y="264" width="232" height="84" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="368" y="270" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="384" y="279" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="476" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ACCESS CONTROL</text>
          <text class="dd-txt-muted" x="476" y="321" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ownable, AccessControl (RBAC),</text>
          <text class="dd-txt-muted" x="476" y="334" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Timelock, Multi-sig (Safe), Governor</text>
          <rect class="dd-mask" x="644" y="264" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="644" y="264" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="652" y="270" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="666" y="279" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="760" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">META-TRANSACTIONS</text>
          <text class="dd-txt-muted" x="760" y="321" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">EIP-712 Typed Data, EIP-2612 Permit,</text>
          <text class="dd-txt-muted" x="760" y="334" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">EIP-2771 Trusted Forwarder, Relayers</text>
        </g>
        <line class="dd-rule" x1="40" y1="380" x2="1200" y2="380" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="396" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="408" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="160" y="408" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="270" y="408" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="385" y="408" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="405" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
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

## 1. Inline Assembly (Yul)

### 1.1 When to Use Assembly

Inline assembly gives you direct access to EVM opcodes. Use it when:

- Gas savings are critical (hot paths in DeFi protocols)
- You need operations not exposed by Solidity (e.g., `CREATE2`, `RETURNDATASIZE`)
- You need to interact with non-standard contracts

**Do not** use assembly unless you have a measurable reason — it bypasses Solidity's safety checks.

### 1.2 Yul Syntax

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract YulBasics {
    // Read a storage slot directly
    function readSlot(uint256 slot) external view returns (uint256 value) {
        assembly {
            value := sload(slot)
        }
    }

    // Write to a storage slot directly
    function writeSlot(uint256 slot, uint256 value) external {
        assembly {
            sstore(slot, value)
        }
    }

    // Efficient memory copy
    function efficientHash(uint256 a, uint256 b) external pure returns (bytes32 result) {
        assembly {
            // Store a at memory position 0x00
            mstore(0x00, a)
            // Store b at memory position 0x20 (32 bytes after)
            mstore(0x20, b)
            // Hash 64 bytes starting from memory position 0x00
            result := keccak256(0x00, 0x40)
        }
    }

    // Read packed storage (two uint128s in one slot)
    function readPacked(uint256 slot) external view returns (uint128 low, uint128 high) {
        assembly {
            let packed := sload(slot)
            low := and(packed, 0xffffffffffffffffffffffffffffffff)
            high := shr(128, packed)
        }
    }

    // Return data directly (gas-efficient custom error)
    function revertWithReason() external pure {
        assembly {
            // Store error selector for Error(string)
            mstore(0x00, 0x08c379a000000000000000000000000000000000000000000000000000000000)
            mstore(0x04, 0x20) // offset to string
            mstore(0x24, 0x0d) // string length (13)
            mstore(0x44, "Access denied") // string data
            revert(0x00, 0x64)
        }
    }
}
```

### 1.3 Common Assembly Patterns

```solidity
contract AssemblyPatterns {
    // Check if address is a contract
    function isContract(address addr) internal view returns (bool) {
        uint256 size;
        assembly {
            size := extcodesize(addr)
        }
        return size > 0;
    }

    // Efficient address comparison
    function addressEquals(address a, address b) internal pure returns (bool result) {
        assembly {
            result := eq(a, b)
        }
    }

    // Efficient safe transfer using low-level call
    function safeTransferETH(address to, uint256 amount) internal {
        bool success;
        assembly {
            success := call(gas(), to, amount, 0, 0, 0, 0)
        }
        require(success, "ETH transfer failed");
    }
}
```

---

## 2. Proxy Patterns and Upgradeability

### 2.1 The Fundamental Conflict

Smart contracts are immutable once deployed — that is a feature, not a bug. But real software needs updates. Proxy patterns solve this by separating **storage** (proxy contract, never changes) from **logic** (implementation contract, can be replaced).

```html preview title="1 The Fundamental Conflict"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 The Fundamental Conflict</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Frontier Tech</p>
    <h1>1 The Fundamental Conflict</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-solidity-advanced-1-1-title 05-solidity-advanced-1-1-desc">
        <title id="05-solidity-advanced-1-1-title">1 The Fundamental Conflict</title>
        <desc id="05-solidity-advanced-1-1-desc">Steps diagram for 2.1 The Fundamental Conflict illustrating relationships across User, Proxy Contract (Storage Lives Here) - EIP-1967 admin: 0xAdmin - EIP-1967 impl: 0xImplV1 - slot 0: userData - slot 1: balances, Implem</desc>
        <defs>
          <pattern id="05-solidity-advanced-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-solidity-advanced-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-solidity-advanced-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-solidity-advanced-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-solidity-advanced-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-solidity-advanced-1-1-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="2" data-index="2" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: User">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Proxy Contract (Storage Li…">
          <text class="dd-txt-accent" data-role="number" data-step="2" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="2" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Proxy Contract (Storage Li…</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- EIP-1967 admin: 0xAdmin · -</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">EIP-1967 impl: 0xImplV1 · - slot 0…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Implementation Contract (L…">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Implementation Contract (L…</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">function foo() { ... }</text>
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

### 2.2 delegatecall Explained

```solidity
// When Proxy receives a call:
//   msg.sender = original caller (NOT the proxy)
//   storage = proxy's storage (NOT the implementation's)
//   code = implementation's code

// This is why storage layout must match between proxy and implementation!

contract Proxy {
    address public implementation;

    fallback() external payable {
        address impl = implementation;
        assembly {
            // Copy calldata to memory
            calldatacopy(0, 0, calldatasize())
            // Delegatecall to implementation
            let result := delegatecall(gas(), impl, 0, calldatasize(), 0, 0)
            // Copy return data
            returndatacopy(0, 0, returndatasize())
            // Return or revert based on result
            switch result
            case 0 { revert(0, returndatasize()) }
            default { return(0, returndatasize()) }
        }
    }
}
```

### 2.3 Transparent Proxy (OpenZeppelin)

The admin can call upgrade functions; all other callers get delegated to the implementation. This prevents function selector clashes.

```solidity
// Simplified Transparent Proxy logic:
// - If msg.sender == admin: handle admin functions (upgrade, changeAdmin)
// - If msg.sender != admin: delegatecall to implementation

// Deployment with OpenZeppelin:
import "@openzeppelin/contracts/proxy/transparent/TransparentUpgradeableProxy.sol";

// Deploy implementation first, then proxy pointing to it
// ProxyAdmin contract manages upgrades
```

### 2.4 UUPS Proxy (EIP-1822)

The upgrade logic lives in the implementation contract (not the proxy). This makes the proxy simpler and cheaper to deploy.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract MyTokenV1 is UUPSUpgradeable, OwnableUpgradeable {
    uint256 public value;

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(address initialOwner) public initializer {
        __Ownable_init(initialOwner);
        __UUPSUpgradeable_init();
    }

    function setValue(uint256 _value) external {
        value = _value;
    }

    // Only owner can authorize upgrades
    function _authorizeUpgrade(address newImplementation)
        internal
        override
        onlyOwner
    {}
}

// V2 adds a new function without changing existing storage layout
contract MyTokenV2 is MyTokenV1 {
    uint256 public newValue; // Appended AFTER existing storage

    function setNewValue(uint256 _newValue) external {
        newValue = _newValue;
    }
}
```

### 2.5 Storage Collision

The most dangerous proxy bug: proxy and implementation accidentally use the same storage slot for different variables.

```
STORAGE COLLISION EXAMPLE

Proxy storage:             Implementation storage:
Slot 0: implementation     Slot 0: totalSupply     <-- COLLISION!
Slot 1: admin              Slot 1: owner           <-- COLLISION!

Fix: Use "unstructured storage" — store proxy variables at
     random slots derived from a hash:

bytes32 constant IMPL_SLOT = keccak256("eip1967.proxy.implementation") - 1;
// = 0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc
```

### 2.6 Proxy Pattern Comparison

| Pattern        | Proxy Gas | Upgrade Auth            | Storage Risk    | Use Case               |
| -------------- | --------- | ----------------------- | --------------- | ---------------------- |
| Transparent    | Higher    | ProxyAdmin contract     | Low (separated) | General purpose        |
| UUPS           | Lower     | Implementation contract | Medium          | Gas-sensitive          |
| Beacon         | Medium    | Beacon contract         | Low             | Many identical proxies |
| Diamond (2535) | Higher    | Configurable            | Complex         | Large protocols        |
| Minimal (1167) | Very Low  | None (not upgradeable)  | None            | Cheap clones           |

---

## 3. Gas Optimization Techniques

### 3.1 Storage Optimization

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// BAD: Each variable uses a full 32-byte slot
contract Expensive {
    uint256 public a;     // Slot 0 (32 bytes, wastes 24 bytes for small values)
    uint8 public b;       // Slot 1 (only needs 1 byte but uses full slot)
    uint8 public c;       // Slot 2
    address public d;     // Slot 3
    // SSTORE cost: 4 * 20,000 = 80,000 gas for first writes
}

// GOOD: Pack variables into fewer slots
contract Cheap {
    uint8 public b;       // Slot 0 (1 byte)
    uint8 public c;       // Slot 0 (1 byte, packed with b)
    address public d;     // Slot 0 (20 bytes, packed with b and c)
    uint256 public a;     // Slot 1 (needs full slot)
    // SSTORE cost: 2 * 20,000 = 40,000 gas — 50% savings!
}
```

### 3.2 unchecked Blocks

```solidity
// Solidity 0.8+ adds overflow checks on every arithmetic operation
// Each check costs ~100-200 gas. Skip them when overflow is impossible.

contract UncheckedExample {
    // BAD: Overflow checks on loop counter (can never overflow)
    function sumBad(uint256[] calldata arr) external pure returns (uint256 total) {
        for (uint256 i = 0; i < arr.length; i++) {  // checked i++
            total += arr[i];
        }
    }

    // GOOD: unchecked loop counter saves ~100 gas per iteration
    function sumGood(uint256[] calldata arr) external pure returns (uint256 total) {
        for (uint256 i = 0; i < arr.length;) {
            total += arr[i];
            unchecked { ++i; }  // pre-increment is also slightly cheaper
        }
    }
}
```

### 3.3 Custom Errors vs String Errors

```solidity
contract ErrorComparison {
    // BAD: String error costs ~2,500+ gas for the string storage
    function requireWithString(uint256 x) external pure {
        require(x > 0, "Value must be greater than zero");
    }

    // GOOD: Custom error costs ~100 gas (just 4-byte selector)
    error ValueMustBePositive();
    function requireWithCustom(uint256 x) external pure {
        if (x == 0) revert ValueMustBePositive();
    }
    // Gas savings: ~2,400 gas per revert
}
```

### 3.4 Calldata vs Memory

```solidity
contract CalldataVsMemory {
    // BAD: Copies array from calldata to memory (expensive)
    function processBad(uint256[] memory data) external pure returns (uint256) {
        return data[0];
    }

    // GOOD: Reads directly from calldata (no copy)
    function processGood(uint256[] calldata data) external pure returns (uint256) {
        return data[0];
    }
    // Savings: ~60 gas per 32 bytes of data
}
```

### 3.5 Gas Optimization Summary

```
+------------------------------------------------------------------------+
|                    GAS OPTIMIZATION CHEAT SHEET                         |
+------------------------------------------------------------------------+
| Technique                    | Savings         | Risk Level             |
|------------------------------|-----------------|------------------------|
| Pack storage variables       | 20,000 per slot | Low                    |
| unchecked{} for safe math    | 100-200 per op  | Medium (verify safe)   |
| Custom errors vs strings     | 2,400 per revert| Low                    |
| calldata vs memory params    | 60 per 32 bytes | Low                    |
| Cache storage in memory      | 2,100 per SLOAD | Low                    |
| Short-circuit evaluation     | Variable        | Low                    |
| Events vs storage for logs   | 15,000+ per log | Low (not queryable)    |
| Batch operations             | 21,000 per tx   | Low                    |
| Constants and immutables     | 2,100 per read  | Low                    |
| Pre-increment (++i vs i++)   | ~5 per iteration| Low                    |
| Inline assembly              | 10-50%          | High (bypasses safety) |
+------------------------------------------------------------------------+
```

---

## 4. Design Patterns

### 4.1 Checks-Effects-Interactions (CEI)

The most important pattern for preventing reentrancy attacks.

```solidity
contract CEIPattern {
    mapping(address => uint256) public balances;

    // BAD: Interaction before effects (vulnerable to reentrancy)
    function withdrawBad(uint256 amount) external {
        require(balances[msg.sender] >= amount, "Insufficient");
        // INTERACTION first — attacker can re-enter before balance is updated
        (bool success,) = msg.sender.call{value: amount}("");
        require(success);
        // EFFECT after — too late, attacker already re-entered
        balances[msg.sender] -= amount;
    }

    // GOOD: Checks-Effects-Interactions order
    function withdrawGood(uint256 amount) external {
        // CHECK
        require(balances[msg.sender] >= amount, "Insufficient");
        // EFFECT (update state BEFORE external call)
        balances[msg.sender] -= amount;
        // INTERACTION (external call LAST)
        (bool success,) = msg.sender.call{value: amount}("");
        require(success);
    }
}
```

### 4.2 Pull Over Push (Withdrawal Pattern)

Instead of pushing funds to recipients (which can fail), let recipients pull their funds.

```solidity
contract PullPayment {
    mapping(address => uint256) public pendingWithdrawals;

    // Internal: credit funds to recipient
    function _asyncTransfer(address dest, uint256 amount) internal {
        pendingWithdrawals[dest] += amount;
    }

    // External: recipient pulls their own funds
    function withdraw() external {
        uint256 amount = pendingWithdrawals[msg.sender];
        require(amount > 0, "Nothing to withdraw");
        pendingWithdrawals[msg.sender] = 0;
        (bool success,) = msg.sender.call{value: amount}("");
        require(success, "Transfer failed");
    }
}
```

### 4.3 Commit-Reveal

Prevent front-running by splitting actions into commit (hidden) and reveal (public) phases.

```solidity
contract CommitReveal {
    mapping(address => bytes32) public commits;
    mapping(address => uint256) public commitTimestamps;

    uint256 public constant REVEAL_PERIOD = 1 hours;

    // Phase 1: Commit a hidden value
    function commit(bytes32 commitment) external {
        commits[msg.sender] = commitment;
        commitTimestamps[msg.sender] = block.timestamp;
    }

    // Phase 2: Reveal the actual value
    function reveal(uint256 value, bytes32 salt) external {
        require(
            block.timestamp >= commitTimestamps[msg.sender] + REVEAL_PERIOD,
            "Too early"
        );
        require(
            commits[msg.sender] == keccak256(abi.encodePacked(value, salt, msg.sender)),
            "Invalid reveal"
        );
        commits[msg.sender] = bytes32(0);
        // Process the revealed value...
    }
}
```

### 4.4 Factory Pattern

Deploy new contracts programmatically, often used for creating pairs in DEXs or vaults.

```solidity
contract VaultFactory {
    mapping(address => address) public vaults;

    event VaultCreated(address indexed token, address vault);

    function createVault(address token) external returns (address vault) {
        require(vaults[token] == address(0), "Vault exists");

        // Deploy new Vault contract
        vault = address(new Vault(token, msg.sender));
        vaults[token] = vault;

        emit VaultCreated(token, vault);
    }
}
```

---

## 5. Access Control

### 5.1 Ownable (Single Admin)

```solidity
import "@openzeppelin/contracts/access/Ownable.sol";

contract SimpleToken is Ownable {
    constructor() Ownable(msg.sender) {}

    function mint(address to, uint256 amount) external onlyOwner {
        // Only the owner can mint
    }
}
```

### 5.2 Role-Based Access Control

```solidity
import "@openzeppelin/contracts/access/AccessControl.sol";

contract Treasury is AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant TREASURER_ROLE = keccak256("TREASURER_ROLE");

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(MINTER_ROLE, admin);
    }

    function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE) {
        // Only addresses with MINTER_ROLE can call this
    }

    function pause() external onlyRole(PAUSER_ROLE) {
        // Only pausers can pause
    }

    function withdraw(address to, uint256 amount) external onlyRole(TREASURER_ROLE) {
        // Only treasurers can withdraw
    }
}
```

### 5.3 Timelock Controllers

For governance, changes should have a delay period so users can react:

```solidity
import "@openzeppelin/contracts/governance/TimelockController.sol";

// Deploy TimelockController with:
//   - minDelay: 2 days (time users have to exit before changes take effect)
//   - proposers: [governor address]
//   - executors: [governor address]
//   - admin: address(0) (renounce admin immediately)
```

---

## 6. Libraries

### 6.1 SafeERC20

Many ERC-20 tokens (notably USDT) do not return `true` on `transfer` and `approve`, violating the standard. `SafeERC20` handles this:

```solidity
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract VaultWithSafeTransfer {
    using SafeERC20 for IERC20;

    IERC20 public token;

    function deposit(uint256 amount) external {
        // BAD: token.transfer(address(this), amount); // May silently fail with USDT
        // GOOD:
        token.safeTransferFrom(msg.sender, address(this), amount);
    }

    function withdraw(uint256 amount) external {
        token.safeTransfer(msg.sender, amount);
    }
}
```

---

## 7. Meta-Transactions and EIP-712

### 7.1 EIP-2612: Permit (Gasless Approval)

The standard ERC-20 `approve` + `transferFrom` flow requires two transactions. EIP-2612 `permit` lets users sign an off-chain message that the contract verifies, enabling single-transaction approval.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

contract MyToken is ERC20Permit {
    constructor()
        ERC20("MyToken", "MTK")
        ERC20Permit("MyToken")
    {
        _mint(msg.sender, 1000000 * 10 ** 18);
    }
}

// Usage: User signs permit off-chain, relayer submits the transaction
// User pays ZERO gas for approval!
```

```javascript
// Off-chain: user signs the permit
const { ethers } = require('ethers');

async function signPermit(token, signer, spender, value, deadline) {
  const nonce = await token.nonces(signer.address);
  const domain = {
    name: await token.name(),
    version: '1',
    chainId: (await signer.provider.getNetwork()).chainId,
    verifyingContract: await token.getAddress(),
  };

  const types = {
    Permit: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' },
      { name: 'value', type: 'uint256' },
      { name: 'nonce', type: 'uint256' },
      { name: 'deadline', type: 'uint256' },
    ],
  };

  const message = {
    owner: signer.address,
    spender,
    value,
    nonce,
    deadline,
  };

  const signature = await signer.signTypedData(domain, types, message);
  const { v, r, s } = ethers.Signature.from(signature);
  return { v, r, s };
}
```

### 7.2 EIP-2771: Trusted Forwarder

Enables gasless transactions by having a trusted relayer submit transactions on behalf of users:

```
Flow:
1. User signs a meta-transaction off-chain
2. Relayer submits it to a Forwarder contract
3. Forwarder verifies signature and calls target contract
4. Target contract reads msg.sender from calldata (not tx.origin)
5. User pays zero gas; relayer pays gas and gets reimbursed off-chain
```

---

## 8. Low-Level Calls

### 8.1 call, staticcall, delegatecall

```solidity
contract LowLevelCalls {
    // call: Execute function on another contract
    function doCall(address target, bytes calldata data) external payable returns (bytes memory) {
        (bool success, bytes memory result) = target.call{value: msg.value}(data);
        require(success, "Call failed");
        return result;
    }

    // staticcall: Read-only call (cannot modify state)
    function doStaticCall(address target, bytes calldata data) external view returns (bytes memory) {
        (bool success, bytes memory result) = target.staticcall(data);
        require(success, "Static call failed");
        return result;
    }

    // delegatecall: Execute code in caller's context (used by proxies)
    function doDelegateCall(address target, bytes calldata data) external returns (bytes memory) {
        (bool success, bytes memory result) = target.delegatecall(data);
        require(success, "Delegatecall failed");
        return result;
    }
}
```

### 8.2 abi.encode vs abi.encodePacked

```solidity
contract EncodingDifference {
    // abi.encode: Standard ABI encoding (padded to 32 bytes)
    // Safe for hashing, no collision risk
    function safeHash(address a, uint256 b) external pure returns (bytes32) {
        return keccak256(abi.encode(a, b));
    }

    // abi.encodePacked: Tightly packed encoding (no padding)
    // DANGER: Can have hash collisions!
    // abi.encodePacked("ab", "c") == abi.encodePacked("a", "bc")
    function unsafeHash(string calldata a, string calldata b) external pure returns (bytes32) {
        return keccak256(abi.encodePacked(a, b)); // COLLISION RISK with dynamic types!
    }
}
```

---

## 9. Clone Factory (EIP-1167 Minimal Proxy)

Deploy many identical contracts cheaply by pointing to a single implementation.

```solidity
import "@openzeppelin/contracts/proxy/Clones.sol";

contract VaultFactory {
    using Clones for address;

    address public immutable vaultImplementation;

    constructor(address _implementation) {
        vaultImplementation = _implementation;
    }

    function createVault(address token) external returns (address vault) {
        // Deploy a minimal proxy (only 45 bytes of bytecode!)
        // Costs ~36,000 gas instead of ~500,000+ for full deployment
        vault = vaultImplementation.clone();
        IVault(vault).initialize(token, msg.sender);
    }

    // Deterministic deployment with CREATE2
    function createVaultDeterministic(address token, bytes32 salt) external returns (address vault) {
        vault = vaultImplementation.cloneDeterministic(salt);
        IVault(vault).initialize(token, msg.sender);
    }

    // Predict address before deployment
    function predictVaultAddress(bytes32 salt) external view returns (address) {
        return vaultImplementation.predictDeterministicAddress(salt);
    }
}
```

---

## 10. Worked Problems

### Problem 1: Identify the Storage Collision

```solidity
// Implementation V1
contract TokenV1 {
    address public owner;    // Slot 0
    uint256 public totalSupply; // Slot 1
}

// Implementation V2 (BROKEN — storage collision)
contract TokenV2 {
    uint256 public totalSupply; // Slot 0 — WRONG! Was 'owner' in V1
    address public owner;       // Slot 1 — WRONG! Was 'totalSupply' in V1
    uint256 public newField;    // Slot 2
}

// Fix: V2 must APPEND new variables, never reorder existing ones
contract TokenV2Fixed {
    address public owner;       // Slot 0 (same as V1)
    uint256 public totalSupply; // Slot 1 (same as V1)
    uint256 public newField;    // Slot 2 (new, appended at end)
}
```

### Problem 2: Gas Optimize This Contract

```solidity
// BEFORE: ~180,000 gas for 10-item batch
contract BatchTransferBad {
    mapping(address => uint256) public balances;

    function batchTransfer(address[] memory recipients, uint256[] memory amounts) external {
        require(recipients.length == amounts.length, "Length mismatch");
        for (uint256 i = 0; i < recipients.length; i++) {
            require(balances[msg.sender] >= amounts[i], "Insufficient balance");
            balances[msg.sender] -= amounts[i];
            balances[recipients[i]] += amounts[i];
        }
    }
}

// AFTER: ~120,000 gas (33% savings)
contract BatchTransferGood {
    mapping(address => uint256) public balances;

    error InsufficientBalance();
    error LengthMismatch();

    function batchTransfer(address[] calldata recipients, uint256[] calldata amounts) external {
        if (recipients.length != amounts.length) revert LengthMismatch();

        uint256 senderBalance = balances[msg.sender]; // Cache storage read
        uint256 totalSent;

        for (uint256 i = 0; i < recipients.length;) {
            uint256 amount = amounts[i];
            totalSent += amount;
            balances[recipients[i]] += amount;
            unchecked { ++i; }
        }

        if (senderBalance < totalSent) revert InsufficientBalance();
        balances[msg.sender] = senderBalance - totalSent; // Single SSTORE
    }
}
```

---

## Appendix: Gas Cost Reference

```
COMMON EVM OPERATION GAS COSTS

Operation                          Gas Cost
--------------------------------------------
ADD / SUB / MUL                    3-5
SLOAD (cold)                       2,100
SLOAD (warm)                       100
SSTORE (0 -> non-zero)            20,000
SSTORE (non-zero -> non-zero)     2,900
SSTORE (non-zero -> 0, refund)    -4,800
CALL (cold address)                2,600
CALL (warm address)                100
LOG0                               375
LOG1                               750
LOG2                               1,125
KECCAK256 (per 32 bytes)           36
CALLDATACOPY (per 32 bytes)        3
MSTORE / MLOAD                    3
CREATE                             32,000
CREATE2                            32,000
SELFDESTRUCT                       5,000
Base transaction cost              21,000
Calldata zero byte                 4
Calldata non-zero byte             16
```
