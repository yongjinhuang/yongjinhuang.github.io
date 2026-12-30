# Apache Flink

A comprehensive guide to Apache Flink, the distributed stream processing framework for
stateful computations over unbounded and bounded data streams. Covers architecture, time
semantics, watermarks, windows, state management, checkpointing, and exactly-once guarantees.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Architecture](#2-architecture)
3. [DataStream API](#3-datastream-api)
4. [Time Semantics](#4-time-semantics)
5. [Watermarks](#5-watermarks)
6. [Windows](#6-windows)
7. [State Management](#7-state-management)
8. [Checkpointing](#8-checkpointing)
9. [Table API & Flink SQL](#9-table-api--flink-sql)
10. [Flink vs Spark Comparison](#10-flink-vs-spark-comparison)
11. [Common Interview Questions](#11-common-interview-questions)
12. [Quick Reference](#12-quick-reference)

---

## 1. Overview

Apache Flink is a framework for **stateful computations over data streams**. It treats
batch as a special case of streaming (bounded streams), providing a single engine for both.

**Key differentiators:**
- True stream processing (not micro-batch)
- Event-time processing with watermarks
- Exactly-once state consistency via checkpointing
- Millisecond latency
- Scalable to thousands of nodes

**Flink 2.0 (March 2025)**: Disaggregated state management for cloud-native environments.
**Flink 2.2**: ML_PREDICT for LLM inference, VECTOR_SEARCH for real-time similarity.

---

## 2. Architecture

```html preview title="Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture</title>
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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 448" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-apache-flink-0-0-title 04-apache-flink-0-0-desc">
        <title id="04-apache-flink-0-0-title">Architecture</title>
        <desc id="04-apache-flink-0-0-desc">Architecture diagram for 2. Architecture illustrating relationships across JOB MANAGER (Dispatcher, ResourceManager, JobMaster) - Coordinates execution &amp; schedules tasks - Manages checkpoints &amp; failure recovery, TASK MAN</desc>
        <defs>
          <pattern id="04-apache-flink-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-apache-flink-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-apache-flink-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-apache-flink-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-apache-flink-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-apache-flink-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="176" y="48" width="604" height="332" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="188" y="52" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="230" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">FLINK CLUSTER</text>
        <path class="dd-line-accent" d="M 425,160 V 188 Q 425,196 417,196 H 278 Q 270,196 270,204 V 296" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-apache-flink-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 480,160 V 209 Q 480,212 477,212 H 477 Q 474,212 474,215 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-apache-flink-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 535,160 V 220 Q 535,228 543,228 H 678 Q 686,228 686,236 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-apache-flink-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 425,160 V 188 Q 425,196 417,196 H 278 Q 270,196 270,204 V 296"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: JOB MANAGER">
          <rect class="dd-mask" x="364" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="76" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="480" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">JOB MANAGER</text>
          <text class="dd-txt-muted" x="480" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Dispatcher, ResourceManager,</text>
          <text class="dd-txt-muted" x="480" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">JobMaster) · - Coordinates execution…</text>
          <text class="dd-wm-accent" x="588" y="154" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: TASK MANAGER 1, TASK MANAGER 2, TASK MANAGER 3">
          <rect class="dd-mask" x="192" y="296" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="192" y="296" width="156" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="200" y="302" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="214" y="311" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="270" y="333" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TASK MANAGER 1</text>
          <text class="dd-txt-muted" x="270" y="351" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Task Slots: [S1] [S2]</text>
          <rect class="dd-mask" x="400" y="296" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="400" y="296" width="156" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="408" y="302" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="426" y="311" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="478" y="333" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TASK MANAGER 2</text>
          <text class="dd-txt-muted" x="478" y="351" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Task Slots: [S3] [S4]</text>
          <rect class="dd-mask" x="608" y="296" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="608" y="296" width="156" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="616" y="302" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="630" y="311" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="686" y="333" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TASK MANAGER 3</text>
          <text class="dd-txt-muted" x="686" y="351" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Task Slots: [S5] [S6]</text>
        </g>
        <line class="dd-rule" x1="40" y1="396" x2="920" y2="396" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="412" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="424" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="432" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="424" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="432" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="424" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="432" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

**JobManager**: Central coordinator -- dispatches jobs, manages resources, coordinates checkpoints.
**TaskManagers**: Worker processes with fixed number of **task slots** (unit of parallelism).
**Slots**: Each slot runs one parallel slice of the operator pipeline.

---

## 3. DataStream API

```java
// Java example (Flink 1.19+ / 2.0 unified Source & Sink APIs)
StreamExecutionEnvironment env = StreamExecutionEnvironment.getExecutionEnvironment();

KafkaSource<String> source = KafkaSource.<String>builder()
    .setBootstrapServers("localhost:9092")
    .setTopics("events")
    .setGroupId("flink-event-consumers")
    .setStartingOffsets(OffsetsInitializer.earliest())
    .setValueOnlyDeserializer(new SimpleStringSchema())
    .build();

KafkaSink<String> sink = KafkaSink.<String>builder()
    .setBootstrapServers("localhost:9092")
    .setRecordSerializer(
        KafkaRecordSerializationSchema.builder()
            .setTopic("user-window-counts")
            .setValueSerializationSchema(new SimpleStringSchema())
            .build()
    )
    .build();

DataStream<Event> stream = env
    .fromSource(
        source,
        WatermarkStrategy.<String>forBoundedOutOfOrderness(Duration.ofSeconds(5))
            .withTimestampAssigner((raw, recordTs) -> extractEventTimestamp(raw)),
        "Kafka Events"
    )
    .map(value -> parseEvent(value));

stream
    .keyBy(Event::getUserId)
    .window(TumblingEventTimeWindows.of(Duration.ofMinutes(5)))
    .aggregate(new CountAggregator())
    .map(Result::toJson)
    .sinkTo(sink);

env.execute("Event Processing Job");
```

**Source → Transformation → Sink** pipeline:
- **Sources**: `KafkaSource.builder()`, `FileSource`, custom FLIP-27 `Source`
- **Transformations**: map, flatMap, filter, keyBy, window, reduce, aggregate, process
- **Sinks**: `KafkaSink.builder()`, JDBC, `FileSink`, OpenSearch/Elasticsearch, custom FLIP-143 `Sink`

---

## 4. Time Semantics

| Time Type | Definition | Deterministic | Late Data | Use Case |
|-----------|-----------|---------------|-----------|----------|
| **Event Time** | When event occurred (in data) | Yes | Handled via watermarks | Correct results on out-of-order data |
| **Processing Time** | System clock when processed | No | Cannot handle | Lowest latency, simplest |
| **Ingestion Time** | When event enters Flink | Partially | Limited | Middle ground |

### Event Time Is the Default in Modern Flink

> **API Note:** Legacy `env.setStreamTimeCharacteristic(TimeCharacteristic.EventTime)` was deprecated in Flink 1.12 and removed in Flink 2.0. Event time is now active by default whenever you supply a `WatermarkStrategy` to `env.fromSource(source, watermarkStrategy, name)` or `stream.assignTimestampsAndWatermarks(...)`.

```java
WatermarkStrategy<Event> wmStrategy = WatermarkStrategy
    .<Event>forBoundedOutOfOrderness(Duration.ofSeconds(5))
    .withTimestampAssigner((event, ts) -> event.getTimestamp());
```

Event time gives **correct, reproducible results** regardless of processing delays,
reprocessing, or out-of-order arrival. The cost is added coordination via watermarks.

---

## 5. Watermarks

A watermark with timestamp `t` asserts: **all events with timestamps < t have arrived**.

```
Event Stream:    [3] [1] [5] [2] [W:5] [7] [4] [W:7] [8]
                                   ↑                ↑
                              Watermark=5      Watermark=7
                              (events <5        (events <7
                               are complete)     are complete)
```

### BoundedOutOfOrderness

The most common watermark strategy:

```java
WatermarkStrategy
    .<Event>forBoundedOutOfOrderness(Duration.ofSeconds(5))
    .withTimestampAssigner((event, timestamp) -> event.getTimestamp());
```

Events arriving more than 5 seconds after the watermark are considered **late**.

### Handling Late Data

```java
// Side output for late events
OutputTag<Event> lateTag = new OutputTag<Event>("late-events"){};

SingleOutputStreamOperator<Result> result = stream
    .keyBy(Event::getUserId)
    .window(TumblingEventTimeWindows.of(Duration.ofMinutes(5)))
    .allowedLateness(Duration.ofMinutes(1)) // Allow 1 min late updates
    .sideOutputLateData(lateTag)            // Route >1 min late events to side output
    .aggregate(new CountAggregator());

DataStream<Event> lateStream = result.getSideOutput(lateTag);
```

```html preview title="Flink Out-of-Order Watermarks & Chandy-Lamport Checkpoint Barrier Alignment Lab"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --panel-alt: #f1f5f9;
    --ink: #0f172a; --muted: #475569; --border: #cbd5e1;
    --accent: var(--docs-accent, #2563eb);
    --good: #059669; --warn: #d97706; --bad: #dc2626;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
      --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
      --good: #3fb950; --warn: #d29922; --bad: #f85149;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
    --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
    --good: #3fb950; --warn: #d29922; --bad: #f85149;
  }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto; overflow-x: hidden;
    background: var(--bg); color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 12.5px; line-height: 1.4;
  }
  .wrap { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .controls {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 9px 10px; display: flex; flex-direction: column; gap: 8px;
  }
  .row-top {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
  }
  .btns { display: flex; flex-wrap: wrap; gap: 5px; }
  button {
    font: inherit; font-size: 11px; font-weight: 600; cursor: pointer;
    border-radius: 6px; border: 1px solid var(--border);
    background: var(--panel-alt); color: var(--ink); padding: 4px 9px;
  }
  button:hover { border-color: var(--accent); }
  button.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
  .seg { display: inline-flex; border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
  .seg button { border: 0; border-radius: 0; }
  .seg button.active { background: var(--accent); color: #fff; }
  .sliders {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 8px 16px;
  }
  .ctrl { display: flex; flex-direction: column; gap: 2px; font-variant-numeric: tabular-nums; }
  .ctrl-lbl { display: flex; justify-content: space-between; font-size: 11px; color: var(--muted); }
  .ctrl-lbl b { color: var(--ink); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  input[type="range"] { width: 100%; accent-color: var(--accent); margin: 0; cursor: pointer; }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr));
    gap: 10px;
  }
  .card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 6px;
  }
  .card-hd { display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: 12px; }
  .pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px; font-weight: 700; padding: 2px 6px; border-radius: 4px;
    font-variant-numeric: tabular-nums;
  }
  .pill.ok { background: rgba(5,150,105,0.14); color: var(--good); }
  .pill.warn { background: rgba(217,119,6,0.15); color: var(--warn); }
  .pill.bad { background: rgba(220,38,38,0.16); color: var(--bad); }
  .summary {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px; padding: 6px 8px; border-radius: 6px;
    background: var(--panel-alt); border-left: 3px solid var(--accent);
    font-variant-numeric: tabular-nums;
  }
  svg text { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
</style>
</head>
<body>
<div class="wrap">
  <div class="controls">
    <div class="row-top">
      <div class="btns">
        <button class="primary" id="bStep">Step +1 Event</button>
        <button id="bAll">Ingest All (10)</button>
        <button id="bReset">Reset (3)</button>
      </div>
      <div class="seg">
        <button id="cAligned" class="active">Aligned Checkpoint</button>
        <button id="cUnaligned">Unaligned Checkpoint</button>
      </div>
    </div>
    <div class="sliders">
      <div class="ctrl">
        <div class="ctrl-lbl"><span>BoundedOutOfOrderness (B)</span><b id="vBound">4s</b></div>
        <input type="range" id="sBound" min="0" max="8" step="1" value="4" />
      </div>
      <div class="ctrl">
        <div class="ctrl-lbl"><span>Window [0, 10s) AllowedLateness (L)</span><b id="vLate">2s</b></div>
        <input type="range" id="sLate" min="0" max="6" step="1" value="2" />
      </div>
    </div>
  </div>

  <div class="grid">
    <div class="card">
      <div class="card-hd">
        <span>Window [0s, 10s) Watermark &amp; Late Data Routing</span>
        <span class="pill ok" id="winState">WM: 3s | OPEN</span>
      </div>
      <svg id="wmSvg" viewBox="0 0 450 215" width="100%" height="auto" role="img" aria-label="Flink event-time watermark progression and window [0,10s) late event classification"></svg>
    </div>

    <div class="card">
      <div class="card-hd">
        <span>Chandy-Lamport Barrier #42 Alignment</span>
        <span class="pill warn" id="chkState">Stall: 180 ms | Size: 12 MB</span>
      </div>
      <svg id="chkSvg" viewBox="0 0 430 215" width="100%" height="auto" role="img" aria-label="Flink aligned versus unaligned checkpoint barrier behavior across fast and skewed channels"></svg>
    </div>
  </div>

  <div class="summary" id="sumBar"></div>
</div>

<script>
(function() {
  // Out-of-order stream: timestamps in seconds
  var STREAM = [2, 7, 4, 13, 8, 15, 6, 17, 5, 20];
  var count = 10;
  var unaligned = false;

  var sBound = document.getElementById('sBound');
  var sLate = document.getElementById('sLate');

  document.getElementById('bStep').addEventListener('click', function() {
    count = count < STREAM.length ? count + 1 : 1;
    render();
  });
  document.getElementById('bAll').addEventListener('click', function() {
    count = STREAM.length;
    render();
  });
  document.getElementById('bReset').addEventListener('click', function() {
    count = 3;
    render();
  });
  document.getElementById('cAligned').addEventListener('click', function() {
    unaligned = false;
    this.classList.add('active');
    document.getElementById('cUnaligned').classList.remove('active');
    render();
  });
  document.getElementById('cUnaligned').addEventListener('click', function() {
    unaligned = true;
    this.classList.add('active');
    document.getElementById('cAligned').classList.remove('active');
    render();
  });
  sBound.addEventListener('input', render);
  sLate.addEventListener('input', render);

  function yForSec(sec) {
    // 0s -> 186, 22s -> 16
    return Math.round(186 - (sec / 22) * 170);
  }

  function render() {
    var B = parseInt(sBound.value, 10);
    var L = parseInt(sLate.value, 10);
    document.getElementById('vBound').textContent = B + 's';
    document.getElementById('vLate').textContent = L + 's';

    var winEnd = 10;
    var purgeAt = winEnd + L;

    var maxTs = 0;
    var curWm = 0;
    var onTimeWin0 = 0;
    var lateRefireWin0 = 0;
    var sideOutputWin0 = 0;
    var points = [];

    for (var i = 0; i < count; i++) {
      var ts = STREAM[i];
      var wmBefore = curWm;
      var inWin0 = ts < winEnd;
      var cls = 'other'; // window [10,20+)
      if (inWin0) {
        if (wmBefore < winEnd) {
          cls = 'ontime';
          onTimeWin0++;
        } else if (wmBefore < purgeAt) {
          cls = 'allowed_late';
          lateRefireWin0++;
        } else {
          cls = 'side_output';
          sideOutputWin0++;
        }
      }
      if (ts > maxTs) maxTs = ts;
      curWm = Math.max(0, maxTs - B);
      points.push({ idx: i, ts: ts, wmAfter: curWm, cls: cls });
    }

    var winBadge = document.getElementById('winState');
    if (curWm >= purgeAt) {
      winBadge.textContent = 'WM=' + curWm + 's | [0,10s) PURGED';
      winBadge.className = 'pill ' + (sideOutputWin0 > 0 ? 'bad' : 'ok');
    } else if (curWm >= winEnd) {
      winBadge.textContent = 'WM=' + curWm + 's | FIRED (+L open)';
      winBadge.className = 'pill warn';
    } else {
      winBadge.textContent = 'WM=' + curWm + 's | [0,10s) ACCUMULATING';
      winBadge.className = 'pill ok';
    }

    // Draw Watermark SVG
    var out = [];
    var x0 = 36, x1 = 438, w = x1 - x0;
    out.push('<rect x="' + x0 + '" y="14" width="' + w + '" height="172" rx="4" fill="var(--panel-alt)"/>');

    // Window [0, 10s) shaded band
    var y10 = yForSec(winEnd);
    var yPurge = yForSec(purgeAt);
    out.push('<rect x="' + x0 + '" y="' + y10 + '" width="' + w + '" height="' + (186 - y10) + '" fill="rgba(37,99,235,0.09)"/>');
    out.push('<line x1="' + x0 + '" y1="' + y10 + '" x2="' + x1 + '" y2="' + y10 + '" stroke="var(--accent)" stroke-width="1.3" stroke-dasharray="4,3"/>');
    out.push('<text x="' + (x1 - 4) + '" y="' + (y10 - 3) + '" font-size="8.6" font-weight="700" fill="var(--accent)" text-anchor="end">Window [0,10s) End = 10s</text>');

    if (L > 0) {
      out.push('<line x1="' + x0 + '" y1="' + yPurge + '" x2="' + x1 + '" y2="' + yPurge + '" stroke="var(--warn)" stroke-width="1.2" stroke-dasharray="2,3"/>');
      out.push('<text x="' + (x0 + 4) + '" y="' + (yPurge - 3) + '" font-size="8.5" font-weight="700" fill="var(--warn)">Purge Horizon (10s + ' + L + 's = ' + purgeAt + 's)</text>');
    }

    [0, 5, 10, 15, 20].forEach(function(s) {
      var sy = yForSec(s);
      out.push('<text x="31" y="' + (sy + 3) + '" font-size="8.8" fill="var(--muted)" text-anchor="end">' + s + 's</text>');
    });

    var stepX = w / 10;
    // Watermark step path
    var wmPath = [];
    for (var j = 0; j < points.length; j++) {
      var px = Math.round(x0 + j * stepX + stepX / 2);
      var wy = yForSec(points[j].wmAfter);
      wmPath.push((j === 0 ? 'M ' : 'L ') + px + ' ' + wy);
    }
    if (wmPath.length > 1) {
      out.push('<path d="' + wmPath.join(' ') + '" fill="none" stroke="var(--accent)" stroke-width="2"/>');
    }

    // Event circles
    for (var k = 0; k < STREAM.length; k++) {
      var cx = Math.round(x0 + k * stepX + stepX / 2);
      var cy = yForSec(STREAM[k]);
      out.push('<text x="' + cx + '" y="202" font-size="8.5" fill="var(--muted)" text-anchor="middle">#' + (k + 1) + '</text>');
      if (k >= count) {
        out.push('<circle cx="' + cx + '" cy="' + cy + '" r="8" fill="var(--panel)" stroke="var(--border)" stroke-dasharray="2,2"/>');
        out.push('<text x="' + cx + '" y="' + (cy + 3) + '" font-size="8" fill="var(--muted)" text-anchor="middle">' + STREAM[k] + '</text>');
      } else {
        var pt = points[k];
        var fill = 'var(--panel)';
        var stroke = 'var(--muted)';
        var txt = 'var(--ink)';
        if (pt.cls === 'ontime') { fill = 'var(--good)'; stroke = 'var(--good)'; txt = '#fff'; }
        else if (pt.cls === 'allowed_late') { fill = 'var(--warn)'; stroke = 'var(--warn)'; txt = '#fff'; }
        else if (pt.cls === 'side_output') { fill = 'var(--bad)'; stroke = 'var(--bad)'; txt = '#fff'; }
        out.push('<circle cx="' + cx + '" cy="' + cy + '" r="9" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.5"/>');
        out.push('<text x="' + cx + '" y="' + (cy + 3) + '" font-size="8.2" font-weight="700" fill="' + txt + '" text-anchor="middle">' + pt.ts + 's</text>');
      }
    }
    document.getElementById('wmSvg').innerHTML = out.join('');

    // Draw Checkpoint Alignment SVG
    var chkBadge = document.getElementById('chkState');
    if (unaligned) {
      chkBadge.textContent = 'Stall: ~4 ms | State: 18 MB (+in-flight)';
      chkBadge.className = 'pill ok';
    } else {
      chkBadge.textContent = 'Alignment Stall: 180 ms | State: 12 MB';
      chkBadge.className = 'pill warn';
    }

    var co = [];
    // Fast channel 0
    co.push('<rect x="10" y="18" width="268" height="62" rx="6" fill="var(--panel-alt)" stroke="var(--border)"/>');
    co.push('<text x="18" y="33" font-size="9.5" font-weight="700" fill="var(--ink)">Input Channel 0 (Fast Partition)' + (unaligned ? ' — Flowing!' : ' — BLOCKED!') + '</text>');
    if (!unaligned) {
      co.push('<rect x="18" y="41" width="118" height="28" rx="4" fill="rgba(220,38,38,0.14)" stroke="var(--bad)"/>');
      co.push('<text x="77" y="59" font-size="8.8" font-weight="700" fill="var(--bad)" text-anchor="middle">Buffered: e14, e15</text>');
      co.push('<rect x="144" y="38" width="18" height="34" rx="3" fill="var(--warn)"/>');
      co.push('<text x="153" y="59" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">B</text>');
      co.push('<text x="218" y="58" font-size="8.8" font-weight="700" fill="var(--bad)" text-anchor="middle">PAUSED 180ms</text>');
    } else {
      co.push('<rect x="18" y="41" width="130" height="28" rx="4" fill="rgba(5,150,105,0.14)" stroke="var(--good)"/>');
      co.push('<text x="83" y="59" font-size="8.8" font-weight="700" fill="var(--good)" text-anchor="middle">Streaming: e14, e15</text>');
      co.push('<text x="212" y="58" font-size="8.8" font-weight="700" fill="var(--good)" text-anchor="middle">No Block!</text>');
    }

    // Slow skewed channel 1
    co.push('<rect x="10" y="94" width="268" height="62" rx="6" fill="var(--panel-alt)" stroke="var(--border)"/>');
    co.push('<text x="18" y="109" font-size="9.5" font-weight="700" fill="var(--ink)">Input Channel 1 (Skewed Hot Key)</text>');
    if (!unaligned) {
      co.push('<rect x="42" y="114" width="18" height="34" rx="3" fill="var(--warn)"/>');
      co.push('<text x="51" y="135" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">B</text>');
      co.push('<rect x="68" y="117" width="198" height="28" rx="4" fill="var(--panel)" stroke="var(--warn)"/>');
      co.push('<text x="167" y="135" font-size="8.8" fill="var(--ink)" text-anchor="middle">Draining backlog: e9, e10, e11...</text>');
    } else {
      co.push('<rect x="18" y="117" width="196" height="28" rx="4" fill="rgba(37,99,235,0.14)" stroke="var(--accent)"/>');
      co.push('<text x="116" y="135" font-size="8.6" font-weight="700" fill="var(--accent)" text-anchor="middle">Snapshotted In-Flight (+6 MB)</text>');
      co.push('<rect x="224" y="114" width="44" height="34" rx="4" fill="var(--good)"/>');
      co.push('<text x="246" y="135" font-size="8.3" font-weight="700" fill="#fff" text-anchor="middle">B-&gt;Out</text>');
    }

    // Operator + S3 State Box
    co.push('<rect x="292" y="18" width="128" height="138" rx="6" fill="var(--panel)" stroke="var(--accent)" stroke-width="1.5"/>');
    co.push('<text x="356" y="38" font-size="9.8" font-weight="700" fill="var(--ink)" text-anchor="middle">WindowOperator</text>');
    co.push('<text x="356" y="55" font-size="8.8" fill="var(--muted)" text-anchor="middle">RocksDB State: 12 MB</text>');
    co.push('<rect x="302" y="68" width="108" height="36" rx="4" fill="var(--panel-alt)" stroke="var(--border)"/>');
    co.push('<text x="356" y="84" font-size="8.6" font-weight="700" fill="var(--accent)" text-anchor="middle">' + (unaligned ? 'Chk #42: 18 MB' : 'Chk #42: 12 MB') + '</text>');
    co.push('<text x="356" y="97" font-size="8.2" fill="var(--muted)" text-anchor="middle">' + (unaligned ? '(State + Buffers)' : '(Aligned Exact)') + '</text>');
    co.push('<text x="356" y="128" font-size="8.6" font-weight="700" fill="' + (unaligned ? 'var(--good)' : 'var(--warn)') + '" text-anchor="middle">' + (unaligned ? 'Emits Barrier Immediately' : 'Waits for Both Barriers') + '</text>');
    co.push('<text x="356" y="144" font-size="8.2" fill="var(--muted)" text-anchor="middle">Exactly-Once OK</text>');

    co.push('<text x="215" y="182" font-size="8.8" fill="var(--muted)" text-anchor="middle">' + (unaligned ? 'Unaligned: Barrier overtakes queued backlog & persists channel buffers to S3.' : 'Aligned: Fast channel pauses behind barrier until slow channel drains pre-barrier records.') + '</text>');
    co.push('<text x="215" y="198" font-size="8.8" font-weight="600" fill="var(--ink)" text-anchor="middle">Color Legend (Left): Green = On-Time [0,10s) | Amber = Allowed Late Re-Fire | Red = Side Output</text>');

    document.getElementById('chkSvg').innerHTML = co.join('');

    document.getElementById('sumBar').textContent =
      'Window [0, 10s) Telemetry (Ingested ' + count + '/10): ' +
      onTimeWin0 + ' on-time events, ' +
      lateRefireWin0 + ' allowed-lateness update(s), ' +
      sideOutputWin0 + ' routed to OutputTag("late-events"). Formula: WM = max(event_ts) - ' + B + 's = ' + curWm + 's.';
  }

  render();
})();
</script>
</body>
</html>
```

---

## 6. Windows

### Window Types

```
TUMBLING (fixed, non-overlapping)
|----5min----|----5min----|----5min----|
|  window 1  |  window 2  |  window 3  |

SLIDING (fixed, overlapping)
|--------10min--------|
     |--------10min--------|
          |--------10min--------|
(slide = 5min)

SESSION (dynamic, activity-based)
|--events--|  gap  |--events--|  gap  |--events--|
| session 1|       | session 2|       | session 3|

GLOBAL (all events in one window)
|------------------------all events------------------------|
(requires custom trigger)
```

### Configuration

```java
// Tumbling: 5-minute windows
.window(TumblingEventTimeWindows.of(Duration.ofMinutes(5)))

// Sliding: 10-minute windows, sliding every 5 minutes
.window(SlidingEventTimeWindows.of(Duration.ofMinutes(10), Duration.ofMinutes(5)))

// Session: 30-minute inactivity gap
.window(EventTimeSessionWindows.withGap(Duration.ofMinutes(30)))
```

### Triggers & Evictors

**Triggers** control when a window function fires (default: watermark passes window end).
**Evictors** optionally remove elements from the window before/after firing.

---

## 7. State Management

### Keyed State

Partitioned by key -- access restricted to current event's key.

| State Type | Description | Use Case |
|-----------|-------------|----------|
| `ValueState<T>` | Single value | Running count, latest value |
| `ListState<T>` | List of values | Event buffer, history |
| `MapState<K,V>` | Key-value pairs | Lookup tables per key |
| `ReducingState<T>` | Auto-reducing | Running aggregations |
| `AggregatingState<IN,OUT>` | Custom aggregation | Complex aggregations |

```java
public class CountFunction extends KeyedProcessFunction<String, Event, Result> {
    private ValueState<Long> countState;

    @Override
    public void open(Configuration parameters) {
        countState = getRuntimeContext().getState(
            new ValueStateDescriptor<>("count", Long.class));
    }

    @Override
    public void processElement(Event event, Context ctx, Collector<Result> out) throws Exception {
        Long count = countState.value();
        count = (count == null) ? 1L : count + 1;
        countState.update(count);
        out.collect(new Result(event.getKey(), count));
    }
}
```

### State Backends

| Backend | Storage | Size Limit | Performance | Use Case |
|---------|---------|-----------|-------------|----------|
| **HashMapStateBackend** | JVM heap | Limited by RAM | Fastest | Small state |
| **EmbeddedRocksDBStateBackend** | Disk + memory | Terabytes | Slower (serialization) | Large state |

### Disaggregated State (Flink 2.0)

Separates state storage from compute for cloud-native deployments. State stored in
remote object storage, with local caching. Achieves 75-120% throughput of local backends.

---

## 8. Checkpointing

### Chandy-Lamport Algorithm

Flink uses a variant of the Chandy-Lamport algorithm for consistent distributed snapshots.

```html preview title="Chandy-Lamport Algorithm"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Chandy-Lamport Algorithm</title>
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
      max-width: 1096px;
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
    svg { display: block; width: 100%; min-width: 1096px; }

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
    <h1>Chandy-Lamport Algorithm</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1096 404" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-apache-flink-1-1-title 04-apache-flink-1-1-desc">
        <title id="04-apache-flink-1-1-title">Chandy-Lamport Algorithm</title>
        <desc id="04-apache-flink-1-1-desc">Architecture diagram for Chandy-Lamport Algorithm illustrating relationships across JobManager, Source 1, Source 2, Op A (3. Snapshot state on barrier alignment) and 3 related components.</desc>
        <defs>
          <pattern id="04-apache-flink-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-apache-flink-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-apache-flink-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-apache-flink-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-apache-flink-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-apache-flink-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 236,175 H 248 Q 256,175 256,167 V 144 Q 256,136 264,136 H 328" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#04-apache-flink-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 236,197 H 264 Q 272,197 272,205 V 228 Q 272,236 280,236 H 328" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#04-apache-flink-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 480,140 H 493 Q 500,140 500,133 V 133 Q 500,126 507,126 H 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-apache-flink-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 480,240 H 513 Q 516,240 516,243 V 243 Q 516,246 519,246 H 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-apache-flink-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 772,130 H 785 Q 792,130 792,137 V 138 Q 792,145 799,145 H 888" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-apache-flink-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 772,250 H 808 V 253 H 888" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-apache-flink-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 888,123 H 832 Q 824,123 824,115 V 72 Q 824,64 816,64 H 32 Q 24,64 24,72 V 171 Q 24,179 32,179 H 84" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#04-apache-flink-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 888,231 H 848 Q 840,231 840,223 V 56 Q 840,48 832,48 H 48 Q 40,48 40,56 V 193 Q 40,201 48,201 H 84" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#04-apache-flink-1-1-arrow)"/>
        <rect class="dd-mask" x="487" y="107" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="527" y="116" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2. [BARRIER]</text>
        <rect class="dd-mask" x="808" y="126" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="840" y="135" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">[BARRIER]</text>
        <rect class="dd-mask" x="816" y="234" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="848" y="243" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">[BARRIER]</text>
        <rect class="dd-mask" x="376" y="45" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="424" y="54" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4. ACKNOWLEDGE…</text>
        <rect class="dd-mask" x="392" y="29" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="440" y="38" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4. ACKNOWLEDGE…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: JobManager">
          <rect class="dd-mask" x="84" y="148" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="84" y="148" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="92" y="154" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="108" y="163" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="160" y="197" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">JobManager</text>
          <text class="dd-wm-accent" x="228" y="218" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Source 1, Source 2">
          <rect class="dd-mask" x="328" y="104" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="104" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="336" y="110" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="350" y="119" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="404" y="147" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Source 1</text>
          <rect class="dd-mask" x="328" y="204" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="204" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="336" y="210" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="350" y="219" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="404" y="247" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Source 2</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Op A, Op B">
          <rect class="dd-mask" x="572" y="84" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="572" y="84" width="200" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="580" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="598" y="99" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="672" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Op A</text>
          <text class="dd-txt-muted" x="672" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(3. Snapshot state on barrier</text>
          <text class="dd-txt-muted" x="672" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">alignment)</text>
          <rect class="dd-mask" x="572" y="204" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="572" y="204" width="200" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="580" y="210" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="598" y="219" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="672" y="243" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Op B</text>
          <text class="dd-txt-muted" x="672" y="261" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(3. Snapshot state on barrier</text>
          <text class="dd-txt-muted" x="672" y="274" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">alignment)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Sink 1, Sink 2">
          <rect class="dd-mask" x="888" y="92" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="888" y="92" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="896" y="98" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="910" y="107" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="964" y="141" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sink 1</text>
          <rect class="dd-mask" x="888" y="204" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="888" y="204" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="896" y="210" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="910" y="219" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="964" y="253" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sink 2</text>
        </g>
        <line class="dd-rule" x1="40" y1="352" x2="1056" y2="352" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="368" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="380" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="388" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="380" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="388" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="380" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="388" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Barrier Alignment

```
Input 1: ──data──|barrier|──data──
Input 2: ──data──data──|barrier|──

Operator waits for barrier from ALL inputs before snapshotting.
Data from input 1 arriving after its barrier is buffered
until input 2's barrier arrives.
```

### Unaligned Checkpoints

Skip barrier alignment -- checkpoint in-flight data along with state. Much faster under
backpressure. Trade-off: larger checkpoint size.

### Configuration

```java
env.enableCheckpointing(60000);  // Every 60 seconds
env.getCheckpointConfig().setCheckpointingMode(CheckpointingMode.EXACTLY_ONCE);
env.getCheckpointConfig().setMinPauseBetweenCheckpoints(30000);
env.getCheckpointConfig().setTolerableCheckpointFailureNumber(3);
```

### Savepoints

Manually-triggered checkpoints for operational tasks:
- Application upgrades
- Flink version upgrades
- A/B testing
- Rescaling parallelism
- Migration between clusters

### Exactly-Once Guarantees

**Internal exactly-once**: Checkpointing ensures state consistency.
**End-to-end exactly-once**: Requires source replay + sink two-phase commit.
Kafka sink supports this via transactional producer coordinated with Flink checkpoints.

---

## 9. Table API & Flink SQL

```sql
-- Flink SQL on streaming data
CREATE TABLE orders (
    order_id BIGINT,
    product STRING,
    amount DECIMAL(10,2),
    order_time TIMESTAMP(3),
    WATERMARK FOR order_time AS order_time - INTERVAL '5' SECOND
) WITH (
    'connector' = 'kafka',
    'topic' = 'orders',
    'format' = 'json'
);

-- Windowing Table-Valued Function (TVF) syntax (Flink 1.19+ / 2.0 standard)
SELECT
    window_start,
    window_end,
    product,
    SUM(amount) AS total_amount,
    COUNT(*) AS order_count
FROM TABLE(
    TUMBLE(TABLE orders, DESCRIPTOR(order_time), INTERVAL '1' HOUR)
)
GROUP BY
    window_start,
    window_end,
    product;
```

**Dynamic Tables**: Tables that change over time. Streams and tables are dual concepts --
a stream can be converted to a table and vice versa.

---

## 10. Flink vs Spark Comparison

| Aspect | Apache Flink | Apache Spark |
|--------|-------------|--------------|
| **Processing Model** | True streaming | Micro-batch (default) |
| **Latency** | Milliseconds | ~100ms (micro-batch) |
| **State Management** | First-class, built-in | Limited (stateful operators) |
| **Exactly-Once** | Native (Chandy-Lamport) | Checkpoint-based |
| **Windowing** | Rich (tumbling, sliding, session, global) | Basic (tumbling, sliding) |
| **Watermarks** | Native, flexible | Supported in Structured Streaming |
| **Batch Processing** | Streaming engine handles batch | Native, optimized |
| **SQL Support** | Flink SQL (dynamic tables) | Spark SQL (mature, extensive) |
| **Ecosystem** | Growing | Massive (MLlib, GraphX, etc.) |
| **Adoption** | Strong in streaming-first orgs | Dominant in batch + ML |
| **Learning Curve** | Steeper | Gentler |
| **Best For** | Real-time streaming, CEP | Batch processing, ML, SQL analytics |

**When to choose Flink**: Millisecond-latency requirements, complex event processing,
large stateful streaming, event-time processing is critical.

**When to choose Spark**: Batch-heavy workloads, ML pipelines, SQL analytics,
larger ecosystem needs, team familiarity.

---

## 11. Common Interview Questions

**Q: How does Flink achieve exactly-once processing?**
Through checkpointing (Chandy-Lamport algorithm). Barriers flow through the stream; operators snapshot state when all barriers arrive. For end-to-end exactly-once, requires replayable sources and transactional sinks (e.g., Kafka two-phase commit).

**Q: What is the difference between event time and processing time?**
Event time is when the event occurred (embedded in data), giving deterministic results. Processing time is the system clock, simpler but non-deterministic. Event time is preferred for correctness.

**Q: How do watermarks work?**
Watermarks assert that all events before timestamp t have arrived. They flow through the stream like special markers. Late events (after watermark) can be handled via allowed lateness or side outputs.

**Q: Compare tumbling, sliding, and session windows.**
Tumbling: fixed-size, non-overlapping. Sliding: fixed-size, overlapping (size + slide). Session: dynamic, based on activity gaps. Global: all events, custom trigger.

**Q: What are state backends and when would you use RocksDB?**
HashMapStateBackend stores state in JVM heap (fast, limited by RAM). EmbeddedRocksDBStateBackend stores on disk (slower but handles terabytes). Use RocksDB when state exceeds available memory.

**Q: What is the difference between aligned and unaligned checkpoints?**
Aligned: operator waits for barriers from all inputs before snapshotting (can add latency under backpressure). Unaligned: checkpoints in-flight data too, faster under backpressure but larger checkpoint size.

**Q: How does Flink differ from Spark Streaming?**
Flink is true streaming (processes events individually). Spark Structured Streaming uses micro-batches (~100ms granularity). Flink has richer windowing, native watermarks, and first-class state management.

**Q: What are savepoints and how do they differ from checkpoints?**
Both are consistent snapshots. Checkpoints are automatic, periodic, used for failure recovery. Savepoints are manual, used for operational tasks (upgrades, rescaling, migration).

---

## 12. Quick Reference

### Key Concepts

| Concept | Description |
|---------|-------------|
| Watermark | Assertion that events before timestamp t have arrived |
| Checkpoint | Automatic distributed snapshot for fault tolerance |
| Savepoint | Manual snapshot for operational tasks |
| Keyed State | State partitioned by key (ValueState, MapState, etc.) |
| Event Time | Time when event occurred (in the data) |
| Barrier | Marker injected into stream for checkpoint coordination |

### Checkpointing Config

```java
env.enableCheckpointing(60000);
env.getCheckpointConfig().setCheckpointingMode(CheckpointingMode.EXACTLY_ONCE);
env.getCheckpointConfig().setCheckpointStorage("s3://bucket/checkpoints");
```
