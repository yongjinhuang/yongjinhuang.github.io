# Data Model: Ticketing System (Zendesk)

A customer support ticketing system must route incoming requests from multiple channels (email, chat, web, phone) to the right agents, enforce SLA deadlines, and provide automation to handle common scenarios at scale. The data model supports omnichannel intake, skill-based routing, SLA tracking with business-hours-aware deadlines, and a flexible automation engine. The key design challenge is balancing real-time agent workload management with configurable business rules that vary by organization.

---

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
      max-width: 1272px;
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
    svg { display: block; width: 100%; min-width: 1272px; }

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
      <svg viewBox="0 0 1272 1644" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="41-ticketing-system-0-0-title 41-ticketing-system-0-0-desc">
        <title id="41-ticketing-system-0-0-title">High-Level Architecture</title>
        <desc id="41-ticketing-system-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Email, Live Chat, Web Form, Phone / IVR and 10 related components.</desc>
        <defs>
          <pattern id="41-ticketing-system-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="41-ticketing-system-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="41-ticketing-system-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="41-ticketing-system-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="41-ticketing-system-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#41-ticketing-system-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="796" height="108" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="60" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="114" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CHANNELS</text>
        <rect class="dd-zone" x="440" y="1448" width="264" height="128" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="452" y="1452" width="76" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="490" y="1461" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">DATA STORES</text>
        <rect class="dd-zone" x="372" y="296" width="404" height="108" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="384" y="300" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="432" y="309" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">BACKGROUND JOBS</text>
        <path class="dd-line-accent" d="M 164,140 V 168 Q 164,176 172,176 H 1068 Q 1076,176 1076,184 V 416 Q 1076,424 1068,424 H 637 Q 629,424 629,432 V 604" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#41-ticketing-system-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 368,140 V 184 Q 368,192 376,192 H 1084 Q 1092,192 1092,200 V 432 Q 1092,440 1084,440 H 672 Q 664,440 664,448 V 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 572,140 V 200 Q 572,208 580,208 H 1070 a 6,6 0 0,1 12,0 H 1100 Q 1108,208 1108,216 V 448 Q 1108,456 1100,456 H 708 Q 700,456 700,464 V 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 776,140 V 216 Q 776,224 784,224 H 1070 a 6,6 0 0,1 12,0 H 1086 a 6,6 0 0,1 12,0 H 1116 Q 1124,224 1124,232 V 464 Q 1124,472 1116,472 H 743 Q 735,472 735,480 V 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 682,668 V 696 Q 682,704 674,704 H 584 Q 576,704 576,712 V 772" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 568,836 V 866 Q 568,872 574,872 H 574 Q 580,872 580,878 V 940" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 564,1004 V 1032 Q 564,1040 572,1040 H 576 Q 584,1040 584,1048 V 1108" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 560,1172 V 1202 Q 560,1208 566,1208 H 566 Q 572,1208 572,1214 V 1276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 572,1340 V 1368 Q 572,1376 564,1376 H 525 Q 517,1376 517,1384 V 1476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 957,140 V 232 Q 957,240 965,240 H 1070 a 6,6 0 0,1 12,0 H 1086 a 6,6 0 0,1 12,0 H 1102 a 6,6 0 0,1 12,0 H 1132 Q 1140,240 1140,248 V 1384 Q 1140,1392 1132,1392 H 580 Q 572,1392 572,1400 V 1476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 487,388 V 480 Q 487,488 495,488 H 623 a 6,6 0 0,1 12,0 H 658 a 6,6 0 0,1 12,0 H 694 a 6,6 0 0,1 12,0 H 729 a 6,6 0 0,1 12,0 H 1148 Q 1156,488 1156,496 V 1400 Q 1156,1408 1148,1408 H 635 Q 627,1408 627,1416 V 1476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 441,388 V 496 Q 441,504 433,504 H 421 Q 413,504 413,512 V 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 676,388 V 512 Q 676,520 668,520 H 670 a 6,6 0 0,0 -12,0 H 635 a 6,6 0 0,0 -12,0 H 460 Q 452,520 452,528 V 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1003,140 V 248 Q 1003,256 1011,256 H 1070 a 6,6 0 0,1 12,0 H 1086 a 6,6 0 0,1 12,0 H 1102 a 6,6 0 0,1 12,0 H 1118 a 6,6 0 0,1 12,0 H 1134 a 6,6 0 0,1 12,0 H 1164 Q 1172,256 1172,264 V 528 Q 1172,536 1164,536 H 1162 a 6,6 0 0,0 -12,0 H 1146 a 6,6 0 0,0 -12,0 H 741 a 6,6 0 0,0 -12,0 H 706 a 6,6 0 0,0 -12,0 H 670 a 6,6 0 0,0 -12,0 H 635 a 6,6 0 0,0 -12,0 H 499 Q 491,536 491,544 V 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 164,140 V 168 Q 164,176 172,176 H 1068 Q 1076,176 1076,184 V 416 Q 1076,424 1068,424 H 637 Q 629,424 629,432 V 604"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Email, Live Chat, Web Form">
          <rect class="dd-mask" x="88" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="164" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Email</text>
          <rect class="dd-mask" x="292" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Live Chat</text>
          <rect class="dd-mask" x="496" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="518" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="572" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Web Form</text>
          <rect class="dd-mask" x="700" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="700" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="708" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="722" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="776" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Phone / IVR</text>
          <rect class="dd-mask" x="904" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="904" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="912" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="926" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="980" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent Dashboard</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: SLA Monitor Job, CSAT Survey Sender">
          <rect class="dd-mask" x="388" y="324" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="388" y="324" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="396" y="330" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="412" y="339" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="464" y="367" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SLA Monitor Job</text>
          <rect class="dd-mask" x="592" y="324" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="592" y="324" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="600" y="330" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="614" y="339" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="676" y="367" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CSAT Survey Sender</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Ticket Intake Service, Email / SMS / Push">
          <rect class="dd-mask" x="588" y="604" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="588" y="604" width="188" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="596" y="610" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="612" y="619" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="682" y="647" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ticket Intake Service</text>
          <text class="dd-wm-accent" x="768" y="662" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="368" y="604" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="604" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="610" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="619" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="452" y="647" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Email / SMS / Push</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: AI Auto-Classifier">
          <rect class="dd-mask" x="488" y="772" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="772" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="496" y="778" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="510" y="787" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="572" y="815" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AI Auto-Classifier</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: SLA Engine">
          <rect class="dd-mask" x="496" y="940" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="940" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="946" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="518" y="955" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="572" y="983" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SLA Engine</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Automation Engine">
          <rect class="dd-mask" x="492" y="1108" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="492" y="1108" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="500" y="1114" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="514" y="1123" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="572" y="1151" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Automation Engine</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Routing Engine">
          <rect class="dd-mask" x="496" y="1276" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="1276" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="1282" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="518" y="1291" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="572" y="1319" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Routing Engine</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: PostgreSQL">
          <rect class="dd-mask" x="456" y="1476" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="456" y="1476" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="464" y="1482" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="478" y="1491" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="572" y="1515" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="572" y="1533" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">tickets, comments, · agents, teams,</text>
          <text class="dd-txt-muted" x="572" y="1546" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">SLAs</text>
        </g>
        <line class="dd-rule" x1="40" y1="1592" x2="1232" y2="1592" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1608" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1620" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1628" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1620" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1628" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1620" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1628" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

