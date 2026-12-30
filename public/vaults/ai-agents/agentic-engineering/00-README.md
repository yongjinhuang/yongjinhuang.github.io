# Agentic Engineering Interview Preparation Guide

## Overview

This directory contains a comprehensive interview preparation series for **agentic engineering** -- the discipline of building reliable, production-grade AI agent systems. These guides cover everything from single-agent architectures to multi-agent orchestration, from tool design to agent infrastructure at scale.

The series is organized into two tracks that mirror how the industry thinks about agents today:

```html preview title="Overview"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Overview</title>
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
      --motion-total: 3360ms;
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
      max-width: 1464px;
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
    svg { display: block; width: 100%; min-width: 1464px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Ai Agents</p>
    <h1>Overview</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1464 1328" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">Overview</title>
        <desc id="00-readme-0-0-desc">Architecture diagram for Overview illustrating relationships across AGENTIC ENGINEERING, TRACK A: PRODUCTION AGENTIC SYSTEMS, TRACK B: CODING AGENTS / SWE AGENTS, 01. Agent Architectures and 11 related components.</desc>
        <defs>
          <pattern id="00-readme-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 581,112 V 124 Q 581,132 573,132 H 500 Q 492,132 492,140 V 192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 635,112 V 140 Q 635,148 643,148 H 708 Q 716,148 716,156 V 192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 439,260 V 272 Q 439,280 431,280 H 174 Q 166,280 166,288 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 467,260 V 288 Q 467,296 459,296 H 410 Q 402,296 402,304 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 496,260 V 304 Q 496,312 504,312 H 612 Q 620,312 620,320 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 525,260 V 320 Q 525,328 533,328 H 614 a 6,6 0 0,1 12,0 H 842 Q 850,328 850,336 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 553,260 V 336 Q 553,344 561,344 H 614 a 6,6 0 0,1 12,0 H 844 a 6,6 0 0,1 12,0 H 1064 Q 1072,344 1072,352 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 655,260 V 352 Q 655,360 663,360 H 844 a 6,6 0 0,1 12,0 H 1066 a 6,6 0 0,1 12,0 H 1160 Q 1168,360 1168,368 V 564 Q 1168,572 1160,572 H 796 Q 788,572 788,580 V 760" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 679,260 V 368 Q 679,376 687,376 H 844 a 6,6 0 0,1 12,0 H 1066 a 6,6 0 0,1 12,0 H 1176 Q 1184,376 1184,384 V 580 Q 1184,588 1176,588 H 794 a 6,6 0 0,0 -12,0 H 194 Q 186,588 186,596 V 760" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 704,260 V 384 Q 704,392 712,392 H 844 a 6,6 0 0,1 12,0 H 1066 a 6,6 0 0,1 12,0 H 1162 a 6,6 0 0,1 12,0 H 1192 Q 1200,392 1200,400 V 596 Q 1200,604 1192,604 H 794 a 6,6 0 0,0 -12,0 H 404 Q 396,604 396,612 V 760" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 728,260 V 400 Q 728,408 736,408 H 844 a 6,6 0 0,1 12,0 H 1066 a 6,6 0 0,1 12,0 H 1162 a 6,6 0 0,1 12,0 H 1178 a 6,6 0 0,1 12,0 H 1208 Q 1216,408 1216,416 V 612 Q 1216,620 1208,620 H 794 a 6,6 0 0,0 -12,0 H 600 Q 592,620 592,628 V 760" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 753,260 V 416 Q 753,424 761,424 H 844 a 6,6 0 0,1 12,0 H 1066 a 6,6 0 0,1 12,0 H 1162 a 6,6 0 0,1 12,0 H 1178 a 6,6 0 0,1 12,0 H 1194 a 6,6 0 0,1 12,0 H 1224 Q 1232,424 1232,432 V 628 Q 1232,636 1224,636 H 1022 Q 1014,636 1014,644 V 760" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 777,260 V 432 Q 777,440 785,440 H 844 a 6,6 0 0,1 12,0 H 1066 a 6,6 0 0,1 12,0 H 1162 a 6,6 0 0,1 12,0 H 1178 a 6,6 0 0,1 12,0 H 1194 a 6,6 0 0,1 12,0 H 1210 a 6,6 0 0,1 12,0 H 1240 Q 1248,440 1248,448 V 840 Q 1248,848 1240,848 H 612 Q 604,848 604,856 V 940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 170,548 V 644 Q 170,652 178,652 H 180 a 6,6 0 0,1 12,0 H 390 a 6,6 0 0,1 12,0 H 586 a 6,6 0 0,1 12,0 H 782 a 6,6 0 0,1 12,0 H 1008 a 6,6 0 0,1 12,0 H 1256 Q 1264,652 1264,660 V 1016 Q 1264,1024 1256,1024 H 554 Q 546,1024 546,1032 V 1180" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 406,548 V 660 Q 406,668 414,668 H 586 a 6,6 0 0,1 12,0 H 782 a 6,6 0 0,1 12,0 H 1008 a 6,6 0 0,1 12,0 H 1242 a 6,6 0 0,1 12,0 H 1272 Q 1280,668 1280,676 V 1032 Q 1280,1040 1272,1040 H 575 Q 567,1040 567,1048 V 1180" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 624,548 V 676 Q 624,684 632,684 H 782 a 6,6 0 0,1 12,0 H 1008 a 6,6 0 0,1 12,0 H 1242 a 6,6 0 0,1 12,0 H 1258 a 6,6 0 0,1 12,0 H 1288 Q 1296,684 1296,692 V 1048 Q 1296,1056 1288,1056 H 595 Q 587,1056 587,1064 V 1180" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 854,548 V 692 Q 854,700 862,700 H 1008 a 6,6 0 0,1 12,0 H 1242 a 6,6 0 0,1 12,0 H 1258 a 6,6 0 0,1 12,0 H 1274 a 6,6 0 0,1 12,0 H 1304 Q 1312,700 1312,708 V 1064 Q 1312,1072 1304,1072 H 616 Q 608,1072 608,1080 V 1180" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1076,552 V 708 Q 1076,716 1084,716 H 1242 a 6,6 0 0,1 12,0 H 1258 a 6,6 0 0,1 12,0 H 1274 a 6,6 0 0,1 12,0 H 1290 a 6,6 0 0,1 12,0 H 1320 Q 1328,716 1328,724 V 1080 Q 1328,1088 1320,1088 H 636 Q 628,1088 628,1096 V 1180" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 190,824 V 856 Q 190,864 198,864 H 598 a 6,6 0 0,1 12,0 H 1258 a 6,6 0 0,1 12,0 H 1274 a 6,6 0 0,1 12,0 H 1290 a 6,6 0 0,1 12,0 H 1306 a 6,6 0 0,1 12,0 H 1336 Q 1344,864 1344,872 V 1096 Q 1344,1104 1336,1104 H 657 Q 649,1104 649,1112 V 1180" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 392,828 V 872 Q 392,880 400,880 H 598 a 6,6 0 0,1 12,0 H 1258 a 6,6 0 0,1 12,0 H 1274 a 6,6 0 0,1 12,0 H 1290 a 6,6 0 0,1 12,0 H 1306 a 6,6 0 0,1 12,0 H 1322 a 6,6 0 0,1 12,0 H 1352 Q 1360,880 1360,888 V 1112 Q 1360,1120 1352,1120 H 677 Q 669,1120 669,1128 V 1180" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 596,828 V 888 Q 596,896 604,896 H 1258 a 6,6 0 0,1 12,0 H 1274 a 6,6 0 0,1 12,0 H 1290 a 6,6 0 0,1 12,0 H 1306 a 6,6 0 0,1 12,0 H 1322 a 6,6 0 0,1 12,0 H 1338 a 6,6 0 0,1 12,0 H 1368 Q 1376,896 1376,904 V 1128 Q 1376,1136 1368,1136 H 698 Q 690,1136 690,1144 V 1180" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path data-motion-item data-step="6" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 170,548 V 644 Q 170,652 178,652 H 180 a 6,6 0 0,1 12,0 H 390 a 6,6 0 0,1 12,0 H 586 a 6,6 0 0,1 12,0 H 782 a 6,6 0 0,1 12,0 H 1008 a 6,6 0 0,1 12,0 H 1256 Q 1264,652 1264,660 V 1016 Q 1264,1024 1256,1024 H 554 Q 546,1024 546,1032 V 1180"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: AGENTIC ENGINEERING">
          <rect class="dd-mask" x="520" y="48" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="520" y="48" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="528" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="542" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="608" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AGENTIC ENGINEERING</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: TRACK A, TRACK B">
          <rect class="dd-mask" x="400" y="192" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="192" width="184" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="198" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="207" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="492" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TRACK A</text>
          <text class="dd-txt-muted" x="492" y="247" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PRODUCTION AGENTIC SYSTEMS</text>
          <rect class="dd-mask" x="624" y="192" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="624" y="192" width="184" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="632" y="198" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="646" y="207" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="716" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">TRACK B</text>
          <text class="dd-txt-muted" x="716" y="247" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CODING AGENTS / SWE AGENTS</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 01. Agent Architectures, 02. Tool Design &amp; MCP, 03. Memory &amp; State">
          <rect class="dd-mask" x="64" y="484" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="484" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="72" y="490" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="86" y="499" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="166" y="527" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">01. Agent Architectures</text>
          <rect class="dd-mask" x="308" y="484" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="484" width="188" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="316" y="490" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="330" y="499" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="402" y="527" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">02. Tool Design &amp; MCP</text>
          <rect class="dd-mask" x="536" y="484" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="536" y="484" width="168" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="544" y="490" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="562" y="499" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="620" y="527" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">03. Memory &amp; State</text>
          <rect class="dd-mask" x="744" y="484" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="744" y="484" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="752" y="490" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="766" y="499" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="850" y="527" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">04. Planning &amp; Reasoning</text>
          <rect class="dd-mask" x="996" y="484" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="996" y="484" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1004" y="490" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1018" y="499" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="1072" y="522" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">05. Multi-Agent</text>
          <text class="dd-txt-ink" x="1072" y="537" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Orchestration</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 06. Agent Frameworks, 07. Reliability &amp; Guardrails, 08. Evaluation &amp; Ob">
          <rect class="dd-mask" x="96" y="760" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="96" y="760" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="104" y="766" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="118" y="775" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="186" y="803" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">06. Agent Frameworks</text>
          <rect class="dd-mask" x="316" y="760" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="316" y="760" width="160" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="324" y="766" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="338" y="775" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SEC</text>
          <text class="dd-txt-ink" x="396" y="798" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">07. Reliability &amp;</text>
          <text class="dd-txt-ink" x="396" y="813" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Guardrails</text>
          <rect class="dd-mask" x="516" y="760" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="516" y="760" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="524" y="766" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="538" y="775" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="592" y="798" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">08. Evaluation &amp;</text>
          <text class="dd-txt-ink" x="592" y="813" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Observability</text>
          <rect class="dd-mask" x="708" y="760" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="708" y="760" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="716" y="766" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="730" y="775" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="788" y="803" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">09. Coding Agents</text>
          <rect class="dd-mask" x="908" y="760" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="908" y="760" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="916" y="766" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="930" y="775" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="1014" y="803" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">10. Agent Infrastructure</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 11. Case Studies">
          <rect class="dd-mask" x="528" y="940" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="940" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="536" y="946" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="550" y="955" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="604" y="983" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">11. Case Studies</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Shared Foundation">
          <rect class="dd-mask" x="508" y="1180" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="508" y="1180" width="196" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="516" y="1186" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="532" y="1195" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="606" y="1223" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shared Foundation</text>
          <text class="dd-wm-accent" x="696" y="1238" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <line class="dd-rule" x1="40" y1="1276" x2="1424" y2="1276" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1292" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1304" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1312" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="1304" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1312" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-security" x="265" y="1304" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="285" y="1312" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-focal" x="395" y="1304" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="1312" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>6</span> of 6</span>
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

Every topic emphasizes patterns you can whiteboard, code you can write, trade-offs you can articulate, and real-world failure modes you should anticipate.

## Who This Is For

- Software engineers building AI agent products (Claude Code, Cursor, Copilot, Devin, etc.)
- Backend engineers designing agent orchestration and infrastructure
- Engineers interviewing at companies shipping agent-native products (Anthropic, OpenAI, Google DeepMind, Cognition, startups)
- Tech leads evaluating agent frameworks and making build-vs-buy decisions
- ML engineers moving from model training to agent systems engineering

## How to Use

1. **Start with Architecture** -- Read `01-AGENT-ARCHITECTURES.md` to build mental models for how agents work at the loop level.
2. **Master the Primitives** -- Tools (02), memory (03), and planning (04) are the building blocks every agent system depends on.
3. **Scale Up** -- Multi-agent orchestration (05) and frameworks (06) teach you to compose agents into complex systems.
4. **Harden for Production** -- Reliability (07), evaluation (08), and infrastructure (10) separate toy demos from shipped products.
5. **Go Deep on Coding Agents** -- File 09 covers the fast-moving world of SWE agents, code generation, and IDE integration.
6. **Learn from the Field** -- File 11 distills lessons from real-world agent deployments.

## Table of Contents

### Track A: Production Agentic Systems

| #   | File                                                               | Topic                     | Key Concepts                                                                               |
| --- | ------------------------------------------------------------------ | ------------------------- | ------------------------------------------------------------------------------------------ |
| 1   | [01-AGENT-ARCHITECTURES.md](01-AGENT-ARCHITECTURES.md)             | Agent Architectures       | ReAct loops, plan-and-execute, reflection patterns, tool-use loops, router agents          |
| 2   | [02-TOOL-DESIGN.md](02-TOOL-DESIGN.md)                             | Tool & Function Design    | Function calling, MCP protocol, tool registries, schema design, tool selection             |
| 3   | [03-MEMORY-STATE.md](03-MEMORY-STATE.md)                           | Memory & State            | Short/long-term memory, context window management, state persistence, conversation history |
| 4   | [04-PLANNING-REASONING.md](04-PLANNING-REASONING.md)               | Planning & Reasoning      | Chain-of-thought, tree-of-thought, self-reflection, plan decomposition, re-planning        |
| 5   | [05-MULTI-AGENT-ORCHESTRATION.md](05-MULTI-AGENT-ORCHESTRATION.md) | Multi-Agent Orchestration | Supervisor/worker, handoffs, swarms, communication protocols, consensus                    |

### Track B: Coding Agents & Frameworks

| #   | File                                             | Topic               | Key Concepts                                                                       |
| --- | ------------------------------------------------ | ------------------- | ---------------------------------------------------------------------------------- |
| 6   | [06-AGENT-FRAMEWORKS.md](06-AGENT-FRAMEWORKS.md) | Agent Frameworks    | LangGraph, CrewAI, Claude Agent SDK, AutoGen, OpenAI Agents SDK, comparison matrix |
| 9   | [09-CODING-AGENTS.md](09-CODING-AGENTS.md)       | Coding & SWE Agents | SWE-bench, code generation, repo-level reasoning, IDE integration, edit-test loops |

### Production Hardening & Operations

| #   | File                                                             | Topic                      | Key Concepts                                                                                |
| --- | ---------------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------- |
| 7   | [07-RELIABILITY-GUARDRAILS.md](07-RELIABILITY-GUARDRAILS.md)     | Reliability & Guardrails   | Error recovery, retries, human-in-the-loop, safety layers, sandboxing, graceful degradation |
| 8   | [08-EVALUATION-OBSERVABILITY.md](08-EVALUATION-OBSERVABILITY.md) | Evaluation & Observability | Agent evals, tracing, debugging, cost monitoring, SWE-bench, benchmarks, LLM-as-judge       |
| 10  | [10-AGENT-INFRASTRUCTURE.md](10-AGENT-INFRASTRUCTURE.md)         | Agent Infrastructure       | Deployment, scaling, cost optimization, runtime environments, container isolation           |
| 11  | [11-CASE-STUDIES.md](11-CASE-STUDIES.md)                         | Case Studies               | Real-world agent systems, failure postmortems, lessons learned, production war stories      |

## Interview Format Expectations

Agentic engineering interviews vary by company, but typically include:

| Round                            | Duration  | What They Test                                                             | Relevant Files |
| -------------------------------- | --------- | -------------------------------------------------------------------------- | -------------- |
| **Agent System Design**          | 45-60 min | Design an agent system end-to-end (tool selection, memory, error handling) | 01, 02, 03, 05 |
| **Coding: Agent Implementation** | 45-60 min | Build a ReAct loop, implement tool calling, write an agent harness         | 01, 02, 06     |
| **Coding: SWE Agent**            | 45-60 min | Code search, edit-test loop, file navigation, repo reasoning               | 09             |
| **Production & Reliability**     | 30-45 min | How to make agents reliable, safe, cost-effective at scale                 | 07, 08, 10     |
| **Deep Dive / Architecture**     | 45-60 min | Multi-agent design, planning strategies, framework trade-offs              | 04, 05, 06     |
| **Behavioral / Case Study**      | 30-45 min | Walk through a past agent project, debugging a failure                     | 11             |

## Study Paths

### 1-Week Sprint (Intensive)

For engineers with limited time before an interview. Covers the essentials.

```
Mon     Tue     Wed     Thu     Fri     Sat     Sun
 |       |       |       |       |       |       |
 v       v       v       v       v       v       v
