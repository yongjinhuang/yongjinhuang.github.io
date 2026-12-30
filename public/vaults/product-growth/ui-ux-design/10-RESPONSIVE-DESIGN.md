# Responsive & Adaptive Design

## Overview

Responsive design is the practice of building interfaces that adapt fluidly to any screen size, orientation, and input method. In a world where users access the web from phones, tablets, laptops, desktops, TVs, and even watches, a fixed-width layout is a dead end.

This topic matters because:

- **Over 60% of web traffic** comes from mobile devices globally
- Google uses **mobile-first indexing**, meaning your mobile experience directly impacts SEO
- Users expect a seamless experience regardless of device
- Poor responsive design leads to high bounce rates and lost conversions

This guide covers the full spectrum of responsive design: philosophy, breakpoints, fluid techniques, responsive media, navigation patterns, and testing strategies.

---

## Core Concepts

### Mobile-First vs Desktop-First

**Mobile-first** means you start designing and coding for the smallest screen, then progressively enhance for larger viewports. **Desktop-first** means you start with the full experience and strip things away for smaller screens.

```html preview title="Mobile-First vs Desktop-First"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Mobile-First vs Desktop-First</title>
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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>Mobile-First vs Desktop-First</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 596" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="10-responsive-design-0-0-title 10-responsive-design-0-0-desc">
        <title id="10-responsive-design-0-0-title">Mobile-First vs Desktop-First</title>
        <desc id="10-responsive-design-0-0-desc">Architecture diagram for Mobile-First vs Desktop-First illustrating relationships across Base Styles (Mobile Default), Tablet Enhancements, Desktop Full Experience, Base Styles (Desktop Default) and 2 related components.</desc>
        <defs>
          <pattern id="10-responsive-design-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="10-responsive-design-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="10-responsive-design-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="10-responsive-design-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="10-responsive-design-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#10-responsive-design-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 596,144 V 172 Q 596,180 588,180 H 588 Q 580,180 580,188 V 264" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#10-responsive-design-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 584,328 V 361 Q 584,364 587,364 H 587 Q 590,364 590,367 V 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#10-responsive-design-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 366,144 V 193 Q 366,196 363,196 H 363 Q 360,196 360,199 V 264" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#10-responsive-design-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 372,328 V 372 Q 372,380 364,380 H 360 Q 352,380 352,388 V 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#10-responsive-design-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 596,144 V 172 Q 596,180 588,180 H 588 Q 580,180 580,188 V 264"/>
        <rect class="dd-mask" x="588" y="216" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="638" y="225" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">@MEDIA (MIN-WID…</text>
        <rect class="dd-mask" x="598" y="400" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="648" y="409" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">@MEDIA (MIN-WID…</text>
        <rect class="dd-mask" x="368" y="224" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="418" y="233" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">@MEDIA (MAX-WID…</text>
        <rect class="dd-mask" x="360" y="408" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="410" y="417" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">@MEDIA (MAX-WID…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Base Styles (Mobile Default), Base Styles (Desktop Default)">
          <rect class="dd-mask" x="508" y="76" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="508" y="76" width="176" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="516" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="532" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="596" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Base Styles (Mobile</text>
          <text class="dd-txt-ink" x="596" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Default)</text>
          <rect class="dd-mask" x="276" y="76" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="276" y="76" width="180" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="284" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="298" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="366" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Base Styles (Desktop</text>
          <text class="dd-txt-ink" x="366" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Default)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Tablet Enhancements, Tablet Overrides">
          <rect class="dd-mask" x="492" y="264" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="492" y="264" width="176" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="500" y="270" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="516" y="279" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="580" y="307" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tablet Enhancements</text>
          <text class="dd-wm-accent" x="660" y="322" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="288" y="264" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="288" y="264" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="296" y="270" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="310" y="279" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="364" y="307" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tablet Overrides</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Desktop Full Experience, Mobile Overrides">
          <rect class="dd-mask" x="480" y="448" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="480" y="448" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="488" y="454" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="502" y="463" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="582" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Desktop Full Experience</text>
          <rect class="dd-mask" x="276" y="448" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="276" y="448" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="284" y="454" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="300" y="463" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="352" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mobile Overrides</text>
        </g>
        <line class="dd-rule" x1="40" y1="544" x2="920" y2="544" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="560" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="572" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="580" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="572" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="580" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="572" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="580" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

**Why mobile-first wins:**

1. Forces you to prioritize content and features
2. Progressive enhancement is more robust than graceful degradation
3. Smaller base CSS payload for mobile users on slower networks
4. Aligns with how CSS cascade works (later rules override earlier ones)

### Breakpoint Strategy

#### Common Breakpoints

These are widely used breakpoints based on device categories:

```
Device              Width Range        Common Breakpoint
─────────────────────────────────────────────────────────
Small phone         320px - 374px      -
Phone               375px - 767px      640px (sm)
Tablet portrait     768px - 1023px     768px (md)
Tablet landscape    1024px - 1279px    1024px (lg)
Laptop              1280px - 1535px    1280px (xl)
Desktop             1536px+            1536px (2xl)
```

Tailwind CSS default breakpoints:

```css
/* sm */  @media (min-width: 640px)  { ... }
/* md */  @media (min-width: 768px)  { ... }
/* lg */  @media (min-width: 1024px) { ... }
/* xl */  @media (min-width: 1280px) { ... }
/* 2xl */ @media (min-width: 1536px) { ... }
```

#### Content-Driven Breakpoints

The best practice is to set breakpoints where your **content breaks**, not at device widths. Resize your browser and add a breakpoint wherever the layout looks awkward.

```
"Start with the small screen first, then expand until it looks like crap.
 Time for a breakpoint!"
  — Stephen Hay
