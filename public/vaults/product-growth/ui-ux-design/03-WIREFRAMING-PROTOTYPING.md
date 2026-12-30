# Wireframing & Prototyping

## Overview

Wireframing and prototyping are the processes of translating ideas into tangible, testable artifacts before investing in full development. They bridge the gap between abstract concepts (research findings, IA decisions) and the final built product. For developers, these skills are doubly valuable: you understand both the design intent and the implementation constraints, making you uniquely effective at creating prototypes that are realistic and buildable.

This guide covers the full fidelity spectrum from paper sketches to interactive prototypes, the tools of the trade, best practices for testing with wireframes, and developer-friendly workflows that leverage your coding skills as a prototyping superpower. Whether you are working with a design team or building your own portfolio, understanding wireframing and prototyping will make you faster, more deliberate, and less likely to build the wrong thing.

---

## Core Concepts

### The Fidelity Spectrum

Wireframes and prototypes exist on a spectrum from low to high fidelity. Each level serves a different purpose and is appropriate at different stages.

```
FIDELITY SPECTRUM

  LOW-FI            MID-FI             HI-FI
  (Sketch)          (Structured)       (Polished)
    |                  |                  |
    v                  v                  v
+----------+     +----------+      +----------+
| ________ |     | [Logo]   |      | [Logo]   |
| ________ |     |          |      | Beautiful |
| [  btn ] |     | Heading  |      | Hero w/   |
| ________ |     |          |      | gradient  |
|   ____   |     | [  CTA ] |      |          |
+----------+     +----------+      | [Get     |
                                   |  Started]|
                                   +----------+
  Paper/            Grayscale         Real colors,
  whiteboard        digital boxes     typography,
                    with labels       imagery

  WHEN:             WHEN:             WHEN:
  Early ideas       Layout            Stakeholder
  Brainstorming     decisions         approval
  Team alignment    User testing      Usability test
  Quick iteration   Dev handoff       Final review

  TIME:             TIME:             TIME:
  Minutes           Hours             Days
```

### Low-Fidelity Wireframes

Lo-fi wireframes are rough sketches that communicate layout and content priority without any visual design detail. They use boxes, lines, and labels.

**Characteristics:**

- Black and white (or pencil on paper)
- No real content -- placeholder text and boxes
- No typography, colors, or imagery decisions
- Focus entirely on layout and hierarchy
- Fast to create, easy to discard

**When to use lo-fi:**

- You are exploring multiple layout approaches
- You need to align with a team or stakeholder quickly
- You are working through a complex interaction before committing
- You want user feedback on structure, not aesthetics

**Paper prototyping:** The simplest form of lo-fi wireframing. Draw screens on paper, cut them out, and simulate interactions by swapping papers in front of a user. This is surprisingly effective for testing navigation and flow.

```
PAPER PROTOTYPE EXAMPLE: Portfolio Homepage

+------------------------------------------+
|  [Logo]            [Nav] [Nav] [Nav] [X]  |
|                                           |
|  ~~~~~~~~~~~~~~~~~~~~~~~~                 |
|  ~~~~~~~~~~~~~~~~~~~~~~~~                 |
|  ~~~~~~~~                                 |
|                                           |
|           [  Button  ]                    |
|                                           |
|  ---  ---  ---                            |
|  | |  | |  | |   <-- Project cards        |
|  | |  | |  | |                            |
|  ---  ---  ---                            |
|                                           |
|  ---  ---  ---                            |
|  | |  | |  | |                            |
|  | |  | |  | |                            |
|  ---  ---  ---                            |
|                                           |
|  [Footer links]        [Social icons]     |
+------------------------------------------+
```

### Mid-Fidelity Wireframes

Mid-fi wireframes add structure and specificity to lo-fi sketches. They are typically created digitally and include real (or realistic) labels, defined spacing, and clearer component boundaries.

**Characteristics:**

