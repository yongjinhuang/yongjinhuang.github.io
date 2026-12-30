# Behavioral Interview Framework

## Table of Contents

This guide is part of a 10-topic behavioral interview series:

| #                                      | Topic                       | Focus Areas                                                   |
| -------------------------------------- | --------------------------- | ------------------------------------------------------------- |
| [00](./00-FRAMEWORK.md)                | **Framework (this file)**   | STAR method, scoring, preparation strategy                    |
| [01](./01-LEADERSHIP-OWNERSHIP.md)     | Leadership & Ownership      | Initiative, accountability, influence                         |
| [02](./02-CONFLICT-RESOLUTION.md)      | Conflict Resolution         | Disagreements, difficult personalities, cross-team friction   |
| [03](./03-TECHNICAL-DECISIONS.md)      | Technical Decisions         | Trade-offs, architecture choices, stakeholder management      |
| [04](./04-FAILURE-LEARNING.md)         | Failure & Learning          | Mistakes, incidents, process improvement                      |
| [05](./05-TEAMWORK-COLLABORATION.md)   | Teamwork & Collaboration    | Cross-functional work, mentoring, team dynamics               |
| [06](./06-PRIORITIZATION-DEADLINES.md) | Prioritization & Deadlines  | Competing priorities, scope negotiation, saying no            |
| [07](./07-AMBIGUITY-PROBLEM-SOLVING.md)| Ambiguity & Problem Solving | Unclear requirements, spikes/prototypes, problem decomposition|
| [08](./08-GROWTH-CAREER.md)            | Growth & Career             | Career trajectory, critical feedback, strengths & weaknesses  |
| [09](./09-CULTURE-FIT.md)              | Culture Fit                 | Values alignment, motivation, work style & team compatibility |
| [10](./10-STORY-BANK.md)               | Story Bank                  | Pre-filled STAR examples, reusable templates, coverage matrix |

---

## What Are Behavioral Interviews?

Behavioral interviews are based on the premise that **past behavior is the best predictor of future behavior**. Instead of hypothetical questions ("What would you do if..."), interviewers ask about specific experiences ("Tell me about a time when...").

Every major tech company uses behavioral interviews:

- **Amazon**: Leadership Principles (14+), typically 2-3 behavioral rounds
- **Google**: "Googleyness and Leadership" round
- **Meta**: "Core Values" behavioral round
- **Microsoft**: Behavioral questions woven into every round
- **Apple**: Culture fit and collaboration focus

---

## How Behavioral Interviews Are Scored

Most companies use a rubric with these dimensions:

### Signal Dimensions

| Dimension           | What They Assess                      | Strong Signal                                     | Weak Signal                            |
| ------------------- | ------------------------------------- | ------------------------------------------------- | -------------------------------------- |
| **Scope of Impact** | How large was the blast radius?       | Org-wide or company-wide impact                   | Only affected your own work            |
| **Complexity**      | How hard was the problem?             | Multiple competing constraints, ambiguity         | Straightforward, well-defined          |
| **Independence**    | How much did you drive?               | You identified the problem and drove the solution | You were told exactly what to do       |
| **Self-Awareness**  | Do you understand your role honestly? | Clear about your specific contributions vs. team  | Vague, takes credit for everything     |
| **Learning**        | Did you grow from it?                 | Concrete behavior changes, process improvements   | "I learned communication is important" |

### Scoring Levels (Typical 1-4 Scale)

1. **Strong No Hire** - Cannot provide relevant examples, blames others, no self-awareness
2. **Lean No Hire** - Vague examples, limited impact, superficial learnings
3. **Lean Hire** - Clear examples with good structure, reasonable impact, genuine reflection
4. **Strong Hire** - Compelling stories with significant impact, deep self-awareness, leadership behaviors

---

## The STAR Method

STAR is the gold standard framework for structuring behavioral answers.

### S - Situation (15-20% of your answer)

Set the scene. Provide just enough context for the interviewer to understand the stakes.

**Include:**

- Your role and team
- The project or product
- Why it mattered (business context)
- Any relevant constraints

**Avoid:**

- Excessive backstory
- Names of people or companies (unless relevant)
- Technical jargon the interviewer might not follow

**Example:**

