# DOM & Browser APIs

## Overview

The Document Object Model (DOM) and Browser APIs form the foundation of frontend development. Every framework -- React, Vue, Angular -- ultimately manipulates the DOM. In interviews, demonstrating deep understanding of these primitives signals that you can debug complex issues, optimize performance, and work effectively beyond the abstractions of any particular framework.

This guide covers DOM traversal and manipulation, event handling patterns, modern observer APIs, client-side storage, background processing with workers, animation APIs, and the Clipboard API.

---

## Core Concepts

### The DOM Tree

The browser parses HTML into a tree of nodes. Each node is an object with properties, methods, and event handlers.

```html preview title="The DOM Tree"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The DOM Tree</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>The DOM Tree</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 788" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-dom-browser-apis-0-0-title 04-dom-browser-apis-0-0-desc">
        <title id="04-dom-browser-apis-0-0-title">The DOM Tree</title>
        <desc id="04-dom-browser-apis-0-0-desc">Architecture diagram for The DOM Tree illustrating relationships across document, html, head, body and 6 related components.</desc>
        <defs>
          <pattern id="04-dom-browser-apis-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-dom-browser-apis-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-dom-browser-apis-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-dom-browser-apis-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-dom-browser-apis-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-dom-browser-apis-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,112 V 132 H 484 V 176" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-dom-browser-apis-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 457,240 V 252 Q 457,260 449,260 H 392 Q 384,260 384,268 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-dom-browser-apis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 503,240 V 268 Q 503,276 511,276 H 568 Q 576,276 576,284 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-dom-browser-apis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 361,384 V 396 Q 361,404 353,404 H 200 Q 192,404 192,412 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-dom-browser-apis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 407,384 V 412 Q 407,420 399,420 H 396 Q 388,420 388,428 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-dom-browser-apis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 553,384 V 428 Q 553,436 561,436 H 572 Q 580,436 580,444 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-dom-browser-apis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 599,384 V 444 Q 599,452 607,452 H 760 Q 768,452 768,460 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-dom-browser-apis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 557,560 V 572 Q 557,580 549,580 H 388 Q 380,580 380,588 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-dom-browser-apis-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 603,560 V 588 Q 603,596 595,596 H 580 Q 572,596 572,604 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-dom-browser-apis-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,112 V 132 H 484 V 176"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: document">
          <rect class="dd-mask" x="404" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">document</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: html">
          <rect class="dd-mask" x="404" y="176" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="176" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="182" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="428" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">html</text>
          <text class="dd-wm-accent" x="548" y="234" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: head, body">
          <rect class="dd-mask" x="308" y="320" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="320" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="316" y="326" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="330" y="335" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="384" y="363" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">head</text>
          <rect class="dd-mask" x="500" y="320" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="320" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="326" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="335" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="576" y="363" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">body</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: title, meta, div#app">
          <rect class="dd-mask" x="116" y="496" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="116" y="496" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="124" y="502" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="138" y="511" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="192" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">title</text>
          <rect class="dd-mask" x="308" y="496" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="496" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="316" y="502" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="330" y="511" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="384" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">meta</text>
          <rect class="dd-mask" x="500" y="496" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="496" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="502" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="524" y="511" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="576" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">div#app</text>
          <rect class="dd-mask" x="692" y="496" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="692" y="496" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="700" y="502" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="714" y="511" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="768" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">script</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: h1, p">
          <rect class="dd-mask" x="308" y="640" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="640" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="316" y="646" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="330" y="655" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="384" y="683" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">h1</text>
          <rect class="dd-mask" x="500" y="640" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="640" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="646" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="655" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="576" y="683" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">p</text>
        </g>
        <line class="dd-rule" x1="40" y1="736" x2="920" y2="736" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="752" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="764" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="772" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="764" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="772" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

**Node types:**

| Type             | nodeType | Example                             |
| ---------------- | -------- | ----------------------------------- |
| Element          | 1        | `<div>`, `<p>`                      |
| Text             | 3        | Text inside elements                |
| Comment          | 8        | `<!-- comment -->`                  |
| Document         | 9        | `document`                          |
| DocumentFragment | 11       | `document.createDocumentFragment()` |

### Selecting Elements

```javascript
// By ID -- returns single element or null
const el = document.getElementById('app');