- Grayscale or minimal color (sometimes a single accent color)
- Real navigation labels and section headings
- Defined grid and spacing
- Placeholder images shown as gray boxes with dimensions
- Component boundaries are clear (cards, buttons, inputs)
- No final typography or colors

**When to use mid-fi:**

- Layout decisions are settling and you need to formalize them
- You are creating developer handoff documentation
- You are testing with users to validate layout and content priority
- You need to communicate with stakeholders who struggle with lo-fi abstraction

```
MID-FI WIREFRAME: Portfolio Homepage

+--------------------------------------------------+
|  YJ Huang     Home  Projects  About  Contact  EN |
+--------------------------------------------------+
|                                                    |
|  Yongjin Huang                                    |
|  Full-Stack Developer                              |
|                                                    |
|  I build performant web applications with          |
|  modern JavaScript and a focus on user             |
|  experience.                                       |
|                                                    |
|  [ View Projects ]    [ Contact Me ]               |
|                                                    |
+--------------------------------------------------+
|                                                    |
|  Featured Projects                                 |
|                                                    |
|  +----------------+  +----------------+            |
|  | [240x160 img]  |  | [240x160 img]  |           |
|  | Project Title  |  | Project Title  |            |
|  | React, Node.js |  | Next.js, TS    |            |
|  | Brief desc...  |  | Brief desc...  |            |
|  +----------------+  +----------------+            |
|                                                    |
|  +----------------+  +----------------+            |
|  | [240x160 img]  |  | [240x160 img]  |           |
|  | Project Title  |  | Project Title  |            |
|  | Python, AWS    |  | React Native   |            |
|  | Brief desc...  |  | Brief desc...  |            |
|  +----------------+  +----------------+            |
|                                                    |
+--------------------------------------------------+
|                                                    |
|  Skills & Technologies                             |
|                                                    |
|  [React] [TypeScript] [Node.js] [Next.js]         |
|  [PostgreSQL] [Docker] [AWS] [Tailwind]            |
|                                                    |
+--------------------------------------------------+
```

### High-Fidelity Wireframes

Hi-fi wireframes (often called mockups at this stage) include final visual design: real colors, typography, imagery, and pixel-accurate spacing.

**Characteristics:**

- Full color palette applied
- Final typography (font families, sizes, weights)
- Real or representative imagery
- Accurate spacing and sizing
- Interactive states defined (hover, active, disabled)
- Closely resembles the final product

**When to use hi-fi:**

- Visual design decisions need stakeholder approval
- You are conducting usability tests where aesthetics might influence behavior
- You are creating detailed developer handoff specifications
- You are building a design system or component library

### Interactive Prototypes

Interactive prototypes add behavior to static wireframes. Users can click, scroll, and navigate as if using a real product.

**Levels of interactivity:**

