# PostgreSQL Deep Dive

PostgreSQL is the most advanced open-source relational database. It powers everything from startups to enterprises (Apple, Instagram, Spotify). As a backend engineer, PostgreSQL is likely your primary datastore -- understanding its internals gives you an edge in interviews and production debugging.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [MVCC -- Multi-Version Concurrency Control](#mvcc)
3. [Write-Ahead Log (WAL)](#write-ahead-log)
4. [Vacuum and Autovacuum](#vacuum-and-autovacuum)
5. [Connection Management](#connection-management)
6. [Partitioning](#partitioning)
7. [JSONB](#jsonb)
8. [Full-Text Search](#full-text-search)
9. [Replication](#replication)
10. [Extensions](#extensions)
11. [Performance Tuning](#performance-tuning)
12. [Common Interview Questions](#common-interview-questions)

---

## Architecture Overview

```html preview title="Architecture Overview"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Architecture Overview</title>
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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Architecture Overview</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1084" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-postgresql-0-0-title 02-postgresql-0-0-desc">
        <title id="02-postgresql-0-0-title">Architecture Overview</title>
        <desc id="02-postgresql-0-0-desc">Architecture diagram for Architecture Overview illustrating relationships across Client Connections, Postmaster Supervisor Process, Backend Process 1, Backend Process 2 and 6 related components.</desc>
        <defs>
          <pattern id="02-postgresql-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-postgresql-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-postgresql-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-postgresql-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-postgresql-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-postgresql-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="152" y="716" width="652" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="164" y="720" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="206" y="729" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">SHARED MEMORY</text>
        <path class="dd-line-accent" d="M 480,140 V 173 Q 480,176 477,176 H 477 Q 474,176 474,179 V 244" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-postgresql-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 442,312 V 340 Q 442,348 434,348 H 276 Q 268,348 268,356 V 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-postgresql-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 486,312 V 364 H 490 V 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-postgresql-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 530,312 V 372 Q 530,380 538,380 H 684 Q 692,380 692,388 V 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-postgresql-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 235,512 V 545 Q 235,548 232,548 H 231 Q 228,548 228,551 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-postgresql-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 272,512 V 556 Q 272,564 280,564 H 469 Q 477,564 477,572 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-postgresql-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 309,512 V 572 Q 309,580 317,580 H 471 a 6,6 0 0,1 12,0 H 669 Q 677,580 677,588 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-postgresql-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 433,512 V 588 Q 433,596 425,596 H 286 Q 278,596 278,604 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-postgresql-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 470,512 V 604 Q 470,612 478,612 H 504 Q 512,612 512,620 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-postgresql-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 507,512 V 620 Q 507,628 515,628 H 671 a 6,6 0 0,1 12,0 H 704 Q 712,628 712,636 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-postgresql-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 659,512 V 636 Q 659,644 651,644 H 518 a 6,6 0 0,0 -12,0 H 483 a 6,6 0 0,0 -12,0 H 336 Q 328,644 328,652 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-postgresql-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 696,512 V 652 Q 696,660 688,660 H 683 a 6,6 0 0,0 -12,0 H 555 Q 547,660 547,668 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-postgresql-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 733,512 V 669 Q 733,676 740,676 H 740 Q 747,676 747,683 V 744" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-postgresql-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 282,812 V 840 Q 282,848 290,848 H 332 Q 340,848 340,856 V 932" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-postgresql-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 504,808 V 856 Q 504,864 512,864 H 608 Q 616,864 616,872 V 932" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-postgresql-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,140 V 173 Q 480,176 477,176 H 477 Q 474,176 474,179 V 244"/>
        <rect class="dd-mask" x="305" y="329" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="355" y="338" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FORK PER CONNEC…</text>
        <rect class="dd-mask" x="498" y="400" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="548" y="409" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FORK PER CONNEC…</text>
        <rect class="dd-mask" x="561" y="361" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="611" y="370" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FORK PER CONNEC…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client Connections">
          <rect class="dd-mask" x="396" y="76" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="396" y="76" width="168" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="404" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="420" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client Connections</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Postmaster Supervisor Process">
          <rect class="dd-mask" x="384" y="244" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="244" width="188" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="250" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="408" y="259" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="478" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Postmaster Supervisor</text>
          <text class="dd-txt-ink" x="478" y="297" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Process</text>
          <text class="dd-wm-accent" x="564" y="306" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Backend Process 1, Backend Process 2, Backend Process N">
          <rect class="dd-mask" x="188" y="448" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="188" y="448" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="196" y="454" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="210" y="463" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="268" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Backend Process 1</text>
          <rect class="dd-mask" x="400" y="448" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="448" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="454" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="463" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Backend Process 2</text>
          <rect class="dd-mask" x="612" y="448" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="612" y="448" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="620" y="454" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="634" y="463" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="692" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Backend Process N</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Shared Buffers (8KB Page Cache), WAL Buffers, Lock Table">
          <rect class="dd-mask" x="168" y="744" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="168" y="744" width="212" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="176" y="750" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="194" y="759" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="274" y="782" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shared Buffers (8KB Page</text>
          <text class="dd-txt-ink" x="274" y="797" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cache)</text>
          <rect class="dd-mask" x="432" y="744" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="432" y="744" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="440" y="750" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="458" y="759" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="508" y="787" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WAL Buffers</text>
          <rect class="dd-mask" x="636" y="744" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="636" y="744" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="644" y="750" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="658" y="759" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="712" y="787" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Lock Table</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Data Files (Heap &amp; B-Tree Indexes), WAL Segment Files (pg_wal/)">
          <rect class="dd-mask" x="232" y="932" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="232" y="932" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="240" y="938" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="258" y="947" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="340" y="970" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Data Files (Heap &amp; B-Tree</text>
          <text class="dd-txt-ink" x="340" y="985" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Indexes)</text>
          <rect class="dd-mask" x="500" y="932" width="232" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="500" y="932" width="232" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="508" y="938" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="526" y="947" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="616" y="975" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WAL Segment Files (pg_wal/)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1032" x2="920" y2="1032" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1048" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1060" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1068" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="1060" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1068" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="1060" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="1068" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="385" y="1060" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1068" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

PostgreSQL uses a **process-per-connection** model (not threads). Each connection gets its own backend process. This is simple and safe but means connections are expensive (~10 MB each). This is why connection pooling is critical.

---

## MVCC

Multi-Version Concurrency Control allows readers and writers to not block each other. Instead of locking rows, PostgreSQL keeps multiple versions of each row.

### How It Works

Every row has hidden system columns:

| Column | Purpose                                                           |
| ------ | ----------------------------------------------------------------- |
| `xmin` | Transaction ID that inserted this row version                     |
| `xmax` | Transaction ID that deleted/updated this row version (0 if alive) |
| `ctid` | Physical location (page, offset) -- changes on UPDATE             |

```
UPDATE users SET name = 'Bob' WHERE id = 1;

Before: Row(id=1, name='Alice', xmin=100, xmax=0)
After:  Row(id=1, name='Alice', xmin=100, xmax=200)  -- old version, marked dead
        Row(id=1, name='Bob',   xmin=200, xmax=0)    -- new version
```

**Key insight:** UPDATE in PostgreSQL is DELETE + INSERT. The old row stays on disk until VACUUM cleans it up. This is why:

- UPDATEs are more expensive than in MySQL (which updates in-place)
- Tables grow over time (bloat) without regular vacuuming
- HOT updates (Heap-Only Tuples) optimize this when no indexed column changes

### Visibility Rules

A row version is visible to transaction T if:

1. `xmin` is committed and `xmin < T`'s snapshot
2. `xmax` is either 0 (not deleted), not committed, or committed after T's snapshot

---

## Write-Ahead Log

The WAL ensures durability. Every change is written to the WAL before it is applied to data files.

```
Transaction COMMIT
       |
       v
+------------------+     +------------------+
| WAL Buffer       | --> | WAL Files        |  (sequential write, fast)
+------------------+     +------------------+
       |                         |
       v                         v
+------------------+     +------------------+
| Shared Buffers   | --> | Data Files       |  (random write, slow -- done by checkpointer)
+------------------+     +------------------+
```

### Key WAL Parameters

| Parameter            | Default   | Purpose                                            |
| -------------------- | --------- | -------------------------------------------------- |
| `wal_level`          | `replica` | How much info to write (minimal, replica, logical) |
| `max_wal_size`       | 1 GB      | Triggers checkpoint when WAL grows beyond this     |
| `checkpoint_timeout` | 5 min     | Maximum time between checkpoints                   |
| `synchronous_commit` | on        | Wait for WAL flush before reporting commit success |
| `archive_mode`       | off       | Archive WAL segments for PITR                      |

**synchronous_commit = off:** Trades durability for performance. Committed transactions may be lost in a crash (up to 3x `wal_writer_delay`, default 600ms of data). Useful for high-throughput, loss-tolerant workloads.

---

## Vacuum and Autovacuum

Because MVCC leaves dead rows behind, VACUUM is essential.

### What VACUUM Does

1. **Marks dead tuples as reusable** -- space can be reused by future inserts
2. **Updates the visibility map** -- allows index-only scans
3. **Updates the free space map** -- tells Postgres where to insert new rows
4. **Freezes old transaction IDs** -- prevents wraparound (critical!)

### VACUUM vs VACUUM FULL

| Operation   | Locks Table?           | Reclaims Disk Space?      | Speed |
| ----------- | ---------------------- | ------------------------- | ----- |
| VACUUM      | No (runs concurrently) | No (marks space reusable) | Fast  |
| VACUUM FULL | Yes (exclusive lock!)  | Yes (rewrites table)      | Slow  |

**Never run VACUUM FULL on production** without planning downtime. Use `pg_repack` for online table compaction instead.

### Autovacuum Tuning

```
Key parameters:
  autovacuum_vacuum_threshold = 50           -- min dead tuples before vacuum
  autovacuum_vacuum_scale_factor = 0.2       -- fraction of table size
  -- Vacuum triggers when: dead_tuples > threshold + scale_factor * table_size

  autovacuum_vacuum_cost_delay = 2ms         -- pause between I/O operations
  autovacuum_vacuum_cost_limit = 200         -- I/O budget per round
```

**For high-churn tables:** Lower the scale_factor (e.g., 0.01) per table:

```sql
ALTER TABLE events SET (autovacuum_vacuum_scale_factor = 0.01);
```

### Transaction ID Wraparound

PostgreSQL uses 32-bit transaction IDs (~4 billion). When they wrap around, old data becomes "in the future" and invisible. The `autovacuum` "freezes" old txids to prevent this. If autovacuum falls behind, PostgreSQL will **refuse new transactions** to prevent data loss.

```sql
-- Monitor wraparound risk
SELECT datname, age(datfrozenxid) AS xid_age,
       2^31 - age(datfrozenxid) AS remaining
FROM pg_database ORDER BY xid_age DESC;
-- If remaining < 10 million, you have an urgent problem
```

---

## Connection Management

### The Problem

Each connection = one OS process (~10 MB). 500 connections = 5 GB just for connection overhead. Active queries also consume CPU for context switching.

### PgBouncer

```
Application (1000 connections)
       |
       v
+------------------+
| PgBouncer        |  <-- Lightweight connection pooler
| (50 connections) |
+------------------+
       |
       v
+------------------+
| PostgreSQL       |  <-- Only sees 50 connections
| (50 backends)    |
+------------------+
```

| Pool Mode       | Behavior                               | Limitations                                      |
| --------------- | -------------------------------------- | ------------------------------------------------ |
| **session**     | Connection assigned for entire session | Least efficient, most compatible                 |
| **transaction** | Connection assigned per transaction    | Cannot use session-level features (PREPARE, SET) |
| **statement**   | Connection assigned per statement      | Cannot use transactions (very rare use case)     |

**Best practice:** Use `transaction` mode. If you need prepared statements, use PgBouncer 1.21+ with `DEALLOCATE ALL` or switch to session mode for those connections.

---

## Partitioning

### Declarative Partitioning (v10+)

```sql
-- Range partitioning (most common: time-series data)
CREATE TABLE events (
    id BIGSERIAL,
    event_time TIMESTAMPTZ NOT NULL,
    payload JSONB
) PARTITION BY RANGE (event_time);

CREATE TABLE events_2024_q1 PARTITION OF events
    FOR VALUES FROM ('2024-01-01') TO ('2024-04-01');
CREATE TABLE events_2024_q2 PARTITION OF events
    FOR VALUES FROM ('2024-04-01') TO ('2024-07-01');

-- List partitioning
CREATE TABLE orders (
    id BIGSERIAL,
    region TEXT NOT NULL,
    total NUMERIC
) PARTITION BY LIST (region);

CREATE TABLE orders_us PARTITION OF orders FOR VALUES IN ('us-east', 'us-west');
CREATE TABLE orders_eu PARTITION OF orders FOR VALUES IN ('eu-west', 'eu-central');

-- Hash partitioning (distribute evenly)
CREATE TABLE sessions PARTITION BY HASH (user_id);
CREATE TABLE sessions_0 PARTITION OF sessions FOR VALUES WITH (MODULUS 4, REMAINDER 0);
CREATE TABLE sessions_1 PARTITION OF sessions FOR VALUES WITH (MODULUS 4, REMAINDER 1);
```

### When to Partition

- Tables > 100 GB
- Time-series data with retention policies (drop old partitions)
- Multi-tenant with per-tenant queries
- Parallel query execution across partitions

**Gotcha:** Indexes are per-partition. A unique constraint must include the partition key.

---

## JSONB

PostgreSQL's JSONB stores JSON in a binary format with indexing support -- a compelling alternative to MongoDB for many use cases.

```sql
-- Store and query JSONB
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    data JSONB NOT NULL
);

INSERT INTO products (data) VALUES ('{"name": "Widget", "price": 9.99, "tags": ["sale", "new"]}');

-- Access operators
SELECT data->>'name' AS name,              -- text extraction
       data->'price' AS price,              -- JSONB extraction
       data#>'{tags,0}' AS first_tag        -- nested path
FROM products;

-- Containment queries (uses GIN index)
SELECT * FROM products WHERE data @> '{"tags": ["sale"]}';

-- Existence
SELECT * FROM products WHERE data ? 'price';

-- JSONB path queries (v12+)
SELECT * FROM products WHERE data @? '$.tags[*] ? (@ == "sale")';

-- GIN index for all keys/values
CREATE INDEX idx_products_data ON products USING gin(data);

-- GIN index on specific path
CREATE INDEX idx_products_tags ON products USING gin((data->'tags'));
```

### JSONB vs JSON

| Feature     | JSON                                   | JSONB                    |
| ----------- | -------------------------------------- | ------------------------ |
| Storage     | Text (preserves whitespace, key order) | Binary (decomposed)      |
| Write speed | Faster (no parsing)                    | Slower (parses on write) |
| Read speed  | Slower (re-parse each query)           | Faster (pre-parsed)      |
| Indexing    | No                                     | Yes (GIN, GiST)          |
| Use case    | Audit logs, preserve format            | Everything else          |

---

## Full-Text Search

PostgreSQL has built-in full-text search, eliminating the need for Elasticsearch in many cases.

```sql
-- Create tsvector column
ALTER TABLE articles ADD COLUMN search_vector tsvector;
UPDATE articles SET search_vector = to_tsvector('english', title || ' ' || body);

-- GIN index for fast search
CREATE INDEX idx_search ON articles USING gin(search_vector);

-- Search
SELECT title, ts_rank(search_vector, query) AS rank
FROM articles, to_tsquery('english', 'database & optimization') AS query
WHERE search_vector @@ query
ORDER BY rank DESC;

-- Auto-update with trigger
CREATE TRIGGER update_search_vector
    BEFORE INSERT OR UPDATE ON articles
    FOR EACH ROW EXECUTE FUNCTION
    tsvector_update_trigger(search_vector, 'pg_catalog.english', title, body);
```

---

## Replication

### Streaming Replication (Physical)

```
Primary                    Replica
+----------+     WAL      +----------+
| Write    | -----------> | Read     |
| (R/W)    |   stream     | (R/O)    |
+----------+              +----------+
```

- Byte-for-byte copy of WAL
- Replica is identical to primary
- Cannot replicate a subset of tables
- Synchronous or asynchronous

### Logical Replication (v10+)

```sql
-- On publisher
CREATE PUBLICATION my_pub FOR TABLE users, orders;

-- On subscriber
CREATE SUBSCRIPTION my_sub
    CONNECTION 'host=primary dbname=mydb'
    PUBLICATION my_pub;
```

- Replicates at logical level (row changes)
- Can replicate subset of tables
- Can replicate between different PostgreSQL versions
- Supports different indexes/schemas on subscriber
- Used for: zero-downtime migrations, data integration, multi-region

---

## Extensions

| Extension              | Purpose                        | Example Use                        |
| ---------------------- | ------------------------------ | ---------------------------------- |
| **PostGIS**            | Geospatial queries             | `ST_Distance`, `ST_Within`         |
| **pg_trgm**            | Fuzzy text matching            | `SIMILARITY('kitten', 'sitting')`  |
| **pg_stat_statements** | Query performance tracking     | Top slow queries                   |
| **pgcrypto**           | Encryption functions           | `crypt()`, `gen_random_uuid()`     |
| **pg_partman**         | Automated partition management | Auto-create monthly partitions     |
| **timescaledb**        | Time-series optimizations      | Hypertables, continuous aggregates |
| **pgvector**           | Vector similarity search       | AI embeddings, semantic search     |
| **citus**              | Distributed PostgreSQL         | Sharding across nodes              |

---

## Performance Tuning

### Key Parameters

| Parameter                         | Default | Recommendation           | Why                                   |
| --------------------------------- | ------- | ------------------------ | ------------------------------------- |
| `shared_buffers`                  | 128 MB  | 25% of RAM               | Page cache inside PostgreSQL          |
| `effective_cache_size`            | 4 GB    | 75% of RAM               | Hint to planner about OS cache        |
| `work_mem`                        | 4 MB    | 256 MB / max_connections | Memory per sort/hash operation        |
| `maintenance_work_mem`            | 64 MB   | 1-2 GB                   | Memory for VACUUM, CREATE INDEX       |
| `random_page_cost`                | 4.0     | 1.1 (SSD)                | Planner's estimate of random I/O cost |
| `max_connections`                 | 100     | 50-200 (use pooler)      | Each connection = process + memory    |
| `max_parallel_workers_per_gather` | 2       | 2-4                      | Parallel query workers                |

### Monitoring Queries

```sql
-- Slow queries (requires pg_stat_statements)
SELECT query, calls, mean_exec_time, total_exec_time
FROM pg_stat_statements
ORDER BY mean_exec_time DESC LIMIT 20;

-- Table bloat estimate
SELECT schemaname, relname, n_dead_tup, n_live_tup,
       ROUND(n_dead_tup::numeric / GREATEST(n_live_tup, 1) * 100, 1) AS dead_pct
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC LIMIT 20;

-- Cache hit ratio (should be > 99%)
SELECT SUM(heap_blks_hit) / (SUM(heap_blks_hit) + SUM(heap_blks_read)) AS ratio
FROM pg_statio_user_tables;

-- Long-running queries
SELECT pid, age(clock_timestamp(), query_start), usename, query
FROM pg_stat_activity
WHERE state != 'idle' AND query NOT ILIKE '%pg_stat_activity%'
ORDER BY query_start;
```

---

## Common Interview Questions

1. **How does MVCC work in PostgreSQL?** Each row version has xmin/xmax. Readers see a snapshot. Writers create new versions. Dead versions cleaned by VACUUM.

2. **What happens if autovacuum is not running?** Table bloat grows, query performance degrades, and eventually transaction ID wraparound forces PostgreSQL to shut down.

3. **Why use PgBouncer?** PostgreSQL forks a process per connection (~10 MB each). PgBouncer multiplexes many app connections onto few database connections.

4. **When would you use JSONB vs a separate table?** JSONB for semi-structured data that varies per row and is queried as a unit. Separate tables for structured data with relationships and individual column queries.

5. **How do you handle a slow query in production?** Check `pg_stat_statements`, run `EXPLAIN ANALYZE`, look for sequential scans on large tables, check indexes, check autovacuum status, check connection count.

6. **Explain logical vs physical replication.** Physical: byte-for-byte WAL copy, entire cluster. Logical: row-level changes, specific tables, can differ in schema/version.

7. **What is HOT update?** When an UPDATE changes only non-indexed columns and there is space on the same page, PostgreSQL avoids creating a new index entry. Dramatically reduces index bloat for frequently updated tables.

8. **How do you do zero-downtime schema migrations?** Use logical replication to replicate to a new schema, or use `ALTER TABLE ... ADD COLUMN` (instant for nullable columns without defaults in v11+), and `CREATE INDEX CONCURRENTLY`.
