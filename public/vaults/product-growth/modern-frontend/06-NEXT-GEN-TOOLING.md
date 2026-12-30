# Next-Gen Frontend Tooling

## Overview

The frontend tooling landscape has undergone a generational shift. The JavaScript-based tools that dominated for a decade -- webpack, Babel, ESLint, Prettier -- are being replaced by native-speed alternatives written in Rust, Go, and Zig. The results are dramatic: build times dropping from minutes to seconds, linting from seconds to milliseconds, and formatting becoming instant.

This is not just about speed. The new tools bring better defaults, simpler configuration, and unified tool chains that replace 3-4 separate tools with one. Understanding this landscape -- what replaced what, when to migrate, and how the tools compare -- is essential for senior frontend interviews in 2026.

---

## Core Concepts

### The Old Stack vs The New Stack

```html preview title="The Old Stack vs The New Stack"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Old Stack vs The New Stack</title>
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
      max-width: 1308px;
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
    svg { display: block; width: 100%; min-width: 1308px; }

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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>The Old Stack vs The New Stack</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1308 908" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="06-next-gen-tooling-0-0-title 06-next-gen-tooling-0-0-desc">
        <title id="06-next-gen-tooling-0-0-title">The Old Stack vs The New Stack</title>
        <desc id="06-next-gen-tooling-0-0-desc">Architecture diagram for The Old Stack vs The New Stack illustrating relationships across Webpack 5 (or Parcel), Babel, ESLint, Prettier and 10 related components.</desc>
        <defs>
          <pattern id="06-next-gen-tooling-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="06-next-gen-tooling-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="06-next-gen-tooling-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="06-next-gen-tooling-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="06-next-gen-tooling-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#06-next-gen-tooling-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="1036" height="340" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="128" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="148" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">OLD STACK (2018-2023)</text>
        <rect class="dd-zone" x="72" y="544" width="1036" height="296" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="548" width="128" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="148" y="557" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">NEW STACK (2024-2026)</text>
        <path class="dd-line-accent" d="M 182,140 V 168 Q 182,176 190,176 H 1120 Q 1128,176 1128,184 V 400 Q 1128,408 1120,408 H 194 Q 186,408 186,416 V 572" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#06-next-gen-tooling-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 404,140 V 184 Q 404,192 412,192 H 1136 Q 1144,192 1144,200 V 416 Q 1144,424 1136,424 H 416 Q 408,424 408,432 V 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-next-gen-tooling-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 608,140 V 200 Q 608,208 616,208 H 1122 a 6,6 0 0,1 12,0 H 1152 Q 1160,208 1160,216 V 432 Q 1160,440 1152,440 H 620 Q 612,440 612,448 V 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-next-gen-tooling-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 812,140 V 216 Q 812,224 820,224 H 1122 a 6,6 0 0,1 12,0 H 1138 a 6,6 0 0,1 12,0 H 1168 Q 1176,224 1176,232 V 448 Q 1176,456 1168,456 H 824 Q 816,456 816,464 V 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-next-gen-tooling-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1016,140 V 232 Q 1016,240 1024,240 H 1122 a 6,6 0 0,1 12,0 H 1138 a 6,6 0 0,1 12,0 H 1154 a 6,6 0 0,1 12,0 H 1184 Q 1192,240 1192,248 V 464 Q 1192,472 1184,472 H 1028 Q 1020,472 1020,480 V 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-next-gen-tooling-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,372 V 480 Q 488,488 496,488 H 606 a 6,6 0 0,1 12,0 H 810 a 6,6 0 0,1 12,0 H 1014 a 6,6 0 0,1 12,0 H 1200 Q 1208,488 1208,496 V 668 Q 1208,676 1200,676 H 500 Q 492,676 492,684 V 760" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-next-gen-tooling-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 692,372 V 496 Q 692,504 700,504 H 810 a 6,6 0 0,1 12,0 H 1014 a 6,6 0 0,1 12,0 H 1216 Q 1224,504 1224,512 V 684 Q 1224,692 1216,692 H 704 Q 696,692 696,700 V 760" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-next-gen-tooling-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 182,140 V 168 Q 182,176 190,176 H 1120 Q 1128,176 1128,184 V 400 Q 1128,408 1120,408 H 194 Q 186,408 186,416 V 572"/>
        <rect class="dd-mask" x="629" y="157" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="655" y="166" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BUNDLER</text>
        <rect class="dd-mask" x="746" y="173" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="774" y="182" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COMPILER</text>
        <rect class="dd-mask" x="860" y="189" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="884" y="198" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LINTER</text>
        <rect class="dd-mask" x="962" y="205" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="994" y="214" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FORMATTER</text>
        <rect class="dd-mask" x="1200" y="350" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1232" y="359" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CSS TOOLS</text>
        <rect class="dd-mask" x="812" y="469" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="848" y="478" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TEST RUNNER</text>
        <rect class="dd-mask" x="932" y="485" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="958" y="494" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PKG MGR</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Webpack 5 (or Parcel), Babel, ESLint">
          <rect class="dd-mask" x="88" y="76" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="76" width="188" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="182" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Webpack 5 (or Parcel)</text>
          <text class="dd-wm-accent" x="268" y="134" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="328" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="336" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="350" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="404" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Babel</text>
          <rect class="dd-mask" x="532" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="532" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="540" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="554" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="608" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ESLint</text>
          <rect class="dd-mask" x="736" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="736" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="744" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="758" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="812" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Prettier</text>
          <rect class="dd-mask" x="940" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="940" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="948" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="962" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1016" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostCSS</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Jest, npm / yarn">
          <rect class="dd-mask" x="412" y="308" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="308" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="314" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="434" y="323" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="351" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Jest</text>
          <rect class="dd-mask" x="616" y="308" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="616" y="308" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="624" y="314" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="638" y="323" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="692" y="351" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">npm / yarn</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Vite 6 + Rolldown (or Turbopack), SWC, oxlint / Biome">
          <rect class="dd-mask" x="88" y="572" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="572" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="578" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="587" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="182" y="610" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vite 6 + Rolldown (or</text>
          <text class="dd-txt-ink" x="182" y="625" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Turbopack)</text>
          <rect class="dd-mask" x="328" y="572" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="572" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="336" y="578" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="350" y="587" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="404" y="615" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SWC</text>
          <rect class="dd-mask" x="532" y="572" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="532" y="572" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="540" y="578" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="554" y="587" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="608" y="615" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">oxlint / Biome</text>
          <rect class="dd-mask" x="736" y="572" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="736" y="572" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="744" y="578" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="758" y="587" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="812" y="615" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Biome / dprint</text>
          <rect class="dd-mask" x="940" y="572" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="940" y="572" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="948" y="578" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="962" y="587" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1016" y="615" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Lightning CSS</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Vitest, pnpm / bun">
          <rect class="dd-mask" x="412" y="760" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="760" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="766" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="434" y="775" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="803" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vitest</text>
          <rect class="dd-mask" x="616" y="760" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="616" y="760" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="624" y="766" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="638" y="775" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="692" y="803" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">pnpm / bun</text>
        </g>
        <line class="dd-rule" x1="40" y1="856" x2="1268" y2="856" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="872" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="884" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="892" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="884" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="892" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### Why the Shift to Native Tooling?

JavaScript is an interpreted language with a garbage collector. Build tools written in JavaScript hit fundamental performance limits:

1. **Single-threaded by default.** Node.js runs on one core. Parsing 10,000 files happens sequentially unless you explicitly use worker threads
2. **GC pauses.** Large builds create millions of AST nodes, triggering frequent garbage collection
3. **Parsing overhead.** JavaScript itself must be parsed and JIT-compiled before it can parse your code
4. **Memory inefficiency.** JavaScript objects have significant overhead compared to Rust structs

Native tools bypass all of these:

```
                    Webpack (JS)    Turbopack (Rust)    Improvement