| Table                | Purpose                                     | Why It Exists                                                                                                   |
| -------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **organizations**    | Customer support organization configuration | Top-level entity defining timezone, business hours, and plan; each organization is a separate support operation |
| **agents**           | Support agents with skills and capacity     | Enables skill-based routing and load balancing; tracks real-time availability                                   |
| **teams**            | Groups of agents with assignment strategies | Organizes agents by specialty (billing, technical, etc.) and configures how work is distributed                 |
| **tickets**          | Core support request records                | The central entity tracking each customer issue from creation to resolution                                     |
| **comments**         | Threaded conversation on tickets            | Supports both public customer-facing replies and private internal notes on the same ticket                      |
| **sla_policies**     | Service level agreement rules               | Defines response and resolution time targets by priority; enables SLA breach alerting                           |
| **automation_rules** | Event-driven business logic                 | Replaces manual work with automated routing, tagging, and escalation; executes on ticket events                 |
| **custom_fields**    | Organization-specific ticket fields         | Enables each organization to capture domain-specific data without schema changes                                |

---

## Detailed Field Descriptions

### organizations

| Field               | Type     | Description                                                                                   |
| ------------------- | -------- | --------------------------------------------------------------------------------------------- |
| org_id              | PK, UUID | Unique organization identifier                                                                |
| name                | VARCHAR  | Organization display name                                                                     |
| timezone            | VARCHAR  | IANA timezone (e.g., "America/New_York"); critical for SLA calculations during business hours |
| business_hours_json | JSONB    | Per-day start/end times and holidays; SLA timers pause outside business hours                 |
| plan_tier           | ENUM     | free, pro, enterprise; determines feature access (automations, SLA, custom fields)            |

### agents

