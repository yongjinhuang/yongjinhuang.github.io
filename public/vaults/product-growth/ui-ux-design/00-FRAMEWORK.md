# UI/UX Design Framework

## Overview

This series covers UI/UX design from a **developer's working perspective**. It is not a design school curriculum. It is a practical guide for frontend and fullstack engineers who want to make better UI decisions, communicate effectively with designers, and hold their own in design-related interview questions.

The content serves two purposes:

1. **Interview preparation** -- understand design thinking well enough to discuss it with confidence in product-focused or frontend interviews.
2. **Practical application** -- apply these concepts directly to your own projects, portfolio sites, and day-to-day work.

Topics are ordered to follow the natural design workflow:

**Research --> Structure --> Visual Foundations --> Patterns --> Interaction --> Systems --> Delivery --> Evaluation**

This ordering is intentional. Each stage builds on the previous one. You research before you structure, you establish visual foundations before you define patterns, and you evaluate at the end to close the loop. Each file stands alone as a topic reference, but reading them in order gives you the full picture of how design actually works.

---

## Table of Contents

This series covers 15 essential UI/UX design topics. Each guide follows a consistent structure: Overview, Core Concepts, Common Interview Questions, Applying to Your Portfolio, Gotchas, and a Quick Reference cheat sheet.

| #   | Topic                                                                 | File                                | Key Areas                                                     |
| --- | --------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------- |
| 01  | [User Research & Discovery](./01-USER-RESEARCH.md)                    | `01-USER-RESEARCH.md`               | Personas, interviews, competitive analysis, empathy maps      |
| 02  | [Information Architecture](./02-INFORMATION-ARCHITECTURE.md)          | `02-INFORMATION-ARCHITECTURE.md`    | Content hierarchy, sitemaps, card sorting, navigation models  |
| 03  | [Wireframing & Prototyping](./03-WIREFRAMING-PROTOTYPING.md)          | `03-WIREFRAMING-PROTOTYPING.md`     | Lo-fi to hi-fi, tools, testing with wireframes                |
| 04  | [Visual Hierarchy & Layout](./04-VISUAL-HIERARCHY-LAYOUT.md)          | `04-VISUAL-HIERARCHY-LAYOUT.md`     | Gestalt principles, grids, spacing, alignment, whitespace     |
| 05  | [Typography](./05-TYPOGRAPHY.md)                                      | `05-TYPOGRAPHY.md`                  | Font selection, type scales, pairing, readability, web fonts  |
| 06  | [Color Systems](./06-COLOR-SYSTEMS.md)                                | `06-COLOR-SYSTEMS.md`               | Palettes, contrast, accessibility, color psychology           |
| 07  | [Common UI Patterns](./07-UI-PATTERNS.md)                             | `07-UI-PATTERNS.md`                 | Cards, modals, toasts, empty states, loading, navigation      |
| 08  | [Forms & Input Design](./08-FORMS-INPUT-DESIGN.md)                    | `08-FORMS-INPUT-DESIGN.md`          | Validation UX, error states, progressive disclosure           |
| 09  | [Animation & Micro-interactions](./09-ANIMATION-MICROINTERACTIONS.md) | `09-ANIMATION-MICROINTERACTIONS.md` | Purpose-driven motion, timing, easing, Framer Motion          |
| 10  | [Responsive & Adaptive Design](./10-RESPONSIVE-DESIGN.md)             | `10-RESPONSIVE-DESIGN.md`           | Mobile-first, breakpoints, fluid design, touch targets        |
| 11  | [Design Systems & Tokens](./11-DESIGN-SYSTEMS.md)                     | `11-DESIGN-SYSTEMS.md`              | Design tokens, component libraries, Figma, Storybook          |
| 12  | [Accessibility (Design Perspective)](./12-ACCESSIBILITY-DESIGN.md)    | `12-ACCESSIBILITY-DESIGN.md`        | WCAG, inclusive design, testing, screen reader considerations |
| 13  | [Dark Mode & Theming](./13-DARK-MODE-THEMING.md)                      | `13-DARK-MODE-THEMING.md`           | Theme architecture, color tokens, contrast across themes      |
| 14  | [Design Tools & Dev Handoff](./14-DESIGN-TOOLS-HANDOFF.md)            | `14-DESIGN-TOOLS-HANDOFF.md`        | Figma workflow, design-to-code, collaboration                 |
| 15  | [Design Critique & Heuristic Evaluation](./15-DESIGN-CRITIQUE.md)     | `15-DESIGN-CRITIQUE.md`             | Nielsen's heuristics, evaluation methods, improving designs   |