```

### Fluid Design Techniques

#### Percentage-Based Layouts

```css
.container {
  width: 90%;
  max-width: 1200px;
  margin: 0 auto;
}

.sidebar {
  width: 30%;
}
.main {
  width: 70%;
}
```

#### Viewport Units

| Unit | Description                      |
| ---- | -------------------------------- |
| vw   | 1% of viewport width             |
| vh   | 1% of viewport height            |
| vmin | 1% of the smaller dimension      |
| vmax | 1% of the larger dimension       |
| dvh  | Dynamic viewport height (mobile) |
| svh  | Small viewport height            |
| lvh  | Large viewport height            |

**Important:** On mobile, `vh` includes the browser chrome (address bar). Use `dvh` for layouts that should fill the visible area.

#### The clamp() Function

`clamp()` creates fluid values that scale between a minimum and maximum:

```css
/* clamp(minimum, preferred, maximum) */

.title {
  font-size: clamp(1.5rem, 4vw, 3rem);
  /* At narrow viewports: 1.5rem
     Scales with viewport: 4vw
     At wide viewports: caps at 3rem */
}

.container {
  width: clamp(320px, 90%, 1200px);
  padding: clamp(1rem, 3vw, 3rem);
}
```

The formula for a fluid value between two breakpoints:

```
preferred = minimum + (maximum - minimum) *
            (100vw - minViewport) / (maxViewport - minViewport)
```

### CSS Container Queries

Container queries let components respond to their **parent container's size** rather than the viewport. This is a game-changer for reusable components.

```css
.card-wrapper {
  container-type: inline-size;
  container-name: card;
}

@container card (min-width: 400px) {
  .card {
    display: grid;
    grid-template-columns: 200px 1fr;
  }
}

@container card (max-width: 399px) {
  .card {
    display: flex;
    flex-direction: column;
  }
}
```

```
Container < 400px:         Container >= 400px:
┌──────────────┐           ┌──────────────────────┐
│   [Image]    │           │ [Image] │ Title      │
│              │           │         │ Description│
│ Title        │           │         │ Link ->    │
│ Description  │           └──────────────────────┘
│ Link ->      │
└──────────────┘
```

### Responsive Images

#### srcset and sizes

```html
<img
  src="photo-800.jpg"
  srcset="
    photo-400.jpg   400w,
    photo-800.jpg   800w,
    photo-1200.jpg 1200w,
    photo-1600.jpg 1600w
  "
  sizes="
    (max-width: 640px) 100vw,
    (max-width: 1024px) 50vw,
    33vw
  "
  alt="Descriptive alt text"
/>
```

- `srcset` tells the browser which image files are available and their widths
- `sizes` tells the browser how wide the image will be displayed at each breakpoint
- The browser picks the optimal image based on device pixel ratio and viewport

#### The picture Element and Art Direction

```html
<picture>
  <!-- Cropped portrait version for mobile -->
  <source media="(max-width: 767px)" srcset="hero-mobile.jpg" />
  <!-- Wide landscape version for desktop -->
  <source media="(min-width: 768px)" srcset="hero-desktop.jpg" />
  <img src="hero-desktop.jpg" alt="Hero image" />