// CSS selector -- returns first match or null
const el = document.querySelector('.card:first-child');

// CSS selector -- returns static NodeList of all matches
const cards = document.querySelectorAll('.card');

// Live HTMLCollection -- updates automatically when DOM changes
const divs = document.getElementsByTagName('div');

// querySelector on a subtree
const container = document.getElementById('list');
const items = container.querySelectorAll('li');
```

**Key distinction:** `querySelectorAll` returns a **static** `NodeList`. `getElementsByTagName` and `getElementsByClassName` return **live** `HTMLCollection` objects that reflect DOM changes in real time.

### Creating and Modifying Elements

```javascript
// Create elements
const div = document.createElement('div');
div.className = 'card';
div.textContent = 'Hello';
div.setAttribute('data-id', '42');

// Append to DOM
document.body.appendChild(div);

// Insert before a reference node
const ref = document.getElementById('reference');
ref.parentNode.insertBefore(div, ref);

// Modern insertion methods
ref.before(div); // Insert before ref
ref.after(div); // Insert after ref
ref.prepend(div); // Insert as first child of ref
ref.append(div); // Insert as last child of ref
ref.replaceWith(div); // Replace ref with div

// Remove element
div.remove();

// Clone
const clone = div.cloneNode(true); // true = deep clone
```

### DocumentFragment for Batch Insertion

```javascript
const fragment = document.createDocumentFragment();

for (let i = 0; i < 1000; i++) {
  const li = document.createElement('li');
  li.textContent = `Item ${i}`;
  fragment.appendChild(li);
}

// Single reflow -- much faster than 1000 individual appends
document.getElementById('list').appendChild(fragment);
```

### Event Bubbling and Capturing

Events propagate through three phases:

1. **Capturing phase** -- Event travels from `window` down to the target
2. **Target phase** -- Event reaches the target element
3. **Bubbling phase** -- Event bubbles back up to `window`

```javascript
// Bubbling (default)
element.addEventListener('click', handler);

// Capturing
element.addEventListener('click', handler, true);
// or
element.addEventListener('click', handler, { capture: true });

// Stop propagation
function handler(e) {
  e.stopPropagation(); // Stops further propagation
  e.stopImmediatePropagation(); // Also stops other handlers on same element
}

// Prevent default browser behavior
function handler(e) {
  e.preventDefault();
}
```

### Event Delegation

Instead of attaching listeners to many child elements, attach one listener to a parent:

```javascript
// BAD: One listener per button
document.querySelectorAll('.btn').forEach((btn) => {
  btn.addEventListener('click', handleClick);
});

// GOOD: One listener on the parent
document.getElementById('toolbar').addEventListener('click', (e) => {
  const btn = e.target.closest('.btn');
  if (!btn) return;

  const action = btn.dataset.action;
  if (action === 'save') save();
  if (action === 'delete') remove();
});
```

**Benefits:**

- Fewer event listeners (better memory usage)
- Dynamically added elements are automatically handled
- Simpler cleanup

### MutationObserver

Watches for changes to the DOM tree:

```javascript
const observer = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    if (mutation.type === 'childList') {
      console.log(
        'Children changed:',
        mutation.addedNodes,
        mutation.removedNodes
      );
    }
    if (mutation.type === 'attributes') {
      console.log('Attribute changed:', mutation.attributeName);
    }
  }
});

observer.observe(document.getElementById('app'), {
  childList: true, // Watch for added/removed children
  attributes: true, // Watch for attribute changes
  subtree: true, // Watch entire subtree
  characterData: true, // Watch text content changes
});

// Stop observing
observer.disconnect();
```

### IntersectionObserver

Detects when an element enters or leaves the viewport (or a parent container):

```javascript
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        // Lazy load image
        const img = entry.target;
        img.src = img.dataset.src;
        observer.unobserve(img); // Stop watching after load
      }
    });
  },
  {
    root: null, // null = viewport
    rootMargin: '50px', // Trigger 50px before element enters
    threshold: 0.1, // 10% of element must be visible
  }
);

