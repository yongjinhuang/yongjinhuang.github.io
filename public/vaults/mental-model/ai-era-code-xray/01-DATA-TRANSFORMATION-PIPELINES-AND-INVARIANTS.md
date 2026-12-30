# Every Program Is a Data Pipeline Guarded by Invariants

> [!IMPORTANT]
> **Mental Model Thesis**: Strip away classes, controllers, and dependency injection, and every program boils down to a pipeline of data transformations—your architecture stands or falls on whether invariants are reified once at the perimeter or re-checked anxiously inside every function.

---

## 1. Imperative Shell, Functional Core

Beginners read code as a tangle of objects messaging each other. Experienced engineers peel back those nouns and see a **refinery**: raw, hostile bytes enter at the edge, narrow into canonical domain values, flow through pure deterministic functions, and emit effects at the exit seam.

When AI agents generate feature code without guidance, they routinely produce **shotgun validation**—scattering `if (!user?.id) return null` and broad `try/catch` blocks across six layers. Those defensive checks masquerade as safety while actually papering over a fatal flaw: downstream functions still cannot trust their inputs, so `null`, `NaN`, and negative quantities leak deeper until calculations silently corrupt or grind to a halt.

```html preview title="Shotgun Validation vs. Parse, Don't Validate"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Shotgun Validation vs. Parse, Don&#x27;t Validate</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">BLUEPRINT 1.1 · INVARIANT ARCHITECTURE</p>
    <h1>Shotgun Validation vs. Parse, Don&#x27;t Validate</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1040 408" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="parse-dont-validate-title parse-dont-validate-desc">
        <title id="parse-dont-validate-title">Shotgun Validation vs. Parse, Don&#x27;t Validate</title>
        <desc id="parse-dont-validate-desc">Contrasts scattered defensive checks that leak silent drift against a hard perimeter parser guarding a pure deterministic core.</desc>
        <defs>
          <pattern id="parse-dont-validate-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="parse-dont-validate-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="parse-dont-validate-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="parse-dont-validate-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="parse-dont-validate-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#parse-dont-validate-dots)" opacity="0.55"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Anti-pattern shotgun validation chain">
        <rect class="dd-zone" x="24" y="20" width="992" height="136" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.9" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="36" y="24" width="368" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="220" y="33" fill="#5a6580" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">ANTI-PATTERN · SHOTGUN VALIDATION SCATTERED ACROSS 6 FUNCTIONS</text>
        <line class="dd-line-muted" x1="164" y1="96" x2="196" y2="96" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="4,3" marker-end="url(#parse-dont-validate-arrow)"/>
        <line class="dd-line-muted" x1="312" y1="96" x2="344" y2="96" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="4,3" marker-end="url(#parse-dont-validate-arrow)"/>
        <line class="dd-line-muted" x1="460" y1="96" x2="492" y2="96" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="4,3" marker-end="url(#parse-dont-validate-arrow)"/>
        <line class="dd-line-muted" x1="608" y1="96" x2="640" y2="96" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="4,3" marker-end="url(#parse-dont-validate-arrow)"/>
        <line class="dd-line-accent" x1="756" y1="96" x2="788" y2="96" stroke="#bf4520" stroke-width="1.1" stroke-dasharray="4,3" marker-end="url(#parse-dont-validate-arrow-accent)"/>
        <rect class="dd-mask" x="44" y="64" width="120" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="44" y="64" width="120" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.1"/>
        <rect class="dd-tag-soft" x="128" y="70" width="28" height="13" rx="2" fill="none" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="142.0" y="79.5" fill="#5a6580" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.10em">RAW</text>
        <text class="dd-txt-ink" x="104" y="98" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Raw JSON</text>
        <text class="dd-txt-muted" x="104" y="112" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">any | undefined</text>
        <rect class="dd-mask" x="196" y="64" width="116" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-optional" x="196" y="64" width="116" height="64" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1.1" stroke-dasharray="4,3"/>
        <text class="dd-txt-ink" x="254" y="94" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">fn1: ctrl()</text>
        <text class="dd-txt-muted" x="254" y="109" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">if (!x) ??</text>
        <rect class="dd-mask" x="344" y="64" width="116" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-optional" x="344" y="64" width="116" height="64" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1.1" stroke-dasharray="4,3"/>
        <text class="dd-txt-ink" x="402" y="94" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">fn2: auth()</text>
        <text class="dd-txt-muted" x="402" y="109" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">try / catch</text>
        <rect class="dd-mask" x="492" y="64" width="116" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-optional" x="492" y="64" width="116" height="64" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1.1" stroke-dasharray="4,3"/>
        <text class="dd-txt-ink" x="550" y="94" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">fn3: price()</text>
        <text class="dd-txt-muted" x="550" y="109" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">amt || 0</text>
        <rect class="dd-mask" x="640" y="64" width="116" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-optional" x="640" y="64" width="116" height="64" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1.1" stroke-dasharray="4,3"/>
        <text class="dd-txt-ink" x="698" y="94" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">fn4: tax()</text>
        <text class="dd-txt-muted" x="698" y="109" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">isNaN(x)?</text>
        <rect class="dd-mask" x="788" y="64" width="208" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-security" x="788" y="64" width="208" height="64" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1.1" stroke-dasharray="4,4"/>
        <rect class="dd-tag-focal" x="956" y="70" width="32" height="13" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="972.0" y="79.5" fill="#bf4520" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.10em">LEAK</text>
        <text class="dd-txt-ink" x="892" y="98" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">fn5..6: Silent Drift</text>
        <text class="dd-txt-muted" x="892" y="112" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Unverified DB Write</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Untrusted input at invariant perimeter">
        <rect class="dd-zone" x="24" y="176" width="992" height="168" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.9"/>
        <rect class="dd-mask" x="36" y="180" width="444" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="258" y="189" fill="#5a6580" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">INVARIANT ARCHITECTURE · PARSE, DON&#x27;T VALIDATE (HARD PERIMETER + PURE CORE)</text>
        <rect class="dd-mask" x="44" y="240" width="124" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="44" y="240" width="124" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.1"/>
        <rect class="dd-tag-soft" x="132" y="246" width="28" height="13" rx="2" fill="none" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="146.0" y="255.5" fill="#5a6580" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.10em">RAW</text>
        <text class="dd-txt-ink" x="106" y="274" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Untrusted</text>
        <text class="dd-txt-muted" x="106" y="288" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">unknown bytes</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Hard perimeter gate parsing and early 422 rejection">
        <line class="dd-line-accent" x1="168" y1="272" x2="216" y2="272" stroke="#bf4520" stroke-width="1.5" marker-end="url(#parse-dont-validate-arrow-accent)"/>
        <rect class="dd-mask" x="216" y="232" width="168" height="80" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="216" y="232" width="168" height="80" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.4"/>
        <rect class="dd-tag-focal" x="344" y="238" width="32" height="13" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="360.0" y="247.5" fill="#bf4520" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.10em">GATE</text>
        <text class="dd-txt-accent" x="300" y="264" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Perimeter Gate</text>
        <text class="dd-txt-muted" x="300" y="278" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">parse(raw)</text>
        <text class="dd-txt-soft" x="300" y="291" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Reject 422 Early</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Pure deterministic core with typed domain values">
        <rect class="dd-zone" x="448" y="208" width="548" height="116" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.9"/>
        <rect class="dd-mask" x="460" y="212" width="296" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="608" y="221" fill="#5a6580" font-size="7.5" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">PURE DETERMINISTIC CORE · ZERO DEFENSIVE BRANCHES</text>
        <line class="dd-line-accent" x1="384" y1="272" x2="468" y2="272" stroke="#bf4520" stroke-width="1.5" marker-end="url(#parse-dont-validate-arrow-accent)"/>
        <line class="dd-line-link" x1="616" y1="272" x2="648" y2="272" stroke="#2e5aa8" stroke-width="1.5" marker-end="url(#parse-dont-validate-arrow-link)"/>
        <line class="dd-line-link" x1="796" y1="272" x2="828" y2="272" stroke="#2e5aa8" stroke-width="1.5" marker-end="url(#parse-dont-validate-arrow-link)"/>
        <rect class="dd-mask" x="396" y="250" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="416" y="259" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TYPED</text>
        <rect class="dd-mask" x="468" y="244" width="148" height="56" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="468" y="244" width="148" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.1"/>
        <text class="dd-txt-ink" x="542" y="270" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">enrich(ValidCmd)</text>
        <text class="dd-txt-muted" x="542" y="285" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Total Domain Type</text>
        <rect class="dd-mask" x="648" y="244" width="148" height="56" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="648" y="244" width="148" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.1"/>
        <text class="dd-txt-ink" x="722" y="270" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">compute(Priced)</text>
        <text class="dd-txt-muted" x="722" y="285" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pure Arithmetic</text>
        <rect class="dd-mask" x="828" y="244" width="148" height="56" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="828" y="244" width="148" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.1"/>
        <text class="dd-txt-ink" x="902" y="270" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">serialize(Event)</text>
        <text class="dd-txt-muted" x="902" y="285" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Verified Output</text>
        </g>
        <line class="dd-rule" x1="24" y1="364" x2="1016" y2="364" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="24" y="384" fill="#5a6580" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em">LEGEND</text>
        <rect class="dd-box-focal" x="92" y="375" width="16" height="12" rx="3" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="114" y="384" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Hard perimeter gate</text>
        <rect class="dd-box-optional" x="242" y="375" width="16" height="12" rx="3" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1.1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="264" y="384" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Scattered ad-hoc check</text>
        <rect class="dd-box-security" x="408" y="375" width="16" height="12" rx="3" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1.1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="430" y="384" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Unverified state leak</text>
        <rect class="dd-box-backend" x="570" y="375" width="16" height="12" rx="3" fill="#ffffff" stroke="#2d3142" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="592" y="384" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Pure deterministic stage</text>
        <line class="dd-line-muted" x1="748" y1="381" x2="768" y2="381" stroke="#4f5d75" stroke-width="1.3" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="774" y="384" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">Untrusted data leak</text>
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

---

## 2. Live Refinery: Parse-Don't-Validate Conveyor

Watch jagged, untrusted JSON payloads stream toward the `parse()` perimeter gate. While the **Boundary Gate is ON**, valid payloads crystallize into crisp hexagons that glide smoothly through `parse -> enrich -> compute -> serialize`, while malformed payloads deflect off the shield in a burst of sparks. Toggle **Boundary Gate OFF** to watch defensive `try/catch` slop let corrupted shapes poison downstream stages.

```html preview title="Animated Conveyor & Type-Narrowing Refinery"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg-panel: #f8fafc;
    --bg-bar: #f1f5f9;
    --fg-primary: #0f172a;
    --fg-dim: #64748b;
    --border: #cbd5e1;
    --emerald: #059669;
    --emerald-bg: rgba(16, 185, 129, 0.14);
    --rose: #e11d48;
    --rose-bg: rgba(244, 63, 94, 0.14);
    --cyan: #0284c7;
    --amber: #d97706;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-panel: #0b1120;
      --bg-bar: #070d19;
      --fg-primary: #f1f5f9;
      --fg-dim: #94a3b8;
      --border: #1e293b;
      --emerald: #34d399;
      --emerald-bg: rgba(52, 211, 153, 0.16);
      --rose: #fb7185;
      --rose-bg: rgba(251, 113, 133, 0.16);
      --cyan: #38bdf8;
      --amber: #fbbf24;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-panel: #0b1120;
    --bg-bar: #070d19;
    --fg-primary: #f1f5f9;
    --fg-dim: #94a3b8;
    --border: #1e293b;
    --emerald: #34d399;
    --emerald-bg: rgba(52, 211, 153, 0.16);
    --rose: #fb7185;
    --rose-bg: rgba(251, 113, 133, 0.16);
    --cyan: #38bdf8;
    --amber: #fbbf24;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    background: transparent;
    color: var(--fg-primary);
    padding: 4px;
  }

  .refinery {
    background: var(--bg-panel);
    border: 1px solid var(--border);
    border-radius: 14px;
    overflow: hidden;
  }

  .top-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 14px;
    background: var(--bg-bar);
    border-bottom: 1px solid var(--border);
  }

  .gate-toggle {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 7px 13px;
    border-radius: 9px;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    border: 1.5px solid var(--emerald);
    background: var(--emerald-bg);
    color: var(--emerald);
    transition: all 0.18s ease;
  }
  .gate-toggle.off {
    border-color: var(--rose);
    background: var(--rose-bg);
    color: var(--rose);
  }

  .dot-ind {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: currentColor;
  }

  .right-btns {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .action-btn {
    border: 1px solid var(--border);
    background: var(--bg-panel);
    color: var(--fg-primary);
    font-size: 11.5px;
    font-weight: 600;
    padding: 6px 10px;
    border-radius: 8px;
    cursor: pointer;
    transition: border-color 0.15s ease;
  }
  .action-btn:hover { border-color: var(--cyan); }
  .action-btn.burst {
    border-color: var(--amber);
    color: var(--amber);
  }

  .canvas-wrap {
    position: relative;
    width: 100%;
    height: 290px;
    display: block;
  }

  canvas {
    width: 100%;
    height: 100%;
    display: block;
  }

  .telemetry {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    padding: 10px 14px;
    border-top: 1px solid var(--border);
    background: var(--bg-bar);
    font-size: 12px;
  }
  .stat-pill {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 5px 10px;
    border-radius: 8px;
    background: var(--bg-panel);
    border: 1px solid var(--border);
  }
  .stat-pill span { color: var(--fg-dim); font-size: 11px; font-weight: 600; }
  .stat-pill strong {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13px;
  }
</style>
</head>
<body>
<div class="refinery">
  <div class="top-controls">
    <button type="button" class="gate-toggle" id="gateBtn">
      <span class="dot-ind"></span>
      <span id="gateLabel">Boundary Gate: ON (Parse, Don't Validate)</span>
    </button>
    <div class="right-btns">
      <button type="button" class="action-btn" id="rateBtn">Hostile Noise: 35%</button>
      <button type="button" class="action-btn burst" id="burstBtn">⚡ Inject Malformed Burst</button>
    </div>
  </div>

  <div class="canvas-wrap">
    <canvas id="refineryCanvas"></canvas>
  </div>

  <div class="telemetry">
    <div class="stat-pill">
      <span>Refined Clean</span>
      <strong id="cleanCnt" style="color:var(--emerald)">0</strong>
    </div>
    <div class="stat-pill">
      <span>Deflected at Gate (422)</span>
      <strong id="deflectCnt" style="color:var(--cyan)">0</strong>
    </div>
    <div class="stat-pill">
      <span>Downstream Poisoned</span>
      <strong id="poisonCnt" style="color:var(--rose)">0</strong>
    </div>
  </div>
</div>

<script>
(function() {
  var canvas = document.getElementById("refineryCanvas");
  var ctx = canvas.getContext("2d");

  var gateOn = true;
  var corruptRate = 0.35;
  var cleanCount = 0;
  var deflectCount = 0;
  var poisonCount = 0;

  var items = [];
  var sparks = [];
  var stagePoisonFlash = [0, 0, 0, 0];
  var spawnTick = 0;

  var GOOD_LABELS = ['{qty:3}', '{cents:950}', '{sku:"A9"}', '{cur:"USD"}'];
  var BAD_LABELS  = ['{amt:"-5"}', '{uid:null}', '{qty:NaN}', '{cents:0.1}'];

  function isDarkTheme() {
    var root = document.documentElement;
    if (root.dataset.theme === "dark" || root.classList.contains("dark")) return true;
    if (root.dataset.theme === "light") return false;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function resize() {
    var rect = canvas.parentElement.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(320, rect.width) * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  window.addEventListener("message", function() { resize(); });
  resize();

  function spawnPayload(forceBad) {
    var bad = forceBad ? true : Math.random() < corruptRate;
    var jitter = [];
    for (var i = 0; i < 6; i++) {
      jitter.push(bad ? (0.52 + Math.random() * 0.82) : (0.72 + Math.random() * 0.45));
    }
    items.push({
      x: -24,
      y: 145 + (Math.random() - 0.5) * 14,
      vx: 2.05 + Math.random() * 0.35,
      vy: 0,
      rot: Math.random() * Math.PI,
      vrot: (Math.random() - 0.5) * 0.05,
      bad: bad,
      crystallized: 0,
      deflected: false,
      alpha: 1,
      jitter: jitter,
      label: bad ? BAD_LABELS[Math.floor(Math.random() * BAD_LABELS.length)]
                 : GOOD_LABELS[Math.floor(Math.random() * GOOD_LABELS.length)],
      stageHit: [false, false, false, false]
    });
  }

  function emitSparks(x, y, color, count) {
    for (var i = 0; i < count; i++) {
      var ang = -Math.PI * 0.85 + Math.random() * Math.PI * 1.7;
      var spd = 1.8 + Math.random() * 4.2;
      sparks.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd - 1.2,
        vy: Math.sin(ang) * spd,
        life: 1,
        color: color
      });
    }
  }

  function drawShape(it, stageIdx, dark) {
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate(it.rot);
    ctx.globalAlpha = Math.max(0, it.alpha);

    var r = 16;
    var c = it.crystallized;
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var ang = (Math.PI * 2 * i) / 6;
      var rawMult = it.jitter[i];
      var mult = rawMult * (1 - c) + 1.0 * c;
      var px = Math.cos(ang) * r * mult;
      var py = Math.sin(ang) * r * mult;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    var strokeCol = "#f59e0b";
    var fillCol = "rgba(245, 158, 11, 0.20)";
    if (it.bad && (it.deflected || !gateOn)) {
      strokeCol = "#f43f5e";
      fillCol = "rgba(244, 63, 94, 0.25)";
    } else if (c > 0.4) {
      var palette = ["#0ea5e9", "#8b5cf6", "#10b981", "#eab308"];
      strokeCol = palette[Math.min(3, Math.max(0, stageIdx))];
      fillCol = strokeCol + "2b";
    }

    ctx.fillStyle = fillCol;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = Math.max(0, it.alpha * 0.9);
    ctx.font = "600 9.5px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = it.bad ? "#f43f5e" : (dark ? "#cbd5e1" : "#334155");
    ctx.fillText(it.label, it.x, it.y + 29);
    ctx.restore();
  }

  function updateUI() {
    document.getElementById("cleanCnt").textContent = String(cleanCount);
    document.getElementById("deflectCnt").textContent = String(deflectCount);
    document.getElementById("poisonCnt").textContent = String(poisonCount);
  }

  function frame() {
    var w = canvas.clientWidth || 680;
    var h = canvas.clientHeight || 290;
    var dark = isDarkTheme();

    ctx.clearRect(0, 0, w, h);

    var gateX = Math.round(w * 0.23);
    var stages = [
      { name: "parse()", sub: "ValidCmd", x: gateX, col: "#0ea5e9" },
      { name: "enrich()", sub: "PricedOrder", x: Math.round(w * 0.45), col: "#8b5cf6" },
      { name: "compute()", sub: "LedgerEntry", x: Math.round(w * 0.67), col: "#10b981" },
      { name: "serialize()", sub: "DomainEvent", x: Math.round(w * 0.87), col: "#eab308" }
    ];

    // Conveyor rail
    ctx.strokeStyle = dark ? "#1e293b" : "#cbd5e1";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(12, 145);
    ctx.lineTo(w - 14, 145);
    ctx.stroke();

    ctx.strokeStyle = gateOn ? "rgba(16,185,129,0.32)" : "rgba(244,63,94,0.35)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -(Date.now() / 28) % 16;
    ctx.beginPath();
    ctx.moveTo(12, 145);
    ctx.lineTo(w - 14, 145);
    ctx.stroke();
    ctx.setLineDash([]);

    // Untrusted zone label
    ctx.font = "700 10px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillStyle = dark ? "#94a3b8" : "#64748b";
    ctx.textAlign = "left";
    ctx.fillText("UNTRUSTED INPUT STREAM", 14, 26);

    ctx.textAlign = "right";
    ctx.fillStyle = gateOn ? "#10b981" : "#f43f5e";
    ctx.fillText(gateOn ? "PURE CORE · INVARIANTS GUARANTEED" : "UNPROTECTED CORE · DEFENSIVE SLOP", w - 14, 26);

    // Draw stage gates & nodes
    for (var s = 0; s < stages.length; s++) {
      var st = stages[s];
      var flash = stagePoisonFlash[s];
      if (flash > 0) stagePoisonFlash[s] = Math.max(0, flash - 0.03);

      var boxW = Math.min(104, Math.max(76, w * 0.14));
      var boxH = 128;
      var bx = st.x - boxW / 2;
      var by = 81;

      if (s === 0) {
        // Perimeter Laser Shield
        ctx.save();
        ctx.strokeStyle = gateOn ? "#0ea5e9" : "rgba(244,63,94,0.35)";
        ctx.lineWidth = gateOn ? 3 : 1.5;
        if (!gateOn) ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(gateX, 46);
        ctx.lineTo(gateX, 246);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = flash > 0.05
        ? "rgba(244, 63, 94, " + (0.12 + flash * 0.28).toFixed(2) + ")"
        : (dark ? "rgba(15, 23, 42, 0.78)" : "rgba(255, 255, 255, 0.82)");
      ctx.strokeStyle = flash > 0.05 ? "#f43f5e" : (s === 0 && !gateOn ? "#f43f5e" : st.col);
      ctx.lineWidth = s === 0 && gateOn ? 2.2 : 1.4;

      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.font = "700 11px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillStyle = flash > 0.05 ? "#f43f5e" : st.col;
      ctx.fillText(st.name, st.x, by + 22);

      ctx.font = "600 9.5px -apple-system, sans-serif";
      ctx.fillStyle = dark ? "#94a3b8" : "#64748b";
      ctx.fillText(flash > 0.15 ? "POISONED!" : st.sub, st.x, by + boxH - 12);
    }

    // Quarantine bin label
    ctx.textAlign = "center";
    ctx.font = "700 9.5px ui-monospace, monospace";
    ctx.fillStyle = gateOn ? "#0ea5e9" : (dark ? "#475569" : "#94a3b8");
    ctx.fillText(gateOn ? "▼ 422 QUARANTINE CHUTE" : "▼ GATE BYPASSED", gateX, 268);

    // Spawn cadence
    spawnTick++;
    if (spawnTick >= 46) {
      spawnTick = 0;
      spawnPayload(false);
    }

    // Update & render payloads
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      it.x += it.vx;
      it.y += it.vy;
      it.rot += it.vrot;

      if (!it.deflected && it.x >= gateX - 10 && !it.stageHit[0]) {
        it.stageHit[0] = true;
        if (it.bad && gateOn) {
          it.deflected = true;
          it.vx = -1.3 - Math.random() * 0.8;
          it.vy = 2.6 + Math.random() * 1.2;
          it.vrot = 0.14;
          deflectCount++;
          updateUI();
          emitSparks(gateX - 6, it.y, "#f43f5e", 13);
        } else if (it.bad && !gateOn) {
          stagePoisonFlash[0] = 1;
          emitSparks(gateX, it.y, "#f43f5e", 7);
        } else {
          emitSparks(gateX, it.y, "#0ea5e9", 6);
        }
      }

      if (!it.deflected && !it.bad && it.x > gateX - 8) {
        it.crystallized = Math.min(1, it.crystallized + 0.08);
        it.vrot *= 0.9;
        it.y += (145 - it.y) * 0.12;
      }

      // Downstream stage interactions
      var curStage = 0;
      for (var k = 1; k < stages.length; k++) {
        if (it.x >= stages[k].x) {
          curStage = k;
          if (!it.stageHit[k] && !it.deflected) {
            it.stageHit[k] = true;
            if (it.bad) {
              stagePoisonFlash[k] = 1;
              emitSparks(stages[k].x, it.y, "#f43f5e", 9);
              if (k === 2) {
                poisonCount++;
                updateUI();
              }
            }
          }
        }
      }

      if (it.deflected) {
        it.vy += 0.12;
        if (it.y > 235) it.alpha -= 0.06;
      } else if (it.x > w + 22) {
        if (!it.bad) {
          cleanCount++;
          updateUI();
        }
        it.alpha = 0;
      }

      drawShape(it, curStage, dark);
      if (it.alpha <= 0 || it.y > h + 40) {
        items.splice(i, 1);
      }
    }

    // Sparks
    for (var p = sparks.length - 1; p >= 0; p--) {
      var sp = sparks[p];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.life -= 0.045;
      if (sp.life <= 0) {
        sparks.splice(p, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = sp.life;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    requestAnimationFrame(frame);
  }

  var gateBtn = document.getElementById("gateBtn");
  var gateLabel = document.getElementById("gateLabel");
  gateBtn.addEventListener("click", function() {
    gateOn = !gateOn;
    gateBtn.classList.toggle("off", !gateOn);
    gateLabel.textContent = gateOn
      ? "Boundary Gate: ON (Parse, Don't Validate)"
      : "Boundary Gate: OFF (Defensive Try/Catch Slop)";
  });

  var rateBtn = document.getElementById("rateBtn");
  rateBtn.addEventListener("click", function() {
    corruptRate = corruptRate < 0.4 ? 0.65 : 0.35;
    rateBtn.textContent = "Hostile Noise: " + Math.round(corruptRate * 100) + "%";
  });

  document.getElementById("burstBtn").addEventListener("click", function() {
    for (var b = 0; b < 4; b++) {
      setTimeout(function() { spawnPayload(true); }, b * 140);
    }
  });

  spawnPayload(false);
  requestAnimationFrame(frame);
})();
</script>
</body>
</html>
```

---

## 3. Domain Type Refinement: Narrowing the Witness

What separates `validate(x): void` from `parse(x): ValidatedCommand`? Validation checks a predicate and **throws away the proof**, forcing every caller down the call stack to take it on faith. Parsing narrows an untrusted input into a tighter type that **carries its own invariant witness** forward.

```html preview title="Domain Type Refinement: Narrowing the Witness"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Domain Type Refinement: Narrowing the Witness</title>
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
      --motion-total: 2800ms;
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
      max-width: 1448px;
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
    svg { display: block; width: 100%; min-width: 1448px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Mental Model</p>
    <h1>Domain Type Refinement: Narrowing the Witness</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1448 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-data-transformation-pipelines-and-0-title 01-data-transformation-pipelines-and-0-desc">
        <title id="01-data-transformation-pipelines-and-0-title">Domain Type Refinement: Narrowing the Witness</title>
        <desc id="01-data-transformation-pipelines-and-0-desc">Architecture diagram for 3. Domain Type Refinement: Narrowing the Witness illustrating relationships across RawPayload (unknown JSON), Perimeter parse(), ValidationFailure (422 Typed Error), ValidatedCommand (PositiveCen</desc>
        <defs>
          <pattern id="01-data-transformation-pipelines-and-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-data-transformation-pipelines-and-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-data-transformation-pipelines-and-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-data-transformation-pipelines-and-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-data-transformation-pipelines-and-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-data-transformation-pipelines-and-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 264,148 H 281 Q 284,148 284,151 V 151 Q 284,154 287,154 H 356" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-data-transformation-pipelines-and-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 516,139 H 528 Q 536,139 536,131 V 108 Q 536,100 544,100 H 624" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-data-transformation-pipelines-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 516,161 H 544 Q 552,161 552,169 V 184 Q 552,192 560,192 H 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-data-transformation-pipelines-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 832,196 H 844 Q 852,196 852,188 V 152 Q 852,144 860,144 H 924" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-data-transformation-pipelines-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 1084,158 H 1096 Q 1104,158 1104,150 V 144 Q 1104,136 1112,136 H 1176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-data-transformation-pipelines-and-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 264,148 H 281 Q 284,148 284,151 V 151 Q 284,154 287,154 H 356"/>
        <rect class="dd-mask" x="519" y="81" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="569" y="90" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MALFORMED / OUT…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: RawPayload (unknown JSON)">
          <rect class="dd-mask" x="48" y="120" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="120" width="216" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="156" y="152" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RawPayload (unknown JSON)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Perimeter parse()">
          <rect class="dd-mask" x="356" y="112" width="160" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="356" y="112" width="160" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="364" y="118" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="384" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="436" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Perimeter parse()</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: ValidationFailure (422 Typed Error), ValidatedCommand (PositiveCents, A">
          <rect class="dd-mask" x="624" y="72" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="624" y="72" width="196" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="722" y="97" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ValidationFailure (422</text>
          <text class="dd-txt-ink" x="722" y="112" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Typed Error)</text>
          <rect class="dd-mask" x="608" y="164" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="608" y="164" width="224" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="720" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ValidatedCommand</text>
          <text class="dd-txt-ink" x="720" y="204" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(PositiveCents, AccountId)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: DomainEvent (TransferSettled)">
          <rect class="dd-mask" x="924" y="120" width="160" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="924" y="120" width="160" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1004" y="145" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DomainEvent</text>
          <text class="dd-txt-ink" x="1004" y="160" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(TransferSettled)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: ViewProjection (Read DTO)">
          <rect class="dd-mask" x="1176" y="120" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1176" y="120" width="216" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1284" y="152" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ViewProjection (Read DTO)</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1408" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>5</span> of 5</span>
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

<tabs>
  <tab title="Surface Syntax Illusion (Defensive Slop)">

```ts
// Every layer distrusts its caller and papers over corruption with fallbacks
export function settleOrder(raw: any) {
  const cents = Number(raw?.amountCents) || 0; // "-50" or NaN silently mutates!
  if (!raw?.accountId) return null;            // forces nullable checks upstream
  const fee = Math.round(cents * 0.029);
  return cents > 0 ? { net: cents - fee } : { net: 0 };
}
```

  </tab>
  <tab title="Underlying Invariant Reality (Parse at Perimeter)">

```ts
// Branded domain type reifies the invariant once at the boundary airlock
type PositiveCents = number & { readonly __brand: 'PositiveCents' };

export function parseCents(raw: unknown): PositiveCents {
  if (typeof raw !== 'number' || !Number.isSafeInteger(raw) || raw <= 0) {
    throw new DomainParseError('Expected positive integer cents');
  }
  return raw as PositiveCents;
}

// Pure core: total function, zero null checks, deterministic under all inputs
export const computeNet = (gross: PositiveCents): number =>
  gross - Math.round(gross * 0.029);
```

  </tab>
</tabs>

---

## 4. Three Laws of Invariant-Driven Pipelines

| Pipeline Law | What Breaks Without It | Structural Guarantee Under the Hood |
| :--- | :--- | :--- |
| **1. Narrow at the Perimeter** | Nullable fields and stringly-typed numbers infect every helper | Invalid payloads never instantiate canonical domain types |
| **2. Keep Interior Stages Total** | Mid-pipeline exceptions leave half-mutated objects in memory | Every valid input maps deterministically to a valid output |
| **3. Push Side Effects to the Edges** | Interleaved `fetch` and business math defy replay and unit tests | Pure stages commute cleanly and test in microseconds without mocks |

> [!TIP]
> **X-Ray Litmus Test**: Open any core domain module in your repository. If more than two lines inside a business calculation check for `null`, `undefined`, or `typeof === 'string'`, your perimeter airlock has a leaky abstraction—move the narrowing upstream until the core becomes an irreducible algebraic pipeline.

---

## 5. Where Pipelines Meet State Topology

Narrowing data in motion solves half of accidental complexity. The other half erupts when data **at rest** is modeled as loose boolean flags that drift out of lockstep—next, see how to collapse impossible flag combinations in [Collapsing Boolean Soup into Finite State Machines](./02-STATE-SPACE-EXPLOSION-AND-IMPOSSIBLE-STATES.md), or step back to [Syntax Dies, Mental Models Compound](./00-README.md) and [Reading Code Across Time: Async Seams & Idempotency](./03-TIME-ORDERING-AND-FAILURE-AT-EVERY-SEAM.md).