</picture>
```

Art direction means serving **different image compositions** (not just different sizes) for different viewports.

### Touch Targets

Minimum touch target sizes per platform guidelines:

```
┌──────────────────────────────────────────┐
│ Platform      Minimum Size   Recommended │
├──────────────────────────────────────────┤
│ WCAG 2.1     44 x 44 px     -           │
│ Apple (iOS)  44 x 44 pt     -           │
│ Material     48 x 48 dp     -           │
│ Windows      40 x 40 px     -           │
└──────────────────────────────────────────┘
```

Key rules:

- Buttons, links, and interactive elements must be at least **44x44px**
- Spacing between touch targets should be at least **8px**
- Thumb-friendly zones on mobile (bottom of screen is easiest to reach)

```
Phone Thumb Reachability:
┌─────────────────┐
│  Hard to reach  │  <- Top of screen
│                 │
│  Okay           │  <- Middle
│                 │
│  Easy to reach  │  <- Bottom (thumb zone)
│ [  Nav  Bar   ] │
└─────────────────┘
```

### Responsive Typography

Use a fluid type scale that adapts to viewport width:

```css
:root {
  --text-xs: clamp(0.75rem, 0.7rem + 0.25vw, 0.875rem);
  --text-sm: clamp(0.875rem, 0.8rem + 0.35vw, 1rem);
  --text-base: clamp(1rem, 0.9rem + 0.5vw, 1.125rem);
  --text-lg: clamp(1.125rem, 1rem + 0.6vw, 1.25rem);
  --text-xl: clamp(1.25rem, 1rem + 1.2vw, 1.75rem);
  --text-2xl: clamp(1.5rem, 1rem + 2vw, 2.5rem);
  --text-3xl: clamp(1.875rem, 1rem + 3vw, 3.5rem);
}
```

Best practices:

- Use `rem` for font sizes (respects user browser settings)
- Line length should be **45-75 characters** for readability
- Increase line-height at smaller sizes (1.5-1.7 for body text)
- Reduce heading sizes on mobile; keep hierarchy intact

### Responsive Navigation Patterns

#### Hamburger Menu

The most common mobile pattern. Full navigation is hidden behind a menu icon.

```
Desktop:                    Mobile:
┌──────────────────────┐    ┌──────────────┐
│ Logo  Home About ... │    │ Logo    [☰]  │
└──────────────────────┘    └──────────────┘
                                   │ tap
                            ┌──────────────┐
                            │ Home         │
                            │ About        │
                            │ Projects     │
                            │ Contact      │
                            └──────────────┘
```

#### Priority+ Navigation

Shows as many items as fit, puts the rest in a "More" dropdown:

```
Wide:    [Home] [About] [Projects] [Blog] [Contact]
Medium:  [Home] [About] [Projects] [More ▾]
Narrow:  [Home] [About] [More ▾]
```

#### Bottom Navigation (Mobile)

Fixed navigation at the bottom of the screen, within thumb reach:

```
┌─────────────────────┐
│                     │
│    Page Content     │
│                     │
├─────────────────────┤
│ 🏠  📁  ➕  💬  👤  │  <- Bottom nav
└─────────────────────┘
```

Best for apps with 3-5 primary destinations.

### Responsive Tables and Data-Heavy Content

Tables are notoriously hard to make responsive. Common patterns:

#### Horizontal Scroll

```css
.table-wrapper {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}
```

#### Card Pattern (Stacked)

On mobile, each row becomes a card with label-value pairs:

```
Desktop:                         Mobile:
┌──────┬────────┬───────┐        ┌─────────────────┐
│ Name │ Role   │ Email │        │ Name: Alice     │
├──────┼────────┼───────┤        │ Role: Engineer  │
│Alice │Engineer│a@b.co │        │ Email: a@b.co   │
│Bob   │Designer│b@b.co │        ├─────────────────┤
└──────┴────────┴───────┘        │ Name: Bob       │
                                 │ Role: Designer  │
                                 │ Email: b@b.co   │
                                 └─────────────────┘
```

```css
@media (max-width: 640px) {
  table,
  thead,
  tbody,
  th,
  td,
  tr {
    display: block;
  }
  thead {
    display: none;
  }
  td::before {
    content: attr(data-label);
    font-weight: bold;
    display: block;
  }
}
```

### Testing Across Devices

**Tools for responsive testing:**

| Tool                    | Purpose                          |
| ----------------------- | -------------------------------- |
| Chrome DevTools         | Device emulation, throttling     |
| Firefox Responsive Mode | Built-in responsive testing      |
| BrowserStack            | Real device testing in the cloud |
| Responsively            | View multiple viewports at once  |
| Lighthouse              | Performance + mobile audit       |

**Testing checklist:**

- [ ] Test at every breakpoint and in between
- [ ] Test on actual physical devices (not just emulators)
- [ ] Test both portrait and landscape orientations
- [ ] Test with zoom levels (200%, 400%)
- [ ] Test with large/small default font sizes
- [ ] Test touch interactions on real touch devices
- [ ] Test with slow network (3G throttling)

---

## Practical Examples

### Fluid Grid with Tailwind CSS

```jsx
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
  {projects.map((project) => (
    <div
      key={project.id}
      className="rounded-lg border p-6 hover:shadow-lg transition-shadow"
    >
      <h3 className="text-lg font-semibold">{project.title}</h3>
      <p className="mt-2 text-sm text-gray-600">{project.description}</p>
    </div>
  ))}
