# Testing Strategy

## Overview

Testing is the backbone of reliable software. For full-stack engineers, testing knowledge spans the entire stack: from unit-testing a utility function, to integration-testing an API endpoint with a real database, to running end-to-end tests that simulate actual user flows in a browser. Understanding the testing pyramid, knowing when to apply each testing strategy, and being fluent in TDD are skills that interviewers use to distinguish senior engineers from junior ones.

Testing is not just about catching bugs. It is about enabling confident refactoring, documenting system behavior, facilitating code review, and serving as a safety net for rapid iteration. Engineers who test well ship faster because they spend less time debugging in production.

---

## Core Concepts

### The Testing Pyramid

The testing pyramid is a model for balancing test types:

```html preview title="The Testing Pyramid"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Testing Pyramid</title>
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
    <p class="eyebrow">Steps · Backend Cloud</p>
    <h1>The Testing Pyramid</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-testing-strategy-0-0-title 05-testing-strategy-0-0-desc">
        <title id="05-testing-strategy-0-0-title">The Testing Pyramid</title>
        <desc id="05-testing-strategy-0-0-desc">Steps diagram for The Testing Pyramid illustrating relationships across Unit Tests (Many, fast, cheap), Integration Tests (Moderate number, real DB/API boundaries), E2E Tests (Few, slow, expensive — critical user journey</desc>
        <defs>
          <pattern id="05-testing-strategy-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-testing-strategy-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-testing-strategy-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-testing-strategy-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-testing-strategy-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-testing-strategy-0-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="2" data-index="2" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Unit Tests">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Unit Tests</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Many, fast, cheap)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Integration Tests">
          <text class="dd-txt-accent" data-role="number" data-step="2" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="2" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Integration Tests</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Moderate number, real DB/API</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">boundaries)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: E2E Tests">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">E2E Tests</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Few, slow, expensive — critical</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">user journeys)</text>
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

**Unit tests (base):**

- Test individual functions, methods, or components in isolation
- Fast to run (milliseconds each)
- No external dependencies (databases, APIs, file system)
- Should make up ~70% of your test suite

**Integration tests (middle):**

- Test how components work together
- May involve databases, message queues, or external services
- Slower than unit tests (seconds each)
- Should make up ~20% of your test suite

**E2E tests (top):**

- Test complete user workflows through the real UI
- Slowest and most brittle
- Highest confidence that the system works as a whole
- Should make up ~10% of your test suite

### Unit Testing

Unit tests verify the smallest testable parts of an application in isolation.

**Characteristics:**

- Test one thing at a time
- No network calls, database queries, or file I/O
- Mock or stub external dependencies
- Run in milliseconds
- Deterministic (same input, same output, every time)

**Popular frameworks:**

- **JavaScript/TypeScript**: Jest, Vitest
- **Python**: pytest, unittest
- **Go**: testing (built-in), testify
- **Java**: JUnit, TestNG

### Integration Testing

Integration tests verify that multiple components work correctly together.

**What to test:**

- API endpoints with real database connections
- Service-to-service communication
- Message queue producer/consumer interactions
- Third-party API integrations (with contract tests)
- Authentication and authorization flows

**Best practices:**

- Use a dedicated test database (Docker containers work well)
- Reset state between tests (truncate tables, not drop/recreate)
- Test both happy paths and error scenarios
- Use realistic but synthetic test data

### End-to-End Testing

E2E tests simulate real user behavior in a browser or API client.

**Playwright** (recommended for modern projects):

- Cross-browser support (Chromium, Firefox, WebKit)
- Auto-wait mechanism reduces flakiness
- Built-in test generators and trace viewers
- Supports multiple languages (JS/TS, Python, Java, .NET)

**Cypress:**

- Excellent developer experience with time-travel debugging
- Real-time reloads during development
- Limited to Chromium-based browsers and Firefox
- Runs inside the browser (different architecture from Playwright)

**When to write E2E tests:**

- Critical user flows (login, checkout, payment)
- Flows that cross multiple services
- Regression tests for high-severity bugs
- Smoke tests after deployment

### Test Data Management

Managing test data is one of the hardest parts of testing.

**Factories:**

- Functions that generate test data with sensible defaults
- Allow overriding specific fields for different test scenarios
- Example: `createUser({ email: 'test@example.com' })` fills in all other fields

**Fixtures:**

- Pre-defined static data loaded before tests
- Good for reference data that rarely changes
- Can become brittle if tightly coupled to tests

**Seeding:**

- Populating a database with initial data for testing
- Use migration-based seeding for consistency
- Seed once, use database transactions for isolation within tests

**Database strategies:**

- **Transaction rollback**: Wrap each test in a transaction, roll back after
- **Truncate and reseed**: Clear tables between test suites
- **Unique databases**: Each test run gets its own database (expensive but isolated)

### Mocking Strategies

Mocking replaces real dependencies with controlled substitutes.

**Types of test doubles:**

- **Stub**: Returns predefined responses (no verification)
- **Mock**: Records calls and allows assertions on interactions
- **Spy**: Wraps real implementation, records calls
- **Fake**: Simplified working implementation (e.g., in-memory database)

**When to mock:**

- External APIs and services
- Time-dependent operations (dates, timers)
- Random number generation
- File system and network operations

**When NOT to mock:**

- The code under test itself
- Simple pure functions
- Database queries in integration tests (use a real database)
- Excessively (over-mocking leads to tests that pass but miss real bugs)

### Test-Driven Development (TDD)

TDD is a development workflow where you write tests before implementation.

**The TDD cycle:**

1. **RED**: Write a failing test that describes the desired behavior
2. **GREEN**: Write the minimum code to make the test pass
3. **REFACTOR**: Improve the code while keeping tests green

**Benefits:**

- Forces you to think about the interface before implementation
- Produces testable code by design
- Creates comprehensive test coverage naturally
- Documents expected behavior as executable specifications

**When TDD works best:**

- Well-understood requirements
- Pure functions and business logic
- API endpoint design
- Bug fixes (write a test that reproduces the bug first)

### Testing Microservices

Microservices introduce unique testing challenges.

**Contract testing:**

- Verify that service interfaces match consumer expectations
- Tools: Pact, Spring Cloud Contract
- Consumer-driven contracts: the consumer defines what it expects, the provider verifies it meets those expectations
- Prevents breaking changes across service boundaries

**Service virtualization:**

- Simulate dependent services that are expensive or unavailable
- Use tools like WireMock or MockServer
- Record real interactions and replay them

**Testing strategies for microservices:**

1. Test each service independently with unit and integration tests
2. Use contract tests for inter-service communication
3. Run E2E tests sparingly against a full environment
4. Use consumer-driven contracts to catch breaking API changes early

### Load Testing

Load testing verifies that your system handles expected and peak traffic.

**Tools:**

- **k6** (JavaScript scripting, good for developers)
- **Locust** (Python scripting)
- **Apache JMeter** (GUI-based, enterprise)
- **Artillery** (YAML-based, Node.js)

**Types of load tests:**

- **Smoke test**: Minimal load to verify the system works
- **Load test**: Expected traffic levels
- **Stress test**: Beyond expected capacity to find breaking points
- **Soak test**: Sustained load over time to find memory leaks

---

## Practical Scenarios

### Scenario 1: Setting Up a Testing Strategy for a New Project

You are starting a new full-stack project with a React frontend and Node.js backend.

**Approach:**

1. Set up Vitest for frontend unit tests and Jest for backend unit tests
2. Configure a test database with Docker Compose
3. Write integration tests for API endpoints using supertest
4. Set up Playwright for critical E2E flows
5. Create test data factories for common entities
6. Add coverage thresholds (80% minimum) to CI pipeline
7. Run unit and integration tests on every PR, E2E tests on merge to main

### Scenario 2: Reducing Flaky E2E Tests

Your test suite has a 15% flakiness rate, causing developers to ignore failures.

**Approach:**

1. Identify the most flaky tests using test analytics
2. Replace arbitrary waits (`sleep(5000)`) with proper assertions and auto-wait
3. Isolate test data so tests do not depend on shared state
4. Use Playwright's auto-waiting and locator-based selectors
5. Add retry mechanisms for genuinely non-deterministic operations
6. Quarantine consistently flaky tests while fixing root causes
7. Set up alerts when flakiness rate exceeds a threshold

### Scenario 3: Adding Tests to a Legacy Codebase

You inherit a codebase with zero test coverage and need to add tests.

**Approach:**

1. Start with characterization tests: tests that document existing behavior
2. Add integration tests for the most critical API endpoints first
3. Extract pure functions from complex methods and unit-test them
4. Add E2E tests for the top 3 user flows
5. Set up coverage reporting to track progress
6. Require tests for all new code (ratchet coverage upward)
7. Refactor toward testability incrementally

### Scenario 4: Testing a Payment Flow

You need to test a checkout and payment processing flow.

**Approach:**

1. Unit test the price calculation, tax, and discount logic
2. Mock the payment provider API for integration tests
3. Use the payment provider's sandbox environment for staging E2E tests
4. Test edge cases: expired cards, insufficient funds, network timeouts, duplicate submissions
5. Verify idempotency: charging twice with the same idempotency key should not double-charge
6. Test webhook handling for async payment confirmations
7. Load test the payment flow to ensure it handles peak traffic

---

## Interview Questions

### Q1: Explain the testing pyramid and why it matters.

**Answer:**

The testing pyramid suggests having many fast unit tests at the base, fewer integration tests in the middle, and a small number of E2E tests at the top.

**Why this structure matters:**

Unit tests run in milliseconds, provide fast feedback, and are cheap to write and maintain. They form the foundation because they catch most logic bugs early.

Integration tests are slower but verify that components work together correctly. They catch issues that unit tests miss, like incorrect database queries, serialization bugs, or misconfigured middleware.

E2E tests provide the highest confidence but are the slowest, most expensive, and most brittle. A test that clicks through a browser is susceptible to timing issues, network latency, and UI changes.

**The anti-pattern is an inverted pyramid** (also called the "ice cream cone"): mostly E2E tests, few unit tests. This leads to slow CI pipelines, flaky test suites, and developers who stop trusting or running tests.

**Practical balance:**

- 70% unit tests: business logic, utilities, component rendering
- 20% integration tests: API endpoints, database operations
- 10% E2E tests: login, checkout, critical user journeys

### Q2: What is TDD and when would you use it?

**Answer:**

TDD (Test-Driven Development) is a workflow where you write a failing test first, then write the minimum code to make it pass, then refactor.

**The cycle:** RED (failing test) -> GREEN (make it pass) -> REFACTOR (clean up)

**When I use TDD:**

- Implementing business logic with clear requirements
- Writing utility functions and parsers
- Building API endpoints (write the request/response test first)
- Fixing bugs (write a test that reproduces the bug, then fix it)
- Designing interfaces (the test forces you to think about the API)

**When I might skip strict TDD:**

- Exploratory prototyping where requirements are unclear
- UI layout and styling work
- Configuration-heavy tasks (setting up build tools)
- One-off scripts

**Benefits of TDD:**

- Every line of code has a test because the test came first
- Forces small, focused functions that are easy to test
- Acts as living documentation of expected behavior
- Enables confident refactoring because you know if you broke something immediately

### Q3: How do you decide what to mock and what to use real dependencies for?

**Answer:**

**Mock when:**

- The dependency is external and unreliable (third-party APIs)
- The dependency is slow (network calls, file I/O in unit tests)
- You need to test specific scenarios that are hard to reproduce (network errors, rate limiting, timeout)
- The dependency has side effects you want to avoid (sending emails, charging credit cards)

**Use real dependencies when:**

- Testing database queries (use a test database with Docker)
- The integration itself is what you are testing
- Mocking would hide real bugs (e.g., SQL syntax errors)
- The dependency is fast and deterministic

**Dangers of over-mocking:**

- Tests pass but the real system fails because the mock does not match reality
- Tests become tightly coupled to implementation details
- Refactoring becomes harder because every internal change breaks mock setups
- False confidence in test coverage

**My rule of thumb:** Mock at the boundary of your system (external APIs, email services, payment providers). Use real dependencies for everything inside your system boundary (your own database, your own services in integration tests).

### Q4: How would you test a microservices-based system?

**Answer:**

**Layer 1 - Unit tests per service:**
Each service has its own unit test suite that runs independently. These test business logic, validation, and data transformation.

**Layer 2 - Integration tests per service:**
Each service runs integration tests against its own database and any direct dependencies, using Docker Compose to spin up required infrastructure.

**Layer 3 - Contract tests between services:**
Consumer-driven contract tests (using Pact or similar) verify that service APIs match consumer expectations. The consumer team writes contract specifications. The provider team verifies their service meets those specifications. This catches breaking changes before they reach production.

**Layer 4 - E2E tests in a staging environment:**
A small suite of tests runs against the full system in a staging environment. These test the most critical cross-service flows only.

**Key principles:**

- Each service is independently testable
- Contract tests replace the need for extensive cross-service integration tests
- E2E tests are kept to a minimum (they are the most expensive and brittle)
- Each team owns their service's tests

### Q5: How do you handle test data management?

**Answer:**

**Factories (my preferred approach):**

```
createUser({ email: 'test@example.com' })
// Returns a complete user object with all required fields filled with defaults
```

Factories generate test data with sensible defaults. You override only the fields relevant to your test. This keeps tests readable and maintainable because you are not distracted by irrelevant data setup.

**Database isolation strategies:**

- **Transaction rollback**: Wrap each test in a transaction, roll back at the end. Fast but does not work for tests that involve multiple database connections.
- **Truncate between tests**: Clear all tables between test suites. Slower but simpler.
- **Unique databases per test run**: Maximum isolation but expensive in CI.

**Best practices:**

- Never rely on data created by another test (tests must be independent)
- Use factories instead of fixtures for data that varies between tests
- Keep seed data minimal and focused on reference data
- Clean up after tests to prevent state leakage
- Use deterministic IDs or sequences to make debugging easier

### Q6: What makes E2E tests flaky, and how do you fix it?

**Answer:**

**Common causes of flakiness:**

1. **Race conditions**: Tests run faster than the UI updates. Fix by using auto-wait mechanisms (Playwright handles this well) and asserting on visible elements rather than using arbitrary sleeps.

2. **Shared state**: Tests depend on data created by other tests. Fix by isolating test data and cleaning up before each test.

3. **Timing issues**: Animations, debounced inputs, lazy loading. Fix by disabling animations in tests and waiting for specific conditions.

4. **External dependencies**: Tests call real APIs that are unreliable. Fix by mocking external services or using stable test environments.

5. **Non-deterministic data**: Tests depend on the current time, random values, or dynamic content. Fix by controlling time and using deterministic test data.

**Prevention strategies:**

- Use Playwright's auto-waiting and web-first assertions
- Use data-testid attributes for reliable element selection
- Run tests in isolated browser contexts
- Use test fixtures that create and clean up their own data
- Retry flaky tests automatically but track flakiness metrics
- Quarantine consistently flaky tests and fix them as a priority

### Q7: Explain contract testing and when you would use it.

**Answer:**

Contract testing verifies that the interface between two services (the "contract") is honored by both sides. It is especially valuable in microservices architectures.

**Consumer-driven contracts:**

1. The consumer (client) writes a contract that describes the requests it makes and the responses it expects
2. The provider (server) runs these contracts against its real implementation
3. If the provider changes its API in a way that breaks the contract, the test fails

**Tools:** Pact is the most popular. The workflow is:

- Consumer generates a "pact file" describing its expectations
- Pact file is shared (via a Pact Broker or CI artifact)
- Provider verifies the pact against its actual API

**When to use contract testing:**

- Multiple teams own different services
- Services evolve independently with different release cycles
- You want to catch breaking API changes before deployment
- E2E tests across services are too slow or flaky

**When NOT to use contract testing:**

- Monolithic applications
- Services owned by the same team (communication is easier)
- Simple CRUD APIs that rarely change

### Q8: How do you approach load testing?

**Answer:**

**Process:**

1. Define performance requirements (response time P99, throughput, concurrent users)
2. Identify critical endpoints and flows to test
3. Write load test scripts that simulate realistic user behavior
4. Run baseline tests to establish current performance
5. Gradually increase load to find the breaking point
6. Analyze bottlenecks (CPU, memory, database, network)
7. Optimize and retest
8. Set up performance regression tests in CI

**Test types:**

- **Smoke test**: 1-5 users, verify the system works under minimal load
- **Load test**: Expected peak traffic, verify acceptable response times
- **Stress test**: 2-3x expected traffic, find breaking points and degradation patterns
- **Soak test**: Sustained load for hours, find memory leaks and resource exhaustion

**Key metrics to monitor:**

- Response time (P50, P95, P99)
- Throughput (requests per second)
- Error rate
- CPU and memory utilization
- Database query time and connection pool usage

---

## Code Examples

### Jest Unit Tests (TypeScript)

```typescript
// utils/pricing.ts
interface PricingInput {
  readonly basePrice: number;
  readonly quantity: number;
  readonly discountPercent: number;
  readonly taxRate: number;
}