document.querySelectorAll('.lazy-img').forEach((img) => {
  observer.observe(img);
});
```

**Use cases:** Lazy loading images, infinite scroll, analytics (tracking element visibility), animation triggers.

### ResizeObserver

Watches for element size changes:

```javascript
const observer = new ResizeObserver((entries) => {
  for (const entry of entries) {
    const { width, height } = entry.contentRect;
    console.log(`Element resized: ${width}x${height}`);

    if (width < 600) {
      entry.target.classList.add('compact');
    } else {
      entry.target.classList.remove('compact');
    }
  }
});

observer.observe(document.getElementById('sidebar'));
```

**Use cases:** Responsive components (independent of viewport), chart resizing, dynamic layouts.

### Client-Side Storage

```javascript
// localStorage -- persists across sessions, ~5-10MB
localStorage.setItem('theme', 'dark');
const theme = localStorage.getItem('theme');
localStorage.removeItem('theme');
localStorage.clear();

// sessionStorage -- cleared when tab closes, ~5-10MB
sessionStorage.setItem('scrollPos', '250');

// Both are synchronous and store strings only
localStorage.setItem('user', JSON.stringify({ name: 'Alice' }));
const user = JSON.parse(localStorage.getItem('user'));
```

**IndexedDB** -- asynchronous, supports large structured data, transactions:

```javascript
const request = indexedDB.open('myDB', 1);

request.onupgradeneeded = (event) => {
  const db = event.target.result;
  const store = db.createObjectStore('users', { keyPath: 'id' });
  store.createIndex('email', 'email', { unique: true });
};

request.onsuccess = (event) => {
  const db = event.target.result;

  // Write
  const tx = db.transaction('users', 'readwrite');
  tx.objectStore('users').add({
    id: 1,
    name: 'Alice',
    email: 'alice@example.com',
  });

  // Read
  const readTx = db.transaction('users', 'readonly');
  const getReq = readTx.objectStore('users').get(1);
  getReq.onsuccess = () => console.log(getReq.result);
};
```

| Feature      | localStorage | sessionStorage | IndexedDB                   |
| ------------ | ------------ | -------------- | --------------------------- |
| Capacity     | ~5-10MB      | ~5-10MB        | Large (GB+)                 |
| Persistence  | Permanent    | Tab session    | Permanent                   |
| API          | Sync         | Sync           | Async                       |
| Data types   | Strings      | Strings        | Structured (objects, blobs) |
| Transactions | No           | No             | Yes                         |

### Web Workers

Run JavaScript in a background thread, keeping the main thread responsive:

```javascript
// main.js
const worker = new Worker('worker.js');

worker.postMessage({ data: largeArray });

worker.onmessage = (event) => {
  console.log('Result:', event.data);
};

worker.onerror = (error) => {
  console.error('Worker error:', error.message);
};

worker.terminate();
```

```javascript
// worker.js
self.onmessage = (event) => {
  const result = heavyComputation(event.data);
  self.postMessage(result);
};

function heavyComputation(data) {
  // CPU-intensive work that won't block the UI
  return data.data.sort((a, b) => a - b);
}
```

**Limitations:** No DOM access, no `window` object, communication via `postMessage` (structured clone algorithm).

### Service Workers

A proxy between the browser and network, enabling offline support and caching:

```javascript
// Register
if ('serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('/sw.js')
    .then((reg) => console.log('SW registered:', reg.scope))
    .catch((err) => console.error('SW registration failed:', err));
}

// sw.js
const CACHE_NAME = 'v1';
const ASSETS = ['/', '/index.html', '/styles.css', '/app.js'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request);
    })
  );
});
```

**Service Worker lifecycle:** Install -> Activate -> Fetch (idle between events)

### requestAnimationFrame

Synchronizes animations with the browser's refresh rate (~60fps):

```javascript
function animate(element) {
  let position = 0;
  let animationId;

  function step(timestamp) {
    position += 2;
    element.style.transform = `translateX(${position}px)`;

    if (position < 500) {
      animationId = requestAnimationFrame(step);
    }
  }

  animationId = requestAnimationFrame(step);

  // Cancel if needed
  // cancelAnimationFrame(animationId);
}
```

**Why not `setInterval`?**

- `requestAnimationFrame` pauses when the tab is hidden (saves battery)
- Syncs with display refresh rate (no tearing or jank)
- Browser can batch and optimize paint operations

### Clipboard API

```javascript
// Modern async Clipboard API
async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    console.log('Copied to clipboard');
  } catch (err) {
    console.error('Failed to copy:', err);
  }
}