```html preview title="Interactive Prototypes"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Interactive Prototypes</title>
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
    <h1>Interactive Prototypes</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-wireframing-prototyping-0-0-title 03-wireframing-prototyping-0-0-desc">
        <title id="03-wireframing-prototyping-0-0-title">Interactive Prototypes</title>
        <desc id="03-wireframing-prototyping-0-0-desc">Steps diagram for Interactive Prototypes illustrating relationships across 1. Static Mockup - Images only, no clicking - Presentation only - Figma export / PDF / Screenshot, 2. Clickable Prototype - Linked screens &amp; clic</desc>
        <defs>
          <pattern id="03-wireframing-prototyping-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-wireframing-prototyping-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-wireframing-prototyping-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-wireframing-prototyping-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-wireframing-prototyping-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-wireframing-prototyping-0-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="2" data-index="2" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Static Mockup">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Static Mockup</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Images only, no clicking · -</text>
          <text class="dd-txt-muted" x="416" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Presentation only · - Figma export…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Clickable Prototype">
          <text class="dd-txt-accent" data-role="number" data-step="2" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="2" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Clickable Prototype</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Linked screens &amp; click hotspots ·</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Simulated flow, fixed paths…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Functional Prototype">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Functional Prototype</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Real data, real logic, coded</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">behavior · - Dynamic state · - Nex…</text>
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

### Digital Wireframing Tools

| Tool        | Fidelity | Collaboration | Learning Curve | Best For                |
| ----------- | -------- | ------------- | -------------- | ----------------------- |
| Paper       | Lo-fi    | In-person     | None           | Initial brainstorming   |
| Balsamiq    | Lo-fi    | Moderate      | Low            | Quick wireframes        |
| Whimsical   | Lo-fi    | High          | Low            | Flowcharts + wireframes |
| Figma       | All      | Excellent     | Medium         | Full design workflow    |
| Sketch      | Mid-Hi   | Moderate      | Medium         | Mac-only design         |
| Adobe XD    | Mid-Hi   | Moderate      | Medium         | Adobe ecosystem         |
| Framer      | Hi-fi    | High          | High           | Interactive prototypes  |
| Code (HTML) | All      | Git-based     | High (varies)  | Developer prototyping   |

**Figma** has become the industry standard for several reasons:

- Browser-based, works on any OS
- Real-time multiplayer collaboration
- Free tier sufficient for most individual work
- Prototyping built in (click-through flows, animations)
- Developer handoff with inspect mode
- Component library and design system support
- Plugin ecosystem (content generators, accessibility checks)

### Prototype Fidelity: Choosing the Right Level

```
DECISION MATRIX: What fidelity should I use?

Question                                    Lo  Mid  Hi
-------------------------------------------------
"Which layout approach works better?"       X
"Does this navigation structure make        X    X
 sense to users?"
"Can users find the contact page?"          X    X
"Does the visual hierarchy guide the             X    X
 user's eye correctly?"
"Do users trust this site enough to                   X
 submit their information?"
"Is the interaction micro-animation                   X
 delightful or distracting?"
"Can we ship this to production?"                     X
```

**Rule of thumb:** Use the lowest fidelity that answers your current question. Higher fidelity takes longer to create and harder to throw away.

---

## Practical Examples

### Example 1: Paper Prototyping a Portfolio Redesign

**Materials needed:** Paper, pen, scissors, a willing participant.

**Process:**

1. **Draw screens on paper** (one per sheet):

   - Homepage
   - Projects page
   - Individual project page
   - About page
   - Contact page

2. **Create a task script:**

   - "You received a link to this developer's portfolio. Find their most impressive project."
   - "You want to hire this person. Find a way to contact them."
   - "You want to know what technologies they work with."

3. **Simulate the interface:**

   - Lay the homepage in front of the participant
   - When they "tap" a navigation item, swap the paper to that screen
   - Observe where they hesitate, what they tap first, what confuses them

4. **Record observations** (not outcomes):
   - "User looked at nav for 3 seconds before clicking Projects"
   - "User tried to click the project image but nothing happened"
   - "User scrolled past skills section without reading it"

**This takes 30 minutes and costs nothing.** It will reveal major structural problems before you write a single line of code.

### Example 2: Developer-Friendly Prototyping with Code

As a developer, you have a superpower: you can prototype directly in code. This is faster than learning Figma for many developers, and it produces artifacts that can evolve into the real product.

**Rapid Tailwind prototype approach:**

```tsx
// Prototype a portfolio homepage in 30 minutes
// Focus on layout and content hierarchy, not polish