interface PricingResult {
  readonly subtotal: number;
  readonly discount: number;
  readonly tax: number;
  readonly total: number;
}

export const calculatePricing = (input: PricingInput): PricingResult => {
  const subtotal = input.basePrice * input.quantity;
  const discount = subtotal * (input.discountPercent / 100);
  const taxableAmount = subtotal - discount;
  const tax = taxableAmount * (input.taxRate / 100);
  const total = taxableAmount + tax;

  return { subtotal, discount, tax, total };
};
```

```typescript
// utils/pricing.test.ts
import { calculatePricing } from './pricing';

describe('calculatePricing', () => {
  it('calculates pricing with no discount', () => {
    const result = calculatePricing({
      basePrice: 100,
      quantity: 2,
      discountPercent: 0,
      taxRate: 10,
    });

    expect(result).toEqual({
      subtotal: 200,
      discount: 0,
      tax: 20,
      total: 220,
    });
  });

  it('applies percentage discount before tax', () => {
    const result = calculatePricing({
      basePrice: 100,
      quantity: 1,
      discountPercent: 20,
      taxRate: 10,
    });

    expect(result).toEqual({
      subtotal: 100,
      discount: 20,
      tax: 8,
      total: 88,
    });
  });

  it('handles zero quantity', () => {
    const result = calculatePricing({
      basePrice: 100,
      quantity: 0,
      discountPercent: 10,
      taxRate: 10,
    });

    expect(result.total).toBe(0);
  });

  it('handles 100% discount', () => {
    const result = calculatePricing({
      basePrice: 50,
      quantity: 3,
      discountPercent: 100,
      taxRate: 10,
    });

    expect(result.total).toBe(0);
  });
});
```

### Go Table-Driven Tests

```go
// pricing/pricing.go
package pricing