------------------------------------------------------------------
Cold build (1000 modules)   8.2s         1.1s              7.5x
Hot reload (1 file change)  1.2s         0.015s            80x
Memory usage                512MB        180MB             2.8x
CPU parallelism             1 core       All cores         Nx
```

### Vite 6 + Rolldown

Vite has become the default frontend build tool. Vite 6 introduces Rolldown as its internal bundler, replacing both esbuild (dev) and Rollup (production) with a single Rust-based bundler.

```typescript
// vite.config.ts -- Vite 6
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc'; // SWC-based React plugin

export default defineConfig({
  plugins: [react()],

  build: {
    // Rolldown is now the default bundler
    // No separate config for dev vs prod
    target: 'esnext',
    minify: 'terser', // or "esbuild"
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          ui: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
        },
      },
    },
  },

  // Environment API -- new in Vite 6
  environments: {
    client: {
      build: {
        outDir: 'dist/client',
        rollupOptions: {
          input: 'src/entry-client.tsx',
        },
      },
    },
    ssr: {
      build: {
        outDir: 'dist/server',
        rollupOptions: {
          input: 'src/entry-server.tsx',
        },
      },
    },
  },
});
```

**Why Vite 6 matters:**

- **Rolldown unification.** One bundler for dev and prod means consistent behavior. No more "works in dev but breaks in prod" bundler discrepancies
- **Environment API.** First-class support for building client and server bundles in one config
- **Performance.** Rolldown is written in Rust and handles bundling, tree-shaking, and code splitting at native speed

**Vite dev server architecture:**

```html preview title="Vite 6 + Rolldown"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Vite 6 + Rolldown</title>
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
    <p class="eyebrow">Sequence · Product Growth</p>
    <h1>Vite 6 + Rolldown</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 308" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="06-next-gen-tooling-1-1-title 06-next-gen-tooling-1-1-desc">
        <title id="06-next-gen-tooling-1-1-title">Vite 6 + Rolldown</title>
        <desc id="06-next-gen-tooling-1-1-desc">Sequence diagram for Vite 6 + Rolldown illustrating relationships across Browser Request, Vite Dev Server.</desc>
        <defs>
          <pattern id="06-next-gen-tooling-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="06-next-gen-tooling-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="06-next-gen-tooling-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="06-next-gen-tooling-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="06-next-gen-tooling-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#06-next-gen-tooling-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="358" y1="92" x2="358" y2="232" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="554" y1="92" x2="554" y2="232" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Browser Request to Vite Dev Server">
          <line class="dd-line-link" x1="358" y1="136" x2="554" y2="136" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#06-next-gen-tooling-1-1-arrow-link)"/>
          <rect class="dd-mask" x="406" y="117" width="100" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="456" y="126" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GET /SRC/APP.TSX</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Vite Dev Server to Browser Request">
          <line class="dd-line-accent" x1="554" y1="184" x2="358" y2="184" stroke="#bf4520" stroke-width="1.4" marker-end="url(#06-next-gen-tooling-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="398" y="165" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="456" y="174" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NATIVE ESM RESPONSE</text>
        </g>
        <rect class="dd-mask" x="288" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="288" y="32" width="140" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="296" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="312" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
        <text class="dd-txt-ink" x="358" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Browser Request</text>
        <rect class="dd-mask" x="484" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="484" y="32" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="492" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="506" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
        <text class="dd-txt-ink" x="554" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Vite Dev Server</text>
        <line class="dd-rule" x1="40" y1="256" x2="920" y2="256" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="272" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="288" x2="68" y2="288" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#06-next-gen-tooling-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="291" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="288" x2="212" y2="288" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#06-next-gen-tooling-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="291" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="288" x2="352" y2="288" stroke="#bf4520" stroke-width="1.4" marker-end="url(#06-next-gen-tooling-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="291" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### Turbopack