</div>
```

```
Mobile (1 col):    Tablet (2 col):       Desktop (3 col):
┌──────────┐      ┌──────┬──────┐       ┌────┬────┬────┐
│  Card 1  │      │Card 1│Card 2│       │ C1 │ C2 │ C3 │
├──────────┤      ├──────┼──────┤       ├────┼────┼────┤
│  Card 2  │      │Card 3│Card 4│       │ C4 │ C5 │ C6 │
├──────────┤      └──────┴──────┘       └────┴────┴────┘
│  Card 3  │
└──────────┘
```

### Responsive Hero Section

```jsx
function Hero({ title, subtitle }) {
  return (
    <section className="min-h-[80dvh] flex items-center px-4 sm:px-8 lg:px-16">
      <div className="max-w-4xl mx-auto text-center lg:text-left">
        <h1
          className="
            text-3xl sm:text-4xl lg:text-6xl
            font-bold leading-tight
          "
          style={{ fontSize: 'clamp(2rem, 5vw, 4rem)' }}
        >
          {title}
        </h1>
        <p className="mt-4 text-base sm:text-lg lg:text-xl text-gray-600 max-w-[65ch]">
          {subtitle}
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
          <button className="px-8 py-3 min-h-[44px] bg-black text-white rounded-lg">
            View Projects
          </button>
          <button className="px-8 py-3 min-h-[44px] border border-black rounded-lg">
            Contact Me
          </button>
        </div>
      </div>
    </section>
  );
}
```

### Responsive Navigation with Framer Motion

```jsx
import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';

