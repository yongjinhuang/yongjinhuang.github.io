# Quantitative Trading: From Zero to Expert

## Why This Guide Exists

Quantitative trading sits at the intersection of finance, mathematics, statistics, and computer science. Unlike traditional discretionary trading where humans make decisions based on intuition and experience, quantitative trading uses mathematical models, statistical analysis, and automated systems to identify and exploit market inefficiencies. This guide takes you from having zero financial experience to understanding and building professional-grade trading systems.

---

## The Quant Trading Landscape

```html preview title="The Quant Trading Landscape"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Quant Trading Landscape</title>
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
      max-width: 1132px;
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
    svg { display: block; width: 100%; min-width: 1132px; }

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
    <h1>The Quant Trading Landscape</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1132 432" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-roadmap-0-0-title 00-roadmap-0-0-desc">
        <title id="00-roadmap-0-0-title">The Quant Trading Landscape</title>
        <desc id="00-roadmap-0-0-desc">Architecture diagram for The Quant Trading Landscape illustrating relationships across SELL SIDE (Banks) Market Making, Electronic Execution, Risk Management, BUY SIDE (Hedge Funds) Citadel, Two Sigma, DE Shaw, Renaissan</desc>
        <defs>
          <pattern id="00-roadmap-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-roadmap-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-roadmap-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-roadmap-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-roadmap-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-roadmap-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="988" height="316" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="128" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="148" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">QUANTITATIVE TRADING…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: SELL SIDE (Banks), BUY SIDE (Hedge Funds), PROPRIETARY TRADING SHOPS">
          <rect class="dd-mask" x="88" y="76" width="184" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="76" width="184" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="180" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SELL SIDE (Banks)</text>
          <text class="dd-txt-muted" x="180" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Market Making, Electronic</text>
          <text class="dd-txt-muted" x="180" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Execution, Risk Management</text>
          <text class="dd-wm-accent" x="264" y="154" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="324" y="76" width="196" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="324" y="76" width="196" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="332" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="346" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="422" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">BUY SIDE (Hedge Funds)</text>
          <text class="dd-txt-muted" x="422" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Citadel, Two Sigma, DE Shaw,</text>
          <text class="dd-txt-muted" x="422" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Renaissance, AQR</text>
          <rect class="dd-mask" x="572" y="76" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="572" y="76" width="216" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="580" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="594" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="680" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PROPRIETARY TRADING SHOPS</text>
          <text class="dd-txt-muted" x="680" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Jane Street, Jump Trading, HRT,</text>
          <text class="dd-txt-muted" x="680" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Virtu, Tower, Optiver</text>
          <rect class="dd-mask" x="840" y="76" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="840" y="76" width="204" height="84" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="848" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="862" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
          <text class="dd-txt-ink" x="942" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ASSET MANAGERS</text>
          <text class="dd-txt-muted" x="942" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">BlackRock (Aladdin), Vanguard,</text>
          <text class="dd-txt-muted" x="942" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Dimensional, Man AHL</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: INFRASTRUCTURE, INDEPENDENT / CRYPTO QUANT">
          <rect class="dd-mask" x="312" y="264" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="312" y="264" width="232" height="84" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="320" y="270" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="334" y="279" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="428" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INFRASTRUCTURE</text>
          <text class="dd-txt-muted" x="428" y="321" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Exchanges (NYSE, CME), Data Vendors</text>
          <text class="dd-txt-muted" x="428" y="334" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Bloomberg), Co-Location (Equinix)</text>
          <rect class="dd-mask" x="596" y="264" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="264" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="604" y="270" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="618" y="279" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="708" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INDEPENDENT / CRYPTO QUANT</text>
          <text class="dd-txt-muted" x="708" y="321" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Crypto quant funds, QuantConnect,</text>
          <text class="dd-txt-muted" x="708" y="334" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Independent researchers</text>
        </g>
        <line class="dd-rule" x1="40" y1="380" x2="1092" y2="380" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="396" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="408" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="408" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="275" y="408" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="295" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-external" x="405" y="408" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="425" y="416" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

## Learning Path Overview

### Phase 1: Foundations (Chapters 01-02)

**Goal**: Understand what markets are, how they work, and the mathematical language used to describe them.

```
01-FINANCIAL-MARKETS        02-MATHEMATICAL-FOUNDATIONS
+---------------------+    +---------------------------+
| Asset Classes        |    | Probability & Statistics   |
| Market Structure     |    | Linear Algebra             |
| Order Types          |    | Calculus & Optimization    |
| Price Formation      |    | Stochastic Calculus        |
| Key Participants     |    | Numerical Methods          |
+---------------------+    +---------------------------+
```

You cannot build trading models without understanding:

- **What** you are trading (stocks, futures, options, forex, crypto)
- **Where** trades happen (exchanges, dark pools, OTC)
- **How** prices move (supply/demand, order flow, information)
- **Why** certain mathematical tools describe financial phenomena

### Phase 2: Programming Tools (Chapters 03-04)

**Goal**: Master the two essential programming languages for quant trading.

```
03-PYTHON-FOR-QUANT          04-CPP-FOR-QUANT
+----------------------+     +---------------------------+
| NumPy / Pandas        |     | Modern C++ (17/20/23)      |
| SciPy / Statsmodels   |     | Memory Management          |
| Matplotlib / Plotly   |     | Template Metaprogramming   |
| Data Pipelines        |     | Lock-Free Data Structures  |
| Jupyter Workflows     |     | Network Programming        |
+----------------------+     +---------------------------+

