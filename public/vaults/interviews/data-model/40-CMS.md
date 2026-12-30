# Data Model: Content Management System (Contentful/WordPress)

A headless CMS provides content infrastructure that decouples content creation from presentation. The data model must support user-defined content structures (content types with custom fields), locale-aware content for internationalization, a full version history for every entry, editorial workflows with approval stages, and webhook-driven integrations. The central design challenge is storing structured content whose schema is defined by users, not by developers.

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1428" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="40-cms-0-0-title 40-cms-0-0-desc">
        <title id="40-cms-0-0-title">High-Level Architecture</title>
        <desc id="40-cms-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Content Editor / Admin, Website / Mobile App, Management API CRUD content, Delivery API Read-only, published content and 7 related compon</desc>
        <defs>
          <pattern id="40-cms-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="40-cms-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="40-cms-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="40-cms-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="40-cms-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#40-cms-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="120" y="856" width="664" height="128" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="132" y="860" width="108" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="186" y="869" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">EXTERNAL SERVICES</text>
        <path class="dd-line-accent" d="M 338,140 V 168 Q 338,176 346,176 H 444 Q 452,176 452,184 V 260" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#40-cms-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 491,328 V 356 Q 491,364 499,364 H 796 Q 804,364 804,372 V 1168 Q 804,1176 796,1176 H 493 Q 485,1176 485,1184 V 1260" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 456,328 V 372 Q 456,380 464,380 H 548 Q 556,380 556,388 V 464" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 421,328 V 388 Q 421,396 413,396 H 352 Q 344,396 344,404 V 464" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 348,528 V 560 Q 348,568 356,568 H 440 Q 448,568 448,576 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 442,716 V 744 Q 442,752 450,752 H 454 Q 462,752 462,760 V 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 481,716 V 760 Q 481,768 489,768 H 676 Q 684,768 684,776 V 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 403,716 V 776 Q 403,784 395,784 H 190 Q 182,784 182,792 V 884" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 578,140 V 184 Q 578,192 586,192 H 812 Q 820,192 820,200 V 792 Q 820,800 812,800 H 810 a 6,6 0 0,0 -12,0 H 690 a 6,6 0 0,0 -12,0 H 468 a 6,6 0 0,0 -12,0 H 230 Q 222,800 222,808 V 884" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 226,968 V 996 Q 226,1004 234,1004 H 458 Q 466,1004 466,1012 V 1072" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 459,1140 V 1184 Q 459,1192 451,1192 H 419 Q 411,1192 411,1200 V 1260" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 560,532 V 576 Q 560,584 568,584 H 798 a 6,6 0 0,1 12,0 H 828 Q 836,584 836,592 V 808 Q 836,816 828,816 H 810 a 6,6 0 0,0 -12,0 H 690 a 6,6 0 0,0 -12,0 H 468 a 6,6 0 0,0 -12,0 H 270 Q 262,816 262,824 V 884" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 338,140 V 168 Q 338,176 346,176 H 444 Q 452,176 452,184 V 260"/>
        <rect class="dd-mask" x="345" y="157" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="395" y="166" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CREATE/EDIT CON…</text>
        <rect class="dd-mask" x="466" y="361" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="506" y="370" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UPLOAD MEDIA</text>
        <rect class="dd-mask" x="356" y="549" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="398" y="558" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUBLISH EVENT</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Content Editor / Admin, Website / Mobile App">
          <rect class="dd-mask" x="240" y="76" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="240" y="76" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="248" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="262" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="338" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content Editor / Admin</text>
          <rect class="dd-mask" x="488" y="76" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="488" y="76" width="180" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="496" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="512" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="578" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Website / Mobile App</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Management API">
          <rect class="dd-mask" x="376" y="260" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="376" y="260" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="384" y="266" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="398" y="275" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="452" y="297" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Management API</text>
          <text class="dd-txt-muted" x="452" y="315" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">CRUD content</text>
          <text class="dd-wm-accent" x="520" y="322" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Workflow Engine, S3 / Object Storage">
          <rect class="dd-mask" x="264" y="464" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="264" y="464" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="272" y="470" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="286" y="479" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="340" y="507" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Workflow Engine</text>
          <rect class="dd-mask" x="468" y="464" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="468" y="464" width="176" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="476" y="470" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="494" y="479" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="556" y="501" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">S3 / Object Storage</text>
          <text class="dd-txt-muted" x="556" y="519" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">assets, media files</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Webhook Dispatcher">
          <rect class="dd-mask" x="368" y="652" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="368" y="652" width="168" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="376" y="658" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="390" y="667" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="452" y="695" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Webhook Dispatcher</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: CDN, Static Site Generator, Search Index">
          <rect class="dd-mask" x="136" y="884" width="172" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="136" y="884" width="172" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="144" y="890" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="162" y="899" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="222" y="923" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN</text>
          <text class="dd-txt-muted" x="222" y="941" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Asset delivery + · cache</text>
          <text class="dd-txt-muted" x="222" y="954" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">invalidation</text>
          <rect class="dd-mask" x="360" y="892" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="892" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="368" y="898" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="382" y="907" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="454" y="929" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Static Site Generator</text>
          <text class="dd-txt-muted" x="454" y="947" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Gatsby / Next.js</text>
          <rect class="dd-mask" x="600" y="892" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="600" y="892" width="168" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="608" y="898" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="626" y="907" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="684" y="929" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search Index</text>
          <text class="dd-txt-muted" x="684" y="947" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Algolia / Elasticsearch</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Delivery API">
          <rect class="dd-mask" x="356" y="1072" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="1072" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="364" y="1078" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="378" y="1087" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="454" y="1109" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Delivery API</text>
          <text class="dd-txt-muted" x="454" y="1127" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Read-only, published content</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: PostgreSQL">
          <rect class="dd-mask" x="336" y="1260" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="336" y="1260" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="344" y="1266" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="358" y="1275" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="452" y="1299" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="452" y="1317" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">content_types, entries, · versions,</text>
          <text class="dd-txt-muted" x="452" y="1330" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">references</text>
        </g>
        <line class="dd-rule" x1="40" y1="1376" x2="920" y2="1376" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1392" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1404" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1412" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="1404" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1412" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="265" y="1404" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1412" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1404" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1412" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-external" x="495" y="1404" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="515" y="1412" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

