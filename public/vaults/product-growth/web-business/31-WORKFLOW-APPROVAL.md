# Workflow & Approval Systems

## What Is It?

A workflow and approval system routes a piece of work through a series of steps and decision points until it reaches a final state — approved, rejected, or returned for revision. Think of an employee submitting a purchase order: it goes to their manager, then to finance, maybe to legal if the amount is large enough, and finally gets executed or denied. The system enforces who can approve what, in what order, under what conditions, and by when. At its core, you're building a state machine where transitions are guarded by business rules and human decisions.

## Why Should You Care?

Every organization beyond a handful of people needs formal approval processes — expense reports, content publishing, code deployments, vendor onboarding, leave requests, contract reviews. Without a system, approvals happen over email and Slack, things get lost, and there's no audit trail when compliance asks "who approved this $50,000 vendor contract?" As a developer, you'll encounter these patterns in enterprise SaaS, HR platforms, procurement tools, content management systems, and internal tooling. The difference between a naive implementation (a `status` column and a prayer) and a well-architected one (state machines, delegation, SLAs, audit trails) determines whether the system scales with the organization or collapses under its own weight.

## How It Works (The Business Flow)

### Request Initiation

Everything starts with a request. A user fills out a form — a purchase requisition, a time-off request, a content draft — and submits it into the workflow. The system captures the request data, timestamps it, tags it with the requester's identity and role, and determines which workflow template applies. A $500 office supply order follows a different path than a $500,000 infrastructure contract, even though both are "purchase requests."

### State Machines for Workflow States

Every request lives in exactly one state at any given time. The set of valid states and the transitions between them form a state machine. A typical approval workflow might look like:

```html preview title="State Machines for Workflow States"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>State Machines for Workflow States</title>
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
      max-width: 1240px;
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
    svg { display: block; width: 100%; min-width: 1240px; }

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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>State Machines for Workflow States</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1240 428" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="31-workflow-approval-0-0-title 31-workflow-approval-0-0-desc">
        <title id="31-workflow-approval-0-0-title">State Machines for Workflow States</title>
        <desc id="31-workflow-approval-0-0-desc">Architecture diagram for State Machines for Workflow States illustrating relationships across draft, submitted, under_review, approved and 3 related components.</desc>
        <defs>
          <pattern id="31-workflow-approval-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="31-workflow-approval-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="31-workflow-approval-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="31-workflow-approval-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="31-workflow-approval-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#31-workflow-approval-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 200,180 H 220 V 184 H 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-workflow-approval-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 444,176 H 458 Q 464,176 464,182 V 182 Q 464,188 470,188 H 536" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#31-workflow-approval-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 688,151 H 700 Q 708,151 708,143 V 88 Q 708,80 716,80 H 788" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-workflow-approval-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 940,84 H 952 Q 960,84 960,92 V 160 Q 960,168 968,168 H 1032" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-workflow-approval-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 688,172 H 720 Q 724,172 724,176 V 176 Q 724,180 728,180 H 788" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-workflow-approval-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 688,193 H 732 Q 740,193 740,201 V 272 Q 740,280 748,280 H 788" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-workflow-approval-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 444,176 H 458 Q 464,176 464,182 V 182 Q 464,188 470,188 H 536"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: draft">
          <rect class="dd-mask" x="48" y="148" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="148" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="124" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">draft</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: submitted">
          <rect class="dd-mask" x="292" y="148" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="148" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">submitted</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: under_review">
          <rect class="dd-mask" x="536" y="132" width="152" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="536" y="132" width="152" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="544" y="138" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="560" y="147" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="612" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">under_review</text>
          <text class="dd-wm-accent" x="680" y="222" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: approved, returned, rejected">
          <rect class="dd-mask" x="788" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="788" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="796" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="812" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="864" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">approved</text>
          <rect class="dd-mask" x="788" y="148" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="788" y="148" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="796" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="810" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="864" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">returned</text>
          <rect class="dd-mask" x="788" y="248" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="788" y="248" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="796" y="254" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="810" y="263" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="864" y="291" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">rejected</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: executed">
          <rect class="dd-mask" x="1032" y="148" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1032" y="148" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1040" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1054" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1108" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">executed</text>
        </g>
        <line class="dd-rule" x1="40" y1="376" x2="1200" y2="376" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="392" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="404" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="412" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="404" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="412" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

Each transition has a guard — a condition that must be true before the transition fires. "Can only move from `under_review` to `approved` if the approver has the `finance_manager` role and the amount is under their approval limit." Model this explicitly. A state machine library or a transitions table in your database beats scattered if-else blocks across your codebase.

### Approval Chains

An approval chain defines the ordered list of approvers a request must pass through. Chains can be:

- **Fixed**: Always the same people in the same order. Simple, but rigid. Used for low-volume, high-stakes processes.
- **Role-based**: Defined by organizational roles, not individuals. "The requester's direct manager, then the department head, then finance." People change; roles persist.
- **Dynamic**: Computed at submission time based on request attributes. Amount over $10,000? Add VP approval. Involves external vendor? Add legal review. This is where most real-world complexity lives.

### Document Routing

Requests often carry attachments and supporting documents — invoices, contracts, specifications, receipts. The system routes these alongside the request so approvers have the context they need without chasing down files over email. Version the documents: if the requester updates an attachment after initial submission, the approver should see what changed.

### Role-Based Approvals

Approvals are tied to roles, not people. The system resolves roles to individuals at runtime. "Finance Approver" might map to three people, any one of whom can approve. This prevents bottlenecks when someone is on vacation and makes the workflow resilient to organizational changes. Common role configurations:

- **Any-of**: Any one person with the role can approve (first to act wins).
- **All-of**: Every person with the role must approve (unanimous consent).
- **Quorum**: A minimum number must approve (e.g., 2 of 3 board members).

### Parallel vs Sequential Approval Flows

- **Sequential**: Step A must complete before Step B begins. The request moves through approvers one at a time. Simple to reason about, but slow — if any single approver is delayed, the whole chain stalls.
- **Parallel**: Multiple approvers review simultaneously. A contract might go to legal and finance at the same time. The request proceeds once all parallel branches complete (AND-join) or once any one completes (OR-join). Faster, but harder to implement — you need to track completion of each branch independently and handle the join logic.
- **Hybrid**: Sequential stages where some stages contain parallel approvals. Stage 1 is the manager (sequential). Stage 2 is legal and finance in parallel. Stage 3 is the VP (sequential). This is the most common real-world pattern.

### Conditional Branching

Not every request follows the same path. Conditional logic determines which steps to include:

- Amount > $50,000? Route to executive approval.
- Department is Engineering? Skip the marketing review step.
- Vendor is international? Add compliance review.

Conditions evaluate request attributes, requester metadata, or external data. Implement these as rules that the workflow engine evaluates at each transition point, not as hardcoded logic in application code. When the business changes a threshold from $50,000 to $75,000, it should be a configuration change, not a code deployment.

### SLA Enforcement and Deadline Tracking

Every approval step should have a deadline. Without SLAs, requests sit in someone's queue indefinitely. The system needs to:

1. **Set deadlines**: When a step activates, calculate its due date (e.g., 48 hours from now, 3 business days).
2. **Send reminders**: Notify the approver at intervals — when assigned, at 50% of the SLA, and approaching deadline.
3. **Escalate**: When the deadline passes, automatically escalate to the approver's manager, reassign to another qualified approver, or auto-approve/auto-reject based on policy.
4. **Track SLA metrics**: Measure average approval time per step, per approver, and per workflow type. This data reveals bottlenecks.

Business days matter. A 48-hour SLA set on Friday at 5 PM shouldn't expire Sunday at 5 PM. Account for weekends, holidays, and the organization's working calendar.

### Delegation and Proxy Approval

People go on vacation, get sick, or are simply overloaded. The system must support:

- **Delegation**: An approver assigns their approval authority to a colleague for a date range. "Sarah handles my approvals from March 1-15."
- **Proxy approval**: An admin or manager can approve on behalf of an absent approver with appropriate logging.
- **Reassignment**: A workflow admin can manually reassign a pending approval to a different qualified person.

Every proxy action must be logged — "Approved by Bob on behalf of Alice (delegated March 1-15)" — so the audit trail remains accurate.

### Audit Trails

Every action on a request must be recorded immutably:

- Who did what, when, and from where (IP, device).
- The state before and after the action.
- Any comments or justifications provided.
- Documents viewed or attached.
- Delegation context if applicable.

This is non-negotiable for regulated industries (finance, healthcare, government) and practically essential everywhere else. Store audit entries in an append-only log. Never update or delete audit records. When someone asks "who approved this and when," the answer should be instant and indisputable.

### Notification Triggers

The system must notify the right people at the right time:

- **Assignment**: "You have a new request to review."
- **Reminder**: "This approval is due in 4 hours."
- **Escalation**: "This approval has exceeded its SLA."
- **Status change**: "Your request was approved / rejected / returned."
- **Comment**: "An approver left a comment on your request."

Support multiple channels (email, Slack, in-app notifications, SMS for urgent items). Let users configure their notification preferences, but never let them silence SLA escalations.

### Workflow Templates

Most organizations have a handful of workflow types that handle 90% of requests. Define these as templates:

- Purchase requisition workflow (3 steps, amount-based branching)
- Content publishing workflow (author, editor, legal, publish)
- Employee onboarding workflow (HR, IT, manager, facilities)

Templates define the steps, roles, conditions, SLAs, and notification rules. New instances are created from templates when a request is submitted. Templates should be configurable by business admins without developer involvement.

### Versioning Workflows

Workflow definitions change over time — new approval steps get added, thresholds change, roles are reorganized. You need to version your workflow templates:

- In-flight requests continue using the workflow version they started with.
- New requests use the latest version.
- Old versions are archived but never deleted (audit requirements).

This prevents the nightmare of a policy change retroactively altering the approval path of a request that's already halfway through.

## Key Terms You'll Hear

| Term                              | What It Means                                                                                  |
| --------------------------------- | ---------------------------------------------------------------------------------------------- |
| **Workflow**                      | A defined sequence of steps that a request follows from submission to completion               |
| **State Machine**                 | A model where the request exists in exactly one state, with defined transitions between states |
| **Approval Chain**                | The ordered list of approvers or approval stages a request must pass through                   |
| **Approver**                      | A person or role authorized to approve, reject, or return a request at a given step            |
| **Delegation**                    | Temporarily transferring approval authority to another person for a defined period             |
| **Escalation**                    | Automatically routing a request to a higher authority when an SLA is breached                  |
| **SLA (Service Level Agreement)** | The maximum allowed time for an approver to act on a request                                   |
| **Parallel Approval**             | Multiple approvers reviewing simultaneously, with a join condition (all, any, quorum)          |
| **Conditional Branch**            | A decision point where the workflow path changes based on request attributes or rules          |
| **Audit Trail**                   | An immutable, timestamped log of every action taken on a request                               |
| **Workflow Template**             | A reusable definition of steps, roles, conditions, and SLAs that new requests instantiate      |
| **Proxy Approval**                | Approving on behalf of another person, with the action logged against both parties             |
| **Quorum**                        | The minimum number of approvers required to approve at a given step                            |
| **Return / Send Back**            | Sending a request back to the requester or a previous step for revision                        |

## Common Patterns

### Approval Limits by Hierarchy

Managers approve up to $5,000, directors up to $50,000, VPs up to $500,000, C-suite above that. The system determines the required approval depth at submission time based on the request amount and routes accordingly. When someone gets promoted, update their role and limit — don't rewire the workflow.

### Four-Eyes Principle

Regulated industries require that at least two different people review and approve a transaction. The system must enforce that the second approver is a different person from the first, even if both hold the same role. Also called "dual control" or "maker-checker."

### Auto-Approval Rules

Low-risk requests can skip human review entirely. Office supplies under $100 from a pre-approved vendor? Auto-approve and notify the manager for awareness. This reduces approval fatigue and speeds up routine work. But always log auto-approvals in the audit trail with the rule that triggered them.

### Recall and Withdrawal

A requester realizes they made an error after submitting. Allow them to recall the request if no approver has acted on it yet. Once an approver has started reviewing, recall should require the approver's consent or admin intervention.

### Batch Approvals

An approver with 30 pending requests shouldn't have to open each one individually. Provide a batch approval interface where they can review summaries and approve or reject multiple requests at once. Still log each as an individual action in the audit trail.

### Comment Threads

Approvers often need to ask questions or request changes before approving. Support threaded comments on each request so the conversation stays attached to the workflow instance, not scattered across email.

### Workflow Analytics Dashboard

Track cycle time (submission to completion), bottleneck steps (where requests queue up), approval rates, SLA compliance, and approver workload. This data helps the business optimize their processes and identify overloaded teams.

## Gotchas

- **Hardcoding workflow logic in application code**: When the CFO says "add a legal review step for international vendors," it shouldn't require a code deployment. Separate workflow definition from application logic. Use a rules engine or configuration-driven approach.
- **No versioning on workflow definitions**: Changing a live workflow template mid-flight corrupts in-progress requests. Always version templates and let active instances complete on their original version.
- **Ignoring time zones and business days in SLAs**: A 24-hour SLA set at 6 PM Friday shouldn't expire Saturday at 6 PM if your organization doesn't work weekends. Use business-hours-aware SLA calculations.
- **Missing delegation support**: The VP is on vacation for two weeks, and 40 requests are stuck waiting for their approval. Without delegation, someone ends up sharing login credentials — which is a security and audit nightmare.
- **Circular workflows**: A misconfigured workflow where step A routes to step B which routes back to step A creates an infinite loop. Validate workflow definitions for cycles before activation.
- **No idempotency on approval actions**: If the approver double-clicks the approve button or the network retries the request, the system shouldn't record two approvals or advance the workflow twice. Make approval actions idempotent.
- **Over-engineering the first version**: Starting with a full visual workflow designer, BPMN engine, and dynamic form builder when you have 3 workflow types and 50 users. Start with well-modeled state machines and configurable templates. Add the visual builder when you have 20+ workflow types.
- **Silent failures in notification delivery**: If the approval notification doesn't reach the approver, the request sits indefinitely. Monitor notification delivery, implement retry logic, and provide an in-app inbox as a fallback channel.
- **Not handling organizational changes**: When a department is reorganized or a role is renamed, in-flight workflows that reference the old structure break. Design role resolution to be dynamic (resolved at action time, not at submission time) so org changes don't strand requests.
- **Treating rejection as terminal**: In many workflows, rejection should allow the requester to revise and resubmit without starting from scratch. Model "returned for revision" as a distinct state from "rejected."

## Industry War Stories & Non-Obvious Best Practices

### 1. Cryptographic Payload-Hash Binding (Preventing Mid-Workflow Bait-and-Switch Edits)

**The War Story:** In a procurement approval system, a purchase requisition required sequential approvals: `Department Manager` $\rightarrow$ `Security Review` $\rightarrow$ `VP of Finance`. A requester submitted a $4,500 software order with a standard vendor bank account. After the Department Manager and Security Reviewer approved Step 1 and Step 2, the requester noticed a typo in the description and used the "Edit Request" button while the ticket was sitting in the VP of Finance's queue. The API updated the `purchase_requests` row in place—allowing an insider to quietly change the total amount from $4,500 to $45,000 and swap the vendor IBAN to a personal shell account right before Step 3. Even worse, in another incident, the VP of Finance had loaded the page at 9:00 AM (seeing $4,500), the requester edited it at 9:02 AM (to $45,000), and the VP clicked "Approve" at 9:03 AM without refreshing. The audit log recorded that all three approvers signed off on the $45,000 payout.

**Non-Obvious Best Practices:**
- **Canonical Payload Snapshot & SHA-256 Digest Binding:** Never bind an approval signature to a mutable `request_id` alone. Every time a request is submitted or revised, serialize its canonical business payload (sorted JSON keys of line items, amounts, currency, payee bank details, and SHA-256 hashes of all attached PDF contracts) into an immutable `request_revisions` snapshot row with a `payload_sha256` digest.
- **Compare-and-Swap Approval Verification:** When an approver clicks "Approve", the client must submit `(request_id, revision_number, payload_sha256)`. The backend verifies that `request.current_revision == submitted_revision`. If the requester modified the request while the approver had the tab open, the approval call fails with `409 Conflict: Request payload changed since loaded`.
- **Material-Change Reset vs. Non-Material Edit Rules:** Lock the business payload against in-place edits once `state != 'draft'`. If a requester must amend an in-flight request, create `revision_number + 1` and evaluate a field-level diff policy:
  - If **material fields** changed (`amount_cents` increased, `vendor_bank_account`, `contract_attachment_hash`, `cost_center`), automatically **invalidate all prior approvals**, log `APPROVAL_REVOKED_BY_AMENDMENT`, and reset the state machine to Step 1.

### 2. Org-Chart Mutation & Terminated/OOO Approver Re-Routing Without Deadlocking In-Flight Instances

**The War Story:** At workflow submission time, an approval engine resolved the requester's management chain (`manager_id = user_402`, `director_id = user_109`) and persisted those concrete user IDs into the `workflow_step_assignees` table. Two weeks later, the company underwent a department reorganization and `user_402` left the company (their account was deactivated in Okta/HRIS). Over 180 in-flight expense reports, vendor contracts, and access requests permanently deadlocked in `under_review` because `user_402` could no longer log in, nobody else had permission to click "Approve" on their steps, and a separate contractor who got promoted into a manager role ended up assigned as the approver for *their own* previously submitted expense report!

**Non-Obvious Best Practices:**
- **Late-Binding Role Expressions (Resolve at Step Activation, Not Submission):** Store step assignees in the workflow definition as declarative role-resolution expressions (`REL:REQUESTER_MANAGER_LVL(1)`, `ROLE:COST_CENTER_OWNER(req.cost_center_id)`, `GROUP:LEGAL_COUNSEL`) rather than static `user_id`s. Only resolve the expression to concrete human actors when the state machine actually transitions *into* that step.
- **HRIS / IdP Event-Driven Re-Evaluation:** Subscribe the workflow engine to HRIS/Identity Provider lifecycle events (`USER_DEACTIVATED`, `MANAGER_CHANGED`, `OOO_DELEGATION_ENABLED`):
  - When an active step's assigned approver is terminated or deactivated, automatically traverse up the org hierarchy (`manager_of(terminated_user)`) or fall back to the role group's designated owner, reassign the pending step, reset the step notification trigger, and record `SYSTEM_AUTO_REASSIGNED (Reason: Approver Deactivated)` in the audit log.
- **Dynamic Conflict-of-Interest & Self-Approval Guards:** Whenever an org-chart change, delegation chain, or escalation rule re-routes a step to a new target user $U$, evaluate the **Maker-Checker / Four-Eyes Invariant** at runtime:
  $$U \neq \text{request.requester\_id} \quad \land \quad U \neq \text{request.beneficiary\_id} \quad \land \quad U \notin \text{prior\_step\_approvers}$$
  If delegating or escalating to $U$ would cause a user to approve their own request (or sign off twice on two different stages of a Four-Eyes workflow), automatically skip $U$ and escalate one level higher in the reporting tree.

### 3. Workflow Definition Versioning (Pinning In-Flight Long-Running Workflows to v1 While New Requests Start on v2)

**The War Story:** A company's `Contract Approval` workflow initially had 3 steps (`Step 1: Manager` $\rightarrow$ `Step 2: Legal` $\rightarrow$ `Step 3: CFO`). An admin used the workflow builder to insert a new `Security Architecture Review` step at Step 2 and deleted an obsolete condition branch, saving the changes directly over the `workflow_templates` and `workflow_steps` rows in the database. Instantly, 300 in-flight contract requests that had been running for weeks corrupted: requests sitting at old `Step 2 (Legal)` suddenly thought they were in `Security Review`, foreign keys on completed step logs broke, and state transitions threw `InvalidStepTransitionException` because the engine tried to evaluate the new v2 DAG against v1 execution history.

**Non-Obvious Best Practices:**
- **Immutable Versioned DAG Snapshots (`template_id` + `version`):** Treat published workflow definitions like compiled immutable artifacts. Editing a workflow template must **never** mutate rows in place; publishing creates `version = N + 1` with its own immutable DAG definition JSON/rows.
- **Instance Pinning at Creation Time:** When a request is initiated, stamp `workflow_template_version = N` (or copy the resolved DAG specification directly into the workflow instance record). All in-flight instances continue executing against version $N$ until they reach a terminal state (`executed`, `rejected`, `withdrawn`), while newly submitted requests instantiate version $N + 1$.
- **Safe In-Flight Migration Protocol (For Regulatory Emergencies):** If a new compliance rule mandates that *even in-flight* requests must pass through a new step, never hot-patch the template row. Build an explicit `MigrateInstance(instance_id, target_version, step_mapping_policy)` administrative operation that replays completed audit steps against the new DAG, preserves valid cryptographic approvals where the payload and role match, pauses at the first newly required gate, and writes a formal `WORKFLOW_VERSION_MIGRATED (v1 -> v2)` audit entry.

## Quick Reference

```
Request lifecycle:
  draft → submitted → under_review → approved → executed
                          ↓              ↓
                      returned       rejected