> "I was the tech lead on a team of six building our real-time notification system. We had just signed our largest enterprise client, and they needed the system to handle 10x our current throughput within three months."

### T - Task (10-15% of your answer)

Clarify your specific responsibility. What was expected of you?

**Include:**

- Your specific role in addressing the situation
- What success looked like
- Any constraints on your approach

**Example:**

> "As tech lead, I was responsible for designing the new architecture, coordinating with the infrastructure team, and making sure we hit the deadline without sacrificing reliability."

### A - Action (50-60% of your answer)

This is the core of your answer. Describe what YOU did, step by step.

**Include:**

- Specific actions you took (use "I", not "we")
- Your reasoning and decision-making process
- How you handled obstacles
- How you collaborated with others

**Avoid:**

- Being vague ("I worked hard on it")
- Hiding behind the team ("We decided to...")
- Skipping the "why" behind your actions

**Example:**

> "First, I spent two days profiling the existing system to identify bottlenecks. I discovered that 80% of our latency came from synchronous database writes. I proposed an event-driven architecture using a message queue, and I created a proof of concept over a weekend. When the infrastructure team pushed back on the added complexity, I set up a meeting where I walked them through the load test results showing we'd hit a wall at 3x current load..."

### R - Result (15-20% of your answer)

Quantify the outcome. Connect it back to business impact.

**Include:**

- Measurable results (numbers, percentages, time saved)
- Business impact
- What you learned
- What you would do differently

**Example:**

> "We launched two weeks ahead of schedule. The new system handled 15x our previous throughput with p99 latency under 200ms. The enterprise client renewed for a three-year contract worth $2.4M. I also documented the architecture patterns we used, which two other teams adopted for their own services."

---

## The CAR Method (Alternative)

CAR is a simpler alternative that works well for shorter answers:

- **C - Context**: The situation and your role
- **A - Action**: What you did and why
- **R - Result**: The outcome and impact

Use CAR when:

- The interviewer wants a quick answer
- The situation is straightforward
- You are running low on time in the interview

---

## Common Behavioral Question Categories

### Category Map