| Field        | Type               | Description                                                                                |
| ------------ | ------------------ | ------------------------------------------------------------------------------------------ |
| agent_id     | PK, UUID           | Unique agent identifier                                                                    |
| org_id       | FK → organizations | Which organization this agent belongs to                                                   |
| name         | VARCHAR            | Agent display name                                                                         |
| email        | VARCHAR            | Agent email for notifications                                                              |
| skills       | ARRAY              | Agent competencies (e.g., "billing", "technical", "spanish"); used for skill-based routing |
| max_capacity | INT                | Maximum number of concurrent tickets this agent can handle                                 |
| current_load | INT                | Current number of assigned open tickets; updated in real-time                              |
| status       | ENUM               | online, away, offline; only online agents receive new assignments                          |

### teams

| Field           | Type               | Description                                                                                               |
| --------------- | ------------------ | --------------------------------------------------------------------------------------------------------- |
| team_id         | PK, UUID           | Unique team identifier                                                                                    |
| org_id          | FK → organizations | Which organization this team belongs to                                                                   |
| name            | VARCHAR            | Team name (e.g., "Billing Support", "Technical Tier 2")                                                   |
| assignment_mode | ENUM               | round_robin (equal distribution), load_balanced (least loaded agent), skill_based (match required skills) |

### tickets

| Field              | Type               | Description                                                                                                                     |
| ------------------ | ------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| ticket_id          | PK, UUID           | Unique ticket identifier; often displayed as a sequential number to customers                                                   |
| org_id             | FK → organizations | Which organization handles this ticket                                                                                          |
| subject            | VARCHAR            | Brief description of the issue                                                                                                  |
| description        | TEXT               | Full initial message from the customer                                                                                          |
| status             | ENUM               | new (unassigned), open (assigned, working), pending (waiting on customer), solved (agent resolved), closed (confirmed resolved) |
| priority           | ENUM               | low, medium, high, urgent; drives SLA deadlines and queue ordering                                                              |
| category           | VARCHAR            | Issue category (billing, bug, feature_request, account); used for routing and reporting                                         |
| assigned_agent_id  | FK → agents        | Currently assigned agent; null when unassigned                                                                                  |
| assigned_team_id   | FK → teams         | Currently assigned team; tickets are assigned to teams, then to agents within the team                                          |
| requester_id       | FK → users         | The customer who submitted the ticket                                                                                           |
| requester_email    | VARCHAR            | Customer email (denormalized for quick display without joining users table)                                                     |
| channel            | ENUM               | email, chat, web, api, phone; which channel the ticket came from                                                                |
| sla_policy_id      | FK → sla_policies  | Which SLA policy applies to this ticket                                                                                         |
| first_response_due | TIMESTAMP          | Deadline for first agent response; calculated from SLA policy and business hours                                                |
| resolution_due     | TIMESTAMP          | Deadline for ticket resolution; calculated from SLA policy and business hours                                                   |
| first_responded_at | TIMESTAMP          | When the first agent response was sent; null until responded                                                                    |
| resolved_at        | TIMESTAMP          | When the ticket was marked solved; null while open                                                                              |
| tags               | ARRAY              | Flexible labels for categorization and automation matching (e.g., "vip", "escalated", "bug-confirmed")                          |

### comments

| Field            | Type              | Description                                                                                         |
| ---------------- | ----------------- | --------------------------------------------------------------------------------------------------- |
| comment_id       | PK, UUID          | Unique comment identifier                                                                           |
| ticket_id        | FK → tickets      | Which ticket this comment belongs to                                                                |
| author_id        | FK → users/agents | Who wrote this comment                                                                              |
| author_type      | ENUM              | agent, customer, system; system comments track automated actions (assignment changes, SLA breaches) |
| body             | TEXT              | Comment content; supports rich text                                                                 |
| is_internal      | BOOLEAN           | If true, only visible to agents (internal notes); if false, visible to the customer                 |
| attachments_json | JSONB             | Array of attachment references (file name, size, storage URL)                                       |
| created_at       | TIMESTAMP         | When the comment was posted                                                                         |

### sla_policies

| Field           | Type               | Description                                                                                                                  |
| --------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| sla_id          | PK, UUID           | Unique SLA policy identifier                                                                                                 |
| org_id          | FK → organizations | Which organization this SLA belongs to                                                                                       |
| name            | VARCHAR            | Policy name (e.g., "Enterprise SLA", "Standard SLA")                                                                         |
| conditions_json | JSONB              | When this SLA applies (e.g., priority = urgent AND channel = phone); first matching SLA wins                                 |
| targets_json    | JSONB              | Time targets by priority: `{"urgent": {"first_response": 30, "resolution": 240}, "high": {...}}` in minutes of business time |

