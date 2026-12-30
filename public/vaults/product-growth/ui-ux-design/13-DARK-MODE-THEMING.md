# Dark Mode & Theming

## Overview

Dark mode has evolved from a niche developer preference to a mainstream expectation. Over 80% of users report using dark mode on at least one device. For frontend developers, implementing a robust theming system is no longer optional — it is a core competency.

This guide covers the **why** and **how** of dark mode and theming: the rationale behind dark interfaces, the architecture of scalable theme systems, contrast and accessibility in dark contexts, and the practical tooling (CSS custom properties, Tailwind CSS, next-themes) that makes it all work.

### What You Will Learn

- Why dark mode matters beyond aesthetics
- How to architect a theme system using design tokens
- Contrast and color considerations specific to dark mode
- Elevation, depth, and surface hierarchy in dark themes
- Typography, images, and media adaptation
- Smooth theme transitions without flash-of-incorrect-theme (FOIT)
- Testing strategies for multi-theme applications
- Common mistakes and how to avoid them

---

## Core Concepts

### Why Dark Mode Matters

**User Preference & Comfort**
Many users prefer dark interfaces in low-light environments. A dark UI reduces overall screen luminance, which can reduce eye strain during extended use. Studies show that users who choose dark mode tend to keep it enabled across all applications.

**OLED Battery Savings**
On OLED and AMOLED displays, black pixels are literally turned off. A truly dark interface (using `#000000` or near-black backgrounds) can reduce battery consumption by 30-60% compared to a white UI. This is a tangible performance benefit on mobile devices.

**Accessibility**
Some users with photosensitivity, migraines, or certain visual impairments find dark interfaces more comfortable. Dark mode can also reduce the "glow" effect that bright screens produce in dark rooms, which affects users with astigmatism.

**Brand & Aesthetic**
Dark interfaces convey a premium, focused aesthetic. Media-heavy applications (photo galleries, video platforms, design tools) benefit from dark surrounds that let content stand out.

### Theme Architecture

A well-architected theme system separates **design decisions** from **implementation details**. The standard approach uses three layers:

```html preview title="Theme Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Theme Architecture</title>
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
    <p class="eyebrow">Steps · Product Growth</p>
    <h1>Theme Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="13-dark-mode-theming-0-0-title 13-dark-mode-theming-0-0-desc">
        <title id="13-dark-mode-theming-0-0-title">Theme Architecture</title>
        <desc id="13-dark-mode-theming-0-0-desc">Steps diagram for Theme Architecture illustrating relationships across Layer 1: Semantic Design Tokens --color-bg-primary, --color-text-primary, Layer 2: Theme Definitions (Token Assignments) light: --color-bg-primary = </desc>
        <defs>
          <pattern id="13-dark-mode-theming-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="13-dark-mode-theming-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="13-dark-mode-theming-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="13-dark-mode-theming-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="13-dark-mode-theming-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#13-dark-mode-theming-0-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="2" data-index="2" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Layer 1: Semantic Design T…">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 1: Semantic Design T…</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">--color-bg-primary,</text>
          <text class="dd-txt-muted" x="416" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">--color-text-primary</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Layer 2: Theme Definitions…">
          <text class="dd-txt-accent" data-role="number" data-step="2" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="2" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 2: Theme Definitions…</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">light: --color-bg-primary = #FFFFFF</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· dark: --color-bg-primary = #1A1A…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Layer 3: Component Styles…">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 3: Component Styles…</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">background: var(--color-bg-primary)</text>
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

**Layer 1: Design Tokens**
Semantic names that describe the role of a color, not its value. Use names like `bg-primary`, `text-secondary`, `border-subtle` — never `gray-900` or `white`.

**Layer 2: Theme Definitions**
Each theme maps semantic tokens to concrete values. A light theme maps `bg-primary` to white; a dark theme maps it to a dark surface color.

**Layer 3: Component Consumption**
Components reference only semantic tokens. They never hardcode color values and never reference raw palette colors directly.

### CSS Custom Properties for Theming

CSS custom properties (variables) are the foundation of modern theming:

```css
/* Define tokens at the root level */
:root {
  --color-bg-primary: #ffffff;
  --color-bg-secondary: #f5f5f5;
  --color-bg-elevated: #ffffff;
  --color-text-primary: #1a1a2e;
  --color-text-secondary: #6b7280;
  --color-border: #e5e7eb;
  --color-accent: #6c63ff;
  --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.1);
  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.1);
}