---

## Table Responsibilities

| Table                   | Purpose                                      | Why It Exists                                                                                                      |
| ----------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **spaces**              | Top-level content container (like a project) | Isolates content for different sites/apps; each space has its own content types, entries, and settings             |
| **content_types**       | User-defined content schemas                 | Enables non-developers to define structured content (e.g., "Blog Post", "Product") without code changes            |
| **content_type_fields** | Field definitions within a content type      | Describes each field's type, validation, and localization settings; separated from content_types for normalization |
| **entries**             | Individual content records                   | The actual content (a specific blog post, product, etc.); stores field values as locale-aware JSON                 |
| **entry_versions**      | Version history for every entry              | Enables rollback, audit trail, and diff comparison; every save creates a new version                               |
| **entry_references**    | Tracks relationships between entries         | Enables linked content (e.g., a blog post referencing an author entry); supports referential integrity checks      |
| **assets**              | Media files (images, documents, videos)      | Manages binary content separately from structured content; includes CDN integration                                |
| **workflows**           | Editorial approval pipelines                 | Enforces review processes before publishing; configurable per space                                                |
| **webhooks**            | Event-driven integrations                    | Enables downstream systems (CDN, search index, static site builders) to react to content changes                   |

---

## Detailed Field Descriptions

### spaces

| Field          | Type     | Description                                                                             |
| -------------- | -------- | --------------------------------------------------------------------------------------- |
| space_id       | PK, UUID | Unique space identifier                                                                 |
| name           | VARCHAR  | Space display name                                                                      |
| plan_tier      | ENUM     | free, pro, enterprise; determines storage limits, API rate limits, and feature access   |
| default_locale | VARCHAR  | Default language for content (e.g., "en-US"); used as fallback when a locale is missing |
| settings_json  | JSONB    | Space-level settings (enabled locales, default workflow, preview URLs)                  |

### content_types