async function readFromClipboard() {
  try {
    const text = await navigator.clipboard.readText();
    return text;
  } catch (err) {
    console.error('Failed to read clipboard:', err);
    throw err;
  }
}

// Copy rich content (images, HTML)
async function copyImage(blob) {
  const item = new ClipboardItem({ 'image/png': blob });
  await navigator.clipboard.write([item]);
}
```

**Note:** The Clipboard API requires a secure context (HTTPS) and user gesture (click, keypress) for `readText`.

---

## Common Interview Questions

### Q1: What is the difference between event bubbling and event capturing?

**Answer:** When an event occurs on a DOM element, it goes through three phases. During the **capturing phase**, the event travels from the root (`window`) down through ancestors to the target element. During the **target phase**, the event fires on the actual target. During the **bubbling phase**, the event travels back up from the target to the root.

By default, `addEventListener` registers handlers for the bubbling phase. You can listen during the capturing phase by passing `true` or `{ capture: true }` as the third argument. Most real-world patterns use bubbling (event delegation relies on it), but capturing is useful when you need to intercept events before they reach child elements.

### Q2: Explain event delegation and give a practical example.

**Answer:** Event delegation leverages event bubbling to handle events for many child elements with a single listener on a parent. Instead of attaching `n` listeners to `n` items in a list, you attach one listener to the list container.

```javascript
document.getElementById('todo-list').addEventListener('click', (e) => {
  const deleteBtn = e.target.closest('[data-action="delete"]');
  if (deleteBtn) {
    const item = deleteBtn.closest('.todo-item');
    item.remove();
    return;
  }

  const checkbox = e.target.closest('[data-action="toggle"]');
  if (checkbox) {
    const item = checkbox.closest('.todo-item');
    item.classList.toggle('completed');
  }
});
```

This pattern reduces memory footprint, automatically handles dynamically added elements, and simplifies cleanup.

### Q3: How does IntersectionObserver differ from scroll event listeners for lazy loading?

**Answer:** Scroll event listeners fire on every scroll tick, which can be 60+ times per second. Even with throttling or debouncing, you must call `getBoundingClientRect()` which triggers layout recalculation (forced reflow).

`IntersectionObserver` is asynchronous and runs off the main thread. The browser optimizes intersection checks internally and only calls your callback when visibility actually changes. This results in significantly better scroll performance -- no jank, no forced reflows, and no need for manual throttling.

### Q4: What are the key differences between Web Workers and Service Workers?

**Answer:**

| Aspect               | Web Worker                  | Service Worker                  |
| -------------------- | --------------------------- | ------------------------------- |
| Purpose              | Offload CPU-intensive tasks | Network proxy, offline caching  |
| Lifecycle            | Lives as long as the page   | Persists independently of pages |
| DOM access           | No                          | No                              |
| Network interception | No                          | Yes (`fetch` event)             |
| Scope                | Per-page                    | Per-origin/scope                |
| HTTPS required       | No                          | Yes                             |
| Communication        | `postMessage`               | `postMessage` + events          |

Web Workers are for computation. Service Workers are for network control and offline experiences.

### Q5: When would you use `requestAnimationFrame` instead of `setTimeout` or CSS animations?

**Answer:** Use `requestAnimationFrame` when you need to animate something frame-by-frame with JavaScript logic -- for example, canvas animations, physics simulations, or animations that depend on runtime calculations. It syncs with the browser's paint cycle (~60fps), automatically pauses in background tabs, and avoids the timing issues of `setTimeout`/`setInterval` which can fire at suboptimal times.

Use CSS animations/transitions for simple declarative animations (opacity, transform) since the browser can optimize these on the compositor thread without touching the main thread. `requestAnimationFrame` is the right choice when CSS cannot express the animation logic.

### Q6: What happens when you store a non-string value in localStorage?

**Answer:** `localStorage` stores everything as strings. If you set `localStorage.setItem('count', 42)`, the number `42` is coerced to the string `"42"`. When you read it back with `getItem`, you get the string `"42"`, not the number. For objects, calling `localStorage.setItem('user', { name: 'Alice' })` stores `"[object Object]"` -- the object's `toString()` result -- which is almost certainly not what you want.

You must serialize with `JSON.stringify()` and deserialize with `JSON.parse()`. Be careful with values that `JSON.stringify` cannot handle: `undefined`, functions, `Symbol`, circular references, `Date` objects (they become strings), and `Map`/`Set` (they become empty objects `{}`).

### Q7: Explain the MutationObserver API and when you would use it.

**Answer:** `MutationObserver` watches a DOM subtree for changes -- added/removed nodes, attribute modifications, and text content changes. You configure what to observe via options (`childList`, `attributes`, `characterData`, `subtree`).

Practical use cases include:

- Detecting when a third-party script injects unwanted elements
- Building a "live preview" that reacts to DOM changes
- Implementing undo/redo by tracking mutations
- Accessibility tooling that monitors dynamic content updates
- Polyfilling features that need to know when new elements appear

It replaces the deprecated Mutation Events (`DOMSubtreeModified`, etc.) which had severe performance issues.

---

## Code Examples

### Infinite Scroll with IntersectionObserver

```javascript
function createInfiniteScroll(container, loadMore) {
  const sentinel = document.createElement('div');
  sentinel.className = 'scroll-sentinel';
  container.appendChild(sentinel);

  let loading = false;

  const observer = new IntersectionObserver(
    async (entries) => {
      const entry = entries[0];
      if (entry.isIntersecting && !loading) {
        loading = true;
        try {
          const hasMore = await loadMore();
          if (!hasMore) {
            observer.unobserve(sentinel);
            sentinel.remove();
          }
        } catch (err) {
          console.error('Failed to load more:', err);
        } finally {
          loading = false;
        }
      }
    },
    { rootMargin: '200px' }
  );

  observer.observe(sentinel);

  return () => {
    observer.disconnect();
    sentinel.remove();
  };
}
```

### Debounced Resize Handler with ResizeObserver

```javascript
function observeResize(element, callback, debounceMs = 150) {
  let timeoutId;

  const observer = new ResizeObserver((entries) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      const entry = entries[0];
      if (entry) {
        const { width, height } = entry.contentRect;
        callback({ width, height });
      }
    }, debounceMs);
  });

  observer.observe(element);

  return () => {
    clearTimeout(timeoutId);
    observer.disconnect();
  };
}

