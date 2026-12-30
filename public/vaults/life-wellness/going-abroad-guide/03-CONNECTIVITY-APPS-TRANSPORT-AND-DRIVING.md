# Overseas Internet, eSIM, Must-Have Apps, Transit and Driving Legally

Landing in a foreign country without working cellular data, offline maps, or a legal mobility plan turns trivial tasks—finding your hotel exit in Shinjuku Station or hailing a ride from LAX—into expensive, stressful ordeal loops. Worse, misunderstanding **which phones physically support eSIM** or **which countries arrest tourists driving on Chinese license translations** can ruin an entire trip before day two.

This module provides an engineer-grade setup for dual-channel overseas connectivity (`+86` OTP preservation + local data), your mandatory pre-departure app stack, public transit fare hacks, and the strict legal boundaries of driving abroad on a PRC license.

---

## 1. Dual-Channel Overseas Connectivity (`+86` SMS + Local Data)

Never pull your `+86` SIM card out and leave it sitting in a drawer at home unless you have configured call/SMS hosting (`号码托管`). Abroad, Chinese bank risk-control systems, credit card `3D Secure` online payments, airline schedule alerts, and WeChat/Alipay new-network checks **all fire verification codes to your `+86` mobile number**.

```html preview title="Dual-Channel Overseas Connectivity"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dual-Channel Overseas Connectivity</title>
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
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>Dual-Channel Overseas Connectivity</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 384" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-connectivity-apps-transport-and-d-0-title 03-connectivity-apps-transport-and-d-0-desc">
        <title id="03-connectivity-apps-transport-and-d-0-title">Dual-Channel Overseas Connectivity</title>
        <desc id="03-connectivity-apps-transport-and-d-0-desc">Architecture diagram for 1. Dual-Channel Overseas Connectivity (+86 SMS + Local Dat illustrating relationships across Smartphone Abroad (Dual-SIM Active), Line 1: +86 Carrier SIM Voice and SMS Roaming ON Data Roaming OFF</desc>
        <defs>
          <pattern id="03-connectivity-apps-transport-and-d-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-connectivity-apps-transport-and-d-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-connectivity-apps-transport-and-d-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-connectivity-apps-transport-and-d-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-connectivity-apps-transport-and-d-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-connectivity-apps-transport-and-d-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 208,147 H 220 Q 228,147 228,139 V 98 Q 228,90 236,90 H 300" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-connectivity-apps-transport-and-d-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 208,169 H 236 Q 244,169 244,177 V 210 Q 244,218 252,218 H 300" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-connectivity-apps-transport-and-d-0-arrow)"/>
        <path class="dd-line-muted" d="M 512,94 H 536 V 98 H 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-connectivity-apps-transport-and-d-0-arrow)"/>
        <path class="dd-line-muted" d="M 516,222 H 548 Q 552,222 552,218 V 218 Q 552,214 556,214 H 612" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-connectivity-apps-transport-and-d-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 208,147 H 220 Q 228,147 228,139 V 98 Q 228,90 236,90 H 300"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Smartphone Abroad">
          <rect class="dd-mask" x="48" y="120" width="160" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="48" y="120" width="160" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="56" y="126" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="72" y="135" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="128" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Smartphone Abroad</text>
          <text class="dd-txt-muted" x="128" y="179" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Dual-SIM Active)</text>
          <text class="dd-wm-accent" x="200" y="190" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Line 1: +86 Carrier SIM, Line 2: Local eSIM or Physical SIM">
          <rect class="dd-mask" x="300" y="48" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="48" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="308" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="322" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="406" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Line 1: +86 Carrier SIM</text>
          <text class="dd-txt-muted" x="406" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Voice and SMS Roaming ON · Data</text>
          <text class="dd-txt-muted" x="406" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Roaming OFF (CNY 0 Cost)</text>
          <rect class="dd-mask" x="300" y="168" width="216" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="168" width="216" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="308" y="174" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="322" y="183" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="408" y="207" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Line 2: Local eSIM or</text>
          <text class="dd-txt-ink" x="408" y="222" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Physical SIM</text>
          <text class="dd-txt-muted" x="408" y="240" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cellular Data ON · Pure Overseas</text>
          <text class="dd-txt-muted" x="408" y="253" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local IP</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Receives Free +86 Bank 3DS OTPs, Powers Google Maps, Uber, Grab,">
          <rect class="dd-mask" x="608" y="56" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="608" y="56" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="616" y="62" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="630" y="71" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="720" y="94" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Receives Free +86 Bank 3DS</text>
          <text class="dd-txt-ink" x="720" y="109" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OTPs</text>
          <text class="dd-txt-muted" x="720" y="127" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Emergency 12308 Calls</text>
          <rect class="dd-mask" x="612" y="176" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="612" y="176" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="620" y="182" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="636" y="191" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="720" y="214" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Powers Google Maps, Uber,</text>
          <text class="dd-txt-ink" x="720" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Grab,</text>
          <text class="dd-txt-muted" x="720" y="247" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">WhatsApp, Tabelog and AI Tools</text>
        </g>
        <line class="dd-rule" x1="40" y1="332" x2="920" y2="332" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="348" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="360" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="360" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="360" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Step 1: Configure Your `+86` Line Before Boarding (`收短信免费，关数据防天价账单`)
1. **Enable International Roaming (`开通国际及港澳台漫游功能`)** via `中国移动 App` (`10086`), `中国联通 App` (`10010`), or `中国电信 App` (`10000`) **at least 48 hours before departure**.
2. **Receiving SMS Overseas Is 100% FREE (`境外接收短信免费`)** across all three Chinese carriers! Just do **NOT** answer spam voice calls (incoming/outgoing roaming voice calls cost CNY 0.99–2.99/minute).
3. **CRITICAL Phone Setting (`关闭 +86 卡的数据漫游`)**:
   - On iPhone: `Settings (设置)` -> `Cellular (蜂窝网络)` -> Tap your `+86` number -> Toggle **`Data Roaming (数据漫游)` -> OFF**, AND under `Cellular Data (蜂窝数据)` toggle **`Allow Cellular Data Switching (允许切换蜂窝数据)` -> OFF**!
   - **China Mobile Bonus Trick (`无忧行 JegoTrip` App)**: If your phone only has a single physical SIM slot, install China Mobile's official **`无忧行`** App before leaving China and enable **Free Number Hosting (`免费号码托管`)**—even if you physically remove your `+86` SIM card, all `+86` SMS verification codes and incoming calls are delivered free over Wi-Fi/data inside the `无忧行` App!

### Step 2: Check Hardware eSIM Support (`国行 iPhone 硬件不支持 eSIM 避坑!`)
Before buying any eSIM on Airalo, Nomad, or Trip.com (`携程`), run this **5-second hardware check**:
- Open your phone dialer and type **`*#06#`**.
- **If a 32-digit `EID` barcode appears**: Your device has an embedded eSIM chip (true for US, Japanese, European, Singaporean, Australian, and single-SIM Hong Kong iPhones, plus global Pixel/Samsung phones). You can install QR-code eSIMs (`Airalo`, `Nomad`, `Ubigi`, `Trip.com eSIM`) in 60 seconds!
- **If NO `EID` appears (only `IMEI1` and `IMEI2`)**: You have a **Mainland China (`CH/A`) or dual-physical Hong Kong (`ZA/A`) iPhone**, which **physically lacks an eSIM chip**! Buying an Airalo eSIM will NOT install on your phone. Instead, choose one of these two solutions:
  1. **Physical Overseas Data SIM (`境外本地实体流量卡`)**: Order on Taobao / `携程` 5 days before departure (delivered to your home with a SIM ejector pin `取卡针`), put `+86` in Slot 1 and the overseas data SIM in Slot 2!
  2. **Carrier Roaming Data Pack (`无忧行 / 联通出境流量包 / 支付宝境外流量包`)**: Activates directly on your `+86` SIM with zero hardware swap (typically CNY 15–28/day unlimited/tiered).