Turbopack is the Rust-based bundler built by Vercel, designed specifically for Next.js.

```typescript
// next.config.ts
const nextConfig = {
  // Turbopack is the default for dev in Next.js 15
  // No configuration needed

  // For customization:
  turbopack: {
    rules: {
      '*.svg': {
        loaders: ['@svgr/webpack'],
        as: '*.js',
      },
    },
    resolve: {
      alias: {
        '@': './src',
      },
    },
  },
};

export default nextConfig;
```

**Turbopack vs Vite:**

| Aspect               | Turbopack                     | Vite 6                         |
| -------------------- | ----------------------------- | ------------------------------ |
| **Language**         | Rust                          | JS (Rust bundler via Rolldown) |
| **Framework**        | Next.js only                  | Framework-agnostic             |
| **Dev approach**     | Incremental bundling          | Unbundled ESM                  |
| **Caching**          | Persistent (survives restart) | In-memory                      |
| **HMR speed**        | <15ms                         | <50ms                          |
| **Production**       | Yes (Next.js 15+)             | Yes (Rolldown)                 |
| **Plugin ecosystem** | Growing (webpack-compatible)  | Large (Rollup-compatible)      |

### SWC (Speedy Web Compiler)

SWC replaces Babel for JavaScript/TypeScript compilation. Written in Rust, it is 20-70x faster than Babel.

```json
// .swcrc
{
  "jsc": {
    "parser": {
      "syntax": "typescript",
      "tsx": true,
      "decorators": true
    },
    "transform": {
      "react": {
        "runtime": "automatic",
        "importSource": "react"
      }
    },
    "target": "es2022",
    "minify": {
      "compress": true,
      "mangle": true
    }
  },
  "module": {
    "type": "es6"
  }
}
```

**What SWC does:**

- TypeScript/JSX compilation (replaces `@babel/preset-typescript`, `@babel/preset-react`)
- JavaScript minification (replaces Terser, 7x faster)
- Module transformation (ESM to CJS and vice versa)
- Decorator support
- Dead code elimination