export default function PrototypeHome() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
      {/* NAV: Fixed, minimal */}
      <nav
        className="fixed top-0 z-50 flex w-full items-center
                      justify-between border-b bg-white/80 px-8 py-4
                      backdrop-blur dark:border-gray-800
                      dark:bg-gray-950/80"
      >
        <span className="text-lg font-bold">YJ</span>
        <div className="flex gap-6 text-sm">
          <a href="#projects">Projects</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </div>
      </nav>

      {/* HERO: Name, title, one-liner, CTA */}
      <section
        className="flex min-h-screen flex-col items-center
                          justify-center px-8 text-center"
      >
        <h1 className="text-6xl font-bold tracking-tight">Yongjin Huang</h1>
        <p className="mt-4 text-xl text-gray-500">Full-Stack Developer</p>
        <p className="mt-2 max-w-md text-gray-400">
          Building performant web applications with modern JavaScript and a
          focus on user experience.
        </p>
        <div className="mt-8 flex gap-4">
          <a
            href="#projects"
            className="rounded-full bg-blue-600 px-6 py-3
                        text-white"
          >
            View Projects
          </a>
          <a
            href="#contact"
            className="rounded-full border border-gray-300 px-6
                        py-3"
          >
            Contact Me
          </a>
        </div>
      </section>

      {/* PROJECTS: Grid of cards */}
      <section id="projects" className="px-8 py-20">
        <h2 className="mb-12 text-3xl font-bold">Featured Projects</h2>
        <div className="grid gap-8 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="overflow-hidden rounded-xl border
                            dark:border-gray-800"
            >
              {/* Placeholder image */}
              <div className="h-48 bg-gray-200 dark:bg-gray-800" />
              <div className="p-6">
                <h3 className="text-lg font-semibold">Project {i}</h3>
                <p className="mt-1 text-sm text-gray-500">
                  React, TypeScript, Node.js
                </p>
                <p className="mt-3 text-sm text-gray-400">
                  Brief description of what this project does and what problem
                  it solves.
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ABOUT: Brief bio + skills */}
      <section
        id="about"
        className="bg-gray-50 px-8 py-20
                                     dark:bg-gray-900"
      >
        <h2 className="mb-8 text-3xl font-bold">About</h2>
        <p className="max-w-2xl text-gray-600 dark:text-gray-400">
          Two to three sentences about yourself, your background, and what
          drives your work.
        </p>
        <div className="mt-8 flex flex-wrap gap-2">
          {[
            'React',
            'TypeScript',
            'Node.js',
            'Next.js',
            'Tailwind',
            'PostgreSQL',
          ].map((skill) => (
            <span
              key={skill}
              className="rounded-full bg-gray-200 px-3 py-1
                             text-sm dark:bg-gray-800"
            >
              {skill}
            </span>
          ))}
        </div>
      </section>

      {/* CONTACT: Simple and direct */}
      <section id="contact" className="px-8 py-20">
        <h2 className="mb-8 text-3xl font-bold">Get in Touch</h2>
        <p className="text-gray-500">
          Email me at{' '}
          <a href="mailto:you@example.com" className="text-blue-600 underline">
            you@example.com
          </a>
        </p>
      </section>
    </div>
  );
}
```

**Why this works for developers:**

- You already know Tailwind and JSX -- zero tool-learning overhead
- The prototype runs in a browser -- stakeholders can interact with it
- Hot module reload gives you instant feedback
- The code can evolve into the real product (no throwaway work)
- Version control tracks your design iterations

### Example 3: Framer Motion for Prototype Interactions

```tsx
import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';

// Prototype a project card with hover interaction
function ProjectCard({
  title,
  description,
  tags,
}: {
  title: string;
  description: string;
  tags: readonly string[];
}) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      className="relative overflow-hidden rounded-xl border
                 dark:border-gray-800"
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      {/* Image area */}
      <div className="relative h-48 bg-gray-200 dark:bg-gray-800">
        <AnimatePresence>
          {isHovered && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center
                         justify-center bg-black/50"
            >
              <span
                className="rounded-full bg-white px-4 py-2
                               text-sm font-medium"
              >
                View Project
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Content */}
      <div className="p-6">
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="mt-2 text-sm text-gray-500">{description}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-blue-50 px-2 py-0.5
                         text-xs text-blue-600 dark:bg-blue-950
                         dark:text-blue-400"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
```

### Example 4: Responsive Wireframe Annotations

When creating wireframes, document how layouts change across breakpoints.

```
RESPONSIVE WIREFRAME: Project Grid