### Technical Nuance: Carrier Roaming IP vs Native Local SIM/eSIM IP

| Connectivity Option | Setup Convenience | Google / WhatsApp / IG / Maps | TikTok / ChatGPT / Claude / Local Streaming | Network Latency |
| :--- | :--- | :--- | :--- | :--- |
| **`+86` Carrier Roaming Pack (`移动无忧行/联通漫游`)** | Highest (no SIM swap) | **Works natively** (no VPN needed!) | **Often Blocked!** Traffic tunnels back to China/HK (`+86` MCC `460` + Mainland/HK IP), so TikTok goes black and OpenAI/Anthropic block region! | Higher (`150ms–280ms` round-trip back to China) |
| **Travel eSIM (`Airalo / Trip.com / Ubigi`)** | Instant QR (requires non-Mainland eSIM phone) | **Works natively** | Verify exit IP! Pure local carrier eSIMs (`Ubigi JP`, `Airalo Local`) work everywhere; cheap HK-routed eSIMs (`Three HK` exit) may still trigger HK geo-blocks on AI apps. | Low (`20ms–60ms` if local breakout) |
| **Local Carrier Physical SIM (`AIS / Singtel / Docomo / Orange`)** | Swap nano-SIM in Slot 2 | **Works natively** | **100% Unblocked** + includes a local phone number (handy for restaurant queues or European bookings!). | Lowest (`15ms–35ms` native local 5G) |

---

## 2. Mandatory Pre-Departure App Stack (Install & Log In at Home!)

Download and register accounts **before leaving China** while your `+86` number and domestic payment bindings are calm:

### A. Navigation & Urban Transit
- **Google Maps**: Global standard everywhere **except Mainland China and South Korea**.
  - *Pro Trick 1*: Tap your profile avatar -> **`Offline maps (离线地图)`** -> Save your target cities (`Tokyo`, `Paris`, `London`, `Los Angeles`) over home Wi-Fi so navigation never freezes inside underground metro tunnels!
  - *Pro Trick 2*: When confused exiting a 30-exit station like Shinjuku or Shibuya, tap **`Live View` (AR camera icon)**—point your camera at surrounding buildings and giant 3D arrows float in mid-air showing which street to walk down!