**What SWC does NOT do:**

- Type checking (still need `tsc` or an IDE)
- Custom Babel plugins (some have SWC equivalents, many do not)

### oxc: The Oxidation Compiler

oxc is a collection of high-performance JavaScript tools written in Rust. It includes a parser, linter, resolver, transformer, and minifier.

**oxlint (the linter):**

```bash
# Install
npm install -D oxlint

# Run -- 50-100x faster than ESLint
npx oxlint ./src

# With specific categories
npx oxlint --deny-warnings -D correctness -D perf ./src
```

```json
// .oxlintrc.json
{
  "rules": {
    "no-unused-vars": "warn",
    "no-console": "warn",
    "eqeqeq": "error",
    "no-var": "error",
    "prefer-const": "warn"
  },
  "overrides": [
    {
      "files": ["*.test.ts", "*.spec.ts"],
      "rules": {
        "no-console": "off"
      }
    }
  ]
}
```

**oxlint vs ESLint:**

| Aspect               | ESLint                 | oxlint                 |
| -------------------- | ---------------------- | ---------------------- |
| **Speed**            | ~10s for large project | ~0.1s for same project |
| **Language**         | JavaScript             | Rust                   |
| **Plugin ecosystem** | Massive (2000+)        | Growing (~200 rules)   |
| **Config**           | Complex (flat config)  | Simple JSON            |
| **Custom rules**     | JavaScript             | Rust (or WASM)         |
| **TypeScript-aware** | Via @typescript-eslint | Built-in               |
| **Auto-fix**         | Yes                    | Yes (partial)          |

**Recommended approach:** Use oxlint for the rules it supports (correctness, performance, best practices) and ESLint only for rules oxlint does not cover (framework-specific rules, custom team rules). oxlint is designed to complement ESLint, not fully replace it yet.

### Biome (Formatter + Linter)

Biome is a unified tool that replaces both Prettier and ESLint with a single binary.

```json
// biome.json
{
  "$schema": "https://biomejs.dev/schemas/1.9.0/schema.json",
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100
  },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true,
      "correctness": {
        "noUnusedVariables": "warn",
        "noUnusedImports": "error"
      },
      "style": {
        "useConst": "error",
        "noVar": "error"
      },
      "suspicious": {
        "noExplicitAny": "warn"
      },
      "performance": {
        "noDelete": "warn"
      }
    }
  },
  "organizeImports": {
    "enabled": true
  },
  "javascript": {
    "formatter": {
      "quoteStyle": "double",
      "semicolons": "always",
      "trailingCommas": "all"
    }
  }
}
```

```bash
# Format + lint + organize imports in one command
npx biome check --write ./src

# CI check (no writes)
npx biome ci ./src
```

**Biome vs Prettier + ESLint:**

| Aspect                     | Prettier + ESLint           | Biome               |
| -------------------------- | --------------------------- | ------------------- |
| **Speed (format)**         | ~3.5s                       | ~0.08s (44x faster) |
| **Speed (lint)**           | ~10s                        | ~0.15s (67x faster) |
| **Config files**           | 2+ (.prettierrc, .eslintrc) | 1 (biome.json)      |
| **Dependencies**           | ~100 npm packages           | 1 binary            |
| **Install size**           | ~50MB node_modules          | ~10MB               |
| **Prettier compatibility** | Is Prettier                 | 97%+ compatible     |
| **ESLint rules**           | 2000+                       | ~300 (growing)      |

### rspack

rspack is a Rust-based webpack replacement with near-complete webpack API compatibility.

```javascript
// rspack.config.js -- looks like webpack config
const { defineConfig } = require('@rspack/cli');

module.exports = defineConfig({
  entry: './src/index.tsx',
  output: {
    path: './dist',
    filename: '[name].[contenthash].js',
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: {
          loader: 'builtin:swc-loader',
          options: {
            jsc: {
              parser: { syntax: 'typescript', tsx: true },
              transform: { react: { runtime: 'automatic' } },
            },
          },
        },
      },
      {
        test: /\.css$/,
        type: 'css', // Native CSS handling
      },
    ],
  },
  plugins: [
    // Most webpack plugins work with rspack
    new (require('html-webpack-plugin'))({ template: './index.html' }),
  ],
  optimization: {
    splitChunks: {
      chunks: 'all',
    },
  },
});
```

**When to use rspack:** You have a large webpack project and want to speed up builds without rewriting config. rspack is a drop-in replacement for most webpack configurations.

### Lightning CSS

