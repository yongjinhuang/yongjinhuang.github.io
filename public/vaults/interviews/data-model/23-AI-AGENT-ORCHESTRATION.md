# Data Model: AI Agent Orchestration Platform

An AI agent orchestration platform manages the lifecycle of autonomous agents that use LLMs and tools to complete complex tasks. The data model must track agent configurations, task execution with full step-level observability, tool invocations, vector-based memory, and safety guardrails -- all while maintaining token and cost accounting.

## High-Level Architecture

```html preview title="High-Level Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>High-Level Architecture</title>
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
      max-width: 1236px;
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
    svg { display: block; width: 100%; min-width: 1236px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1236 1740" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="23-ai-agent-orchestration-0-0-title 23-ai-agent-orchestration-0-0-desc">
        <title id="23-ai-agent-orchestration-0-0-title">High-Level Architecture</title>
        <desc id="23-ai-agent-orchestration-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across User / Client, API Gateway, Agent Orchestrator, agents PostgreSQL and 9 related components.</desc>
        <defs>
          <pattern id="23-ai-agent-orchestration-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="23-ai-agent-orchestration-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="23-ai-agent-orchestration-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="23-ai-agent-orchestration-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="23-ai-agent-orchestration-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#23-ai-agent-orchestration-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="516" y="1040" width="204" height="632" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="528" y="1044" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="562" y="1053" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REACT LOOP</text>
        <path class="dd-line-muted" d="M 620,140 V 176 H 624 V 244" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 616,308 V 336 Q 616,344 624,344 H 638 Q 646,344 646,352 V 428" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#23-ai-agent-orchestration-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 564,492 V 520 Q 564,528 556,528 H 208 Q 200,528 200,536 V 692" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 587,492 V 536 Q 587,544 579,544 H 412 Q 404,544 404,552 V 692" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 609,492 V 560 H 612 V 692" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 631,492 V 568 Q 631,576 639,576 H 814 Q 822,576 822,584 V 692" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 628,1132 V 1164 Q 628,1168 624,1168 H 624 Q 620,1168 620,1172 V 1236" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 620,1300 V 1329 Q 620,1336 613,1336 H 613 Q 606,1336 606,1343 V 1404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 618,1472 V 1500 Q 618,1508 626,1508 H 635 Q 643,1508 643,1516 V 1592" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 597,1592 V 1532 Q 597,1524 589,1524 H 112 Q 104,1524 104,1516 V 992 Q 104,984 112,984 H 595 Q 603,984 603,992 V 1068" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 826,760 V 788 Q 826,796 834,796 H 1124 Q 1132,796 1132,804 V 992 Q 1132,1000 1124,1000 H 657 Q 649,1000 649,1008 V 1068" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 653,492 V 584 Q 653,592 661,592 H 816 a 6,6 0 0,1 12,0 H 1051 Q 1059,592 1059,600 V 692" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 676,492 V 600 Q 676,608 684,608 H 816 a 6,6 0 0,1 12,0 H 1053 a 6,6 0 0,1 12,0 H 1140 Q 1148,608 1148,616 V 804 Q 1148,812 1140,812 H 1138 a 6,6 0 0,0 -12,0 H 628 Q 620,812 620,820 V 880" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1013,692 V 632 Q 1013,624 1005,624 H 828 a 6,6 0 0,0 -12,0 H 618 a 6,6 0 0,0 -12,0 H 410 a 6,6 0 0,0 -12,0 H 206 a 6,6 0 0,0 -12,0 H 96 Q 88,624 88,616 V 368 Q 88,360 96,360 H 586 Q 594,360 594,368 V 428" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 616,308 V 336 Q 616,344 624,344 H 638 Q 646,344 646,352 V 428"/>
        <rect class="dd-mask" x="632" y="204" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="668" y="213" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SUBMIT TASK</text>
        <rect class="dd-mask" x="500" y="605" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="550" y="614" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SIMILARITY SEAR…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: User / Client, API Gateway">
          <rect class="dd-mask" x="544" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="544" y="76" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="552" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="568" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="620" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User / Client</text>
          <rect class="dd-mask" x="544" y="244" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="544" y="244" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="552" y="250" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="568" y="259" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="620" y="287" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Agent Orchestrator">
          <rect class="dd-mask" x="536" y="428" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="536" y="428" width="168" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="544" y="434" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="558" y="443" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="620" y="471" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent Orchestrator</text>
          <text class="dd-wm-accent" x="696" y="486" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: agents, guardrails, tools Registry">
          <rect class="dd-mask" x="124" y="692" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="124" y="692" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="132" y="698" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="146" y="707" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="200" y="729" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">agents</text>
          <text class="dd-txt-muted" x="200" y="747" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL</text>
          <rect class="dd-mask" x="328" y="692" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="328" y="692" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="336" y="698" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="350" y="707" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="404" y="729" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">guardrails</text>
          <text class="dd-txt-muted" x="404" y="747" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL</text>
          <rect class="dd-mask" x="532" y="692" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="532" y="692" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="540" y="698" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="554" y="707" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="608" y="729" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">tools Registry</text>
          <text class="dd-txt-muted" x="608" y="747" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL</text>
          <rect class="dd-mask" x="736" y="692" width="172" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="736" y="692" width="172" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="744" y="698" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="758" y="707" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="822" y="729" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">LLM Service</text>
          <text class="dd-txt-muted" x="822" y="747" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Primary / Fallback Model</text>
          <rect class="dd-mask" x="960" y="692" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="960" y="692" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="968" y="698" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="982" y="707" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="1036" y="729" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">memory_chunks</text>
          <text class="dd-txt-muted" x="1036" y="747" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Vector DB / pgvector</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: tasks + task_steps">
          <rect class="dd-mask" x="536" y="880" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="536" y="880" width="168" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="544" y="886" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="558" y="895" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="620" y="917" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">tasks + task_steps</text>
          <text class="dd-txt-muted" x="620" y="935" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Think Step">
          <rect class="dd-mask" x="544" y="1068" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="544" y="1068" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="552" y="1074" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="566" y="1083" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="620" y="1111" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Think Step</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Tool Call Step">
          <rect class="dd-mask" x="544" y="1236" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="544" y="1236" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="552" y="1242" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="566" y="1251" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="620" y="1279" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tool Call Step</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Tool Execution">
          <rect class="dd-mask" x="532" y="1404" width="172" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="532" y="1404" width="172" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="540" y="1410" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="554" y="1419" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="618" y="1441" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tool Execution</text>
          <text class="dd-txt-muted" x="618" y="1459" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">function / api / sandbox</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Tool Result Step">
          <rect class="dd-mask" x="544" y="1592" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="544" y="1592" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="552" y="1598" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="566" y="1607" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="620" y="1635" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tool Result Step</text>
        </g>
        <line class="dd-rule" x1="40" y1="1688" x2="1196" y2="1688" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1704" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1716" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1716" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1716" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1716" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-optional" x="495" y="1716" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="515" y="1724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

---

## Table Responsibilities

| Table             | Purpose                                                   | Storage                        | Key Characteristic                                            |
| ----------------- | --------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------- |
| **agents**        | Versioned agent blueprints, model routing, and budgets    | PostgreSQL                     | Immutable per `(agent_id, version)` for reproducible A/B runs |
| **tools**         | Reusable tool definitions, JSON schemas, and rate limits  | PostgreSQL                     | Shared registry decoupled from individual agent definitions   |
| **guardrails**    | Input/output safety policies (PII, injection, toxicity)   | PostgreSQL                     | Evaluated synchronously before LLM entry and before return    |
| **tasks**         | Top-level user task lifecycle, token usage, and cost      | PostgreSQL                     | State-machine driven with rolled-up token/cost accounting     |
| **task_steps**    | Append-only ReAct execution trace (`think`/`tool_call`)   | PostgreSQL (partitioned)       | Immutable step-by-step observability for replay and debugging |
| **memory_chunks** | Short-term, episodic, and semantic agent memory vectors   | PostgreSQL (`pgvector`) / Milvus | HNSW vector index filtered by `agent_id` and `memory_type`  |

---

## Detailed Field Descriptions

### agents (PostgreSQL)

| Column          | Type         | Constraints                  | Why It Exists                                                                                                 |
| --------------- | ------------ | ---------------------------- | ------------------------------------------------------------------------------------------------------------- |
| agent_id        | UUID         | PK (composite with version)  | Stable logical identifier across prompt and tool iterations.                                                  |
| version         | INT          | PK (composite), NOT NULL     | Enables side-by-side A/B testing of prompt/model changes without mutating in-flight tasks.                    |
| name            | VARCHAR(255) | NOT NULL                     | Human-readable agent name shown in orchestration dashboards.                                                  |
| system_prompt   | TEXT         | NOT NULL                     | Core instructions and persona injected at the start of every task context window.                             |
| primary_model   | VARCHAR(100) | NOT NULL                     | Default frontier LLM (e.g., `claude-sonnet-4-5`) used while estimated usage stays within `token_budget`.      |
| fallback_model  | VARCHAR(100) | NOT NULL                     | Lower-cost or higher-quota model selected when context approaches `token_budget` or primary model rate-limits.|
| tool_ids        | `UUID[]`     | NOT NULL, DEFAULT `'{}'`     | Whitelist of tools from the `tools` registry this agent version is permitted to invoke.                       |
| memory_config   | JSONB        | NOT NULL                     | Controls retrieval `top_k`, similarity threshold, and retention TTLs per `memory_type`.                       |
| guardrail_id    | UUID         | FK -> guardrails.guardrail_id| Links the safety policy applied to both user inputs and final agent responses.                                |
| token_budget    | INT          | NOT NULL, CHECK (`> 0`)      | Hard ceiling on cumulative tokens per task before switching to `fallback_model` or halting the ReAct loop.    |
| is_active       | BOOLEAN      | NOT NULL, DEFAULT true       | Allows deprecating an agent version without breaking historical `tasks` references.                           |
| created_at      | TIMESTAMP    | NOT NULL                     | Audit timestamp for version rollout tracking.                                                                 |

**Why composite `(agent_id, version)` instead of overwriting prompts in place?** Prompt tweaks routinely alter tool-calling behavior and cost by 2-5x. Immutable versions let `tasks` pin the exact configuration they started with and allow offline evaluation across versions.

### tools (PostgreSQL)

| Column             | Type                                | Constraints        | Why It Exists                                                                                            |
| ------------------ | ----------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------- |
| tool_id            | UUID                                | PK                 | Globally unique identifier referenced by `agents.tool_ids` and `task_steps.tool_id`.                     |
| name               | VARCHAR(128)                        | UNIQUE, NOT NULL   | Function identifier exposed to the LLM tool-use API (e.g., `web_search`, `sql_read_query`).              |
| execution_type     | ENUM('function', 'api', 'sandbox')  | NOT NULL           | Determines runtime isolation: in-process function, outbound HTTP call, or isolated microVM/container.    |
| endpoint_or_ref    | VARCHAR(512)                        | NOT NULL           | Target URL, internal RPC target, or sandbox image digest invoked by the executor.                        |
| input_schema_json  | JSONB                               | NOT NULL           | JSON Schema sent to the LLM and used by the orchestrator to validate tool arguments before execution.    |
| output_schema_json | JSONB                               | NULLABLE           | Expected return shape used to truncate or sanitize oversized tool outputs before context injection.      |
| timeout_ms         | INT                                 | NOT NULL           | Prevents a hung external API from blocking an agent worker indefinitely.                                 |
| rate_limit         | INT                                 | NOT NULL           | Max invocations per minute (enforced via Redis) so a looping agent cannot DoS downstream services.       |
| requires_approval  | BOOLEAN                             | DEFAULT false      | Pauses the task (`waiting_human`) before executing side-effecting tools such as sending emails or writes.|

### guardrails (PostgreSQL)

| Column            | Type                                               | Constraints | Why It Exists                                                                                      |
| ----------------- | -------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------- |
| guardrail_id      | UUID                                               | PK          | Unique policy identifier shared across agents in the same trust tier.                              |
| name              | VARCHAR(128)                                       | NOT NULL    | Policy name (e.g., `customer-facing-strict`, `internal-dev-permissive`).                           |
| input_rules_json  | JSONB                                              | NOT NULL    | Prompt-injection classifiers, blocked topics, and max input length validated prior to step 1.      |
| output_rules_json | JSONB                                              | NOT NULL    | PII regex/NER detectors, toxicity score thresholds, and groundedness checks run before completion. |
| fallback_action   | ENUM('reject', 'retry', 'redact', 'safe_response') | NOT NULL    | Deterministic remediation strategy when an input or output rule trips.                             |
| updated_at        | TIMESTAMP                                          | NOT NULL    | Tracks policy updates for compliance audits.                                                       |

### tasks (PostgreSQL)

| Column        | Type                                                                       | Constraints              | Why It Exists                                                                                           |
| ------------- | -------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| task_id       | UUID                                                                       | PK                       | Correlation ID returned immediately (`202 Accepted`) to the caller for polling or SSE streaming.        |
| user_id       | UUID                                                                       | NOT NULL, INDEX          | Tenant/user owner for per-user cost caps and memory scoping.                                            |
| agent_id      | UUID                                                                       | FK -> agents, NOT NULL   | Target agent family executing this task.                                                                |
| agent_version | INT                                                                        | FK -> agents, NOT NULL   | Exact agent version pinned at task submission time.                                                     |
| status        | ENUM('queued', 'running', 'waiting_human', 'completed', 'failed', 'cancelled') | NOT NULL, INDEX      | Lifecycle state machine driving worker scheduling and UI status indicators.                             |
| input_json    | JSONB                                                                      | NOT NULL                 | Structured user prompt, attachments, and runtime variables.                                             |
| output_json   | JSONB                                                                      | NULLABLE                 | Final validated response and structured artifacts; null until `completed`.                              |
| total_tokens  | INT                                                                        | NOT NULL, DEFAULT 0      | Sum of `prompt_tokens + completion_tokens` across all `task_steps` for budget enforcement.              |
| total_cost    | DECIMAL(10,6)                                                              | NOT NULL, DEFAULT 0      | Exact USD cost computed from per-step model pricing; supports sub-cent accounting without float drift.  |
| created_at    | TIMESTAMP                                                                  | NOT NULL, INDEX          | Submission timestamp used for queue latency SLAs.                                                       |
| completed_at  | TIMESTAMP                                                                  | NULLABLE                 | Terminal timestamp used to calculate end-to-end wall-clock duration.                                    |

### task_steps (PostgreSQL, Append-Only)

| Column            | Type                                                                 | Constraints            | Why It Exists                                                                                            |
| ----------------- | -------------------------------------------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------- |
| step_id           | UUID                                                                 | PK                     | Unique identifier for each atomic event in the ReAct loop.                                               |
| task_id           | UUID                                                                 | FK -> tasks, INDEX     | Groups all steps of an execution; composite index `(task_id, step_index)` reconstructs the trace fast.   |
| step_index        | INT                                                                  | NOT NULL               | Strict 0-based ordering within a task (`think` -> `tool_call` -> `tool_result` -> ...).                  |
| step_type         | ENUM('think', 'tool_call', 'tool_result', 'guardrail', 'final_answer') | NOT NULL             | Distinguishes LLM reasoning turns from external tool I/O and guardrail verdicts.                         |
| model_used        | VARCHAR(100)                                                         | NULLABLE               | Records whether `primary_model` or `fallback_model` served this step; null for pure `tool_result` rows.  |
| tool_id           | UUID                                                                 | FK -> tools, NULLABLE  | Populated on `tool_call` and `tool_result` steps for per-tool latency/error analytics.                   |
| payload_json      | JSONB                                                                | NOT NULL               | Immutable capture of reasoning text, validated tool arguments, or raw tool output.                       |
| prompt_tokens     | INT                                                                  | NOT NULL, DEFAULT 0    | Input tokens billed on LLM steps; grows across turns as conversation history accumulates.                |
| completion_tokens | INT                                                                  | NOT NULL, DEFAULT 0    | Output tokens billed on LLM steps (weighted higher in model pricing).                                    |
| latency_ms        | INT                                                                  | NOT NULL               | Step duration in milliseconds to pinpoint whether slowness comes from LLM inference or slow tools.       |
| created_at        | TIMESTAMP                                                            | NOT NULL               | Timestamp for timeline waterfall rendering.                                                              |

**Why separate `task_steps` from `tasks`?** A single agent task can execute 5 to 40 ReAct iterations. Storing each step as an append-only row allows live streaming of intermediate thoughts/tool calls to the UI, crash recovery from the last completed `step_index`, and granular attribution of token spikes.

### memory_chunks (Vector DB / `pgvector`)

| Column           | Type                                        | Constraints            | Why It Exists                                                                                           |
| ---------------- | ------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------- |
| chunk_id         | UUID                                        | PK                     | Unique memory record identifier.                                                                        |
| agent_id         | UUID                                        | NOT NULL, INDEX        | Pre-filter key so an agent only recalls memories belonging to its own domain.                           |
| user_id          | UUID                                        | NOT NULL, INDEX        | Isolates memories per end-user to prevent cross-tenant context leakage.                                 |
| source_task_id   | UUID                                        | FK -> tasks, NULLABLE  | Provenance link back to the task that distilled and wrote this memory.                                  |
| memory_type      | ENUM('short_term', 'episodic', 'semantic')  | NOT NULL, INDEX        | Separates ephemeral session context (`short_term`), past task summaries (`episodic`), and facts (`semantic`).|
| content          | TEXT                                        | NOT NULL               | Plaintext summary injected into the LLM prompt when retrieved.                                          |
| embedding        | VECTOR(1536)                                | NOT NULL, HNSW INDEX   | Dense vector representation queried via cosine similarity during step 4 (memory retrieval).             |
| importance_score | FLOAT                                       | NOT NULL, DEFAULT 0.5  | Combines with cosine similarity and recency decay to rank top-k memories.                               |
| expires_at       | TIMESTAMP                                   | NULLABLE               | Auto-evicts `short_term` working memories while keeping `semantic` facts persistent (`NULL`).           |
| created_at       | TIMESTAMP                                   | NOT NULL               | Used for time-decay weighting so recent episodic memories outrank stale ones.                           |

---

## ER Diagram

```html preview title="ER Diagram"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ER Diagram</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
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
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1000px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 960px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">Data Model · Interviews</p>
    <h1>ER Diagram</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1220" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="23-ai-agent-orchestration-1-1-title 23-ai-agent-orchestration-1-1-desc">
        <title id="23-ai-agent-orchestration-1-1-title">ER Diagram</title>
        <desc id="23-ai-agent-orchestration-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across guardrails, agents, tasks, task_steps and 2 related components.</desc>
        <defs>
          <pattern id="23-ai-agent-orchestration-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="23-ai-agent-orchestration-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="23-ai-agent-orchestration-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="23-ai-agent-orchestration-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="23-ai-agent-orchestration-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#23-ai-agent-orchestration-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 344,232 V 264 Q 344,272 352,272 H 456 Q 464,272 464,280 V 332" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#23-ai-agent-orchestration-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 434,536 V 548 Q 434,556 442,556 H 460 Q 468,556 468,564 V 616" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#23-ai-agent-orchestration-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 438,820 V 832 Q 438,840 430,840 H 322 Q 314,840 314,848 V 932" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#23-ai-agent-orchestration-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 576,252 V 280 Q 576,288 584,288 H 684 Q 692,288 692,296 V 848 Q 692,856 684,856 H 382 Q 374,856 374,864 V 932" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#23-ai-agent-orchestration-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 498,820 V 864 Q 498,872 506,872 H 538 Q 546,872 546,880 V 932" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#23-ai-agent-orchestration-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 494,536 V 564 Q 494,572 502,572 H 700 Q 708,572 708,580 V 880 Q 708,888 700,888 H 614 Q 606,888 606,896 V 932" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#23-ai-agent-orchestration-1-1-arrow)"/>
        <rect class="dd-mask" x="354" y="253" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="404" y="262" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· GOVERNS INPUT…</text>
        <rect class="dd-mask" x="476" y="580" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="526" y="589" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· EXECUTES AS (…</text>
        <rect class="dd-mask" x="326" y="847" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="376" y="856" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RECORDS ORDER…</text>
        <rect class="dd-mask" x="700" y="566" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="750" y="575" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· INVOKED IN TO…</text>
        <rect class="dd-mask" x="554" y="896" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="604" y="905" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· DISTILLS EPIS…</text>
        <rect class="dd-mask" x="716" y="724" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="766" y="733" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RECALLS SCOPE…</text>
        <rect class="dd-mask" x="248" y="64" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="248" y="64" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="248" y1="108" x2="440" y2="108" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="260" y="79" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="260" y="98" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">guardrails</text>
        <text class="dd-txt-ink" x="260" y="124" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID guardrail_id PK</text>
        <text class="dd-txt-ink" x="260" y="142" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="260" y="160" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB input_rules_json</text>
        <text class="dd-txt-ink" x="260" y="178" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB output_rules_json</text>
        <text class="dd-txt-ink" x="260" y="196" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM fallback_action</text>
        <text class="dd-txt-ink" x="260" y="214" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP updated_at</text>
        <rect class="dd-mask" x="368" y="332" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="368" y="332" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="376" x2="560" y2="376" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="380" y="347" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="380" y="366" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">agents</text>
        <text class="dd-txt-ink" x="380" y="392" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID agent_id PK</text>
        <text class="dd-txt-ink" x="380" y="410" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT version PK</text>
        <text class="dd-txt-ink" x="380" y="428" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="380" y="446" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT system_prompt</text>
        <text class="dd-txt-ink" x="380" y="464" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR primary_model</text>
        <text class="dd-txt-ink" x="380" y="482" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR fallback_model</text>
        <text class="dd-txt-ink" x="380" y="500" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ARRAY tool_ids</text>
        <text class="dd-txt-ink" x="380" y="518" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="368" y="616" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="368" y="616" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="660" x2="560" y2="660" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="380" y="631" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="380" y="650" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">tasks</text>
        <text class="dd-txt-ink" x="380" y="676" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID task_id PK</text>
        <text class="dd-txt-ink" x="380" y="694" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id</text>
        <text class="dd-txt-ink" x="380" y="712" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID agent_id FK</text>
        <text class="dd-txt-ink" x="380" y="730" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT agent_version FK</text>
        <text class="dd-txt-ink" x="380" y="748" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="380" y="766" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB input_json</text>
        <text class="dd-txt-ink" x="380" y="784" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB output_json</text>
        <text class="dd-txt-ink" x="380" y="802" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="248" y="932" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="248" y="932" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="248" y1="976" x2="440" y2="976" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="260" y="947" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="260" y="966" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">task_steps</text>
        <text class="dd-txt-ink" x="260" y="992" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID step_id PK</text>
        <text class="dd-txt-ink" x="260" y="1010" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID task_id FK</text>
        <text class="dd-txt-ink" x="260" y="1028" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT step_index</text>
        <text class="dd-txt-ink" x="260" y="1046" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM step_type</text>
        <text class="dd-txt-ink" x="260" y="1064" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR model_used</text>
        <text class="dd-txt-ink" x="260" y="1082" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID tool_id FK</text>
        <text class="dd-txt-ink" x="260" y="1100" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB payload_json</text>
        <text class="dd-txt-ink" x="260" y="1118" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="480" y="48" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="48" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="480" y1="92" x2="672" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="492" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="492" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">tools</text>
        <text class="dd-txt-ink" x="492" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID tool_id PK</text>
        <text class="dd-txt-ink" x="492" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name UK</text>
        <text class="dd-txt-ink" x="492" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM execution_type</text>
        <text class="dd-txt-ink" x="492" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR endpoint_or_ref</text>
        <text class="dd-txt-ink" x="492" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB input_schema_json</text>
        <text class="dd-txt-ink" x="492" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB output_schema_json</text>
        <text class="dd-txt-ink" x="492" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT timeout_ms</text>
        <text class="dd-txt-ink" x="492" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="480" y="932" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="932" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="480" y1="976" x2="672" y2="976" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="492" y="947" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="492" y="966" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">memory_chunks</text>
        <text class="dd-txt-ink" x="492" y="992" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID chunk_id PK</text>
        <text class="dd-txt-ink" x="492" y="1010" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID agent_id</text>
        <text class="dd-txt-ink" x="492" y="1028" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id</text>
        <text class="dd-txt-ink" x="492" y="1046" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID source_task_id FK</text>
        <text class="dd-txt-ink" x="492" y="1064" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM memory_type</text>
        <text class="dd-txt-ink" x="492" y="1082" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT content</text>
        <text class="dd-txt-ink" x="492" y="1100" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VECTOR embedding</text>
        <text class="dd-txt-ink" x="492" y="1118" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <line class="dd-rule" x1="40" y1="1168" x2="920" y2="1168" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1184" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1194" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1202" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="1194" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1202" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## Data Flow

1. **User submits task** -- A new row is inserted into `tasks` with status=queued, capturing input_json and linking to the target agent_id.

2. **Agent initialization** -- The orchestrator loads the agent config (system_prompt, tool_ids, memory_config) and the associated guardrails.

3. **Input guardrail check** -- The user's input is validated against `guardrails.input_rules_json` (prompt injection detection, topic filtering). Rejected inputs fail the task immediately.

4. **Memory retrieval** -- The system queries `memory_chunks` using vector similarity search on the input embedding, filtered by agent_id and memory_type. Top-k results are injected into the context window.

5. **Model selection** -- If the estimated token usage fits within `token_budget`, use `primary_model`. Otherwise, fall back to `fallback_model`. This is logged in each task_step.

6. **ReAct loop execution** -- The agent enters a think-act-observe loop:

   - **Think**: Model reasons about the next action → logged as task_step (step_type=think)
   - **Tool call**: Model selects a tool and provides arguments → logged as task_step (step_type=tool_call), validated against tool's input_schema_json
   - **Tool result**: Tool executes and returns result → logged as task_step (step_type=tool_result)
   - Loop repeats until the agent decides to respond

7. **Output guardrail check** -- The final response is validated against `guardrails.output_rules_json` (toxicity, PII detection). Failed checks trigger retry or safe fallback.

8. **Memory storage** -- Key information from the task is embedded and stored in `memory_chunks` (short_term for session context, episodic as a task summary).

9. **Task completion** -- The task row is updated with output_json, total_tokens (summed from all task_steps), total_cost (computed from tokens x model pricing), and status=completed.

```html preview title="Data Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Data Flow</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>Data Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 2248" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="23-ai-agent-orchestration-2-2-title 23-ai-agent-orchestration-2-2-desc">
        <title id="23-ai-agent-orchestration-2-2-title">Data Flow</title>
        <desc id="23-ai-agent-orchestration-2-2-desc">Architecture diagram for Data Flow illustrating relationships across User submits task, Insert task row status=queued, Load agent config system_prompt, tool_ids, memory_config, Load guardrails and 15 related components.</desc>
        <defs>
          <pattern id="23-ai-agent-orchestration-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="23-ai-agent-orchestration-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="23-ai-agent-orchestration-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="23-ai-agent-orchestration-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="23-ai-agent-orchestration-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#23-ai-agent-orchestration-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 496,104 V 124 H 500 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 492,228 V 241 Q 492,248 499,248 H 499 Q 506,248 506,255 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 488,364 V 384 H 484 V 428" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 503,484 V 501 Q 503,504 506,504 H 507 Q 510,504 510,507 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 477,616 V 628 Q 477,636 469,636 H 390 Q 382,636 382,644 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 523,616 V 644 Q 523,652 531,652 H 606 Q 614,652 614,660 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 618,756 V 768 Q 618,776 610,776 H 508 Q 500,776 500,784 V 820" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 474,888 V 900 Q 474,908 466,908 H 400 Q 392,908 392,916 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 526,888 V 916 Q 526,924 534,924 H 588 Q 596,924 596,932 V 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 396,1024 V 1036 Q 396,1044 404,1044 H 463 Q 471,1044 471,1052 V 1104" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 600,1024 V 1052 Q 600,1060 592,1060 H 521 Q 513,1060 513,1068 V 1104" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 500,1160 V 1172 Q 500,1180 508,1180 H 532 Q 540,1180 540,1188 V 1256" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#23-ai-agent-orchestration-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 498,1316 V 1336 H 500 V 1380" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 500,1468 V 1488 H 498 V 1532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 498,1592 V 1604 Q 498,1612 506,1612 H 515 Q 523,1612 523,1620 V 1672" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 477,1672 V 1636 Q 477,1628 469,1628 H 276 Q 268,1628 268,1620 V 1204 Q 268,1196 276,1196 H 448 Q 456,1196 456,1204 V 1256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 500,1740 V 1804" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 477,1872 V 1884 Q 477,1892 469,1892 H 429 Q 421,1892 421,1900 V 1968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 359,1968 V 1916 Q 359,1908 351,1908 H 260 Q 252,1908 252,1900 V 1220 Q 252,1212 260,1212 H 262 a 6,6 0 0,1 12,0 H 450 a 6,6 0 0,1 12,0 H 490 Q 498,1212 498,1220 V 1256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 523,1872 V 1916 Q 523,1924 531,1924 H 616 Q 624,1924 624,1932 V 1968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 608,2028 V 2040 Q 608,2048 600,2048 H 508 Q 500,2048 500,2056 V 2092" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-ai-agent-orchestration-2-2-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 500,1160 V 1172 Q 500,1180 508,1180 H 532 Q 540,1180 540,1188 V 1256"/>
        <rect class="dd-mask" x="418" y="643" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="430" y="652" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="552" y="633" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="568" y="642" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="417" y="915" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="433" y="924" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="549" y="905" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="561" y="914" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="276" y="1406" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="288" y="1415" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="508" y="1766" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="524" y="1775" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="429" y="1924" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="441" y="1933" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="558" y="1905" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="574" y="1914" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: User submits task, Insert task row">
          <rect class="dd-mask" x="416" y="48" width="160" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="416" y="48" width="160" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="496" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User submits task</text>
          <rect class="dd-mask" x="424" y="168" width="144" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="424" y="168" width="144" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="496" y="194" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Insert task row</text>
          <text class="dd-txt-muted" x="496" y="212" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status=queued</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Load agent config, Load guardrails">
          <rect class="dd-mask" x="412" y="292" width="172" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="412" y="292" width="172" height="72" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="498" y="318" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load agent config</text>
          <text class="dd-txt-muted" x="498" y="336" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">system_prompt, tool_ids,</text>
          <text class="dd-txt-muted" x="498" y="349" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">memory_config</text>
          <rect class="dd-mask" x="424" y="428" width="144" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="424" y="428" width="144" height="56" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="496" y="460" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load guardrails</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Input guardrail, Fail task immediately, Query memory_chunks">
          <rect class="dd-mask" x="424" y="548" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="424" y="548" width="152" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="432" y="554" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="452" y="563" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="500" y="585" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Input guardrail</text>
          <text class="dd-txt-muted" x="500" y="603" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">check passes?</text>
          <rect class="dd-mask" x="288" y="696" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="288" y="696" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="382" y="728" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Fail task immediately</text>
          <rect class="dd-mask" x="516" y="696" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="516" y="696" width="196" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="614" y="722" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query memory_chunks</text>
          <text class="dd-txt-muted" x="614" y="740" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">via vector similarity search</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Token usage within, Use primary_model, Use fallback_model">
          <rect class="dd-mask" x="416" y="820" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="416" y="820" width="168" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="424" y="826" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="444" y="835" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="500" y="857" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Token usage within</text>
          <text class="dd-txt-muted" x="500" y="875" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">token_budget?</text>
          <rect class="dd-mask" x="312" y="968" width="160" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="312" y="968" width="160" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="392" y="1000" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Use primary_model</text>
          <rect class="dd-mask" x="512" y="968" width="168" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="512" y="968" width="168" height="56" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="596" y="1000" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Use fallback_model</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: ReAct Loop, Think: model reasons">
          <rect class="dd-mask" x="432" y="1104" width="136" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="432" y="1104" width="136" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="500" y="1136" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ReAct Loop</text>
          <rect class="dd-mask" x="408" y="1256" width="180" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="408" y="1256" width="180" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="498" y="1282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Think: model reasons</text>
          <text class="dd-txt-muted" x="498" y="1300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">log task_step type=think</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Tool Call: select tool + args, Tool Execution + Result">
          <rect class="dd-mask" x="384" y="1380" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="384" y="1380" width="232" height="88" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="500" y="1406" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tool Call: select tool +</text>
          <text class="dd-txt-ink" x="500" y="1421" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">args</text>
          <text class="dd-txt-muted" x="500" y="1439" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">validate against input_schema · log</text>
          <text class="dd-txt-muted" x="500" y="1452" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">task_step type=tool_call</text>
          <rect class="dd-mask" x="396" y="1532" width="204" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="396" y="1532" width="204" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="498" y="1558" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tool Execution + Result</text>
          <text class="dd-txt-muted" x="498" y="1576" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">log task_step type=tool_result</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Agent ready, Output guardrail">
          <rect class="dd-mask" x="424" y="1672" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="424" y="1672" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="432" y="1678" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="452" y="1687" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="500" y="1709" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent ready</text>
          <text class="dd-txt-muted" x="500" y="1727" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">to respond?</text>
          <rect class="dd-mask" x="424" y="1804" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="424" y="1804" width="152" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="432" y="1810" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="452" y="1819" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="500" y="1841" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Output guardrail</text>
          <text class="dd-txt-muted" x="500" y="1859" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">check passes?</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Retry or safe fallback, Store memory chunks, Update task: output_json,">
          <rect class="dd-mask" x="292" y="1968" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="292" y="1968" width="196" height="56" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="390" y="2000" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Retry or safe fallback</text>
          <rect class="dd-mask" x="528" y="1968" width="176" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="528" y="1968" width="176" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="616" y="1994" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Store memory chunks</text>
          <text class="dd-txt-muted" x="616" y="2012" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">short_term + episodic</text>
          <rect class="dd-mask" x="392" y="2092" width="216" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="2092" width="216" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="500" y="2118" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Update task: output_json,</text>
          <text class="dd-txt-muted" x="500" y="2136" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">total_tokens, total_cost, ·</text>
          <text class="dd-txt-muted" x="500" y="2149" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status=completed</text>
        </g>
        <line class="dd-rule" x1="40" y1="2196" x2="920" y2="2196" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="2212" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="2224" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="2232" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="2224" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="2232" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="265" y="2224" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="285" y="2232" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-store" x="395" y="2224" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="2232" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-optional" x="505" y="2224" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="525" y="2232" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

---

## Interview Discussion Points

**Q: Why not embed the tool definitions directly in the agent record?**
Decoupling tools from agents enables tool reuse across agents, independent versioning, and centralized rate limiting. A "web_search" tool used by 50 agents should have one definition, not 50 copies.

**Q: How do you handle agent versioning for A/B tests?**
The `version` field on agents allows multiple versions to coexist. Tasks reference a specific agent_id+version, so you can compare performance metrics (tokens, latency, success rate) across versions.

**Q: Why use a vector database for memory instead of a relational table?**
Memory retrieval is fundamentally a similarity search problem ("find memories relevant to this query"), not an exact-match lookup. Vector databases with ANN indexes (HNSW, IVF) provide sub-millisecond retrieval at scale.

**Q: How do you prevent runaway costs?**
Three layers: (1) token_budget per task triggers model fallback, (2) rate_limit per tool prevents excessive tool calls, (3) total_cost tracking on tasks enables per-user spending alerts and hard caps.