| Field           | Type        | Description                                                                                                        |
| --------------- | ----------- | ------------------------------------------------------------------------------------------------------------------ |
| content_type_id | PK, UUID    | Unique content type identifier                                                                                     |
| space_id        | FK → spaces | Which space this content type belongs to                                                                           |
| name            | VARCHAR     | Display name (e.g., "Blog Post", "Product", "Author")                                                              |
| description     | TEXT        | What this content type represents                                                                                  |
| api_identifier  | VARCHAR     | Machine-readable name used in API queries (e.g., "blogPost"); immutable after creation to avoid breaking consumers |
| version         | INT         | Schema version; incremented on field changes to track content type evolution                                       |

### content_type_fields

| Field            | Type                  | Description                                                                                                       |
| ---------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------- |
| content_type_id  | FK, composite PK      | Which content type this field belongs to                                                                          |
| field_id         | VARCHAR, composite PK | Machine-readable field identifier (e.g., "title", "body", "price")                                                |
| name             | VARCHAR               | Human-readable field name shown in the editor UI                                                                  |
| field_type       | ENUM                  | text, rich_text, number, date, boolean, media, reference, json, location; determines editor widget and validation |
| required         | BOOLEAN               | Whether this field must have a value before publishing                                                            |
| localized        | BOOLEAN               | Whether this field has per-locale values; title is typically localized, price typically is not                    |
| validations_json | JSONB                 | Field-specific validation rules (min/max length, regex pattern, allowed content types for references)             |
| default_value    | JSONB                 | Default value for new entries; locale-aware if the field is localized                                             |

### entries

| Field             | Type               | Description                                                                                              |
| ----------------- | ------------------ | -------------------------------------------------------------------------------------------------------- |
| entry_id          | PK, UUID           | Unique entry identifier                                                                                  |
| space_id          | FK → spaces        | Which space this entry belongs to                                                                        |
| content_type_id   | FK → content_types | Which content type this entry conforms to                                                                |
| fields_json       | JSONB              | All field values, stored locale-aware: `{"title": {"en": "Hello", "zh": "..."}, "price": {"en": 29.99}}` |
| status            | ENUM               | draft, in_review, published, archived; drives visibility in the delivery API                             |
| published_version | INT                | Which version number is currently live; null if never published                                          |
| created_by        | FK → users         | Who created this entry                                                                                   |
| published_at      | TIMESTAMP          | When the current published version went live; null if unpublished                                        |

### entry_versions

| Field          | Type         | Description                                                                              |
| -------------- | ------------ | ---------------------------------------------------------------------------------------- |
| version_id     | PK, UUID     | Unique version identifier                                                                |
| entry_id       | FK → entries | Which entry this version belongs to                                                      |
| version_number | INT          | Monotonically increasing version number within this entry                                |
| fields_json    | JSONB        | Complete snapshot of all field values at this version; enables point-in-time restoration |
| changed_by     | FK → users   | Who made this change                                                                     |
| created_at     | TIMESTAMP    | When this version was created                                                            |

### entry_references

| Field           | Type                  | Description                                                            |
| --------------- | --------------------- | ---------------------------------------------------------------------- |
| source_entry_id | FK, composite PK      | The entry containing the reference (e.g., a blog post)                 |
| target_entry_id | FK, composite PK      | The entry being referenced (e.g., an author)                           |
| field_id        | VARCHAR, composite PK | Which field in the source entry holds the reference                    |
| reference_type  | VARCHAR               | Type of reference (link, embed); determines how the target is rendered |

### assets

| Field        | Type        | Description                                                                    |
| ------------ | ----------- | ------------------------------------------------------------------------------ |
| asset_id     | PK, UUID    | Unique asset identifier                                                        |
| space_id     | FK → spaces | Which space this asset belongs to                                              |
| title_json   | JSONB       | Locale-aware title: `{"en": "Hero Image", "zh": "..."}`                        |
| file_name    | VARCHAR     | Original uploaded file name                                                    |
| content_type | VARCHAR     | MIME type (image/png, application/pdf, video/mp4)                              |
| file_size    | BIGINT      | File size in bytes; used for storage quota enforcement                         |
| storage_key  | VARCHAR     | S3 object key; the actual file lives in object storage, not the database       |
| cdn_url      | VARCHAR     | Public CDN URL for serving the asset; includes image transformation parameters |
| width        | INT         | Image/video width in pixels; null for non-visual assets                        |
| height       | INT         | Image/video height in pixels; null for non-visual assets                       |