Lightning CSS is a Rust-based CSS parser, transformer, bundler, and minifier. It replaces PostCSS, Autoprefixer, and cssnano.

```javascript
// Using Lightning CSS with Vite
import { defineConfig } from 'vite';

export default defineConfig({
  css: {
    transformer: 'lightningcss', // Use Lightning CSS instead of PostCSS
    lightningcss: {
      targets: { chrome: 100, firefox: 100, safari: 16 },
      drafts: {
        customMedia: true,
        nesting: true,
      },
    },
  },
});
```

**What Lightning CSS handles:**

- CSS nesting (native, no PostCSS plugin needed)
- Browser target transpilation (like Autoprefixer but faster)
- CSS Modules (built-in)
- Minification (faster than cssnano)
- Custom media queries
- Vendor prefixing

```css
/* Input: Modern CSS */
.card {
  color: oklch(0.7 0.15 200);

  &:hover {
    color: oklch(0.8 0.15 200);
  }

  @media (width >= 768px) {
    padding: 2rem;
  }
}

/* Output: Transpiled for targets */
.card {
  color: #00a3d7;
}
.card:hover {
  color: #33c0e8;
}
@media (min-width: 768px) {
  .card {
    padding: 2rem;
  }
}
```

### Monorepo Tools

**Turborepo:**

```json
// turbo.json
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": [".env"],
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**"]
    },
    "test": {
      "dependsOn": ["build"]
    },
    "lint": {},
    "dev": {
      "cache": false,
      "persistent": true
    }
  }
}
```

```bash
# Run build across all packages, respecting dependencies
turbo build

# Run lint in parallel across all packages
turbo lint

# Only run tasks affected by changes
turbo build --filter=...@my-org/web
```

**Nx:**

```json
// nx.json
{
  "targetDefaults": {
    "build": {
      "dependsOn": ["^build"],
      "cache": true
    },
    "test": {
      "cache": true
    }
  },
  "affected": {
    "defaultBase": "main"
  }
}
```

```bash
# Build only affected projects
nx affected --target=build

# Visualize project graph
nx graph

# Run with distributed caching
nx build my-app --cloud
```

**Monorepo tool comparison:**

| Feature                    | Turborepo        | Nx                      | moon                      |
| -------------------------- | ---------------- | ----------------------- | ------------------------- |
| **Language**               | Go/Rust          | TypeScript/Rust         | Rust                      |
| **Config**                 | turbo.json       | nx.json + project.json  | .moon/\*.yml              |
| **Task orchestration**     | Yes              | Yes                     | Yes                       |
| **Remote caching**         | Vercel (paid)    | Nx Cloud (free tier)    | moonbase                  |
| **Affected analysis**      | File hash based  | Project graph based     | Project graph based       |
| **Code generation**        | No               | Yes (generators)        | Yes (templates)           |
| **Constraint enforcement** | No               | Yes (module boundaries) | Yes (project constraints) |
| **Learning curve**         | Low              | Medium                  | Medium                    |
| **Best for**               | Simple monorepos | Large enterprise        | Polyglot monorepos        |

### Package Managers: pnpm and Bun

**pnpm:**

```bash
# Install dependencies (uses content-addressable store)
pnpm install

# Workspace commands
pnpm --filter @my-org/web dev       # Run dev in specific package
pnpm --filter "./packages/*" build  # Build all packages
pnpm -r lint                        # Run lint recursively
```

```yaml
# pnpm-workspace.yaml
packages:
  - 'packages/*'
  - 'apps/*'
```

**pnpm advantages:**

- **Disk space:** Content-addressable store means packages are stored once globally, symlinked into projects. A project with 100 dependencies might use 90% less disk space than npm
- **Strict by default:** Packages can only access their declared dependencies (no phantom dependencies)
- **Speed:** Parallel installation, efficient caching

**Bun (as package manager):**

```bash
# Bun installs faster than npm, yarn, and pnpm
bun install           # ~10x faster than npm install
bun add react         # Add dependency
bun run dev           # Run scripts (no node_modules/.bin lookup overhead)
```

Bun is a JavaScript runtime (like Node.js) that also includes a package manager, bundler, and test runner. Its package manager is the fastest available, but the ecosystem lock-in (Bun runtime) is a consideration for teams that need Node.js compatibility.

### Module Federation 2.0

Module Federation enables independently deployed micro-frontends to share dependencies at runtime.

