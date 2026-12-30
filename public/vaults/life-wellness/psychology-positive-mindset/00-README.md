# Psychological Resilience & Positive Mindset at 32

## 1. Why Age 32 Demands an Upgraded Mental Operating System

In your twenties, raw biological energy, career novelty, and externally defined milestones (graduating, landing your first engineering job, shipping your first major system) mask fragile mental habits. You can brute-force through bad sleep, vague anxiety, and external validation loops because recovery is fast and life is relatively single-threaded.

Around age 32, the runtime environment changes fundamentally:

- **Concurrency spikes**: Career plateaus or AI-driven industry shifts, financial decisions, aging parents, long-term relationship commitments, and declining physiological recovery all run in parallel.
- **External scoreboards diverge**: Peers scatter across radically different trajectories—some cash out equity, some move abroad, some get laid off, some marry and have children, some pivot careers. The single-track school leaderboard disappears.
- **Latency of unexamined habits compounds**: Unprocessed stress turns into chronic insomnia, irritability, cynicism, or *mental friction* (精神内耗)—burning 90% of your cognitive CPU on background rumination before you write a single line of code or enjoy an evening meal.

As a software engineer, you already know that when a distributed system experiences cascading timeouts under production load, shouting "try harder!" at the servers does nothing. You inspect telemetry, isolate feedback loops, add circuit breakers, decouple single points of failure, and redesign retry policies.

**Psychological resilience is not mystical willpower or forced cheerfulness.** It is the engineering discipline of understanding how your nervous system, reward circuitry, cognitive appraisals, and interpersonal boundaries actually work—and installing reliable protocols for high-load days.

---

## 2. The Five-Layer Mental Operating System

Most people fail at mindset shifts because they try to fix a Layer 1 physiological state (sleep deprivation or sympathetic panic) using a Layer 3 cognitive lecture ("I shouldn't feel anxious"). Every mental state propagates across five interacting layers:

```html preview title="The Five-Layer Mental Operating System"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Five-Layer Mental Operating System</title>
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
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>The Five-Layer Mental Operating System</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 956" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">The Five-Layer Mental Operating System</title>
        <desc id="00-readme-0-0-desc">Architecture diagram for 2. The Five-Layer Mental Operating System illustrating relationships across Layer 1: Somatic Hardware (Sleep, Autonomic Nervous System, Cortisol, Glucose), Layer 2: Neurochemical Affect (Dopamine</desc>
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
        <path class="dd-line-muted" d="M 508,168 V 180 Q 508,188 516,188 H 534 Q 542,188 542,196 V 248" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 502,348 V 360 Q 502,368 510,368 H 539 Q 547,368 547,376 V 428" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 477,428 V 392 Q 477,384 469,384 H 380 Q 372,384 372,376 V 212 Q 372,204 380,204 H 462 Q 470,204 470,212 V 248" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 512,528 V 540 Q 512,548 520,548 H 543 Q 551,548 551,556 V 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 481,608 V 572 Q 481,564 473,564 H 364 Q 356,564 356,556 V 32 Q 356,24 364,24 H 457 Q 465,24 465,32 V 84" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 516,692 V 704 Q 516,712 524,712 H 530 Q 538,712 538,720 V 772" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 474,772 V 736 Q 474,728 466,728 H 348 Q 340,728 340,720 V 48 Q 340,40 348,40 H 350 a 6,6 0 0,1 12,0 H 459 a 6,6 0 0,1 12,0 H 527 Q 535,40 535,48 V 84" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 502,348 V 360 Q 502,368 510,368 H 539 Q 547,368 547,376 V 428"/>
        <rect class="dd-mask" x="550" y="212" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="600" y="221" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BOTTOM-UP INTER…</text>
        <rect class="dd-mask" x="555" y="392" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="605" y="401" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EMOTIONAL TAGGI…</text>
        <rect class="dd-mask" x="264" y="288" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="314" y="297" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TOP-DOWN EXECUT…</text>
        <rect class="dd-mask" x="559" y="572" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="609" y="581" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DECISION SELECT…</text>
        <rect class="dd-mask" x="364" y="353" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="414" y="362" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SLEEP, MOVEMENT…</text>
        <rect class="dd-mask" x="546" y="736" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="596" y="745" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">COMMITMENTS AND…</text>
        <rect class="dd-mask" x="348" y="378" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="398" y="387" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SAFETY OR CHRON…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Layer 1: Somatic Hardware">
          <rect class="dd-mask" x="396" y="84" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="84" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="508" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 1: Somatic Hardware</text>
          <text class="dd-txt-muted" x="508" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Sleep, Autonomic Nervous System,</text>
          <text class="dd-txt-muted" x="508" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cortisol, Glucose)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Layer 2: Neurochemical Affect">
          <rect class="dd-mask" x="392" y="248" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="248" width="228" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="254" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="414" y="263" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="506" y="287" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 2: Neurochemical</text>
          <text class="dd-txt-ink" x="506" y="302" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Affect</text>
          <text class="dd-txt-muted" x="506" y="320" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Dopamine Baseline, Amygdala Gain,</text>
          <text class="dd-txt-muted" x="506" y="333" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Valence and Arousal)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Layer 3: Cognitive Appraisal">
          <rect class="dd-mask" x="396" y="428" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="396" y="428" width="224" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="404" y="434" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="420" y="443" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="508" y="467" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 3: Cognitive</text>
          <text class="dd-txt-ink" x="508" y="482" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Appraisal</text>
          <text class="dd-txt-muted" x="508" y="500" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Automatic Thoughts, Predictions,</text>
          <text class="dd-txt-muted" x="508" y="513" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CBT/ACT Framing)</text>
          <text class="dd-wm-accent" x="612" y="522" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Layer 4: Behavioral Agency">
          <rect class="dd-mask" x="396" y="608" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="608" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="614" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="623" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="508" y="647" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 4: Behavioral Agency</text>
          <text class="dd-txt-muted" x="508" y="665" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Habits, Micro-Promises Kept,</text>
          <text class="dd-txt-muted" x="508" y="678" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Attention Hygiene)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Layer 5: Relational and Meaning Context">
          <rect class="dd-mask" x="404" y="772" width="204" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="772" width="204" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="778" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="787" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="506" y="811" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 5: Relational and</text>
          <text class="dd-txt-ink" x="506" y="826" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Meaning Context</text>
          <text class="dd-txt-muted" x="506" y="844" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Boundaries, Attachment, Adult</text>
          <text class="dd-txt-muted" x="506" y="857" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Friendships, Purpose)</text>
        </g>
        <line class="dd-rule" x1="40" y1="904" x2="920" y2="904" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="920" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="932" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="940" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="932" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="940" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Key Architectural Principles

1. **Bottom-Up Precedes Top-Down Under High Load**: When heart rate spikes and your amygdala hijacks executive function, physiological regulation (breathwork, sleep, movement, sensory grounding) must run *before* logical reframing.
2. **Emotions Are Telemetry, Not Root Directives**: An emotion is a fast heuristic summary of bodily budget + predicted threat/opportunity. Treating emotions as *infallible commands* leads to impulsivity; treating them as *useless noise to suppress* leads to burnout and psychosomatic illness. Treat them as structured system alerts to inspect.
3. **Action Mutates State Faster Than Analysis**: Rumination attempts to think your way into feeling ready to act. Behavioral psychology proves the causal arrow mostly runs in reverse: small, values-aligned action generates fresh prediction-error data that updates how you feel.

---

## 3. Emotional Literacy & High-Resolution Granularity (情绪颗粒度)

Neuroscientist Lisa Feldman Barrett's research on **constructed emotion** demonstrates one of the highest-ROI psychological skills an adult can build: **Emotional Granularity**—the ability to distinguish subtle shades of emotion rather than collapsing every unpleasant state into "stressed," "bad," or "annoyed."

In engineering terms, low emotional granularity is returning `HTTP 500 Internal Server Error` for every failure in your stack. When everything is `500`, you cannot dispatch the right runbook. High emotional granularity turns `500` into specific, actionable error codes.

### Upgrading Coarse Labels to Diagnostic Telemetry

| Coarse Label ("500 Error") | High-Granularity State | Actual Underlying Signal | Correct Engineering Action |
| :--- | :--- | :--- | :--- |
| **"I'm stressed"** | **Cognitive Overload** | Working memory buffer exceeded (too many open loops, zero prioritization) | Brain-dump all tasks externally; pick 1 active thread; defer or drop the rest |
| **"I'm stressed"** | **Anticipatory Dread** | Ambiguous future event with unexamined worst-case catastrophe | Run Stoic Fear-Setting / Pre-mortem ([02-CBT-ACT-AND-STOIC-MENTAL-MODELS.md](02-CBT-ACT-AND-STOIC-MENTAL-MODELS.md)) |
| **"I'm stressed"** | **Under-Recovery / Depletion** | Sleep debt, circadian drift, or caloric/micronutrient deficit masquerading as existential angst | Stop analyzing your career after 10 PM; sleep 8 hours first |
| **"I feel bad / down"** | **Status Envy (同辈比较焦虑)** | Exposure to curated peer highlight reels triggering perceived rank loss | Audit your scoreboard; mute algorithmic triggers; reconnect to intrinsic pillars ([03-NAVIGATING-30S-PRESSURE-WORK-AND-LIFE.md](03-NAVIGATING-30S-PRESSURE-WORK-AND-LIFE.md)) |
| **"I feel bad / down"** | **Dopamine Trough (Anhedonia)** | Post-binge receptor downregulation after hours of short-form video or stimulation | 48-hour low-stimulation reset + effort-first physical activity ([01-HOW-EMOTIONS-STRESS-AND-ANXIETY-WORK.md](01-HOW-EMOTIONS-STRESS-AND-ANXIETY-WORK.md)) |
| **"I'm angry / irritable"** | **Boundary Resentment** | Saying "yes" externally when you meant "no" internally to avoid short-term guilt | Identify the violated need; deliver an NVC boundary statement ([04-RELATIONSHIPS-BOUNDARIES-AND-MEANING.md](04-RELATIONSHIPS-BOUNDARIES-AND-MEANING.md)) |
| **"I'm unmotivated"** | **Values Disconnection** | Executing goals inherited from parents/society rather than self-authored priorities | Audit goals against personal values; introduce weekly meaning rituals |

> **Clinical Finding**: Brain imaging studies show that simply naming an unpleasant emotion with a precise 2–3 word label (**Affect Labeling**, e.g., *"This is anticipatory evaluation anxiety, not actual incompetence"*) measurably reduces right ventrolateral prefrontal cortex-mediated amygdala reactivity within seconds.

---

## 4. Fragile, Resilient, and Antifragile Minds

Borrowing Nassim Nicholas Taleb's triad and applying it to adult psychology clarifies what we are actually building. The goal is not to build an unfeeling concrete bunker; it is to build an adaptive system that metabolizes volatility into wisdom and self-trust.

| Dimension | Fragile Mind | Resilient (Robust) Mind | Antifragile Mind |
| :--- | :--- | :--- | :--- |
| **Response to Volatility & Setbacks** | Shatters or spirals when plans break (layoff, rejection, market dip) | Absorbs the blow via grit ("white-knuckling") and eventually returns to old baseline | Uses the shock to expose hidden assumptions, upgrade skills, and emerge stronger than baseline |
| **Relationship with Uncertainty** | Demands 100% certainty before acting; paralyzed by ambiguity | Tolerates uncertainty stoically while waiting for normal conditions | Treats uncertainty as asymmetric optionality; runs small low-downside experiments |
| **Source of Self-Worth** | External single point of failure (title, salary band, partner's approval) | Stoic detachment ("nothing affects me"), sometimes bordering on emotional numbness | Internalized track record of surviving hard things + diversified life pillars |
| **Error-Handling Mode** | Shame, hiding mistakes, blaming others, catastrophic self-labeling | "Move on and don't talk about it" (unprocessed residue accumulates) | Blameless post-mortem: extract the lesson, keep self-respect intact, update the playbook |
| **Stress Dosage Architecture** | Chronic low-grade rumination + avoidance of acute healthy challenges | High chronic endurance with insufficient deloading (eventual sudden burnout) | Acute voluntary challenges (deep work, hard conversations, training) paired with deep parasympathetic recovery |

**Crucial Nuance**: Antifragility requires **recovery intervals**. Muscle fibers do not grow during heavy squats; they grow during sleep and protein synthesis afterward. Psychological antifragility works identically: acute challenge + deliberate decompression + reflective integration = growth. Acute challenge + chronic rumination + zero recovery = burnout.

---

## 5. Realistic Optimism vs. Toxic Positivity vs. Cynical Pessimism

When people say they want a "positive mindset," they often accidentally reach for **toxic positivity** (盲目鸡汤 / 强行正能量)—forcing a smile, denying legitimate pain, and shaming themselves whenever fear or sadness appears. Psychological research consistently shows that emotional suppression *increases* sympathetic cardiovascular stress and causes rebound obsession.

True positivity for a rational thinker is **Realistic Optimism**, anchored by what Jim Collins termed the **Stockdale Paradox** (named after Admiral James Stockdale, who survived eight years as a POW):

1. **Unflinching Realism on Inputs**: You must never confuse faith that you will prevail in the end with the discipline to confront the most brutal facts of your current reality right now.
2. **High-Agency Optimism on Execution**: You maintain unwavering conviction that through iterative learning, adaptation, and persistence, you can shape a meaningful outcome—even if the path looks different from Plan A.

### Mindset Comparison Matrix

| Attribute | Cynical Pessimism (习得性无助) | Toxic Positivity (盲目正能量) | Realistic Optimism (理性乐观主义) |
| :--- | :--- | :--- | :--- |
| **Core Attribution Style (Martin Seligman)** | Troubles are *Permanent*, *Pervasive* ("my whole life is ruined"), and *Personal* ("I'm defective") | Denies troubles exist ("Everything happens for the best! Just smile!") | Troubles are *Temporary*, *Specific* (scoped to one domain), and *Addressable* via action |
| **Treatment of Negative Emotions** | Drowns in them; treats feelings as permanent truth | Suppresses and shames them ("Good vibes only") | Validates them as normal human signals, regulates arousal, then chooses next step |
| **Risk Calibration** | Overestimates threat; underestimates personal coping ability; defaults to inaction | Ignores tail risks; skips contingency planning; shocked when reality hits | Runs pre-mortems on downside risks, then commits 100% energy to controllable execution |
| **Self-Talk After Failure** | *"The game is rigged and I'm past my prime at 32."* | *"Actually failing was awesome! I'm totally fine!"* (while crying at 2 AM) | *"That stings, and it makes sense that it hurts. Let's rest tonight, audit the gap tomorrow, and run a better iteration."* |
| **Long-Term Outcome** | Stagnation, bitterness, shrinking life radius | Fragile denial followed by sudden emotional collapse | Compounding competence, calm confidence, high psychological safety with self and others |

---

## 6. Curriculum Map & Diagnostic Routing

Use the diagram below to jump straight to the protocol you need today, or read sequentially from `01` through `04` to build the complete mental toolkit.

```html preview title="Curriculum Map & Diagnostic Routing"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Curriculum Map &amp; Diagnostic Routing</title>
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
      max-width: 1724px;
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
    svg { display: block; width: 100%; min-width: 1724px; }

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
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>Curriculum Map &amp; Diagnostic Routing</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1724 548" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-1-1-title 00-readme-1-1-desc">
        <title id="00-readme-1-1-title">Curriculum Map &amp; Diagnostic Routing</title>
        <desc id="00-readme-1-1-desc">Architecture diagram for 6. Curriculum Map &amp; Diagnostic Routing illustrating relationships across Psychology and Mindset Curriculum (00-README), 01: Brain, Stress, Dopamine and Burnout, 02: CBT, ACT and Stoic Protocols, </desc>
        <defs>
          <pattern id="00-readme-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 244,82 H 256 Q 264,82 264,90 V 352 Q 264,360 272,360 H 568 Q 576,360 576,352 V 191 Q 576,183 584,183 H 672" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 840,194 H 857 Q 860,194 860,191 V 190 Q 860,187 863,187 H 932" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1084,198 H 1096 Q 1104,198 1104,190 V 187 Q 1104,179 1112,179 H 1176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1372,190 H 1389 Q 1392,190 1392,187 V 186 Q 1392,183 1395,183 H 1464" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 240,176 H 272 Q 280,176 280,184 V 368 Q 280,376 288,376 H 584 Q 592,376 592,368 V 213 Q 592,205 600,205 H 672" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 232,298 H 258 a 6,6 0 0,1 12,0 H 288 Q 296,298 296,306 V 384 Q 296,392 304,392 H 868 Q 876,392 876,384 V 217 Q 876,209 884,209 H 932" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 556,142 H 600 Q 608,142 608,150 V 400 Q 608,408 616,408 H 1112 Q 1120,408 1120,400 V 209 Q 1120,201 1128,201 H 1176" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 548,246 H 570 a 6,6 0 0,1 12,0 H 586 a 6,6 0 0,1 12,0 H 616 Q 624,246 624,254 V 416 Q 624,424 632,424 H 1400 Q 1408,424 1408,416 V 213 Q 1408,205 1416,205 H 1464" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#00-readme-1-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 244,82 H 256 Q 264,82 264,90 V 352 Q 264,360 272,360 H 568 Q 576,360 576,352 V 191 Q 576,183 584,183 H 672"/>
        <rect class="dd-mask" x="402" y="357" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="436" y="366" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">START HERE</text>
        <rect class="dd-mask" x="552" y="373" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="586" y="382" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">START HERE</text>
        <rect class="dd-mask" x="830" y="389" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="864" y="398" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">START HERE</text>
        <rect class="dd-mask" x="982" y="405" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1016" y="414" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">START HERE</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Psychology and Mindset, Symptom: Overwhelmed,, Symptom: Spiraling thoug">
          <rect class="dd-mask" x="48" y="48" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="48" y="48" width="196" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="56" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="74" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="146" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Psychology and Mindset</text>
          <text class="dd-txt-muted" x="146" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Curriculum (00-README)</text>
          <rect class="dd-mask" x="52" y="152" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="52" y="152" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="60" y="158" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="74" y="167" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="146" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Symptom: Overwhelmed,</text>
          <text class="dd-txt-muted" x="146" y="207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">doomscrolling, exhausted?</text>
          <rect class="dd-mask" x="60" y="256" width="172" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="60" y="256" width="172" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="68" y="262" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="82" y="271" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="146" y="294" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Symptom: Spiraling</text>
          <text class="dd-txt-ink" x="146" y="309" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">thoughts,</text>
          <text class="dd-txt-muted" x="146" y="327" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">panic, worst-case loops?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Symptom: Age-35 anxiety,, Symptom: Family guilt,">
          <rect class="dd-mask" x="344" y="108" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="108" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="352" y="114" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="366" y="123" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="450" y="145" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Symptom: Age-35 anxiety,</text>
          <text class="dd-txt-muted" x="450" y="163" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">envy, career setback?</text>
          <rect class="dd-mask" x="352" y="212" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="212" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="360" y="218" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="374" y="227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="450" y="249" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Symptom: Family guilt,</text>
          <text class="dd-txt-muted" x="450" y="267" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">conflict, lonely routine?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 01: Brain, Stress,">
          <rect class="dd-mask" x="672" y="156" width="168" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="672" y="156" width="168" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="680" y="162" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="696" y="171" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="756" y="197" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">01: Brain, Stress,</text>
          <text class="dd-txt-muted" x="756" y="215" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Dopamine and Burnout</text>
          <text class="dd-wm-accent" x="832" y="226" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 02: CBT, ACT and">
          <rect class="dd-mask" x="932" y="156" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="932" y="156" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="940" y="162" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="954" y="171" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1008" y="197" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">02: CBT, ACT and</text>
          <text class="dd-txt-muted" x="1008" y="215" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stoic Protocols</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 03: 30s Peer Pressure,">
          <rect class="dd-mask" x="1176" y="156" width="196" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1176" y="156" width="196" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1184" y="162" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1198" y="171" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1274" y="197" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">03: 30s Peer Pressure,</text>
          <text class="dd-txt-muted" x="1274" y="215" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Setbacks and Self-Trust</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: 04: Boundaries, Family,">
          <rect class="dd-mask" x="1464" y="156" width="204" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1464" y="156" width="204" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1472" y="162" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1486" y="171" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1566" y="197" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">04: Boundaries, Family,</text>
          <text class="dd-txt-muted" x="1566" y="215" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">NVC and Adult Meaning</text>
        </g>
        <line class="dd-rule" x1="40" y1="496" x2="1684" y2="496" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="512" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="524" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="532" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="150" y="524" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="532" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="524" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="532" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Complete Module Index

