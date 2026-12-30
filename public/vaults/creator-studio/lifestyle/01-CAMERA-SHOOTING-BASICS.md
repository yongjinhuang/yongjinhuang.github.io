# Camera & Shooting Basics

A comprehensive guide for software engineers learning video production from scratch. This
document covers how cameras work, the exposure triangle, composition, lighting, and
practical shooting techniques you will use every day.

---

## Table of Contents

1. [How a Digital Camera Works](#1-how-a-digital-camera-works)
2. [The Exposure Triangle](#2-the-exposure-triangle)
3. [Focus and Depth of Field](#3-focus-and-depth-of-field)
4. [White Balance and Color Temperature](#4-white-balance-and-color-temperature)
5. [Composition Rules](#5-composition-rules)
6. [Camera Movement](#6-camera-movement)
7. [Lighting Fundamentals](#7-lighting-fundamentals)
8. [Resolution, Frame Rate, and Codec Settings](#8-resolution-frame-rate-and-codec-settings)
9. [Shooting with a Smartphone](#9-shooting-with-a-smartphone)
10. [Common Mistakes and How to Fix Them](#10-common-mistakes-and-how-to-fix-them)

---

## 1. How a Digital Camera Works

### 1.1 The Light Path

```html preview title="1 The Light Path"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 The Light Path</title>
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
      --motion-total: 3920ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Creator Studio</p>
    <h1>1 The Light Path</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-camera-shooting-basics-0-0-title 01-camera-shooting-basics-0-0-desc">
        <title id="01-camera-shooting-basics-0-0-title">1 The Light Path</title>
        <desc id="01-camera-shooting-basics-0-0-desc">Steps diagram for 1.1 The Light Path illustrating relationships across Scene (Light Rays), Lens + Aperture (Iris controls light amount &amp; DOF), Shutter (Mechanical or Electronic exposure time), Image Sensor (CMOS / CCD) a</desc>
        <defs>
          <pattern id="01-camera-shooting-basics-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-camera-shooting-basics-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-camera-shooting-basics-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-camera-shooting-basics-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-camera-shooting-basics-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-camera-shooting-basics-0-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="240" y="188" width="160" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="400" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="4" data-index="4" data-focal="true" x="560" y="188" width="160" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="560" y1="188" x2="720" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="560" y1="236" x2="720" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="720" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="6" data-index="6" x="880" y="188" width="160" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="7" data-index="7" x="1040" y="188" width="160" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Scene (Light Rays)">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="160" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="160" y1="128" x2="160" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="160" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="160" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="148" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="160" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scene (Light Rays)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Lens + Aperture">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="320" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="320" y1="128" x2="320" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="320" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="320" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="308" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="320" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Lens + Aperture</text>
          <text class="dd-txt-muted" x="320" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Iris controls light</text>
          <text class="dd-txt-muted" x="320" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">amount &amp; DOF)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Shutter">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="480" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="480" y1="128" x2="480" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="480" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="480" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="468" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="480" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shutter</text>
          <text class="dd-txt-muted" x="480" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Mechanical or</text>
          <text class="dd-txt-muted" x="480" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Electronic exposure tim…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Image Sensor">
          <text class="dd-txt-accent" data-role="number" data-step="4" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="4" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Image Sensor</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(CMOS / CCD)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: ADC">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="800" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="800" y1="128" x2="800" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="800" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="800" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="788" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="800" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ADC</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Image Processor">
          <text class="dd-txt-muted" data-role="number" data-step="6" x="960" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">06</text>
          <line class="dd-line-muted" x1="960" y1="128" x2="960" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="960" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="6" cx="960" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="948" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878" /></svg>
          <text class="dd-txt-ink" x="960" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Image Processor</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Video / Photo File">
          <text class="dd-txt-muted" data-role="number" data-step="7" x="1120" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">07</text>
          <line class="dd-line-muted" x1="1120" y1="128" x2="1120" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1120" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="7" cx="1120" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1108" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 17h-8l-3.5 -5h-6.5" /><path d="M21 7h-8l-3.495 5" /><path d="M18 10l3 -3l-3 -3" /><path d="M18 20l3 -3l-3 -3" /></svg>
          <text class="dd-txt-ink" x="1120" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Video / Photo File</text>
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
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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

Light from the scene passes through the **lens**, which focuses it. The **aperture** (a
variable opening in the lens) controls how much light enters. The **shutter** controls how
long the sensor is exposed. The **image sensor** converts photons to electrical signals,
which are then digitized and processed into an image or video frame.

### 1.2 Sensor Size Matters

Sensor size directly affects image quality, depth of field, and low-light performance.

```
┌─────────────────────────────────────────┐
│                                         │
│          Full Frame (36×24mm)           │
│    ┌───────────────────────────┐        │
│    │                           │        │
│    │     APS-C (23×15mm)       │        │
│    │   ┌───────────────┐       │        │
│    │   │               │       │        │
│    │   │  M4/3 (17×13) │       │        │
│    │   │  ┌────────┐   │       │        │
│    │   │  │1" Sensor│   │       │        │
│    │   │  │(13×8.8) │   │       │        │
│    │   │  │ ┌────┐  │   │       │        │
│    │   │  │ │Phone│  │   │       │        │
│    │   │  │ │1/1.7│  │   │       │        │
│    │   │  │ └────┘  │   │       │        │
│    │   │  └────────┘   │       │        │
│    │   └───────────────┘       │        │
│    └───────────────────────────┘        │
└─────────────────────────────────────────┘
```

| Sensor Size     | Typical Use                        | Low Light | Depth of Field        |
| --------------- | ---------------------------------- | --------- | --------------------- |
| Full Frame      | Professional photo/video           | Excellent | Very shallow possible |
| APS-C           | Enthusiast/prosumer cameras        | Very good | Shallow possible      |
| Micro 4/3       | Mirrorless cameras (Panasonic, OM) | Good      | Moderate              |
| 1-inch          | Premium compacts, drones           | Decent    | Moderate              |
| 1/1.7" - 1/1.3" | Flagship phones (iPhone, Pixel)    | Decent    | Mostly deep           |

> **For beginners**: A modern flagship phone sensor (1/1.3" on iPhone Pro) is more than
> enough. You will not need a dedicated camera until you want shallow depth of field or
> better low-light performance.

### 1.3 Lens Focal Length

Focal length determines how "zoomed in" your image appears and affects perspective.

```
                Wide Angle              Normal             Telephoto
                (16-35mm)             (35-70mm)            (70-200mm)

            ┌───────────────┐     ┌───────────┐       ┌────────┐
            │               │     │           │       │        │
            │   Wide view   │     │  Natural  │       │ Narrow │
            │   Distortion  │     │  Perspec- │       │  view  │
            │   at edges    │     │   tive    │       │ Compre-│
            │               │     │           │       │ ssion  │
            └───────────────┘     └───────────┘       └────────┘

            Best for:              Best for:           Best for:
            - Landscapes           - Vlogs             - Portraits
            - Room tours           - Street            - Product shots
            - Establishing         - Documentary       - Cinematic
              shots                                      compression
```

| Focal Length | Field of View | Common Use in Video             |
| ------------ | ------------- | ------------------------------- |
| 16mm         | ~107°         | Establishing shots, action cams |
| 24mm         | ~84°          | Wide vlogs, environmental shots |
| 35mm         | ~63°          | Standard vlog, documentary      |
| 50mm         | ~47°          | Interviews, talking head        |
| 85mm         | ~28°          | Portrait close-ups, beauty      |
| 100-200mm    | ~12-24°       | Product shots, event coverage   |

## 2. The Exposure Triangle

The three settings that control how bright your image is. Changing one requires
compensating with the others.

```html preview title="The Exposure Triangle"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Exposure Triangle</title>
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
    <p class="eyebrow">Architecture · Creator Studio</p>
    <h1>The Exposure Triangle</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 652" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-camera-shooting-basics-1-1-title 01-camera-shooting-basics-1-1-desc">
        <title id="01-camera-shooting-basics-1-1-title">The Exposure Triangle</title>
        <desc id="01-camera-shooting-basics-1-1-desc">Architecture diagram for 2. The Exposure Triangle illustrating relationships across APERTURE (f-stop) Controls light amount + depth of field, SHUTTER SPEED Controls motion blur + exposure time, ISO Controls sensor sensit</desc>
        <defs>
          <pattern id="01-camera-shooting-basics-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-camera-shooting-basics-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-camera-shooting-basics-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-camera-shooting-basics-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-camera-shooting-basics-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-camera-shooting-basics-1-1-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="348" y="48" width="248" height="536" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="360" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="426" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">THE EXPOSURE TRIANGLE…</text>
        <path class="dd-line-accent" d="M 438,160 V 188 Q 438,196 446,196 H 462 Q 470,196 470,204 V 280" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-camera-shooting-basics-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 474,364 V 392 Q 474,400 466,400 H 449 Q 441,400 441,408 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-camera-shooting-basics-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 506,160 V 204 Q 506,212 514,212 H 608 Q 616,212 616,220 V 408 Q 616,416 608,416 H 511 Q 503,416 503,424 V 484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-camera-shooting-basics-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 438,160 V 188 Q 438,196 446,196 H 462 Q 470,196 470,204 V 280"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: APERTURE (f-stop)">
          <rect class="dd-mask" x="364" y="76" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="76" width="216" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="472" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">APERTURE (f-stop)</text>
          <text class="dd-txt-muted" x="472" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Controls light amount + depth of</text>
          <text class="dd-txt-muted" x="472" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">field</text>
          <text class="dd-wm-accent" x="572" y="154" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: SHUTTER SPEED">
          <rect class="dd-mask" x="364" y="280" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="280" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="286" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="386" y="295" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="470" y="319" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SHUTTER SPEED</text>
          <text class="dd-txt-muted" x="470" y="337" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Controls motion blur + exposure</text>
          <text class="dd-txt-muted" x="470" y="350" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">time</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: ISO">
          <rect class="dd-mask" x="372" y="484" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="484" width="200" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="490" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="499" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="523" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ISO</text>
          <text class="dd-txt-muted" x="472" y="541" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Controls sensor sensitivity +</text>
          <text class="dd-txt-muted" x="472" y="554" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">digital noise</text>
        </g>
        <line class="dd-rule" x1="40" y1="600" x2="920" y2="600" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="616" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="628" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="636" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="628" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="636" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### 2.1 Aperture (f-stop)

The aperture is the opening in the lens that lets light in. It is measured in f-stops.

**Counter-intuitive**: Smaller f-number = larger opening = more light.

```
    f/1.4         f/2.8          f/5.6          f/11          f/22
   ┌─────┐      ┌─────┐       ┌─────┐       ┌─────┐      ┌─────┐
   │     │      │     │       │     │       │     │      │     │
   │ (●) │      │ (◉) │       │ (⊙) │       │ (·) │      │ (.) │
   │     │      │     │       │     │       │     │      │     │
   └─────┘      └─────┘       └─────┘       └─────┘      └─────┘
   Most light   More light    Moderate      Less light   Least light
   Shallowest   Shallow DOF   Medium DOF    Deep DOF     Deepest DOF
   DOF
```

| f-stop      | Light    | Depth of Field                   | Best For                  |
| ----------- | -------- | -------------------------------- | ------------------------- |
| f/1.4 - f/2 | Maximum  | Very shallow (blurry background) | Low light, cinematic look |
| f/2.8 - f/4 | Good     | Shallow                          | Interviews, portraits     |
| f/5.6 - f/8 | Moderate | Medium                           | General video, vlogs      |
| f/11 - f/16 | Low      | Deep (everything sharp)          | Landscapes, architecture  |
| f/22        | Minimum  | Maximum                          | Rarely used (diffraction) |

### 2.2 Shutter Speed

How long the sensor is exposed to light per frame. In video, this is related to your
frame rate by the **180-degree shutter rule**.

**The 180-Degree Rule**: Set shutter speed to **double your frame rate** for natural-looking
motion blur.

| Frame Rate | Ideal Shutter Speed | Result                         |
| ---------- | ------------------- | ------------------------------ |
| 24 fps     | 1/48 (use 1/50)     | Cinematic, natural motion blur |
| 30 fps     | 1/60                | Standard, slightly crisper     |
| 60 fps     | 1/120               | Smooth, for slow-motion        |
| 120 fps    | 1/240               | Very smooth slow-motion        |

```
Slow shutter (1/30):      Fast shutter (1/500):      180° rule (1/50 @ 24fps):
┌──────────┐               ┌──────────┐               ┌──────────┐
│  ~~~~~~  │               │   ──►    │               │  ~~~►    │
│  Motion  │               │  Frozen  │               │ Natural  │
│  Blur    │               │  Sharp   │               │ Cinematic│
└──────────┘               └──────────┘               └──────────┘
Dreamy/blurry              Too crisp for video         Just right
```

> **ND Filters**: When shooting outside, the sun may be too bright for a wide aperture +
> slow shutter speed. An ND (Neutral Density) filter is like sunglasses for your camera —
> it reduces light without affecting color. This lets you maintain the 180-degree rule.

### 2.3 ISO (Sensitivity)

ISO controls how much the sensor amplifies the light signal. Higher ISO = brighter image
but more noise (grain).

| ISO       | Use Case                             | Noise Level      |
| --------- | ------------------------------------ | ---------------- |
| 100-400   | Bright daylight, studio lighting     | Clean            |
| 400-1600  | Overcast, indoors with good lighting | Slight grain     |
| 1600-6400 | Dim indoors, evening                 | Noticeable grain |
| 6400+     | Very low light, night                | Heavy grain      |

**Rule of thumb**: Keep ISO as low as possible. Increase aperture or add light before
raising ISO.

### 2.4 Putting It All Together

**Scenario: Indoor talking head video**

```
Step 1: Set frame rate        → 24 fps (cinematic) or 30 fps (YouTube standard)
Step 2: Set shutter speed     → 1/50 (for 24fps) or 1/60 (for 30fps)
Step 3: Set aperture          → f/2.8 (nice background blur for interviews)
Step 4: Check exposure        → If too dark, raise ISO gradually
Step 5: If still too dark     → Add a light source (LED panel, window)
```

## 3. Focus and Depth of Field

### 3.1 What Is Depth of Field?

Depth of Field (DOF) is the range of distance in your scene that appears acceptably sharp.

```
Shallow DOF (f/1.8):                Deep DOF (f/11):

     Blurry   │ SHARP │  Blurry         SHARP │ SHARP │ SHARP
   background │Subject│foreground    background│Subject│foreground
   ░░░░░░░░░░ │███████│ ░░░░░░░     ██████████│███████│██████████
```

Three factors control DOF:

| Factor              | Shallower DOF | Deeper DOF      |
| ------------------- | ------------- | --------------- |
| Aperture            | Wider (f/1.4) | Narrower (f/11) |
| Distance to subject | Closer        | Farther         |
| Focal length        | Longer (85mm) | Shorter (16mm)  |

### 3.2 Autofocus Modes for Video

| Mode                 | How It Works             | Best For                         |
| -------------------- | ------------------------ | -------------------------------- |
| Continuous AF (AF-C) | Constantly adjusts focus | Moving subjects, vlogs           |
| Single AF (AF-S)     | Locks focus once         | Static interviews                |
| Face/Eye AF          | Tracks faces/eyes        | Talking head, vlogs              |
| Manual Focus         | You control focus ring   | Cinematic pulls, precise control |

> **For vlogging**: Always use **Face/Eye AF** with continuous tracking. Modern cameras
> (Sony, Canon, Fuji) have excellent face tracking that rarely misses.

### 3.3 Focus Pull (Rack Focus)

A deliberate shift of focus from one subject to another within a shot. This is a
powerful storytelling technique.

```
Frame 1: Focus on foreground          Frame 2: Focus shifts to background

  ████████    ░░░░░░░░                 ░░░░░░░░    ████████
  ██ Cup ██   ░Person░                 ░░ Cup ░░   █Person█
  ████████    ░░░░░░░░                 ░░░░░░░░    ████████
  (sharp)     (blurry)                 (blurry)    (sharp)
```

## 4. White Balance and Color Temperature

### 4.1 What Is Color Temperature?

Light has color. Our eyes adapt automatically, but cameras need to be told what "white"
looks like under different lighting conditions.

Color temperature is measured in **Kelvin (K)**.

```
    1,000K      2,700K      4,000K      5,500K      6,500K      10,000K
      │           │           │           │           │            │
      ▼           ▼           ▼           ▼           ▼            ▼
   Candle    Warm bulb    Fluorescent  Daylight   Overcast     Blue sky
   ██████    ██████████   ████████████ █████████  █████████    ████████
   Very      Warm         Neutral      Natural    Cool         Very
   warm      orange       white        white      blue         blue
   (orange)
```

### 4.2 White Balance Settings

| Setting     | Kelvin  | When to Use                      |
| ----------- | ------- | -------------------------------- |
| Tungsten    | ~3,200K | Indoor warm bulbs                |
| Fluorescent | ~4,000K | Office lighting                  |
| Daylight    | ~5,500K | Outdoor sun                      |
| Cloudy      | ~6,500K | Overcast skies                   |
| Shade       | ~7,500K | Open shade outdoors              |
| Auto (AWB)  | Varies  | When lighting changes frequently |
| Custom      | You set | Mixed lighting, precise control  |

> **For video**: Set white balance **manually** or use a preset. Auto white balance can
> shift mid-shot, creating color inconsistency. If shooting in a controlled environment,
> use a grey card to set custom white balance.

## 5. Composition Rules

### 5.1 Rule of Thirds

Divide your frame into a 3x3 grid. Place important elements along the lines or at
their intersections.

```
┌──────────┬──────────┬──────────┐
│          │          │          │
│          │    ●     │          │   ● = subject's eye
│          │  Subject │          │     placed at upper-right
├──────────┼──────────┼──────────┤     intersection
│          │          │          │
│          │          │          │
│          │          │          │
├──────────┼──────────┼──────────┤
│          │          │          │
│          │          │          │
│          │          │          │
└──────────┴──────────┴──────────┘
```

### 5.2 Headroom and Lead Room

```
   ✗ Too much headroom       ✓ Good headroom          ✗ No headroom
┌───────────────────┐   ┌───────────────────┐   ┌───────────────────┐
│                   │   │                   │   │ ┌───────────────┐ │
│                   │   │    ┌─────────┐    │   │ │               │ │
│                   │   │    │         │    │   │ │   ┌─────┐     │ │
│    ┌─────────┐    │   │    │  Face   │    │   │ │   │Face │     │ │
│    │         │    │   │    │         │    │   │ │   │     │     │ │
│    │  Face   │    │   │    └─────────┘    │   │ │   └─────┘     │ │
│    │         │    │   │    │ Shoulders│    │   │ └───────────────┘ │
│    └─────────┘    │   │    └─────────┘    │   │                   │
└───────────────────┘   └───────────────────┘   └───────────────────┘

   ✗ No lead room            ✓ Good lead room
┌───────────────────┐   ┌───────────────────┐
│                   │   │                   │
│           ──►     │   │    ──►            │
│         Person    │   │  Person           │
│                   │   │                   │
└───────────────────┘   └───────────────────┘
(looking into frame edge) (space in direction of gaze)
```

### 5.3 Shot Types

| Shot Type               | Framing                 | Emotion/Use             |
| ----------------------- | ----------------------- | ----------------------- |
| Extreme Wide Shot (EWS) | Entire environment      | Establishing location   |
| Wide Shot (WS)          | Full body + environment | Context, walking shots  |
| Medium Shot (MS)        | Waist up                | Conversation, tutorials |
| Medium Close-Up (MCU)   | Chest up                | Standard talking head   |
| Close-Up (CU)           | Face only               | Emotion, emphasis       |
| Extreme Close-Up (ECU)  | Eyes or detail          | Dramatic tension        |
| Over-the-Shoulder (OTS) | Behind one person       | Interviews, dialogue    |

```
   EWS              WS              MS             MCU             CU
┌─────────┐   ┌─────────┐   ┌─────────┐   ┌─────────┐   ┌─────────┐
│ ▄ ▄     │   │         │   │ ┌─────┐ │   │ ┌─────┐ │   │ ┌─────┐ │
│ █ █ ▄▄  │   │  ┌───┐  │   │ │     │ │   │ │     │ │   │ │ o o │ │
│ ▀ ▀ ██  │   │  │   │  │   │ │     │ │   │ │     │ │   │ │  ▽  │ │
│ tiny    │   │  │   │  │   │ │     │ │   │ └─────┘ │   │ │ --- │ │
│ figures │   │  └───┘  │   │ └─────┘ │   │         │   │ └─────┘ │
└─────────┘   └─────────┘   └─────────┘   └─────────┘   └─────────┘
```

### 5.4 The 180-Degree Rule (Spatial Continuity)

When filming two people talking, keep the camera on one side of an imaginary line
between them. Crossing this line disorients the viewer.

```
                    ─ ─ ─ ─ The Line ─ ─ ─ ─

    Person A ●                              ● Person B
              \                            /
               \    Camera positions      /
                \   that maintain        /
                 \  spatial continuity  /
                  \                   /
                   📷    📷    📷
               OK zone (same side)

                   ─ ─ ─ ─ ─ ─ ─ ─ ─

               📷  ← Crossing the line = confusing jump
```

## 6. Camera Movement

### 6.1 Types of Movement

| Movement | Description               | Feeling/Use                                 |
| -------- | ------------------------- | ------------------------------------------- |
| Static   | Tripod, no movement       | Stable, professional, interviews            |
| Pan      | Horizontal rotation       | Reveal, follow action                       |
| Tilt     | Vertical rotation         | Reveal height, dramatic                     |
| Dolly    | Camera moves forward/back | Intimacy, revelation                        |
| Truck    | Camera moves left/right   | Follow alongside subject                    |
| Pedestal | Camera moves up/down      | Dramatic reveal                             |
| Handheld | Camera in hand            | Energy, urgency, documentary feel           |
| Gimbal   | Stabilized handheld       | Smooth movement, professional walk-and-talk |

### 6.2 Motivation for Movement

Every camera movement should have a **reason**:

- **Following a subject** — Pan/truck to keep them in frame
- **Revealing information** — Pan to show something new
- **Creating energy** — Handheld for excitement
- **Building tension** — Slow dolly in for dramatic moments
- **Establishing space** — Wide pan to show environment

> **Beginner mistake**: Moving the camera just because you can. If you do not have a
> reason for the movement, keep it static on a tripod.

### 6.3 Gimbal vs Tripod vs Handheld

| Method   | Stability | Energy                   | Best For              | Cost     |
| -------- | --------- | ------------------------ | --------------------- | -------- |
| Tripod   | Maximum   | Low (stable, calm)       | Interviews, tutorials | $20-200  |
| Gimbal   | High      | Medium (smooth, dynamic) | Walking vlogs, B-roll | $100-500 |
| Handheld | Low       | High (raw, energetic)    | Documentary, action   | Free     |
| Monopod  | Medium    | Medium                   | Events, quick setup   | $30-100  |

## 7. Lighting Fundamentals

### 7.1 Why Lighting Matters More Than Camera

A $500 camera with great lighting will always look better than a $5,000 camera with
bad lighting. Light is the single most impactful thing you can control.

### 7.2 Three-Point Lighting

The classic setup used in interviews, tutorials, and talking head videos.

```html preview title="2 Three-Point Lighting"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 Three-Point Lighting</title>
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
    <p class="eyebrow">Architecture · Creator Studio</p>
    <h1>2 Three-Point Lighting</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 504" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-camera-shooting-basics-2-2-title 01-camera-shooting-basics-2-2-desc">
        <title id="01-camera-shooting-basics-2-2-title">2 Three-Point Lighting</title>
        <desc id="01-camera-shooting-basics-2-2-desc">Architecture diagram for 7.2 Three-Point Lighting illustrating relationships across Back / Hair Light (Separates subject from background), Subject, Key Light (Main, brightest light — 45 deg to one side), Fill Light (Soft</desc>
        <defs>
          <pattern id="01-camera-shooting-basics-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-camera-shooting-basics-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-camera-shooting-basics-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-camera-shooting-basics-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-camera-shooting-basics-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-camera-shooting-basics-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 220,124 V 144 Q 220,152 228,152 H 437 Q 445,152 445,160 V 228" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-camera-shooting-basics-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 490,132 V 163 Q 490,168 485,168 H 485 Q 480,168 480,173 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-camera-shooting-basics-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 752,132 V 176 Q 752,184 744,184 H 523 Q 515,184 515,192 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-camera-shooting-basics-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 484,292 V 308 Q 484,312 480,312 H 480 Q 476,312 476,316 V 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-camera-shooting-basics-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 220,124 V 144 Q 220,152 228,152 H 437 Q 445,152 445,160 V 228"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Back / Hair Light, Key Light, Fill Light">
          <rect class="dd-mask" x="104" y="56" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="104" y="56" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="112" y="62" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="126" y="71" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="220" y="93" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Back / Hair Light</text>
          <text class="dd-txt-muted" x="220" y="111" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Separates subject from background)</text>
          <rect class="dd-mask" x="376" y="48" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="48" width="228" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="490" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Key Light</text>
          <text class="dd-txt-muted" x="490" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Main, brightest light — 45 deg to</text>
          <text class="dd-txt-muted" x="490" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">one side)</text>
          <rect class="dd-mask" x="644" y="48" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="644" y="48" width="216" height="84" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="652" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="670" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="752" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fill Light</text>
          <text class="dd-txt-muted" x="752" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Softer, dimmer — opposite side,</text>
          <text class="dd-txt-muted" x="752" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">reduces shadows)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Subject">
          <rect class="dd-mask" x="404" y="228" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="228" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="234" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="428" y="243" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="271" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Subject</text>
          <text class="dd-wm-accent" x="548" y="286" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Camera">
          <rect class="dd-mask" x="404" y="356" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="356" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="362" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="371" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="399" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Camera</text>
        </g>
        <line class="dd-rule" x1="40" y1="452" x2="920" y2="452" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="468" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="480" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="488" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-optional" x="155" y="480" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="175" y="488" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-focal" x="280" y="480" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="488" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

| Light      | Purpose                          | Intensity          | Position                        |
| ---------- | -------------------------------- | ------------------ | ------------------------------- |
| Key Light  | Main illumination                | Brightest (100%)   | 45° to one side, slightly above |
| Fill Light | Soften shadows from key          | Dimmer (50-75%)    | Opposite side of key            |
| Back Light | Separate subject from background | Variable (50-100%) | Behind subject, above           |

### 7.3 Natural Light Techniques

| Technique    | How                                     | When                           |
| ------------ | --------------------------------------- | ------------------------------ |
| Window light | Sit facing a large window               | Daytime, any weather           |
| Golden hour  | Shoot 1hr after sunrise / before sunset | Warm, flattering outdoor light |
| Blue hour    | 20-30min after sunset / before sunrise  | Moody, cinematic               |
| Overcast     | Clouds act as giant softbox             | Even, flattering, any time     |
| Open shade   | Stand in shade with open sky in front   | Avoid harsh shadows            |

> **Best free lighting**: Sit facing a large window. The window acts as a giant softbox.
> If one side of your face is too dark, place a white poster board on that side to
> bounce light back (this is your free fill light).

### 7.4 Hard Light vs Soft Light

```
Hard Light (direct, small source):      Soft Light (diffused, large source):

    💡                                      ┌─────────────┐
    │                                       │  Softbox /   │
    │                                       │  Window      │
    ▼                                       └──────┬──────┘
  ┌─────┐                                         │
  │Sharp│                                    ┌────▼────┐
  │Dark │                                    │ Gentle  │
  │Sha- │                                    │ Gradual │
  │dows │                                    │ Shadow  │
  └─────┘                                    └────────┘

Dramatic, contrasty                     Flattering, soft, forgiving
```

| Property | Hard Light                     | Soft Light                        |
| -------- | ------------------------------ | --------------------------------- |
| Source   | Small, direct (bare bulb, sun) | Large, diffused (softbox, window) |
| Shadows  | Sharp-edged, dark              | Soft-edged, gradual               |
| Mood     | Dramatic, intense              | Natural, flattering               |
| Best for | Dramatic scenes, product shots | Interviews, vlogs, beauty         |

## 8. Resolution, Frame Rate, and Codec Settings

### 8.1 Resolution

| Resolution | Pixels | Common Name     | Use                            |
| ---------- | ------ | --------------- | ------------------------------ |
| 1920×1080  | 2.1M   | Full HD (1080p) | Standard YouTube, good enough  |
| 2560×1440  | 3.7M   | QHD (1440p)     | Sweet spot for YouTube quality |
| 3840×2160  | 8.3M   | 4K (UHD)        | Future-proof, crop flexibility |
| 7680×4320  | 33.2M  | 8K              | Overkill for most creators     |

> **Recommendation**: Shoot in **4K**, deliver in **1080p or 1440p**. This gives you room
> to crop, stabilize, and reframe in post. YouTube also gives 4K uploads a higher
> quality bitrate even when viewed at 1080p.

### 8.2 Frame Rate

| Frame Rate | Feel                  | Best For                      |
| ---------- | --------------------- | ----------------------------- |
| 24 fps     | Cinematic, dreamy     | Films, narrative vlogs        |
| 25 fps     | PAL standard (Europe) | European broadcast            |
| 30 fps     | Smooth, standard      | YouTube, general content      |
| 60 fps     | Very smooth           | Gaming, sports, slow-mo (50%) |
| 120 fps    | Ultra smooth          | Dramatic slow-motion (20-25%) |
| 240 fps    | Extremely slow        | Extreme slow-motion           |

> **For YouTube**: Shoot main footage at **24 or 30 fps**. Shoot B-roll at **60 fps** so
> you can slow it down to 50% speed for smooth slow-motion.

### 8.3 Codec and Bitrate Basics

| Codec        | Quality   | File Size  | Editing Performance                   |
| ------------ | --------- | ---------- | ------------------------------------- |
| H.264        | Good      | Small      | Fast to edit, widely supported        |
| H.265 (HEVC) | Better    | Smaller    | Slower to edit, newer hardware needed |
| ProRes       | Excellent | Very large | Fastest editing, Mac-friendly         |
| ProRes LT    | Very good | Large      | Good balance for editing              |
| BRAW / R3D   | Maximum   | Huge       | Professional, needs powerful hardware |

> **Practical advice**: Shoot in **H.264 or H.265** unless you need maximum color grading
> flexibility. ProRes is great if you have the storage space. For YouTube delivery,
> H.264 at high bitrate is the standard.

### 8.4 YouTube Recommended Upload Settings

| Setting               | Recommended                 |
| --------------------- | --------------------------- |
| Container             | .mp4                        |
| Codec                 | H.264                       |
| Frame rate            | Match source (24/30/60)     |
| Resolution            | 3840×2160 (4K) or 1920×1080 |
| Bitrate (1080p 30fps) | 10-15 Mbps                  |
| Bitrate (4K 30fps)    | 35-68 Mbps                  |
| Audio codec           | AAC-LC                      |
| Audio bitrate         | 384 kbps (stereo)           |
| Audio sample rate     | 48 kHz                      |

## 9. Shooting with a Smartphone

### 9.1 Why Phones Are Enough

Modern flagship phones have:

- Multiple focal lengths (ultra-wide, wide, telephoto)
- Computational photography (HDR, noise reduction)
- 4K 60fps recording
- Optical image stabilization
- Cinematic mode (simulated depth of field)

Many professional YouTubers shoot entirely on phones.

### 9.2 Phone Camera Settings for Video

| Setting       | Recommendation                                                        |
| ------------- | --------------------------------------------------------------------- |
| Resolution    | 4K                                                                    |
| Frame rate    | 30fps (main), 60fps (B-roll)                                          |
| Exposure lock | Tap and hold to lock (prevents auto-adjust)                           |
| Grid overlay  | Enable (for composition)                                              |
| HDR video     | Disable for editing flexibility; enable for quick social posts        |
| Orientation   | Always landscape (horizontal) for YouTube; vertical for Shorts/TikTok |

### 9.3 Recommended Phone Apps

| App                    | Platform    | Key Feature                    | Price  |
| ---------------------- | ----------- | ------------------------------ | ------ |
| Filmic Pro             | iOS/Android | Manual controls, log profiles  | $15-30 |
| Blackmagic Camera      | iOS         | Free, Blackmagic color science | Free   |
| ProTake                | iOS         | Professional manual controls   | $5     |
| Open Camera            | Android     | Free, manual controls          | Free   |
| iPhone Camera (native) | iOS         | Cinematic mode, action mode    | Free   |

### 9.4 Phone Stabilization Tips

1. **Hold with two hands** and tuck elbows into body
2. **Walk heel-to-toe** (ninja walk) for smooth movement
3. **Use a gimbal** (DJI OM SE, ~$100) for walking shots
4. **Lean against walls** or surfaces for extra stability
5. **Use a tripod mount** ($10-20) for static shots

## 10. Common Mistakes and How to Fix Them

### 10.1 Exposure Mistakes

| Mistake               | Symptom                                   | Fix                                       |
| --------------------- | ----------------------------------------- | ----------------------------------------- |
| Overexposed           | Blown-out whites, no detail in highlights | Lower ISO, narrow aperture, add ND filter |
| Underexposed          | Dark, noisy shadows                       | Raise ISO, wider aperture, add light      |
| Auto exposure hunting | Brightness changes mid-shot               | Lock exposure manually                    |

### 10.2 Focus Mistakes

| Mistake         | Symptom                                | Fix                                            |
| --------------- | -------------------------------------- | ---------------------------------------------- |
| Missed focus    | Subject is blurry, background is sharp | Use face/eye AF, wider aperture = less margin  |
| Focus breathing | Image zooms slightly when refocusing   | Use a lens with minimal focus breathing        |
| AF hunting      | Camera searches back and forth         | Lock focus, switch to manual, improve contrast |

### 10.3 Composition Mistakes

| Mistake                     | Symptom              | Fix                                         |
| --------------------------- | -------------------- | ------------------------------------------- |
| Centering everything        | Boring, amateur look | Use rule of thirds                          |
| Too much headroom           | Subject looks tiny   | Frame tighter, lower tripod                 |
| Cluttered background        | Distracting elements | Simplify background, use wider aperture     |
| Dutch angle (unintentional) | Horizon is tilted    | Use grid lines, level your tripod           |
| Shooting up nostrils        | Unflattering angle   | Raise camera to eye level or slightly above |

### 10.4 Lighting Mistakes

| Mistake                       | Symptom                                      | Fix                              |
| ----------------------------- | -------------------------------------------- | -------------------------------- |
| Backlighting (accidental)     | Subject is a dark silhouette                 | Face subject toward light source |
| Mixed color temps             | Skin looks orange on one side, blue on other | Use same-temperature lights      |
| Overhead lighting only        | Harsh shadows under eyes and nose            | Add frontal fill light           |
| No separation from background | Subject blends into background               | Add back light or rim light      |

### 10.5 Audio Mistakes (Preview — Full Coverage in 02)

| Mistake                   | Symptom                  | Fix                                     |
| ------------------------- | ------------------------ | --------------------------------------- |
| Using built-in camera mic | Echoey, distant, noisy   | Use external microphone close to mouth  |
| Wind noise                | Rumbling, whooshing      | Use windscreen/deadcat, or film indoors |
| Room echo                 | Hollow, reverb sound     | Add soft furnishings, or use lapel mic  |
| Audio clipping            | Distorted, crunchy peaks | Lower recording levels, leave headroom  |

---

**Previous**: [00 - Framework](00-FRAMEWORK.md)
**Next**: [02 - Audio for Video](02-AUDIO-FOR-VIDEO.md)
