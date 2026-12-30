# One Equation Behind Twenty Frameworks: UI = f(State)

> [!IMPORTANT] Mental Model Thesis
> Every frontend framework of the past two decades is merely a compiler and scheduling strategy for one irreducible equation: $\text{UI} = f(\text{State})$. When you peel back the surface syntax of JSX, templates, runes, or server streams, every runtime boils down to how cheaply it keeps a mutable pixel tree in lockstep with a canonical state log.

---

## Why Syntax Changes Every Three Years While Physics Never Moves

Frameworks masquerade as competing philosophies, yet under the hood they wrestle with the exact same browser physics: mutating native DOM nodes is stateful and unforgiving, while tearing down and recreating the entire document on every keystroke grinds the main thread to a halt.

Without a single source of truth, imperative code succumbs to a combinatorial explosion of ad-hoc DOM mutations. With $N$ user events and $M$ visual regions, manual wiring demands $N \times M$ imperative pathways—miss a single edge and your badge, list, and checkout button drift out of lockstep.

```html preview title="Imperative Entropy vs. Declarative UI = f(State)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Imperative Entropy vs. Declarative UI = f(State)</title>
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
    svg { display: block; width: 100%; min-width: 1000px; }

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
    <p class="eyebrow">FRONTEND PHYSICS · STATE PROJECTION</p>
    <h1>Imperative Entropy vs. Declarative UI = f(State)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1000 444" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="ui-f-state-comparison-title ui-f-state-comparison-desc">
        <title id="ui-f-state-comparison-title">Imperative Entropy vs. Declarative UI = f(State)</title>
        <desc id="ui-f-state-comparison-desc">Side-by-side comparison of O(N x M) imperative DOM mutation wires against O(N + M) declarative projection through canonical State.</desc>
        <defs>
          <pattern id="ui-f-state-comparison-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="ui-f-state-comparison-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="ui-f-state-comparison-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="ui-f-state-comparison-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="ui-f-state-comparison-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#ui-f-state-comparison-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="20" y="20" width="460" height="360" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="36" y="44" font-family="'Geist Mono', ui-monospace, monospace" font-size="9.5" font-weight="600" letter-spacing="0.10em" fill="#4f5d75">IMPERATIVE ENTROPY · O(N × M) MUTATION WIRES</text>
        <rect class="dd-zone" x="504" y="20" width="476" height="360" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="520" y="44" font-family="'Geist Mono', ui-monospace, monospace" font-size="9.5" font-weight="600" letter-spacing="0.10em" fill="#bf4520">DECLARATIVE PROJECTION · UI = f(STATE)</text>
        <g data-motion-item data-step="1" aria-label="Step 1: Imperative handlers and DOM targets">
        <rect class="dd-mask" x="36" y="64" width="136" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="36" y="64" width="136" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.3"/>
        <text class="dd-txt-ink" x="104.0" y="92" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="11" font-weight="600" fill="#2d3142">onAddClick()</text>
        <text class="dd-txt-muted" x="104.0" y="110" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" fill="#4f5d75">EVENT HANDLER</text>
        <rect class="dd-mask" x="36" y="156" width="136" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="36" y="156" width="136" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.3"/>
        <text class="dd-txt-ink" x="104.0" y="184" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="11" font-weight="600" fill="#2d3142">onFilter()</text>
        <text class="dd-txt-muted" x="104.0" y="202" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" fill="#4f5d75">EVENT HANDLER</text>
        <rect class="dd-mask" x="36" y="248" width="136" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="36" y="248" width="136" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.3"/>
        <text class="dd-txt-ink" x="104.0" y="276" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="11" font-weight="600" fill="#2d3142">onSyncWS()</text>
        <text class="dd-txt-muted" x="104.0" y="294" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" fill="#4f5d75">EVENT HANDLER</text>
        <rect class="dd-mask" x="336" y="64" width="128" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="336" y="64" width="128" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.3"/>
        <text class="dd-txt-ink" x="400.0" y="92" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="11" font-weight="600" fill="#2d3142">#cart-badge</text>
        <text class="dd-txt-muted" x="400.0" y="110" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" fill="#4f5d75">DOM NODE</text>
        <rect class="dd-mask" x="336" y="156" width="128" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="336" y="156" width="128" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.3"/>
        <text class="dd-txt-ink" x="400.0" y="184" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="11" font-weight="600" fill="#2d3142">#item-list</text>
        <text class="dd-txt-muted" x="400.0" y="202" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" fill="#4f5d75">DOM NODE</text>
        <rect class="dd-mask" x="336" y="248" width="128" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="336" y="248" width="128" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.3"/>
        <text class="dd-txt-ink" x="400.0" y="276" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="11" font-weight="600" fill="#2d3142">#empty-cta</text>
        <text class="dd-txt-muted" x="400.0" y="294" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" fill="#4f5d75">DOM NODE</text>
      </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Combinatorial O(N x M) mutation wires">
        <line class="dd-line-muted" x1="172" y1="76" x2="334" y2="76" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#ui-f-state-comparison-arrow)"/>
        <path class="dd-line-muted" d="M 172 96 L 196 96 Q 204 96 204 104 L 204 172 Q 204 180 212 180 L 334 180" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#ui-f-state-comparison-arrow)"/>
        <path class="dd-line-accent" d="M 172 116 L 216 116 Q 224 116 224 124 L 224 268 Q 224 276 232 276 L 334 276" fill="none" stroke="#bf4520" stroke-width="1.2" stroke-dasharray="4,3" marker-end="url(#ui-f-state-comparison-arrow-accent)"/>
        <path class="dd-line-accent" d="M 172 168 L 236 168 Q 244 168 244 160 L 244 116 Q 244 108 252 108 L 334 108" fill="none" stroke="#bf4520" stroke-width="1.2" stroke-dasharray="4,3" marker-end="url(#ui-f-state-comparison-arrow-accent)"/>
        <line class="dd-line-muted" x1="172" y1="196" x2="334" y2="196" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#ui-f-state-comparison-arrow)"/>
        <path class="dd-line-muted" d="M 172 220 L 196 220 Q 204 220 204 228 L 204 296 Q 204 304 212 304 L 334 304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#ui-f-state-comparison-arrow)"/>
        <path class="dd-line-muted" d="M 172 264 L 276 264 Q 284 264 284 256 L 284 136 Q 284 128 292 128 L 334 128" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#ui-f-state-comparison-arrow)"/>
        <path class="dd-line-muted" d="M 172 284 L 296 284 Q 304 284 304 276 L 304 220 Q 304 212 312 212 L 334 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#ui-f-state-comparison-arrow)"/>
        <text class="dd-txt-muted" x="250" y="356" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">1 forgotten dashed wire = phantom UI state drift</text>
      </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Events and network funnel into canonical State">
        <path class="dd-line-muted" d="M 624 128 L 636 128 Q 644 128 644 136 L 644 168 Q 644 176 652 176 L 666 176" fill="none" stroke="#4f5d75" stroke-width="1.3" marker-end="url(#ui-f-state-comparison-arrow)"/>
        <path class="dd-line-muted" d="M 624 256 L 636 256 Q 644 256 644 248 L 644 216 Q 644 208 652 208 L 666 208" fill="none" stroke="#4f5d75" stroke-width="1.3" marker-end="url(#ui-f-state-comparison-arrow)"/>
        <rect class="dd-mask" x="520" y="96" width="104" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="520" y="96" width="104" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.3"/>
        <text class="dd-txt-ink" x="572.0" y="124" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="11" font-weight="600" fill="#2d3142">Events</text>
        <text class="dd-txt-muted" x="572.0" y="142" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" fill="#4f5d75">USER INPUT</text>
        <rect class="dd-mask" x="520" y="224" width="104" height="64" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="520" y="224" width="104" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.3"/>
        <text class="dd-txt-ink" x="572.0" y="252" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="11" font-weight="600" fill="#2d3142">Network</text>
        <text class="dd-txt-muted" x="572.0" y="270" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" fill="#4f5d75">WS / FETCH</text>
        <rect class="dd-mask" x="668" y="152" width="128" height="80" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="668" y="152" width="128" height="80" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.3"/>
        <rect class="dd-tag-focal" x="680" y="162" width="42" height="14" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.9"/>
        <text class="dd-txt-accent" x="701.0" y="172" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#bf4520">STORE</text>
        <text class="dd-txt-ink" x="680" y="194" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">State</text>
        <text class="dd-txt-muted" x="680" y="210" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">Canonical Truth</text>
      </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Pure projection f(State) keeps DOM in sync">
        <line class="dd-line-accent" x1="796" y1="192" x2="834" y2="192" stroke="#bf4520" stroke-width="1.5" marker-end="url(#ui-f-state-comparison-arrow-accent)"/>
        <rect class="dd-mask" x="836" y="140" width="128" height="104" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="836" y="140" width="128" height="104" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.3"/>
        <rect class="dd-tag-ink" x="848" y="150" width="36" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.35)" stroke-width="0.9"/>
        <text class="dd-txt-muted" x="866.0" y="160" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">PURE</text>
        <text class="dd-txt-ink" x="848" y="182" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">f(State)</text>
        <text class="dd-txt-muted" x="848" y="198" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">VDOM / Signals</text>
        <text class="dd-txt-soft" x="848" y="214" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" fill="#5a6580">DOM in sync</text>
        <text class="dd-txt-muted" x="742" y="356" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" fill="#4f5d75">O(N + M) decoupling: state transitions commute</text>
      </g>
        <line class="dd-rule" x1="20" y1="396" x2="980" y2="396" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="20" y="420" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="600" letter-spacing="0.12em" fill="#5a6580">LEGEND</text>
        <rect class="dd-box-input" x="92" y="410" width="16" height="12" rx="3" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="116" y="420" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Event / input</text>
        <rect class="dd-box-focal" x="220" y="410" width="16" height="12" rx="3" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="244" y="420" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Canonical State</text>
        <rect class="dd-box-backend" x="364" y="410" width="16" height="12" rx="3" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="388" y="420" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Pure projection</text>
        <line class="dd-line-accent" x1="504" y1="416" x2="532" y2="416" stroke="#bf4520" stroke-width="1.3" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="540" y="420" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Missed mutation wire</text>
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

## Live Rosetta Stone: Four Compilers Executing One State Mutation

Mutate `cartCount` or switch `filter` below to inspect what actually executes under the hood across all four UI paradigms simultaneously. Click **Unrelated Parent Tick** to see which engines waste work re-evaluating untouched subtrees.

```html preview title="Rosetta Stone Live Compiler: Imperative jQuery vs VDOM Snapshot vs Reactive Signals vs Server Stream"
<style>
  :root {
    --bg-card: rgba(248, 250, 252, 0.92);
    --bg-well: rgba(241, 245, 249, 0.9);
    --ink: var(--docs-fg, #0f172a);
    --ink-head: var(--docs-heading, #020617);
    --ink-muted: var(--docs-muted, #64748b);
    --line: var(--docs-border, rgba(148, 163, 184, 0.35));
    --accent: var(--docs-accent, #0ea5e9);
    --rose: #f43f5e;
    --sky: #0ea5e9;
    --emerald: #10b981;
    --violet: #8b5cf6;
    --amber: #f59e0b;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg-card: rgba(15, 23, 42, 0.78);
      --bg-well: rgba(2, 6, 23, 0.62);
    }
  }
  :root[data-theme="dark"], .dark {
    --bg-card: rgba(15, 23, 42, 0.78);
    --bg-well: rgba(2, 6, 23, 0.62);
  }

  .rosetta {
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    color: var(--ink);
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .ctrl-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 11px 14px;
    border-radius: 12px;
    border: 1px solid var(--line);
    background: var(--bg-card);
  }
  .state-readout {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
  }
  .pill-state {
    padding: 4px 9px;
    border-radius: 7px;
    background: var(--bg-well);
    border: 1px solid var(--line);
    color: var(--ink-head);
    font-weight: 600;
  }
  .pill-state span {
    color: var(--accent);
    font-weight: 800;
  }
  .btn-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .r-btn {
    cursor: pointer;
    padding: 5px 10px;
    border-radius: 7px;
    border: 1px solid var(--line);
    background: var(--bg-well);
    color: var(--ink-head);
    font-size: 12px;
    font-weight: 600;
    transition: transform 0.1s ease, border-color 0.15s ease, background 0.15s ease;
  }
  .r-btn:hover {
    border-color: var(--accent);
  }
  .r-btn:active {
    transform: scale(0.97);
  }
  .r-btn.primary {
    background: rgba(16, 185, 129, 0.15);
    border-color: rgba(16, 185, 129, 0.5);
    color: var(--emerald);
  }
  .r-btn.warn {
    background: rgba(245, 158, 11, 0.14);
    border-color: rgba(245, 158, 11, 0.45);
    color: var(--amber);
  }

  .paradigm-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  @media (max-width: 640px) {
    .paradigm-grid {
      grid-template-columns: 1fr;
    }
  }
  .p-card {
    border-radius: 12px;
    border: 1px solid var(--line);
    background: var(--bg-card);
    padding: 11px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    position: relative;
    overflow: hidden;
  }
  .p-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .p-title {
    font-size: 12.5px;
    font-weight: 750;
    color: var(--ink-head);
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    display: inline-block;
  }
  .p-tag {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    padding: 2px 6px;
    border-radius: 999px;
    border: 1px solid var(--line);
    color: var(--ink-muted);
  }

  .stage {
    background: var(--bg-well);
    border: 1px solid var(--line);
    border-radius: 9px;
    padding: 9px 10px;
    min-height: 112px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 7px;
  }
  .node-row {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    align-items: center;
  }
  .u-node {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    padding: 3px 7px;
    border-radius: 6px;
    border: 1px solid var(--line);
    background: var(--bg-card);
    color: var(--ink-muted);
    transition: all 0.22s ease;
    position: relative;
  }
  .u-node.flash-rose {
    border-color: var(--rose);
    background: rgba(244, 63, 94, 0.2);
    color: var(--ink-head);
    box-shadow: 0 0 0 2px rgba(244, 63, 94, 0.22);
  }
  .u-node.flash-amber {
    border-color: var(--amber);
    background: rgba(245, 158, 11, 0.2);
    color: var(--ink-head);
  }
  .u-node.flash-emerald {
    border-color: var(--emerald);
    background: rgba(16, 185, 129, 0.22);
    color: var(--ink-head);
    box-shadow: 0 0 10px rgba(16, 185, 129, 0.35);
  }
  .u-node.flash-violet {
    border-color: var(--violet);
    background: rgba(139, 92, 246, 0.22);
    color: var(--ink-head);
  }
  .u-node.dormant {
    opacity: 0.58;
  }

  .op-trace {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    color: var(--ink-muted);
    line-height: 1.35;
    min-height: 28px;
  }
  .metrics {
    display: flex;
    justify-content: space-between;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    color: var(--ink-muted);
    border-top: 1px dashed var(--line);
    padding-top: 6px;
  }
  .metrics strong {
    color: var(--ink-head);
  }

  .wire-bar {
    height: 3px;
    border-radius: 999px;
    background: rgba(148, 163, 184, 0.18);
    overflow: hidden;
  }
  .wire-fill {
    height: 100%;
    width: 0%;
    border-radius: 999px;
    transition: width 0.28s ease;
  }
  @keyframes pulseSweep {
    0% { width: 0%; opacity: 1; }
    65% { width: 100%; opacity: 1; }
    100% { width: 100%; opacity: 0.25; }
  }
  .wire-fill.run {
    animation: pulseSweep 0.55s ease forwards;
  }

  .footer-log {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    padding: 7px 11px;
    border-radius: 8px;
    border: 1px solid var(--line);
    background: var(--bg-well);
    color: var(--ink-muted);
    display: flex;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
</style>

<div class="rosetta">
  <div class="ctrl-bar">
    <div class="state-readout">
      <div class="pill-state">cartCount: <span id="st-cart">2</span></div>
      <div class="pill-state">filter: <span id="st-filter">"all"</span></div>
      <div class="pill-state">parentTick: <span id="st-tick">0</span></div>
    </div>
    <div class="btn-row">
      <button type="button" class="r-btn primary" id="btn-add">+ Add Item</button>
      <button type="button" class="r-btn" id="btn-filter">Cycle Filter</button>
      <button type="button" class="r-btn warn" id="btn-tick">Unrelated Parent Tick</button>
      <button type="button" class="r-btn" id="btn-reset">Reset</button>
    </div>
  </div>

  <div class="paradigm-grid">
    <!-- 1. Imperative -->
    <div class="p-card">
      <div class="p-head">
        <div class="p-title"><span class="dot" style="background:var(--rose)"></span>1. Imperative Surgery</div>
        <span class="p-tag">jQuery / Vanilla</span>
      </div>
      <div class="wire-bar"><div class="wire-fill" id="w-imp" style="background:var(--rose)"></div></div>
      <div class="stage">
        <div class="node-row">
          <span class="u-node" id="imp-sel">$('#badge').text()</span>
          <span class="u-node" id="imp-list">$('#list').empty()</span>
          <span class="u-node" id="imp-cta">$('#cta').toggleClass()</span>
        </div>
        <div class="op-trace" id="tr-imp">Ready: ad-hoc event handlers wired manually to selectors.</div>
      </div>
      <div class="metrics">
        <span>Selector Queries: <strong id="m-imp-q">0</strong></span>
        <span>Drift Risk: <strong id="m-imp-r" style="color:var(--rose)">O(N×M)</strong></span>
      </div>
    </div>

    <!-- 2. VDOM -->
    <div class="p-card">
      <div class="p-head">
        <div class="p-title"><span class="dot" style="background:var(--sky)"></span>2. Coarse VDOM Pull</div>
        <span class="p-tag">React Snapshot</span>
      </div>
      <div class="wire-bar"><div class="wire-fill" id="w-vdom" style="background:var(--amber)"></div></div>
      <div class="stage">
        <div class="node-row">
          <span class="u-node" id="vd-app">&lt;ShopApp&gt;</span>
          <span class="u-node" id="vd-hdr">&lt;Header&gt;</span>
          <span class="u-node" id="vd-bdg">&lt;Badge&gt;</span>
          <span class="u-node" id="vd-lst">&lt;ProductList&gt;</span>
          <span class="u-node" id="vd-ftr">&lt;Footer&gt;</span>
        </div>
        <div class="op-trace" id="tr-vdom">Mounted: 5 component fns called once to build initial VDOM.</div>
      </div>
      <div class="metrics">
        <span>Fn Re-runs: <strong id="m-vd-fn">5</strong></span>
        <span>DOM Commits: <strong id="m-vd-dom">1</strong></span>
      </div>
    </div>

    <!-- 3. Fine-Grained Signals -->
    <div class="p-card">
      <div class="p-head">
        <div class="p-title"><span class="dot" style="background:var(--emerald)"></span>3. Fine-Grained Signals</div>
        <span class="p-tag">Solid / Svelte 5</span>
      </div>
      <div class="wire-bar"><div class="wire-fill" id="w-sig" style="background:var(--emerald)"></div></div>
      <div class="stage">
        <div class="node-row">
          <span class="u-node dormant" id="sg-app">&lt;ShopApp&gt; (0×)</span>
          <span class="u-node" id="sg-cart">signal:cart</span>
          <span class="u-node" id="sg-flt">signal:filter</span>
          <span class="u-node" id="sg-txt">TextNode(#badge)</span>
          <span class="u-node" id="sg-rows">For(&lt;Row&gt;)</span>
        </div>
        <div class="op-trace" id="tr-sig">Mounted: components ran 1× and vanished; signal edges armed.</div>
      </div>
      <div class="metrics">
        <span>Component Re-runs: <strong id="m-sg-fn" style="color:var(--emerald)">0</strong></span>
        <span>DOM Patches: <strong id="m-sg-dom">0</strong></span>
      </div>
    </div>

    <!-- 4. RSC + Islands -->
    <div class="p-card">
      <div class="p-head">
        <div class="p-title"><span class="dot" style="background:var(--violet)"></span>4. Server Stream + Island</div>
        <span class="p-tag">RSC / Astro</span>
      </div>
      <div class="wire-bar"><div class="wire-fill" id="w-rsc" style="background:var(--violet)"></div></div>
      <div class="stage">
        <div class="node-row">
          <span class="u-node dormant" id="rs-srv">Server:&lt;Shell&gt; 0KB</span>
          <span class="u-node" id="rs-str">RSC Flight Stream</span>
          <span class="u-node" id="rs-isl">Island:&lt;CartBtn&gt; 4KB</span>
        </div>
        <div class="op-trace" id="tr-rsc">f_client(f_server(DB)): static shell never hydrated on browser.</div>
      </div>
      <div class="metrics">
        <span>Server Flights: <strong id="m-rs-srv">1</strong></span>
        <span>Island Updates: <strong id="m-rs-isl">0</strong></span>
      </div>
    </div>
  </div>

  <div class="footer-log">
    <span id="global-trace">Click "+ Add Item" or "Unrelated Parent Tick" to compare execution blast radius.</span>
    <span>UI = f(State) Telemetry</span>
  </div>
</div>

<script>
  (function () {
    var filters = ['all', 'in-stock', 'sale'];
    var state = { cart: 2, filterIdx: 0, tick: 0 };
    var stats = { impQ: 0, vdFn: 5, vdDom: 1, sgDom: 0, rsSrv: 1, rsIsl: 0 };

    var pendingTimer = 0;

    function $(id) { return document.getElementById(id); }

    function pulseWire(id) {
      var el = $(id);
      if (!el) return;
      el.classList.remove('run');
      void el.offsetWidth;
      el.classList.add('run');
    }

    function flashNodes(ids, cls, ms) {
      ids.forEach(function (id) {
        var el = $(id);
        if (!el) return;
        if (el._flashTimer) clearTimeout(el._flashTimer);
        el.classList.remove('flash-rose', 'flash-amber', 'flash-emerald', 'flash-violet');
        void el.offsetWidth;
        el.classList.add(cls);
        el._flashTimer = setTimeout(function () {
          el.classList.remove(cls);
          el._flashTimer = 0;
        }, ms || 520);
      });
    }

    function syncReadout() {
      $('st-cart').textContent = String(state.cart);
      $('st-filter').textContent = '"' + filters[state.filterIdx] + '"';
      $('st-tick').textContent = String(state.tick);
      $('m-imp-q').textContent = String(stats.impQ);
      $('m-vd-fn').textContent = String(stats.vdFn);
      $('m-vd-dom').textContent = String(stats.vdDom);
      $('m-sg-dom').textContent = String(stats.sgDom);
      $('m-rs-srv').textContent = String(stats.rsSrv);
      $('m-rs-isl').textContent = String(stats.rsIsl);
    }

    $('btn-add').addEventListener('click', function () {
      state.cart += 1;
      stats.impQ += 2;
      stats.vdFn += 5;
      stats.vdDom += 1;
      stats.sgDom += 1;
      stats.rsIsl += 1;

      pulseWire('w-imp');
      pulseWire('w-vdom');
      pulseWire('w-sig');
      pulseWire('w-rsc');

      if (pendingTimer) clearTimeout(pendingTimer);
      flashNodes(['imp-sel', 'imp-cta'], 'flash-rose', 550);
      flashNodes(['vd-app', 'vd-hdr', 'vd-lst', 'vd-ftr'], 'flash-amber', 480);
      pendingTimer = setTimeout(function () { flashNodes(['vd-bdg'], 'flash-emerald', 600); }, 140);
      flashNodes(['sg-cart', 'sg-txt'], 'flash-emerald', 620);
      flashNodes(['rs-isl'], 'flash-emerald', 620);

      $('tr-imp').textContent = 'Mutated #badge & #cta manually; hope nobody forgot #mini-drawer!';
      $('tr-vdom').textContent = 'Re-ran all 5 component fns (amber), diffed VDOM, committed 1 <Badge> text patch.';
      $('tr-sig').textContent = 'Direct O(1) jump: signal:cart -> TextNode.data = "' + state.cart + '". Zero fn calls.';
      $('tr-rsc').textContent = 'Hydrated 4KB <CartBtn> island updated locally; 0KB server shell untouched.';
      $('global-trace').textContent = 'Action [cartCount++]: VDOM re-executed 5 functions to patch 1 node; Signals patched 1 text node directly.';
      syncReadout();
    });

    $('btn-filter').addEventListener('click', function () {
      state.filterIdx = (state.filterIdx + 1) % filters.length;
      var fName = filters[state.filterIdx];
      stats.impQ += 3;
      stats.vdFn += 5;
      stats.vdDom += 3;
      stats.sgDom += 2;
      stats.rsSrv += 1;

      pulseWire('w-imp');
      pulseWire('w-vdom');
      pulseWire('w-sig');
      pulseWire('w-rsc');

      if (pendingTimer) clearTimeout(pendingTimer);
      flashNodes(['imp-list', 'imp-cta'], 'flash-rose', 550);
      flashNodes(['vd-app', 'vd-hdr', 'vd-bdg', 'vd-ftr'], 'flash-amber', 480);
      pendingTimer = setTimeout(function () { flashNodes(['vd-lst'], 'flash-emerald', 600); }, 140);
      flashNodes(['sg-flt', 'sg-rows'], 'flash-emerald', 620);
      flashNodes(['rs-srv', 'rs-str'], 'flash-violet', 650);

      $('tr-imp').textContent = 'Cleared #list innerHTML and rebuilt DOM nodes imperatively.';
      $('tr-vdom').textContent = 'Re-ran 5 component fns; keyed reconciler patched <ProductList> children.';
      $('tr-sig').textContent = 'signal:filter notified For(<Row>) subscriber directly; <Header> slept.';
      $('tr-rsc').textContent = 'Server queried DB for "' + fName + '" and streamed compact RSC Flight payload.';
      $('global-trace').textContent = 'Action [filter="' + fName + '"]: RSC streamed server-rendered rows with 0KB client catalog JS.';
      syncReadout();
    });

    $('btn-tick').addEventListener('click', function () {
      state.tick += 1;
      stats.vdFn += 5;

      pulseWire('w-vdom');
      flashNodes(['vd-app', 'vd-hdr', 'vd-bdg', 'vd-lst', 'vd-ftr'], 'flash-amber', 560);

      $('tr-imp').textContent = 'No selector wired to parentTick -> 0 DOM ops.';
      $('tr-vdom').textContent = 'WASTED SWEEP: <ShopApp> state changed -> all 5 child fns re-ran to produce 0 DOM diffs!';
      $('tr-sig').textContent = 'IMMUNE: No DOM text node subscribes to parentTick -> 0 work scheduled.';
      $('tr-rsc').textContent = 'IMMUNE: Server shell is static HTML; client island ignores unrelated state.';
      $('global-trace').textContent = 'Action [Unrelated Parent Tick]: Un-memoized VDOM cascaded across all 5 components for 0 pixel changes!';
      syncReadout();
    });

    $('btn-reset').addEventListener('click', function () {
      if (pendingTimer) clearTimeout(pendingTimer);
      state = { cart: 2, filterIdx: 0, tick: 0 };
      stats = { impQ: 0, vdFn: 5, vdDom: 1, sgDom: 0, rsSrv: 1, rsIsl: 0 };
      $('tr-imp').textContent = 'Ready: ad-hoc event handlers wired manually to selectors.';
      $('tr-vdom').textContent = 'Mounted: 5 component fns called once to build initial VDOM.';
      $('tr-sig').textContent = 'Mounted: components ran 1× and vanished; signal edges armed.';
      $('tr-rsc').textContent = 'f_client(f_server(DB)): static shell never hydrated on browser.';
      $('global-trace').textContent = 'Telemetry reset. Mutate state above to compare runtime invariants.';
      syncReadout();
    });
  })();
</script>
```

---

## Surface Syntax Illusion vs Underlying Invariant Reality

Frameworks look wildly divergent in marketing benchmarks, yet two isomorphic counters reveal that syntax is merely skin over **when** the function body re-executes:

<tabs>
<tab title="Coarse Re-Execution (React)">

```tsx
// The ENTIRE Counter() function re-runs on every state transition.
// Local variables are ephemeral snapshots recreated every render.
function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
```

**Invariant Reality**: Hooks rely on deterministic call-order slots because `Counter()` is invoked repeatedly as a pure snapshot generator. Any accidental closure over an old render's `count` creates a stale-closure bug.

</tab>
<tab title="Fine-Grained Subscription (Signals / Runes)">

```tsx
// Counter() executes ONCE as a setup constructor and never runs again.
// Only the tiny text-binding closure subscribes to count.get().
function Counter() {
  const [count, setCount] = createSignal(0);
  return <button onClick={() => setCount(count() + 1)}>{count()}</button>;
}
```

**Invariant Reality**: JSX compiles into direct DOM cloning plus an auto-tracked reactive effect `effect(() => textNode.data = count())`. Components reify topological wiring once and step out of the hot path.

</tab>
</tabs>

---

## Evolution of the Web UI Mental Model (1998–2027)

Each era solved the bottleneck of its predecessor while preserving the exact same mathematical goal—making view updates feel idempotent and predictable:

```html preview title="Evolution of Web UI Mental Models"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Evolution of Web UI Mental Models</title>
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
    svg { display: block; width: 100%; min-width: 1000px; }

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
    <p class="eyebrow">FRONTEND EVOLUTION · 1998–2027</p>
    <h1>Evolution of Web UI Mental Models</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1000 496" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="web-ui-evolution-timeline-title web-ui-evolution-timeline-desc">
        <title id="web-ui-evolution-timeline-title">Evolution of Web UI Mental Models</title>
        <desc id="web-ui-evolution-timeline-desc">Linear timeline from 1998 Multi-Page Documents through 2013 Virtual DOM Snapshots to 2022 Signals and 2027 Agentic Generative Streams.</desc>
        <defs>
          <pattern id="web-ui-evolution-timeline-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="web-ui-evolution-timeline-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="web-ui-evolution-timeline-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="web-ui-evolution-timeline-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="web-ui-evolution-timeline-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#web-ui-evolution-timeline-dots)" opacity="0.55"/>
        <text class="dd-txt-soft" x="28" y="28" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="500" letter-spacing="0.12em" fill="#5a6580">TIMELINE · LINEAR YEAR SCALE (1998–2027)</text>
        <line class="dd-line-muted" x1="52" y1="244" x2="948" y2="244" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#web-ui-evolution-timeline-arrow)"/>
        <line class="dd-rule" x1="168" y1="240" x2="168" y2="248" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-soft" x="168" y="264" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" fill="#5a6580">2000</text>
        <line class="dd-rule" x1="300" y1="240" x2="300" y2="248" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-soft" x="300" y="232" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" fill="#5a6580">2005</text>
        <line class="dd-rule" x1="432" y1="240" x2="432" y2="248" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-soft" x="432" y="264" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" fill="#5a6580">2010</text>
        <line class="dd-rule" x1="560" y1="240" x2="560" y2="248" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-soft" x="560" y="264" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" fill="#5a6580">2015</text>
        <line class="dd-rule" x1="692" y1="240" x2="692" y2="248" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-soft" x="692" y="232" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" fill="#5a6580">2020</text>
        <line class="dd-rule" x1="824" y1="240" x2="824" y2="248" stroke="#bfc0c0" stroke-width="1"/>
        <text class="dd-txt-soft" x="824" y="264" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" fill="#5a6580">2025</text>
        <g data-motion-item data-step="1" aria-label="Step 1: 1998 Multi-Page Document">
        <line class="dd-line-muted" x1="116" y1="172" x2="116" y2="238" stroke="#4f5d75" stroke-width="1.1"/>
        <circle class="dd-txt-ink" cx="116" cy="244" r="4" fill="#2d3142"/>
        <text class="dd-txt-ink" x="116" y="268" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" fill="#2d3142">1998</text>
        <rect class="dd-mask" x="28" y="56" width="276" height="116" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="28" y="56" width="276" height="116" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <rect class="dd-tag-ink" x="40" y="68" width="40" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.35)" stroke-width="0.9"/>
        <text class="dd-txt-muted" x="60.0" y="78" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">1998</text>
        <text class="dd-txt-ink" x="40" y="104" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Multi-Page Document</text>
        <text class="dd-txt-muted" x="40" y="128" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Server prints fresh HTML per click</text>
        <text class="dd-txt-soft" x="40" y="150" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.8" fill="#5a6580">Zero state drift · full-page flash</text>
      </g>
        <g data-motion-item data-step="2" aria-label="Step 2: 2006 Imperative DOM Surgery">
        <line class="dd-line-muted" x1="324" y1="250" x2="324" y2="312" stroke="#4f5d75" stroke-width="1.1"/>
        <circle class="dd-txt-ink" cx="324" cy="244" r="4" fill="#2d3142"/>
        <text class="dd-txt-ink" x="324" y="230" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" fill="#2d3142">2006</text>
        <rect class="dd-mask" x="184" y="312" width="276" height="116" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="184" y="312" width="276" height="116" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <rect class="dd-tag-ink" x="196" y="324" width="40" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.35)" stroke-width="0.9"/>
        <text class="dd-txt-muted" x="216.0" y="334" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">2006</text>
        <text class="dd-txt-ink" x="196" y="360" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Imperative DOM Surgery</text>
        <text class="dd-txt-muted" x="196" y="384" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">AJAX &amp; jQuery mutate live nodes</text>
        <text class="dd-txt-soft" x="196" y="406" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.8" fill="#5a6580">Fast patches · O(N×M) spaghetti</text>
      </g>
        <g data-motion-item data-step="3" aria-label="Step 3: 2013 Virtual DOM Snapshots">
        <line class="dd-line-accent" x1="508" y1="172" x2="508" y2="236" stroke="#bf4520" stroke-width="1.1"/>
        <circle class="dd-txt-accent" cx="508" cy="244" r="6" fill="#bf4520"/>
        <text class="dd-txt-accent" x="508" y="268" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" fill="#bf4520">2013</text>
        <rect class="dd-mask" x="368" y="56" width="276" height="116" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="368" y="56" width="276" height="116" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-tag-focal" x="380" y="68" width="116" height="14" rx="2" fill="none" stroke="rgba(191,69,32,0.50)" stroke-width="0.9"/>
        <text class="dd-txt-accent" x="438.0" y="78" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#bf4520">2013 · INFLECTION</text>
        <text class="dd-txt-ink" x="380" y="104" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Virtual DOM Snapshots</text>
        <text class="dd-txt-muted" x="380" y="128" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">React popularizes UI = f(State)</text>
        <text class="dd-txt-soft" x="380" y="150" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.8" fill="#5a6580">Simple model · paid via tree diff</text>
      </g>
        <g data-motion-item data-step="4" aria-label="Step 4: 2022 Fine-Grained Signals &amp; Islands">
        <line class="dd-line-muted" x1="744" y1="250" x2="744" y2="312" stroke="#4f5d75" stroke-width="1.1"/>
        <circle class="dd-txt-ink" cx="744" cy="244" r="4" fill="#2d3142"/>
        <text class="dd-txt-ink" x="744" y="230" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" fill="#2d3142">2022</text>
        <rect class="dd-mask" x="604" y="312" width="276" height="116" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="604" y="312" width="276" height="116" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <rect class="dd-tag-muted" x="616" y="324" width="40" height="14" rx="2" fill="none" stroke="rgba(79,93,117,0.40)" stroke-width="0.9"/>
        <text class="dd-txt-muted" x="636.0" y="334" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#4f5d75">2022</text>
        <text class="dd-txt-ink" x="616" y="360" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Fine-Grained Signals &amp; Islands</text>
        <text class="dd-txt-muted" x="616" y="384" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Solid, Vapor, Runes &amp; Astro Islands</text>
        <text class="dd-txt-soft" x="616" y="406" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.8" fill="#5a6580">O(1) DOM writes · zero-JS shells</text>
      </g>
        <g data-motion-item data-step="5" aria-label="Step 5: 2027 Agentic Generative Streams">
        <line class="dd-line-muted" x1="876" y1="172" x2="876" y2="238" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="4,3"/>
        <circle class="dd-txt-ink" cx="876" cy="244" r="4" fill="#2d3142"/>
        <text class="dd-txt-ink" x="876" y="268" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="9" font-weight="600" fill="#2d3142">2027</text>
        <rect class="dd-mask" x="696" y="56" width="276" height="116" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-optional" x="696" y="56" width="276" height="116" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1.2" stroke-dasharray="4,3"/>
        <rect class="dd-tag-soft" x="708" y="68" width="98" height="14" rx="2" fill="none" stroke="rgba(45,49,66,0.24)" stroke-width="0.9"/>
        <text class="dd-txt-soft" x="757.0" y="78" text-anchor="middle" font-family="'Geist Mono', ui-monospace, monospace" font-size="8" font-weight="600" letter-spacing="0.06em" fill="#5a6580">2027 · HORIZON</text>
        <text class="dd-txt-ink" x="708" y="104" font-family="'Geist', system-ui, sans-serif" font-size="12" font-weight="600" fill="#2d3142">Agentic Generative Streams</text>
        <text class="dd-txt-muted" x="708" y="128" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Server Functions + AI UI islands</text>
        <text class="dd-txt-soft" x="708" y="150" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.8" fill="#5a6580">Schema state machines over edge</text>
      </g>
        <line class="dd-rule" x1="28" y1="452" x2="972" y2="452" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="28" y="476" font-family="'Geist Mono', ui-monospace, monospace" font-size="8.5" font-weight="600" letter-spacing="0.12em" fill="#5a6580">LEGEND</text>
        <rect class="dd-box-backend" x="100" y="466" width="16" height="12" rx="3" fill="#ffffff" stroke="#2d3142" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="124" y="476" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Historical era</text>
        <rect class="dd-box-focal" x="236" y="466" width="16" height="12" rx="3" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="260" y="476" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Declarative inflection (2013)</text>
        <rect class="dd-box-store" x="456" y="466" width="16" height="12" rx="3" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.1"/>
        <text class="dd-txt-muted" x="480" y="476" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Fine-grained reactive era</text>
        <rect class="dd-box-optional" x="652" y="466" width="16" height="12" rx="3" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1.1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="676" y="476" font-family="'Geist', system-ui, sans-serif" font-size="10.5" fill="#4f5d75">Emerging horizon (2027)</text>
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

---

## Four Questions That X-Ray Any Framework in Ten Seconds

Whenever a new UI library trends, ignore its template syntax and interrogate four orthogonal invariants:

| Architectural Axis | Imperative DOM | Virtual DOM (Pull) | Fine-Grained Signals (Push-Pull) | Streaming RSC & Islands |
| :--- | :--- | :--- | :--- | :--- |
| **Unit of Re-Execution** | Manual event callback | Component subtree | Individual reactive expression | Server route chunk + client island |
| **Update Complexity** | $O(\text{Hand-written ops})$ | $O(\text{Rendered Subtree})$ | $O(\Delta \text{Affected Subscribers})$ | $O(\text{Hydrated Islands})$ |
| **Memory & GC Pressure** | Minimal | Ephemeral VDOM object churn | Persistent subscriber graph edges | Near-zero client heap for static zones |
| **Primary Escape Hatch** | Raw `Element` APIs | `useRef` + `useEffect` + `memo` | `untrack()` + raw DOM ref | `'use client'` serialization seam |
| **Canonical Failure Mode** | Torn UI out of lockstep | Cascading wasted re-renders | Untracked signal read outside reactive scope | Prop serialization bloat across network |

---

## Navigate This Folder

<cards cols="2">
<card title="Tree Diffing vs Fine-Grained Signal Graphs" icon="bolt" badge="01 · Reactivity Physics" href="./01-TREE-DIFFING-VS-FINE-GRAINED-REACTIVE-DAGS.md">

Peel back coarse VDOM subtree reconciliation against two-phase Push-Pull reactive DAGs, diamond dependency glitches, and why compiler memoization exists.

</card>
<card title="CSR, SSR, Streaming RSC & Islands" icon="globe" badge="02 · Space-Time Continuum" href="./02-RENDERING-SPECTRUM-CSR-SSR-RSC-AND-ISLANDS.md">

Map every rendering acronym onto When compute runs and Where state lives—eliminating hydration waterfalls, double-data payloads, and the uncanny valley.

</card>
<card title="CSS Layout as Constraint Negotiation" icon="cpu" badge="03 · Layout Solver" href="./03-CSS-LAYOUT-AS-CONSTRAINT-NEGOTIATION.md">

See CSS not as magic properties, but as a bidirectional constraint protocol negotiating extrinsic parent bounds against intrinsic child min-content locks.

</card>
<card title="Browser Frame Budget & Event Loop" icon="clock" badge="04 · 16.67ms Physics" href="./04-BROWSER-FRAME-BUDGET-AND-EVENT-LOOP-CHOREOGRAPHY.md">

Trace tasks, microtasks, requestAnimationFrame, Style, Layout, Paint, and GPU Compositor threads across a single 60Hz/120Hz frame window.

</card>
</cards>