### workflows

| Field         | Type        | Description                                                                                             |
| ------------- | ----------- | ------------------------------------------------------------------------------------------------------- |
| workflow_id   | PK, UUID    | Unique workflow identifier                                                                              |
| space_id      | FK → spaces | Which space this workflow applies to                                                                    |
| name          | VARCHAR     | Workflow name (e.g., "Standard Review", "Legal Approval")                                               |
| stages_json   | JSONB       | Ordered list of stages with required approvers (e.g., draft → editor_review → legal_review → published) |
| current_stage | VARCHAR     | The active stage for entries in this workflow                                                           |

### webhooks

| Field        | Type        | Description                                                                                 |
| ------------ | ----------- | ------------------------------------------------------------------------------------------- |
| webhook_id   | PK, UUID    | Unique webhook identifier                                                                   |
| space_id     | FK → spaces | Which space this webhook monitors                                                           |
| name         | VARCHAR     | Human-readable webhook name                                                                 |
| url          | VARCHAR     | HTTPS endpoint to receive webhook payloads                                                  |
| events       | ARRAY       | Which events trigger this webhook (entry.publish, entry.update, entry.delete, asset.upload) |
| headers_json | JSONB       | Custom HTTP headers sent with webhook requests (e.g., authentication tokens)                |
| is_active    | BOOLEAN     | Kill switch to disable without deleting configuration                                       |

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
      <svg viewBox="0 0 960 1456" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="40-cms-1-1-title 40-cms-1-1-desc">
        <title id="40-cms-1-1-title">ER Diagram</title>
        <desc id="40-cms-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across spaces, content_types, entries, assets and 5 related components.</desc>
        <defs>
          <pattern id="40-cms-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="40-cms-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="40-cms-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="40-cms-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="40-cms-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#40-cms-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 384,196 V 208 Q 384,216 376,216 H 220 Q 212,216 212,224 V 340" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#40-cms-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 474,196 V 224 Q 474,232 482,232 H 784 Q 792,232 792,240 V 820 Q 792,828 784,828 H 306 Q 298,828 298,836 V 904" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#40-cms-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 414,196 V 240 Q 414,248 422,248 H 440 Q 448,248 448,256 V 324" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#40-cms-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 444,196 V 256 Q 444,264 452,264 H 668 Q 676,264 676,272 V 352" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#40-cms-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 504,196 V 272 Q 504,280 512,280 H 670 a 6,6 0 0,1 12,0 H 800 Q 808,280 808,288 V 540 Q 808,548 800,548 H 798 a 6,6 0 0,0 -12,0 H 448 Q 440,548 440,556 V 624" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#40-cms-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 182,508 V 556 Q 182,564 190,564 H 434 a 6,6 0 0,1 12,0 H 786 a 6,6 0 0,1 12,0 H 816 Q 824,564 824,572 V 836 Q 824,844 816,844 H 568 Q 560,844 560,852 V 904" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#40-cms-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 242,508 V 572 Q 242,580 250,580 H 434 a 6,6 0 0,1 12,0 H 786 a 6,6 0 0,1 12,0 H 832 Q 840,580 840,588 V 852 Q 840,860 832,860 H 566 a 6,6 0 0,0 -12,0 H 366 Q 358,860 358,868 V 904" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#40-cms-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 283,1108 V 1120 Q 283,1128 291,1128 H 324 Q 332,1128 332,1136 V 1204" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#40-cms-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 328,1108 V 1136 Q 328,1144 336,1144 H 522 Q 530,1144 530,1152 V 1220" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#40-cms-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 373,1108 V 1152 Q 373,1160 381,1160 H 524 a 6,6 0 0,1 12,0 H 582 Q 590,1160 590,1168 V 1220" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#40-cms-1-1-arrow)"/>
        <rect class="dd-mask" x="266" y="197" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="298" y="206" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="800" y="524" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="832" y="533" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="456" y="280" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="488" y="289" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="528" y="245" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="560" y="254" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="592" y="529" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="624" y="538" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="471" y="545" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="503" y="554" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="509" y="561" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="541" y="570" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="340" y="1160" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="372" y="1169" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="381" y="1125" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="429" y="1134" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· SOURCE_ENTRY…</text>
        <rect class="dd-mask" x="434" y="1141" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="482" y="1150" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· TARGET_ENTRY…</text>
        <rect class="dd-mask" x="348" y="48" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="348" y="48" width="192" height="148" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="348" y1="92" x2="540" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="360" y="63" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="360" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">spaces</text>
        <text class="dd-txt-ink" x="360" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID space_id PK</text>
        <text class="dd-txt-ink" x="360" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="360" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM plan_tier</text>
        <text class="dd-txt-ink" x="360" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR default_locale</text>
        <text class="dd-txt-ink" x="360" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB settings_json</text>
        <rect class="dd-mask" x="116" y="340" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="116" y="340" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="116" y1="384" x2="308" y2="384" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="128" y="355" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="128" y="374" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">content_types</text>
        <text class="dd-txt-ink" x="128" y="400" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID content_type_id PK</text>
        <text class="dd-txt-ink" x="128" y="418" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID space_id FK</text>
        <text class="dd-txt-ink" x="128" y="436" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="128" y="454" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT description</text>
        <text class="dd-txt-ink" x="128" y="472" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR api_identifier</text>
        <text class="dd-txt-ink" x="128" y="490" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT version</text>
        <rect class="dd-mask" x="232" y="904" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="232" y="904" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="232" y1="948" x2="424" y2="948" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="244" y="919" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="244" y="938" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">entries</text>
        <text class="dd-txt-ink" x="244" y="964" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID entry_id PK</text>
        <text class="dd-txt-ink" x="244" y="982" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID space_id FK</text>
        <text class="dd-txt-ink" x="244" y="1000" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID content_type_id FK</text>
        <text class="dd-txt-ink" x="244" y="1018" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB fields_json</text>
        <text class="dd-txt-ink" x="244" y="1036" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="244" y="1054" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT published_version</text>
        <text class="dd-txt-ink" x="244" y="1072" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID created_by FK</text>
        <text class="dd-txt-ink" x="244" y="1090" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="348" y="324" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="348" y="324" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="348" y1="368" x2="540" y2="368" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="360" y="339" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="360" y="358" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">assets</text>
        <text class="dd-txt-ink" x="360" y="384" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID asset_id PK</text>
        <text class="dd-txt-ink" x="360" y="402" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID space_id FK</text>
        <text class="dd-txt-ink" x="360" y="420" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB title_json</text>
        <text class="dd-txt-ink" x="360" y="438" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR file_name</text>
        <text class="dd-txt-ink" x="360" y="456" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR content_type</text>
        <text class="dd-txt-ink" x="360" y="474" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT file_size</text>
        <text class="dd-txt-ink" x="360" y="492" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR storage_key</text>
        <text class="dd-txt-ink" x="360" y="510" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="580" y="352" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="580" y="352" width="192" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="580" y1="396" x2="772" y2="396" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="592" y="367" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="592" y="386" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">workflows</text>
        <text class="dd-txt-ink" x="592" y="412" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID workflow_id PK</text>
        <text class="dd-txt-ink" x="592" y="430" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID space_id FK</text>
        <text class="dd-txt-ink" x="592" y="448" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="592" y="466" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB stages_json</text>
        <text class="dd-txt-ink" x="592" y="484" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR current_stage</text>
        <rect class="dd-mask" x="348" y="624" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="348" y="624" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="348" y1="668" x2="540" y2="668" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="360" y="639" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="360" y="658" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">webhooks</text>
        <text class="dd-txt-ink" x="360" y="684" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID webhook_id PK</text>
        <text class="dd-txt-ink" x="360" y="702" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID space_id FK</text>
        <text class="dd-txt-ink" x="360" y="720" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="360" y="738" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR url</text>
        <text class="dd-txt-ink" x="360" y="756" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ARRAY events</text>
        <text class="dd-txt-ink" x="360" y="774" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB headers_json</text>
        <text class="dd-txt-ink" x="360" y="792" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN is_active</text>
        <rect class="dd-mask" x="464" y="904" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="464" y="904" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="464" y1="948" x2="656" y2="948" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="476" y="919" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="476" y="938" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">content_type_fields</text>
        <text class="dd-txt-ink" x="476" y="964" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID content_type_id PK, FK</text>
        <text class="dd-txt-ink" x="476" y="982" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR field_id PK</text>
        <text class="dd-txt-ink" x="476" y="1000" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="476" y="1018" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM field_type</text>
        <text class="dd-txt-ink" x="476" y="1036" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN required</text>
        <text class="dd-txt-ink" x="476" y="1054" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN localized</text>
        <text class="dd-txt-ink" x="476" y="1072" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB validations_json</text>
        <text class="dd-txt-ink" x="476" y="1090" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="232" y="1204" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="232" y="1204" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="232" y1="1248" x2="424" y2="1248" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="244" y="1219" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="244" y="1238" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">entry_versions</text>
        <text class="dd-txt-ink" x="244" y="1264" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID version_id PK</text>
        <text class="dd-txt-ink" x="244" y="1282" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID entry_id FK</text>
        <text class="dd-txt-ink" x="244" y="1300" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT version_number</text>
        <text class="dd-txt-ink" x="244" y="1318" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB fields_json</text>
        <text class="dd-txt-ink" x="244" y="1336" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID changed_by FK</text>
        <text class="dd-txt-ink" x="244" y="1354" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP created_at</text>
        <rect class="dd-mask" x="464" y="1220" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="464" y="1220" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="464" y1="1264" x2="656" y2="1264" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="476" y="1235" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="476" y="1254" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">entry_references</text>
        <text class="dd-txt-ink" x="476" y="1280" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID source_entry_id PK, FK</text>
        <text class="dd-txt-ink" x="476" y="1298" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID target_entry_id PK, FK</text>
        <text class="dd-txt-ink" x="476" y="1316" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR field_id PK</text>
        <text class="dd-txt-ink" x="476" y="1334" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR reference_type</text>
        <line class="dd-rule" x1="40" y1="1404" x2="920" y2="1404" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1420" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1430" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1438" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="1430" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1438" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---