---

## Core Concepts

### The Design Thinking Process

Design Thinking is the most widely used framework for approaching design problems. It has five stages, and they are not strictly linear -- you will loop back frequently.

**1. Empathize**
Understand the people you are designing for. Talk to users. Observe how they use existing solutions. Identify pain points. This is where personas, interviews, and empathy maps live (covered in Topic 01).

**2. Define**
Synthesize your research into a clear problem statement. "Users need a way to [goal] because [insight]." A well-defined problem is half-solved. This stage produces information architecture and content strategy (Topics 01-02).

**3. Ideate**
Generate many possible solutions. Sketch, brainstorm, explore alternatives. Do not commit to the first idea. Wireframing lives here (Topic 03). The goal is breadth before depth.

**4. Prototype**
Build something tangible to test. This ranges from paper sketches to interactive Figma prototypes. The key is speed -- build just enough to validate an idea, not a polished product (Topics 03, 14).

**5. Test**
Put the prototype in front of real users. Watch what they do, not what they say. Gather feedback. Iterate. Go back to any previous stage as needed (Topic 15).

The most important thing to internalize: **design is iterative**. You do not finish one stage and move to the next forever. You loop. You discover in testing that your information architecture was wrong, so you go back and restructure. This is normal and expected.

### Why Developers Should Understand Design

You do not need to become a designer. But understanding design makes you significantly more effective as an engineer.

**Better communication with designers.** When a designer hands you a mockup with 8px spacing between elements and 16px below sections, you understand why. You can ask the right questions: "Should this follow the 8-point grid?" instead of "Why is this 8 and not 10?" You speak their language.

**Better UI decisions when there is no designer.** Startups, side projects, open source work, personal portfolios -- most of the code you write does not have a designer attached. Knowing the basics means the difference between "it works but looks off" and "it works and feels right."

**Fewer back-and-forth cycles.** When you understand spacing systems, color tokens, and component patterns, you implement designs correctly the first time. You catch inconsistencies before they ship. Designers trust you more.

**Career growth.** Senior frontend engineers are expected to have opinions about UX. Staff engineers participate in design reviews. Understanding design thinking is not optional at higher levels -- it is a core competency.

**Interview performance.** Product-focused companies ask design questions in frontend interviews. "How would you design the UI for X?" is a common prompt. Having a vocabulary and framework for answering these questions sets you apart.

### The Design Workflow

The 15 topics in this series map to a natural workflow. Here is how they connect:

```html preview title="The Design Workflow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Design Workflow</title>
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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>The Design Workflow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1256" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-framework-0-0-title 00-framework-0-0-desc">
        <title id="00-framework-0-0-title">The Design Workflow</title>
        <desc id="00-framework-0-0-desc">Architecture diagram for The Design Workflow illustrating relationships across 1. RESEARCH PHASE 01 User Research &amp; Discovery, 2. STRUCTURE PHASE 02 Information Architecture 03 Wireframing &amp; Prototyping, 3. VISUAL FOUNDA</desc>
        <defs>
          <pattern id="00-framework-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-framework-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-framework-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-framework-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-framework-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-framework-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 490,136 V 153 Q 490,156 487,156 H 487 Q 484,156 484,159 V 200" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-framework-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 496,284 V 296 Q 496,304 488,304 H 488 Q 480,304 480,312 V 348" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-framework-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 500,432 V 449 Q 500,452 497,452 H 496 Q 493,452 493,455 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-framework-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 487,580 V 595 Q 487,600 482,600 H 481 Q 476,600 476,605 V 644" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-framework-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,728 V 792" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-framework-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,876 V 940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-framework-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,1008 V 1020 Q 488,1028 496,1028 H 514 Q 522,1028 522,1036 V 1088" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-framework-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 458,1088 V 1052 Q 458,1044 450,1044 H 360 Q 352,1044 352,1036 V 32 Q 352,24 360,24 H 482 Q 490,24 490,32 V 68" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-framework-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 490,136 V 153 Q 490,156 487,156 H 487 Q 484,156 484,159 V 200"/>
        <rect class="dd-mask" x="248" y="528" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="296" y="537" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ITERATIVE LOOP…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 1. RESEARCH PHASE">
          <rect class="dd-mask" x="392" y="68" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="392" y="68" width="196" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="400" y="74" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="416" y="83" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="490" y="105" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. RESEARCH PHASE</text>
          <text class="dd-txt-muted" x="490" y="123" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">01 User Research &amp; Discovery</text>
          <text class="dd-wm-accent" x="580" y="130" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 2. STRUCTURE PHASE">
          <rect class="dd-mask" x="380" y="200" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="380" y="200" width="216" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="388" y="206" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="215" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="239" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. STRUCTURE PHASE</text>
          <text class="dd-txt-muted" x="488" y="257" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">02 Information Architecture · 03</text>
          <text class="dd-txt-muted" x="488" y="270" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Wireframing &amp; Prototyping</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 3. VISUAL FOUNDATIONS PHASE">
          <rect class="dd-mask" x="372" y="348" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="348" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="354" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="363" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="387" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. VISUAL FOUNDATIONS PHASE</text>
          <text class="dd-txt-muted" x="488" y="405" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">04 Visual Hierarchy &amp; Layout · 05</text>
          <text class="dd-txt-muted" x="488" y="418" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Typography · 06 Color Systems</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 4. PATTERNS PHASE">
          <rect class="dd-mask" x="376" y="496" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="376" y="496" width="228" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="384" y="502" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="402" y="511" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="490" y="535" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4. PATTERNS PHASE</text>
          <text class="dd-txt-muted" x="490" y="553" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">07 Common UI Patterns · 08 Forms &amp;</text>
          <text class="dd-txt-muted" x="490" y="566" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Input Design</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 5. INTERACTION PHASE">
          <rect class="dd-mask" x="372" y="644" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="644" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="650" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="659" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="683" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">5. INTERACTION PHASE</text>
          <text class="dd-txt-muted" x="488" y="701" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">09 Animation &amp; Micro-interactions ·</text>
          <text class="dd-txt-muted" x="488" y="714" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">10 Responsive &amp; Adaptive Design</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: 6. SYSTEMS PHASE">
          <rect class="dd-mask" x="372" y="792" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="792" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="798" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="807" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="831" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">6. SYSTEMS PHASE</text>
          <text class="dd-txt-muted" x="488" y="849" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">11 Design Systems &amp; Tokens · 12</text>
          <text class="dd-txt-muted" x="488" y="862" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Accessibility (Design Perspective)…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: 7. DELIVERY PHASE">
          <rect class="dd-mask" x="388" y="940" width="200" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="388" y="940" width="200" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="396" y="946" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="410" y="955" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="488" y="977" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">7. DELIVERY PHASE</text>
          <text class="dd-txt-muted" x="488" y="995" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">14 Design Tools &amp; Dev Handoff</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: 8. EVALUATION PHASE">
          <rect class="dd-mask" x="388" y="1088" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="388" y="1088" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="396" y="1094" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="410" y="1103" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="490" y="1127" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">8. EVALUATION PHASE</text>
          <text class="dd-txt-muted" x="490" y="1145" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">15 Design Critique &amp; Heuristic</text>
          <text class="dd-txt-muted" x="490" y="1158" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Evaluation</text>
        </g>
        <line class="dd-rule" x1="40" y1="1204" x2="920" y2="1204" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1220" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1232" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1240" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="1232" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="1240" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="275" y="1232" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1240" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

This is not a rigid waterfall. In practice, you jump between phases constantly. But understanding the flow helps you see where each topic fits in the bigger picture.

---

## How to Use This Series

### For Interview Prep

If you have limited time and need to prepare for design-related interview questions:

1. **Start here** -- read the Core Concepts section above to build your vocabulary.
2. **Focus on the "Common Interview Questions" sections** in each topic file. These cover the questions you are most likely to encounter.
3. **Prioritize these topics for interviews:**
   - Topic 04 (Visual Hierarchy) -- the most universally tested
   - Topic 06 (Color Systems) -- comes up in every accessibility discussion
   - Topic 07 (UI Patterns) -- practical knowledge interviewers love
   - Topic 12 (Accessibility) -- increasingly a hard requirement
   - Topic 15 (Design Critique) -- the meta-skill that ties everything together
4. **Practice articulating tradeoffs.** Design questions rarely have a single correct answer. Interviewers want to hear you reason through options.

### For Portfolio / Project Improvement

If you want to make your personal site or side project look and feel more polished:

1. **Start with Topics 04-06** (Visual Hierarchy, Typography, Color). These three alone will transform a mediocre UI into a clean one.
2. **Apply Topic 07** (UI Patterns) to standardize your components.
3. **Use Topic 11** (Design Systems) to set up tokens and ensure consistency.
4. **Implement Topic 13** (Dark Mode) for a polished, modern feel.
5. **Evaluate with Topic 15** (Design Critique) to identify remaining rough edges.
6. **Focus on the "Applying to Your Portfolio" sections** in each topic file. These provide concrete, actionable steps.

### Suggested Study Order

**Week 1: Foundations**

- 00 Framework (this file)
- 04 Visual Hierarchy & Layout
- 05 Typography
- 06 Color Systems

**Week 2: Structure & Patterns**

- 02 Information Architecture
- 07 Common UI Patterns
- 08 Forms & Input Design

**Week 3: Interaction & Systems**

- 09 Animation & Micro-interactions
- 10 Responsive & Adaptive Design
- 11 Design Systems & Tokens

**Week 4: Research, Access, & Polish**

- 01 User Research & Discovery
- 03 Wireframing & Prototyping
- 12 Accessibility (Design Perspective)
- 13 Dark Mode & Theming
- 14 Design Tools & Dev Handoff
- 15 Design Critique & Heuristic Evaluation

The study order differs from the topic numbering because it starts with the visual foundations that give you the fastest practical improvement, then layers in the structural and systemic knowledge.

---

## Key Principles

These principles come up again and again across all 15 topics. Internalize them.

### 1. Design is problem-solving, not decoration

Good design is not about making things pretty. It is about making things work. Every visual choice -- spacing, color, typography, animation -- should solve a user problem or support a user goal. If you cannot explain _why_ a design decision was made, it is probably wrong.

### 2. Every design decision should have a reason

"I liked how it looked" is not a reason. "I used a larger font size for the heading to establish visual hierarchy and guide the user's eye to the most important content" is a reason. Practice articulating the intent behind your choices.

### 3. Consistency over novelty

Users learn patterns. When your navigation works differently on different pages, users waste cognitive energy figuring out your UI instead of accomplishing their goal. Consistency in spacing, color, typography, and interaction patterns reduces friction. Design systems exist to enforce this.

### 4. Accessibility is not optional

Roughly 15-20% of the global population has some form of disability. Accessibility is not a nice-to-have checkbox -- it is a core design requirement. If your text has insufficient contrast, your buttons are too small to tap, or your content is invisible to screen readers, your design is broken for real users.

### 5. Less is more (whitespace is your friend)

The most common mistake developers make in design is cramming too much into too little space. Whitespace is not wasted space. It is a design element that provides breathing room, establishes groupings, and directs attention. When in doubt, add more space, not more content.

### 6. Users do not read, they scan

Jakob Nielsen's research shows that users read about 20% of text on a page. Design for scanning: use clear headings, short paragraphs, bullet points, and visual hierarchy. Front-load important information. Do not bury the lead.

### 7. Design for the worst case, not the best case

Your design should work when:

- The user's name is 40 characters long
- There are zero items in a list (empty state)
- The image fails to load
- The network is slow
- The user is on a 320px-wide screen
- The user has disabled JavaScript

The happy path is easy. Handling edge cases is what separates good design from bad design.

### 8. Proximity implies relationship

Things that are close together are perceived as related. Things that are far apart are perceived as unrelated. This is one of the Gestalt principles, and it is the single most powerful layout tool you have. Group related items. Separate unrelated items. Use spacing intentionally.

---

## Quick Reference

A cheat sheet of the most important design concepts across all topics.

### The 8-Point Grid

Use multiples of 8 for all spacing and sizing: 8px, 16px, 24px, 32px, 40px, 48px. This creates consistent rhythm and alignment. Some systems use a 4-point sub-grid for smaller adjustments (4px, 8px, 12px, 16px).

### Type Scale

Use a modular scale for font sizes. A common ratio is 1.25 (Major Third):

- xs: 12px
- sm: 14px
- base: 16px
- lg: 20px
- xl: 24px
- 2xl: 30px
- 3xl: 38px

### Color Contrast Minimums (WCAG 2.1)

| Element                              | AA    | AAA   |
| ------------------------------------ | ----- | ----- |
| Normal text (< 18px)                 | 4.5:1 | 7:1   |
| Large text (>= 18px bold or >= 24px) | 3:1   | 4.5:1 |
| UI components & graphical objects    | 3:1   | --    |

### Gestalt Principles (Top 5 for UI)

1. **Proximity** -- close items are perceived as grouped
2. **Similarity** -- items that look alike are perceived as related
3. **Continuity** -- the eye follows smooth lines and curves
4. **Closure** -- the brain fills in missing parts to see complete shapes
5. **Figure/Ground** -- the eye separates foreground from background

### Responsive Breakpoints (Common)

| Name | Width  | Target        |
| ---- | ------ | ------------- |
| sm   | 640px  | Large phones  |
| md   | 768px  | Tablets       |
| lg   | 1024px | Small laptops |
| xl   | 1280px | Desktops      |
| 2xl  | 1536px | Large screens |

### Touch Target Minimums

- **iOS**: 44x44 points
- **Android (Material)**: 48x48 dp
- **WCAG 2.5.8**: 24x24 CSS pixels (AA)

### Animation Timing Guidelines

| Type              | Duration   | Use                       |
| ----------------- | ---------- | ------------------------- |
| Micro-interaction | 100-200ms  | Button press, toggle      |
| Transition        | 200-300ms  | Page elements, modals     |
| Complex animation | 300-500ms  | Page transitions, reveals |
| Attention-grab    | 500-1000ms | Onboarding, celebrations  |

Use ease-out for entrances (decelerating). Use ease-in for exits (accelerating). Use ease-in-out for elements that move from point A to point B.

### Nielsen's 10 Usability Heuristics

1. **Visibility of system status** -- keep users informed about what is happening
2. **Match between system and real world** -- use familiar language and concepts
3. **User control and freedom** -- provide undo, redo, and clear exit paths
4. **Consistency and standards** -- follow platform conventions
5. **Error prevention** -- prevent errors before they happen
6. **Recognition over recall** -- show options rather than requiring memory
7. **Flexibility and efficiency** -- support both novice and expert users
8. **Aesthetic and minimalist design** -- remove unnecessary information
9. **Help users recover from errors** -- clear, constructive error messages
10. **Help and documentation** -- provide searchable, task-focused help

### Design Decision Checklist

Before shipping any UI, ask yourself:

- [ ] Is the visual hierarchy clear? Can I tell what is most important at a glance?
- [ ] Is text readable? Sufficient size, contrast, and line height?
- [ ] Is spacing consistent? Am I following a spacing system?
- [ ] Does it work on mobile? Have I tested at 320px width?
- [ ] Are interactive elements obvious? Can I tell what is clickable?
- [ ] Does it handle empty states? What does the user see with no data?
- [ ] Does it handle loading states? What does the user see while waiting?
- [ ] Does it handle error states? What does the user see when something fails?
- [ ] Is it accessible? Sufficient contrast, keyboard navigable, screen reader friendly?
- [ ] Is it consistent with the rest of the application?

---

## What This Series Does Not Cover

This is a design series for developers, not a comprehensive design education. It deliberately skips:

- **Brand strategy and marketing design** -- logos, brand identity, campaign design
- **Print and physical design** -- DPI, CMYK, bleed, trim
- **Advanced UX research methods** -- diary studies, longitudinal research, statistical analysis
- **Design management** -- running a design team, design ops, design culture
- **Illustration and iconography creation** -- drawing, vector art, icon design from scratch

These are all valid and important disciplines, but they fall outside the scope of what a developer needs to know to build good UIs and work effectively with design teams.

---

_Next: [01 - User Research & Discovery](./01-USER-RESEARCH.md)_