```javascript
// Host application -- rspack.config.js
const {
  ModuleFederationPlugin,
} = require('@module-federation/enhanced/rspack');

module.exports = {
  plugins: [
    new ModuleFederationPlugin({
      name: 'host',
      remotes: {
        // Load remote module at runtime
        checkout: 'checkout@https://checkout.example.com/remoteEntry.js',
        catalog: 'catalog@https://catalog.example.com/remoteEntry.js',
      },
      shared: {
        react: { singleton: true, requiredVersion: '^19.0.0' },
        'react-dom': { singleton: true, requiredVersion: '^19.0.0' },
      },
    }),
  ],
};
```

```javascript
// Remote application (checkout) -- rspack.config.js
const {
  ModuleFederationPlugin,
} = require('@module-federation/enhanced/rspack');

module.exports = {
  plugins: [
    new ModuleFederationPlugin({
      name: 'checkout',
      filename: 'remoteEntry.js',
      exposes: {
        './CheckoutForm': './src/components/CheckoutForm',
        './CartWidget': './src/components/CartWidget',
      },
      shared: {
        react: { singleton: true, requiredVersion: '^19.0.0' },
        'react-dom': { singleton: true, requiredVersion: '^19.0.0' },
      },
    }),
  ],
};
```

```tsx
// Host app consuming remote component
import React, { Suspense, lazy } from 'react';

const CheckoutForm = lazy(() => import('checkout/CheckoutForm'));
const CartWidget = lazy(() => import('catalog/CartWidget'));

function App() {
  return (
    <div>
      <h1>My Store</h1>
      <Suspense fallback={<div>Loading cart...</div>}>
        <CartWidget />
      </Suspense>
      <Suspense fallback={<div>Loading checkout...</div>}>
        <CheckoutForm />
      </Suspense>
    </div>
  );
}
```

**Module Federation 2.0 improvements:**

- **Type safety:** Automatically generates and consumes TypeScript types across remotes
- **Runtime API:** Dynamic remote loading without build-time configuration
- **Version negotiation:** Smarter shared dependency resolution
- **Framework agnostic:** Works with React, Vue, Angular, and Solid
- **Rspack support:** First-class support alongside webpack

### Migration Guides

**webpack to Vite:**

```bash
# 1. Install Vite
npm install -D vite @vitejs/plugin-react-swc

# 2. Create vite.config.ts (see Vite section above)

# 3. Move index.html to project root (Vite uses it as entry)
# Add: <script type="module" src="/src/main.tsx"></script>

# 4. Update imports
# require() --> import
# process.env.REACT_APP_* --> import.meta.env.VITE_*
# __dirname --> import.meta.url

# 5. Update package.json scripts
# "dev": "vite"
# "build": "vite build"
# "preview": "vite preview"
```

**ESLint + Prettier to Biome:**

```bash
# 1. Install Biome
npm install -D @biomejs/biome

# 2. Initialize config
npx biome init

# 3. Migrate ESLint rules
npx biome migrate eslint --write

# 4. Migrate Prettier config
npx biome migrate prettier --write

# 5. Update package.json scripts
# "lint": "biome lint ./src"
# "format": "biome format --write ./src"
# "check": "biome check --write ./src"  (lint + format + imports)

# 6. Remove old dependencies
npm uninstall eslint prettier eslint-config-prettier @typescript-eslint/eslint-plugin ...
```

**Babel to SWC:**

```bash
# If using Vite:
npm install -D @vitejs/plugin-react-swc
# Replace @vitejs/plugin-react with @vitejs/plugin-react-swc in vite.config.ts

# If using Next.js:
# SWC is the default compiler -- no action needed

# If standalone:
npm install -D @swc/core @swc/cli
# Replace babel.config.js with .swcrc
# Replace "babel" scripts with "swc" in package.json
```

---

## Common Interview Questions

### Q1: Why has the frontend ecosystem moved from JavaScript-based build tools to native-speed alternatives?

**Answer:** The fundamental reason is performance ceiling. JavaScript-based tools like webpack, Babel, and ESLint are single-threaded by default, include garbage collection overhead, and must be parsed and JIT-compiled before they can process your code. As projects grew to thousands of files, these tools became the bottleneck in development workflows -- slow cold starts, slow HMR, slow CI pipelines.

Native tools written in Rust (SWC, Turbopack, oxlint, Lightning CSS) or Go (esbuild) bypass these limitations. They use all CPU cores, have no GC pauses, and start executing immediately. The result is 10-100x speedups for common operations: SWC compiles TypeScript 20x faster than Babel, oxlint lints 50x faster than ESLint, and Biome formats 40x faster than Prettier.