## Data Flow

1. **Define Content Structure**: Admin creates `content_types` with `content_type_fields`. For example, a "Blog Post" content type with fields: title (text, localized, required), body (rich_text, localized), author (reference to Author content type), hero_image (media), publish_date (date).

2. **Create Entry**: Editor creates an `entries` record. The `fields_json` stores values in a locale-aware format: each localized field has nested locale keys. A new `entry_versions` row is created with version_number = 1.

3. **Edit and Version**: Every save creates a new `entry_versions` row with the complete `fields_json` snapshot. The entry's working copy is updated. Previous versions are preserved indefinitely for rollback.

4. **Reference Tracking**: When an entry references another entry (e.g., blog post links to author), an `entry_references` row is created. This enables: validating that referenced entries exist before publishing, finding all entries that reference a given entry (reverse lookup), and preventing deletion of entries that are still referenced.

5. **Editorial Workflow**: If a workflow is configured, the entry moves through `workflows.stages_json` stages (e.g., draft → editor_review → published). Each stage may require specific approver roles. The entry's `status` reflects its current workflow position.

6. **Publish**: When the entry is published, `status` changes to `published`, `published_version` is set to the current version_number, and `published_at` is set. Only published entries are visible through the delivery API.

7. **Webhook Notification**: Publishing triggers any active `webhooks` configured for the `entry.publish` event. The webhook payload includes the entry data, enabling downstream systems to react.