Python: Research, prototyping, backtesting, ML
C++:    Production execution, low-latency, HFT
```

### Phase 3: Market Understanding (Chapters 05-06)

**Goal**: Develop deep understanding of how markets actually work at the micro level and how to analyze price data over time.

```
05-MARKET-MICROSTRUCTURE     06-TIME-SERIES-ANALYSIS
+----------------------+     +---------------------------+
| Order Book Dynamics   |     | Stationarity & Unit Roots  |
| Matching Engines      |     | ARIMA / GARCH Models       |
| Market Making         |     | Cointegration              |
| Price Impact Models   |     | Spectral Analysis          |
| Tick Data Analysis    |     | Regime Detection           |
+----------------------+     +---------------------------+
```

### Phase 4: Strategy Development (Chapters 07-08)

**Goal**: Learn the main families of trading strategies and how to rigorously test them.

```
07-TRADING-STRATEGIES        08-BACKTESTING-FRAMEWORKS
+----------------------+     +---------------------------+
| Momentum / Trend      |     | Event-Driven Backtesting   |
| Mean Reversion        |     | Walk-Forward Analysis      |
| Statistical Arbitrage |     | Overfitting Prevention     |
| Pairs Trading         |     | Transaction Cost Models    |
| Factor Models         |     | Framework Comparison       |
+----------------------+     +---------------------------+
```

### Phase 5: Risk & Execution (Chapters 09-10)

**Goal**: Understand how to protect capital and efficiently execute trades in real markets.

```
09-RISK-MANAGEMENT           10-EXECUTION-SYSTEMS
+----------------------+     +---------------------------+
| Value at Risk (VaR)   |     | Order Management Systems   |
| Position Sizing        |     | Smart Order Routing        |
| Drawdown Control       |     | Execution Algorithms       |
| Correlation Risk       |     | Slippage & Market Impact   |
| Stress Testing         |     | FIX Protocol               |
+----------------------+     +---------------------------+
```

### Phase 6: Advanced Methods (Chapters 11-14)

**Goal**: Apply machine learning, understand high-frequency trading, master derivatives, and construct optimal portfolios.

```
11-ML-FOR-QUANT              12-HFT-LOW-LATENCY
+----------------------+     +---------------------------+
| Feature Engineering   |     | Kernel Bypass Networking   |
| Alpha Signal Mining   |     | FPGA Acceleration          |
| Deep Learning         |     | Co-location Strategies     |
| Reinforcement Learning|     | Tick-to-Trade Latency      |
| NLP for Finance       |     | Market Making at Speed     |
+----------------------+     +---------------------------+

13-OPTIONS-DERIVATIVES       14-PORTFOLIO-CONSTRUCTION
+----------------------+     +---------------------------+
| Black-Scholes Model   |     | Mean-Variance Optimization |
| Greeks & Hedging      |     | Risk Parity                |
| Volatility Surfaces   |     | Factor Investing           |
| Exotic Options        |     | Hierarchical Risk Parity   |
| Monte Carlo Pricing   |     | Rebalancing Strategies     |
+----------------------+     +---------------------------+
```

### Phase 7: Production & Career (Chapters 15-17)

**Goal**: Build production infrastructure, understand regulations, and prepare for quant careers.

```
15-INFRASTRUCTURE            16-REGULATORY-ETHICS
+----------------------+     +---------------------------+
| Data Pipelines        |     | SEC / CFTC / MiFID II      |
| Real-Time Systems     |     | Market Manipulation Laws   |
| Monitoring & Alerting |     | Best Execution Rules       |
| Cloud vs Co-location  |     | Ethical Considerations     |
| Disaster Recovery     |     | Compliance Systems         |
+----------------------+     +---------------------------+

