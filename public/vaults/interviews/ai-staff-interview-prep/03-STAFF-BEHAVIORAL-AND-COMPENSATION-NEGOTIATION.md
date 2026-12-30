# Staff+ Behavioral Story Matrix & 2027 Compensation Negotiation

Technical brilliance gets you to the final hiring committee; **Staff behavioral calibration and disciplined negotiation** determine whether you walk away with an L5 Senior offer or a **top-of-band L6/Staff package (+35% to +65% higher Total Compensation)**.

This module converts your 9+ years across **Kunpeng/Fuyao, WildData Suppr, Tarro, Shopee, and Huawei** into high-signal **STAR+L+S** narratives tailored to Principal/Bar-Raiser rubrics, followed by a tactical 2027 compensation playbook for Foreign MNC FTEs, Singapore/Global relocation, and top AI labs.

> **Navigation**: [00-README.md](00-README.md) | Prev: [02-AI-SYSTEM-DESIGN-ROUNDS-2027.md](02-AI-SYSTEM-DESIGN-ROUNDS-2027.md) | **Current: Module 03**

---

## 1. The Staff+ Behavioral Bar: STAR+L+S Over Plain STAR

Standard `STAR` (Situation, Task, Action, Result) passes L4/L5 interviews because it proves reliable task execution. At **L6/Staff**, plain `STAR` often triggers a **down-level** because candidates spend 70% of their time describing code they wrote rather than **organizational trade-offs, alignment across skeptical stakeholders, and systemic mechanisms left behind**.

Upgrade every answer to **STAR+L+S** (3 minutes crisp delivery; 5 minutes with follow-ups):

| Segment | Target Time | What Hiring Committees Score at L6+ |
| :--- | :--- | :--- |
| **S — Situation & Org Scope** | **20 sec** | Multi-team blast radius, business/revenue stakes, and why existing patterns were failing |
| **T — Tension & Competing Priorities** | **25 sec** | Why this was *hard*: velocity vs. security, autonomy vs. standardization, latency vs. financial accuracy |
| **A — Architectural & Org Action** | **75 sec** | Your RFC/trade-off matrix, how you won buy-in without formal authority, and the key technical invariant you designed |
| **R — Quantified Business Result** | **25 sec** | Concrete metrics (QPS, DB connections, defect drop, latency, engineering-months saved across teams) |
| **L — Level-Up Lesson** | **15 sec** | Candid retrospective nuance—what you would sequence earlier at 10x scale |
| **S — Systemic Mechanism** | **20 sec** | What durable guardrail, SDK, review cadence, or OTel gate remained so the problem *stayed* solved without your heroics |

---

## 2. Master Career Story Routing Matrix

Never memorize 25 separate stories. Master **6 canonical high-leverage stories** and route any Bar-Raiser question to the strongest primary + backup pair.

