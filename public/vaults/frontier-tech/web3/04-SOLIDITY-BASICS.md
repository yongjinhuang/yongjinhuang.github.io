# Chapter 4: Solidity Fundamentals

## Introduction

Solidity is the dominant programming language for Ethereum smart contracts. It compiles to EVM bytecode — a stack-based instruction set executed by every node in the network. This means every operation you write has a direct monetary cost measured in gas. There is no garbage collector, no runtime exception handler that gracefully logs and continues, and no way to patch deployed code without explicit upgrade mechanisms. If your contract has a bug, it is immutable on-chain forever (unless you designed for upgradeability from the start). Understanding Solidity deeply is not optional; it is the difference between secure, gas-efficient contracts and catastrophic exploits.

Solidity borrows syntax from C++, JavaScript, and Python, but the execution model is radically different from all three. State lives in persistent storage slots on the blockchain. Memory is wiped after every external call. The call stack is limited to 1024 frames. Integer overflow was silently wrapping until Solidity 0.8.0 added built-in checked arithmetic. Every design decision in Solidity exists because of the constraints of a decentralized, adversarial, gas-metered execution environment.

This chapter covers the full Solidity language from contract structure through storage layout, function mechanics, inheritance, error handling, and the special functions that make contracts interact with Ether. Every concept is tied to its gas implications and security consequences.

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
      max-width: 1256px;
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
    svg { display: block; width: 100%; min-width: 1256px; }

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
      <svg viewBox="0 0 1256 432" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-solidity-basics-0-0-title 04-solidity-basics-0-0-desc">
        <title id="04-solidity-basics-0-0-title">Introduction</title>
        <desc id="04-solidity-basics-0-0-desc">Architecture diagram for Introduction illustrating relationships across TYPE SYSTEM uint8..uint256, int8..int256, address/payable, bool, bytes1..32, string/bytes, arrays, mappings, structs, enums, STORAGE LAYOUT 32-byte </desc>
        <defs>
          <pattern id="04-solidity-basics-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-solidity-basics-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-solidity-basics-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-solidity-basics-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-solidity-basics-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-solidity-basics-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="1112" height="316" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">SOLIDITY LANGUAGE LAN…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: TYPE SYSTEM, STORAGE LAYOUT, CONTROL FLOW">
          <rect class="dd-mask" x="88" y="76" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="76" width="228" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="202" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TYPE SYSTEM</text>
          <text class="dd-txt-muted" x="202" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">uint8..uint256, int8..int256,</text>
          <text class="dd-txt-muted" x="202" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">address/payable, bool, bytes1..32…</text>
          <text class="dd-wm-accent" x="308" y="154" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="368" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="76" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="392" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="484" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">STORAGE LAYOUT</text>
          <text class="dd-txt-muted" x="484" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">32-byte slots (0, 1, 2...), Tight</text>
          <text class="dd-txt-muted" x="484" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">variable packing, keccak256 dynamic…</text>
          <rect class="dd-mask" x="652" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="652" y="76" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="660" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="674" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="768" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CONTROL FLOW</text>
          <text class="dd-txt-muted" x="768" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">if/else, for/while/do,</text>
          <text class="dd-txt-muted" x="768" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">require/revert, assert, Custom error…</text>
          <rect class="dd-mask" x="936" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="936" y="76" width="232" height="84" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="944" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="958" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="1052" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">VISIBILITY</text>
          <text class="dd-txt-muted" x="1052" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">public (ABI + internal), external</text>
          <text class="dd-txt-muted" x="1052" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(ABI only), internal (this + derived…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: MODIFIERS &amp; SPECIAL FNS, INHERITANCE, EVENTS &amp; ERRORS">
          <rect class="dd-mask" x="372" y="264" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="372" y="264" width="232" height="84" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="380" y="270" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="396" y="279" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="488" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MODIFIERS &amp; SPECIAL FNS</text>
          <text class="dd-txt-muted" x="488" y="321" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">onlyOwner, nonReentrant,</text>
          <text class="dd-txt-muted" x="488" y="334" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">whenNotPaused (_;) · constructor()…</text>
          <rect class="dd-mask" x="656" y="264" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="656" y="264" width="228" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="664" y="270" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="682" y="279" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="770" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INHERITANCE, EVENTS &amp; ERRORS</text>
          <text class="dd-txt-muted" x="770" y="321" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">C3 linearization (is, virtual,</text>
          <text class="dd-txt-muted" x="770" y="334" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">override, super) · emit Event (up t…</text>
        </g>
        <line class="dd-rule" x1="40" y1="380" x2="1216" y2="380" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="396" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="408" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="160" y="408" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="270" y="408" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-external" x="385" y="408" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-optional" x="505" y="408" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="525" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

## 1. Contract Structure

Every Solidity file follows a predictable structure: license identifier, compiler version pragma, imports, and then one or more contract definitions. Here is the anatomy of a complete contract:

```
+------------------------------------------+
|  // SPDX-License-Identifier: MIT          |
|  pragma solidity ^0.8.20;                 |
|                                          |
|  import "./IERC20.sol";                   |
|                                          |
|  contract MyToken is IERC20 {             |
|    +-- State Variables ---------------+  |
|    |  mapping(address => uint256)      |  |
|    +----------------------------------+  |
|    +-- Events -------------------------+  |
|    |  event Transfer(...)              |  |
|    +----------------------------------+  |
|    +-- Errors -------------------------+  |
|    |  error InsufficientBalance(...)   |  |
|    +----------------------------------+  |
|    +-- Modifiers ----------------------+  |
|    |  modifier onlyOwner() { ... }     |  |
|    +----------------------------------+  |
|    +-- Constructor --------------------+  |
|    |  constructor(...) { ... }         |  |
|    +----------------------------------+  |
|    +-- External Functions -------------+  |
|    |  function transfer(...) external  |  |
|    +----------------------------------+  |
|    +-- Internal Functions -------------+  |
|    |  function _update(...) internal   |  |
|    +----------------------------------+  |
|  }                                       |
+------------------------------------------+
```

### 1.1 A Complete Minimal Contract

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title SimpleStorage
/// @notice Stores and retrieves a single unsigned integer
contract SimpleStorage {
    // State variable — stored permanently on-chain in slot 0
    uint256 private storedValue;

    // Events — emitted to the transaction log
    event ValueChanged(address indexed setter, uint256 oldValue, uint256 newValue);

    // Custom error — cheaper than string revert messages
    error ValueUnchanged(uint256 currentValue);

    // Modifier — reusable precondition check
    modifier valueChanged(uint256 _newValue) {
        if (_newValue == storedValue) {
            revert ValueUnchanged(storedValue);
        }
        _;
    }

    /// @notice Store a new value
    /// @param _value The value to store
    function set(uint256 _value) external valueChanged(_value) {
        uint256 oldValue = storedValue;
        storedValue = _value;
        emit ValueChanged(msg.sender, oldValue, _value);
    }

    /// @notice Retrieve the stored value
    /// @return The current stored value
    function get() external view returns (uint256) {
        return storedValue;
    }
}
```

### 1.2 SPDX License and Pragma

The **SPDX license identifier** is required by the compiler (warning if missing). The **pragma** directive constrains which compiler versions can compile the file. The `^` symbol means "compatible with" — `^0.8.20` allows `0.8.20` through `0.8.x` but not `0.9.0`.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;       // Allows 0.8.20 to 0.8.x

// Alternative: exact version lock (common in production)
pragma solidity 0.8.24;        // Only this exact version

// Alternative: range
pragma solidity >=0.8.20 <0.9.0;  // Same as ^0.8.20
```

### 1.3 Imports

Solidity supports named imports, which are preferred for clarity:

```solidity
// Import everything (avoid in production)
import "./IERC20.sol";

// Named import (preferred)
import {IERC20} from "./IERC20.sol";

// Multiple named imports
import {IERC20, IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";

// Aliased import
import {IERC20 as Token} from "./IERC20.sol";
```

---

## 2. Value Types

Value types are copied when assigned or passed as arguments. They fit in a single EVM word (32 bytes) or smaller.

### 2.1 Integers

```
+--------------------------------------------------------------+
|                    INTEGER TYPES                              |
+--------------------------------------------------------------+
|  uint8    =  0 to 255                     (1 byte)           |
|  uint16   =  0 to 65,535                  (2 bytes)          |
|  uint32   =  0 to 4,294,967,295          (4 bytes)           |
|  uint64   =  0 to 18,446,744,073,709,551,615  (8 bytes)     |
|  uint128  =  0 to 2^128 - 1              (16 bytes)          |
|  uint256  =  0 to 2^256 - 1              (32 bytes)          |
|                                                              |
|  int8     = -128 to 127                   (1 byte)           |
|  int256   = -(2^255) to (2^255 - 1)      (32 bytes)         |
|                                                              |
|  uint  = alias for uint256                                   |
|  int   = alias for int256                                    |
+--------------------------------------------------------------+
|  OVERFLOW BEHAVIOR (Solidity >= 0.8.0):                      |
|  Arithmetic overflow/underflow REVERTS by default.           |
|  Use `unchecked { }` to restore wrapping behavior.           |
+--------------------------------------------------------------+
```

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract IntegerDemo {
    function checkedOverflow() external pure returns (uint8) {
        uint8 x = 255;
        // This REVERTS in Solidity 0.8+ with Panic(0x11)
        return x + 1;
    }

    function uncheckedOverflow() external pure returns (uint8) {
        uint8 x = 255;
        unchecked {
            // This wraps to 0 — no revert
            return x + 1;
        }
    }

    function gasSavingsWithUnchecked() external pure returns (uint256 sum) {
        // When you are certain overflow is impossible (e.g., loop counter),
        // unchecked saves gas by skipping overflow checks
        for (uint256 i = 0; i < 100;) {
            sum += i;
            unchecked { ++i; }  // i cannot overflow with < 100 iterations
        }
    }
}
```

### 2.2 Address Types

The **address** type holds a 20-byte Ethereum address. **address payable** is the same but adds `.transfer()` and `.send()` methods for sending Ether.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract AddressDemo {
    address public owner;
    address payable public treasury;

    constructor(address payable _treasury) {
        owner = msg.sender;          // msg.sender is address
        treasury = _treasury;
    }

    function getBalance() external view returns (uint256) {
        // .balance returns the ETH balance in wei
        return address(this).balance;
    }

    function withdraw() external {
        require(msg.sender == owner, "Not owner");

        // Three ways to send ETH:
        // 1. transfer() — forwards 2300 gas, reverts on failure
        // treasury.transfer(address(this).balance);

        // 2. send() — forwards 2300 gas, returns bool
        // bool success = treasury.send(address(this).balance);

        // 3. call() — forwards all gas, returns (bool, bytes) [RECOMMENDED]
        (bool success, ) = treasury.call{value: address(this).balance}("");
        require(success, "Transfer failed");
    }

    // Convert address to address payable
    function makePayable(address _addr) external pure returns (address payable) {
        return payable(_addr);
    }
}
```

### 2.3 Boolean, Fixed-Size Bytes, and Enums

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ValueTypesDemo {
    // Boolean — 1 byte in storage, but occupies a full slot unless packed
    bool public isActive = true;

    // Fixed-size byte arrays — bytes1 through bytes32
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN");
    bytes4 public constant TRANSFER_SELECTOR = bytes4(keccak256("transfer(address,uint256)"));

    // Enums — internally represented as uint8
    enum Status { Pending, Active, Cancelled, Completed }
    Status public currentStatus;

    function setStatus(Status _status) external {
        currentStatus = _status;
    }

    // Type conversions
    function conversions() external pure returns (uint256, bytes32) {
        // address to uint160 to uint256
        address addr = 0x1234567890AbcdEF1234567890aBcdef12345678;
        uint256 addrAsUint = uint256(uint160(addr));

        // uint256 to bytes32
        bytes32 asBytes = bytes32(addrAsUint);

        return (addrAsUint, asBytes);
    }
}
```

---

## 3. Reference Types and Data Locations

This is the single most important concept in Solidity that separates beginners from competent developers. Reference types (arrays, structs, mappings, strings, bytes) do not fit in a single 32-byte word. They require a **data location** annotation: `storage`, `memory`, `calldata`, or they live on the stack.

### 3.1 Data Location Overview

```html preview title="1 Data Location Overview"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 Data Location Overview</title>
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
      max-width: 1252px;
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
    svg { width: 100%; min-width: 1252px; display: block; }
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
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>1 Data Location Overview</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1252 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-solidity-basics-1-1-title 04-solidity-basics-1-1-desc">
        <title id="04-solidity-basics-1-1-title">1 Data Location Overview</title>
        <desc id="04-solidity-basics-1-1-desc">Architecture diagram for 3.1 Data Location Overview illustrating relationships across STORAGE (Persistent On-Chain) - 2^256 slots x 32 bytes - SSTORE: 20,000 gas (cold) / SLOAD: 2,100 gas (cold) - State variables live he</desc>
        <defs>
          <pattern id="04-solidity-basics-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-solidity-basics-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-solidity-basics-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-solidity-basics-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-solidity-basics-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-solidity-basics-1-1-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="1108" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">DATA LOCATIONS IN THE…</text>
          <rect class="dd-mask" x="88" y="76" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="76" width="228" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="202" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">STORAGE (Persistent</text>
          <text class="dd-txt-ink" x="202" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">On-Chain)</text>
          <text class="dd-txt-muted" x="202" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- 2^256 slots x 32 bytes · - SSTORE:</text>
          <text class="dd-txt-muted" x="202" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">20,000 gas (cold) / SLOAD: 2,100 ga…</text>
          <text class="dd-wm-accent" x="308" y="170" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="368" y="84" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="84" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="394" y="99" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="484" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MEMORY (Temporary Per Call)</text>
          <text class="dd-txt-muted" x="484" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Byte-addressable, expands</text>
          <text class="dd-txt-muted" x="484" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">quadratically · - MSTORE / MLOAD: 3…</text>
          <rect class="dd-mask" x="652" y="84" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="652" y="84" width="228" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="660" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="678" y="99" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="766" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CALLDATA (Read-Only Input)</text>
          <text class="dd-txt-muted" x="766" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Immutable external function</text>
          <text class="dd-txt-muted" x="766" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">arguments · - CALLDATALOAD: 3 gas…</text>
          <rect class="dd-mask" x="932" y="84" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="932" y="84" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="940" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="954" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1048" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">STACK (1024 Depth Limit)</text>
          <text class="dd-txt-muted" x="1048" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Holds local value types (3 gas/op)</text>
          <text class="dd-txt-muted" x="1048" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· - &#x27;Stack too deep&#x27; if &gt;16 local va…</text>
        <line class="dd-rule" x1="40" y1="208" x2="1212" y2="208" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="224" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="236" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="160" y="236" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-input" x="270" y="236" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="380" y="236" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="400" y="244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

### 3.2 Arrays

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ArrayDemo {
    // Dynamic array in storage
    uint256[] public dynamicArray;

    // Fixed-size array in storage
    uint256[5] public fixedArray;

    function arrayOperations() external {
        // Push appends to dynamic arrays (storage only)
        dynamicArray.push(100);
        dynamicArray.push(200);
        dynamicArray.push(300);

        // Pop removes last element
        dynamicArray.pop();  // removes 300

        // Length
        uint256 len = dynamicArray.length;  // 2

        // Delete resets to default value but does NOT shrink the array
        delete dynamicArray[0];  // sets index 0 to 0, length still 2

        // Prevent unused variable warning
        len;
    }

    function memoryArrays() external pure returns (uint256[] memory) {
        // Memory arrays must have fixed size at creation
        uint256[] memory result = new uint256[](3);
        result[0] = 10;
        result[1] = 20;
        result[2] = 30;
        // result.push(40);  // COMPILE ERROR — no push on memory arrays
        return result;
    }

    // calldata is cheapest for external function inputs
    function sum(uint256[] calldata values) external pure returns (uint256 total) {
        for (uint256 i = 0; i < values.length;) {
            total += values[i];
            unchecked { ++i; }
        }
    }
}
```

### 3.3 Mappings

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract MappingDemo {
    // Simple mapping
    mapping(address => uint256) public balances;

    // Nested mapping
    mapping(address => mapping(address => uint256)) public allowances;

    // Mapping with struct value
    struct UserInfo {
        uint256 balance;
        uint256 lastDeposit;
        bool isActive;
    }
    mapping(address => UserInfo) public users;

    function deposit() external payable {
        // Mappings return default value (0) for non-existent keys
        balances[msg.sender] += msg.value;

        users[msg.sender] = UserInfo({
            balance: balances[msg.sender],
            lastDeposit: block.timestamp,
            isActive: true
        });
    }

    function approve(address spender, uint256 amount) external {
        allowances[msg.sender][spender] = amount;
    }

    // IMPORTANT: You CANNOT iterate over a mapping.
    // If you need iteration, maintain a separate array of keys.
    address[] public userAddresses;

    function registerUser() external {
        if (!users[msg.sender].isActive) {
            userAddresses.push(msg.sender);
        }
        users[msg.sender].isActive = true;
    }
}
```

### 3.4 Structs and Data Location Pitfalls

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract StructLocationDemo {
    struct Player {
        uint256 score;
        uint256 level;
        bool active;
    }

    mapping(uint256 => Player) public players;

    // CORRECT: storage reference modifies the original
    function levelUp(uint256 playerId) external {
        Player storage player = players[playerId];
        player.level += 1;       // Writes directly to storage
        player.score += 100;     // Writes directly to storage
    }

    // BUG: memory copy does NOT modify storage
    function levelUpBroken(uint256 playerId) external {
        Player memory player = players[playerId];  // Creates a COPY
        player.level += 1;       // Modifies the copy only
        player.score += 100;     // Modifies the copy only
        // Changes are LOST when function returns — storage is unchanged
    }

    // CORRECT if you want to read, modify, then write back
    function levelUpExplicit(uint256 playerId) external {
        Player memory player = players[playerId];  // Copy to memory
        player.level += 1;
        player.score += 100;
        players[playerId] = player;  // Write entire struct back to storage
    }
}
```

---

## 4. Functions

### 4.1 Visibility

```
+--------------------------------------------------------------+
|                 FUNCTION VISIBILITY                           |
+--------------------------------------------------------------+
|                                                              |
|  public    - Part of ABI (callable externally)               |
|             - Also callable internally                        |
|             - Generates an automatic getter for state vars   |
|                                                              |
|  external  - Part of ABI (callable externally only)          |
|             - Cannot be called internally with `this.f()`    |
|               directly (use this.f() if needed, but costly)  |
|             - More gas-efficient for large calldata args     |
|                                                              |
|  internal  - NOT part of ABI                                 |
|             - Callable from this contract and derived ones   |
|             - Default for state variables                    |
|                                                              |
|  private   - NOT part of ABI                                 |
|             - Only callable from this contract               |
|             - NOT callable from derived contracts             |
|             - Still visible on-chain (nothing is truly       |
|               private on a public blockchain)                |
|                                                              |
+--------------------------------------------------------------+
```

### 4.2 State Mutability

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract FunctionDemo {
    uint256 public counter;

    // No mutability keyword — reads AND writes state
    function increment() external {
        counter += 1;
    }

    // view — reads state but does not modify it
    function getCounter() external view returns (uint256) {
        return counter;
    }

    // pure — neither reads nor modifies state
    function add(uint256 a, uint256 b) external pure returns (uint256) {
        return a + b;
    }

    // payable — can receive ETH with the call
    function deposit() external payable {
        counter += msg.value;
    }

    // Named return values (assigned, no explicit return needed)
    function getInfo() external view returns (uint256 value, bool isPositive) {
        value = counter;
        isPositive = counter > 0;
        // Implicit return of named variables
    }

    // Multiple return values
    function multiReturn() external pure returns (uint256, bool, address) {
        return (42, true, address(0));
    }
}
```

### 4.3 Function Selectors

Every external/public function is identified by the first 4 bytes of the keccak256 hash of its signature. This is how the EVM routes calls.

```
+--------------------------------------------------------------+
|  FUNCTION SELECTOR COMPUTATION                               |
+--------------------------------------------------------------+
|                                                              |
|  Signature:  "transfer(address,uint256)"                     |
|  Keccak256:  0xa9059cbb2ab09eb219583f4a59a5d0623ade346d...  |
|  Selector:   0xa9059cbb  (first 4 bytes)                     |
|                                                              |
|  When you call contract.transfer(to, amount):                |
|  Calldata =  0xa9059cbb                                      |
|              0000...{to padded to 32 bytes}                   |
|              0000...{amount padded to 32 bytes}               |
|                                                              |
|  The EVM checks: if calldata[0:4] == 0xa9059cbb             |
|                   then jump to transfer function              |
+--------------------------------------------------------------+
```

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract SelectorDemo {
    // You can compute selectors at compile time
    bytes4 public constant TRANSFER_SELECTOR =
        bytes4(keccak256("transfer(address,uint256)"));
    // Result: 0xa9059cbb

    // Or use the built-in selector property
    function getSelector() external pure returns (bytes4) {
        return this.getSelector.selector;
    }
}
```

---

## 5. Storage Layout and Packing

Understanding how the EVM lays out storage is essential for gas optimization.

### 5.1 Slot Rules

```
+--------------------------------------------------------------------------------+
|                         STORAGE LAYOUT RULES                                    |
+--------------------------------------------------------------------------------+
|                                                                                |
|  Rule 1: Each state variable occupies slots starting from slot 0.              |
|  Rule 2: Each slot is 32 bytes (256 bits).                                     |
|  Rule 3: Variables are packed into a slot if they fit.                          |
|  Rule 4: If a variable does not fit in the remaining slot space,               |
|          it starts a new slot.                                                  |
|  Rule 5: Structs and arrays always start a new slot.                           |
|  Rule 6: Struct members follow the same packing rules internally.              |
|                                                                                |
|  EXAMPLE — Unpacked (3 slots = 3 x 20,000 gas on cold write):                 |
|                                                                                |
|  Slot 0: [uint256 balance____________________________________________]         |
|  Slot 1: [uint8 status__|_______________255 bits wasted_____________]          |
|  Slot 2: [address owner_|_____________96 bits wasted________________]          |
|                                                                                |
|  EXAMPLE — Packed (2 slots = saves 20,000 gas):                                |
|                                                                                |
|  Slot 0: [uint256 balance____________________________________________]         |
|  Slot 1: [address owner (160)|uint8 status (8)|___88 bits padding___]          |
|                                                                                |
+--------------------------------------------------------------------------------+
```

### 5.2 Dynamic Types in Storage

```
+--------------------------------------------------------------+
|  DYNAMIC ARRAY STORAGE:                                      |
|                                                              |
|  State declaration: uint256[] public arr;  (at slot p)       |
|                                                              |
|  Slot p:          stores arr.length                          |
|  keccak256(p):    stores arr[0]                              |
|  keccak256(p)+1:  stores arr[1]                              |
|  keccak256(p)+n:  stores arr[n]                              |
+--------------------------------------------------------------+
|  MAPPING STORAGE:                                            |
|                                                              |
|  State declaration: mapping(K => V) map; (at slot p)        |
|                                                              |
|  Slot p:          UNUSED (nothing stored here)               |
|  keccak256(key . p):  stores map[key]                        |
|                                                              |
|  For nested mapping(K1 => mapping(K2 => V)):                 |
|  keccak256(key2 . keccak256(key1 . p))                       |
+--------------------------------------------------------------+
```

### 5.3 Gas Savings from Storage Packing

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// BAD: Uses 3 storage slots
contract UnpackedStorage {
    uint8 public status;     // Slot 0 — wastes 31 bytes
    uint256 public balance;  // Slot 1 — full slot (cannot pack with uint8 above)
    address public owner;    // Slot 2

    // Writing all three: ~60,000+ gas (3 cold SSTORE)
    function initialize(uint8 _status, uint256 _balance, address _owner) external {
        status = _status;
        balance = _balance;
        owner = _owner;
    }
}

// GOOD: Uses 2 storage slots
contract PackedStorage {
    uint256 public balance;  // Slot 0 — full slot
    address public owner;    // Slot 1 — 20 bytes
    uint8 public status;     // Slot 1 — 1 byte (packed with owner)

    // Writing all three: ~40,000+ gas (2 cold SSTORE)
    function initialize(uint256 _balance, address _owner, uint8 _status) external {
        balance = _balance;
        owner = _owner;
        status = _status;
    }
}

// STRUCT PACKING
contract StructPacking {
    // BAD: 3 slots per struct
    struct UserBad {
        uint8 role;        // Slot N
        uint256 balance;   // Slot N+1 (cannot fit with uint8)
        address wallet;    // Slot N+2
    }

    // GOOD: 2 slots per struct
    struct UserGood {
        uint256 balance;   // Slot N — full slot
        address wallet;    // Slot N+1 — 20 bytes
        uint8 role;        // Slot N+1 — packed with wallet (1 byte)
    }

    mapping(uint256 => UserGood) public users;
}
```

---

## 6. Control Flow

### 6.1 Conditionals and Loops

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ControlFlowDemo {
    // Standard if/else
    function classify(uint256 value) external pure returns (string memory) {
        if (value == 0) {
            return "zero";
        } else if (value < 100) {
            return "small";
        } else {
            return "large";
        }
    }

    // Ternary operator
    function max(uint256 a, uint256 b) external pure returns (uint256) {
        return a > b ? a : b;
    }

    // For loop with gas-efficient counter
    function sumArray(uint256[] calldata values) external pure returns (uint256 total) {
        uint256 length = values.length;  // Cache length to avoid repeated CALLDATALOAD
        for (uint256 i = 0; i < length;) {
            total += values[i];
            unchecked { ++i; }  // Pre-increment in unchecked — saves ~60 gas/iteration
        }
    }

    // While loop
    function findFirstNonZero(uint256[] calldata arr) external pure returns (uint256 index) {
        uint256 i = 0;
        while (i < arr.length && arr[i] == 0) {
            unchecked { ++i; }
        }
        return i;
    }
}
```

### 6.2 Require, Revert, and Assert

```
+--------------------------------------------------------------+
|  VALIDATION FUNCTIONS — When to use which                    |
+--------------------------------------------------------------+
|                                                              |
|  require(condition, "message")                               |
|    - Validate inputs and preconditions                       |
|    - Reverts with Error(string)                              |
|    - Refunds remaining gas                                   |
|    - Use for: input validation, access control               |
|                                                              |
|  revert("message")  /  revert CustomError()                  |
|    - Unconditional revert                                    |
|    - Use for: complex conditional logic                      |
|    - Custom errors save gas                                  |
|                                                              |
|  assert(condition)                                           |
|    - Check invariants that should NEVER be false             |
|    - Reverts with Panic(uint256) error code                  |
|    - Use for: internal logic errors, post-conditions         |
|    - If assert fails, you have a BUG                         |
|                                                              |
+--------------------------------------------------------------+
```

### 6.3 Custom Errors vs String Errors (Gas Comparison)

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ErrorDemo {
    // Custom error — stores only 4-byte selector + parameters
    error Unauthorized(address caller, address required);
    error InsufficientBalance(uint256 available, uint256 required);
    error ZeroAddress();

    address public owner;
    mapping(address => uint256) public balances;

    constructor() {
        owner = msg.sender;
    }

    // STRING ERROR: require with string message
    // Gas cost: ~2,500+ gas for the string encoding
    // Stores: Error(string) = 0x08c379a0 + ABI-encoded string
    function withdrawString(uint256 amount) external {
        require(msg.sender == owner, "Unauthorized: caller is not the owner");
        require(balances[msg.sender] >= amount, "Insufficient balance for withdrawal");
        balances[msg.sender] -= amount;
    }

    // CUSTOM ERROR: revert with custom error
    // Gas cost: ~100-200 gas for the error encoding
    // Stores: Just the 4-byte selector + packed parameters
    function withdrawCustom(uint256 amount) external {
        if (msg.sender != owner) {
            revert Unauthorized(msg.sender, owner);
        }
        if (balances[msg.sender] < amount) {
            revert InsufficientBalance(balances[msg.sender], amount);
        }
        balances[msg.sender] -= amount;
    }
}
```

```
+--------------------------------------------------------------+
|  GAS COMPARISON: String vs Custom Error                      |
+--------------------------------------------------------------+
|                                                              |
|  String error "Unauthorized: caller is not the owner"        |
|    Deployment:  More bytecode (~40 bytes for the string)     |
|    Revert data: 0x08c379a0 + offset + length + string bytes  |
|    Encoding:    ~2,500 gas                                   |
|                                                              |
|  Custom error Unauthorized(address, address)                 |
|    Deployment:  Less bytecode (~4 bytes selector)            |
|    Revert data: 0x... (4 bytes) + 2 * 32 bytes params       |
|    Encoding:    ~100-200 gas                                 |
|                                                              |
|  SAVINGS: Custom errors save gas on BOTH deployment          |
|           AND on every revert. Use them everywhere.          |
+--------------------------------------------------------------+
```

---

## 7. Events and Logs

Events are the cheapest way to store data that does not need to be read by on-chain contracts. They are stored in transaction logs (not in contract storage) and are accessible off-chain via node RPC.

### 7.1 Event Declaration and Emission

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract EventDemo {
    // Up to 3 indexed parameters (stored as topics for efficient filtering)
    // Non-indexed parameters are ABI-encoded in the data field
    event Transfer(
        address indexed from,
        address indexed to,
        uint256 amount          // Not indexed — stored in data
    );

    event Approval(
        address indexed owner,
        address indexed spender,
        uint256 value
    );

    // Anonymous event — no topic[0] signature hash, allows 4 indexed params
    event Debug(uint256 indexed value) anonymous;

    mapping(address => uint256) public balances;

    function transfer(address to, uint256 amount) external {
        require(balances[msg.sender] >= amount, "Insufficient balance");
        balances[msg.sender] -= amount;
        balances[to] += amount;

        // Emit writes to the transaction log
        emit Transfer(msg.sender, to, amount);
    }
}
```

### 7.2 Log Costs vs Storage Costs

```
+--------------------------------------------------------------+
|  COST COMPARISON: Events vs Storage                          |
+--------------------------------------------------------------+
|                                                              |
|  EVENT (LOG):                                                |
|    Base cost:           375 gas                              |
|    Per topic:           375 gas                              |
|    Per byte of data:      8 gas                              |
|    Total for Transfer:  ~1,500 gas                           |
|                                                              |
|  STORAGE (SSTORE):                                           |
|    Cold write (0 -> non-zero):   20,000 gas                  |
|    Warm write (non-zero change):  5,000 gas                  |
|    Cold read (SLOAD):             2,100 gas                  |
|                                                              |
|  CONCLUSION: Events are 10-100x cheaper than storage.        |
|  Use events for historical data, audit trails, and anything  |
|  that does not need to be read by other contracts.           |
+--------------------------------------------------------------+
```

### 7.3 Indexed Parameters and Topics

```
+--------------------------------------------------------------+
|  EVENT LOG STRUCTURE                                         |
+--------------------------------------------------------------+
|                                                              |
|  topics[0] = keccak256("Transfer(address,address,uint256)")  |
|  topics[1] = from address (indexed)                          |
|  topics[2] = to address (indexed)                            |
|  data       = ABI-encoded amount (not indexed)               |
|                                                              |
|  Indexing rules:                                             |
|  - Value types (address, uint, bool): stored directly        |
|  - Reference types (string, bytes, arrays): keccak256 hash   |
|    stored as topic (original value lost — use data instead)  |
|  - Maximum 3 indexed params (4 for anonymous events)         |
|  - topic[0] is always the event signature hash               |
|    (unless the event is anonymous)                           |
+--------------------------------------------------------------+
```

---

## 8. Inheritance and Interfaces

### 8.1 Single and Multiple Inheritance

Solidity supports multiple inheritance with **C3 linearization** to resolve diamond inheritance conflicts.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// Base contract
contract Ownable {
    address public owner;

    error NotOwner(address caller);

    modifier onlyOwner() {
        if (msg.sender != owner) {
            revert NotOwner(msg.sender);
        }
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    // virtual — can be overridden by child contracts
    function transferOwnership(address newOwner) public virtual onlyOwner {
        owner = newOwner;
    }
}

// Another base contract
contract Pausable {
    bool public paused;

    error ContractPaused();
    error ContractNotPaused();

    event Paused(address account);
    event Unpaused(address account);

    modifier whenNotPaused() {
        if (paused) revert ContractPaused();
        _;
    }

    modifier whenPaused() {
        if (!paused) revert ContractNotPaused();
        _;
    }

    function _pause() internal virtual {
        paused = true;
        emit Paused(msg.sender);
    }

    function _unpause() internal virtual {
        paused = false;
        emit Unpaused(msg.sender);
    }
}

// Multiple inheritance — order matters for C3 linearization
// Most base-like to most derived: Ownable, Pausable, MyContract
contract MyContract is Ownable, Pausable {
    uint256 public value;

    // override — must specify all base contracts being overridden
    function transferOwnership(address newOwner) public override onlyOwner {
        require(newOwner != address(0), "Zero address");
        owner = newOwner;
    }

    function setValue(uint256 _value) external onlyOwner whenNotPaused {
        value = _value;
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }
}
```

### 8.2 C3 Linearization

```
+--------------------------------------------------------------+
|  C3 LINEARIZATION — Method Resolution Order (MRO)           |
+--------------------------------------------------------------+
|                                                              |
|  contract A { function f() virtual ... }                     |
|  contract B is A { function f() override virtual ... }       |
|  contract C is A { function f() override virtual ... }       |
|  contract D is B, C { function f() override(B, C) ... }     |
|                                                              |
|  Linearization of D:  D -> C -> B -> A                       |
|                                                              |
|  Rule: List parents right-to-left, most base-like first.    |
|  "is B, C" means C is checked before B.                     |
|                                                              |
|  super.f() in D calls C.f()                                 |
|  super.f() in C calls B.f()                                 |
|  super.f() in B calls A.f()                                 |
+--------------------------------------------------------------+
```

### 8.3 Abstract Contracts and Interfaces

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// Abstract contract — cannot be deployed, has unimplemented functions
abstract contract ERC20Base {
    function name() public view virtual returns (string memory);
    function symbol() public view virtual returns (string memory);
    function decimals() public view virtual returns (uint8) {
        return 18;  // Default implementation — can be overridden
    }
}

// Interface — pure contract specification
// No state variables, no constructor, no function bodies
// All functions are implicitly external and virtual
interface IERC20 {
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    function totalSupply() external view returns (uint256);
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
    function allowance(address owner, address spender) external view returns (uint256);
    function approve(address spender, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

// Concrete implementation
contract MyToken is ERC20Base, IERC20 {
    mapping(address => uint256) private _balances;
    mapping(address => mapping(address => uint256)) private _allowances;
    uint256 private _totalSupply;

    constructor(uint256 initialSupply) {
        _totalSupply = initialSupply;
        _balances[msg.sender] = initialSupply;
        emit Transfer(address(0), msg.sender, initialSupply);
    }

    function name() public pure override returns (string memory) {
        return "MyToken";
    }

    function symbol() public pure override returns (string memory) {
        return "MTK";
    }

    function totalSupply() external view override returns (uint256) {
        return _totalSupply;
    }

    function balanceOf(address account) external view override returns (uint256) {
        return _balances[account];
    }

    function transfer(address to, uint256 amount) external override returns (bool) {
        _transfer(msg.sender, to, amount);
        return true;
    }

    function allowance(address _owner, address spender) external view override returns (uint256) {
        return _allowances[_owner][spender];
    }

    function approve(address spender, uint256 amount) external override returns (bool) {
        _allowances[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external override returns (bool) {
        uint256 currentAllowance = _allowances[from][msg.sender];
        require(currentAllowance >= amount, "Insufficient allowance");
        _allowances[from][msg.sender] = currentAllowance - amount;
        _transfer(from, to, amount);
        return true;
    }

    function _transfer(address from, address to, uint256 amount) internal {
        require(from != address(0), "Transfer from zero");
        require(to != address(0), "Transfer to zero");
        require(_balances[from] >= amount, "Insufficient balance");
        _balances[from] -= amount;
        _balances[to] += amount;
        emit Transfer(from, to, amount);
    }
}
```

---

## 9. Special Functions

### 9.1 Constructor

The constructor runs once during contract deployment. It is not stored as part of the deployed bytecode.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ConstructorDemo {
    address public immutable owner;
    uint256 public immutable createdAt;
    string public name;

    // Constructor — runs once at deployment
    // immutable variables MUST be set here
    constructor(string memory _name) {
        owner = msg.sender;
        createdAt = block.timestamp;
        name = _name;
    }
}

// Constructor with inheritance
contract Base {
    uint256 public baseValue;
    constructor(uint256 _val) {
        baseValue = _val;
    }
}

contract Child is Base {
    // Pass arguments to parent constructor
    constructor(uint256 _val) Base(_val * 2) {
        // Child-specific initialization
    }
}
```

### 9.2 receive() and fallback()

```
+--------------------------------------------------------------+
|  RECEIVE AND FALLBACK — ETH Receiving Logic                  |
+--------------------------------------------------------------+
|                                                              |
|  Transaction arrives at contract                              |
|        |                                                     |
|        v                                                     |
|  Is msg.data empty?                                          |
|   /          \                                               |
|  YES          NO                                             |
|   |            |                                             |
|   v            v                                             |
|  receive()   Does function selector match?                   |
|  exists?      /            \                                 |
|  /    \      YES            NO                               |
| YES   NO      |             |                                |
|  |     |      v             v                                |
|  v     |   Execute        fallback()                         |
| Run    |   matched        exists?                            |
| receive|   function       /     \                            |
|        v                YES      NO                          |
|     fallback()           |        |                          |
|     exists?              v        v                          |
|     /     \            Run      REVERT                       |
|   YES      NO         fallback                               |
|    |        |                                                |
|    v        v                                                |
|  Run      REVERT                                             |
|  fallback                                                    |
+--------------------------------------------------------------+
```

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract EtherReceiver {
    event Received(address sender, uint256 amount);
    event FallbackCalled(address sender, uint256 amount, bytes data);

    // receive() — called when msg.data is empty and ETH is sent
    // Must be external payable, cannot have arguments or return values
    receive() external payable {
        emit Received(msg.sender, msg.value);
    }

    // fallback() — called when no function matches or msg.data is non-empty
    // Can optionally be payable to accept ETH with unknown calldata
    fallback(bytes calldata input) external payable returns (bytes memory) {
        emit FallbackCalled(msg.sender, msg.value, input);
        return "";
    }

    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }
}
```

### 9.3 Comparison of Special Functions

```
+--------------------------------------------------------------+
|  SPECIAL FUNCTION COMPARISON                                 |
+--------------------------------------------------------------+
|  Function      | When Called           | Can Receive ETH?    |
|  --------------|----------------------|---------------------|
|  constructor() | Deployment only       | Yes (if payable)    |
|  receive()     | Empty calldata + ETH  | Yes (always payable)|
|  fallback()    | No match / non-empty  | Only if payable     |
|                | calldata              |                     |
+--------------------------------------------------------------+
|                                                              |
|  IMPORTANT NOTES:                                            |
|  - A contract without receive() or payable fallback()        |
|    CANNOT receive plain ETH transfers.                       |
|  - It CAN still receive ETH via selfdestruct() from another |
|    contract or as coinbase reward (block.coinbase).          |
|  - receive() has 2300 gas limit when called via .transfer()  |
|    or .send() — avoid state changes in receive().            |
+--------------------------------------------------------------+
```

---

## 10. Error Handling

### 10.1 try/catch for External Calls

The `try/catch` mechanism only works with **external function calls** and **contract creation**.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IExternalContract {
    function riskyOperation(uint256 value) external returns (uint256);
}

contract ErrorHandlingDemo {
    event OperationSucceeded(uint256 result);
    event OperationFailed(string reason);
    event OperationPanicked(uint256 errorCode);
    event OperationFailedLowLevel(bytes data);

    function safeCall(
        address target,
        uint256 value
    ) external returns (bool success) {
        try IExternalContract(target).riskyOperation(value) returns (uint256 result) {
            // Success path
            emit OperationSucceeded(result);
            return true;
        } catch Error(string memory reason) {
            // Catches require(false, "reason") and revert("reason")
            emit OperationFailed(reason);
            return false;
        } catch Panic(uint256 errorCode) {
            // Catches assert failures, overflow, division by zero
            // Error codes: 0x01=assert, 0x11=overflow, 0x12=div-by-zero
            //              0x21=invalid enum, 0x22=bad storage encoding
            //              0x31=pop on empty, 0x32=out-of-bounds
            //              0x41=too much memory, 0x51=zero-initialized fn ptr
            emit OperationPanicked(errorCode);
            return false;
        } catch (bytes memory lowLevelData) {
            // Catches custom errors and anything else
            emit OperationFailedLowLevel(lowLevelData);
            return false;
        }
    }
}
```

### 10.2 Panic Error Codes

```
+--------------------------------------------------------------+
|  PANIC ERROR CODES                                           |
+--------------------------------------------------------------+
|  Code   | Cause                                              |
|  -------|---------------------------------------------------|
|  0x00   | Generic / compiler-inserted panic                  |
|  0x01   | assert(false) — invariant violation                |
|  0x11   | Arithmetic overflow/underflow                      |
|  0x12   | Division or modulo by zero                         |
|  0x21   | Converting invalid value to enum                   |
|  0x22   | Incorrectly encoded storage byte array             |
|  0x31   | .pop() on an empty array                           |
|  0x32   | Array/bytes index out of bounds                    |
|  0x41   | Allocating too much memory                         |
|  0x51   | Calling zero-initialized internal function pointer |
+--------------------------------------------------------------+
```

### 10.3 ABI Encoding of Revert Data

```
+--------------------------------------------------------------+
|  REVERT DATA ENCODING                                        |
+--------------------------------------------------------------+
|                                                              |
|  Error(string):                                              |
|  0x08c379a0                              (4-byte selector)   |
|  + ABI-encoded string                                        |
|                                                              |
|  Panic(uint256):                                             |
|  0x4e487b71                              (4-byte selector)   |
|  + ABI-encoded uint256 error code                            |
|                                                              |
|  Custom error Unauthorized(address):                         |
|  0x8e4a23d6                              (4-byte selector)   |
|  + ABI-encoded address parameter                             |
|                                                              |
|  The 4-byte selector is the first 4 bytes of:               |
|  keccak256("Error(string)")        = 0x08c379a0             |
|  keccak256("Panic(uint256)")       = 0x4e487b71             |
|  keccak256("Unauthorized(address)")= 0x8e4a23d6             |
+--------------------------------------------------------------+
```

---

## 11. Worked Problems

These are common Solidity bugs that appear in real audits and interviews. Each demonstrates a fundamental misunderstanding of how Solidity works.

### Problem 1: The Reentrancy Trap

**Bug**: Updating state after an external call allows the called contract to re-enter and drain funds.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// VULNERABLE — DO NOT USE
contract VulnerableVault {
    mapping(address => uint256) public balances;

    function deposit() external payable {
        balances[msg.sender] += msg.value;
    }

    function withdraw() external {
        uint256 amount = balances[msg.sender];
        require(amount > 0, "No balance");

        // BUG: External call BEFORE state update
        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Transfer failed");

        // This runs AFTER the external call
        // If msg.sender is a contract with a receive() that calls withdraw() again,
        // balances[msg.sender] is still the original amount — drained repeatedly
        balances[msg.sender] = 0;
    }
}

// FIXED — Checks-Effects-Interactions pattern
contract SafeVault {
    mapping(address => uint256) public balances;

    function deposit() external payable {
        balances[msg.sender] += msg.value;
    }

    function withdraw() external {
        uint256 amount = balances[msg.sender];
        require(amount > 0, "No balance");

        // EFFECT: Update state BEFORE external call
        balances[msg.sender] = 0;

        // INTERACTION: External call AFTER state update
        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Transfer failed");
    }
}
```

**Explanation**: The Checks-Effects-Interactions (CEI) pattern requires: (1) check preconditions, (2) update all state, (3) then make external calls. If the attacker re-enters, the state already reflects the withdrawal and the second call to `withdraw()` sees a zero balance.

### Problem 2: Wrong Visibility

**Bug**: A function meant to be internal is accidentally left as `public`, allowing anyone to call it.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// VULNERABLE
contract BrokenMint {
    mapping(address => uint256) public balances;
    uint256 public totalSupply;
    address public owner;

    constructor() {
        owner = msg.sender;
    }

    // BUG: _mint should be internal but is public
    // Anyone can call this and mint tokens to themselves
    function _mint(address to, uint256 amount) public {
        balances[to] += amount;
        totalSupply += amount;
    }

    function adminMint(address to, uint256 amount) external {
        require(msg.sender == owner, "Not owner");
        _mint(to, amount);
    }
}

// FIXED
contract FixedMint {
    mapping(address => uint256) public balances;
    uint256 public totalSupply;
    address public owner;

    constructor() {
        owner = msg.sender;
    }

    // FIXED: internal visibility — only callable from this contract and children
    function _mint(address to, uint256 amount) internal {
        balances[to] += amount;
        totalSupply += amount;
    }

    function adminMint(address to, uint256 amount) external {
        require(msg.sender == owner, "Not owner");
        _mint(to, amount);
    }
}
```

**Explanation**: The underscore prefix `_mint` is a naming convention suggesting internal/private use, but Solidity does not enforce this. If you forget the `internal` keyword, the default visibility for functions is `public`, making the function callable by anyone.

### Problem 3: Storage vs Memory Confusion

**Bug**: Reading a struct into `memory` instead of getting a `storage` reference, then modifying the copy without writing it back.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract StorageVsMemory {
    struct Proposal {
        uint256 votes;
        bool executed;
        string description;
    }

    Proposal[] public proposals;

    function createProposal(string calldata desc) external {
        proposals.push(Proposal({
            votes: 0,
            executed: false,
            description: desc
        }));
    }

    // BUG: memory copy — votes are never actually updated in storage
    function voteBroken(uint256 proposalId) external {
        Proposal memory proposal = proposals[proposalId];  // COPY
        proposal.votes += 1;  // Modifies the copy
        // The storage array is unchanged — vote is lost
    }

    // FIXED: storage reference — directly modifies the array element
    function voteFixed(uint256 proposalId) external {
        Proposal storage proposal = proposals[proposalId];  // REFERENCE
        proposal.votes += 1;  // Modifies storage directly
    }
}
```

**Explanation**: `Proposal memory proposal = proposals[proposalId]` copies the entire struct from storage to memory. Modifications to the memory copy do not affect storage. Using `Proposal storage proposal` creates a pointer to the original storage location. This is the single most common bug for Solidity beginners.

### Problem 4: Unchecked Return Value

**Bug**: Ignoring the return value of a low-level `.call()`.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract UncheckedReturn {
    // BUG: not checking success — if transfer fails, execution continues
    function sendEtherBroken(address payable to, uint256 amount) external {
        to.call{value: amount}("");
        // If call fails, the function still succeeds
        // The ETH stays in this contract but the caller thinks it was sent
    }

    // FIXED: always check the return value
    function sendEtherFixed(address payable to, uint256 amount) external {
        (bool success, ) = to.call{value: amount}("");
        require(success, "ETH transfer failed");
    }
}
```

**Explanation**: Low-level `.call()` returns a boolean success flag. Unlike `.transfer()`, it does not automatically revert on failure. Always check the return value.

### Problem 5: Incorrect Loop with Deletion

**Bug**: Deleting array elements in a loop with incorrect index management.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ArrayDeletion {
    uint256[] public values;

    // BUG: After removing an element, the array shrinks
    // but the loop counter still increments — elements are skipped
    function removeZerosBroken() external {
        for (uint256 i = 0; i < values.length; i++) {
            if (values[i] == 0) {
                // Swap with last element and pop
                values[i] = values[values.length - 1];
                values.pop();
                // BUG: The swapped element at index i is never checked
                // because i increments on the next iteration
            }
        }
    }

    // FIXED: Do not increment i when an element is removed
    function removeZerosFixed() external {
        uint256 i = 0;
        while (i < values.length) {
            if (values[i] == 0) {
                values[i] = values[values.length - 1];
                values.pop();
                // Do NOT increment i — check the swapped element
            } else {
                unchecked { ++i; }
            }
        }
    }
}
```

**Explanation**: When you swap-and-pop to remove an array element, the element that was at the end is now at position `i`. If you increment `i`, you skip checking that element. The fix is to only increment when no deletion occurs.

---

## Appendix: Solidity Quick Reference

### Value Types

```
+--------------------------------------------------------------+
|  TYPE            | SIZE     | DEFAULT VALUE                  |
|  ----------------|----------|-------------------------------|
|  bool            | 1 byte   | false                         |
|  uint8           | 1 byte   | 0                             |
|  uint16          | 2 bytes  | 0                             |
|  uint32          | 4 bytes  | 0                             |
|  uint64          | 8 bytes  | 0                             |
|  uint128         | 16 bytes | 0                             |
|  uint256 (uint)  | 32 bytes | 0                             |
|  int8            | 1 byte   | 0                             |
|  int256 (int)    | 32 bytes | 0                             |
|  address         | 20 bytes | 0x0000...0000 (zero address)  |
|  address payable | 20 bytes | 0x0000...0000 (zero address)  |
|  bytes1          | 1 byte   | 0x00                          |
|  bytes32         | 32 bytes | 0x0000...0000                 |
|  enum            | 1 byte*  | First member (index 0)        |
+--------------------------------------------------------------+
|  * Enums use uint8 internally (max 256 members)              |
+--------------------------------------------------------------+
```

### Reference Types

```
+--------------------------------------------------------------+
|  TYPE              | DEFAULT VALUE     | DATA LOCATIONS      |
|  ------------------|-------------------|---------------------|
|  bytes             | empty (length 0)  | storage/memory/cd   |
|  string            | empty ("")        | storage/memory/cd   |
|  T[]               | empty (length 0)  | storage/memory/cd   |
|  T[N]              | N default values  | storage/memory/cd   |
|  mapping(K => V)   | all keys -> default| storage only       |
|  struct            | all fields default| storage/memory/cd   |
+--------------------------------------------------------------+
|  cd = calldata (read-only, external function params only)    |
+--------------------------------------------------------------+
```

### Gas Costs Reference

```
+--------------------------------------------------------------+
|  OPERATION                          | GAS COST               |
|  -----------------------------------|------------------------|
|  SSTORE (0 -> non-zero, cold)       | 22,100                 |
|  SSTORE (non-zero -> non-zero)      |  5,000                 |
|  SSTORE (non-zero -> 0, refund)     |  5,000 - 4,800 refund  |
|  SLOAD (cold)                        |  2,100                 |
|  SLOAD (warm)                        |    100                 |
|  MSTORE / MLOAD                      |      3                 |
|  CALLDATALOAD                        |      3                 |
|  LOG0 (base)                         |    375                 |
|  LOG per topic                       |    375                 |
|  LOG per byte                        |      8                 |
|  CALL (cold address)                 |  2,600                 |
|  CALL (warm address)                 |    100                 |
|  CREATE                              | 32,000                 |
|  Transaction base cost               | 21,000                 |
|  Calldata zero byte                  |      4                 |
|  Calldata non-zero byte              |     16                 |
+--------------------------------------------------------------+
```

### State Mutability Summary

```
+--------------------------------------------------------------+
|  KEYWORD   | READS STATE | WRITES STATE | RECEIVES ETH      |
|  ----------|-------------|--------------|-------------------|
|  (default) | Yes         | Yes          | No                |
|  view      | Yes         | No           | No                |
|  pure      | No          | No           | No                |
|  payable   | Yes         | Yes          | Yes               |
+--------------------------------------------------------------+
```

### Visibility Summary

```
+--------------------------------------------------------------+
|  VISIBILITY | ABI  | External | Internal | Derived          |
|  -----------|------|----------|----------|------------------|
|  public     | Yes  | Yes      | Yes      | Yes              |
|  external   | Yes  | Yes      | No*      | No*              |
|  internal   | No   | No       | Yes      | Yes              |
|  private    | No   | No       | Yes      | No               |
+--------------------------------------------------------------+
|  * external functions can be called via this.func() but      |
|    this costs extra gas due to the external call mechanism.   |
+--------------------------------------------------------------+
```

### Global Variables

```
+--------------------------------------------------------------+
|  VARIABLE                | TYPE      | DESCRIPTION           |
|  ------------------------|-----------|------------------------|
|  msg.sender              | address   | Caller of the function |
|  msg.value               | uint256   | ETH sent (in wei)      |
|  msg.data                | bytes     | Full calldata          |
|  msg.sig                 | bytes4    | Function selector      |
|  block.timestamp         | uint256   | Current block timestamp|
|  block.number            | uint256   | Current block number   |
|  block.prevrandao        | uint256   | Previous RANDAO value  |
|  block.chainid           | uint256   | Chain ID               |
|  block.basefee           | uint256   | Current base fee       |
|  block.gaslimit          | uint256   | Block gas limit        |
|  block.coinbase          | address   | Block miner/proposer   |
|  tx.origin               | address   | Original sender (EOA)  |
|  tx.gasprice             | uint256   | Gas price of tx        |
|  gasleft()               | uint256   | Remaining gas          |
+--------------------------------------------------------------+
```