1. **[01-HOW-EMOTIONS-STRESS-AND-ANXIETY-WORK.md](01-HOW-EMOTIONS-STRESS-AND-ANXIETY-WORK.md) — Neurobiology of Stress, Anxiety, Dopamine & Burnout**
   - Amygdala hijack vs. prefrontal cortex executive control under acute and chronic stress.
   - Why uncertainty triggers analytical rumination (精神内耗) and the mathematical equation of perceived threat.
   - Tonic vs. phasic dopamine, why short-form video / doomscrolling causes anhedonia, and a concrete 14-day reward-sensitivity reset.
   - Clinical differential diagnosis table: ordinary tiredness vs. occupational burnout vs. generalized anxiety vs. clinical depression, plus medical red flags.

2. **[02-CBT-ACT-AND-STOIC-MENTAL-MODELS.md](02-CBT-ACT-AND-STOIC-MENTAL-MODELS.md) — Actionable Mental Protocols for Difficult Days**
   - Arousal-matched triage: why somatic bottom-up tools must precede cognitive reframing when heart rate spikes.
   - 60-second Physiological Sigh and sensory grounding protocols.
   - Debugging the 10 classic CBT cognitive distortions with a full 6-column Thought Record walkthrough.
   - ACT Cognitive Defusion (observing thoughts without fighting or obeying them) and Stoic Dichotomy of Control + Premeditatio Malorum (Fear-Setting).

