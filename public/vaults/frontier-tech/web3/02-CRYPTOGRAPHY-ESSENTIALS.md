# Chapter 2: Cryptography Essentials

## Introduction

Every wallet address, every transaction signature, every Merkle proof, and every zero-knowledge rollup is built on cryptographic primitives. You do not need to implement these algorithms from scratch, but you must understand exactly how they work and — critically — how they can be misused. A single misunderstanding about hash collision domains or signature malleability can create a vulnerability worth millions.

This chapter covers the cryptographic building blocks that secure the entire Web3 ecosystem: hash functions, elliptic curve cryptography, digital signatures, Merkle proofs, key management, and the conceptual foundations of zero-knowledge proofs.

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
      max-width: 1260px;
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
    svg { display: block; width: 100%; min-width: 1260px; }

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
      <svg viewBox="0 0 1260 432" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-cryptography-essentials-0-0-title 02-cryptography-essentials-0-0-desc">
        <title id="02-cryptography-essentials-0-0-title">Introduction</title>
        <desc id="02-cryptography-essentials-0-0-desc">Architecture diagram for Introduction illustrating relationships across HASH FUNCTIONS SHA-256 (Bitcoin), Keccak-256 (Ethereum), BLAKE2b, Poseidon &amp; Pedersen (ZK), ASYMMETRIC CRYPTO secp256k1, ed25519, BN254 Private Key </desc>
        <defs>
          <pattern id="02-cryptography-essentials-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-cryptography-essentials-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-cryptography-essentials-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-cryptography-essentials-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-cryptography-essentials-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-cryptography-essentials-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="1116" height="316" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="124" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="146" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CRYPTOGRAPHY IN WEB3</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: HASH FUNCTIONS, ASYMMETRIC CRYPTO, DIGITAL SIGNATURES">
          <rect class="dd-mask" x="88" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="76" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="114" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="204" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HASH FUNCTIONS</text>
          <text class="dd-txt-muted" x="204" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SHA-256 (Bitcoin), Keccak-256</text>
          <text class="dd-txt-muted" x="204" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Ethereum), BLAKE2b, Poseidon &amp; Pede…</text>
          <text class="dd-wm-accent" x="312" y="154" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="372" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="76" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ASYMMETRIC CRYPTO</text>
          <text class="dd-txt-muted" x="488" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">secp256k1, ed25519, BN254 · Private</text>
          <text class="dd-txt-muted" x="488" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Key -&gt; Public Key -&gt; Address</text>
          <rect class="dd-mask" x="656" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="76" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="772" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DIGITAL SIGNATURES</text>
          <text class="dd-txt-muted" x="772" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ECDSA (Ethereum), EdDSA (Solana), BLS</text>
          <text class="dd-txt-muted" x="772" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(aggregation), Schnorr, EIP-712</text>
          <rect class="dd-mask" x="940" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="940" y="76" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="948" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="962" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1056" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MERKLE STRUCTURES</text>
          <text class="dd-txt-muted" x="1056" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Binary Merkle Trees, Merkle Patricia</text>
          <text class="dd-txt-muted" x="1056" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Tries (ETH), Verkle Trees, Inclusion…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: KEY MANAGEMENT, ZERO-KNOWLEDGE PROOFS">
          <rect class="dd-mask" x="392" y="264" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="392" y="264" width="204" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="400" y="270" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="418" y="279" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="494" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">KEY MANAGEMENT</text>
          <text class="dd-txt-muted" x="494" y="321" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">BIP-39 Mnemonics, BIP-32/44 HD</text>
          <text class="dd-txt-muted" x="494" y="334" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Wallets, Hardware Wallets, MPC</text>
          <rect class="dd-mask" x="648" y="264" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="648" y="264" width="216" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="656" y="270" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="670" y="279" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="756" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZERO-KNOWLEDGE PROOFS</text>
          <text class="dd-txt-muted" x="756" y="321" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SNARKs (Groth16, PLONK), STARKs,</text>
          <text class="dd-txt-muted" x="756" y="334" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Bulletproofs, KZG Commitments</text>
        </g>
        <line class="dd-rule" x1="40" y1="380" x2="1220" y2="380" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="396" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="408" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="408" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="408" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