8. **CDN Cache Invalidation**: Webhook consumers (or the CMS itself) invalidate CDN cache for the affected entry. This ensures the delivery API serves fresh content immediately after publishing.

9. **Content Delivery**: The delivery API serves only published entries. Queries filter by `status = published` and return `fields_json` for the requested locale, falling back to `default_locale` for missing translations.

10. **Rollback**: If a published entry has issues, editors can revert to any previous `entry_versions` by copying its `fields_json` back to the entry and creating a new version (preserving the rollback action in history).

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
      <svg viewBox="0 0 960 1940" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="40-cms-2-2-title 40-cms-2-2-desc">
        <title id="40-cms-2-2-title">Data Flow</title>
        <desc id="40-cms-2-2-desc">Architecture diagram for Data Flow illustrating relationships across Admin defines content_type with content_type_fields, Editor creates entry fields_json with locale values, Save creates entry_version version_number = 1</desc>
        <defs>
          <pattern id="40-cms-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="40-cms-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="40-cms-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="40-cms-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="40-cms-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#40-cms-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 464,108 V 125 Q 464,128 461,128 H 461 Q 458,128 458,131 V 172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 470,232 V 252 H 474 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 454,356 V 370 Q 454,376 460,376 H 461 Q 467,376 467,382 V 420" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 461,476 V 491 Q 461,496 456,496 H 455 Q 450,496 450,501 V 540" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 460,600 V 664" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 426,728 V 740 Q 426,748 434,748 H 454 Q 462,748 462,756 V 808" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 494,728 V 756 Q 494,764 502,764 H 788 Q 796,764 796,772 V 896 Q 796,904 788,904 H 498 Q 490,904 490,912 V 964" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 462,884 V 912 Q 462,920 454,920 H 442 Q 434,920 434,928 V 964" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 430,1028 V 1040 Q 430,1048 438,1048 H 454 Q 462,1048 462,1056 V 1108" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 486,1028 V 1056 Q 486,1064 494,1064 H 804 Q 812,1064 812,1072 V 1196 Q 812,1204 804,1204 H 489 Q 481,1204 481,1212 V 1264" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 462,1184 V 1212 Q 462,1220 454,1220 H 447 Q 439,1220 439,1228 V 1264" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 460,1320 V 1384" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 460,1456 V 1476 H 462 V 1520" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#40-cms-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 414,1580 V 1592 Q 414,1600 406,1600 H 254 Q 246,1600 246,1608 V 1676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 462,1580 V 1608 Q 462,1616 470,1616 H 470 Q 478,1616 478,1624 V 1676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 510,1580 V 1624 Q 510,1632 518,1632 H 680 Q 688,1632 688,1640 V 1676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 250,1732 V 1744 Q 250,1752 258,1752 H 454 Q 462,1752 462,1760 V 1796" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#40-cms-2-2-arrow)"/>
        <path data-motion-item data-step="7" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 460,1456 V 1476 H 462 V 1520"/>
        <rect class="dd-mask" x="470" y="772" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="486" y="781" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="631" y="885" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="643" y="894" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="470" y="1072" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="486" y="1081" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="634" y="1185" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="646" y="1194" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Admin defines content_type, Editor creates entry">
          <rect class="dd-mask" x="352" y="48" width="224" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="48" width="224" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="464" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Admin defines content_type</text>
          <text class="dd-txt-muted" x="464" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with content_type_fields</text>
          <rect class="dd-mask" x="360" y="172" width="204" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="172" width="204" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="198" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Editor creates entry</text>
          <text class="dd-txt-muted" x="462" y="216" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">fields_json with locale values</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Save creates entry_version, Edit and save again">
          <rect class="dd-mask" x="352" y="296" width="224" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="296" width="224" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="464" y="322" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Save creates entry_version</text>
          <text class="dd-txt-muted" x="464" y="340" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">version_number = 1</text>
          <rect class="dd-mask" x="376" y="420" width="176" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="420" width="176" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="464" y="452" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Edit and save again</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: New entry_version created, References other entries?">
          <rect class="dd-mask" x="352" y="540" width="216" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="540" width="216" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="460" y="566" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">New entry_version created</text>
          <text class="dd-txt-muted" x="460" y="584" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">full snapshot preserved</text>
          <rect class="dd-mask" x="352" y="664" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="664" width="216" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="360" y="670" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="380" y="679" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="460" y="707" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">References other entries?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Create entry_references rows">
          <rect class="dd-mask" x="360" y="808" width="204" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="808" width="204" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="835" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create entry_references</text>
          <text class="dd-txt-ink" x="462" y="850" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">rows</text>
          <text class="dd-txt-muted" x="462" y="868" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Enable reverse lookups</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Workflow configured?, Move through workflow stages">
          <rect class="dd-mask" x="372" y="964" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="964" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="970" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="400" y="979" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="462" y="1007" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Workflow configured?</text>
          <rect class="dd-mask" x="368" y="1108" width="188" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="1108" width="188" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="1135" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Move through workflow</text>
          <text class="dd-txt-ink" x="462" y="1150" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">stages</text>
          <text class="dd-txt-muted" x="462" y="1168" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">draft -&gt; review -&gt; approval</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Publish entry, status = published">
          <rect class="dd-mask" x="392" y="1264" width="136" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="1264" width="136" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="460" y="1296" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Publish entry</text>
          <rect class="dd-mask" x="376" y="1384" width="168" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1384" width="168" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="460" y="1410" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">status = published</text>
          <text class="dd-txt-muted" x="460" y="1428" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">published_version set ·</text>
          <text class="dd-txt-muted" x="460" y="1441" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">published_at set</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Trigger active webhooks, CDN cache invalidation, Static site rebuild">
          <rect class="dd-mask" x="360" y="1520" width="204" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="360" y="1520" width="204" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="1546" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Trigger active webhooks</text>
          <text class="dd-txt-muted" x="462" y="1564" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">entry.publish event</text>
          <rect class="dd-mask" x="148" y="1676" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="148" y="1676" width="196" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="246" y="1708" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN cache invalidation</text>
          <rect class="dd-mask" x="384" y="1676" width="176" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1676" width="176" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="1708" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Static site rebuild</text>
          <rect class="dd-mask" x="600" y="1676" width="176" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="600" y="1676" width="176" height="56" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="688" y="1708" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search index update</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Delivery API serves">
          <rect class="dd-mask" x="368" y="1796" width="188" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="1796" width="188" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="1822" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Delivery API serves</text>
          <text class="dd-txt-muted" x="462" y="1840" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">published entries by locale</text>
        </g>
        <line class="dd-rule" x1="40" y1="1888" x2="920" y2="1888" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1904" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1916" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1924" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1916" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1924" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1916" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1924" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