```html preview title="Master Career Story Routing Matrix"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Master Career Story Routing Matrix</title>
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
      max-width: 1160px;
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
    svg { display: block; width: 100%; min-width: 1160px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Master Career Story Routing Matrix</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1160 704" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-staff-behavioral-and-compensation-0-title 03-staff-behavioral-and-compensation-0-desc">
        <title id="03-staff-behavioral-and-compensation-0-title">Master Career Story Routing Matrix</title>
        <desc id="03-staff-behavioral-and-compensation-0-desc">Architecture diagram for 2. Master Career Story Routing Matrix illustrating relationships across Incoming Staff Behavioral Prompt, Core Rubric Signal?, Story 1: Fuyao Unified AI Gateway and Kunpeng Multi-Agent Data Plane</desc>
        <defs>
          <pattern id="03-staff-behavioral-and-compensation-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-staff-behavioral-and-compensation-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-staff-behavioral-and-compensation-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-staff-behavioral-and-compensation-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-staff-behavioral-and-compensation-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-staff-behavioral-and-compensation-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 564,104 V 124 H 560 V 168" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-staff-behavioral-and-compensation-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 501,232 V 244 Q 501,252 493,252 H 186 Q 178,252 178,260 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-staff-behavioral-and-compensation-0-arrow)"/>
        <path class="dd-line-muted" d="M 525,232 V 260 Q 525,268 517,268 H 442 Q 434,268 434,276 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-staff-behavioral-and-compensation-0-arrow)"/>
        <path class="dd-line-muted" d="M 548,232 V 276 Q 548,284 556,284 H 682 Q 690,284 690,292 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-staff-behavioral-and-compensation-0-arrow)"/>
        <path class="dd-line-muted" d="M 572,232 V 292 Q 572,300 580,300 H 684 a 6,6 0 0,1 12,0 H 944 Q 952,300 952,308 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-staff-behavioral-and-compensation-0-arrow)"/>
        <path class="dd-line-muted" d="M 595,232 V 308 Q 595,316 603,316 H 684 a 6,6 0 0,1 12,0 H 946 a 6,6 0 0,1 12,0 H 1072 Q 1080,316 1080,324 V 464 Q 1080,472 1072,472 H 436 Q 428,472 428,480 V 532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-staff-behavioral-and-compensation-0-arrow)"/>
        <path class="dd-line-muted" d="M 619,232 V 324 Q 619,332 627,332 H 684 a 6,6 0 0,1 12,0 H 946 a 6,6 0 0,1 12,0 H 1088 Q 1096,332 1096,340 V 480 Q 1096,488 1088,488 H 708 Q 700,488 700,496 V 532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-staff-behavioral-and-compensation-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 564,104 V 124 H 560 V 168"/>
        <rect class="dd-mask" x="290" y="233" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="340" y="242" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">0-TO-1 AMBIGUIT…</text>
        <rect class="dd-mask" x="442" y="316" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="492" y="325" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TECHNICAL CONFL…</text>
        <rect class="dd-mask" x="569" y="265" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="619" y="274" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PRODUCTION BOTT…</text>
        <rect class="dd-mask" x="712" y="281" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="762" y="290" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CROSS-TEAM ALIG…</text>
        <rect class="dd-mask" x="704" y="479" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="754" y="488" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COMMERCIAL OWNE…</text>
        <rect class="dd-mask" x="808" y="313" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="858" y="322" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ENGINEERING QUA…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Incoming Staff Behavioral Prompt">
          <rect class="dd-mask" x="456" y="48" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="456" y="48" width="216" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="564" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Incoming Staff Behavioral</text>
          <text class="dd-txt-ink" x="564" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Prompt</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Core Rubric Signal?">
          <rect class="dd-mask" x="472" y="168" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="472" y="168" width="176" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="480" y="174" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="500" y="183" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="560" y="211" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Core Rubric Signal?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Story 1: Fuyao Unified AI Gateway, Story 2: Studio HITL Copilot, Story ">
          <rect class="dd-mask" x="64" y="376" width="228" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="376" width="228" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="178" y="403" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Story 1: Fuyao Unified AI</text>
          <text class="dd-txt-ink" x="178" y="418" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Gateway</text>
          <text class="dd-txt-muted" x="178" y="436" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Kunpeng Multi-Agent Data Plane</text>
          <rect class="dd-mask" x="332" y="376" width="204" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="332" y="376" width="204" height="76" rx="20" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="434" y="403" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Story 2: Studio HITL</text>
          <text class="dd-txt-ink" x="434" y="418" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Copilot</text>
          <text class="dd-txt-muted" x="434" y="436" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pydantic + SQL AST + Dual RBAC</text>
          <rect class="dd-mask" x="576" y="376" width="228" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="576" y="376" width="228" height="76" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="690" y="403" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Story 3: Shopee Billing</text>
          <text class="dd-txt-ink" x="690" y="418" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scale-Up</text>
          <text class="dd-txt-muted" x="690" y="436" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">4k to 1k DB Conns and 2k to 5k QPS</text>
          <rect class="dd-mask" x="844" y="376" width="216" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="844" y="376" width="216" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="952" y="403" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Story 4: 4-Phase TanStack</text>
          <text class="dd-txt-ink" x="952" y="418" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query Console</text>
          <text class="dd-txt-muted" x="952" y="436" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ apple-fuyao-sdk Adoption</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Story 5: WildData Suppr AI SaaS, Story 6: Shopee Code Review Governance">
          <rect class="dd-mask" x="312" y="532" width="232" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="312" y="532" width="232" height="88" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="428" y="558" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Story 5: WildData Suppr AI</text>
          <text class="dd-txt-ink" x="428" y="573" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SaaS</text>
          <text class="dd-txt-muted" x="428" y="591" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Kafka/SSE + Freeze-Consume-Rollback</text>
          <text class="dd-txt-muted" x="428" y="604" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ledger</text>
          <rect class="dd-mask" x="584" y="532" width="232" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="584" y="532" width="232" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="700" y="558" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Story 6: Shopee Code Review</text>
          <text class="dd-txt-ink" x="700" y="573" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Governance</text>
          <text class="dd-txt-muted" x="700" y="591" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(-30% Defects, 5 Tech Talks) + Tarro</text>
          <text class="dd-txt-muted" x="700" y="604" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(-50% Errors)</text>
        </g>
        <line class="dd-rule" x1="40" y1="652" x2="1120" y2="652" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="668" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="680" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="688" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="680" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="688" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="680" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="688" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="385" y="680" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="405" y="688" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-store" x="515" y="680" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="535" y="688" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Coverage Cross-Reference Table

| Canonical Story | 0-to-1 Ambiguity | Technical Conflict | Cross-Team Alignment | Incident / Bottleneck | Quality & Culture |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **S1: Fuyao Unified AI Gateway & Workspace Isolation** | **Primary** | Secondary | **Primary** | — | — |
| **S2: Fuyao HITL Copilot & SQL AST Guardrails** | Secondary | **Primary** | Secondary | — | Secondary |
| **S3: Shopee Billing (4k->1k DB, 2k->5k QPS)** | — | Secondary | — | **Primary** | Secondary |
| **S4: Fuyao Studio 4-Phase Migration & SDK Rollout** | — | Secondary | **Primary** | — | **Primary** |
| **S5: WildData Suppr (Kafka/SSE + Credit Ledger)** | **Primary** | — | — | Secondary | — |
| **S6: Shopee Weekly Reviews (-30% Bugs) & Tarro POS** | — | — | Secondary | Secondary | **Primary** |

---

## 3. Four Flagship Verbatim STAR+L+S Scripts

### Template A: Technical Conflict & Principled Trade-Offs
**Prompts Covered**: *"Tell me about a severe technical disagreement with a senior peer or security/product lead."* / *"Tell me about balancing speed of innovation with enterprise risk."*

- **Situation & Tension (45s)**:
  > "While building Fuyao Studio for Apple's Kunpeng multi-agent ecosystem, product stakeholders wanted an autonomous natural-language Copilot capable of provisioning resources, updating OAuth connectors, and modifying RBAC policies immediately so supply-chain teams could onboard agents in minutes instead of filing infra tickets. Conversely, security and platform leads pushed to restrict the Copilot to read-only documentation Q&A, arguing that an LLM generating SQL DDL or RBAC changes created an unacceptable prompt-injection and privilege-escalation vector. Both sides were deadlocked."
- **Architectural & Organizational Action (75s)**:
  > "Instead of picking a watered-down compromise, I wrote a concise RFC reframing the problem: *non-deterministic intent synthesis is safe if and only if execution is gated by deterministic verification and cryptographic human sign-off*. I prototyped a 4-stage pipeline in two days to make the debate concrete:
  > 1. Inject caller-scoped live registry state so the LLM synthesizes a typed JSON `ActionPlan` rather than running freeform commands.
  > 2. Validate proposals through strict Pydantic schemas plus an AST-level PostgreSQL DDL inspector blocking `DROP`, `TRUNCATE`, multi-statement payloads, and raw `GRANT` escalations.
  > 3. Enforce intersection RBAC—bounding actions by *both* the human operator's permissions and the Copilot's role ceiling.
  > 4. Render a canonicalized dry-run diff in React Studio tied to an optimistic registry version lock before execution.
  > Walking both security and product leads through 50 adversarial prompt-injection test cases failing deterministically at the AST/RBAC gate shifted the conversation from opinion to proof."
- **Result, Lesson & Systemic Mechanism (40s)**:
  > "Both leads signed off within the sprint. Onboarding governance tasks dropped from multi-day ticket queues to under two minutes of safe self-service review with zero security incidents. **Lesson**: When senior engineers deadlock between velocity and safety, prose arguments rarely win—a deterministic threat-model matrix paired with an executable guardrail prototype breaks the stalemate immediately. **Systemic Mechanism**: That AST + HITL dry-run pattern became the mandatory template for all mutating control-plane tools across Fuyao."

---

### Template B: Cross-Team Alignment Without Formal Authority
**Prompts Covered**: *"Tell me about driving an architectural standard or migration across multiple teams."* / *"How do you modernize legacy architecture while shipping features?"*

- **Situation & Tension (45s)**:
  > "Across Kunpeng and Fuyao, agent consumer teams and Fuyao Studio engineers were moving fast under tight deadlines. On the SDK/backend side, teams wanted custom artifact endpoints and ad-hoc streaming wrappers; on Fuyao Studio Console, imperative `useEffect` fetches and scattered state slices caused UI race conditions whenever high-volume agent artifacts updated. A 'stop-the-world' rewrite or top-down mandate would have been rejected by partner leads protecting their quarterly roadmaps."
- **Architectural & Organizational Action (75s)**:
  > "I aligned teams using an **adoption-by-ergonomics** strategy across both layers:
  > - First, for backend and agent teams, I packaged W3C OpenTelemetry trace/baggage propagation, keyset cursor pagination, S3 object versioning, and `FuyaoChatModel` LangGraph streaming directly into `apple-fuyao-sdk`. Instead of asking three teams to write 400 lines of boilerplate telemetry and pagination code, adopting our standard **deleted** code from their repos and gave them out-of-the-box CloudWatch EMF latency/cost dashboards.
  > - Second, for Fuyao Studio Console, I authored a **4-phase Strangler-Fig migration plan** to React + TanStack Query: Phase 1 generated typed OpenAPI contracts and query-key factories; Phase 2 migrated read-heavy artifact/registry views using `useInfiniteQuery` over our new backend cursors; Phase 3 wired HITL mutations with optimistic rollback and SSE cache invalidation; Phase 4 retired legacy stores. Every phase shipped behind route boundaries with zero feature freeze."
- **Result, Lesson & Systemic Mechanism (40s)**:
  > "All downstream agent workflows converged onto `apple-fuyao-sdk` and keyset pagination without missing a single product milestone, cutting redundant console network calls by over 60% and eliminating stale-policy UI bugs. **Lesson**: Cross-team mandates breed workarounds; making the paved road the *lowest-friction* path wins voluntary adoption. **Systemic Mechanism**: OpenAPI-to-TypeScript schema checks and OTel baggage propagation were embedded directly into CI templates so new microservices inherit them on day one."

---

### Template C: High-Severity Bottleneck & Production Scale Redesign
**Prompts Covered**: *"Tell me about the hardest production scaling bottleneck or outage risk you resolved."* / *"Tell me about diving deep into system internals."*

- **Situation & Tension (45s)**:
  > "At Shopee, our core Billing Platform sat on the critical path of merchant settlements and promotional campaigns. During mega-sale traffic spikes, our API hit a hard wall at **2,000 QPS** while saturating **4,000 database connections**, triggering lock-wait cascades, elevated p99 latencies, and severe incident risk during peak checkout windows. Naively adding more application pods actually made throughput *worse* by amplifying DB connection thrashing."
- **Architectural & Organizational Action (75s)**:
  > "Rather than vertically scaling database hardware as a band-aid, I led a root-cause profiling investigation across Python/Django, Go services, and MySQL/PostgreSQL internals:
  > 1. Applying **Little's Law** ($L = \lambda \times W$), I proved that 75% of connection hold time wasn't SQL execution—it was application code holding open transactions across synchronous validation RPCs and unbatched row-by-row writes.
  > 2. I redesigned the billing write path to pre-validate outside transactions, coalesced batch inserts, eliminated N+1 ORM lookups via covering composite indexes, and tuned connection pool sizing + PgBouncer/pool lifetimes to match actual CPU core concurrency rather than pod count.
  > 3. We rolled out the refactored hot path behind shadow traffic comparison and canary percentages to guarantee 100% cent-for-cent financial parity."
- **Result, Lesson & Systemic Mechanism (40s)**:
  > "Database connections dropped **75% from 4,000 down to 1,000**, while sustained API throughput **more than doubled from 2,000 to 5,000 QPS** with flat tail latency across major shopping festivals. **Lesson**: High connection counts are almost always a symptom of transaction boundary leaks, not insufficient DB capacity—a lesson I later applied directly when decoupling 60-second LLM SSE streams from PostgreSQL pools in Fuyao. **Systemic Mechanism**: I instituted **weekly architectural code reviews** focused on transaction scope and query plans—reducing deployment defects by **30%**—and delivered **5 engineering tech talks** to codify these performance patterns across teams."

---

### Template D: 0-to-1 Ambiguity & End-to-End Commercial Ownership
**Prompts Covered**: *"Tell me about taking an ambiguous 0-to-1 product from concept to production."* / *"Tell me about designing for business unit economics, not just tech."*

- **Situation & Tension (45s)**:
  > "Joining WildData as Technical Partner to build **Suppr**—an AI-powered academic literature search, document translation, and deep research report platform—we started with a high-level business goal and zero infrastructure. The core tension was architectural and financial: translating 80-page PDFs and generating multi-stage research reports takes 30 seconds to several minutes, upstream LLM APIs fail or time out unpredictably, and users were paying real money via WeChat Pay and Alipay. Synchronous HTTP requests would time out, while naive upfront point deduction would cause angry chargebacks whenever an upstream AI job failed."
- **Architectural & Organizational Action (75s)**:
  > "I architected the entire stack on Tencent Cloud Kubernetes (TKE, EdgeOne, Helm, Orbit CD) around three decoupled pillars:
  > 1. **Independent API vs. Worker Autoscaling**: Stateless Java 21 / Spring Boot 3 API pods handled low-latency search and SSE progress streams, while heavy PDF translation and report synthesis ran on Kafka-backed worker pools scaled on consumer lag.
  > 2. **Two-Phase Point Ledger (`Freeze -> Consume -> Rollback`)**: Before enqueueing a Kafka AI job, we atomically *froze* user credits in MySQL/Redis; only upon verified S3 artifact delivery did the ledger *consume* the frozen balance, whereas dead-letter failures triggered automatic *rollback* refunds.
  > 3. **Idempotent Payment Webhooks**: Engineered state-machine transitions keyed on upstream transaction IDs with distributed locks so duplicate WeChat Pay / Alipay retry callbacks could never double-mint credits."
- **Result, Lesson & Systemic Mechanism (40s)**:
  > "We launched Suppr from zero to a revenue-generating commercial SaaS serving thousands of researchers with zero ledger discrepancies across payment retries and model outages. **Lesson**: In commercial AI products, **billing state machines and async job idempotency** are first-class product features, not back-office afterthoughts. **Systemic Mechanism**: Standardized Helm/Orbit CD deployment pipelines and dead-letter reconciliation jobs allowed small engineering headcount to operate multi-service K8s infrastructure with minimal on-call toil."

---

### Bar-Raiser Adversarial Follow-Up Drills
Be ready when a Principal Bar-Raiser interrupts with:
1. **"What specifically did *you* do versus the rest of the team?"**
   - *Rule*: Never hide behind `"we"`. Answer crisply: *"Three engineers owned individual domain connectors and UI views; **I personally** authored the Responses API SSE backpressure engine, the Pydantic + SQL AST guardrail validator, and the 4-phase TanStack Query migration RFC, and reviewed the PRs establishing the pattern."*
2. **"Tell me about a mistake or architectural call you got wrong."**
   - *High-Signal Answer*: Pick a **real technical trade-off**, never a fake humblebrag (*"I worked too hard"*). Example: *"Early in Fuyao Studio Copilot, we injected dynamic registry metadata into the system prompt for simplicity, which inadvertently invalidated upstream prompt caches as workspace sizes grew. Catching that in our OTel/EMF token metrics taught me to treat prompt-prefix ordering (`tools -> system -> volatile user context`) as a first-class architectural contract from day one."*

---

## 4. High-Leverage Reverse-Interview Questions (Staff Signal)

The questions you ask in the final 5 minutes reveal your operating altitude.

| Interviewer Persona | High-Signal Question to Ask | What Red Flags Sound Like |
| :--- | :--- | :--- |
| **Peer Staff / Principal Engineer** | *"What is the biggest cross-team architectural bottleneck in your AI/platform stack right now that nobody has had the bandwidth or mandate to untangle?"* | Vague answers or "we don't really have tech debt"—signals either low candor or siloed IC scope |
| **Hiring Manager** | *"Looking 6 months out, what concrete organizational or platform outcome separates a 'solid L6 hire' from an 'exceptional L6 hire' in this role?"* | Pure feature-ticket velocity answers instead of platform adoption, reliability, or cross-team leverage |
| **Director / VP of Engineering** | *"How do you currently govern the trade-off between product teams moving fast with their own LLM prompts/vendors versus standardizing on shared platform guardrails and unit economics?"* | No FinOps visibility or every product team building shadow gateways with zero executive backing |

---

## 5. 2027 Compensation Landscape & Negotiation Playbook

### 2027 Target Market Benchmarks (9+ YoE Senior+ / Staff AI & Platform)

> *Note: Figures below reflect 2027 total annual compensation ranges (Base + Target Bonus + Annualized Liquid Equity) for strong L5+ / L6 Staff AI Platform & Full-Stack Infrastructure profiles. Always evaluate **post-tax + hourly-adjusted purchasing power**.*

| Employment Track | Typical Base Range | Annualized Equity / Bonus | Total Annual Comp (TC) | Core Structural Pros & Watchouts |
| :--- | :--- | :--- | :--- | :--- |
| **1. Tier-1 Foreign MNC FTE (Shanghai / Beijing)**<br/>*(US/EU Cloud, AI, FinTech, Hardware R&D)* | `CNY 750k to 1.15M` | `CNY 350k to 850k` (Public USD RSUs + 13–15m + Bonus) | `CNY 1.15M to 2.0M+` | Liquid USD public stock, 12% full supplemental housing fund, sustainable 40–45h engineering culture, strong `N+1`/`N+3` legal protections |
| **2. Top China Frontier AI Lab / Big Tech (P8 / 3-2)**<br/>*(Foundation Model Labs & Mega-Platforms)* | `CNY 850k to 1.30M` | `CNY 400k to 1.10M` (Cash bonus + RSUs / Options) | `CNY 1.30M to 2.40M` | Highest domestic cash upside & massive GPU/QPS scale; **discount pre-IPO paper options by 50%–70%** and divide TC by actual weekly hours (55–65h) |
| **3. Singapore Regional HQ FTE (EP Relocation)**<br/>*(Global FinTech, AI Infra, Regional Big Tech)* | `SGD 180k to 250k` | `SGD 60k to 150k` (RSU + AWS/Bonus) | `SGD 240k to 400k` | **11%–15% effective income tax** (massive net-cash retention advantage), global mobility hub; factor in `SGD 4k to 5.5k/month` housing cost |
| **4. Global Remote Staff IC (USD via EOR / Contractor)**<br/>*(US/Global AI Startups & DevTools, Series B–D)* | `USD 170k to 240k` | `USD 40k to 120k` (Equity / Profit Share) | `USD 210k to 340k` | Geographic arbitrage + async ownership; scrutinize runway (>24 months cash) and liquid base vs. illiquid early-stage options |

### Risk-Adjusted & Tax-Adjusted Valuation Formula

Never compare raw headline numbers across tracks. Compute **Risk-Adjusted Net Annual Value ($\text{NAV}$)** before choosing:

$$\text{NAV} = \left(\text{Base} + \text{Guaranteed Months} + \frac{\text{SignOn}}{2}\right)(1 - \tau) + (\text{Bonus} \times p_{\text{payout}})(1 - \tau) + (\text{Equity}_{\text{yr}} \times d_{\text{liquidity}})(1 - \tau_{\text{eq}})$$

Where:
- $\tau$: Effective income tax rate ($\approx 0.13$ in Singapore vs. $\approx 0.28\text{--}0.35$ blended in Shanghai/Beijing after housing-fund & special deductions).
- $d_{\text{liquidity}}$: Liquidity discount factor = **$1.0$** for public NYSE/NASDAQ RSUs, **$0.65$** for late-stage liquid tender-offer unicorns, and **$0.25\text{--}0.40$** for early pre-IPO options without secondary buybacks.

---

### End-to-End Negotiation State Machine

```html preview title="End-to-End Negotiation State Machine"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>End-to-End Negotiation State Machine</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Interviews</p>
    <h1>End-to-End Negotiation State Machine</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-staff-behavioral-and-compensation-1-title 03-staff-behavioral-and-compensation-1-desc">
        <title id="03-staff-behavioral-and-compensation-1-title">End-to-End Negotiation State Machine</title>
        <desc id="03-staff-behavioral-and-compensation-1-desc">Steps diagram for End-to-End Negotiation State Machine illustrating relationships across Stage 1: Recruiter Intro Screen Deflect Exact Numbers -&gt; Confirm Band Alignment, Stage 2: Staggered Onsite Execution Cluster Tier-1</desc>
        <defs>
          <pattern id="03-staff-behavioral-and-compensation-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-staff-behavioral-and-compensation-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-staff-behavioral-and-compensation-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-staff-behavioral-and-compensation-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-staff-behavioral-and-compensation-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-staff-behavioral-and-compensation-1-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="88" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="272" y="188" width="184" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="456" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="4" data-index="4" data-focal="true" x="640" y="188" width="184" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="640" y1="188" x2="824" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="640" y1="236" x2="824" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="824" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="6" data-index="6" x="1008" y="188" width="184" height="48" fill="rgba(45,49,66,0.09)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: : Recruiter Intro Scr…">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="180" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="180" y1="128" x2="180" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="180" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="180" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="168" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="180" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">: Recruiter Intro Scr…</text>
          <text class="dd-txt-muted" x="180" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Deflect Exact Numbers -&gt;</text>
          <text class="dd-txt-muted" x="180" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Confirm Band Alignment</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: : Staggered Onsite Ex…">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="364" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="364" y1="128" x2="364" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="364" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="364" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="352" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="364" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">: Staggered Onsite Ex…</text>
          <text class="dd-txt-muted" x="364" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cluster Tier-1 Loops Within</text>
          <text class="dd-txt-muted" x="364" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">10-Day Window</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: : Verbal Pass and Lev…">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="548" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="548" y1="128" x2="548" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="548" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="548" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="536" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="548" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">: Verbal Pass and Lev…</text>
          <text class="dd-txt-muted" x="548" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Confirm L6 / Staff Level</text>
          <text class="dd-txt-muted" x="548" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Before Talking Numbers</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: : Receive Initial Wri…">
          <text class="dd-txt-accent" data-role="number" data-step="4" x="732" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-accent" x1="732" y1="128" x2="732" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="732" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="4" data-focal="true" cx="732" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="720" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-accent" x="732" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">: Receive Initial Wri…</text>
          <text class="dd-txt-muted" x="732" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pause 24-48h -&gt; Never Accept</text>
          <text class="dd-txt-muted" x="732" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or Reject Live on Phone</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: : Multi-Lever Counter…">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="916" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="916" y1="128" x2="916" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="916" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="916" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="904" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="916" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">: Multi-Lever Counter…</text>
          <text class="dd-txt-muted" x="916" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Anchor High on Total Value +</text>
          <text class="dd-txt-muted" x="916" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Trade Base/RSU/Sign-On</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: : Final Written Offer…">
          <text class="dd-txt-muted" data-role="number" data-step="6" x="1100" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">06</text>
          <line class="dd-line-muted" x1="1100" y1="128" x2="1100" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1100" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="6" cx="1100" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1088" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878" /></svg>
          <text class="dd-txt-ink" x="1100" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">: Final Written Offer…</text>
          <text class="dd-txt-muted" x="1100" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Audit Vesting Schedule,</text>
          <text class="dd-txt-muted" x="1100" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Probation, Severance, IP Cl…</text>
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