type PricingInput struct {
    BasePrice       float64
    Quantity        int
    DiscountPercent float64
    TaxRate         float64
}

type PricingResult struct {
    Subtotal float64
    Discount float64
    Tax      float64
    Total    float64
}

func Calculate(input PricingInput) PricingResult {
    subtotal := input.BasePrice * float64(input.Quantity)
    discount := subtotal * (input.DiscountPercent / 100)
    taxable := subtotal - discount
    tax := taxable * (input.TaxRate / 100)
    total := taxable + tax

    return PricingResult{
        Subtotal: subtotal,
        Discount: discount,
        Tax:      tax,
        Total:    total,
    }
}
```

```go
// pricing/pricing_test.go
package pricing

import (
    "testing"
)

func TestCalculate(t *testing.T) {
    tests := []struct {
        name     string
        input    PricingInput
        expected PricingResult
    }{
        {
            name: "no discount",
            input: PricingInput{
                BasePrice: 100, Quantity: 2,
                DiscountPercent: 0, TaxRate: 10,
            },
            expected: PricingResult{
                Subtotal: 200, Discount: 0,
                Tax: 20, Total: 220,
            },
        },
        {
            name: "with discount",
            input: PricingInput{
                BasePrice: 100, Quantity: 1,
                DiscountPercent: 20, TaxRate: 10,
            },
            expected: PricingResult{
                Subtotal: 100, Discount: 20,
                Tax: 8, Total: 88,
            },
        },
        {
            name: "zero quantity",
            input: PricingInput{
                BasePrice: 100, Quantity: 0,
                DiscountPercent: 10, TaxRate: 10,
            },
            expected: PricingResult{
                Subtotal: 0, Discount: 0,
                Tax: 0, Total: 0,
            },
        },
    }

    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            result := Calculate(tt.input)
            if result != tt.expected {
                t.Errorf("Calculate(%v) = %v, want %v",
                    tt.input, result, tt.expected)
            }
        })
    }
}
```

### Python pytest with Fixtures

```python
# tests/conftest.py
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.models import Base
from app.factories import UserFactory, OrderFactory