## 1. Hash Functions

### 1.1 Properties of Cryptographic Hash Functions

A cryptographic hash function `H(x)` maps arbitrary-length input to fixed-length output with these properties:

```
1. DETERMINISTIC:       Same input always produces same output
2. FAST:                Computing H(x) is efficient
3. PREIMAGE RESISTANT:  Given H(x), cannot find x
4. SECOND PREIMAGE:     Given x, cannot find y != x where H(x) = H(y)
5. COLLISION RESISTANT: Cannot find any x, y where H(x) = H(y)
6. AVALANCHE EFFECT:    Changing 1 bit of input changes ~50% of output bits
```

### 1.2 Keccak-256 (Ethereum's Hash Function)

Ethereum uses Keccak-256 (the original SHA-3 submission, slightly different from NIST's final SHA-3 standard). It appears everywhere in Ethereum:

```
Where Keccak-256 is used in Ethereum:

1. Address derivation:    address = keccak256(publicKey)[12:32]
2. Function selectors:    selector = keccak256("transfer(address,uint256)")[0:4]
3. Storage slots:         slot = keccak256(key . mappingSlot)
4. Event topic[0]:        topic = keccak256("Transfer(address,address,uint256)")
5. CREATE2 address:       addr = keccak256(0xff . deployer . salt . initCodeHash)
6. Block hashing:         blockHash = keccak256(rlp(blockHeader))
7. Transaction hashing:   txHash = keccak256(rlp(transaction))
```

```javascript
// Computing keccak256 with ethers.js
const { keccak256, toUtf8Bytes, AbiCoder } = require('ethers');

// Hash a string
const hash = keccak256(toUtf8Bytes('Hello, Web3!'));
console.log(hash);
// 0x5c8b7be8b59e0bce...

// Compute a function selector
const signature = 'transfer(address,uint256)';
const selector = keccak256(toUtf8Bytes(signature)).slice(0, 10);
console.log(selector);
// 0xa9059cbb

// Compute a storage slot for mapping(address => uint256) at slot 1
const coder = new AbiCoder();
const key = '0x1234567890AbCdEf1234567890AbCdEf12345678';
const slot = keccak256(coder.encode(['address', 'uint256'], [key, 1]));
console.log('Storage slot:', slot);
```

### 1.3 SHA-256 (Bitcoin's Hash Function)

Bitcoin uses SHA-256 (double SHA-256 for block hashing: `SHA256(SHA256(block_header))`). It is also used in Bitcoin's address derivation chain: `RIPEMD160(SHA256(publicKey))`.

### 1.4 ZK-Friendly Hash Functions

Traditional hash functions like SHA-256 and Keccak-256 are expensive to compute inside zero-knowledge circuits. Special "ZK-friendly" hash functions are designed for efficient circuit representation:

| Hash Function | Used In                   | ZK Circuit Cost                  |
| ------------- | ------------------------- | -------------------------------- |
| Poseidon      | zkSync, StarkNet circuits | Very low (~300 constraints)      |
| Pedersen      | ZCash, older ZK systems   | Low (~1000 constraints)          |
| Rescue        | Academic research         | Low                              |
| SHA-256       | Compatibility when needed | Very high (~30,000 constraints)  |
| Keccak-256    | Compatibility when needed | Very high (~150,000 constraints) |

---

## 2. Elliptic Curve Cryptography (ECC)

### 2.1 The Core Idea

An elliptic curve is defined by an equation like `y² = x³ + ax + b` over a finite field. We define a "point addition" operation on this curve that has a special property: given points `P` and `Q`, computing `P + Q` is easy, but given `P` and `R = kP` (scalar multiplication), finding `k` is computationally infeasible. This is the **Elliptic Curve Discrete Logarithm Problem (ECDLP)**.

```
Elliptic Curve Point Addition (simplified):

    |        *P
    |       / |
    |      /  |
    |     /   |
    |    * Q  |
    |   /     |
    |  /      |
    | *-------+---- Line through P and Q intersects curve at R'
    |         |     Reflect R' over x-axis to get R = P + Q
    |    * R  |
    |         |
    +---------+----------

Scalar Multiplication: kP = P + P + P + ... (k times)
  - Forward: Given k and P, computing kP is fast (O(log k) via double-and-add)
  - Reverse: Given P and kP, finding k is infeasible (no known efficient algorithm)
```

### 2.2 secp256k1: The Ethereum Curve

Both Bitcoin and Ethereum use the `secp256k1` curve:

```
secp256k1 parameters:

Equation:  y² = x³ + 7 (mod p)

p = 0xFFFFFFFF FFFFFFFF FFFFFFFF FFFFFFFF
    FFFFFFFF FFFFFFFF FFFFFFFE FFFFFC2F
  = 2²⁵⁶ - 2³² - 977  (a 256-bit prime)

Order n = 0xFFFFFFFF FFFFFFFF FFFFFFFF FFFFFFFE
          BAAEDCE6 AF48A03B BFD25E8C D0364141

Generator point G = (
  0x79BE667E F9DCBBAC 55A06295 CE870B07 029BFCDB 2DCE28D9 59F2815B 16F81798,
  0x483ADA77 26A3C465 5DA4FBFC 0E1108A8 FD17B448 A6855419 9C47D08F FB10D4B8
)

Private key:  256-bit integer k (1 < k < n)
Public key:   Point Q = kG (uncompressed: 64 bytes, compressed: 33 bytes)
Address:      keccak256(Q)[12:] (last 20 bytes)
```

### 2.3 Private Key to Address Derivation

```
Step-by-step Ethereum address derivation:

1. Generate private key (256 bits of randomness):
   k = 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

2. Compute public key (point on secp256k1):
   Q = k * G
   Q = (x, y)  where x and y are each 256-bit integers
   Uncompressed: 0x04 + x (32 bytes) + y (32 bytes) = 65 bytes

3. Hash the public key (exclude the 0x04 prefix):
   hash = keccak256(x || y)   // 32 bytes

4. Take the last 20 bytes:
   address = hash[12:32]
   address = 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
```

```javascript
const { Wallet } = require('ethers');

// Derive address from private key
const privateKey =
  '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
const wallet = new Wallet(privateKey);

console.log('Address:', wallet.address);
// 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266

console.log('Public Key:', wallet.signingKey.publicKey);
// 0x04 + 64 bytes (uncompressed)

// Generate a random wallet
const randomWallet = Wallet.createRandom();
console.log('New address:', randomWallet.address);
console.log('Mnemonic:', randomWallet.mnemonic.phrase);
```

---

## 3. Digital Signatures (ECDSA)

### 3.1 How ECDSA Works

ECDSA (Elliptic Curve Digital Signature Algorithm) proves that the holder of a private key authorized a message without revealing the private key itself.

```
ECDSA Signing (simplified):

Input: message m, private key k
Output: signature (r, s, v)

1. Hash the message:          z = keccak256(m)
2. Pick random nonce:         j (must be truly random and secret!)
3. Compute ephemeral point:   R = j * G
4. r = R.x mod n              (x-coordinate of R)
5. s = j⁻¹ * (z + r * k) mod n
6. v = recovery id (27 or 28, tells which of 2 possible public keys)

ECDSA Verification:

Input: message m, signature (r, s, v), claimed public key Q
Output: valid or invalid

1. Hash the message:    z = keccak256(m)
2. Compute:             u1 = z * s⁻¹ mod n
3. Compute:             u2 = r * s⁻¹ mod n
4. Compute point:       R' = u1 * G + u2 * Q
5. Check:               R'.x mod n == r ?
```

**Critical**: If the nonce `j` is reused for two different messages, the private key can be computed. This happened to the Sony PlayStation 3 signing key in 2010.

### 3.2 Ethereum Signatures in Practice

```javascript
const { Wallet, hashMessage, verifyMessage } = require('ethers');

const wallet = new Wallet(
  '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80'
);

// Sign a message
const message = 'I authorize this action';
const signature = await wallet.signMessage(message);
console.log('Signature:', signature);
// 0x + 65 bytes (r: 32 bytes, s: 32 bytes, v: 1 byte)

// Verify the signature (recover the signer's address)
const recoveredAddress = verifyMessage(message, signature);
console.log('Signer:', recoveredAddress);
// 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266

// In Solidity, this is done with ecrecover:
// address signer = ecrecover(messageHash, v, r, s);
```

### 3.3 EIP-712: Typed Structured Data

EIP-712 defines a standard for signing structured data (not just raw bytes), making signatures human-readable in wallets:

```javascript
const { Wallet } = require('ethers');

const wallet = new Wallet('0xac0974bec...');

// Define the domain separator
const domain = {
  name: 'MyDApp',
  version: '1',
  chainId: 1,
  verifyingContract: '0xCcCCccccCCCCcCCCCCCcCcCccCcCCCcCcccccccC',
};

// Define the types
const types = {
  Transfer: [
    { name: 'to', type: 'address' },
    { name: 'amount', type: 'uint256' },
    { name: 'nonce', type: 'uint256' },
  ],
};

// Sign structured data
const value = {
  to: '0x1234567890AbCdEf1234567890AbCdEf12345678',
  amount: 1000000n,
  nonce: 0n,
};

const signature = await wallet.signTypedData(domain, types, value);
console.log('EIP-712 Signature:', signature);
```

### 3.4 EIP-155: Replay Protection

Before EIP-155, a transaction signed on Ethereum mainnet could be replayed on Ethereum Classic (or any fork). EIP-155 includes the chain ID in the transaction signing hash:

```
Pre EIP-155:  sign(rlp(nonce, gasPrice, gasLimit, to, value, data))
Post EIP-155: sign(rlp(nonce, gasPrice, gasLimit, to, value, data, chainId, 0, 0))

Chain IDs:
  1    = Ethereum Mainnet
  11155111 = Sepolia Testnet
  42161 = Arbitrum One
  10    = Optimism
  137   = Polygon
  8453  = Base
```

---

## 4. BLS Signatures

### 4.1 Why Ethereum PoS Uses BLS

BLS (Boneh-Lynn-Shacham) signatures have a unique property: **aggregation**. Multiple signatures on different messages by different signers can be combined into a single signature that is verified in one operation.

```
BLS Aggregation:

Without BLS (ECDSA):
  Validator 1 signs block -> sig1 (64 bytes)
  Validator 2 signs block -> sig2 (64 bytes)
  ...
  Validator 1000 signs block -> sig1000 (64 bytes)
  Total: 1000 * 64 = 64,000 bytes
  Verification: 1000 separate verifications

With BLS:
  Validator 1 signs block -> sig1
  Validator 2 signs block -> sig2
  ...
  Validator 1000 signs block -> sig1000
  Aggregate: aggSig = sig1 + sig2 + ... + sig1000 (48 bytes!)
  Total: 48 bytes
  Verification: 1 aggregated verification

This is critical for Ethereum PoS where 300,000+ validators must attest per epoch.
```

### 4.2 BLS Uses in Web3

| Application               | Why BLS                                             |
| ------------------------- | --------------------------------------------------- |
| Ethereum PoS attestations | Aggregate 300K+ validator votes into compact proofs |
| Threshold signatures      | M-of-N signing without revealing individual keys    |
| Cross-chain bridges       | Compact multi-validator proofs                      |
| Account abstraction       | Aggregate multiple UserOps into one verification    |

---

## 5. Merkle Proofs On-Chain

### 5.1 Airdrop Whitelists with Merkle Trees

One of the most common on-chain uses of Merkle proofs: efficiently verifying that an address is in a large whitelist without storing the entire list on-chain.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";

contract MerkleAirdrop {
    bytes32 public immutable merkleRoot;
    mapping(address => bool) public hasClaimed;

    constructor(bytes32 _merkleRoot) {
        merkleRoot = _merkleRoot;
    }

    function claim(uint256 amount, bytes32[] calldata proof) external {
        require(!hasClaimed[msg.sender], "Already claimed");

        // Compute the leaf hash
        bytes32 leaf = keccak256(
            bytes.concat(keccak256(abi.encode(msg.sender, amount)))
        );

        // Verify the Merkle proof
        require(
            MerkleProof.verify(proof, merkleRoot, leaf),
            "Invalid proof"
        );

        hasClaimed[msg.sender] = true;
        // Transfer tokens to msg.sender...
    }
}
```

```javascript
// Generate Merkle tree off-chain
const { StandardMerkleTree } = require('@openzeppelin/merkle-tree');

const values = [
  ['0xAlice...', '1000000000000000000'], // 1 ETH
  ['0xBob...', '2000000000000000000'], // 2 ETH
  ['0xCharlie...', '500000000000000000'], // 0.5 ETH
];

const tree = StandardMerkleTree.of(values, ['address', 'uint256']);
console.log('Root:', tree.root);

// Get proof for Alice
for (const [i, v] of tree.entries()) {
  if (v[0] === '0xAlice...') {
    const proof = tree.getProof(i);
    console.log('Proof for Alice:', proof);
  }
}
```

### 5.2 Gas Costs: Merkle Proof vs Direct Storage

```
Storing 10,000 addresses on-chain:
  SSTORE per address: 20,000 gas
  Total: 10,000 * 20,000 = 200,000,000 gas (~$1,000+ at 30 gwei)

Merkle proof verification:
  Store 1 root: 20,000 gas (one-time)
  Verify proof: ~25,000 gas per claim (log2(10000) ≈ 14 hash operations)
  Savings: 99.99% less storage gas
```

---

## 6. Ethereum's State Data Structures

### 6.1 Merkle Patricia Trie (MPT)

Ethereum stores all account state in a **Modified Merkle Patricia Trie** — a tree that combines the properties of a Merkle tree (cryptographic verification) with a Patricia trie (efficient key-value storage with prefix compression).

```
Ethereum State Tries:

Block Header contains 3 trie roots:
+------------------------------------------+
| stateRoot:       Root of world state trie |
| transactionsRoot: Root of transaction trie|
| receiptsRoot:    Root of receipts trie    |
+------------------------------------------+

World State Trie:
  Key:   keccak256(address)
  Value: RLP(nonce, balance, storageRoot, codeHash)

Storage Trie (per contract):
  Key:   keccak256(storage_slot)
  Value: value stored at that slot

Each trie is a 16-ary tree with 4 node types:
  - Branch node:    16 children + optional value
  - Extension node: shared prefix + next node
  - Leaf node:      remaining path + value
  - Empty node:     null
```

### 6.2 Verkle Trees (Future Upgrade)

Verkle trees (Vector commitment + Merkle) use polynomial commitments instead of hashes, enabling much smaller proofs:

```
Merkle proof size:  O(k * log(n))   where k = branching factor
Verkle proof size:  O(log(n))        regardless of branching factor

Impact: Enables "stateless clients" that can verify blocks without
storing the full state trie (~1 TB savings for full nodes)
```

---

## 7. Zero-Knowledge Proofs (Conceptual)

### 7.1 What ZK Proofs Prove

A zero-knowledge proof lets a prover convince a verifier that a statement is true without revealing any information beyond the truth of the statement itself.

```
Classic example: "Where's Waldo?"

Without ZK:  "Waldo is at coordinates (x=347, y=212)"
              Reveals Waldo's exact location

With ZK:     Cut a hole in a large piece of cardboard
             Position cardboard over the page so only Waldo is visible
             Verifier sees Waldo exists on this page
             Verifier learns NOTHING about where Waldo is
```

### 7.2 Real Web3 Applications

```html preview title="2 Real Web3 Applications"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 Real Web3 Applications</title>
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
      max-width: 1260px;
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
    svg { width: 100%; min-width: 1260px; display: block; }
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
    <h1>2 Real Web3 Applications</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1260 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-cryptography-essentials-1-1-title 02-cryptography-essentials-1-1-desc">
        <title id="02-cryptography-essentials-1-1-title">2 Real Web3 Applications</title>
        <desc id="02-cryptography-essentials-1-1-desc">Architecture diagram for 7.2 Real Web3 Applications illustrating relationships across SCALING (ZK Rollups) 'I processed 10,000 txs correctly' (zkSync Era, StarkNet, Polygon zkEVM, Scroll), PRIVACY 'I have sufficient bala</desc>
        <defs>
          <pattern id="02-cryptography-essentials-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-cryptography-essentials-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-cryptography-essentials-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-cryptography-essentials-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-cryptography-essentials-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-cryptography-essentials-1-1-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="1116" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="128" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="148" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">ZERO-KNOWLEDGE PROOF…</text>
          <rect class="dd-mask" x="88" y="84" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="84" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="90" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="99" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="204" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SCALING (ZK Rollups)</text>
          <text class="dd-txt-muted" x="204" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;I processed 10,000 txs correctly&#x27; ·</text>
          <text class="dd-txt-muted" x="204" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(zkSync Era, StarkNet, Polygon zkEVM…</text>
          <text class="dd-wm-accent" x="312" y="162" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="372" y="84" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="84" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PRIVACY</text>
          <text class="dd-txt-muted" x="488" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;I have sufficient balance / set</text>
          <text class="dd-txt-muted" x="488" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">membership&#x27; without revealing identi…</text>
          <rect class="dd-mask" x="656" y="84" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="656" y="84" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="664" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="678" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="772" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">IDENTITY (ZK Credentials)</text>
          <text class="dd-txt-muted" x="772" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;I am over 18 / US citizen&#x27; without</text>
          <text class="dd-txt-muted" x="772" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">revealing DOB or passport · (Polygon…</text>
          <rect class="dd-mask" x="940" y="76" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="940" y="76" width="232" height="100" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="948" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="964" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="1056" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TRUSTLESS BRIDGES (ZK Light</text>
          <text class="dd-txt-ink" x="1056" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Clients)</text>
          <text class="dd-txt-muted" x="1056" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;This block was finalized on</text>
          <text class="dd-txt-muted" x="1056" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ethereum&#x27; · (Succinct, Polyhedra)</text>
        <line class="dd-rule" x1="40" y1="208" x2="1220" y2="208" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="224" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="236" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="236" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="275" y="236" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

### 7.3 SNARKs vs STARKs

| Property           | SNARKs                                          | STARKs                                      |
| ------------------ | ----------------------------------------------- | ------------------------------------------- |
| Full name          | Succinct Non-interactive Arguments of Knowledge | Scalable Transparent Arguments of Knowledge |
| Trusted setup      | Required (ceremony)                             | Not required (transparent)                  |
| Proof size         | ~200 bytes (very small)                         | ~50-200 KB (larger)                         |
| Verification time  | Very fast (~5ms)                                | Fast (~50ms)                                |
| Proving time       | Moderate                                        | Slower for small circuits                   |
| Quantum resistance | No (relies on elliptic curves)                  | Yes (relies on hash functions)              |
| Used by            | zkSync, Scroll, Polygon zkEVM                   | StarkNet, StarkEx                           |
| Key scheme         | Groth16, PLONK, KZG                             | FRI (Fast Reed-Solomon IOP)                 |

---

## 8. Key Management and Wallets

### 8.1 HD Wallets: BIP-32 / BIP-39 / BIP-44

**Hierarchical Deterministic (HD) wallets** derive an unlimited number of key pairs from a single seed, organized in a tree structure.

```
BIP-39: Mnemonic to Seed

1. Generate 128-256 bits of entropy
2. Compute checksum: SHA256(entropy)[0:4 bits]
3. Convert entropy + checksum to 12-24 words from a 2048-word list

Example mnemonic (12 words):
"abandon abandon abandon abandon abandon abandon
 abandon abandon abandon abandon abandon about"

4. Derive seed: PBKDF2(mnemonic, "mnemonic" + passphrase, 2048 rounds, HMAC-SHA512)
   Result: 512-bit seed
```

```
BIP-32/44: Derivation Path

Seed -> Master Key -> Child Keys (tree structure)

Standard path: m / purpose' / coin_type' / account' / change / address_index

Ethereum:      m / 44' / 60' / 0' / 0 / 0    (first address)
               m / 44' / 60' / 0' / 0 / 1    (second address)
               m / 44' / 60' / 0' / 0 / 2    (third address)

Bitcoin:       m / 44' / 0'  / 0' / 0 / 0

' means hardened derivation (uses private key, more secure)
```

```javascript
const { Mnemonic, HDNodeWallet } = require('ethers');

// Generate a new mnemonic
const mnemonic = Mnemonic.fromEntropy(
  crypto.getRandomValues(new Uint8Array(16))
);
console.log('Mnemonic:', mnemonic.phrase);

// Derive wallets from mnemonic
const hdNode = HDNodeWallet.fromMnemonic(mnemonic);

// Derive first 5 addresses (standard Ethereum path)
for (let i = 0; i < 5; i++) {
  const child = hdNode.deriveChild(i);
  console.log(`Address ${i}: ${child.address}`);
}
```

### 8.2 Wallet Types Comparison

```html preview title="2 Wallet Types Comparison"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 Wallet Types Comparison</title>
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
      max-width: 1256px;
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
    svg { width: 100%; min-width: 1256px; display: block; }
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
    <h1>2 Wallet Types Comparison</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1256 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-cryptography-essentials-2-2-title 02-cryptography-essentials-2-2-desc">
        <title id="02-cryptography-essentials-2-2-title">2 Wallet Types Comparison</title>
        <desc id="02-cryptography-essentials-2-2-desc">Architecture diagram for 8.2 Wallet Types Comparison illustrating relationships across HOT WALLETS (Connected to Internet) - Browser Extension (MetaMask, Rabby, Coinbase) - Mobile Wallet (Rainbow, Trust Wallet) Pro: Conv</desc>
        <defs>
          <pattern id="02-cryptography-essentials-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-cryptography-essentials-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-cryptography-essentials-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-cryptography-essentials-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-cryptography-essentials-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-cryptography-essentials-2-2-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="1112" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="124" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="146" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">WEB3 WALLET TAXONOMY</text>
          <rect class="dd-mask" x="88" y="76" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="76" width="232" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="204" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HOT WALLETS (Connected to</text>
          <text class="dd-txt-ink" x="204" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Internet)</text>
          <text class="dd-txt-muted" x="204" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Browser Extension (MetaMask, Rabby,</text>
          <text class="dd-txt-muted" x="204" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Coinbase) · - Mobile Wallet (Rainbow…</text>
          <text class="dd-wm-accent" x="312" y="170" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="372" y="84" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="84" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="99" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="488" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">COLD WALLETS (Offline)</text>
          <text class="dd-txt-muted" x="488" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Hardware Wallet (Ledger, Trezor,</text>
          <text class="dd-txt-muted" x="488" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">GridPlus) · - Steel / Paper Backup…</text>
          <rect class="dd-mask" x="656" y="84" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="656" y="84" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="664" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="682" y="99" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="772" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SMART CONTRACT WALLETS</text>
          <text class="dd-txt-muted" x="772" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Multisig (Safe: M-of-N threshold) ·</text>
          <text class="dd-txt-muted" x="772" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Account Abstraction (ERC-4337: soc…</text>
          <rect class="dd-mask" x="940" y="76" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="940" y="76" width="228" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="948" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="966" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="1054" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MPC WALLETS (Distributed Key</text>
          <text class="dd-txt-ink" x="1054" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shares)</text>
          <text class="dd-txt-muted" x="1054" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Key split via threshold</text>
          <text class="dd-txt-muted" x="1054" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">cryptography (Fireblocks, Fordefi…</text>
        <line class="dd-rule" x1="40" y1="208" x2="1216" y2="208" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="224" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="236" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="160" y="236" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="244" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## 9. Worked Problems

### Problem 1: Address Derivation Verification

**Question**: Given private key `0x1`, what is the Ethereum address? Walk through each step.

**Solution**:

```
1. Private key: k = 1

2. Public key: Q = 1 * G = G (the generator point itself)
   Q.x = 0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798
   Q.y = 0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8

3. Concatenate x and y (64 bytes total):
   pubKeyBytes = Q.x || Q.y

4. Hash: keccak256(pubKeyBytes) = 0x...

5. Take last 20 bytes: 0x7E5F4552091A69125d5DfCb7b8C2659029395Bdf
```

**Security note**: Private key `0x1` is well-known. Anyone who sends funds to this address will lose them to bots that monitor known weak keys.

### Problem 2: Signature Malleability

**Question**: Given a valid ECDSA signature `(r, s, v)`, can you produce a different valid signature for the same message without knowing the private key?

**Solution**: Yes! Given `(r, s, v)`, the signature `(r, n - s, v ^ 1)` is also valid (where `n` is the curve order). This is **signature malleability**.

```
Original:   (r, s, v=27)    -> ecrecover returns address A
Malleable:  (r, n-s, v=28)  -> ecrecover also returns address A!

This can break contracts that use signature hashes as unique identifiers.

Fix: EIP-2 (Homestead) requires s to be in the lower half of the curve order:
  require(s <= 0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0)

OpenZeppelin's ECDSA.sol enforces this check automatically.
```

### Problem 3: Merkle Proof Gas Estimation

**Question**: You have a Merkle tree with 100,000 leaves. How many hashes are needed to verify a proof, and approximately how much gas does verification cost?

**Solution**:

```
Proof depth = ceil(log2(100,000)) = 17 levels

Each level requires:
  - 1 keccak256 hash (30 gas base + 6 gas per 32 bytes = ~66 gas)
  - Plus memory operations (~100 gas per level)

Total: 17 * ~166 = ~2,822 gas for hashing
Plus overhead (CALLDATALOAD, stack operations): ~20,000 gas

Approximate total: ~25,000 gas for proof verification

At 30 gwei gas price and ETH = $3,000:
  Cost = 25,000 * 30 * 10⁻⁹ * 3000 = ~$0.002
```

---

## Appendix: Cryptography Cheat Sheet

```
CRYPTOGRAPHY ESSENTIALS CHEAT SHEET

Hash Functions:
  keccak256(x)     Ethereum's hash function (32 bytes output)
  SHA-256(x)       Bitcoin's hash function
  Poseidon(x)      ZK-friendly hash (efficient in circuits)

Elliptic Curve (secp256k1):
  Private key:     k, a random 256-bit integer
  Public key:      Q = k * G (point on curve, 64 bytes uncompressed)
  Address:         keccak256(Q)[12:] (last 20 bytes)

ECDSA Signature:
  Sign:            (r, s, v) = sign(keccak256(message), privateKey)
  Verify:          address = ecrecover(hash, v, r, s)
  EIP-712:         Typed structured data signing (human-readable in wallet)
  EIP-155:         Chain ID in signature prevents cross-chain replay

BLS Signatures:
  Aggregation:     aggSig = sig1 + sig2 + ... (single verification!)
  Used in:         Ethereum PoS validator attestations

Merkle Proofs:
  Proof size:      O(log n) hashes for n leaves
  On-chain cost:   ~25,000 gas to verify
  Use case:        Airdrops, whitelists, state verification

Key Derivation (HD Wallets):
  BIP-39:          Entropy -> Mnemonic (12-24 words) -> Seed (512 bits)
  BIP-32:          Seed -> Master Key -> Child Keys (tree structure)
  BIP-44:          m/44'/60'/0'/0/index (standard Ethereum path)

ZK Proofs:
  SNARKs:          Small proofs (~200B), need trusted setup, not quantum-safe
  STARKs:          Larger proofs (~50KB), no trusted setup, quantum-safe
  Use cases:       Scaling (rollups), privacy, identity, bridges
```