MOBILE (< 640px):                 TABLET (640-1024px):
+---------------------+          +----------+----------+
| +---+               |          | +------+ | +------+ |
| |img|  Title        |          | | img  | | | img  | |
| +---+  Description  |          | | Title| | | Title| |
|        [tags]       |          | +------+ | +------+ |
+---------------------+          +----------+----------+
| +---+               |          | +------+ | +------+ |
| |img|  Title        |          | | img  | | | img  | |
| +---+  Description  |          | | Title| | | Title| |
|        [tags]       |          | +------+ | +------+ |
+---------------------+          +----------+----------+

DESKTOP (> 1024px):
+----------+----------+----------+
| +------+ | +------+ | +------+ |
| | img  | | | img  | | | img  | |
| |      | | |      | | |      | |
| | Title| | | Title| | | Title| |
| | desc | | | desc | | | desc | |
| | tags | | | tags | | | tags | |
| +------+ | +------+ | +------+ |
+----------+----------+----------+
```

**Corresponding Tailwind implementation:**

```tsx
// The grid automatically handles all three breakpoints
<div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
  {projects.map((project) => (
    <ProjectCard key={project.slug} {...project} />
  ))}
</div>
```

### Example 5: Wireframe Component Library

Build a minimal set of wireframe components for rapid prototyping:

```tsx
// Wireframe primitives for rapid prototyping
// Use these to quickly sketch layouts in code