function MobileNav({ links }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="lg:hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 min-w-[44px] min-h-[44px]"
        aria-expanded={isOpen}
        aria-label="Toggle navigation menu"
      >
        <span className="sr-only">Menu</span>
        {/* Hamburger icon */}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full left-0 right-0 bg-white shadow-lg"
          >
            <ul className="flex flex-col p-4">
              {links.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="block py-3 px-4 min-h-[44px] text-lg"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
```

---

## Common Interview Questions

### Q1: What is the difference between responsive and adaptive design?

**Responsive design** uses fluid grids, flexible images, and CSS media queries to create a layout that continuously adapts to the viewport. The layout is fluid -- it stretches and reflows at every pixel width.

**Adaptive design** uses predefined layouts for specific screen sizes (e.g., 320px, 768px, 1024px). The page "snaps" between these fixed layouts. It can feel less smooth but gives designers precise control at each breakpoint.

In practice, most modern sites use a **hybrid** approach: fluid layouts with strategic breakpoints where the layout shifts significantly.

### Q2: Why is mobile-first recommended over desktop-first?

1. **Performance**: Mobile users get only the CSS they need; desktop enhancements are loaded progressively
2. **Content priority**: Forces you to decide what is essential, leading to cleaner designs
3. **Progressive enhancement**: Adding features is more reliable than removing them
4. **CSS cascade**: `min-width` queries naturally layer on top of base styles without conflicts
5. **SEO**: Google's mobile-first indexing favors sites optimized for mobile

### Q3: How does clamp() work and when would you use it?

`clamp(min, preferred, max)` returns the preferred value, clamped between the min and max. It is evaluated as `max(min, min(preferred, max))`.

Use cases:

- **Fluid typography**: `font-size: clamp(1rem, 2.5vw, 2rem)` scales text smoothly
- **Fluid spacing**: `padding: clamp(1rem, 5vw, 4rem)` adjusts padding fluidly
- **Fluid widths**: `width: clamp(300px, 50%, 600px)` constrains element width

It replaces the need for multiple media queries for gradual size changes.

### Q4: What are container queries and how do they differ from media queries?

**Media queries** respond to the **viewport** (browser window) size. **Container queries** respond to the **parent container** size.

Container queries are superior for reusable components because the same component can adapt differently depending on where it is placed in the layout -- a card in a sidebar behaves differently than the same card in a full-width area, without any viewport-level logic.

```css
.wrapper {
  container-type: inline-size;
}

@container (min-width: 500px) {
  .card {
    flex-direction: row;
  }
}
```

### Q5: How do you handle responsive images for performance?

1. **Use `srcset` with width descriptors** to provide multiple resolutions
2. **Use `sizes` attribute** to tell the browser how wide the image will be displayed
3. **Use the `<picture>` element** for art direction (different crops per breakpoint)
4. **Use modern formats** (WebP, AVIF) with `<source>` fallbacks
5. **Lazy load** images below the fold with `loading="lazy"`
6. **Set explicit width and height** to prevent Cumulative Layout Shift (CLS)
7. For Next.js, use the `next/image` component which handles optimization automatically

### Q6: What is the minimum touch target size and why?

The minimum is **44x44 CSS pixels** per WCAG 2.1 (Success Criterion 2.5.5). Apple recommends 44x44 points, and Material Design recommends 48x48 dp.

This matters because:

- Fingers are imprecise input devices (average fingertip is ~10mm or ~40px)
- Small targets cause accidental taps, frustration, and accessibility barriers
- Users with motor impairments need even larger targets
- Adequate spacing between targets prevents mis-taps

### Q7: How do you test responsive designs effectively?

1. **Browser DevTools** -- Quick viewport resizing and device emulation
2. **Real devices** -- Emulators miss touch nuances, real scroll behavior, and browser quirks
3. **BrowserStack/Sauce Labs** -- Cloud-based real device testing
4. **Lighthouse audit** -- Checks mobile friendliness, performance, and accessibility
5. **Resize testing** -- Slowly drag the browser edge; look for content that overflows, overlaps, or breaks
6. **Zoom testing** -- WCAG requires content to work at 200% and 400% zoom
7. **Network throttling** -- Test on simulated 3G to catch heavy assets

### Q8: What are common responsive design mistakes?

- Using `px` for font sizes instead of `rem`
- Hiding important content on mobile instead of reorganizing it
- Not testing between breakpoints (only testing at exact breakpoint widths)
- Fixed-width elements that overflow on small screens
- Ignoring landscape orientation on mobile
- Touch targets smaller than 44px
- Not accounting for dynamic viewport height on mobile (browser chrome)
- Loading desktop-sized images on mobile

---

## Applying to Your Portfolio

### For a Next.js + Tailwind + Framer Motion Portfolio

1. **Use Tailwind's responsive prefixes consistently**

   - Design your sections mobile-first: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`
   - Use `clamp()` for hero text instead of multiple breakpoint overrides

2. **Implement a responsive navbar**

   - Desktop: horizontal links with theme toggle and language selector
   - Mobile: hamburger menu with Framer Motion slide animation
   - Ensure all nav links and toggles are at least 44x44px

3. **Optimize your experience timeline**

   - Desktop: two-column layout with timeline in the center
   - Mobile: single-column stacked cards
   - Use container queries if cards appear in different contexts

4. **Responsive skill tags**

   - Use `flex-wrap` so tags flow naturally on narrow screens
   - Keep touch targets adequate on mobile

5. **Test your portfolio on real phones**

   - Check that the animated background performs well on mobile
   - Verify the custom cursor is hidden on touch devices
   - Test the language selector on small screens

6. **Use `dvh` for full-height hero sections**

   - Replace `100vh` with `100dvh` to account for mobile browser chrome

7. **Add responsive images**
   - If you have project screenshots, use `next/image` with proper sizing
   - Consider art direction for project thumbnails (different crops)

---

## Quick Reference

```
BREAKPOINTS (Tailwind defaults):
  sm: 640px | md: 768px | lg: 1024px | xl: 1280px | 2xl: 1536px

MOBILE-FIRST:
  Base styles = mobile → Add min-width queries for larger screens

FLUID VALUES:
  clamp(min, preferred, max)
  font-size: clamp(1rem, 2.5vw, 2rem)
  width: clamp(300px, 90%, 1200px)

VIEWPORT UNITS:
  vw, vh      → relative to viewport
  dvh, svh    → dynamic/small viewport height (mobile-safe)

CONTAINER QUERIES:
  container-type: inline-size;
  @container (min-width: 400px) { ... }

TOUCH TARGETS:
  Minimum: 44x44px (WCAG) | 48x48dp (Material)
  Spacing between targets: >= 8px

RESPONSIVE IMAGES:
  srcset → multiple resolutions
  sizes  → display width hints
  <picture> → art direction

TYPOGRAPHY:
  Use rem, not px
  Line length: 45-75 characters
  Fluid scale with clamp()

TESTING:
  DevTools | Real devices | BrowserStack
  Lighthouse | Zoom (200%) | 3G throttling

NAVIGATION PATTERNS:
  Hamburger | Priority+ | Bottom nav (mobile)
```