### automation_rules

| Field           | Type               | Description                                                                                      |
| --------------- | ------------------ | ------------------------------------------------------------------------------------------------ |
| rule_id         | PK, UUID           | Unique rule identifier                                                                           |
| org_id          | FK → organizations | Which organization this rule belongs to                                                          |
| name            | VARCHAR            | Human-readable rule name                                                                         |
| trigger         | ENUM               | on_create (when ticket is created), on_update (when ticket changes), time_based (periodic check) |
| conditions_json | JSONB              | When the rule fires (e.g., status = new AND category = billing); evaluated against ticket state  |
| actions_json    | JSONB              | What happens: assign to team/agent, add tags, send notification, change priority, escalate       |
| is_active       | BOOLEAN            | Toggle to enable/disable without deleting                                                        |
| execution_order | INT                | Rules are evaluated in this order; first matching rule may stop further evaluation               |

### custom_fields

| Field        | Type               | Description                                                          |
| ------------ | ------------------ | -------------------------------------------------------------------- |
| field_id     | PK, UUID           | Unique field identifier                                              |
| org_id       | FK → organizations | Which organization defined this field                                |
| name         | VARCHAR            | Field display name (e.g., "Product Version", "Account Tier")         |
| field_type   | ENUM               | text, number, dropdown, checkbox, date; determines the editor widget |
| options_json | JSONB              | For dropdown fields, the list of allowed values                      |
| required     | BOOLEAN            | Whether agents must fill this field before solving a ticket          |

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
      <svg viewBox="0 0 960 1260" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="41-ticketing-system-1-1-title 41-ticketing-system-1-1-desc">
        <title id="41-ticketing-system-1-1-title">ER Diagram</title>
        <desc id="41-ticketing-system-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across organizations, agents, teams, tickets and 4 related components.</desc>
        <defs>
          <pattern id="41-ticketing-system-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="41-ticketing-system-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="41-ticketing-system-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="41-ticketing-system-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="41-ticketing-system-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#41-ticketing-system-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 457,196 V 208 Q 457,216 465,216 H 784 Q 792,216 792,224 V 556 Q 792,564 784,564 H 250 Q 242,564 242,572 V 704" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 483,196 V 224 Q 483,232 491,232 H 800 Q 808,232 808,240 V 572 Q 808,580 800,580 H 482 Q 474,580 474,588 V 740" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 380,196 V 240 Q 380,248 372,248 H 220 Q 212,248 212,256 V 340" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 508,196 V 256 Q 508,264 516,264 H 786 a 6,6 0 0,1 12,0 H 816 Q 824,264 824,272 V 588 Q 824,596 816,596 H 714 Q 706,596 706,604 V 732" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 405,196 V 272 Q 405,280 413,280 H 436 Q 444,280 444,288 V 340" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 431,196 V 288 Q 431,296 439,296 H 438 a 6,6 0 0,1 12,0 H 668 Q 676,296 676,304 V 356" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 158,544 V 604 Q 158,612 166,612 H 174 Q 182,612 182,620 V 704" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 194,544 V 620 Q 194,628 202,628 H 236 a 6,6 0 0,1 12,0 H 406 Q 414,628 414,636 V 740" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 230,544 V 636 Q 230,644 238,644 H 236 a 6,6 0 0,1 12,0 H 408 a 6,6 0 0,1 12,0 H 468 a 6,6 0 0,1 12,0 H 638 Q 646,644 646,652 V 732" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 266,544 V 652 Q 266,660 274,660 H 408 a 6,6 0 0,1 12,0 H 468 a 6,6 0 0,1 12,0 H 640 a 6,6 0 0,1 12,0 H 700 a 6,6 0 0,1 12,0 H 832 Q 840,660 840,668 V 920 Q 840,928 832,928 H 456 Q 448,928 448,936 V 972" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#41-ticketing-system-1-1-arrow)"/>
        <rect class="dd-mask" x="485" y="571" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="517" y="580" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="816" y="400" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="848" y="409" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="264" y="229" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="296" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="832" y="424" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="864" y="433" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="413" y="232" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="445" y="241" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="522" y="277" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="554" y="286" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="190" y="652" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="240" y="661" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ASSIGNED TO O…</text>
        <rect class="dd-mask" x="254" y="609" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="304" y="618" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ASSIGNED TO O…</text>
        <rect class="dd-mask" x="388" y="625" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="438" y="634" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE SLA POLIC…</text>
        <rect class="dd-mask" x="505" y="641" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="553" y="650" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· CONVERSATION…</text>
        <rect class="dd-mask" x="348" y="48" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="348" y="48" width="192" height="148" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="348" y1="92" x2="540" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="360" y="63" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="360" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">organizations</text>
        <text class="dd-txt-ink" x="360" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID org_id PK</text>
        <text class="dd-txt-ink" x="360" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="360" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR timezone</text>
        <text class="dd-txt-ink" x="360" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB business_hours_json</text>
        <text class="dd-txt-ink" x="360" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM plan_tier</text>
        <rect class="dd-mask" x="116" y="704" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="116" y="704" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="116" y1="748" x2="308" y2="748" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="128" y="719" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="128" y="738" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">agents</text>
        <text class="dd-txt-ink" x="128" y="764" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID agent_id PK</text>
        <text class="dd-txt-ink" x="128" y="782" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID org_id FK</text>
        <text class="dd-txt-ink" x="128" y="800" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="128" y="818" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR email</text>
        <text class="dd-txt-ink" x="128" y="836" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ARRAY skills</text>
        <text class="dd-txt-ink" x="128" y="854" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT max_capacity</text>
        <text class="dd-txt-ink" x="128" y="872" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT current_load</text>
        <text class="dd-txt-ink" x="128" y="890" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="348" y="740" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="348" y="740" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="348" y1="784" x2="540" y2="784" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="360" y="755" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="360" y="774" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">teams</text>
        <text class="dd-txt-ink" x="360" y="800" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID team_id PK</text>
        <text class="dd-txt-ink" x="360" y="818" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID org_id FK</text>
        <text class="dd-txt-ink" x="360" y="836" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="360" y="854" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM assignment_mode</text>
        <rect class="dd-mask" x="116" y="340" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="116" y="340" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="116" y1="384" x2="308" y2="384" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="128" y="355" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="128" y="374" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">tickets</text>
        <text class="dd-txt-ink" x="128" y="400" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID ticket_id PK</text>
        <text class="dd-txt-ink" x="128" y="418" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID org_id FK</text>
        <text class="dd-txt-ink" x="128" y="436" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR subject</text>
        <text class="dd-txt-ink" x="128" y="454" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT description</text>
        <text class="dd-txt-ink" x="128" y="472" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="128" y="490" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM priority</text>
        <text class="dd-txt-ink" x="128" y="508" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR category</text>
        <text class="dd-txt-ink" x="128" y="526" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="580" y="732" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="580" y="732" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="580" y1="776" x2="772" y2="776" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="592" y="747" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="592" y="766" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">sla_policies</text>
        <text class="dd-txt-ink" x="592" y="792" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID sla_id PK</text>
        <text class="dd-txt-ink" x="592" y="810" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID org_id FK</text>
        <text class="dd-txt-ink" x="592" y="828" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="592" y="846" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB conditions_json</text>
        <text class="dd-txt-ink" x="592" y="864" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB targets_json</text>
        <rect class="dd-mask" x="348" y="340" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="348" y="340" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="348" y1="384" x2="540" y2="384" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="360" y="355" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="360" y="374" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">automation_rules</text>
        <text class="dd-txt-ink" x="360" y="400" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID rule_id PK</text>
        <text class="dd-txt-ink" x="360" y="418" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID org_id FK</text>
        <text class="dd-txt-ink" x="360" y="436" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="360" y="454" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM trigger</text>
        <text class="dd-txt-ink" x="360" y="472" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB conditions_json</text>
        <text class="dd-txt-ink" x="360" y="490" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB actions_json</text>
        <text class="dd-txt-ink" x="360" y="508" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN is_active</text>
        <text class="dd-txt-ink" x="360" y="526" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="580" y="356" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="580" y="356" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="580" y1="400" x2="772" y2="400" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="592" y="371" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="592" y="390" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">custom_fields</text>
        <text class="dd-txt-ink" x="592" y="416" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID field_id PK</text>
        <text class="dd-txt-ink" x="592" y="434" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID org_id FK</text>
        <text class="dd-txt-ink" x="592" y="452" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="592" y="470" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM field_type</text>
        <text class="dd-txt-ink" x="592" y="488" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB options_json</text>
        <text class="dd-txt-ink" x="592" y="506" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN required</text>
        <rect class="dd-mask" x="348" y="972" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="348" y="972" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="348" y1="1016" x2="540" y2="1016" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="360" y="987" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="360" y="1006" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">comments</text>
        <text class="dd-txt-ink" x="360" y="1032" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID comment_id PK</text>
        <text class="dd-txt-ink" x="360" y="1050" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID ticket_id FK</text>
        <text class="dd-txt-ink" x="360" y="1068" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID author_id FK</text>
        <text class="dd-txt-ink" x="360" y="1086" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM author_type</text>
        <text class="dd-txt-ink" x="360" y="1104" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT body</text>
        <text class="dd-txt-ink" x="360" y="1122" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN is_internal</text>
        <text class="dd-txt-ink" x="360" y="1140" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB attachments_json</text>
        <text class="dd-txt-ink" x="360" y="1158" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <line class="dd-rule" x1="40" y1="1208" x2="920" y2="1208" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1224" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1234" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1242" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="1234" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1242" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---