/* Override tokens for dark theme */
[data-theme='dark'] {
  --color-bg-primary: #1a1a2e;
  --color-bg-secondary: #16213e;
  --color-bg-elevated: #222244;
  --color-text-primary: #e0e0e0;
  --color-text-secondary: #9ca3af;
  --color-border: #2d2d5e;
  --color-accent: #8b83ff;
  --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.4);
  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.5);
}
```

### Building a Color Token System

A production-ready token system has multiple tiers:

```
Palette (raw colors)
  gray-50: #F9FAFB
  gray-900: #111827
  purple-500: #6C63FF

Semantic Tokens (role-based)
  bg-primary       -> light: gray-50,   dark: gray-900
  text-primary     -> light: gray-900,  dark: gray-100
  accent           -> light: purple-500, dark: purple-400

Component Tokens (scoped)
  card-bg          -> bg-elevated
  card-border      -> border-subtle
  button-primary   -> accent
```

This three-tier approach means you can:

- Change your entire palette without touching semantic tokens
- Add new themes (high contrast, sepia) by adding new semantic mappings
- Keep components completely theme-agnostic

### Tailwind CSS Dark Mode

Tailwind provides a `dark:` variant prefix that applies styles when dark mode is active:

```jsx
<div className="bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
  <h1 className="text-2xl font-bold">Hello</h1>
  <p className="text-gray-600 dark:text-gray-400">This adapts to the theme.</p>
</div>
```

Tailwind supports two dark mode strategies in `tailwind.config.ts`:

```typescript
// Strategy 1: Media query (follows OS preference)
module.exports = {
  darkMode: 'media',
};

// Strategy 2: Class-based (manual toggle, recommended)
module.exports = {
  darkMode: 'class',
};
```

Class-based is recommended because it allows user override of OS preference and works with next-themes.

### next-themes Integration

`next-themes` handles theme persistence, SSR hydration, and flash prevention:

```tsx
// app/layout.tsx (or providers wrapper)
import { ThemeProvider } from 'next-themes';