3. **[03-NAVIGATING-30S-PRESSURE-WORK-AND-LIFE.md](03-NAVIGATING-30S-PRESSURE-WORK-AND-LIFE.md) — Conquering Age-30+ Peer Pressure (同辈压力), Setbacks & Life Transitions**
   - Deconstructing China's "35-year-old cliff" and single-track social clock narratives.
   - Decoupling identity from external KPIs (job title, TC, real estate) to eliminate ego single points of failure.
   - 4-phase incident response playbook for recovering from layoffs, financial losses, or major rejections.
   - Regret-Minimization Framework, Type 1 vs. Type 2 doors, and building intrinsic confidence via daily micro-promises kept.

4. **[04-RELATIONSHIPS-BOUNDARIES-AND-MEANING.md](04-RELATIONSHIPS-BOUNDARIES-AND-MEANING.md) — Healthy Boundaries, Relationships, Family Dynamics & Adult Meaning**
   - Adult attachment patterns (Secure, Anxious, Avoidant) and breaking the Pursuer-Distancer conflict loop.
   - Nonviolent Communication (NVC: Observation, Feeling, Need, Request) with word-for-word scripts.
   - Handling parental/family pressure with warmth + firm boundaries via Adlerian Separation of Tasks (课题分离).
   - Maintaining 30s friendships and designing weekly rituals that expand subjective time and adult meaning.