- **Why fields_json instead of a normalized field-value table?** Content types are user-defined and vary widely. A normalized approach (EAV pattern) would require one row per field per locale, creating massive join complexity for reading a single entry. JSONB stores the entire entry as one document, enabling single-read retrieval. The content_type_fields table provides the schema for validation, while fields_json provides the storage.

- **Why locale-aware JSON structure?** Storing `{"title": {"en": "Hello", "zh": "..."}}` keeps all locales in one row rather than duplicating the entire entry per locale. This makes it efficient to publish in one locale while another is still in draft, and to fall back to the default locale for untranslated fields.

- **Why full snapshots in entry_versions instead of diffs?** Diffs are smaller but require reconstructing state by replaying changes from the beginning. Full snapshots enable instant rollback and point-in-time retrieval without computation. Storage is cheap; engineering time for diff reconstruction is expensive.

- **Why entry_references as a separate table?** References are embedded in fields_json, but extracting them into a normalized table enables: referential integrity checks (cannot delete a referenced entry), reverse lookups (find all blog posts by this author), and cascade operations. This is a controlled denormalization for query efficiency.

- **Why api_identifier on content_types is immutable?** External consumers (websites, mobile apps) query by api_identifier (e.g., `GET /entries?content_type=blogPost`). Changing it would break all consumers. The name can be renamed freely in the UI, but the api_identifier is permanent.

- **Why webhooks instead of direct integration?** The CMS should not know about its consumers. Webhooks enable any number of downstream systems (static site generators, search indexes, CDN invalidators) to react to content changes without modifying the CMS. This is the publish-subscribe pattern over HTTP.

- **Why separate assets from entries?** Media files have fundamentally different storage characteristics (binary, large, CDN-served) compared to structured content (JSON, small, database-served). Separating them enables independent scaling, CDN optimization, and image transformation pipelines.