The tradeoff is plugin ecosystem maturity. Webpack has thousands of plugins; Vite/Rolldown has hundreds but growing. ESLint has 2000+ rules from community plugins; oxlint has ~200 built-in rules. The migration strategy most teams follow is: adopt native tools for what they support, keep JavaScript tools for niche requirements, and gradually migrate as the native ecosystem catches up.

### Q2: When would you choose Vite over Turbopack (or vice versa)?

**Answer:** Vite is the right choice when you want framework flexibility. It works with React, Vue, Svelte, Solid, and others. Its plugin ecosystem (Rollup-compatible) is large and mature. It is the standard build tool for non-Next.js React projects, all Vue projects, and most Svelte projects.

Turbopack is the right choice when you are using Next.js. It is deeply integrated with Next.js's architecture (RSC, App Router, middleware), and Vercel optimizes the two together. Turbopack's persistent caching across dev server restarts is a unique advantage for large Next.js projects.

If I am starting a new project without Next.js, I choose Vite. If I am building with Next.js, I use Turbopack (it is the default in Next.js 15 dev mode). If I have an existing webpack project that is too large to migrate to Vite, I consider rspack as a drop-in replacement that reuses existing webpack config.

### Q3: Explain the difference between oxlint and Biome. Which would you recommend?

**Answer:** oxlint is a standalone linter focused on being the fastest possible lint tool. It implements a curated set of rules (~200) covering correctness, performance, and best practices. It is designed to run alongside ESLint, handling the rules it supports while ESLint handles the rest.

Biome is a unified tool that combines formatting, linting, and import organization in a single binary. It aims to replace both Prettier and ESLint entirely. It has ~300 lint rules and near-perfect Prettier formatting compatibility.

My recommendation depends on the team's situation. For teams already using ESLint with many custom rules and framework-specific plugins, I recommend adding oxlint as a fast first pass and keeping ESLint for the rules oxlint does not cover. For new projects or teams willing to migrate, I recommend Biome because it eliminates the need for multiple tools, reduces configuration complexity, and provides a faster, simpler workflow.

### Q4: What is Module Federation and when should you use it?

**Answer:** Module Federation is a webpack/rspack feature that allows independently built and deployed applications to share modules at runtime. It is the technical foundation for micro-frontend architectures.

Use it when: you have multiple teams that need to deploy independently (a checkout team, a catalog team, a user account team), your application is large enough that a monolithic build is slow and risky, or you need to share components between separately deployed applications without publishing to npm.

Do not use it when: your team is small (under ~15 developers), your application is small enough for a monorepo with a single build, or you do not have the infrastructure for independent deployments. Module Federation adds complexity: version negotiation for shared dependencies, runtime loading failures, and debugging across application boundaries. It is a tool for organizational scale problems, not technical ones.

### Q5: How would you set up a modern frontend monorepo from scratch?

**Answer:** I would use pnpm for package management (strict dependency resolution, disk-efficient), Turborepo for task orchestration (simple config, good caching), Vite for building applications, and Biome for formatting and linting.

The structure would be: `apps/` for deployable applications, `packages/` for shared libraries and UI components, and `tooling/` for shared configuration (TypeScript config, Biome config).

Each package would have its own `package.json` with explicit dependencies. Turborepo would handle build ordering (libraries build before apps that depend on them), test parallelization, and caching (only rebuild what changed). pnpm workspaces would handle dependency hoisting and linking.

For CI, I would enable Turborepo remote caching so that builds cached locally or by other CI runs are reused. This typically cuts CI time by 50-80% for incremental changes.

### Q6: Compare pnpm, npm, yarn, and bun as package managers.

**Answer:** npm is the default and most compatible. It works everywhere and has no setup friction, but it is the slowest and uses the most disk space due to flat `node_modules`.

yarn (Berry/v4) introduced Plug'n'Play (PnP) which eliminates `node_modules` entirely, using a `.pnp.cjs` file to map imports to a global cache. It is fast and disk-efficient, but PnP compatibility issues with some packages remain a pain point.

pnpm uses a content-addressable store and symlinked `node_modules`. It is fast, disk-efficient, and strict by default (packages can only access declared dependencies, preventing phantom dependencies). It is the recommended choice for monorepos and teams that value correctness.

bun is the fastest for raw install speed (~10x faster than npm). It is a JavaScript runtime that includes a package manager. The downside is ecosystem maturity: bun occasionally has compatibility issues with packages that assume Node.js behavior, and some CI environments do not support it natively.

My default recommendation is pnpm for most teams: it balances speed, correctness, and compatibility.

---

## Gotchas & Edge Cases