17-CAREER-INTERVIEWS
+---------------------------+
| Quant Roles & Firms        |
| Interview Question Types   |
| Brain Teasers & Puzzles    |
| Coding Challenges          |
| Take-Home Projects         |
+---------------------------+
```

---

## How the Roles Break Down

```
+------------------------------------------------------------------------+
|                       QUANT ROLE TAXONOMY                               |
+------------------------------------------------------------------------+
|                                                                        |
|  QUANTITATIVE RESEARCHER                                               |
|  Focus: Alpha generation, signal research, model development           |
|  Skills: Statistics, ML, Python, financial theory                      |
|  Day: Analyze data → form hypothesis → backtest → refine              |
|                                                                        |
|  QUANTITATIVE DEVELOPER (Quant Dev)                                    |
|  Focus: Building trading systems, infrastructure, tools                |
|  Skills: C++, Python, systems programming, networking                  |
|  Day: Optimize execution → build data pipelines → reduce latency      |
|                                                                        |
|  QUANTITATIVE TRADER                                                   |
|  Focus: Strategy execution, risk management, P&L ownership            |
|  Skills: Market intuition + quantitative skills, risk management       |
|  Day: Monitor positions → adjust risk → execute strategies            |
|                                                                        |
|  QUANTITATIVE ANALYST (Risk Quant)                                     |
|  Focus: Risk modeling, pricing, regulatory compliance                  |
|  Skills: Stochastic calc, derivatives theory, Monte Carlo             |
|  Day: Price exotic products → validate models → stress test           |
|                                                                        |
|  DATA ENGINEER / SCIENTIST                                             |
|  Focus: Data pipelines, alternative data, feature engineering          |
|  Skills: SQL, Spark, Python, cloud infrastructure                      |
|  Day: Ingest data → clean/normalize → build features → serve          |
|                                                                        |
+------------------------------------------------------------------------+
```

---

## Recommended Book List

### Beginner

| Book                                      | Author         | Focus                          |
| ----------------------------------------- | -------------- | ------------------------------ |
| _Options, Futures, and Other Derivatives_ | John Hull      | Derivatives fundamentals       |
| _A Random Walk Down Wall Street_          | Burton Malkiel | Market efficiency concepts     |
| _Quantitative Trading_                    | Ernest Chan    | Practical quant strategy intro |
| _Python for Finance_                      | Yves Hilpisch  | Python tooling for finance     |

### Intermediate

| Book                                   | Author                | Focus                   |
| -------------------------------------- | --------------------- | ----------------------- |
| _Advances in Financial ML_             | Marcos Lopez de Prado | ML applied to finance   |
| _Algorithmic Trading_                  | Ernest Chan           | Strategy implementation |
| _Trading and Exchanges_                | Larry Harris          | Market microstructure   |
| _Paul Wilmott on Quantitative Finance_ | Paul Wilmott          | Quant finance theory    |

### Advanced

| Book                                                | Author         | Focus                    |
| --------------------------------------------------- | -------------- | ------------------------ |
| _Stochastic Calculus for Finance I & II_            | Steven Shreve  | Mathematical foundations |
| _Market Microstructure Theory_                      | Maureen O'Hara | Microstructure deep dive |
| _Active Portfolio Management_                       | Grinold & Kahn | Factor models & alpha    |
| _The Concepts and Practice of Mathematical Finance_ | Mark Joshi     | Derivatives pricing      |

---

## Essential Tools & Platforms

```
RESEARCH & PROTOTYPING          PRODUCTION
+--------------------------+    +---------------------------+
| Python 3.11+              |    | C++ 17/20/23               |
| Jupyter Lab               |    | Rust (emerging)            |
| pandas / numpy / scipy    |    | FIX protocol libraries     |
| scikit-learn / PyTorch    |    | ZeroMQ / nanomsg           |
| matplotlib / plotly       |    | Custom matching engines    |
+--------------------------+    +---------------------------+

DATA                            BACKTESTING
+--------------------------+    +---------------------------+
| Bloomberg Terminal        |    | Zipline / Backtrader       |
| Refinitiv / FactSet      |    | QuantConnect (LEAN)        |
| Yahoo Finance (free)      |    | VectorBT                   |
| Polygon.io / Alpha Vantage|    | Custom event-driven engine |
| Quandl / WRDS            |    | Walk-forward validation    |
+--------------------------+    +---------------------------+

EXECUTION                       INFRASTRUCTURE
+--------------------------+    +---------------------------+
| Interactive Brokers API   |    | Linux (Ubuntu/RHEL)        |
| Alpaca (commission-free)  |    | Docker / Kubernetes        |
| FIX engines (QuickFIX)   |    | Redis / Kafka              |
| Exchange direct connect   |    | PostgreSQL / TimescaleDB   |
| Co-location facilities    |    | Grafana / Prometheus       |
+--------------------------+    +---------------------------+
```

---

## What Makes Quant Trading Hard

1. **Markets are adversarial** - You trade against the smartest people in the world with the best technology
2. **Alpha decay** - Profitable signals get arbitraged away over time
3. **Overfitting trap** - Easy to find patterns in historical data that don't persist
4. **Transaction costs** - Slippage, commissions, and market impact eat into profits
5. **Tail risk** - Rare events (Black Swans) can destroy years of gains in hours
6. **Regime changes** - Models trained on one market regime fail in another
7. **Data quality** - Survivorship bias, look-ahead bias, and bad data lead to false confidence
8. **Emotional discipline** - Even systematic traders face pressure to override their models

The rest of this guide will teach you how to navigate each of these challenges.