- **Naver Map (`네이버 지도`) — MANDATORY FOR SOUTH KOREA**: Due to South Korean national security laws restricting high-precision map data exports, **Google Maps walking and driving directions DO NOT WORK in Seoul, Busan, or Jeju!** Install **Naver Map** (supports full Simplified Chinese & English UI).
- **Citymapper**: Superior to Google Maps in **London, Paris, New York, and Singapore**—tells you the exact subway car (`Front / Middle / Back`) to board for the fastest transfer and real-time strike (`罢工`) detours!

### B. Ride-Hailing (`海外打车软件 — 杜绝黑车与出租车绕路宰客`)

| Region | Primary App(s) | Payment & Insider Tips |
| :--- | :--- | :--- |
| **North America (US / Canada)** | **Uber**, **Lyft** | Compare both—prices surge independently by 30%+ at airports! Meet at designated `App-Based Rideshare` zones. |
| **Europe & UK** | **Uber**, **Bolt**, **FreeNow** | **Bolt** is frequently **20%–35% cheaper than Uber** in Paris, London, Lisbon, Madrid, Prague, and Central Europe! |
| **Southeast Asia (SG, TH, MY, VN, ID)** | **Grab**, **Bolt** (TH), **Gojek** (ID/SG) | **Grab supports direct Alipay & WeChat Pay binding!** Use Grab's built-in camera chat to send the driver a photo of the exact mall entrance you are standing at. |
| **Japan** | **GO Taxi**, **Uber** | Street taxis in Japan are 100% honest with meters (rear left door opens and closes automatically—**do NOT pull or slam it yourself!**). Use **GO** or **Uber** when carrying heavy suitcases in rain. |
| **South Korea** | **Kakao T** / **`k.ride`** | Foreign tourists can use **`k.ride`** (English/Chinese global version of Kakao Mobility with overseas Visa/MC) or Alipay's built-in `Kakao T` mini-program. |