1. **Vite dev vs build differences.** Vite uses native ESM in development (unbundled) but Rolldown for production (bundled). Code that works in dev may fail in production due to different module resolution or tree-shaking. Always test production builds locally with `vite build && vite preview`.

2. **SWC does not type-check.** SWC strips TypeScript types and compiles to JavaScript. It does not report type errors. You still need `tsc --noEmit` in your CI pipeline or an IDE for type checking. This is a common source of "it compiled but has type errors" confusion.

3. **Biome formatting differences from Prettier.** While Biome achieves ~97% Prettier compatibility, the remaining 3% can cause formatting changes when migrating. Run `biome format --write` once, commit the changes, and your team will not notice going forward.

4. **pnpm strict mode breaks some packages.** Packages that rely on phantom dependencies (accessing packages they did not declare as dependencies) will fail with pnpm. The fix is usually to add the missing dependency explicitly or use `pnpm.overrides` to provide it.

5. **Turbopack does not support all webpack loaders.** While Turbopack aims for webpack compatibility, many community loaders do not work yet. Check the compatibility list before migrating a project with custom webpack loaders.

6. **Module Federation shared dependencies version mismatch.** If the host and remote specify different versions of a shared dependency (like React), the runtime negotiation can fail or load duplicate bundles. Always pin shared dependency versions across all federated applications.

7. **Lightning CSS and PostCSS plugin ecosystem.** Switching to Lightning CSS means losing access to PostCSS plugins like `postcss-custom-properties` polyfill or `postcss-import`. Evaluate which PostCSS plugins you actually use before switching.

8. **Monorepo cache invalidation.** Both Turborepo and Nx cache task results by hashing inputs. If an input changes (environment variable, external dependency version) but the hash does not capture it, you get stale cache hits. Always declare `globalDependencies` for environment files.

9. **Bun lockfile compatibility.** Bun uses its own binary lockfile format (`bun.lockb`). Teams with mixed tooling (some developers using npm/pnpm, others using bun) will have lockfile conflicts. Standardize on one package manager.

10. **ESM/CJS interop in native tools.** The JavaScript ecosystem still has mixed ESM and CJS packages. Native bundlers handle this differently than webpack. `default` imports from CJS modules may behave differently. Use `import pkg from 'cjs-package'` instead of `import { named } from 'cjs-package'` for CJS interop.

---

## Quick Reference

| Tool              | Replaces                         | Language       | Speed Improvement            |
| ----------------- | -------------------------------- | -------------- | ---------------------------- |
| SWC               | Babel                            | Rust           | 20-70x                       |
| Turbopack         | webpack (for Next.js)            | Rust           | 5-80x                        |
| Vite 6 (Rolldown) | webpack                          | JS + Rust      | 5-10x (build), instant (dev) |
| rspack            | webpack (drop-in)                | Rust           | 5-10x                        |
| oxlint            | ESLint (partial)                 | Rust           | 50-100x                      |
| Biome             | ESLint + Prettier                | Rust           | 40-70x                       |
| Lightning CSS     | PostCSS + Autoprefixer + cssnano | Rust           | 100x+                        |
| Vitest            | Jest                             | JS (uses Vite) | 2-5x                         |
| pnpm              | npm/yarn                         | JS             | 2-3x install, 90% less disk  |
| bun               | Node.js + npm                    | Zig/C++        | 10x install, 3-5x runtime    |

| Decision                        | Recommendation                            |
| ------------------------------- | ----------------------------------------- |
| New React project (no Next.js)  | Vite + SWC + Biome                        |
| New Next.js project             | Turbopack (default) + Biome               |
| Migrating large webpack project | rspack (drop-in) or Vite (if feasible)    |
| Monorepo orchestration          | Turborepo (simple) or Nx (enterprise)     |
| Package manager                 | pnpm (general) or bun (speed-focused)     |
| Linting (new project)           | Biome (unified)                           |
| Linting (existing ESLint)       | Add oxlint, keep ESLint for custom rules  |
| CSS processing                  | Lightning CSS (via Vite)                  |
| Formatting                      | Biome (if using Biome for lint) or dprint |

| Bundler           | Best For                    | Plugin Compat             |
| ----------------- | --------------------------- | ------------------------- |
| Vite 6 (Rolldown) | Framework-agnostic projects | Rollup plugins            |
| Turbopack         | Next.js projects            | webpack loaders (partial) |
| rspack            | webpack migration           | webpack plugins (most)    |
| esbuild           | Simple builds, libraries    | Limited                   |
| Rollup            | Library bundling            | Rollup plugins            |
| Parcel            | Zero-config prototyping     | Custom plugins            |