@pytest.fixture(scope="session")
def engine():
    engine = create_engine("postgresql://test:test@localhost:5432/testdb")
    Base.metadata.create_all(engine)
    yield engine
    Base.metadata.drop_all(engine)


@pytest.fixture
def db_session(engine):
    connection = engine.connect()
    transaction = connection.begin()
    session = sessionmaker(bind=connection)()

    yield session

    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture
def user_factory(db_session):
    def create_user(**overrides):
        defaults = {
            "email": "user@example.com",
            "name": "Test User",
            "is_active": True,
        }
        merged = {**defaults, **overrides}
        user = UserFactory.build(**merged)
        db_session.add(user)
        db_session.flush()
        return user

    return create_user
```

```python
# tests/test_order_service.py
import pytest
from app.services.order_service import OrderService
from app.exceptions import InsufficientStockError


class TestOrderService:
    def test_create_order_with_valid_items(self, db_session, user_factory):
        user = user_factory(email="buyer@example.com")
        service = OrderService(db_session)

        order = service.create_order(
            user_id=user.id,
            items=[
                {"product_id": "prod-1", "quantity": 2},
                {"product_id": "prod-2", "quantity": 1},
            ],
        )

        assert order.user_id == user.id
        assert len(order.items) == 2
        assert order.status == "pending"

    def test_create_order_fails_with_insufficient_stock(
        self, db_session, user_factory
    ):
        user = user_factory()
        service = OrderService(db_session)

        with pytest.raises(InsufficientStockError):
            service.create_order(
                user_id=user.id,
                items=[{"product_id": "prod-1", "quantity": 9999}],
            )

    def test_cancel_order_refunds_stock(self, db_session, user_factory):
        user = user_factory()
        service = OrderService(db_session)

        order = service.create_order(
            user_id=user.id,
            items=[{"product_id": "prod-1", "quantity": 1}],
        )

        cancelled = service.cancel_order(order.id)

        assert cancelled.status == "cancelled"