---

### Word-for-Word Scripts for High-Pressure Scenarios

#### Scenario 1: Early Recruiter Pressing for Current Salary & Expected Package
*Context*: In China and APAC markets, recruiters routinely ask for current base/payslips on call #1. Giving a hard target too early either prices you out before they see your Staff value or caps your offer at `+15%` over current pay instead of top-of-band L6.

> **Script**:
> *"Right now my priority is making sure there's a strong mutual match at the Staff / Senior+ platform scope—especially around LLM gateway infrastructure and distributed systems scale. My current structure mixes base, project incentives, and benefits that don't map 1-to-1 to a direct FTE RSU package, so I prefer to let the interview loop calibrate my exact level first. That said, to make sure we're respectful of each other's time, could you share the approved total compensation band for this level?"*
>
> *(If pressed a second time for a concrete number)*:
> *"For the roles I'm actively interviewing for at the Staff AI Platform tier, total annual packages are clustering in the `[insert top-quartile market range, e.g., CNY 1.5M to 1.9M / SGD 280k to 340k]` range depending on the cash-to-RSU mix. I'm very flexible on structure—base, RSUs, and sign-on—for the right architectural scope."*

#### Scenario 2: Defending Against a "Senior+ (High L5)" Down-Level Offer
*Context*: The team loved you, wants to hire you immediately, and pitches *"High L5 with fast-track promo to L6 in 12 months."* (In reality, internal promos usually take 18–30 months due to quota caps.)