Approval chain types:
  Fixed      → same approvers every time
  Role-based → resolved by org role at runtime
  Dynamic    → computed from request attributes and rules

Flow types:
  Sequential → A then B then C (simple, slow)
  Parallel   → A and B at same time, join when done (fast, complex)
  Hybrid     → sequential stages with parallel steps inside

Join conditions:
  AND  → all parallel approvers must complete
  OR   → any one approver is sufficient
  N-of → quorum (e.g., 2 of 3)

SLA enforcement:
  Set deadline → remind at intervals → escalate on breach → track metrics

Delegation:
  Approver assigns proxy → proxy acts on their behalf → audit logs both

Key data per workflow instance:
  request_id, workflow_template_id, template_version, requester_id,
  current_state, current_step, created_at, updated_at, due_at,
  approval_chain (snapshot), documents[], audit_log[], comments[]

Audit trail per action:
  action_id, request_id, actor_id, proxy_for (if delegated),
  action (approve/reject/return/comment/escalate), previous_state,
  new_state, timestamp, ip_address, justification

Common workflow types:
  Purchase    → amount-based branching, approval limits, four-eyes
  Content     → author → editor → legal → publish
  Leave       → employee → manager → HR (auto-approve if balance > 0)
  Onboarding  → HR → IT → manager → facilities (parallel stages)
  Contract    → legal → finance → executive (SLA-critical)
```