## Data Flow

1. **Ticket Submission**: A customer submits a request via any channel (email, chat, web form, API, phone). A `tickets` record is created with status = `new`, the submission channel recorded, and the requester information captured.

2. **Auto-Classification (AI)**: An ML model analyzes the ticket's subject and description to predict category, priority, and sentiment. This saves agents from manual triage on high-volume queues.

3. **SLA Matching**: The system evaluates `sla_policies` conditions against the ticket (priority, channel, tags). The first matching SLA policy is assigned. `first_response_due` and `resolution_due` are calculated using the SLA targets and the organization's `business_hours_json` (pausing the timer outside business hours and on holidays).

4. **Automation Execution**: `automation_rules` with `trigger = on_create` are evaluated in `execution_order`. Rules match against ticket properties (category, priority, tags, channel) and execute actions like: assign to a team, add tags, set priority, send an auto-response, or escalate.

5. **Team Routing**: The ticket is assigned to a `teams` record. Based on the team's `assignment_mode`:

   - **Round robin**: Next agent in rotation
   - **Load balanced**: Agent with lowest `current_load` relative to `max_capacity`
   - **Skill based**: Agent whose `skills` match the ticket's required skills (derived from category/tags)

6. **Agent Assignment**: The selected agent's `current_load` is incremented. The ticket's `assigned_agent_id` is set and status moves to `open`.