> **Script**:
> *"I really enjoyed meeting the team and I'm excited about the roadmap around [specific platform problem]. Looking closely at the scope we discussed with [Hiring Manager/Director]—specifically owning cross-team gateway standards, multi-agent governance, and mentoring across teams—that maps directly to the multi-team platform scope I'm already delivering on Fuyao and Kunpeng. Re-entering at L5 creates a structural gap in both mandate and equity band. What specific signal from the loop held back an L6 calibration? I'd gladly do a focused 30-minute architectural follow-up with [Director/Principal] if needed so we can land cleanly at L6 from day one."*

#### Scenario 3: Countering When Base Salary Hits the HR Band Ceiling
*Context*: Foreign MNCs often have rigid HR base-salary caps per grade, **but** have 25%–50% discretionary headroom in **initial RSU grant** and **Year-1 / Year-2 Sign-On Bonuses** (which require only VP/Finance one-time approval, not permanent payroll band exceptions).

> **Script**:
> *"Thank you for putting together a strong initial offer—the team and technical direction are my top choice. Looking at the overall market and a competing AI infrastructure opportunity I'm evaluating near `[Anchor X]`, there's roughly a `[15%–20%]` gap in Year-1 and Year-2 total value. I completely understand `[Base Y]` is near the top of the base band for this grade. If we can keep base at `[Base Y]`, increase the initial RSU grant by `[USD 40k–60k]` over four years, and add a `[CNY 150k / SGD 25k]` Year-1 sign-on bonus to bridge transition timing, I am ready to sign this week and withdraw from my other loops."*