01      02      04      05      07      09      Review
Agent   Tool    Plan    Multi   Rely    Code    + Mock
Arch    Design  +03     Agent   +08     Agent   Interview
                Mem     Orch    Eval    +10
                State                   Infra
```

| Day | Focus                            | Files   | Goal                                                      |
| --- | -------------------------------- | ------- | --------------------------------------------------------- |
| Mon | Agent architecture patterns      | 01      | Whiteboard any agent loop pattern from memory             |
| Tue | Tool design and function calling | 02      | Design a tool schema and explain MCP                      |
| Wed | Memory systems + planning        | 03, 04  | Explain context window strategies and planning algorithms |
| Thu | Multi-agent orchestration        | 05      | Design a supervisor/worker system on a whiteboard         |
| Fri | Reliability + evaluation         | 07, 08  | Articulate error handling and eval strategies             |
| Sat | Coding agents + infrastructure   | 09, 10  | Walk through how SWE agents work, deployment patterns     |
| Sun | Case studies + mock interviews   | 11, All | Practice explaining systems end-to-end                    |

### 2-Week Sprint (Comprehensive)

For engineers who want thorough preparation across both tracks.

**Week 1: Foundations and Core Patterns**

| Day | Focus                        | Files | Activities                                                |
| --- | ---------------------------- | ----- | --------------------------------------------------------- |
| Mon | Agent architecture deep dive | 01    | Diagram all patterns, implement a ReAct loop from scratch |
| Tue | Tool design and MCP          | 02    | Design tool schemas, study MCP protocol details           |
| Wed | Memory and state management  | 03    | Build a memory system, compare approaches                 |
| Thu | Planning and reasoning       | 04    | Implement chain-of-thought, study tree-of-thought         |
| Fri | Multi-agent orchestration    | 05    | Design 2-3 multi-agent systems on paper                   |
| Sat | Framework comparison         | 06    | Build the same agent in 2 different frameworks            |
| Sun | Review week 1, fill gaps     | 01-06 | Revisit weak areas, practice whiteboarding                |

**Week 2: Production, Coding Agents, and Practice**

| Day | Focus                           | Files | Activities                                                |
| --- | ------------------------------- | ----- | --------------------------------------------------------- |
| Mon | Reliability and guardrails      | 07    | Design error handling for a complex agent flow            |
| Tue | Evaluation and observability    | 08    | Build an eval harness, study tracing tools                |
| Wed | Coding agents deep dive         | 09    | Study SWE-bench, trace through a coding agent's reasoning |
| Thu | Infrastructure and scaling      | 10    | Design deployment architecture, cost analysis             |
| Fri | Case studies                    | 11    | Analyze each case study, extract patterns                 |
| Sat | Mock system design interviews   | All   | Practice 2-3 agent system design problems                 |
| Sun | Mock coding interviews + review | All   | Practice agent implementation, final review               |

### Priority Reading Order (If Short on Time)

If you only have a few hours, read these sections in order:

```
MUST READ          SHOULD READ         NICE TO HAVE
-----------        ------------        -------------
01 Architectures   03 Memory           06 Frameworks
02 Tool Design     04 Planning         10 Infrastructure
07 Reliability     05 Multi-Agent      11 Case Studies
09 Coding Agents   08 Evaluation
```

## Key Themes Across All Files

These concepts recur throughout the series. Interviewers expect you to reason about them fluently:

| Theme                       | What It Means                                              | Where It Appears |
| --------------------------- | ---------------------------------------------------------- | ---------------- |
| **Observe-Think-Act loops** | Every agent is a loop: perceive, reason, act, repeat       | 01, 04, 09       |
| **Tool abstraction**        | Clean tool interfaces are the API of the agent world       | 02, 06           |
| **Context window as RAM**   | Managing what the LLM sees is a core engineering challenge | 03, 04           |
| **Graceful degradation**    | Agents must fail safely, not catastrophically              | 07, 10           |
| **Eval-driven development** | You cannot improve what you cannot measure                 | 08               |
| **Human-in-the-loop**       | Knowing when to ask for help is a feature, not a bug       | 05, 07           |
| **Cost-aware design**       | Token usage = money; good architecture minimizes waste     | 08, 10           |

## Prerequisites

These guides assume you already know:

- Python programming (intermediate+)
- How LLMs work at a high level (transformer architecture, tokenization, inference)
- REST API design and JSON schema
- Basic distributed systems concepts (queues, caching, load balancing)
- Familiarity with at least one LLM provider API (OpenAI, Anthropic, etc.)

If you need to brush up on LLM fundamentals, start with the [AI Engineering series](../ai-engineering/00-README.md) first, especially files 01-02.

## Companion Resources

- **AI Engineering Series**: `../ai-engineering/` -- Covers LLM fundamentals, RAG, prompting, and broader AI engineering
- **System Design Series**: `../system-design/` -- General distributed systems design patterns
- **DSA Series**: `../dsa/` -- Data structures and algorithms for coding rounds