```

### API Integration Tests (Node.js with supertest)

```typescript
// tests/integration/users.test.ts
import request from 'supertest';
import { app } from '../../src/app';
import { db } from '../../src/database';
import { createTestUser } from '../factories/user';

describe('Users API', () => {
  beforeEach(async () => {
    await db.migrate.latest();
    await db.seed.run();
  });

  afterEach(async () => {
    await db('users').truncate();
  });

  afterAll(async () => {
    await db.destroy();
  });

  describe('GET /api/users/:id', () => {
    it('returns a user by ID', async () => {
      const user = await createTestUser({
        email: 'test@example.com',
        name: 'Test User',
      });

      const response = await request(app)
        .get(`/api/users/${user.id}`)
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        data: {
          id: user.id,
          email: 'test@example.com',
          name: 'Test User',
          createdAt: expect.any(String),
        },
      });
    });

    it('returns 404 for non-existent user', async () => {
      const response = await request(app)
        .get('/api/users/non-existent-id')
        .expect(404);

      expect(response.body).toEqual({
        success: false,
        error: 'User not found',
      });
    });
  });

  describe('POST /api/users', () => {
    it('creates a new user', async () => {
      const response = await request(app)
        .post('/api/users')
        .send({
          email: 'new@example.com',
          name: 'New User',
          password: 'securePassword123!',
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.email).toBe('new@example.com');

      const dbUser = await db('users')
        .where({ email: 'new@example.com' })
        .first();
      expect(dbUser).toBeDefined();
    });

    it('rejects duplicate email', async () => {
      await createTestUser({ email: 'existing@example.com' });

      const response = await request(app)
        .post('/api/users')
        .send({
          email: 'existing@example.com',
          name: 'Duplicate User',
          password: 'securePassword123!',
        })
        .expect(409);

      expect(response.body.error).toContain('already exists');
    });

    it('validates required fields', async () => {
      const response = await request(app)
        .post('/api/users')
        .send({ email: 'incomplete@example.com' })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });
});
```

### Playwright E2E Tests

```typescript
// e2e/checkout.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Checkout Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Seed test data via API
    await page.request.post('/api/test/seed', {
      data: { scenario: 'checkout' },
    });
  });

  test('completes checkout with valid payment', async ({ page }) => {
    // Navigate to product page
    await page.goto('/products/test-product');

    // Add to cart
    await page.getByRole('button', { name: 'Add to Cart' }).click();
    await expect(page.getByTestId('cart-count')).toHaveText('1');

    // Go to cart
    await page.getByRole('link', { name: 'Cart' }).click();
    await expect(page).toHaveURL('/cart');

    // Proceed to checkout
    await page.getByRole('button', { name: 'Checkout' }).click();

    // Fill shipping info
    await page.getByLabel('Full Name').fill('Test User');
    await page.getByLabel('Address').fill('123 Test St');
    await page.getByLabel('City').fill('Test City');
    await page.getByLabel('Zip Code').fill('12345');

    // Fill payment info (test card)
    await page.getByLabel('Card Number').fill('4242424242424242');
    await page.getByLabel('Expiry').fill('12/30');
    await page.getByLabel('CVC').fill('123');

    // Place order
    await page.getByRole('button', { name: 'Place Order' }).click();

    // Verify confirmation
    await expect(page.getByTestId('order-confirmation')).toBeVisible();
    await expect(page.getByText('Order confirmed')).toBeVisible();
    await expect(page.getByTestId('order-number')).toContainText(/ORD-/);
  });

  test('shows validation errors for invalid payment', async ({ page }) => {
    await page.goto('/cart');
    await page.getByRole('button', { name: 'Checkout' }).click();

    // Submit without filling required fields
    await page.getByRole('button', { name: 'Place Order' }).click();

    // Verify validation messages
    await expect(page.getByText('Full name is required')).toBeVisible();
    await expect(page.getByText('Card number is required')).toBeVisible();
  });
});
```

### Load Testing with k6

```javascript
// load-tests/checkout-load.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const errorRate = new Rate('errors');
const checkoutDuration = new Trend('checkout_duration');