#### Scenario 4: Handling Exploding Deadlines ("You have 48 hours to decide")
> **Script**:
> *"Choosing my next 4-to-5-year engineering home is a major commitment, and I never sign an offer I'm not 100% committed to honoring. I have a final executive round wrapping up on `[Date + 5 business days]`. Extending our decision date to `[Next Tuesday]` lets me close out my obligations professionally and make a fully informed commitment without rushing. Can we align on `[Next Tuesday]` at 5 PM?"*

---

## 6. Pre-Signature Contract & Relocation Audit Checklist

Before signing any final employment agreement (China Foreign MNC FTE, Singapore EP, or Global EOR), verify every clause in writing:

- [ ] **Equity Vesting Mechanics**: Confirm cliff length (**0-month cliff** or **1-year cliff**? Front-loaded `35/30/20/15` vs. even `25/25/25/25` vs. back-loaded `5/15/40/40`?), grant price date, and annual refresher eligibility date (ensure joining in Q4 does not forfeit the next cycle's refresher!).
- [ ] **Sign-On Clawback Terms**: Ensure sign-on clawback is **pro-rated monthly** over 12 months (never a 100% cliff clawback at month 11) and waived in the event of involuntary layoff/role elimination.
- [ ] **China FTE Specifics**: Verify base x guaranteed months (`12m` vs. `13m`/`14m` written in contract vs. "discretionary"), probation salary parity (`100%` pay during probation, not `80%`), social insurance & housing fund contribution base (uncapped up to city statutory ceiling at `12% + 12%`), and non-compete scope (avoid broad 24-month industry-wide non-competes paid at 30% base).
- [ ] **Singapore Relocation Specifics**: Confirm employer sponsorship of **Employment Pass (EP)** + Dependant's Pass if applicable, one-way business/economy flight + shipping allowance, 30 days serviced-apartment temporary housing, and tax equalization / local entity payroll start date.
- [ ] **IP & Personal Open-Source Carve-Out**: Ensure your personal GitHub portfolio (`yongjinhuang.github.io`) and prior open-source repositories are listed on the **Prior Inventions Disclosure Exhibit** before day one.

---

### Return to Playbook Hub
Review the complete 4-week sprint schedule and readiness gates in [00-README.md](00-README.md), or revisit technical architecture drills in [01-FUYAO-GATEWAY-MULTI-AGENT-DEFENSE.md](01-FUYAO-GATEWAY-MULTI-AGENT-DEFENSE.md) and [02-AI-SYSTEM-DESIGN-ROUNDS-2027.md](02-AI-SYSTEM-DESIGN-ROUNDS-2027.md).
