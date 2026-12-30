# Distributed Concurrency

This file bridges concurrency concepts to distributed systems. In interviews, system design
questions frequently involve concurrent access across multiple machines. The primitives here
are the distributed equivalents of the locks, queues, and atomic operations from earlier files.

---

## Table of Contents

1. [Distributed Locks](#1-distributed-locks)
2. [Optimistic Concurrency Control](#2-optimistic-concurrency-control)
3. [Pessimistic Concurrency Control](#3-pessimistic-concurrency-control)
4. [Distributed Transactions](#4-distributed-transactions)
5. [Eventual Consistency Patterns](#5-eventual-consistency-patterns)
6. [Leader Election](#6-leader-election)
7. [Idempotency and Exactly-Once Semantics](#7-idempotency-and-exactly-once-semantics)
8. [Common Interview Questions](#8-common-interview-questions)
9. [Gotchas](#9-gotchas)
10. [Quick Reference](#10-quick-reference)

---

## 1. Distributed Locks

When multiple services need to coordinate access to a shared resource, a distributed lock
ensures mutual exclusion across machine boundaries.

### Why Not Just Use a Regular Lock?

```html preview title="Why Not Just Use a Regular Lock?"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Why Not Just Use a Regular Lock?</title>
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
      max-width: 1276px;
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
    svg { display: block; width: 100%; min-width: 1276px; }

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
    <h1>Why Not Just Use a Regular Lock?</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1276 536" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="08-distributed-concurrency-0-0-title 08-distributed-concurrency-0-0-desc">
        <title id="08-distributed-concurrency-0-0-title">Why Not Just Use a Regular Lock?</title>
        <desc id="08-distributed-concurrency-0-0-desc">Architecture diagram for Why Not Just Use a Regular Lock? illustrating relationships across Thread A, Thread B, threading.Lock(), Shared Memory Resource and 4 related components.</desc>
        <defs>
          <pattern id="08-distributed-concurrency-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="08-distributed-concurrency-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="08-distributed-concurrency-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="08-distributed-concurrency-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="08-distributed-concurrency-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#08-distributed-concurrency-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 240,312 H 288 Q 296,312 296,320 V 356 Q 296,364 304,364 H 580 Q 588,364 588,356 V 289 Q 588,281 596,281 H 724" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#08-distributed-concurrency-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 552,212 H 596 Q 604,212 604,220 V 251 Q 604,259 612,259 H 724" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-distributed-concurrency-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 876,270 H 925 Q 928,270 928,267 V 267 Q 928,264 931,264 H 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-distributed-concurrency-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 260,112 H 304 Q 312,112 312,120 V 372 Q 312,380 320,380 H 612 Q 620,380 620,372 V 155 Q 620,147 628,147 H 708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-distributed-concurrency-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 260,216 H 320 Q 328,216 328,224 V 388 Q 328,396 336,396 H 628 Q 636,396 636,388 V 177 Q 636,169 644,169 H 708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-distributed-concurrency-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 892,158 H 944 V 162 H 1044" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-distributed-concurrency-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 240,312 H 288 Q 296,312 296,320 V 356 Q 296,364 304,364 H 580 Q 588,364 588,356 V 289 Q 588,281 596,281 H 724"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Thread A, Service A (Machine 1), Service B (Machine 2)">
          <rect class="dd-mask" x="88" y="280" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="280" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="286" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="295" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="164" y="323" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Thread A</text>
          <rect class="dd-mask" x="72" y="80" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="72" y="80" width="188" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="80" y="86" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="94" y="95" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="166" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service A (Machine 1)</text>
          <rect class="dd-mask" x="72" y="180" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="72" y="180" width="188" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="80" y="186" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="94" y="195" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="166" y="223" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service B (Machine 2)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Thread B">
          <rect class="dd-mask" x="400" y="180" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="180" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="186" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="195" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="476" y="223" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Thread B</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: threading.Lock(), Distributed Lock">
          <rect class="dd-mask" x="724" y="232" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="724" y="232" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="732" y="238" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="748" y="247" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="800" y="281" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">threading.Lock()</text>
          <text class="dd-wm-accent" x="868" y="302" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="708" y="120" width="184" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="708" y="120" width="184" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="716" y="126" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="734" y="135" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="800" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Distributed Lock</text>
          <text class="dd-txt-muted" x="800" y="179" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Redis / ZooKeeper / etcd)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Shared Memory Resource, Shared Resource">
          <rect class="dd-mask" x="1024" y="232" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1024" y="232" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1032" y="238" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1046" y="247" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1122" y="275" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shared Memory Resource</text>
          <rect class="dd-mask" x="1044" y="128" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1044" y="128" width="156" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1052" y="134" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1066" y="143" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="1122" y="165" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shared Resource</text>
          <text class="dd-txt-muted" x="1122" y="183" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Database / S3 / API)</text>
        </g>
        <line class="dd-rule" x1="40" y1="484" x2="1236" y2="484" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="500" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="512" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="520" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="512" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="520" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="512" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="520" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Redis SETNX Lock (Simple)

```python
import time
import uuid


class RedisDistributedLock:
    """Simple distributed lock using Redis SETNX.

    SETNX (SET if Not eXists) is an atomic operation that sets a key
    only if it does not already exist.
    """

    def __init__(self, redis_client, lock_name: str, ttl_seconds: int = 30):
        self._redis = redis_client
        self._lock_name = f"lock:{lock_name}"
        self._ttl = ttl_seconds
        self._token = str(uuid.uuid4())  # Unique token to prevent wrong release

    def acquire(self, timeout: float = 10.0) -> bool:
        """Try to acquire the lock within timeout seconds."""
        deadline = time.time() + timeout

        while time.time() < deadline:
            # SET key value NX EX ttl
            # NX = only set if not exists
            # EX = expire after ttl seconds (prevents deadlock if holder crashes)
            acquired = self._redis.set(
                self._lock_name,
                self._token,
                nx=True,
                ex=self._ttl,
            )
            if acquired:
                return True

            time.sleep(0.05)  # Brief backoff before retry

        return False

    def release(self) -> bool:
        """Release the lock. Only succeeds if we are the current holder.

        Uses Lua script for atomic check-and-delete.
        """
        # Lua script ensures atomic compare-and-delete
        lua_script = """
        if redis.call("GET", KEYS[1]) == ARGV[1] then
            return redis.call("DEL", KEYS[1])
        else
            return 0
        end
        """
        result = self._redis.eval(lua_script, 1, self._lock_name, self._token)
        return result == 1

    def extend(self, additional_seconds: int) -> bool:
        """Extend lock TTL if we still hold it."""
        lua_script = """
        if redis.call("GET", KEYS[1]) == ARGV[1] then
            return redis.call("EXPIRE", KEYS[1], ARGV[2])
        else
            return 0
        end
        """
        result = self._redis.eval(
            lua_script, 1, self._lock_name, self._token, additional_seconds
        )
        return result == 1


def use_distributed_lock(redis_client):
    """Example usage of distributed lock."""
    lock = RedisDistributedLock(redis_client, "payment-processing", ttl_seconds=30)

    if lock.acquire(timeout=5.0):
        try:
            # Critical section: process payment
            process_payment()
        finally:
            lock.release()
    else:
        raise TimeoutError("Could not acquire lock")


def process_payment():
    """Placeholder for actual payment logic."""
    pass
```

### Redlock Algorithm (Multi-Node)

The simple SETNX lock has a single point of failure. Redlock uses N independent Redis nodes
(typically 5) to achieve consensus.

```
Redlock Algorithm:
1. Get current time T1
2. Try to acquire the lock on ALL N Redis nodes (sequentially)
   with a short per-node timeout
3. Get current time T2
4. Lock is acquired if:
   a. Majority of nodes (N/2 + 1) granted the lock
   b. Total elapsed time (T2 - T1) < lock TTL
5. If lock is acquired, effective TTL = original TTL - (T2 - T1)
6. If lock is NOT acquired, release on ALL nodes (even partial)
```

```python
import time
import uuid


class Redlock:
    """Redlock: distributed lock across multiple Redis nodes.

    Requires majority agreement (quorum) for safety.
    """

    def __init__(self, redis_clients: list, lock_name: str, ttl_ms: int = 30000):
        self._clients = redis_clients
        self._lock_name = f"lock:{lock_name}"
        self._ttl_ms = ttl_ms
        self._quorum = len(redis_clients) // 2 + 1
        self._token = str(uuid.uuid4())
        # Clock drift factor (small margin for clock differences)
        self._drift_factor = 0.01

    def acquire(self) -> bool:
        """Try to acquire lock on majority of nodes."""
        start_time = time.time() * 1000  # milliseconds

        acquired_count = 0
        for client in self._clients:
            try:
                if self._try_lock_node(client):
                    acquired_count += 1
            except Exception:
                pass  # Node unreachable

        elapsed = time.time() * 1000 - start_time
        drift = self._ttl_ms * self._drift_factor + 2  # Clock drift margin

        # Check if we have quorum and enough time remaining
        validity_time = self._ttl_ms - elapsed - drift
        if acquired_count >= self._quorum and validity_time > 0:
            return True

        # Failed: release on all nodes
        self.release()
        return False

    def release(self) -> None:
        """Release lock on ALL nodes (even if we didn't acquire all)."""
        for client in self._clients:
            try:
                self._unlock_node(client)
            except Exception:
                pass

    def _try_lock_node(self, client) -> bool:
        """Attempt lock on a single Redis node."""
        return client.set(
            self._lock_name, self._token, nx=True, px=self._ttl_ms
        )

    def _unlock_node(self, client) -> None:
        """Release lock on a single Redis node (only if we hold it)."""
        lua_script = """
        if redis.call("GET", KEYS[1]) == ARGV[1] then
            return redis.call("DEL", KEYS[1])
        else
            return 0
        end
        """
        client.eval(lua_script, 1, self._lock_name, self._token)
```

### ZooKeeper Distributed Lock (Concept)

```
ZooKeeper Lock Recipe:
1. Create an ephemeral sequential node under /locks/resource-name/
   Node name: /locks/resource-name/lock-00000001
2. Get all children of /locks/resource-name/
3. If your node has the LOWEST sequence number, you have the lock
4. Otherwise, watch the node with the next-lower sequence number
5. When that node is deleted, re-check if you are now the lowest
6. Release: delete your node (or it auto-deletes on session close)

Advantages over Redis:
  - Ephemeral nodes auto-cleanup on client crash (no TTL guessing)
  - Watch mechanism avoids polling (efficient)
  - Strong ordering guarantees via ZAB consensus
```

---

## 2. Optimistic Concurrency Control

Optimistic concurrency assumes conflicts are rare. Read data, process it, then check
that no one else modified it before committing.

### Version Numbers

```python
class OptimisticRepository:
    """Database repository with optimistic concurrency control.

    Each record has a version number. Updates only succeed if the version
    matches what was read.
    """

    def __init__(self, db_connection):
        self._db = db_connection

    def get_user(self, user_id: str) -> dict:
        """Read user with version number."""
        row = self._db.execute(
            "SELECT id, name, email, version FROM users WHERE id = %s",
            (user_id,)
        )
        return {
            "id": row["id"],
            "name": row["name"],
            "email": row["email"],
            "version": row["version"],
        }

    def update_user(self, user_id: str, data: dict, expected_version: int) -> bool:
        """Update user only if version matches (optimistic lock).

        The WHERE clause includes the version check. If another process
        updated the row since we read it, version won't match and
        affected_rows will be 0.
        """
        result = self._db.execute(
            """UPDATE users
               SET name = %s, email = %s, version = version + 1
               WHERE id = %s AND version = %s""",
            (data["name"], data["email"], user_id, expected_version)
        )
        return result.affected_rows > 0  # False = conflict detected


def update_with_retry(repo, user_id: str, update_fn, max_retries: int = 3):
    """Retry loop for optimistic concurrency."""
    for attempt in range(max_retries):
        user = repo.get_user(user_id)

        # Apply updates (caller's logic)
        updated_data = update_fn(user)

        if repo.update_user(user_id, updated_data, user["version"]):
            return updated_data  # Success

        # Conflict: another process updated the user. Retry with fresh data.
        if attempt < max_retries - 1:
            import time
            time.sleep(0.01 * (attempt + 1))

    raise RuntimeError(f"Failed to update user {user_id} after {max_retries} retries")
```

### ETags for HTTP APIs

```
HTTP Optimistic Concurrency:

GET /api/users/123
Response:
  ETag: "v5"
  {"id": 123, "name": "Alice", "email": "alice@example.com"}

PUT /api/users/123
  If-Match: "v5"        <-- "Only update if current version is v5"
  {"name": "Alice B.", "email": "alice@example.com"}

Response (success):
  200 OK
  ETag: "v6"

Response (conflict):
  409 Conflict           <-- Someone else updated since we read
  {"error": "Resource was modified. Re-fetch and retry."}
```

---

## 3. Pessimistic Concurrency Control

Pessimistic concurrency assumes conflicts are likely. Lock the data BEFORE reading.

### SELECT FOR UPDATE

```python
class PessimisticRepository:
    """Database repository with pessimistic locking via SELECT FOR UPDATE."""

    def __init__(self, db_connection):
        self._db = db_connection

    def transfer(self, from_id: str, to_id: str, amount: float) -> bool:
        """Transfer money using database-level pessimistic locking.

        SELECT FOR UPDATE acquires a row-level lock that persists until
        the transaction commits or rolls back. Other transactions that
        try to SELECT FOR UPDATE the same rows will block.
        """
        try:
            self._db.begin_transaction()

            # Lock both rows (order by ID to prevent deadlock)
            ids = sorted([from_id, to_id])
            accounts = {}
            for account_id in ids:
                row = self._db.execute(
                    "SELECT id, balance FROM accounts WHERE id = %s FOR UPDATE",
                    (account_id,)
                )
                accounts[account_id] = row

            # Check sufficient funds
            if accounts[from_id]["balance"] < amount:
                self._db.rollback()
                return False

            # Perform transfer
            self._db.execute(
                "UPDATE accounts SET balance = balance - %s WHERE id = %s",
                (amount, from_id)
            )
            self._db.execute(
                "UPDATE accounts SET balance = balance + %s WHERE id = %s",
                (amount, to_id)
            )

            self._db.commit()
            return True

        except Exception:
            self._db.rollback()
            raise
```

### Advisory Locks

```python
class AdvisoryLockManager:
    """PostgreSQL advisory locks: application-level locking via database.

    Advisory locks are not tied to any table. They are arbitrary
    application-defined locks coordinated through the database.
    """

    def __init__(self, db_connection):
        self._db = db_connection

    def acquire(self, lock_id: int) -> bool:
        """Acquire advisory lock. Blocks until available."""
        self._db.execute("SELECT pg_advisory_lock(%s)", (lock_id,))
        return True

    def try_acquire(self, lock_id: int) -> bool:
        """Try to acquire advisory lock. Non-blocking."""
        result = self._db.execute(
            "SELECT pg_try_advisory_lock(%s)", (lock_id,)
        )
        return result[0][0]  # Returns True/False

    def release(self, lock_id: int) -> None:
        """Release advisory lock."""
        self._db.execute("SELECT pg_advisory_unlock(%s)", (lock_id,))
```

---

## 4. Distributed Transactions

### Two-Phase Commit (2PC)

```html preview title="Two-Phase Commit (2PC)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Two-Phase Commit (2PC)</title>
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
      --motion-total: 4480ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Backend Cloud</p>
    <h1>Two-Phase Commit (2PC)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 596" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="08-distributed-concurrency-1-1-title 08-distributed-concurrency-1-1-desc">
        <title id="08-distributed-concurrency-1-1-title">Two-Phase Commit (2PC)</title>
        <desc id="08-distributed-concurrency-1-1-desc">Sequence diagram for Two-Phase Commit (2PC) illustrating relationships across Coordinator, Participant A, Participant B.</desc>
        <defs>
          <pattern id="08-distributed-concurrency-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="08-distributed-concurrency-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="08-distributed-concurrency-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="08-distributed-concurrency-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="08-distributed-concurrency-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#08-distributed-concurrency-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="262" y1="92" x2="262" y2="520" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="458" y1="92" x2="458" y2="520" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="654" y1="92" x2="654" y2="520" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Coordinator to Participant A">
          <line class="dd-line-link" x1="262" y1="136" x2="458" y2="136" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#08-distributed-concurrency-1-1-arrow-link)"/>
          <rect class="dd-mask" x="298" y="117" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="360" y="126" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PREPARE (&quot;CAN YOU C…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Coordinator to Participant B">
          <line class="dd-line-link" x1="262" y1="184" x2="654" y2="184" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#08-distributed-concurrency-1-1-arrow-link)"/>
          <rect class="dd-mask" x="298" y="165" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="360" y="174" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PREPARE (&quot;CAN YOU C…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Participant A to Coordinator">
          <line class="dd-line-muted" x1="458" y1="232" x2="262" y2="232" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#08-distributed-concurrency-1-1-arrow)"/>
          <rect class="dd-mask" x="302" y="213" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="360" y="222" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VOTE YES (PREPARED)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Participant B to Coordinator">
          <line class="dd-line-muted" x1="654" y1="280" x2="262" y2="280" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#08-distributed-concurrency-1-1-arrow)"/>
          <rect class="dd-mask" x="302" y="261" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="360" y="270" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">VOTE YES (PREPARED)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Coordinator to Participant A">
          <line class="dd-line-link" x1="262" y1="328" x2="458" y2="328" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#08-distributed-concurrency-1-1-arrow-link)"/>
          <rect class="dd-mask" x="336" y="309" width="48" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="360" y="318" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COMMIT</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Coordinator to Participant B">
          <line class="dd-line-link" x1="262" y1="376" x2="654" y2="376" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#08-distributed-concurrency-1-1-arrow-link)"/>
          <rect class="dd-mask" x="336" y="357" width="48" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="360" y="366" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COMMIT</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Participant A to Coordinator">
          <line class="dd-line-muted" x1="458" y1="424" x2="262" y2="424" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#08-distributed-concurrency-1-1-arrow)"/>
          <rect class="dd-mask" x="344" y="405" width="32" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="360" y="414" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ACK</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Participant B to Coordinator">
          <line class="dd-line-accent" x1="654" y1="472" x2="262" y2="472" stroke="#bf4520" stroke-width="1.4" marker-end="url(#08-distributed-concurrency-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="344" y="453" width="32" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="360" y="462" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ACK</text>
        </g>
        <rect class="dd-mask" x="192" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="192" y="32" width="140" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="200" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="216" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="262" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Coordinator</text>
        <rect class="dd-mask" x="388" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="388" y="32" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="396" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="410" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="458" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Participant A</text>
        <rect class="dd-mask" x="584" y="32" width="140" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="584" y="32" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="592" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="606" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="654" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Participant B</text>
        <line class="dd-rule" x1="40" y1="544" x2="920" y2="544" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="560" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="576" x2="68" y2="576" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#08-distributed-concurrency-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="579" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="576" x2="212" y2="576" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#08-distributed-concurrency-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="579" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="576" x2="352" y2="576" stroke="#bf4520" stroke-width="1.4" marker-end="url(#08-distributed-concurrency-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="579" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>8</span> of 8</span>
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

```python
from enum import Enum
from dataclasses import dataclass


class TwoPhaseCommitState(Enum):
    INIT = "init"
    PREPARED = "prepared"
    COMMITTED = "committed"
    ABORTED = "aborted"


@dataclass
class TransactionParticipant:
    name: str
    state: TwoPhaseCommitState = TwoPhaseCommitState.INIT

    def prepare(self) -> bool:
        """Phase 1: Can this participant commit?"""
        # Check constraints, acquire locks, write to WAL
        # Return True if ready to commit, False otherwise
        self.state = TwoPhaseCommitState.PREPARED
        return True

    def commit(self) -> None:
        """Phase 2: Make changes permanent."""
        self.state = TwoPhaseCommitState.COMMITTED

    def abort(self) -> None:
        """Phase 2 (failure): Roll back changes."""
        self.state = TwoPhaseCommitState.ABORTED


class TwoPhaseCommitCoordinator:
    """Coordinates distributed transaction across multiple participants."""

    def __init__(self, participants: list[TransactionParticipant]):
        self._participants = participants

    def execute(self) -> bool:
        """Execute the two-phase commit protocol."""
        # Phase 1: Prepare
        prepared = []
        for participant in self._participants:
            try:
                if participant.prepare():
                    prepared.append(participant)
                else:
                    # One participant voted no -- abort all
                    self._abort_all(prepared)
                    return False
            except Exception:
                self._abort_all(prepared)
                return False

        # Phase 2: Commit (all voted yes)
        for participant in self._participants:
            try:
                participant.commit()
            except Exception:
                # Commit failure is a serious problem
                # In practice: log, retry, or manual intervention
                pass

        return True

    def _abort_all(self, prepared: list[TransactionParticipant]) -> None:
        for participant in prepared:
            try:
                participant.abort()
            except Exception:
                pass  # Best effort cleanup
```

### Saga Pattern

Sagas replace distributed transactions with a sequence of local transactions, each with a
compensating action to undo its effects if a later step fails.

```
Saga: Book a Trip (Order -> Flight -> Hotel -> Car)

Happy Path:
  [Book Flight] --> [Book Hotel] --> [Book Car] --> DONE!

Failure at Hotel:
  [Book Flight] --> [Book Hotel: FAIL!]
  Compensate: [Cancel Flight] --> FAIL reported to user

Each step has a compensating action:
  Step              | Compensation
  ------------------|------------------
  Book Flight       | Cancel Flight
  Book Hotel        | Cancel Hotel
  Charge Payment    | Refund Payment
```

```python
from dataclasses import dataclass
from typing import Callable


@dataclass
class SagaStep:
    name: str
    action: Callable[[], bool]
    compensation: Callable[[], None]


class SagaOrchestrator:
    """Orchestrator-based saga pattern.

    Executes steps in order. If any step fails, runs compensations
    for all completed steps in reverse order.
    """

    def __init__(self, steps: list[SagaStep]):
        self._steps = steps

    def execute(self) -> bool:
        """Execute the saga. Returns True if all steps succeeded."""
        completed: list[SagaStep] = []

        for step in self._steps:
            try:
                success = step.action()
                if not success:
                    self._compensate(completed)
                    return False
                completed.append(step)
            except Exception:
                self._compensate(completed)
                return False

        return True

    def _compensate(self, completed: list[SagaStep]) -> None:
        """Run compensations in reverse order."""
        for step in reversed(completed):
            try:
                step.compensation()
            except Exception:
                # Log compensation failure for manual intervention
                pass


def book_trip_saga():
    """Example: book a trip using saga pattern."""
    steps = [
        SagaStep(
            name="book_flight",
            action=lambda: book_flight("NYC", "LAX"),
            compensation=lambda: cancel_flight("FLIGHT-123"),
        ),
        SagaStep(
            name="book_hotel",
            action=lambda: book_hotel("LAX", "2026-03-15"),
            compensation=lambda: cancel_hotel("HOTEL-456"),
        ),
        SagaStep(
            name="charge_payment",
            action=lambda: charge_card("card_xxx", 500.00),
            compensation=lambda: refund_card("card_xxx", 500.00),
        ),
    ]

    saga = SagaOrchestrator(steps)
    success = saga.execute()
    return success


def book_flight(origin, dest):
    return True

def cancel_flight(flight_id):
    pass

def book_hotel(city, date):
    return True

def cancel_hotel(hotel_id):
    pass

def charge_card(card, amount):
    return True

def refund_card(card, amount):
    pass
```

---

## 5. Eventual Consistency Patterns

### CRDT Concepts (Conflict-Free Replicated Data Types)

CRDTs are data structures that can be replicated across machines, updated independently,
and merged without conflicts. They guarantee eventual consistency.

```
CRDT Types:

G-Counter (Grow-Only Counter):
  Each node has its own counter.
  To increment: increment your node's counter.
  To read total: sum all nodes' counters.
  Merge: take max of each node's counter.

  Node A: [A:3, B:0, C:0]    Total: 3
  Node B: [A:0, B:5, C:0]    Total: 5
  Node C: [A:0, B:0, C:2]    Total: 2

  After merge: [A:3, B:5, C:2]  Total: 10

PN-Counter (Positive-Negative Counter):
  Two G-Counters: one for increments, one for decrements.
  Value = sum(P) - sum(N)

LWW-Register (Last-Writer-Wins Register):
  Each write includes a timestamp.
  On conflict, highest timestamp wins.
  Simple but may lose writes.

OR-Set (Observed-Remove Set):
  Each element has a unique tag.
  Add: insert element with new tag.
  Remove: remove all observed tags for element.
  Elements with any remaining tag are in the set.
```

### G-Counter Implementation

```python
class GCounter:
    """Grow-only counter CRDT.

    Each node increments its own entry. Merge takes max of each entry.
    Guarantees eventual consistency without coordination.
    """

    def __init__(self, node_id: str):
        self._node_id = node_id
        self._counts: dict[str, int] = {node_id: 0}

    def increment(self, amount: int = 1) -> None:
        """Increment this node's counter."""
        self._counts = {
            **self._counts,
            self._node_id: self._counts.get(self._node_id, 0) + amount,
        }

    def value(self) -> int:
        """Read the total count across all nodes."""
        return sum(self._counts.values())

    def merge(self, other: "GCounter") -> "GCounter":
        """Merge with another replica. Takes max of each node's count."""
        all_nodes = set(self._counts.keys()) | set(other._counts.keys())
        merged = GCounter(self._node_id)
        merged._counts = {
            node: max(
                self._counts.get(node, 0),
                other._counts.get(node, 0),
            )
            for node in all_nodes
        }
        return merged


def test_g_counter():
    # Three nodes incrementing independently
    counter_a = GCounter("A")
    counter_b = GCounter("B")
    counter_c = GCounter("C")

    counter_a.increment(3)
    counter_b.increment(5)
    counter_c.increment(2)

    # Each node sees only its own increments
    assert counter_a.value() == 3
    assert counter_b.value() == 5

    # After merging, all see the total
    merged = counter_a.merge(counter_b).merge(counter_c)
    assert merged.value() == 10
```

### Last-Write-Wins Register

```python
import time


class LWWRegister:
    """Last-Writer-Wins Register CRDT.

    On conflict, the write with the highest timestamp wins.
    Simple but may lose concurrent writes.
    """

    def __init__(self):
        self._value = None
        self._timestamp = 0.0

    def set(self, value, timestamp: float | None = None) -> None:
        ts = timestamp if timestamp is not None else time.time()
        if ts > self._timestamp:
            self._value = value
            self._timestamp = ts

    def get(self):
        return self._value

    def merge(self, other: "LWWRegister") -> "LWWRegister":
        """Merge: higher timestamp wins."""
        result = LWWRegister()
        if self._timestamp >= other._timestamp:
            result._value = self._value
            result._timestamp = self._timestamp
        else:
            result._value = other._value
            result._timestamp = other._timestamp
        return result
```

---

## 6. Leader Election

Leader election ensures that exactly one node acts as the coordinator among a group of
distributed nodes.

### Raft Leader Election (Simplified Concept)

```
Raft Leader Election:

Node States: Follower, Candidate, Leader

1. All nodes start as Followers
2. Each Follower has a random election timeout (e.g., 150-300ms)
3. If a Follower does not hear from the Leader before timeout:
   a. Becomes a Candidate
   b. Increments its term number
   c. Votes for itself
   d. Sends RequestVote RPCs to all other nodes
4. A Candidate becomes Leader if it receives votes from a MAJORITY
5. The Leader sends periodic heartbeats to maintain authority
6. If a Leader fails, followers time out and trigger a new election

Key Invariant: At most ONE leader per term

Term 1:  [A: Leader]  [B: Follower]  [C: Follower]
              |
          A crashes
              |
Term 2:  [A: down]    [B: Candidate --> Leader]  [C: voted for B]
```

### Simple Leader Election with Database

```python
import time
import uuid


class DatabaseLeaderElection:
    """Leader election using a database row with heartbeats.

    Simple approach suitable for small clusters.
    """

    def __init__(self, db, service_name: str, node_id: str | None = None):
        self._db = db
        self._service_name = service_name
        self._node_id = node_id or str(uuid.uuid4())
        self._heartbeat_interval = 5  # seconds
        self._lease_duration = 15     # seconds

    def try_become_leader(self) -> bool:
        """Try to become leader using optimistic locking."""
        now = time.time()

        # Try to claim leadership if no leader or lease expired
        result = self._db.execute(
            """INSERT INTO leaders (service, node_id, last_heartbeat)
               VALUES (%s, %s, %s)
               ON CONFLICT (service) DO UPDATE
               SET node_id = %s, last_heartbeat = %s
               WHERE leaders.last_heartbeat < %s
                  OR leaders.node_id = %s""",
            (
                self._service_name,
                self._node_id,
                now,
                self._node_id,
                now,
                now - self._lease_duration,  # Expired lease
                self._node_id,               # Already leader (renew)
            )
        )
        return result.affected_rows > 0

    def send_heartbeat(self) -> bool:
        """Renew leadership by updating heartbeat timestamp."""
        result = self._db.execute(
            """UPDATE leaders SET last_heartbeat = %s
               WHERE service = %s AND node_id = %s""",
            (time.time(), self._service_name, self._node_id)
        )
        return result.affected_rows > 0

    def is_leader(self) -> bool:
        """Check if this node is currently the leader."""
        row = self._db.execute(
            """SELECT node_id, last_heartbeat FROM leaders
               WHERE service = %s""",
            (self._service_name,)
        )
        if not row:
            return False
        return (
            row["node_id"] == self._node_id
            and time.time() - row["last_heartbeat"] < self._lease_duration
        )
```

---

## 7. Idempotency and Exactly-Once Semantics

In distributed systems, messages can be duplicated (retries after timeout). Idempotency
ensures that processing the same message multiple times produces the same result.

### Idempotency Key Pattern

```python
import time
import uuid


class IdempotentProcessor:
    """Process each request exactly once using idempotency keys.

    Each request includes a unique idempotency key (client-generated UUID).
    Before processing, check if this key was already processed.
    After processing, store the key and result.
    """

    def __init__(self, db, cache):
        self._db = db
        self._cache = cache
        self._key_ttl = 86400  # 24 hours

    def process_payment(self, idempotency_key: str, payment: dict) -> dict:
        """Process a payment idempotently without TOCTOU double-charge races."""
        # Step 1: Fast-path cache check for already completed requests
        cached_result = self._cache.get(f"idem:{idempotency_key}")
        if cached_result is not None:
            return cached_result

        # Step 2: Atomically claim the idempotency key BEFORE executing payment
        claim = self._db.execute(
            """INSERT INTO idempotency_keys (key, status, result, created_at)
               VALUES (%s, 'IN_PROGRESS', NULL, %s)
               ON CONFLICT (key) DO NOTHING""",
            (idempotency_key, time.time()),
        )
        if claim.affected_rows == 0:
            # Key was already claimed by a prior or concurrent request
            existing = self._db.execute(
                "SELECT status, result FROM idempotency_keys WHERE key = %s",
                (idempotency_key,),
            )
            if existing and existing["status"] == "COMPLETED":
                result = existing["result"]
                self._cache.set(f"idem:{idempotency_key}", result, ex=self._key_ttl)
                return result
            raise RuntimeError(
                f"Payment for idempotency key {idempotency_key} is already in progress"
            )

        # Step 3: Exclusively own execution for this idempotency key
        try:
            result = self._execute_payment(payment)

            # Step 4: Persist completed result and warm cache
            self._db.execute(
                """UPDATE idempotency_keys
                   SET status = 'COMPLETED', result = %s
                   WHERE key = %s""",
                (result, idempotency_key),
            )
            self._cache.set(f"idem:{idempotency_key}", result, ex=self._key_ttl)
            return result

        except Exception:
            # Release claim on failure so the client can safely retry
            self._db.execute(
                "DELETE FROM idempotency_keys WHERE key = %s AND status = 'IN_PROGRESS'",
                (idempotency_key,),
            )
            raise

    def _execute_payment(self, payment: dict) -> dict:
        """Actual payment processing logic."""
        return {
            "payment_id": str(uuid.uuid4()),
            "amount": payment["amount"],
            "status": "completed",
        }
```

### Exactly-Once with Transactional Outbox

```html preview title="Exactly-Once with Transactional Outbox"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Exactly-Once with Transactional Outbox</title>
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
    <h1>Exactly-Once with Transactional Outbox</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="08-distributed-concurrency-2-2-title 08-distributed-concurrency-2-2-desc">
        <title id="08-distributed-concurrency-2-2-title">Exactly-Once with Transactional Outbox</title>
        <desc id="08-distributed-concurrency-2-2-desc">Architecture diagram for Exactly-Once with Transactional Outbox illustrating relationships across Service 1. Process order, Database (orders + outbox tables), Outbox Relay (Background Poller / CDC), Message Queue.</desc>
        <defs>
          <pattern id="08-distributed-concurrency-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="08-distributed-concurrency-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="08-distributed-concurrency-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="08-distributed-concurrency-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="08-distributed-concurrency-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#08-distributed-concurrency-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 212,90 H 244 V 87 H 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-distributed-concurrency-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 224,187 H 252 Q 260,187 260,179 V 117 Q 260,109 268,109 H 324" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#08-distributed-concurrency-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 224,209 H 276 V 204 H 332" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-distributed-concurrency-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 224,187 H 252 Q 260,187 260,179 V 117 Q 260,109 268,109 H 324"/>
        <rect class="dd-mask" x="268" y="142" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="316" y="151" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">5. READ UNSENT…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Service, Outbox Relay">
          <rect class="dd-mask" x="60" y="56" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="60" y="56" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="68" y="62" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="82" y="71" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="136" y="93" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service</text>
          <text class="dd-txt-muted" x="136" y="111" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">1. Process order</text>
          <rect class="dd-mask" x="48" y="160" width="176" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="48" y="160" width="176" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="56" y="166" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="72" y="175" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="136" y="201" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Outbox Relay</text>
          <text class="dd-txt-muted" x="136" y="219" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Background Poller / CDC)</text>
          <text class="dd-wm-accent" x="216" y="230" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Database, Message Queue">
          <rect class="dd-mask" x="324" y="60" width="172" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="324" y="60" width="172" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="332" y="66" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="346" y="75" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="410" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Database</text>
          <text class="dd-txt-muted" x="410" y="119" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(orders + outbox tables)</text>
          <rect class="dd-mask" x="332" y="172" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="332" y="172" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="340" y="178" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="358" y="187" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="408" y="215" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Message Queue</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="920" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

## 8. Common Interview Questions

1. **How would you implement a distributed lock?**
   Redis SETNX with TTL for simplicity. Redlock for fault tolerance (5 nodes, quorum).
   ZooKeeper ephemeral sequential nodes for strong guarantees.

2. **What is the difference between optimistic and pessimistic concurrency?**
   Optimistic: read, modify, check version at commit. Retry on conflict. Best for read-heavy.
   Pessimistic: lock before reading. Block on contention. Best for write-heavy.

3. **Explain the saga pattern and when to use it.**
   A sequence of local transactions with compensating actions. Used when you cannot use
   distributed transactions (microservices). Each step has an undo. Failures trigger
   compensations in reverse order.

4. **What are CRDTs?**
   Conflict-Free Replicated Data Types. Can be updated independently and merged without
   conflicts. Guarantee eventual consistency. Examples: G-Counter, LWW-Register, OR-Set.

5. **How do you achieve exactly-once processing in a distributed system?**
   Idempotency keys: client sends a unique key, server checks if already processed before
   executing. Transactional outbox: write message and business data in one DB transaction.

6. **What is two-phase commit and what are its problems?**
   Coordinator asks all participants to prepare, then commit. Problems: blocking (if
   coordinator crashes, participants are stuck), single point of failure, performance overhead.
   This is why sagas are preferred in microservices.

---

## 9. Gotchas

- **Redis distributed locks need TTL.** Without TTL, if the lock holder crashes, the lock
  is held forever. But TTL introduces the risk of lock expiration during processing. Use
  lock extension (fencing) for long operations.

- **Clock skew breaks LWW and Redlock.** Last-Writer-Wins relies on timestamp ordering. If
  clocks differ between nodes, a "later" write might have an earlier timestamp. Use logical
  clocks (Lamport timestamps, vector clocks) for correctness.

- **Saga compensations can fail.** If a compensation action fails (e.g., refund API is down),
  you need retry logic for compensations too. This requires its own persistence and retry.

- **2PC is blocking.** If the coordinator crashes after sending PREPARE but before COMMIT,
  participants are stuck in a prepared state. They cannot commit or abort independently.
  This is why 2PC is avoided in microservices.

- **Idempotency keys must be client-generated.** If the server generates the key, the client
  cannot retry (it does not know the key). The client must generate a UUID before the first
  attempt and reuse it on retries.

- **Distributed locks do not guarantee mutual exclusion under network partitions.** A client
  holding a Redis lock might get partitioned from Redis. Redis expires the TTL. Another
  client acquires the lock. Now two clients think they hold the lock. Use fencing tokens
  (monotonic counter from the lock) to detect stale holders.

---

## 10. Quick Reference

```
+----------------------------+----------------------------+----------------------------+
| Pattern                    | Use Case                   | Trade-off                  |
+----------------------------+----------------------------+----------------------------+
| Redis SETNX Lock           | Simple distributed mutex   | Single point of failure    |
| Redlock                    | Fault-tolerant dist. lock  | Complex, clock dependency  |
| ZooKeeper Lock             | Strong ordering guarantees | Operational overhead       |
+----------------------------+----------------------------+----------------------------+
| Optimistic (versioning)    | Read-heavy, rare conflicts | Retries under contention   |
| Pessimistic (SELECT FOR UP)| Write-heavy, frequent conf | Lower throughput           |
| Advisory Locks             | Application-level locking  | Database dependency        |
+----------------------------+----------------------------+----------------------------+
| Two-Phase Commit           | Strong consistency needed  | Blocking, coordinator SPOF |
| Saga Pattern               | Microservices transactions | Eventual consistency only  |
+----------------------------+----------------------------+----------------------------+
| CRDTs                      | Multi-master replication   | Limited data types         |
| LWW-Register               | Simple conflict resolution | May lose concurrent writes |
+----------------------------+----------------------------+----------------------------+
| Idempotency Keys           | Exactly-once processing    | Storage for processed keys |
| Transactional Outbox       | Reliable message publishing| Outbox relay complexity    |
+----------------------------+----------------------------+----------------------------+

Decision Tree:
  Do you need strong consistency across services?
    YES --> 2PC (if latency is OK) or distributed lock
    NO  --> Saga pattern with eventual consistency

  How frequent are conflicts?
    Rare   --> Optimistic concurrency (version numbers)
    Common --> Pessimistic locking (SELECT FOR UPDATE)

  Do you need a distributed lock?
    Simple + fast --> Redis SETNX with TTL
    Fault-tolerant --> Redlock (5 nodes)
    Strong guarantees --> ZooKeeper
```