export const options = {
  stages: [
    { duration: '1m', target: 10 }, // Ramp up to 10 users
    { duration: '5m', target: 50 }, // Ramp up to 50 users
    { duration: '5m', target: 50 }, // Sustain 50 users
    { duration: '2m', target: 100 }, // Peak at 100 users
    { duration: '1m', target: 0 }, // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
    errors: ['rate<0.01'],
  },
};

export default function () {
  const baseUrl = 'https://staging-api.example.com';

  // Browse products
  const products = http.get(`${baseUrl}/api/products`);
  check(products, {
    'products status 200': (r) => r.status === 200,
  });

  sleep(1);

  // Add to cart
  const addToCart = http.post(
    `${baseUrl}/api/cart/items`,
    JSON.stringify({ productId: 'prod-1', quantity: 1 }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  check(addToCart, {
    'add to cart status 200': (r) => r.status === 200,
  });

  sleep(0.5);

  // Checkout
  const start = Date.now();
  const checkout = http.post(
    `${baseUrl}/api/orders`,
    JSON.stringify({
      shippingAddress: { city: 'Test City', zip: '12345' },
      paymentMethod: 'test-card',
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );

  checkoutDuration.add(Date.now() - start);
  errorRate.add(checkout.status !== 201);

  check(checkout, {
    'checkout status 201': (r) => r.status === 201,
    'checkout has order ID': (r) =>
      JSON.parse(r.body).data.orderId !== undefined,
  });

  sleep(2);
}
```

### Test Factory Pattern (TypeScript)

```typescript
// tests/factories/user.ts
import { faker } from '@faker-js/faker';
import { db } from '../../src/database';

interface UserOverrides {
  readonly email?: string;
  readonly name?: string;
  readonly role?: 'admin' | 'user';
  readonly isActive?: boolean;
}

interface TestUser {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly role: 'admin' | 'user';
  readonly isActive: boolean;
  readonly createdAt: Date;
}

export const buildUser = (
  overrides: UserOverrides = {}
): Omit<TestUser, 'id' | 'createdAt'> => ({
  email: overrides.email ?? faker.internet.email(),
  name: overrides.name ?? faker.person.fullName(),
  role: overrides.role ?? 'user',
  isActive: overrides.isActive ?? true,
});

export const createTestUser = async (
  overrides: UserOverrides = {}
): Promise<TestUser> => {
  const userData = buildUser(overrides);
  const [user] = await db('users').insert(userData).returning('*');
  return user;
};

export const createTestUsers = async (
  count: number,
  overrides: UserOverrides = {}
): Promise<readonly TestUser[]> => {
  const users = Array.from({ length: count }, (_, i) =>
    buildUser({
      ...overrides,
      email: overrides.email ?? `user-${i}@example.com`,
    })
  );
  return db('users').insert(users).returning('*');
};
```

---

## Quick Reference

### Testing Pyramid Ratios

| Level       | Proportion | Speed   | Confidence | Cost   |
| ----------- | ---------- | ------- | ---------- | ------ |
| Unit        | ~70%       | ms      | Low-Med    | Low    |
| Integration | ~20%       | seconds | Medium     | Medium |
| E2E         | ~10%       | minutes | High       | High   |

### TDD Cycle

```html preview title="TDD Cycle"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TDD Cycle</title>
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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>TDD Cycle</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 384" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-testing-strategy-1-1-title 05-testing-strategy-1-1-desc">
        <title id="05-testing-strategy-1-1-title">TDD Cycle</title>
        <desc id="05-testing-strategy-1-1-desc">Architecture diagram for TDD Cycle illustrating relationships across 1. RED Write a failing test, 2. GREEN Write minimum code to pass, 3. REFACTOR Clean up while tests stay green.</desc>
        <defs>
          <pattern id="05-testing-strategy-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-testing-strategy-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-testing-strategy-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-testing-strategy-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-testing-strategy-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-testing-strategy-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 220,166 H 240 V 170 H 312" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#05-testing-strategy-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 496,162 H 509 Q 516,162 516,169 V 170 Q 516,177 523,177 H 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-testing-strategy-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 588,155 H 540 Q 532,155 532,147 V 116 Q 532,108 524,108 H 32 Q 24,108 24,116 V 166 Q 24,174 32,174 H 68" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-testing-strategy-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 220,166 H 240 V 170 H 312"/>
        <rect class="dd-mask" x="246" y="89" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="278" y="98" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4. REPEAT</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 1. RED">
          <rect class="dd-mask" x="68" y="132" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="68" y="132" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="76" y="138" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="92" y="147" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="144" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. RED</text>
          <text class="dd-txt-muted" x="144" y="187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Write a failing test</text>
          <text class="dd-wm-accent" x="212" y="194" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 2. GREEN">
          <rect class="dd-mask" x="312" y="132" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="312" y="132" width="184" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="320" y="138" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="334" y="147" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="404" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. GREEN</text>
          <text class="dd-txt-muted" x="404" y="187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Write minimum code to pass</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 3. REFACTOR">
          <rect class="dd-mask" x="588" y="128" width="212" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="588" y="128" width="212" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="596" y="134" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="610" y="143" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="694" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. REFACTOR</text>
          <text class="dd-txt-muted" x="694" y="187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Clean up while tests stay green</text>
        </g>
        <line class="dd-rule" x1="40" y1="332" x2="920" y2="332" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="348" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="360" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="360" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### Test Double Types

| Type | Purpose                      | Verifies Calls? |
| ---- | ---------------------------- | --------------- |
| Stub | Returns predetermined data   | No              |
| Mock | Returns data + records calls | Yes             |
| Spy  | Wraps real implementation    | Yes             |
| Fake | Simplified implementation    | No              |

### Common Test Patterns

```
Arrange -> Act -> Assert (AAA)
Given   -> When -> Then   (BDD)
```

### What to Test at Each Level

**Unit tests:**

- Pure functions and business logic
- Input validation and parsing
- Data transformations
- Error handling paths
- Edge cases (empty arrays, null, boundary values)

**Integration tests:**

- API request/response cycles
- Database CRUD operations
- Authentication and authorization
- Error responses and status codes
- Query filtering, pagination, sorting

**E2E tests:**

- Login and registration
- Core business flows (checkout, booking, submission)
- Cross-page navigation
- Critical error handling visible to users

### Coverage Thresholds

```json
{
  "coverageThreshold": {
    "global": {
      "branches": 80,
      "functions": 80,
      "lines": 80,
      "statements": 80
    }
  }
}
```

### Testing Commands Cheat Sheet

```bash
# JavaScript/TypeScript
npx jest --coverage                     # Run with coverage
npx jest --watch                        # Watch mode
npx jest --testPathPattern=users        # Run specific tests
npx playwright test                     # Run E2E tests
npx playwright test --headed            # Run with browser visible
npx playwright show-report              # View test report

# Python
pytest -v                               # Verbose output
pytest --cov=app                        # With coverage
pytest -k "test_create_order"           # Run specific tests
pytest --tb=short                       # Short tracebacks
pytest -x                               # Stop on first failure

# Go
go test ./...                           # Run all tests
go test -v ./pricing/...                # Verbose, specific package
go test -cover ./...                    # With coverage
go test -run TestCalculate              # Run specific test
go test -bench=. ./...                  # Run benchmarks

# k6 load testing
k6 run load-tests/checkout-load.js      # Run load test
k6 run --vus 50 --duration 5m script.js # Quick ad-hoc test
```
