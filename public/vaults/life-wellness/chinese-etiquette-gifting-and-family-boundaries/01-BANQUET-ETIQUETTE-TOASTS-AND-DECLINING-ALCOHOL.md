# Private-Room Banquet Etiquette, Sincere Toasts & Declining Alcohol

> **Core Goal**: Walk into any Chinese round-table private dining room (`包厢圆桌`)—family elders' gathering, meeting partner's relatives, mentor reunion, or executive dinner—knowing in **3 seconds** where everyone sits, how to order a balanced feast, how to give a crisp 15-second toast, and how to **drink zero drops of alcohol (`滴酒不沾`) while making the host feel completely respected**.

---

## 1. Round-Table Seating Geometry (`中式包厢座次几何学`)

When entering a private room, **never sit down immediately in the largest chair facing the door** unless you are the senior elder or guest of honor! Locate two physical anchors—the **Room Door (`包厢门`)** and the **Window / Landscape Painting (`主背景墙/景观窗`)**:

```html preview title="Round-Table Seating Geometry (中式包厢座次几何学)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Round-Table Seating Geometry (中式包厢座次几何学)</title>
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
    <h1>Round-Table Seating Geometry (中式包厢座次几何学)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 604" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-banquet-etiquette-toasts-and-decl-0-title 01-banquet-etiquette-toasts-and-decl-0-desc">
        <title id="01-banquet-etiquette-toasts-and-decl-0-title">Round-Table Seating Geometry (中式包厢座次几何学)</title>
        <desc id="01-banquet-etiquette-toasts-and-decl-0-desc">1. Round-Table Seating Geometry (中式包厢座次几何学)：Architecture图，展示 Private Room Entrance Door (包厢门) Waitstaff Serving Channel, 6 o'clock (Near Door): Junior / Co-Host / Bill-Payer ('副陪 / 买单茶水位') Easy to Step Out, Greet Latecom</desc>
        <defs>
          <pattern id="01-banquet-etiquette-toasts-and-decl-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-banquet-etiquette-toasts-and-decl-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-banquet-etiquette-toasts-and-decl-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-banquet-etiquette-toasts-and-decl-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-banquet-etiquette-toasts-and-decl-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-banquet-etiquette-toasts-and-decl-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 340,140 V 164 Q 340,172 348,172 H 728 Q 736,172 736,180 V 348 Q 736,356 728,356 H 535 Q 527,356 527,364 V 432" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-banquet-etiquette-toasts-and-decl-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 567,152 V 180 Q 567,188 559,188 H 342 Q 334,188 334,196 V 248" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-banquet-etiquette-toasts-and-decl-0-arrow)"/>
        <path class="dd-line-muted" d="M 637,152 V 196 Q 637,204 629,204 H 608 Q 600,204 600,212 V 248" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-banquet-etiquette-toasts-and-decl-0-arrow)"/>
        <path class="dd-line-muted" d="M 330,336 V 364 Q 330,372 338,372 H 409 Q 417,372 417,380 V 432" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-banquet-etiquette-toasts-and-decl-0-arrow)"/>
        <path class="dd-line-muted" d="M 604,336 V 380 Q 604,388 596,388 H 533 a 6,6 0 0,0 -12,0 H 480 Q 472,388 472,396 V 432" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-banquet-etiquette-toasts-and-decl-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 340,140 V 164 Q 340,172 348,172 H 728 Q 736,172 736,180 V 348 Q 736,356 728,356 H 535 Q 527,356 527,364 V 432"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Private Room Entrance Door (包厢门), 12 o&#x27;clock (Facing Door, Back to Main">
          <rect class="dd-mask" x="228" y="56" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="228" y="56" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="236" y="62" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="250" y="71" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="340" y="94" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Private Room Entrance Door</text>
          <text class="dd-txt-ink" x="340" y="109" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(包厢门)</text>
          <text class="dd-txt-muted" x="340" y="127" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Waitstaff Serving Channel</text>
          <rect class="dd-mask" x="492" y="48" width="220" height="104" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="492" y="48" width="220" height="104" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="500" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="518" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="602" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">12 o&#x27;clock (Facing Door,</text>
          <text class="dd-txt-ink" x="602" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Back to Main Wall):</text>
          <text class="dd-txt-muted" x="602" y="120" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Host / Senior Elder (&#x27;主座</text>
          <text class="dd-txt-muted" x="602" y="135" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">/ 东道主&#x27;)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 11 o&#x27;clock (Host&#x27;s Right Hand - &#x27;以右为尊&#x27;):, 1 o&#x27;clock (Host&#x27;s Left Hand):">
          <rect class="dd-mask" x="224" y="248" width="220" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="224" y="248" width="220" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="232" y="254" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="246" y="263" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="334" y="287" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">11 o&#x27;clock (Host&#x27;s Right</text>
          <text class="dd-txt-ink" x="334" y="302" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Hand - &#x27;以右为尊&#x27;):</text>
          <text class="dd-txt-muted" x="334" y="320" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">#1 Guest of Honor (&#x27;主宾&#x27;)</text>
          <rect class="dd-mask" x="484" y="248" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="484" y="248" width="232" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="492" y="254" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="506" y="263" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="600" y="287" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1 o&#x27;clock (Host&#x27;s Left</text>
          <text class="dd-txt-ink" x="600" y="302" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hand):</text>
          <text class="dd-txt-muted" x="600" y="320" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">#2 Guest of Honor (&#x27;副主宾&#x27;)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 6 o&#x27;clock (Near Door):">
          <rect class="dd-mask" x="356" y="432" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="356" y="432" width="232" height="88" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="364" y="438" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="380" y="447" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="472" y="471" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">6 o&#x27;clock (Near Door):</text>
          <text class="dd-txt-muted" x="472" y="489" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Junior / Co-Host /</text>
          <text class="dd-txt-muted" x="472" y="504" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Bill-Payer (&#x27;副陪 / 买单茶水位…</text>
          <text class="dd-wm-accent" x="580" y="514" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <line class="dd-rule" x1="40" y1="552" x2="920" y2="552" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="568" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="580" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="588" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="580" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="588" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="580" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="588" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Fast Mental Rules by Occasion
- **Southern / Shanghai / Modern Business Consensus**: The seat **furthest from and directly facing the door (`正对门居中位`)** is either the **Host (`东道主`)** (with #1 Guest on the Host's right `右手边主宾`) OR yielded directly to the **Senior Elder / #1 Guest (`长辈上座`)** in family dinners.
- **Where a Sharp Young Host / Junior Sits**: Take the `5 o'clock` or `7 o'clock` seat **closest to the door / waiter call bell (`近门跑腿买单位`)**—and remember: **never seat a guest directly in front of the dish-serving gap (`上菜口`) or cold AC vent!**

---

## 2. Hosting & Ordering Math (`点菜公式与买单艺术`)

If you are hosting `N` people, arrive **`15 minutes` early** (check room temperature `24°C`, ask waiter to brew warm tea (`菊花普洱 / 大麦茶`), and pre-select 70% of the menu so guests don't stare at an iPad for 20 minutes):

### 1. Pre-Flight Dietary & Cultural Check (`第一句先问忌口`)
Always ask before ordering a single dish:
- *"大家有没有海鲜过敏、花生/麸质过敏、不吃香菜葱姜，或者清真忌口 (`Halal / 不吃猪肉及猪油`)？"*
- **Cross-Cultural Gold Detail**: In non-Halal Chinese restaurants (`本帮菜/粤菜`), seemingly "vegetable" dishes (`清炒时蔬 / 葱油拌面 / 枣泥酥`) are often stir-fried in **lard (`猪油`)** or pork broth (`高汤`)! When dining with Muslim guests or family, either book a certified Halal / seafood / vegetarian fine-dining venue (`清真餐厅 / 素食米其林如福和慧 / 高端清真粤菜或新疆菜`), or confirm explicitly with the chef (`纯植物油新锅清炒，不放料酒和猪油高汤`).

### 2. The `N` Cold + Hot Dish Balance Formula
- **Total Dish Count**: Roughly **`N` to `N + 1` dishes** (e.g., `6` diners -> `2–3` cold appetizers `冷菜` + `4–5` hot dishes `热菜` + `1` seasonal soup `汤羹` + `1` light dim sum/staple `点心主食`).
- **Structure (`1 硬菜 + 多荤素搭配 + 不重样烹饪法`)**:
  - `1` Centerpiece Signature Dish (`镇桌硬菜`: e.g., steamed yellow croaker/grouper `清蒸东星斑/大黄鱼`, roast duck, or braised beef short ribs—avoid messy shell-on crab/shrimp with bones at formal business dinners!).
  - Mix cooking textures: `蒸 + 清炒 + 红烧/啫啫 + 炖汤` (never order three heavy sweet-braised `浓油赤酱` dishes in a row!).
  - Yield the final `1–2` picks to the senior guest/elder: *"长辈/李老师，我先配了几个店里的招牌清淡菜，您看看再添哪一两个您平时爱吃的？"*

### 3. Invisible Bill Settlement (`无感买单，绝不抢单拉扯`)
- Bind your card or settle via WeChat/Alipay **at the front desk (`去洗手间顺路买单`)** right around the time fruit/dessert is served—zero noisy tug-of-war (`撕扯抢单`) in front of waitstaff.

---

## 3. Micro-Table Details That Signal Upbringing (`细节修养`)

1. **Lazy Susan Turntable (`转盘礼仪`)**: Rotate **clockwise**, slowly; **pause immediately** if anyone's chopsticks are reaching toward a dish! Always rotate the newest hot dish to pause in front of the senior elder / #1 guest first (`新菜先转到长辈/主宾面前`; whole steamed fish head angled respectfully, never pointing straight like a spear if local elders mind `鱼头朝向`, or let waitstaff portion it!).
2. **Pouring Tea (`续茶与叩手礼`)**: Pour to **`70%–80%` full** (`茶满欺人，七分留情`—a `100%` brimming cup scalds fingers!). Keep the teapot spout (`壶嘴`) angled toward empty space, never pointing straight at a person. When someone pours tea for you, lightly tap **two bent fingers (index + middle) twice on the table (`屈指叩茶礼`)** with a nod and quiet *"谢谢"*.
3. **Glass Rim Height (`碰杯低半寸`)**: Hold a wine/tea cup gently with your dominant hand and lightly touch the base (`托杯底`) with two fingers of your left hand; clink your glass rim **`0.5–1 cm` lower** than an elder's or mentor's rim.

---

## 4. Three Zero-Cringe Toast Templates (`真诚不油腻敬酒词`)

Drop all hollow bureaucratic clichés (`"千言万语汇成一句话"`, `"我干了您随意"`). Use the **3-Beat Formula: `[Anchor Moment] + [One Concrete Detail] + [Warm Specific Wish]`** (`<= 20 seconds`):

- **To Partner's Parents / Family Elders (`敬长辈`)**:
  > *"叔叔阿姨，特别开心今天能一起吃这顿饭。平时总听 [伴侣名字] 提起您二老特别开明温暖，今天见着比想象中更亲切——我以茶/酒敬您二位，祝叔叔阿姨身体硬朗，每天都顺心舒坦！"*
- **To a Respected Tech Mentor / Ex-Manager (`敬前辈导师`)**:
  > *"王哥，特别想敬您一杯。当年刚进组做那个网关重构时，您提醒我‘先看监控边界再动手’，这个习惯我受用到现在。祝您今年新业务顺风顺水，也一定多注意休息！"*
- **Hosting Friends / Cross-Team Peers (`东道主开场祝酒`)**:
  > *"平时大家都在各自忙项目，今天难得凑齐。菜都是按大家口味挑的，咱们不劝酒、纯聊天，大家吃好喝舒服——来，一起碰一个！"*

---

## 5. Bulletproof Scripts to Decline Alcohol (`体面挡酒铁律：从第一口就焊死`)

> **Iron Law #1 of Declining Alcohol**: **NEVER drink the first sip (`绝对不能破第一口戒`)!** If you drink Glass #1 for Person A and refuse Person B ten minutes later, Person B *genuinely* feels slighted (`"跟他喝不跟我喝"`). If you hold **`0.0 ml` consistently from Minute 0**, nobody loses face—because your rule applies equally to the CEO and the intern!

### Tier-1 Bulletproof Excuses (Ranked by Unassailable Authority)

| Excuse Strategy | Word-for-Word Script (`态度诚恳、提前亮牌、主动以茶代酒`) | Why Nobody Dares Push Back |
| :--- | :--- | :--- |
| **1. Cephalosporin / Medication Rule (`头孢/服药铁律` — Nuclear Option)** | *(Before waiters even pour wine, flip your wine glass upside-down or fill with tea)*: *"王总/叔叔，实在不好意思提前跟大家报备一下——这两天智齿发炎/支气管炎，早晚都在吃**头孢消炎药**，医嘱死命令滴酒不能沾。今天我全程以热茶陪好大家，心意绝对一分不少！"* | **Disulfiram-like reaction (`双硫仑样反应`)** is universally known across China to cause fatal shock; pressuring someone on cephalosporins carries criminal civil liability (`劝酒担责`)! |
| **2. Couple Pre-Conception (`科学备孕期` — Married / Engaged Gold Card)** | *"各位哥哥姐姐海涵，最近家里领导下了死命令，正在**严格封山育林备孕期**，烟酒一滴不敢碰。我拿茶敬您，等好消息一定给您发喜糖！"* | Elders and leaders *love* hearing family good news—turning a refusal into an auspicious blessing! |
| **3. Designated Chauffeur (`开车接送责任牌`)** | *(Place your car key visibly next to your phone on arrival)*: *"今天晚上我负责当专职司机把大家/家里人安全送回去，交警查得严，我以茶代酒敬您！"* | Drunk driving (`醉驾入刑`) is an untouchable legal red line in Shanghai. |
| **4. Severe Acetaldehyde / Gout / GI Lab Order (`三甲体检医嘱牌`)** | *"前阵子去瑞金/中山复查，尿酸/转氨酶亮红灯（或严重乙醛脱氢酶缺乏，一沾酒心率飙140），医生开了禁酒令。我用浓茶连敬您两杯赔罪！"* | Concrete hospital + biomarker (`转氨酶/心率140`) shuts down *"练练就有酒量"* myths instantly. |
