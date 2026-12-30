# Async Programming Deep Dive

This file goes far beyond the basic asyncio patterns covered in the LLD concurrency file.
It covers event loop internals, structured concurrency, backpressure, error handling with
exception groups, and production-ready async patterns.

---

## Table of Contents

1. [Event Loop Internals](#1-event-loop-internals)
2. [Coroutines vs Threads vs Processes Decision Tree](#2-decision-tree)
3. [asyncio Patterns](#3-asyncio-patterns)
4. [Structured Concurrency](#4-structured-concurrency)
5. [Error Handling in Async Code](#5-error-handling-in-async-code)
6. [Async Generators and Context Managers](#6-async-generators-and-context-managers)
7. [Common Pitfalls](#7-common-pitfalls)
8. [Backpressure Handling](#8-backpressure-handling)
9. [Complete Examples](#9-complete-examples)
10. [Common Interview Questions](#10-common-interview-questions)
11. [Gotchas](#11-gotchas)
12. [Quick Reference](#12-quick-reference)

---

## 1. Event Loop Internals

The event loop is the engine that drives all async execution. Understanding its internals
separates juniors from seniors in interviews.

### How the Event Loop Works

```html preview title="How the Event Loop Works"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>How the Event Loop Works</title>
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
    <h1>How the Event Loop Works</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 436" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="06-async-programming-0-0-title 06-async-programming-0-0-desc">
        <title id="06-async-programming-0-0-title">How the Event Loop Works</title>
        <desc id="06-async-programming-0-0-desc">Architecture diagram for How the Event Loop Works illustrating relationships across Ready Queue (Runnable coroutines), Running Coroutine (Executes until 'await'), Waiting for I/O (OS epoll / kqueue / IOCP).</desc>
        <defs>
          <pattern id="06-async-programming-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="06-async-programming-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="06-async-programming-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="06-async-programming-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="06-async-programming-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#06-async-programming-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="132" width="808" height="120" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="136" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="145" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">EVENT LOOP ARCHITECTU…</text>
        <path class="dd-line-accent" d="M 244,198 H 280 V 202 H 376" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#06-async-programming-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 548,194 H 577 Q 584,194 584,201 V 202 Q 584,209 591,209 H 680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-async-programming-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 680,187 H 608 Q 600,187 600,179 V 120 Q 600,112 592,112 H 32 Q 24,112 24,120 V 198 Q 24,206 32,206 H 88" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-async-programming-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 244,198 H 280 V 202 H 376"/>
        <rect class="dd-mask" x="286" y="183" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="328" y="192" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SCHEDULE NEXT</text>
        <rect class="dd-mask" x="570" y="190" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="620" y="199" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REGISTER NON-BL…</text>
        <rect class="dd-mask" x="262" y="93" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="312" y="102" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">I/O COMPLETE EV…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Ready Queue">
          <rect class="dd-mask" x="88" y="164" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="164" width="156" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="170" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="114" y="179" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="166" y="201" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ready Queue</text>
          <text class="dd-txt-muted" x="166" y="219" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Runnable coroutines)</text>
          <text class="dd-wm-accent" x="236" y="226" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Running Coroutine">
          <rect class="dd-mask" x="376" y="164" width="172" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="164" width="172" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="170" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="179" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="462" y="201" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Running Coroutine</text>
          <text class="dd-txt-muted" x="462" y="219" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Executes until &#x27;await&#x27;)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Waiting for I/O">
          <rect class="dd-mask" x="680" y="160" width="184" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="680" y="160" width="184" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="688" y="166" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="706" y="175" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="772" y="201" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Waiting for I/O</text>
          <text class="dd-txt-muted" x="772" y="219" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(OS epoll / kqueue / IOCP)</text>
        </g>
        <line class="dd-rule" x1="40" y1="384" x2="920" y2="384" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="400" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="412" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="420" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="412" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="420" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### Under the Hood: OS I/O Multiplexing

```
The event loop uses OS-level I/O multiplexing:
  Linux:   epoll    (efficient for thousands of connections)
  macOS:   kqueue   (BSD-style I/O event notification)
  Windows: IOCP     (I/O Completion Ports)

These allow ONE thread to monitor THOUSANDS of sockets:

Traditional (one thread per connection):
  Thread 1: [wait for socket 1]  (blocked, using 8MB stack)
  Thread 2: [wait for socket 2]  (blocked, using 8MB stack)
  Thread 3: [wait for socket 3]  (blocked, using 8MB stack)
  10000 connections = 10000 threads = 80GB memory

Event loop (one thread, many connections):
  Thread 1: epoll_wait([socket_1, socket_2, ... socket_10000])
            --> socket_42 is ready! Run its coroutine.
            --> socket_7 is ready! Run its coroutine.
  10000 connections = 1 thread = ~10MB memory
```

### Event Loop Single Iteration

```python
import asyncio
import selectors


def simplified_event_loop():
    """Conceptual event loop (simplified for understanding).

    Real asyncio is much more complex, but this captures the core idea.
    """
    ready_queue = []        # Coroutines ready to run
    io_waiters = {}         # fd -> coroutine mapping
    selector = selectors.DefaultSelector()

    while ready_queue or io_waiters:
        # Step 1: Run all ready coroutines
        while ready_queue:
            coroutine = ready_queue.pop(0)
            try:
                # Run until next await point
                awaited_fd = coroutine.send(None)
                if awaited_fd is not None:
                    # Coroutine is waiting for I/O
                    io_waiters[awaited_fd] = coroutine
                    selector.register(awaited_fd, selectors.EVENT_READ)
            except StopIteration:
                pass  # Coroutine finished

        # Step 2: Wait for I/O events (blocks if nothing is ready)
        timeout = 0 if ready_queue else None
        events = selector.select(timeout=timeout)

        # Step 3: Move completed I/O coroutines to ready queue
        for key, mask in events:
            fd = key.fileobj
            if fd in io_waiters:
                coroutine = io_waiters.pop(fd)
                selector.unregister(fd)
                ready_queue.append(coroutine)
```

---

## 2. Decision Tree

```html preview title="Decision Tree"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Decision Tree</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Decision Tree</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 660" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="06-async-programming-1-1-title 06-async-programming-1-1-desc">
        <title id="06-async-programming-1-1-title">Decision Tree</title>
        <desc id="06-async-programming-1-1-desc">Architecture diagram for 2. Decision Tree illustrating relationships across Is the work CPU-bound?, Use multiprocessing / ProcessPoolExecutor (Bypasses Python GIL), How many concurrent operations?, threading is fine (Sim</desc>
        <defs>
          <pattern id="06-async-programming-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="06-async-programming-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="06-async-programming-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="06-async-programming-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="06-async-programming-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#06-async-programming-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 451,104 V 116 Q 451,124 443,124 H 382 Q 374,124 374,132 V 184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-async-programming-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 513,104 V 132 Q 513,140 521,140 H 588 Q 596,140 596,148 V 188" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#06-async-programming-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 569,256 V 272 Q 569,280 561,280 H 362 Q 354,280 354,288 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-async-programming-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 623,256 V 288 Q 623,296 615,296 H 614 Q 606,296 606,304 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-async-programming-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 573,408 V 420 Q 573,428 565,428 H 372 Q 364,428 364,436 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-async-programming-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 639,408 V 436 Q 639,444 631,444 H 598 Q 590,444 590,452 V 488" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#06-async-programming-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 513,104 V 132 Q 513,140 521,140 H 588 Q 596,140 596,148 V 188"/>
        <rect class="dd-mask" x="396" y="131" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="412" y="140" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="508" y="121" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="554" y="130" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (I/O-BOUND)</text>
        <rect class="dd-mask" x="442" y="287" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="462" y="296" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">&lt; 100</text>
        <rect class="dd-mask" x="614" y="312" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="656" y="321" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">100 - 10,000+</text>
        <rect class="dd-mask" x="452" y="409" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="468" y="418" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="564" y="425" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="614" y="434" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (SOME SYNC L…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Is the work CPU-bound?">
          <rect class="dd-mask" x="384" y="48" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="48" width="196" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is the work CPU-bound?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Use multiprocessing / ProcessPoolExecutor, How many concurrent operatio">
          <rect class="dd-mask" x="280" y="184" width="188" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="184" width="188" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="374" y="211" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Use multiprocessing /</text>
          <text class="dd-txt-ink" x="374" y="226" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ProcessPoolExecutor</text>
          <text class="dd-txt-muted" x="374" y="244" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Bypasses Python GIL)</text>
          <rect class="dd-mask" x="508" y="188" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="508" y="188" width="176" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="516" y="194" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="536" y="203" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="596" y="226" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">How many concurrent</text>
          <text class="dd-txt-ink" x="596" y="241" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">operations?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: threading is fine, Do all libraries support async?">
          <rect class="dd-mask" x="248" y="344" width="212" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="248" y="344" width="212" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="354" y="370" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">threading is fine</text>
          <text class="dd-txt-muted" x="354" y="388" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Simpler, sync library support)</text>
          <rect class="dd-mask" x="500" y="340" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="500" y="340" width="212" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="508" y="346" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="528" y="355" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="606" y="378" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Do all libraries support</text>
          <text class="dd-txt-ink" x="606" y="393" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">async?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: asyncio, asyncio + loop.run_in_executor()">
          <rect class="dd-mask" x="272" y="496" width="184" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="272" y="496" width="184" height="72" rx="20" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="364" y="522" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">asyncio</text>
          <text class="dd-txt-muted" x="364" y="540" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Low memory, no OS context</text>
          <text class="dd-txt-muted" x="364" y="553" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">switches)</text>
          <rect class="dd-mask" x="496" y="488" width="196" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="496" y="488" width="196" height="88" rx="20" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="594" y="514" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">asyncio +</text>
          <text class="dd-txt-ink" x="594" y="529" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">loop.run_in_executor()</text>
          <text class="dd-txt-muted" x="594" y="547" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Offload blocking calls to</text>
          <text class="dd-txt-muted" x="594" y="560" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">thread/process pool)</text>
        </g>
        <line class="dd-rule" x1="40" y1="608" x2="920" y2="608" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="624" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="636" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="644" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="636" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="644" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-optional" x="275" y="636" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="295" y="644" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

## 3. asyncio Patterns

### gather: Run Multiple Coroutines Concurrently

```python
import asyncio


async def fetch_user(user_id: int) -> dict:
    await asyncio.sleep(0.1)  # Simulate API call
    return {"id": user_id, "name": f"User {user_id}"}


async def gather_example():
    """Run multiple coroutines concurrently and collect all results."""
    # All three fetches run concurrently (~0.1s total, not ~0.3s)
    results = await asyncio.gather(
        fetch_user(1),
        fetch_user(2),
        fetch_user(3),
    )
    return results  # [{"id": 1, ...}, {"id": 2, ...}, {"id": 3, ...}]


async def gather_with_error_handling():
    """return_exceptions=True prevents one failure from cancelling others."""
    results = await asyncio.gather(
        fetch_user(1),
        fetch_user(2),
        fetch_user(3),
        return_exceptions=True,  # Errors returned as values, not raised
    )
    successes = [r for r in results if not isinstance(r, Exception)]
    failures = [r for r in results if isinstance(r, Exception)]
    return successes, failures
```

### wait: Fine-Grained Control

```python
import asyncio


async def wait_example():
    """wait() gives you more control than gather()."""
    tasks = [
        asyncio.create_task(fetch_user(i))
        for i in range(5)
    ]

    # Wait for first completion
    done, pending = await asyncio.wait(
        tasks, return_when=asyncio.FIRST_COMPLETED
    )
    first_result = done.pop().result()

    # Wait for all with timeout
    done, pending = await asyncio.wait(
        pending, timeout=2.0
    )

    # Cancel any remaining tasks
    for task in pending:
        task.cancel()
```

### as_completed: Process Results as They Arrive

```python
import asyncio


async def as_completed_example():
    """Process results in completion order, not submission order."""
    tasks = [
        asyncio.create_task(fetch_user(i))
        for i in range(10)
    ]

    results = []
    for coro in asyncio.as_completed(tasks):
        result = await coro  # Gets next completed result
        results.append(result)
        # Can start processing immediately, don't wait for all
    return results
```

### Semaphore for Rate Limiting

```python
import asyncio


async def rate_limited_fetcher():
    """Limit concurrent requests using an asyncio Semaphore."""
    semaphore = asyncio.Semaphore(5)  # Max 5 concurrent requests

    async def fetch_with_limit(url: str) -> dict:
        async with semaphore:
            # At most 5 coroutines are in this block at once
            await asyncio.sleep(0.1)
            return {"url": url, "status": 200}

    urls = [f"https://api.example.com/item/{i}" for i in range(100)]
    tasks = [fetch_with_limit(url) for url in urls]
    results = await asyncio.gather(*tasks)
    return results
```

---

## 4. Structured Concurrency

Structured concurrency ensures that child tasks cannot outlive their parent scope. This
prevents "fire-and-forget" task leaks.

### Python 3.11+ TaskGroup

```python
import asyncio


async def structured_concurrency_example():
    """TaskGroup: all tasks are guaranteed to complete or be cancelled
    before the 'async with' block exits.

    If ANY task raises an exception, ALL other tasks are cancelled.
    """
    results = []

    async with asyncio.TaskGroup() as tg:
        task1 = tg.create_task(fetch_user(1))
        task2 = tg.create_task(fetch_user(2))
        task3 = tg.create_task(fetch_user(3))
        # When this block exits, ALL tasks are done or cancelled

    # Safe to access results here -- all tasks are complete
    results = [task1.result(), task2.result(), task3.result()]
    return results


async def taskgroup_error_handling():
    """TaskGroup wraps exceptions in ExceptionGroup (Python 3.11+)."""
    try:
        async with asyncio.TaskGroup() as tg:
            tg.create_task(fetch_user(1))         # Succeeds
            tg.create_task(failing_task())          # Fails
            tg.create_task(fetch_user(3))          # Gets cancelled
    except* ValueError as eg:
        # except* handles ExceptionGroup
        for exc in eg.exceptions:
            print(f"Caught: {exc}")
    except* TypeError as eg:
        for exc in eg.exceptions:
            print(f"Type error: {exc}")


async def failing_task():
    await asyncio.sleep(0.05)
    raise ValueError("Something went wrong")
```

### Comparison: gather vs TaskGroup

```
+-------------------+-----------------------------------+-----------------------------------+
| Feature           | asyncio.gather()                  | asyncio.TaskGroup()               |
+-------------------+-----------------------------------+-----------------------------------+
| Error handling    | return_exceptions=True hides them | Cancels siblings, raises          |
|                   | return_exceptions=False cancels   | ExceptionGroup                    |
+-------------------+-----------------------------------+-----------------------------------+
| Task lifecycle    | Tasks can outlive gather call     | Tasks cannot outlive the scope    |
+-------------------+-----------------------------------+-----------------------------------+
| Cancellation      | Manual cancellation of pending    | Automatic cancellation on error   |
+-------------------+-----------------------------------+-----------------------------------+
| Recommended       | Simple fan-out where all tasks    | Production code where cleanup     |
|                   | are independent                   | and error handling matter         |
+-------------------+-----------------------------------+-----------------------------------+
```

---

## 5. Error Handling in Async Code

### Exception Groups (Python 3.11+)

```python
import asyncio


async def multiple_failures_example():
    """Handle multiple concurrent failures with ExceptionGroup."""

    async def task_a():
        await asyncio.sleep(0.1)
        raise ValueError("Task A failed")

    async def task_b():
        await asyncio.sleep(0.2)
        raise TypeError("Task B failed")

    async def task_c():
        await asyncio.sleep(0.05)
        return "Task C succeeded"

    try:
        async with asyncio.TaskGroup() as tg:
            tg.create_task(task_a())
            tg.create_task(task_b())
            tg.create_task(task_c())
    except* ValueError as eg:
        print(f"ValueError group: {eg.exceptions}")
    except* TypeError as eg:
        print(f"TypeError group: {eg.exceptions}")


async def retry_with_backoff(
    coro_factory,
    max_retries: int = 3,
    base_delay: float = 0.1,
):
    """Retry an async operation with exponential backoff."""
    last_exception = None

    for attempt in range(max_retries):
        try:
            return await coro_factory()
        except Exception as e:
            last_exception = e
            if attempt < max_retries - 1:
                delay = base_delay * (2 ** attempt)
                await asyncio.sleep(delay)

    raise last_exception
```

### Task Cancellation

```python
import asyncio


async def cancellation_example():
    """Properly handle task cancellation."""

    async def long_running_task():
        try:
            while True:
                await asyncio.sleep(1)
                # Do periodic work
        except asyncio.CancelledError:
            # Cleanup: close connections, flush buffers, etc.
            print("Task cancelled, cleaning up...")
            raise  # Always re-raise CancelledError

    task = asyncio.create_task(long_running_task())
    await asyncio.sleep(3)
    task.cancel()

    try:
        await task
    except asyncio.CancelledError:
        print("Task was cancelled")


async def shielded_operation():
    """Shield a critical operation from cancellation."""

    async def critical_write():
        """This must not be cancelled mid-operation."""
        await asyncio.sleep(0.5)
        return "data saved"

    # asyncio.shield prevents the inner coroutine from being cancelled
    # even if the outer task is cancelled
    try:
        result = await asyncio.shield(critical_write())
    except asyncio.CancelledError:
        # The shield was cancelled, but critical_write may still be running
        print("Outer cancelled, but write may still complete")
        raise
```

---

## 6. Async Generators and Context Managers

### Async Generators

```python
import asyncio
from typing import AsyncIterator


async def paginated_fetch(url: str, total_pages: int) -> AsyncIterator[dict]:
    """Async generator: fetches pages lazily, one at a time."""
    for page in range(1, total_pages + 1):
        await asyncio.sleep(0.1)  # Simulate API call
        yield {
            "page": page,
            "data": [f"item_{page}_{i}" for i in range(10)],
        }


async def consume_pages():
    """Consume async generator with async for loop."""
    async for page_data in paginated_fetch("https://api.example.com", 5):
        items = page_data["data"]
        # Process each page as it arrives
        # No need to wait for all pages before starting processing
```

### Async Context Managers

```python
import asyncio
from contextlib import asynccontextmanager


class AsyncDatabasePool:
    """Async context manager for database connection pool."""

    def __init__(self, dsn: str, pool_size: int):
        self._dsn = dsn
        self._pool_size = pool_size
        self._semaphore = asyncio.Semaphore(pool_size)
        self._connections: list = []

    async def __aenter__(self):
        """Initialize the connection pool."""
        for _ in range(self._pool_size):
            conn = await self._create_connection()
            self._connections.append(conn)
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        """Close all connections in the pool."""
        for conn in self._connections:
            await self._close_connection(conn)
        self._connections = []

    async def acquire(self):
        await self._semaphore.acquire()
        return self._connections[0]  # Simplified

    async def release(self, conn):
        self._semaphore.release()

    async def _create_connection(self):
        await asyncio.sleep(0.01)
        return {"status": "connected"}

    async def _close_connection(self, conn):
        await asyncio.sleep(0.01)


@asynccontextmanager
async def managed_connection(pool: AsyncDatabasePool):
    """Async context manager for individual connections."""
    conn = await pool.acquire()
    try:
        yield conn
    finally:
        await pool.release(conn)


async def use_pool():
    async with AsyncDatabasePool("postgres://localhost/db", 5) as pool:
        async with managed_connection(pool) as conn:
            # Use connection here
            pass
        # Connection automatically released
    # Pool automatically closed
```

---

## 7. Common Pitfalls

### Pitfall 1: Blocking the Event Loop

```python
import asyncio
import time


# WRONG: Blocking call in async function freezes the entire event loop
async def bad_async():
    time.sleep(5)  # BLOCKS the event loop for 5 seconds!
    # NO other coroutine can run during this time


# CORRECT: Use non-blocking await
async def good_async():
    await asyncio.sleep(5)  # Event loop can run other coroutines


# CORRECT: Offload blocking code to a worker thread (Python 3.9+)
async def good_async_with_blocking_lib():
    await asyncio.to_thread(time.sleep, 5)  # Blocking call runs in a thread pool
```

### Pitfall 2: Forgetting to Await

```python
import asyncio


async def fetch_data():
    await asyncio.sleep(0.1)
    return {"data": "value"}


# WRONG: Missing await. result is a coroutine object, not the data!
async def bad_caller():
    result = fetch_data()  # result is <coroutine object>, not dict!
    print(result)  # <coroutine object fetch_data at 0x...>
    # Python will warn: "coroutine was never awaited"


# CORRECT: Await the coroutine
async def good_caller():
    result = await fetch_data()
    print(result)  # {"data": "value"}
```

### Pitfall 3: Creating Tasks That Nobody Awaits

```python
import asyncio


# WRONG: Fire-and-forget task. If it fails, the exception is silently lost.
async def fire_and_forget():
    asyncio.create_task(risky_operation())  # Task runs, but who checks it?
    # If risky_operation raises, you get:
    # "Task exception was never retrieved"


# CORRECT: Track and await all tasks
async def tracked_tasks():
    tasks = []
    tasks.append(asyncio.create_task(risky_operation()))
    tasks.append(asyncio.create_task(risky_operation()))

    results = await asyncio.gather(*tasks, return_exceptions=True)
    for result in results:
        if isinstance(result, Exception):
            print(f"Task failed: {result}")


async def risky_operation():
    await asyncio.sleep(0.1)
    raise RuntimeError("Something broke")
```

### Pitfall 4: Mixing asyncio and threading

```python
import asyncio
import threading


# Calling async from a synchronous worker thread
def sync_function(loop: asyncio.AbstractEventLoop):
    # WRONG: asyncio.run() creates a new event loop. Cannot nest event loops.
    # WRONG: asyncio.get_event_loop() raises RuntimeError in worker threads without a loop.

    # CORRECT: Pass the running loop explicitly and schedule via run_coroutine_threadsafe()
    future = asyncio.run_coroutine_threadsafe(
        fetch_data(), loop
    )
    return future.result(timeout=5)  # Blocks worker thread until coroutine completes


# Calling sync blocking code from async
async def async_function():
    # Run blocking I/O in a thread pool (convenience wrapper around get_running_loop)
    result = await asyncio.to_thread(blocking_io_function)

    # Run CPU-bound work in a process pool using asyncio.get_running_loop()
    loop = asyncio.get_running_loop()
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor() as pool:
        result = await loop.run_in_executor(pool, cpu_bound_function)
    return result


def blocking_io_function():
    time.sleep(1)
    return "done"


def cpu_bound_function():
    return sum(i * i for i in range(10_000_000))
```

---

## 8. Backpressure Handling

Backpressure occurs when a producer generates data faster than the consumer can process it.
Without backpressure handling, memory grows unbounded.

### Bounded Queue for Backpressure

```python
import asyncio


async def backpressure_pipeline():
    """Bounded queue naturally applies backpressure.

    When the queue is full, the producer's put() blocks,
    slowing down production to match consumption speed.
    """
    queue: asyncio.Queue[str | None] = asyncio.Queue(maxsize=10)  # Bounded!

    async def producer():
        for i in range(1000):
            # put() blocks when queue is full (backpressure)
            await queue.put(f"item-{i}")
        await queue.put(None)  # Sentinel

    async def consumer():
        while True:
            item = await queue.get()
            if item is None:
                break
            await asyncio.sleep(0.01)  # Slow consumer

    # Producer is fast, consumer is slow.
    # Queue limits memory to 10 items max.
    await asyncio.gather(producer(), consumer())
```

### Semaphore-Based Rate Control

```python
import asyncio


async def rate_controlled_pipeline():
    """Use semaphore to control how many items are 'in-flight'."""
    max_in_flight = 20
    semaphore = asyncio.Semaphore(max_in_flight)

    async def process_item(item: int) -> dict:
        async with semaphore:
            await asyncio.sleep(0.05)  # Simulate processing
            return {"item": item, "status": "processed"}

    # Even though we create 1000 tasks, only 20 run at a time
    tasks = [
        asyncio.create_task(process_item(i))
        for i in range(1000)
    ]
    results = await asyncio.gather(*tasks)
    return results
```

---

## 9. Complete Examples

### Async Web Scraper with Rate Limiting

```python
import asyncio
from dataclasses import dataclass


@dataclass
class ScrapeResult:
    url: str
    status: int
    content_length: int
    error: str | None = None


class AsyncScraper:
    """Production-style async web scraper with rate limiting and retries."""

    def __init__(self, max_concurrent: int = 10, max_retries: int = 3):
        self._semaphore = asyncio.Semaphore(max_concurrent)
        self._max_retries = max_retries

    async def scrape_url(self, url: str) -> ScrapeResult:
        """Scrape a single URL with rate limiting and retry."""
        async with self._semaphore:
            for attempt in range(self._max_retries):
                try:
                    result = await self._fetch(url)
                    return result
                except Exception as e:
                    if attempt == self._max_retries - 1:
                        return ScrapeResult(
                            url=url, status=0, content_length=0,
                            error=str(e)
                        )
                    await asyncio.sleep(0.5 * (2 ** attempt))

        return ScrapeResult(url=url, status=0, content_length=0, error="unreachable")

    async def _fetch(self, url: str) -> ScrapeResult:
        """Simulate HTTP fetch."""
        await asyncio.sleep(0.1)
        return ScrapeResult(url=url, status=200, content_length=1024)

    async def scrape_all(self, urls: list[str]) -> list[ScrapeResult]:
        """Scrape all URLs concurrently with bounded concurrency."""
        async with asyncio.TaskGroup() as tg:
            tasks = [tg.create_task(self.scrape_url(url)) for url in urls]
        return [task.result() for task in tasks]


async def run_scraper():
    scraper = AsyncScraper(max_concurrent=5, max_retries=3)
    urls = [f"https://example.com/page/{i}" for i in range(50)]
    results = await scraper.scrape_all(urls)
    successful = [r for r in results if r.error is None]
    failed = [r for r in results if r.error is not None]
    return successful, failed
```

### Async Pipeline: ETL

```python
import asyncio
from typing import AsyncIterator


async def extract(source: str, batch_size: int = 10) -> AsyncIterator[list[dict]]:
    """Extract data in batches from a source."""
    total_records = 100
    for offset in range(0, total_records, batch_size):
        await asyncio.sleep(0.05)  # Simulate DB query
        batch = [
            {"id": i, "raw_data": f"data-{i}"}
            for i in range(offset, min(offset + batch_size, total_records))
        ]
        yield batch


async def transform(batch: list[dict]) -> list[dict]:
    """Transform a batch of records."""
    await asyncio.sleep(0.02)  # Simulate CPU work
    return [
        {**record, "processed": True, "value": record["id"] * 2}
        for record in batch
    ]


async def load(batch: list[dict], destination: str) -> int:
    """Load a batch into the destination."""
    await asyncio.sleep(0.03)  # Simulate write
    return len(batch)


async def etl_pipeline():
    """Async ETL pipeline with backpressure via bounded queue."""
    transform_queue: asyncio.Queue = asyncio.Queue(maxsize=5)
    load_queue: asyncio.Queue = asyncio.Queue(maxsize=5)
    total_loaded = 0

    async def extract_stage():
        async for batch in extract("database", batch_size=10):
            await transform_queue.put(batch)
        await transform_queue.put(None)

    async def transform_stage():
        while True:
            batch = await transform_queue.get()
            if batch is None:
                await load_queue.put(None)
                break
            transformed = await transform(batch)
            await load_queue.put(transformed)

    async def load_stage():
        nonlocal total_loaded
        while True:
            batch = await load_queue.get()
            if batch is None:
                break
            count = await load(batch, "data_warehouse")
            total_loaded += count

    await asyncio.gather(
        extract_stage(),
        transform_stage(),
        load_stage(),
    )
    return total_loaded
```

---

## 10. Common Interview Questions

1. **How does an event loop work?**
   It runs coroutines until they hit an `await`, registers pending I/O with the OS
   multiplexer (epoll/kqueue), waits for I/O completion, then resumes the appropriate
   coroutine. Single-threaded, no context switching.

2. **What happens if you call a blocking function in async code?**
   It blocks the event loop. NO other coroutine can run. Use `run_in_executor()` to
   offload blocking calls to a thread pool.

3. **What is structured concurrency and why does it matter?**
   Child tasks cannot outlive their parent scope. This prevents orphaned tasks, ensures
   cleanup, and propagates errors properly. Python 3.11+ TaskGroup implements this.

4. **How do you handle backpressure in async pipelines?**
   Use bounded queues (maxsize parameter). When the queue is full, the producer's `put()`
   blocks, naturally slowing production to match consumption.

5. **What is the difference between asyncio.gather and asyncio.TaskGroup?**
   gather returns exceptions as values (return_exceptions=True) or cancels on first error.
   TaskGroup always cancels siblings on error and raises ExceptionGroup. TaskGroup provides
   structured concurrency.

6. **How do you rate-limit async operations?**
   Use `asyncio.Semaphore(N)`. Each operation acquires the semaphore before starting,
   limiting concurrent operations to N.

---

## 11. Gotchas

- **asyncio.run() cannot be nested.** Calling `asyncio.run()` inside an already-running
  event loop raises RuntimeError. Use `await` instead, or `run_coroutine_threadsafe()` from
  a different thread.

- **Task exceptions are silently swallowed.** If you create a task with `create_task()` and
  never await it, exceptions are logged but never raised. Always await or gather your tasks.

- **asyncio.Queue is NOT thread-safe.** It is only safe for use within a single event loop
  (single thread). For thread-to-async communication, use `janus` library or
  `loop.call_soon_threadsafe()`.

- **Cancellation is cooperative.** `task.cancel()` sends CancelledError to the coroutine,
  but if the coroutine catches it and does not re-raise, cancellation fails. Always re-raise.

- **Async generators must be explicitly closed.** If you break out of an `async for` loop
  early, the generator may not clean up. Use `async with aclosing(gen)` for guaranteed cleanup.

- **CPU-bound work in async code kills throughput.** A single CPU-intensive coroutine that
  runs for 100ms without an `await` blocks all other coroutines for 100ms. Always offload.

---

## 12. Quick Reference

```
+---------------------------+----------------------------------------------+
| Pattern                   | When to Use                                  |
+---------------------------+----------------------------------------------+
| asyncio.gather()          | Run N coroutines, collect all results        |
| asyncio.wait()            | Need first-completed or timeout semantics    |
| asyncio.as_completed()    | Process results in completion order          |
| asyncio.TaskGroup()       | Structured concurrency with error handling   |
| asyncio.Semaphore(N)      | Rate limit to N concurrent operations        |
| asyncio.Queue(maxsize=N)  | Backpressure in producer-consumer pipelines  |
| loop.run_in_executor()    | Bridge blocking code into async              |
| asyncio.shield()          | Protect critical operation from cancellation |
| asyncio.wait_for(timeout) | Add timeout to any awaitable                 |
+---------------------------+----------------------------------------------+

Error Handling Strategy:
  gather(return_exceptions=True) --> Tolerant (collect all errors)
  TaskGroup                      --> Strict (cancel on first error)
  retry_with_backoff             --> Resilient (retry transient failures)

Backpressure Checklist:
  [ ] All queues have maxsize set
  [ ] Semaphores limit concurrent operations
  [ ] Producers block when consumers are slow
  [ ] No unbounded task creation

Performance Rules:
  1. Never block the event loop (no time.sleep, no CPU work)
  2. Use run_in_executor for blocking libraries
  3. Limit concurrency with semaphores (don't create 1M tasks)
  4. Use bounded queues for pipeline stages
  5. Cancel tasks you no longer need
```