export default function RootLayout({ children }) {
  return (
    <html suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system">
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
```

Key `ThemeProvider` props:

- `attribute="class"` — adds `dark` class to `<html>`, works with Tailwind
- `defaultTheme="system"` — respects OS preference initially
- `enableSystem` — enables OS preference detection (default true)
- `storageKey` — localStorage key for persistence

### Contrast Considerations — Don't Just Invert

The most common dark mode mistake is inverting all colors. Dark mode is **not** light mode with swapped foreground and background. Key differences:

**Reduced Contrast for Body Text**
In light mode, pure black text on white (`#000 on #FFF`, ratio 21:1) is comfortable. In dark mode, pure white text on black is harsh and causes halation (glow around text). Reduce contrast to around 15:1 by using off-white text (`#E0E0E0`) on dark surfaces (`#1A1A2E`).

**Accent Color Adjustments**
Colors that work on light backgrounds often need lightening for dark backgrounds. A blue that passes WCAG on white may fail on dark gray. Always verify contrast ratios per theme.

```
Light mode:    Dark mode:
#6C63FF        #8B83FF  (lighter variant)
on #FFFFFF     on #1A1A2E
Ratio: 5.2:1   Ratio: 5.8:1
  PASS            PASS
```

**Desaturation for Comfort**
Highly saturated colors on dark backgrounds cause visual vibration. Slightly desaturate accent colors in dark mode for a more comfortable reading experience.

### Elevation and Depth in Dark Mode

In Material Design's dark theme specification, **lighter surfaces are higher in elevation**. This is the opposite of light mode, where shadows indicate elevation.

```
Dark Mode Surface Hierarchy:

  +---------------------------------------+  Highest (dp 24)
  |  Surface: #3A3A5C                     |  Dialog/Modal
  |  +-------------------------------+    |
  |  |  Surface: #2D2D52             |    |  Card (dp 8)
  |  |  +------------------------+   |    |
  |  |  |  Surface: #222244      |   |    |  App bar (dp 4)
  |  |  +------------------------+   |    |
  |  +-------------------------------+    |
  +---------------------------------------+
  Background: #1A1A2E                        Base (dp 0)
```

Each elevation level adds a semi-transparent white overlay:

```css
/* Dark mode elevation surfaces */
.surface-0 {
  background: #1a1a2e;
} /* dp 0  */
.surface-1 {
  background: color-mix(in srgb, #1a1a2e, white 5%);
} /* dp 1  */
.surface-2 {
  background: color-mix(in srgb, #1a1a2e, white 7%);
} /* dp 3  */
.surface-3 {
  background: color-mix(in srgb, #1a1a2e, white 8%);
} /* dp 6  */
.surface-4 {
  background: color-mix(in srgb, #1a1a2e, white 9%);
} /* dp 8  */
.surface-5 {
  background: color-mix(in srgb, #1a1a2e, white 11%);
} /* dp 12 */
```

### Dark Mode Typography

- **Font Weight**: Consider slightly increasing font weight (or using `font-smoothing: antialiased`) in dark mode. Light text on dark backgrounds can appear thinner than the same weight on light backgrounds.
- **Line Height**: Maintain the same line height. No changes needed.
- **Letter Spacing**: Very thin fonts may benefit from slightly increased letter spacing in dark mode.

```css
@media (prefers-color-scheme: dark) {
  body {
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }
}
```

### Images and Illustrations in Dark Mode

Images need consideration in dark mode:

- **Photos**: Generally fine as-is. Optionally reduce brightness slightly.
- **Screenshots with white backgrounds**: Can be jarring. Add a subtle border or rounded corners with a dark surround.
- **SVG illustrations**: Swap fill colors using CSS custom properties or provide alternate versions.
- **Logos**: Provide light and dark variants.

```tsx
// Conditional image rendering
function Logo({ theme }) {
  return (
    <img
      src={theme === 'dark' ? '/logo-light.svg' : '/logo-dark.svg'}
      alt="Logo"
    />
  );
}

// CSS approach for SVGs
// .icon { fill: var(--color-text-primary); }
```

### Smooth Theme Transitions

Prevent the jarring instant switch with a CSS transition:

```css
/* Apply to all themed properties */
html.theme-transition,
html.theme-transition *,
html.theme-transition *::before,
html.theme-transition *::after {
  transition:
    background-color 0.3s ease,
    color 0.3s ease,
    border-color 0.3s ease,
    box-shadow 0.3s ease !important;
}
```

Apply the class during theme change and remove it after the transition:

```typescript
function toggleTheme() {
  document.documentElement.classList.add('theme-transition');
  // ... change theme
  setTimeout(() => {
    document.documentElement.classList.remove('theme-transition');
  }, 300);
}
```

### Flash of Incorrect Theme (FOIT)

The dreaded white flash when loading a dark-themed page happens because the HTML renders before JavaScript sets the theme. Solutions:

1. **Blocking script in `<head>`** — `next-themes` injects a script that reads localStorage and sets the theme attribute before paint.
2. **`suppressHydrationWarning`** — Required on `<html>` because the server-rendered theme may differ from the client-resolved theme.
3. **CSS `color-scheme`** — Set `color-scheme: dark` in CSS to hint the browser about scrollbars and form controls.

---

## Practical Examples

### Complete Theme Toggle Component (Next.js + Tailwind)

```tsx
'use client';

import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { FiSun, FiMoon } from 'react-icons/fi';

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="w-9 h-9" />; // Placeholder to prevent layout shift
  }

  return (
    <button
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
      className="p-2 rounded-lg bg-gray-200 dark:bg-gray-700
                 hover:bg-gray-300 dark:hover:bg-gray-600
                 transition-colors duration-200"
      aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
    >
      {resolvedTheme === 'dark' ? (
        <FiSun className="w-5 h-5 text-yellow-400" />
      ) : (
        <FiMoon className="w-5 h-5 text-gray-700" />
      )}
    </button>
  );
}
```

### Design Token System with Tailwind

```typescript
// tailwind.config.ts
import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        surface: {
          primary: 'var(--color-bg-primary)',
          secondary: 'var(--color-bg-secondary)',
          elevated: 'var(--color-bg-elevated)',
        },
        content: {
          primary: 'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
        },
        accent: {
          DEFAULT: 'var(--color-accent)',
          hover: 'var(--color-accent-hover)',
        },
      },
    },
  },
};

export default config;
```

### Elevation Card in Dark Mode

```
Light Mode Card:                Dark Mode Card:
+---------------------------+   +---------------------------+
|                           |   |                           |
|  Card content here        |   |  Card content here        |
|                           |   |                           |
+---------------------------+   +---------------------------+
  Shadow below (darker)          Lighter surface (no shadow)
  bg: #FFFFFF                    bg: #222244
  shadow: 0 4px 12px            border: 1px solid #2D2D5E
         rgba(0,0,0,0.1)
```

---

## Common Interview Questions

### 1. How would you implement dark mode in a Next.js application?

Use `next-themes` with Tailwind's class-based dark mode. Wrap the application in a `ThemeProvider` with `attribute="class"` so it adds/removes the `dark` class on `<html>`. Use `suppressHydrationWarning` on the `<html>` element to prevent hydration mismatches. In components, use Tailwind's `dark:` prefix for conditional styles. For the toggle, use `useTheme()` hook but gate rendering behind a `mounted` state to avoid SSR mismatches.

### 2. What is the "flash of incorrect theme" and how do you prevent it?

FOIT occurs when the page renders with the wrong theme before JavaScript hydrates and applies the correct one. It happens because the server does not know the user's preference. `next-themes` prevents this by injecting a blocking `<script>` in `<head>` that reads localStorage and sets the `data-theme` or `class` attribute before the first paint. Additionally, setting `color-scheme: dark` in CSS ensures browser-native elements (scrollbars, form controls) match immediately.

### 3. Why should you not just invert colors for dark mode?

Inversion creates several problems: (a) pure white text on pure black causes halation — a glow effect that reduces readability, (b) saturated colors vibrate against dark backgrounds, (c) images and media become inverted or jarring, (d) semantic meaning of colors can break (red for errors becomes cyan). Instead, use a carefully designed dark palette with reduced contrast (off-white on dark gray), desaturated accents, and a surface elevation system.

### 4. How does elevation work differently in dark mode vs light mode?

In light mode, elevation is conveyed through shadows — higher elements cast larger, more diffuse shadows. In dark mode, shadows are less visible against dark backgrounds, so elevation is conveyed through surface lightness. Higher surfaces are lighter (more white overlay on the base color). Material Design recommends specific overlay percentages per elevation level (5% for dp1 up to 16% for dp24).

### 5. How would you handle images in dark mode?

Several strategies: (a) reduce brightness/increase contrast slightly with CSS filters (`filter: brightness(0.9) contrast(1.1)`), (b) provide alternate image variants for logos and illustrations, (c) add dark borders around screenshots with white backgrounds, (d) use SVGs with CSS custom properties for fill colors so they adapt automatically, (e) use `<picture>` with `prefers-color-scheme` media queries for different sources.

### 6. What are CSS custom properties and why are they ideal for theming?

CSS custom properties (variables) are inherited, dynamic values defined with `--name` syntax and accessed via `var(--name)`. They are ideal for theming because: (a) they cascade and inherit through the DOM, (b) they can be reassigned at any selector level (`:root` for light, `[data-theme="dark"]` for dark), (c) they update in real-time without JavaScript re-rendering, (d) they work with any CSS property, not just colors. Unlike Sass variables which compile to static values, CSS variables are live in the browser.

### 7. How do you ensure accessibility across both themes?

Check WCAG contrast ratios (minimum 4.5:1 for normal text, 3:1 for large text) in **both** themes independently. Use tools like the WebAIM contrast checker or browser DevTools. Ensure focus indicators are visible in both themes. Test with screen readers in both modes. Verify that color is not the only means of conveying information (use icons, labels, patterns as well). Run automated audits (axe, Lighthouse) in both themes.

---

## Applying to Your Portfolio

### Theme Token Architecture

Define a comprehensive token system in your `globals.css` that covers all UI elements:

```css
:root {
  --portfolio-bg: #f5f5f5;
  --portfolio-surface: #ffffff;
  --portfolio-text: #1a1a2e;
  --portfolio-text-muted: #6b7280;
  --portfolio-accent: #6c63ff;
  --portfolio-border: #e5e7eb;
}

.dark {
  --portfolio-bg: #0f0f23;
  --portfolio-surface: #1a1a2e;
  --portfolio-text: #e0e0e0;
  --portfolio-text-muted: #9ca3af;
  --portfolio-accent: #8b83ff;
  --portfolio-border: #2d2d5e;
}
```

### AnimatedBackground Adaptation

Your animated background should respond to theme changes. Adjust particle colors, gradient stops, and opacity based on the current theme. In dark mode, use subtle light particles on dark backgrounds. In light mode, use subtle dark particles on light backgrounds.

### Card Glass Effect per Theme

Your glass card component can use different glass properties:

```tsx
<div
  className="
  bg-white/70 dark:bg-gray-900/50
  backdrop-blur-md
  border border-gray-200/50 dark:border-gray-700/30
  shadow-lg dark:shadow-none
"
>
  {/* Card content */}
</div>
```

### Portfolio-Specific Recommendations

1. **Theme toggle placement** — Include in the navbar alongside the language selector. Use an icon toggle (sun/moon) with a smooth rotation animation using Framer Motion.
2. **Experience timeline** — In dark mode, use lighter line colors and subtle glow effects for timeline markers instead of shadows.
3. **Skills section** — Skill tags can use slightly different background opacities per theme.
4. **Transition animation** — Add a brief (200-300ms) transition on theme switch using the global transition class approach described above.
5. **Custom cursor** — Adjust cursor color/blend mode per theme so it remains visible on both light and dark backgrounds.

---

## Quick Reference

```
THEME ARCHITECTURE CHECKLIST
=============================

[ ] Use semantic token names (bg-primary, not white)
[ ] Define tokens in CSS custom properties
[ ] Map tokens to values per theme
[ ] Components consume only tokens, never raw colors

DARK MODE PRINCIPLES
=====================
- Off-white text (#E0E0E0), not pure white (#FFFFFF)
- Dark gray backgrounds (#1A1A2E), not pure black (#000000)
- Lighter surfaces = higher elevation
- Desaturate accent colors slightly
- Verify WCAG contrast in both themes
- Use antialiased font smoothing

TAILWIND DARK MODE SETUP
=========================
tailwind.config.ts:  darkMode: 'class'
ThemeProvider:       attribute="class"
Components:          dark: prefix on utilities
HTML:                suppressHydrationWarning

COMMON MISTAKES
================
x  Inverting all colors
x  Pure white text on pure black
x  Forgetting to test contrast in dark theme
x  No FOIT prevention (white flash)
x  Hardcoding colors instead of using tokens
x  Ignoring images and illustrations
x  Same shadow values in both themes
x  Not providing a system preference option
```