7. **Agent Response**: The agent creates a `comments` record. If `is_internal = false`, the customer is notified. If this is the first public agent reply, `first_responded_at` is set and checked against `first_response_due` for SLA compliance.

8. **Conversation Loop**: Customer and agent exchange `comments`. The ticket status toggles between `open` (agent working) and `pending` (waiting on customer). Each status change may trigger `on_update` automation rules.

9. **SLA Monitoring**: A background job continuously checks tickets approaching their `first_response_due` or `resolution_due` deadlines. Approaching deadlines trigger warning notifications. Breached SLAs trigger escalation automation rules (reassign to senior agent, notify manager).

10. **Resolution**: The agent marks the ticket as `solved` and `resolved_at` is recorded. After a cooldown period (e.g., 48 hours without customer reply), the ticket auto-closes. If the customer replies during cooldown, it reopens.

11. **Customer Satisfaction**: After resolution, a CSAT survey is sent. The rating is stored and used for agent performance analytics.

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
      <svg viewBox="0 0 960 2984" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="41-ticketing-system-2-2-title 41-ticketing-system-2-2-desc">
        <title id="41-ticketing-system-2-2-title">Data Flow</title>
        <desc id="41-ticketing-system-2-2-desc">Architecture diagram for Data Flow illustrating relationships across Customer submits request via email/chat/web/phone, Create ticket status = new, AI classifies: category, priority, sentiment, Match SLA policy by condit</desc>
        <defs>
          <pattern id="41-ticketing-system-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="41-ticketing-system-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="41-ticketing-system-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="41-ticketing-system-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="41-ticketing-system-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#41-ticketing-system-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 470,108 V 125 Q 470,128 473,128 H 473 Q 476,128 476,131 V 172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,232 V 245 Q 480,252 473,252 H 473 Q 466,252 466,259 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 462,356 V 368 Q 462,376 470,376 H 476 Q 484,376 484,384 V 420" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,480 V 544" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,632 V 645 Q 472,652 465,652 H 465 Q 458,652 458,659 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 470,756 V 776 H 472 V 820" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 472,876 V 940" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#41-ticketing-system-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 437,1004 V 1016 Q 437,1024 429,1024 H 270 Q 262,1024 262,1032 V 1100" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,1004 V 1032 Q 472,1040 480,1040 H 490 Q 498,1040 498,1048 V 1100" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 507,1004 V 1048 Q 507,1056 515,1056 H 698 Q 706,1056 706,1064 V 1100" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 266,1156 V 1172 Q 266,1180 274,1180 H 433 Q 441,1180 441,1188 V 1256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 494,1156 V 1188 Q 494,1196 486,1196 H 480 Q 472,1196 472,1204 V 1256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 710,1160 V 1204 Q 710,1212 702,1212 H 511 Q 503,1212 503,1220 V 1256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,1316 V 1336 H 470 V 1380" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 470,1440 V 1460 H 472 V 1504" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 433,1568 V 1580 Q 433,1588 441,1588 H 462 Q 470,1588 470,1596 V 1648" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 487,1568 V 1596 Q 487,1604 495,1604 H 788 Q 796,1604 796,1612 V 1720 Q 796,1728 788,1728 H 519 Q 511,1728 511,1736 V 1788" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 470,1708 V 1736 Q 470,1744 462,1744 H 461 Q 453,1744 453,1752 V 1788" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 470,1844 V 1908" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 442,1972 V 1984 Q 442,1992 450,1992 H 464 Q 472,1992 472,2000 V 2052" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 498,1972 V 2000 Q 498,2008 506,2008 H 804 Q 812,2008 812,2016 V 2248 Q 812,2256 804,2256 H 511 Q 503,2256 503,2264 V 2332" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,2108 V 2172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,2236 V 2332" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,2388 V 2452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,2512 V 2524 Q 472,2532 480,2532 H 483 Q 491,2532 491,2540 V 2592" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 445,2592 V 2556 Q 445,2548 437,2548 H 152 Q 144,2548 144,2540 V 2296 Q 144,2288 152,2288 H 433 Q 441,2288 441,2296 V 2332" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,2660 V 2724" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 472,2780 V 2844" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#41-ticketing-system-2-2-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 472,876 V 940"/>
        <rect class="dd-mask" x="314" y="1005" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="350" y="1014" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ROUND ROBIN</text>
        <rect class="dd-mask" x="506" y="1064" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="548" y="1073" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOAD BALANCED</text>
        <rect class="dd-mask" x="570" y="1037" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="606" y="1046" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SKILL BASED</text>
        <rect class="dd-mask" x="478" y="1612" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="494" y="1621" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="630" y="1585" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="642" y="1594" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="480" y="2016" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="496" y="2025" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="643" y="1989" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="655" y="1998" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="480" y="2278" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="496" y="2287" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="278" y="2529" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="294" y="2538" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="480" y="2686" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="492" y="2695" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Customer submits request, Create ticket, AI classifies: category,">
          <rect class="dd-mask" x="364" y="48" width="212" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="364" y="48" width="212" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Customer submits request</text>
          <text class="dd-txt-muted" x="470" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">via email/chat/web/phone</text>
          <rect class="dd-mask" x="404" y="172" width="136" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="172" width="136" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="198" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create ticket</text>
          <text class="dd-txt-muted" x="472" y="216" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status = new</text>
          <rect class="dd-mask" x="364" y="296" width="212" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="296" width="212" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="322" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AI classifies: category,</text>
          <text class="dd-txt-muted" x="470" y="340" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">priority, sentiment</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Match SLA policy, Calculate first_response_due, Run automation_rules">
          <rect class="dd-mask" x="396" y="420" width="152" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="396" y="420" width="152" height="60" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="472" y="446" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Match SLA policy</text>
          <text class="dd-txt-muted" x="472" y="464" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">by conditions</text>
          <rect class="dd-mask" x="380" y="544" width="184" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="380" y="544" width="184" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="570" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Calculate</text>
          <text class="dd-txt-ink" x="472" y="585" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">first_response_due</text>
          <text class="dd-txt-muted" x="472" y="603" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and resolution_due · using</text>
          <text class="dd-txt-muted" x="472" y="616" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">business_hours</text>
          <rect class="dd-mask" x="380" y="696" width="180" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="380" y="696" width="180" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="722" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Run automation_rules</text>
          <text class="dd-txt-muted" x="470" y="740" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">trigger = on_create</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Route to team, Assignment mode?, Next agent in rotation">
          <rect class="dd-mask" x="404" y="820" width="136" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="820" width="136" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="852" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Route to team</text>
          <rect class="dd-mask" x="396" y="940" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="396" y="940" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="404" y="946" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="424" y="955" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="472" y="983" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Assignment mode?</text>
          <rect class="dd-mask" x="164" y="1100" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="164" y="1100" width="196" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="262" y="1132" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Next agent in rotation</text>
          <rect class="dd-mask" x="400" y="1100" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="1100" width="196" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="498" y="1132" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent with lowest load</text>
          <rect class="dd-mask" x="636" y="1100" width="140" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="636" y="1100" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="706" y="1126" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent matching</text>
          <text class="dd-txt-muted" x="706" y="1144" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">required skills</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Assign agent, Agent responds">
          <rect class="dd-mask" x="404" y="1256" width="136" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1256" width="136" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="1282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Assign agent</text>
          <text class="dd-txt-muted" x="472" y="1300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status = open</text>
          <rect class="dd-mask" x="400" y="1380" width="140" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="1380" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="1406" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent responds</text>
          <text class="dd-txt-muted" x="470" y="1424" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">create comment</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: First public reply?, Set first_responded_at, Continue conversation">
          <rect class="dd-mask" x="384" y="1504" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1504" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="1510" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="412" y="1519" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="472" y="1547" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">First public reply?</text>
          <rect class="dd-mask" x="372" y="1648" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="1648" width="196" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="1674" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Set first_responded_at</text>
          <text class="dd-txt-muted" x="470" y="1692" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Check SLA compliance</text>
          <rect class="dd-mask" x="376" y="1788" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1788" width="188" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="1820" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Continue conversation</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Waiting on customer?, status = pending, Customer replied?">
          <rect class="dd-mask" x="380" y="1908" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="380" y="1908" width="180" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="388" y="1914" width="40" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="408" y="1923" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="470" y="1951" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Waiting on customer?</text>
          <rect class="dd-mask" x="396" y="2052" width="152" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="2052" width="152" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="2084" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">status = pending</text>
          <rect class="dd-mask" x="392" y="2172" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="392" y="2172" width="160" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="400" y="2178" width="40" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="420" y="2187" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="472" y="2215" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Customer replied?</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: status = open, Agent marks solved, Customer replies">
          <rect class="dd-mask" x="404" y="2332" width="136" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="2332" width="136" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="2364" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">status = open</text>
          <rect class="dd-mask" x="388" y="2452" width="168" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="388" y="2452" width="168" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="2478" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Agent marks solved</text>
          <text class="dd-txt-muted" x="472" y="2496" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Set resolved_at</text>
          <rect class="dd-mask" x="396" y="2592" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="396" y="2592" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="404" y="2598" width="40" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="424" y="2607" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="472" y="2629" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Customer replies</text>
          <text class="dd-txt-muted" x="472" y="2647" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">within cooldown?</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Auto-close ticket, Send CSAT survey">
          <rect class="dd-mask" x="392" y="2724" width="160" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="2724" width="160" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="2756" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Auto-close ticket</text>
          <rect class="dd-mask" x="396" y="2844" width="152" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="2844" width="152" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="2876" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Send CSAT survey</text>
        </g>
        <line class="dd-rule" x1="40" y1="2932" x2="920" y2="2932" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="2948" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="2960" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="2968" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="2960" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="2968" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="265" y="2960" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="285" y="2968" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-focal" x="395" y="2960" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="2968" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## Key Design Decisions for Interviews