// Usage
const cleanup = observeResize(
  document.getElementById('chart'),
  ({ width, height }) => {
    renderChart(width, height);
  }
);
```

### Smooth Animation with requestAnimationFrame

```javascript
function animateValue(element, start, end, duration) {
  let startTime = null;

  function step(timestamp) {
    if (!startTime) startTime = timestamp;
    const elapsed = timestamp - startTime;
    const progress = Math.min(elapsed / duration, 1);

    // Ease-out cubic
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = start + (end - start) * eased;

    element.textContent = Math.round(current).toLocaleString();

    if (progress < 1) {
      requestAnimationFrame(step);
    }
  }

  requestAnimationFrame(step);
}

// Animate a counter from 0 to 10000 over 2 seconds
animateValue(document.getElementById('counter'), 0, 10000, 2000);
```

### Web Worker for Heavy Computation

```javascript
// main.js
function processDataInWorker(data) {
  return new Promise((resolve, reject) => {
    const blob = new Blob(
      [
        `
      self.onmessage = function(e) {
        const data = e.data;
        // Simulate heavy computation
        const result = data
          .filter(item => item.active)
          .map(item => ({ ...item, score: item.value * 2.5 }))
          .sort((a, b) => b.score - a.score);
        self.postMessage(result);
      };
    `,
      ],
      { type: 'application/javascript' }
    );

    const worker = new Worker(URL.createObjectURL(blob));

    worker.onmessage = (e) => {
      resolve(e.data);
      worker.terminate();
      URL.revokeObjectURL(blob);
    };

    worker.onerror = (err) => {
      reject(err);
      worker.terminate();
    };

    worker.postMessage(data);
  });
}
```

---

## Gotchas & Edge Cases

1. **`querySelectorAll` returns a static NodeList.** If you add elements after the query, the NodeList does not update. Use `getElementsByClassName` for a live collection, or re-query when needed.

2. **`innerHTML` destroys event listeners.** Setting `element.innerHTML += '<p>new</p>'` re-parses the entire contents, removing all event listeners on existing children. Use `insertAdjacentHTML` or `appendChild` instead.

3. **`localStorage` triggers events across tabs.** The `storage` event fires in _other_ tabs/windows of the same origin, not in the tab that made the change. This enables cross-tab communication.

4. **`stopPropagation` vs `preventDefault`.** `stopPropagation` stops the event from reaching other handlers. `preventDefault` stops the browser's default action (e.g., navigating on link click, submitting a form). They are independent -- you can call one without the other.

5. **Passive event listeners.** Touch and wheel events default to non-passive, meaning the browser must wait for your handler to call `preventDefault()` before scrolling. Adding `{ passive: true }` tells the browser it can scroll immediately. Chrome now defaults touch/wheel listeners to passive.

6. **IndexedDB is origin-scoped.** `http://example.com` and `https://example.com` have separate databases. Be careful in development when switching between HTTP and HTTPS.