function WireBox({
  label,
  className = '',
}: {
  label: string;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center justify-center border-2
                  border-dashed border-gray-300 bg-gray-50
                  p-4 text-sm text-gray-400
                  dark:border-gray-700 dark:bg-gray-900 ${className}`}
    >
      {label}
    </div>
  );
}

function WirePlaceholder({
  width,
  height,
  label,
}: {
  width: string;
  height: string;
  label?: string;
}) {
  return (
    <div
      className="flex items-center justify-center bg-gray-200
                 text-xs text-gray-400 dark:bg-gray-800"
      style={{ width, height }}
    >
      {label ?? `${width} x ${height}`}
    </div>
  );
}

function WireText({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="h-3 rounded bg-gray-200 dark:bg-gray-700"
          style={{
            width: i === lines - 1 ? '60%' : '100%',
          }}
        />
      ))}
    </div>
  );
}

function WireButton({ label }: { label: string }) {
  return (
    <div
      className="inline-block rounded border-2 border-gray-400
                    px-4 py-2 text-sm text-gray-500"
    >
      {label}
    </div>
  );
}

// Usage: quickly sketch a page layout
function WireframeHomepage() {
  return (
    <div className="mx-auto max-w-4xl space-y-12 p-8">
      <WireBox label="Navigation Bar" className="h-16" />

      <div className="space-y-4 text-center">
        <WireBox label="Hero Heading" className="mx-auto h-12 w-96" />
        <WireBox label="Subtitle" className="mx-auto h-8 w-64" />
        <div className="flex justify-center gap-4">
          <WireButton label="Primary CTA" />
          <WireButton label="Secondary CTA" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="space-y-3">
            <WirePlaceholder
              width="100%"
              height="160px"
              label={`Project ${i}`}
            />
            <WireText lines={2} />
          </div>
        ))}
      </div>

      <WireBox label="Footer" className="h-24" />
    </div>
  );
}
```

---

## Common Interview Questions

### Q1: What is the difference between a wireframe and a prototype?

**Answer:** A wireframe is a static visual representation of a page's layout, content hierarchy, and structure. It shows _what_ will be on the screen and _where_. A prototype adds interactivity -- it simulates _how_ the interface behaves when users interact with it. Think of wireframes as blueprints and prototypes as scale models. Wireframes can exist at any fidelity (lo-fi sketches to hi-fi mockups), and prototypes can range from simple click-through sequences to fully functional coded experiences. In practice, the terms often blur: a Figma file with linked screens is both a hi-fi wireframe and a clickable prototype.

### Q2: When would you skip wireframing and go straight to code?

**Answer:** I would skip traditional wireframing and prototype in code when: (1) The design pattern is well-established and I am implementing a common layout (like a standard portfolio page). (2) I am the only designer and developer, so there is no handoff concern. (3) The technology stack makes code-based prototyping fast -- for example, with Tailwind CSS and a component library, I can sketch a layout in code as fast as in Figma. (4) The prototype needs to demonstrate responsive behavior or real interactions that are hard to simulate in static tools. However, I would still sketch on paper first for 5-10 minutes to explore layout options before committing to code. The danger of skipping wireframes entirely is premature commitment to the first idea.

### Q3: How do you decide what fidelity level to use?

**Answer:** I choose fidelity based on what question I am trying to answer. If I am exploring "should this be a single-page layout or multi-page?", lo-fi paper sketches are sufficient. If I am asking "does this layout guide the user's eye to the right content?", mid-fi grayscale wireframes work. If the question is "does this visual design build trust and feel professional?", I need hi-fi. The principle is: use the lowest fidelity that answers your current question, because higher fidelity takes longer to create and creates psychological attachment (people are reluctant to discard polished work). I also consider my audience -- stakeholders who struggle with abstraction may need mid-fi or higher to give useful feedback.

### Q4: What are the key elements every wireframe should include?

**Answer:** Every wireframe, regardless of fidelity, should communicate five things: (1) **Content priority** -- what is most important on the page, shown through size and position. (2) **Navigation** -- how the user moves between pages or sections. (3) **Content blocks** -- what types of content exist (headings, paragraphs, images, lists, forms). (4) **Calls to action** -- what the user is supposed to do on this page. (5) **Responsive considerations** -- at minimum, annotations about how the layout changes on mobile. What wireframes should NOT include (at lo-fi and mid-fi): final colors, real images, exact typography, or pixel-perfect spacing. These decisions come later and distract from structural feedback.

### Q5: How do you test with wireframes?

**Answer:** Testing with wireframes follows the same principles as usability testing, with some adaptations. First, I set expectations with participants: "This is an early sketch. It will not look like a finished product. I am testing the structure, not the appearance." Then I give task-based scenarios: "You are looking to hire a frontend developer. Find their most relevant project." I use the think-aloud protocol, asking participants to narrate their thought process. With paper prototypes, I act as the "computer" -- swapping screens when users tap. With digital wireframes in Figma, I use prototype mode for click-through testing. The key difference from testing a finished product: participants may get confused by placeholder content, so I frame each test clearly and remind them to focus on structure, not content.

### Q6: What is the role of wireframing in an Agile development process?

**Answer:** In Agile, wireframing happens in a compressed, iterative cycle rather than as a long upfront phase. Typically, wireframes are created one or two sprints ahead of development, just enough to validate the approach without over-investing. Lo-fi wireframes might be sketched during sprint planning to align the team. Mid-fi wireframes accompany user stories to give developers visual context. The key principle is "just enough design" -- create wireframes detailed enough to start development, then refine during implementation. This contrasts with Waterfall approaches where complete wireframes for every screen were delivered before any coding began. In Agile, the wireframe is a communication tool, not a contract.

### Q7: How do you handle wireframing for responsive design?

**Answer:** I wireframe for three breakpoints: mobile (320-640px), tablet (641-1024px), and desktop (1025px+). I start with mobile because it forces prioritization -- when you have limited space, you must decide what matters most. For each screen, I create three wireframe variations showing how the layout reflows. I annotate key changes: "This 3-column grid becomes a single column on mobile," "This sidebar moves below the main content on tablet." In code-based prototyping, I use Tailwind's responsive prefixes (sm:, md:, lg:) to implement this directly, which is faster than creating three separate wireframe documents. The critical thing is that responsive wireframing is not just about making things smaller -- it is about re-prioritizing content for each context.

### Q8: Compare Figma prototyping with code-based prototyping. When would you use each?

**Answer:** Figma prototyping excels when: you are collaborating with non-technical stakeholders, you need to iterate on visual design rapidly, you want to test multiple design directions quickly, or you need to hand off to other developers with design specifications. Code-based prototyping excels when: you are the developer who will build it (no handoff waste), you need to test real interactions (scroll behavior, animations, API data), the design follows established patterns and the challenge is in implementation, or you need to demonstrate responsive behavior accurately. In my workflow, I sketch on paper first, move to Figma if I need to explore visual design or collaborate with designers, and move to code when I am confident in the direction and want to test real interactions. For personal projects like a portfolio, I usually go from paper sketches directly to code prototyping with Tailwind and Framer Motion.

---

## Applying to Your Portfolio

### Developer Prototyping Workflow

Here is a practical workflow for prototyping your portfolio site:

```
1. PAPER SKETCH (15 min)
   - Draw 3 different homepage layouts
   - Show to 2 people, pick the best direction

2. CODE PROTOTYPE (1-2 hours)
   - Build the chosen layout with Tailwind
   - Use placeholder content
   - Focus on layout, not polish

3. CONTENT PASS (30 min)
   - Replace placeholders with real content
   - Adjust layout based on real content lengths

4. INTERACTION PASS (1 hour)
   - Add Framer Motion animations
   - Implement hover states, transitions
   - Test on mobile and desktop

5. USABILITY TEST (30 min)
   - Show to 3-5 people
   - Give them 2-3 tasks
   - Note issues, iterate

6. POLISH PASS (2-4 hours)
   - Apply final design tokens
   - Refine typography, spacing, colors
   - Add dark mode support
   - Performance optimization
```

### Common Wireframe Patterns for Portfolio Sites

**Pattern 1: The Full-Bleed Hero**

```
+--------------------------------------------------+
|                                                    |
|              Your Name                             |
|              Your Title                            |
|                                                    |
|         [Primary CTA]  [Secondary CTA]            |
|                                                    |
+--------------------------------------------------+
|  Section heading                                   |
|  Card  Card  Card                                  |
+--------------------------------------------------+
```

Best for: Developers who want to make a bold first impression.

**Pattern 2: The Split Hero**

```
+------------------------+-------------------------+
|                        |                          |
|  Your Name             |   [Photo or             |
|  Your Title            |    3D element or        |
|                        |    code snippet]        |
|  Short bio paragraph   |                          |
|                        |                          |
|  [CTA Button]         |                          |
+------------------------+-------------------------+
```

Best for: Developers who want to show personality alongside information.

**Pattern 3: The Minimal Card**

```
+--------------------------------------------------+
|  Name    Nav Nav Nav                          DK  |
+--------------------------------------------------+
|                                                    |
|  +----------------------------------------------+ |
|  |                                              | |
|  |   Hello, I'm [Name]                         | |
|  |   [Title] based in [Location]               | |
|  |                                              | |
|  |   [Skill] [Skill] [Skill] [Skill]          | |
|  |                                              | |
|  |   [Email]  [GitHub]  [LinkedIn]             | |
|  |                                              | |
|  +----------------------------------------------+ |
|                                                    |
+--------------------------------------------------+
```

Best for: Developers who want maximum clarity and minimalism.

### Quick Prototype Starter with Next.js

```tsx
// Create a rapid prototype page at app/prototype/page.tsx
// Use this to test layouts before integrating into your real site

import { motion } from 'framer-motion';

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5 },
};

export default function Prototype() {
  return (
    <main className="min-h-screen bg-white dark:bg-gray-950">
      {/* Test different hero layouts here */}
      <motion.section
        className="flex min-h-[80vh] flex-col items-center
                   justify-center px-8 text-center"
        {...fadeUp}
      >
        <h1
          className="text-5xl font-bold tracking-tight
                       sm:text-7xl"
        >
          Your Name
        </h1>
        <p className="mt-4 text-lg text-gray-500 sm:text-xl">
          Full-Stack Developer
        </p>
        <motion.div
          className="mt-8 flex gap-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <button
            className="rounded-full bg-gray-900 px-6 py-3
                             text-sm text-white dark:bg-white
                             dark:text-gray-900"
          >
            View Work
          </button>
          <button className="rounded-full border px-6 py-3 text-sm">
            About Me
          </button>
        </motion.div>
      </motion.section>

      {/* Test project grid layouts here */}
      <section className="mx-auto max-w-6xl px-8 py-20">
        <h2 className="mb-12 text-2xl font-bold">Projects</h2>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <motion.div
              key={i}
              className="group cursor-pointer overflow-hidden
                         rounded-xl border dark:border-gray-800"
              whileHover={{ y: -4 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <div
                className="h-48 bg-gradient-to-br from-gray-100
                              to-gray-200 transition-transform
                              group-hover:scale-105
                              dark:from-gray-800 dark:to-gray-900"
              />
              <div className="p-5">
                <h3 className="font-semibold">Project {i + 1}</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Brief description goes here
                </p>
                <div className="mt-3 flex gap-2">
                  <span
                    className="rounded bg-gray-100 px-2 py-0.5
                                   text-xs dark:bg-gray-800"
                  >
                    React
                  </span>
                  <span
                    className="rounded bg-gray-100 px-2 py-0.5
                                   text-xs dark:bg-gray-800"
                  >
                    TypeScript
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>
    </main>
  );
}
```

---

## Quick Reference

```
WIREFRAMING & PROTOTYPING CHEAT SHEET
========================================

FIDELITY LEVELS:
  Lo-fi   --> Paper, sketches, boxes and lines
              Use for: exploring ideas, early feedback
              Time: minutes

  Mid-fi  --> Grayscale digital, real labels, defined layout
              Use for: user testing, layout decisions, dev handoff
              Time: hours

  Hi-fi   --> Full visual design, real content, pixel-accurate
              Use for: stakeholder approval, visual usability tests
              Time: days

PROTOTYPE TYPES:
  Static     --> Images only (screenshots, PDFs)
  Clickable  --> Linked screens (Figma prototype, InVision)
  Functional --> Real code, real interactions (Next.js + Tailwind)

KEY TOOLS:
  Paper       --> Free, fastest, zero learning curve
  Balsamiq    --> Quick lo-fi digital wireframes
  Figma       --> Industry standard, all fidelity levels
  Code        --> Developer superpower, evolves into product

WIREFRAME CHECKLIST:
  [ ] Content priority is clear (size = importance)
  [ ] Navigation is visible and labeled
  [ ] CTAs are obvious
  [ ] Content blocks are defined
  [ ] Responsive breakpoints annotated
  [ ] No visual design decisions (at lo/mid-fi)

TESTING WITH WIREFRAMES:
  1. Set expectations ("this is an early sketch")
  2. Give task-based scenarios (not instructions)
  3. Use think-aloud protocol
  4. Test with 5 users
  5. Focus on structure, not aesthetics

DEVELOPER PROTOTYPING WORKFLOW:
  1. Paper sketch (15 min)    --> Explore 3+ layouts
  2. Code prototype (1-2 hr)  --> Build chosen layout
  3. Content pass (30 min)    --> Real text and images
  4. Interaction pass (1 hr)  --> Animations and states
  5. Usability test (30 min)  --> 5 people, 3 tasks
  6. Polish pass (2-4 hr)     --> Final design tokens

COMMON MISTAKES:
  - Starting at too high a fidelity (hard to discard)
  - Skipping paper sketches (first idea bias)
  - Testing visual design with lo-fi wireframes
  - Not testing at all ("it looks good to me")
  - Pixel-perfecting wireframes (defeats the purpose)
  - Ignoring mobile layouts until development

GOLDEN RULE:
  Use the LOWEST fidelity that answers your
  CURRENT question. Save polish for later.
```