- **Why business_hours_json on organizations?** SLA deadlines must account for business hours. A ticket submitted at 5pm Friday with a 4-hour SLA should not be due at 9pm Friday -- it should be due at 1pm Monday. The business_hours_json (including holidays) enables accurate SLA calculation across timezones and work schedules.

- **Why current_load on agents instead of computing it?** Counting open tickets per agent on every assignment would require a query across all tickets. Maintaining current_load as a denormalized counter enables O(1) assignment decisions. The trade-off is keeping it synchronized, which is managed by incrementing on assign and decrementing on resolve/close.

- **Why is_internal on comments?** Support teams need to discuss tickets privately (e.g., "This customer is on a legacy plan, check with billing"). Internal notes live in the same conversation thread for context but are never shown to the customer. This eliminates the need for a separate internal communication tool.

- **Why automation_rules with JSON conditions/actions instead of code?** Non-technical support managers need to configure routing and escalation rules. JSON-based rules with a UI builder are accessible to non-developers. The execution_order field ensures deterministic behavior when multiple rules match.

- **Why denormalize requester_email on tickets?** Ticket lists are queried constantly. Joining to the users table for every ticket list view adds latency. Denormalizing the email (which rarely changes) enables fast ticket list rendering. If the email does change, a background job updates the denormalized copies.

- **Why separate teams from agents?** An agent may belong to multiple teams (e.g., both "Billing" and "Spanish Language Support"). Teams define assignment strategies, not just groupings. A billing team might use skill-based routing while the general team uses round-robin.

- **Why custom_fields as a separate table?** Every support organization has unique data needs (product version, account type, severity classification). Custom fields enable this without schema migrations. The field values are stored in the ticket's metadata (or a separate custom_field_values table for indexing).