7. **Service Workers require HTTPS** (except `localhost`). They also have a scope -- a SW registered at `/app/sw.js` can only intercept requests under `/app/`.

8. **`document.getElementById` does not need a `#` prefix.** But `querySelector('#id')` does. Mixing these up is a common mistake.

9. **`NodeList` is not an Array.** While modern browsers support `forEach` on NodeList, methods like `map`, `filter`, and `reduce` are not available. Convert with `Array.from(nodeList)` or `[...nodeList]`.

10. **`getBoundingClientRect()` triggers layout.** Calling it in a tight loop (e.g., scroll handler) forces the browser to recalculate layout synchronously. Prefer `IntersectionObserver` for visibility checks.

---

## Quick Reference

| API                                  | Purpose                         | Async          | Browser Support    |
| ------------------------------------ | ------------------------------- | -------------- | ------------------ |
| `querySelector` / `querySelectorAll` | Select elements by CSS selector | No             | All modern         |
| `addEventListener`                   | Attach event handlers           | No             | All modern         |
| `MutationObserver`                   | Watch DOM changes               | Callback-based | All modern         |
| `IntersectionObserver`               | Detect element visibility       | Callback-based | All modern         |
| `ResizeObserver`                     | Detect element size changes     | Callback-based | All modern         |
| `localStorage`                       | Persistent key-value storage    | No             | All modern         |
| `sessionStorage`                     | Session key-value storage       | No             | All modern         |
| `IndexedDB`                          | Large structured data store     | Yes            | All modern         |
| `Web Worker`                         | Background thread computation   | Message-based  | All modern         |
| `Service Worker`                     | Network proxy / offline cache   | Event-based    | All modern (HTTPS) |
| `requestAnimationFrame`              | Frame-synced animation          | Callback-based | All modern         |
| `Clipboard API`                      | Read/write clipboard            | Promise-based  | All modern (HTTPS) |

| Event Method                   | Effect                                                  |
| ------------------------------ | ------------------------------------------------------- |
| `e.stopPropagation()`          | Stop event from reaching other elements                 |
| `e.stopImmediatePropagation()` | Stop event from reaching other handlers on same element |
| `e.preventDefault()`           | Cancel browser default action                           |
| `e.target`                     | Element that originally triggered the event             |
| `e.currentTarget`              | Element the handler is attached to                      |
| `e.target.closest(selector)`   | Find nearest ancestor matching selector                 |

| Storage Comparison | localStorage | sessionStorage    | IndexedDB   | Cookies                |
| ------------------ | ------------ | ----------------- | ----------- | ---------------------- |
| Max size           | ~5-10MB      | ~5-10MB           | GB+         | ~4KB                   |
| Sent to server     | No           | No                | No          | Yes (every request)    |
| Accessible from    | Same origin  | Same origin + tab | Same origin | Configurable           |
| Expiration         | Manual       | Tab close         | Manual      | Configurable           |
| API style          | Sync         | Sync              | Async       | Sync (document.cookie) |