---

## 7. Baseline Mental Hygiene SLA (Daily & Weekly Maintenance)

Before reaching for advanced psychological frameworks, audit whether you are violating basic system SLAs. Eighty percent of "existential dread" in software engineers is caused by physiological debt + algorithmic overstimulation + isolation.

### Daily Minimum Viable Hygiene (15 Minutes Total Overhead)

- [ ] **First 45 Minutes Algorithm-Free**: Do not open WeChat Moments, Xiaohongshu, X/Twitter, Douyin/TikTok, or work Slack while still lying horizontal in bed. Let endogenous cortisol and tonic dopamine rise naturally with morning light and water.
- [ ] **Affect Check-In at Midday**: Pause 30 seconds before lunch and ask: *"What is my exact high-granularity emotional state right now, and what bodily need or open loop is driving it?"*
- [ ] **Hard Cognitive Shutdown Boundary**: Never evaluate your life trajectory, self-worth, or 5-year career prospects after **22:00**. After 10 PM, prefrontal executive inhibition is depleted while limbic threat sensitivity remains elevated—every nocturnal life audit produces distorted, catastrophic conclusions.
- [ ] **One Non-Zero Promise Kept**: Execute one tiny, non-negotiable daily action for yourself (15 minutes of movement, 1 page of journaling, cooking a clean meal) regardless of how chaotic work was.