### C. Translation, Messaging, Booking & Local Dining
- **Google Translate + Papago**: Download **Offline Language Packs** in Google Translate for instant live camera translation (`相机实时悬浮翻译`). For **Japanese and Korean**, Naver's **Papago** translates grammar and restaurant menus noticeably more accurately than Google. For vertical handwritten Japanese izakaya (`居酒屋`) calligraphy menus, snap a photo and ask a multimodal LLM to list every dish with ingredients and flavor notes!
- **WhatsApp & LINE**: Register **WhatsApp** (`+86` works!) for Europe, Americas, Southeast Asia, and Australia (boutique hotels, airport drivers, and diving/tour operators communicate 99% via WhatsApp). Register **LINE** for Japan and Thailand.
- **Booking.com, Agoda & Trip.com (`携程`)**: Compare rates across platforms—**Agoda** frequently undercuts competitors by 10%–20% across **Japan, Thailand, and Southeast Asia**, while **Booking.com** dominates **Europe and North America** and **Trip.com** offers responsive 24/7 Mandarin emergency support. Save both the **English PDF confirmation** (for immigration & visa checks) and the **local-language address card** (to show taxi drivers), and enable **Apple Wallet `Suica / ICOCA / Octopus` Express Transit** before takeoff!
- **Tabelog (`食べログ` — Japan's Ultimate Restaurant Bible)**:
  - **Crucial Score Calibration**: Unlike Dianping (`大众点评`) where mediocre tourist traps have `4.8/5.0`, Japanese diners grade brutally on **Tabelog**:
    - **`3.00 – 3.29`**: Solid everyday local spot.
    - **`3.30 – 3.49`**: Very good neighborhood favorite.
    - **`3.50 – 3.99`**: **Top 3%–4% nationwide**—genuinely outstanding culinary craftsmanship (often requires advance reservation!).
    - **`4.00+`**: **Top 0.05% national culinary legends** (booked months out via `OMAKASE` or `TableCheck`).
- **OpenTable / Resy** (US & UK restaurant bookings) and **TheFork** (France, Italy, Spain—frequently offers automatic **20% to 50% discounts** off the food bill when booked through the app!).

---

## 3. Mastering Foreign Subways & High-Speed Trains

### Open-Loop Contactless Gates (`直接拍 Visa / Mastercard / Apple Pay 进站`)
Cities including **London (Tube/Bus/Elizabeth Line), Singapore (MRT/Bus SimplyGo), New York (OMNY), Sydney (Opal), Milan, Rome, Amsterdam, and select Japanese lines** allow you to tap your contactless Visa/Mastercard or Apple Pay directly on the subway gate with zero ticket purchase!
- **CRITICAL Rule — Never Mix Card vs Phone (`同进同出铁律`)**: Your physical Visa card (`FPAN`), your iPhone Apple Pay (`DPAN #1`), and your Apple Watch (`DPAN #2`) transmit **three completely different tokenized card numbers** to the transit computer! If you tap **IN** with your iPhone and tap **OUT** with your Apple Watch (or physical card), the system sees two unfinished trips and bills you **two maximum penalty fares** (e.g., GBP 18+ in London) AND breaks London's automatic daily fare cap (`Daily Cap`)!

### High-Speed Rail Gotchas (Japan Shinkansen & European Rail)
1. **Japan Shinkansen (`新干线`) — The `160cm` Oversized Luggage Rule (`特大荷物席予約`)**:
   - On the **Tokaido, Sanyo, and Kyushu Shinkansen** (`Tokyo – Nagoya – Kyoto – Osaka – Hiroshima – Fukuoka`), if your suitcase's **three dimensions combined (`Length + Width + Height`) exceed `160cm`** (standard **28-inch / 30-inch check-in suitcases** are usually `158cm–175cm`!), you **MUST reserve a seat with an Oversized Luggage Area (`特大荷物スペースつき座席`)** at no extra cost when booking (via **`SmartEX`** App or JR ticket machine). Bringing a `>160cm` suitcase onboard without that specific reservation incurs a **JPY 1,000 onboard fee** and crew relocation! (`20-inch` to `24-inch` suitcases `<160cm` fit freely on overhead racks with no special booking).
2. **European Trains (`SNCF / DB / Trenitalia / Italo / SBB`) — Ticket Validation & Strikes**:
   - Book via official carrier apps (**`DB Navigator`**, **`SNCF Connect`**, **`Trenitalia`**, **`SBB Mobile`**) or **`Trainline`** (60–90 days ahead saves 50%+ on high-speed `TGV / ICE / Frecciarossa` fares!).
   - **Validate Unreserved Regional Tickets (`打票/电子Check-in`)**: In Italy (`Trenitalia Regionale`) and parts of France/Austria, paper regional tickets must be stamped in the green/yellow platform validation box *before* boarding, and digital regional e-tickets require tapping **`Check-in`** inside the Trenitalia app prior to scheduled departure—forgetting draws an instant **EUR 50–100 conductor fine** even though you paid for the ticket!

---

## 4. Driving Overseas Legally (`中国驾照海外自驾法律生死线`)

> **CRITICAL LEGAL WARNING**: Mainland China (`中国大陆`) is **NOT** a contracting party to either the **1949 Geneva Convention on Road Traffic** or the **1968 Vienna Convention on Road Traffic**. Therefore, **Mainland China CANNOT issue an International Driving Permit (`IDP / 国际驾照`)**.
>
> **Beware the "IAA / KIDA International Driver's License" Scam**: Any plastic card + multi-language booklet sold on Taobao or travel sites labeled *"IAA / KIDA / IDL 国际驾照"* is **NOT a government-issued IDP**—it is a private commercial translation! Using it in a country that legally requires a genuine 1949 Geneva IDP (such as **Japan or South Korea**) is **criminal unlicensed driving (`无证驾驶`)**, resulting in **police arrest, criminal record, deportation, and 100% insurance denial**!

```html preview title="Driving Overseas Legally (中国驾照海外自驾法律生死线)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Driving Overseas Legally (中国驾照海外自驾法律生死线)</title>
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
      max-width: 1168px;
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
    svg { display: block; width: 100%; min-width: 1168px; }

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
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>Driving Overseas Legally (中国驾照海外自驾法律生死线)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1168 544" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-connectivity-apps-transport-and-d-1-title 03-connectivity-apps-transport-and-d-1-desc">
        <title id="03-connectivity-apps-transport-and-d-1-title">Driving Overseas Legally (中国驾照海外自驾法律生死线)</title>
        <desc id="03-connectivity-apps-transport-and-d-1-desc">4. Driving Overseas Legally (中国驾照海外自驾法律生死线)：Architecture图，展示 Hold Valid Mainland PRC Driver License (中华人民共和国机动车驾驶证), Which Destination Are You Visiting?, 100% ILLEGAL TO DRIVE! Arrestable Unlicensed Driving. Take Trains,</desc>
        <defs>
          <pattern id="03-connectivity-apps-transport-and-d-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-connectivity-apps-transport-and-d-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-connectivity-apps-transport-and-d-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-connectivity-apps-transport-and-d-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-connectivity-apps-transport-and-d-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-connectivity-apps-transport-and-d-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 584,124 V 144 H 588 V 188" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-connectivity-apps-transport-and-d-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 523,256 V 268 Q 523,276 515,276 H 188 Q 180,276 180,284 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-connectivity-apps-transport-and-d-1-arrow)"/>
        <path class="dd-line-muted" d="M 564,256 V 284 Q 564,292 556,292 H 456 Q 448,292 448,300 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-connectivity-apps-transport-and-d-1-arrow)"/>
        <path class="dd-line-muted" d="M 604,256 V 300 Q 604,308 612,308 H 708 Q 716,308 716,316 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-connectivity-apps-transport-and-d-1-arrow)"/>
        <path class="dd-line-muted" d="M 645,256 V 316 Q 645,324 653,324 H 710 a 6,6 0 0,1 12,0 H 980 Q 988,324 988,332 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-connectivity-apps-transport-and-d-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 584,124 V 144 H 588 V 188"/>
        <rect class="dd-mask" x="304" y="257" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="352" y="266" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">JAPAN OR SOUTH…</text>
        <rect class="dd-mask" x="480" y="273" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="506" y="282" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GERMANY</text>
        <rect class="dd-mask" x="610" y="289" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="660" y="298" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">US (MOST STATES…</text>
        <rect class="dd-mask" x="766" y="305" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="816" y="314" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">THAILAND / BALI…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Hold Valid Mainland PRC Driver License">
          <rect class="dd-mask" x="480" y="48" width="208" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="480" y="48" width="208" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="584" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hold Valid Mainland PRC</text>
          <text class="dd-txt-ink" x="584" y="89" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Driver License</text>
          <text class="dd-txt-muted" x="584" y="107" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(中华人民共和国机动车驾驶证)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Which Destination Are You Visiting?">
          <rect class="dd-mask" x="476" y="188" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="476" y="188" width="216" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="484" y="194" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="504" y="203" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="584" y="226" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Which Destination Are You</text>
          <text class="dd-txt-ink" x="584" y="241" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Visiting?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 100% ILLEGAL TO DRIVE!, LEGAL up to 6 Months ONLY with, LEGAL for Short">
          <rect class="dd-mask" x="64" y="376" width="232" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="376" width="232" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="180" y="402" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">100% ILLEGAL TO DRIVE!</text>
          <text class="dd-txt-muted" x="180" y="420" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Arrestable Unlicensed Driving. · Take</text>
          <text class="dd-txt-muted" x="180" y="433" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Trains, Chartered Van or Taxi.</text>
          <rect class="dd-mask" x="336" y="368" width="224" height="92" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="336" y="368" width="224" height="92" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="448" y="394" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LEGAL up to 6 Months ONLY</text>
          <text class="dd-txt-ink" x="448" y="409" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">with</text>
          <text class="dd-txt-muted" x="448" y="427" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">PRC License + German Sworn</text>
          <text class="dd-txt-muted" x="448" y="442" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Translation · (德文宣誓翻译件…</text>
          <rect class="dd-mask" x="600" y="368" width="232" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="600" y="368" width="232" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="716" y="394" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LEGAL for Short-Term</text>
          <text class="dd-txt-ink" x="716" y="409" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tourists!</text>
          <text class="dd-txt-muted" x="716" y="427" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Carry Original PRC License + Passport</text>
          <text class="dd-txt-muted" x="716" y="440" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ · Official/Notarized/NAATI Transla…</text>
          <rect class="dd-mask" x="872" y="368" width="232" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="872" y="368" width="232" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="988" y="394" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HIGH LEGAL AND INSURANCE</text>
          <text class="dd-txt-ink" x="988" y="409" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RISK!</text>
          <text class="dd-txt-muted" x="988" y="427" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Police Fines + Travel Insurance VOIDS</text>
          <text class="dd-txt-muted" x="988" y="440" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· Medical Claims Without Real IDP!</text>
        </g>
        <line class="dd-rule" x1="40" y1="492" x2="1128" y2="492" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="508" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="520" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="520" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Country-by-Country Self-Drive Legal Matrix for PRC License Holders

| Country / Region | Legal with PRC License? | Exact Required Document Combination (Always Carry ORIGINAL PRC License!) | Crucial Local Nuances |
| :--- | :--- | :--- | :--- |
| **Japan (`日本`)** | **NO — STRICTLY ILLEGAL** | None (PRC license + notarization / white booklet / IAA booklet are **ALL ILLEGAL**). Only genuine 1949 Geneva IDP from a contracting jurisdiction (e.g., legal HK/US/UK/SG license + IDP, subject to resident 3-month non-entry rules) or Taiwan/DE/FR/CH + JAF translation works. | Rental shops that illegally rent to fake IDPs will NOT save you: any fender-bender triggers mandatory `110` police dispatch -> **arrest (`無免許運転`: up to 3 yrs prison / JPY 500k fine)**! |
| **South Korea (`韩国`, incl. Jeju)** | **NO — STRICTLY ILLEGAL** | Mainland PRC license is **NOT recognized** anywhere in South Korea, including Jeju Island. | Charter a licensed local driver (`包车`) or use `Kakao T` / buses in Jeju. |
| **United States (`美国`)** | **YES (Most Major Tourist States)** | **Original PRC License + English Notarized/Certified Translation (`英文公证件/车行认证翻译件`) + Passport + Credit Card in Main Driver's Name**. | **State-by-State Law**: 100% smooth in **California, Nevada, Arizona, Utah, Washington, New York, Florida**. Double-check individual state DMV statutes before driving in **Massachusetts, New Jersey, Texas, Hawaii, or Georgia**! |
| **Australia & New Zealand** | **YES** | **Original PRC License + NAATI-certified translation (AU) / NZTA-approved translation or PRC Notary Public (`公证书`) (NZ)**. | **Right-hand drive, drive on the LEFT (`右舵左行`)!** Strict speed camera enforcement (`+3 km/h` can ticket in Victoria, AU!). |
| **United Kingdom** | **YES (up to 12 months)** | **Original PRC License + English Certified/Notarized Translation**. | **Drive on the LEFT**; London **Congestion Charge** & **ULEZ** zones must be paid online (`tfl.gov.uk`) or draw heavy fines. |
| **Germany (`德国`)** | **YES (Strict Translation Rule)** | **Original PRC License + German Court Sworn Translation (`德文宣誓翻译件`)** or German diplomatic authentication. | **Warning**: Generic free "rental white booklets (`租车平台小白本`)" are accepted by some airport desks **but rejected by German police (`Polizei`)** during traffic stops! Spend CNY 150–250 on a real `德文宣誓翻译`! |
| **France (`法国`)** | **YES** | **Original PRC License + French Notarized Translation (`法文公证件`)**. | Watch Paris `Crit'Air` emission stickers and tight underground parking ramps. |
| **Italy (`意大利`)** | **Conditional / High Friction** | Legally requires **Italian Embassy/Consulate certified translation (`意大利使领馆认证翻译`)**; police fines without it are EUR 400+. | **Beware `ZTL` (`Zona a Traffico Limitato`)**: Historic centers of Florence, Rome, Milan, Pisa have invisible cameras that fine **EUR 100–300 EVERY time you cross the sign**! Never drive inside historic Italian cores; take `Frecciarossa` trains between cities! |

### 5 Non-Negotiable Overseas Self-Drive Survival Rules (Where Legal)

1. **Buy Full Zero-Deductible Insurance + USD 1,000,000 Liability (`全险 + 百万三者险`)**:
   - **CDW / LDW (`车损盗抢险`)**: Covers rental car damage; upgrade to **Zero Deductible / Super Cover (`0起赔额全险`)** including **Glass, Tires & Roadside Assistance (`玻璃轮胎道路救援`)**.
   - **SLI / LIS (`补充第三者责任险` — CRITICAL IN THE USA)**: Several US states (like California) have tiny statutory minimum liability limits—always make sure your booking includes **`SLI / EP` (`USD 300,000 to USD 1,000,000` third-party liability)**! Booking via reputable international aggregator packages or corporate/international rates frequently bundles `LDW + SLI` at 50% less than buying at the airport counter.
2. **All-Way `STOP` Signs & Right-of-Way (`STOP 标志必须完全刹停 3 秒`)**:
   - In North America, Australia, and Europe, a red octagonal **`STOP`** sign means **your wheels must come to a 100% dead stop (`0 km/h`) behind the white line for 2–3 seconds**—a "rolling slowdown (`滑行观察`)" is treated the same as running a red light! At `4-WAY / ALL-WAY STOP` intersections, first car to stop goes first.
   - **US / Canada School Buses**: When a yellow school bus stops and extends its flashing red **`STOP`** arm on an undivided road, **traffic in BOTH directions must stop completely at least 6 meters back**—passing a stopped school bus carries massive fines and license/court summons!
3. **Left-Side Driving Mental Anchor (`右舵左行防逆行口诀` — UK, AU, NZ)**:
   - Repeat out loud every time you turn out of a parking lot or gas station (where 80% of wrong-way tourist crashes happen!): **"Keep my body next to the centerline (`驾驶员身体永远贴着马路中线`)!"** Expect to turn on the windshield wipers (`雨刷`) the first three times you reach for the turn signal—stay calm and don't jerk the wheel.
4. **Refueling Fuel-Type Check (`加油防错加柴油/汽油`)**:
   - In the **US**: **`Regular (87)`** is normal unleaded gasoline (green handles in the US are often **Diesel `柴油`**—do NOT grab green by habit!).
   - In **Europe**: **`E5 / E10 / Super 95 / Sans Plomb 95 / Benzina`** = Gasoline (`汽油`); **`Diesel / Gasoil / Gasolio`** = Diesel (`柴油`). Putting gasoline into a European diesel rental destroys the high-pressure fuel pump (`EUR 3,000+` repair NOT covered by CDW!). Check the sticker inside the fuel cap door every single time.
5. **Anti-Smash-and-Grab Car Protocol (`防砸窗铁律` — San Francisco, Los Angeles, Seattle, Milan, Barcelona, Nice)**:
   - Thieves in San Francisco (`Lombard St / Palace of Fine Arts / Fisherman's Wharf`) and Southern Europe can smash a rear quarter window and grab every suitcase in **8 seconds** using Bluetooth/Wi-Fi scanners to detect iPads/MacBooks inside trunks!
   - **Rule**: Leave **ZERO items visible inside the cabin** (not even an empty shopping bag, phone mount cable, or coin!). If storing luggage in a closed sedan trunk (avoid open-hatch SUVs without cargo covers, or fold the rear seat flap slightly if empty!), **put everything in the trunk BEFORE arriving at your parking destination**—never open your trunk in front of watchers *after* parking at a tourist viewpoint, and **always keep passports, phones, and cards on your body** whenever stepping out of the car!

---

## 5. Rental Car Pickup Inspection & Accident Emergency SOP (`取还车防坑与事故处理`)

Even with `0 Deductible` insurance, sloppy rental pickup or accident documentation can trigger USD 500+ post-trip credit card deductions (`还车后秋后算账`):

### Pickup & Return Evidence Checklist (`取车3分钟视频取证法`)
1. **Walk-Around 4K Video at Pickup (`提车绕车一圈拍视频`)**: Before driving out of the garage, turn on your iPhone flash and record a continuous 60-second video covering **all four bumpers, wheel rims (`轮毂划痕`), lower front lip, windshield (`前挡风玻璃碎石小坑`), roof, and the dashboard fuel + mileage gauge**. Point out any existing scratch (`> 2cm`) to the lot attendant so it is marked on the checkout sheet.
2. **Prepay vs Full-to-Full Fuel Policy (`满油取还 Full-to-Full 最划算`)**:
   - Always choose **`Full-to-Full` (`满油取满油还`)** rather than `Prepaid Fuel` unless you are certain you will return the tank empty.
   - Refuel within **5–10 miles of the return airport** and **keep the paper gas station receipt + snap a photo of the `F` fuel needle on the dashboard inside the return lane**! Rental systems routinely misfire USD 120 automated "refueling fee" charges that vanish the instant you email that photo.
3. **Highway Electronic Tolls (`高速电子收费避坑`)**:
   - In the US (`FasTrak` in California, `SunPass` in Florida, `E-ZPass` in Northeast), Australia (`Linkt`), and Portugal/Norway, many bridges (including San Francisco's **Golden Gate Bridge — 100% cashless!**) have zero cash booths! Confirm how your rental agency bills tolls (e.g., pay Golden Gate Bridge toll online by license plate within 48 hours at `bayareafastrak.org` to avoid Hertz/Avis USD 15/day administrative toll-pass surcharges!).

### What to Do Immediately After Any Scratch or Crash (`擦碰/事故必报警拿单!`)
- **Stop Safely & Put On High-Vis Vest (`欧洲强制反光背心`)**: In Europe, every rental car carries neon safety vests in the glovebox—put one on *before* stepping onto a highway shoulder, and place the red warning triangle 50–100m behind.
- **ALWAYS Call Local Police for an Incident Number (`无论单方刮擦还是双车事故，必须拿警局报告!`)**: Even if you bought the most expensive `0 Deductible Super Cover` and merely scraped a hotel pillar alone (`单方事故`), **rental insurance policies require an official Police Report Number (`报警回执`) or incident report** plus calling the rental company's roadside hotline within 24 hours—returning a dented car silently without a police number voids CDW in many jurisdictions!

---

## 6. Global Hub Airport-to-City Optimal Transit Cheat Sheet

Skip CNY 1,500 street-taxi shocks on arrival by bookmarking the highest-ROI airport transfer for the 8 busiest international hubs:

| Arrival Airport | Best Rail / Express Option (Time & Cost) | Taxi / Ride-App Benchmark & Traps to Avoid |
| :--- | :--- | :--- |
| **Tokyo Narita (`NRT` — 65km out!)** | **`Keisei Skyliner`** (`41m` to Ueno, JPY 2,580) or **`Narita Express (N'EX)`** (`55m` to Tokyo/Shinjuku/Shibuya, round-trip pass deal for foreign passports!) | **NEVER hail a street taxi at Narita**—costs **JPY 25,000–35,000 (~CNY 1,200–1,700)**! Take rail or Airport Limousine Bus (JPY 3,100). |
| **Tokyo Haneda (`HND` — Close!)** | **`Keikyu Line`** (`15m` to Shinagawa) or **`Tokyo Monorail`** (`13m` to Hamamatsucho) via Apple Suica (~JPY 330–520). | Fixed-rate taxi / Uber reasonable at night (~JPY 7,000–10,000 for 2–3 people with luggage). |
| **Osaka Kansai (`KIX`)** | **`JR Haruka`** (`35m` to Tennoji / `50m` to Osaka-Umeda / `75m` direct to Kyoto!) or **`Nankai Rapi:t`** (`34m` to Namba). | Buy discounted QR foreign-tourist tickets on Klook/Trip.com 10 minutes before boarding! |
| **Singapore Changi (`SIN`)** | **MRT East-West / Thomson-East Coast Line** (tap Visa/Mastercard directly, SGD ~2.20) | **Grab** or official metered taxi from arrivals basement (`20–25m` to Marina Bay / Orchard, **SGD 22–35**—super convenient!). |
| **London Heathrow (`LHR`)** | **`Elizabeth Line`** (`30–38m` direct to Paddington / Bond St / Tottenham Court Rd / Liverpool St via Contactless ~GBP 13.30)! | **Skip `Heathrow Express` (`GBP 25` walk-up)** unless rushing to Paddington! Black Cabs to Central London cost **GBP 75–110**; use **Bolt/Uber** (~GBP 45–60). |
| **Paris CDG (`戴高乐机场`)** | **`RER B` Train** (`35m` to Gare du Nord / Châtelet, watch bags closely!) or `RoissyBus` to Opéra. | **Official Paris Taxi Stand ONLY**: Legally capped **flat fare (`一口价`: EUR 56 Right Bank / EUR 65 Left Bank)**! Ignore fake drivers inside terminal quoting EUR 120! |
| **Bangkok (`BKK` Suvarnabhumi)** | **`Airport Rail Link (ARL)`** (`28m` to Phaya Thai BTS, THB 45—bypasses notorious Bangkok traffic jams!). | **Grab** pickup zone on Level 1 (`THB 350–500` incl. highway tolls; keep THB 75 small cash ready if driver asks for toll booth cash). |
| **New York (`JFK`)** | **`AirTrain JFK` + `LIRR` (`20m` to Penn Station / Grand Central!)** or Subway `E/A` via Contactless OMNY. | Official Yellow Cab flat rate to Manhattan (~USD 70 + tolls + 18% tip = **~USD 95–105** total) or Uber/Lyft. |

---

## 7. Pre-Flight Dual-SIM Data Drain Protection (`防止后台偷跑漫游流量 3 步检查`)

If you buy a tiered roaming/eSIM pack (e.g., `5GB / 7 Days`), iOS and Android treat cellular connections as unlimited unless told otherwise—**one afternoon of shooting 4K iPhone video can silently upload 5GB to iCloud Photos in 12 minutes!** Toggle these three switches before takeoff:

1. **Enable `Low Data Mode` (`低数据模式`) on the Travel eSIM/SIM**: `Settings -> Cellular -> [Travel Data Line] -> Data Mode -> Low Data Mode (ON)` (pauses automatic iCloud Photos sync, system OTA downloads, and background app refresh until you join hotel Wi-Fi).
2. **Disable Cellular App Store Auto-Updates**: `Settings -> App Store -> Cellular Data -> Automatic Downloads (OFF)`.
3. **Download Entertainment Offline (`提前缓存航程电影与歌单`)**: Cache Netflix/Bilibili/YouTube videos and Apple Music/Spotify playlists onto local flash storage over home Wi-Fi—in-flight satellite Wi-Fi blocks video streaming and terminal Wi-Fi is throttled.

---

## 8. Hands-Free Travel: Luggage Forwarding (`宅急便`) & Bag Storage Apps

Dragging two 28-inch suitcases up narrow European cobblestone stairs, onto crowded Kyoto buses (where large suitcases are now restricted on municipal buses!), or across Shinkansen transfers is exhausting and unnecessary:

1. **Japan Hotel-to-Hotel Luggage Delivery (`ヤマト運輸 宅急便 / 黑猫宅急便`)**:
   - Almost every Japanese hotel front desk (plus `7-Eleven` and `FamilyMart` stores) dispatches **Yamato Transport (`Ta-Q-Bin`)** or **Sagawa** luggage courier slips—staff will even fill out the Japanese address of your next hotel for you!
   - **Cost & Speed**: Typically **JPY 2,200 – 3,000 (~CNY 105–145)** per large suitcase for **next-morning delivery** (`Tokyo -> Kyoto` or `Osaka -> Tokyo`). Pack 1 night of clothes/toiletries in a small backpack, ship your big suitcase the morning before checkout, and sightsee completely hands-free! *(Note: Shipping to an **Airport (`空港宅急便`)** requires handing over the bag **2 to 3 days before flight departure**).*
   - **Apple AirTag / Find My Tracker**: Drop an **Apple AirTag** (CR2032 coin-cell battery—100% legal inside checked bags globally!) inside every suitcase so you can see its exact terminal or courier truck position in real time.
2. **Global Left-Luggage Apps (`Bounce` / `Radical Storage` / `ecbo cloak`)**:
   - When station coin lockers (`コインロッカー`) are 100% full at 11:00 AM in Tokyo/Kyoto, open **`ecbo cloak`** to reserve guaranteed behind-the-counter storage at nearby cafés, kimono shops, or JR counters.
   - Across **Europe, the UK, US, and Australia** (where post-9/11 security removed many automated station lockers), install **`Bounce`** or **`Radical Storage`** (~EUR 5–6 / USD 6 per bag/day, insured, verified hotel front desks right outside `Gare du Nord`, `King's Cross`, `Roma Termini`, or `Penn Station`).

Next, proceed to [04-SAFETY-MEDICINES-CULTURE-AND-EMERGENCIES.md](04-SAFETY-MEDICINES-CULTURE-AND-EMERGENCIES.md) to audit restricted Chinese medicines, check DJI drone laws, navigate tipping and cultural taboos, defeat street scams, and master the `中国领事` emergency passport replacement workflow.