```html preview title="Category Map"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Category Map</title>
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
      max-width: 1284px;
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
    svg { display: block; width: 100%; min-width: 1284px; }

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
    <h1>Category Map</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1284 864" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-framework-0-0-title 00-framework-0-0-desc">
        <title id="00-framework-0-0-title">Category Map</title>
        <desc id="00-framework-0-0-desc">Architecture diagram for Category Map illustrating relationships across Behavioral Questions, 01 Leadership &amp; Ownership - Taking initiative - Driving projects - Influencing without authority, 02 Conflict Resolution - Dis</desc>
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
        <path class="dd-line-accent" d="M 498,112 V 124 Q 498,132 490,132 H 188 Q 180,132 180,140 V 320" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-framework-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 519,112 V 140 Q 519,148 511,148 H 460 Q 452,148 452,156 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-framework-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 539,112 V 156 Q 539,164 547,164 H 716 Q 724,164 724,172 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-framework-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 559,112 V 172 Q 559,180 567,180 H 718 a 6,6 0 0,1 12,0 H 988 Q 996,180 996,188 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-framework-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 580,112 V 188 Q 580,196 588,196 H 718 a 6,6 0 0,1 12,0 H 990 a 6,6 0 0,1 12,0 H 1124 Q 1132,196 1132,204 V 416 Q 1132,424 1124,424 H 208 Q 200,424 200,432 V 524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-framework-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 600,112 V 204 Q 600,212 608,212 H 718 a 6,6 0 0,1 12,0 H 990 a 6,6 0 0,1 12,0 H 1140 Q 1148,212 1148,220 V 432 Q 1148,440 1140,440 H 472 Q 464,440 464,448 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-framework-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 621,112 V 220 Q 621,228 629,228 H 718 a 6,6 0 0,1 12,0 H 990 a 6,6 0 0,1 12,0 H 1126 a 6,6 0 0,1 12,0 H 1156 Q 1164,228 1164,236 V 448 Q 1164,456 1156,456 H 736 Q 728,456 728,464 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-framework-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 641,112 V 236 Q 641,244 649,244 H 718 a 6,6 0 0,1 12,0 H 990 a 6,6 0 0,1 12,0 H 1126 a 6,6 0 0,1 12,0 H 1142 a 6,6 0 0,1 12,0 H 1172 Q 1180,244 1180,252 V 464 Q 1180,472 1172,472 H 992 Q 984,472 984,480 V 524" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-framework-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 661,112 V 252 Q 661,260 669,260 H 718 a 6,6 0 0,1 12,0 H 990 a 6,6 0 0,1 12,0 H 1126 a 6,6 0 0,1 12,0 H 1142 a 6,6 0 0,1 12,0 H 1158 a 6,6 0 0,1 12,0 H 1188 Q 1196,260 1196,268 V 628 Q 1196,636 1188,636 H 468 Q 460,636 460,644 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-framework-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 682,112 V 268 Q 682,276 690,276 H 718 a 6,6 0 0,1 12,0 H 990 a 6,6 0 0,1 12,0 H 1126 a 6,6 0 0,1 12,0 H 1142 a 6,6 0 0,1 12,0 H 1158 a 6,6 0 0,1 12,0 H 1174 a 6,6 0 0,1 12,0 H 1204 Q 1212,276 1212,284 V 644 Q 1212,652 1204,652 H 726 Q 718,652 718,660 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-framework-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 498,112 V 124 Q 498,132 490,132 H 188 Q 180,132 180,140 V 320"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Behavioral Questions">
          <rect class="dd-mask" x="472" y="48" width="236" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="472" y="48" width="236" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="480" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="496" y="63" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="590" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Behavioral Questions</text>
          <text class="dd-wm-accent" x="700" y="106" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 01 Leadership &amp; Ownership, 02 Conflict Resolution, 03 Technical Decisio">
          <rect class="dd-mask" x="64" y="320" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="64" y="320" width="232" height="84" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="72" y="326" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="88" y="335" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="180" y="359" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">01 Leadership &amp; Ownership</text>
          <text class="dd-txt-muted" x="180" y="377" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Taking initiative · - Driving</text>
          <text class="dd-txt-muted" x="180" y="390" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">projects · - Influencing without aut…</text>
          <rect class="dd-mask" x="336" y="320" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="336" y="320" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="344" y="326" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="358" y="335" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="452" y="359" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">02 Conflict Resolution</text>
          <text class="dd-txt-muted" x="452" y="377" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Disagreements with peers · -</text>
          <text class="dd-txt-muted" x="452" y="390" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pushback from managers · - Cross-tea…</text>
          <rect class="dd-mask" x="608" y="320" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="608" y="320" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="616" y="326" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="630" y="335" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="724" y="359" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">03 Technical Decisions</text>
          <text class="dd-txt-muted" x="724" y="377" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Trade-off analysis · - Architecture</text>
          <text class="dd-txt-muted" x="724" y="390" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">choices · - Stakeholder communication</text>
          <rect class="dd-mask" x="880" y="320" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="880" y="320" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="888" y="326" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="902" y="335" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="996" y="359" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">04 Failure &amp; Learning</text>
          <text class="dd-txt-muted" x="996" y="377" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Mistakes and incidents · - Missed</text>
          <text class="dd-txt-muted" x="996" y="390" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">deadlines · - Process improvement</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 05 Teamwork &amp; Collaboration, 06 Prioritization &amp; Deadlines, 07 Ambiguit">
          <rect class="dd-mask" x="84" y="524" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="84" y="524" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="92" y="530" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="106" y="539" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="200" y="563" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">05 Teamwork &amp; Collaboration</text>
          <text class="dd-txt-muted" x="200" y="581" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Cross-functional work · - Mentoring</text>
          <text class="dd-txt-muted" x="200" y="594" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&amp; Team dynamics</text>
          <rect class="dd-mask" x="356" y="516" width="216" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="516" width="216" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="364" y="522" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="378" y="531" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="464" y="555" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">06 Prioritization &amp;</text>
          <text class="dd-txt-ink" x="464" y="570" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Deadlines</text>
          <text class="dd-txt-muted" x="464" y="588" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Competing priorities · - Scope</text>
          <text class="dd-txt-muted" x="464" y="601" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">negotiation &amp; Saying no</text>
          <rect class="dd-mask" x="612" y="516" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="612" y="516" width="224" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="620" y="522" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="634" y="531" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="724" y="555" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">07 Ambiguity &amp; Problem</text>
          <text class="dd-txt-ink" x="724" y="570" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Solving</text>
          <text class="dd-txt-muted" x="724" y="588" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Unclear requirements · -</text>
          <text class="dd-txt-muted" x="724" y="601" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Spikes/prototypes &amp; Decomposition</text>
          <rect class="dd-mask" x="876" y="524" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="876" y="524" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="884" y="530" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="898" y="539" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="984" y="563" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">08 Growth &amp; Career</text>
          <text class="dd-txt-muted" x="984" y="581" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Career trajectory · - Critical</text>
          <text class="dd-txt-muted" x="984" y="594" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">feedback &amp; Self-awareness</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 09 Culture Fit, 10 Story Bank">
          <rect class="dd-mask" x="344" y="696" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="696" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="352" y="702" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="366" y="711" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="460" y="735" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">09 Culture Fit</text>
          <text class="dd-txt-muted" x="460" y="753" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Values alignment · - Motivation &amp;</text>
          <text class="dd-txt-muted" x="460" y="766" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Work style</text>
          <rect class="dd-mask" x="616" y="696" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="616" y="696" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="624" y="702" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="638" y="711" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="722" y="735" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">10 Story Bank</text>
          <text class="dd-txt-muted" x="722" y="753" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Multi-signal STAR stories · -</text>
          <text class="dd-txt-muted" x="722" y="766" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Coverage matrix &amp; Templates</text>
        </g>
        <line class="dd-rule" x1="40" y1="812" x2="1244" y2="812" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="828" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="840" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="848" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-security" x="160" y="840" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="180" y="848" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-backend" x="290" y="840" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="310" y="848" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="405" y="840" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="425" y="848" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

---

## Building Your Story Bank

A story bank is a collection of 8-12 prepared stories that you can adapt to multiple question types. The best stories cover more than one category.

### Step 1: Brainstorm Experiences

Write down every significant work experience from the last 3-5 years:

- Projects you led or contributed to significantly
- Times you disagreed with someone
- Failures and mistakes
- Moments you went above and beyond
- Technical decisions with real consequences
- Situations where you had to learn fast

### Step 2: Map Stories to Categories

Create a matrix:

| Story                               | Leadership | Conflict | Technical | Failure | Teamwork | Communication |
| ----------------------------------- | ---------- | -------- | --------- | ------- | -------- | ------------- |
| Notification system redesign        | X          | X        | X         |         |          | X             |
| Production incident response        | X          |          | X         | X       | X        |               |
| Cross-team API migration            | X          | X        |           |         | X        | X             |
| Feature launch that missed deadline |            |          | X         | X       |          |               |
| Mentoring junior engineer           | X          |          |           |         | X        | X             |

### Step 3: Develop Each Story with STAR

For each story in your bank, write out the full STAR format. Practice until you can tell each story naturally in 2-3 minutes.

### Step 4: Prepare Variations

Each story should have:

- A **short version** (60-90 seconds) for follow-up questions
- A **long version** (2-3 minutes) for primary questions
- **Alternate angles** emphasizing different aspects (leadership vs. technical vs. collaboration)

---

## Timing Your Answers

### The 2-3 Minute Rule

Most behavioral answers should land between 2 and 3 minutes:

| Duration        | Assessment                                                             |
| --------------- | ---------------------------------------------------------------------- |
| Under 1 minute  | Too short. Lacks detail. Interviewer will have to ask many follow-ups. |
| 1-2 minutes     | Acceptable for simple questions. May need more depth.                  |
| **2-3 minutes** | **Ideal range. Enough detail without rambling.**                       |
| 3-4 minutes     | Getting long. Tighten the Situation section.                           |
| Over 4 minutes  | Too long. You are losing the interviewer's attention.                  |

### Pacing Strategy

- **Situation + Task**: 30-45 seconds
- **Action**: 60-90 seconds
- **Result**: 20-30 seconds
- **Buffer for follow-ups**: Keep details in reserve

### Signs You Are Rambling

- The interviewer's eyes glaze over
- You are providing context that does not advance the story
- You are repeating points in different words
- You catch yourself saying "and another thing..."

### How to Self-Correct

If you realize you are going too long:

> "Let me cut to the key point here..." or "To summarize the action I took..."

---

## Handling "Tell Me About a Time..." Questions

### Step-by-Step Process

1. **Pause for 5-10 seconds.** It is completely acceptable to think. Say: "Let me think of the best example for this."
2. **Pick the strongest story** from your bank that matches the question.
3. **State the headline first.** Give the interviewer a one-sentence preview: "I'll talk about when I led the migration of our payment system to a new provider."
4. **Walk through STAR.** Follow the structure.
5. **End with the result and a brief reflection.** Do not trail off.

### What If You Do Not Have a Perfect Story?

- **Adapt a related story.** Most stories can be reframed to fit multiple questions.
- **Be honest.** "I haven't faced that exact situation, but here's the closest experience I have..."
- **Use non-work examples sparingly.** Open source contributions, side projects, and academic experiences are acceptable if you lack professional examples.

### What If They Ask for Another Example?

This is common. It means:

- They want to see breadth of experience
- Your first example did not fully answer the question
- They are looking for a specific signal they did not get

Always have at least two stories per category in your bank.

---

## Interview Day Checklist

### Before the Interview

- [ ] Review your story bank (do not memorize scripts; know the key beats)
- [ ] Research the company's values and leadership principles
- [ ] Map your stories to their specific principles
- [ ] Prepare 2-3 questions to ask the interviewer
- [ ] Rest well the night before

### During the Interview

- [ ] Listen to the full question before answering
- [ ] Take a moment to select the best story
- [ ] State the headline before diving in
- [ ] Use "I" not "we" for your contributions
- [ ] Watch the interviewer's body language for pacing
- [ ] End each answer with measurable results
- [ ] Ask clarifying questions if the question is ambiguous

### Common Mistakes to Avoid

| Mistake                     | Why It Hurts                                 | Fix                                                          |
| --------------------------- | -------------------------------------------- | ------------------------------------------------------------ |
| Using "we" for everything   | Interviewer cannot assess YOUR contribution  | Replace "we" with "I" for your actions                       |
| No measurable results       | Story feels incomplete, unverifiable         | Always quantify: time, money, users, percentage              |
| Badmouthing colleagues      | Shows poor judgment, lack of professionalism | Focus on the situation and your actions, not personalities   |
| Hypothetical answers        | Does not demonstrate past behavior           | Redirect to a real experience, even if imperfect             |
| Too much technical detail   | Loses non-technical interviewers             | Gauge your audience, explain only what is necessary          |
| Not enough technical detail | Sounds like you were not hands-on            | For technical stories, include specific tools and approaches |
| One-dimensional stories     | Only shows one competency                    | Layer your stories to demonstrate multiple signals           |

---

## Quick Reference: STAR Cheat Sheet

```
SITUATION (15-20%)
  "I was [role] on [team/project]."
  "The context was [business situation]."
  "The stakes were [why it mattered]."

TASK (10-15%)
  "My responsibility was to [specific task]."
  "Success meant [measurable goal]."

ACTION (50-60%)
  "First, I [action 1] because [reasoning]."
  "Then, I [action 2]."
  "When [obstacle] happened, I [how you handled it]."
  "I collaborated with [who] by [how]."

RESULT (15-20%)
  "As a result, [measurable outcome]."
  "The business impact was [business metric]."
  "I learned [lesson], and since then I [behavior change]."
```

---

## Preparation Timeline

| Timeframe            | Activity                                                                 |
| -------------------- | ------------------------------------------------------------------------ |
| **2-4 weeks before** | Build your story bank. Brainstorm 15-20 experiences.                     |
| **1-2 weeks before** | Write out STAR for your top 10 stories. Map to categories.               |
| **3-7 days before**  | Practice out loud. Time yourself. Record and review.                     |
| **1-2 days before**  | Research the specific company's values and principles. Map your stories. |
| **Day before**       | Light review only. Rest. Prepare logistics.                              |
| **Day of**           | Quick scan of your story headlines. Stay calm and be yourself.           |

---

_Continue to [01 - Leadership & Ownership](./01-LEADERSHIP-OWNERSHIP.md) to start preparing topic-specific stories._