### Weekly 20-Minute System Review (Sunday Evening or Monday Morning)

1. **Energy Ledger Audit**: Which 2 activities or interactions gave me net energy this week? Which 2 drained me disproportionately via unspoken resentment or pointless rumination?
2. **Control Triage**: What is the #1 thing occupying my background anxiety right now? Separate it into two columns: *Uncontrollable External Variance* (accept and release) vs. *Next Concrete 30-Minute Input Action* (schedule on calendar).
3. **Relational Ping**: Send one genuine, low-pressure message or schedule one meal/walk with a trusted friend or partner.

---

## 8. Common Engineer Anti-Patterns & Failure Modes

Watch out for four traps uniquely common among analytical builders:

- **Trap 1: Intellectualizing Emotions Instead of Feeling Them**: Reading ten psychology books and explaining *why* you feel hurt in clinical jargon while refusing to actually sit with sadness, disappointment, or grief in your body for 10 quiet minutes. Understanding the circuit diagram does not skip letting the capacitor discharge.
- **Trap 2: Productivity as Emotional Anesthesia**: Using 14-hour coding sprints, side-project hoarding, or obsessive upskilling to avoid confronting loneliness, an unhappy relationship, or grief. Workaholism is the only addiction society applauds until your body forces a hard reboot.
- **Trap 3: Waiting to "Feel Confident" Before Living**: Confidence is a *trailing indicator* of survived action, never a prerequisite. Waiting for anxiety to drop to zero before interviewing, filming a vlog, setting a boundary, or traveling abroad guarantees your comfort zone shrinks every year after 30.
- **Trap 4: Optimizing Solo Resilience While Starving Co-Regulation**: Humans are obligate social mammals; talking for 20 honest minutes with a calm, trusted friend down-regulates cortisol faster than 2 hours of solitary white-knuckling. Self-reliance is healthy; total emotional isolation is a vulnerability.

---

## 9. Quick-Start Baseline Self-Audit & Telemetry Template

Score yourself honestly from `1` (rarely true) to `5` (consistently true) across these five dimensions today, then revisit in 90 days:

| Layer | Diagnostic Statement | Score (`1–5`) | Target Module If `< 3` |
| :--- | :--- | :--- | :--- |
| **1. Somatic Hardware** | I wake up rested most mornings without touching short-video feeds for the first 45 minutes. | `___ / 5` | [01-HOW-EMOTIONS-STRESS-AND-ANXIETY-WORK.md](01-HOW-EMOTIONS-STRESS-AND-ANXIETY-WORK.md) |
| **2. Affect Granularity** | When upset, I can name the exact specific emotion and underlying need within 2 minutes. | `___ / 5` | [00-README.md](00-README.md) & [01-HOW-EMOTIONS-STRESS-AND-ANXIETY-WORK.md](01-HOW-EMOTIONS-STRESS-AND-ANXIETY-WORK.md) |
| **3. Cognitive Hygiene** | When catastrophic or envious thoughts arise, I catch and defuse them instead of spiraling for hours. | `___ / 5` | [02-CBT-ACT-AND-STOIC-MENTAL-MODELS.md](02-CBT-ACT-AND-STOIC-MENTAL-MODELS.md) |
| **4. Autonomous Identity** | My sense of self-worth stays stable even when peers flex milestones or work hits turbulence. | `___ / 5` | [03-NAVIGATING-30S-PRESSURE-WORK-AND-LIFE.md](03-NAVIGATING-30S-PRESSURE-WORK-AND-LIFE.md) |
| **5. Boundaries & Meaning** | I can hold warm, firm boundaries with family/work and have weekly rituals I genuinely look forward to. | `___ / 5` | [04-RELATIONSHIPS-BOUNDARIES-AND-MEANING.md](04-RELATIONSHIPS-BOUNDARIES-AND-MEANING.md) |

### Copy-Pasteable 3-Minute Daily Mental Telemetry Snippet

Drop this minimal block into Obsidian, Apple Notes, or a local Markdown journal whenever your mental CPU spikes above 80%:

```markdown
## Mental Telemetry Check — YYYY-MM-DD HH:MM
- **Somatic State (Sleep hrs / Caffeine / Tension 1-10)**: 
- **Coarse Feeling -> High-Granularity Label**: 
- **Triggering Event (Camera Facts Only)**: 
- **Uncontrollable Variance to Release**: 
- **Single Controllable 20-Min Action Next**: 
```

---

## 10. Core Evidence-Based Reading Shelf

If you want primary scientific and philosophical sources behind this vault, these six works have the highest signal-to-noise ratio:

1. **Lisa Feldman Barrett** — *How Emotions Are Made* (predictive brain, interoceptive body budgeting, emotional granularity).
2. **Robert Sapolsky** — *Why Zebras Don't Get Ulcers* (neuroendocrinology of acute vs. chronic HPA stress).
3. **Anna Lembke** — *Dopamine Nation* (opponent-process reward depletion in high-stimulation digital environments).
4. **David D. Burns** — *Feeling Good* / **Steven C. Hayes** — *A Liberated Mind* (foundational clinical CBT and ACT protocols).
5. **Epictetus** — *Discourses and Enchiridion* / **Marcus Aurelius** — *Meditations* (Stoic dichotomy of control in high-responsibility leadership).
6. **Ichiro Kishimi & Fumitake Koga** — *The Courage to Be Disliked (被讨厌的勇气)* (Adlerian separation of tasks and East Asian interpersonal freedom).

