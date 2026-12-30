# Data Model: Notification System

A notification system delivers messages across multiple channels (push, SMS, email, in-app) while respecting user preferences, quiet hours, and rate limits. The data model must support reliable delivery with exactly-once semantics, multi-channel routing, and detailed delivery tracking for debugging and analytics.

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
    svg { display: block; width: 100%; min-width: 976px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 976 1076" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-notification-system-0-0-title 05-notification-system-0-0-desc">
        <title id="05-notification-system-0-0-title">High-Level Architecture</title>
        <desc id="05-notification-system-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Event Sources, Notification Service, PostgreSQL, Kafka - High Priority Topic and 8 related components.</desc>
        <defs>
          <pattern id="05-notification-system-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-notification-system-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-notification-system-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-notification-system-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-notification-system-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-notification-system-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="108" y="668" width="796" height="108" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="120" y="672" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="168" y="681" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CHANNEL WORKERS</text>
        <rect class="dd-zone" x="208" y="900" width="592" height="108" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="220" y="904" width="112" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="276" y="913" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">EXTERNAL PROVIDERS</text>
        <path class="dd-line-accent" d="M 508,140 V 168 Q 508,176 516,176 H 536 Q 544,176 544,184 V 276" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#05-notification-system-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 472,340 V 368 Q 472,376 464,376 H 244 Q 236,376 236,384 V 476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 514,340 V 384 Q 514,392 506,392 H 488 Q 480,392 480,400 V 476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 556,340 V 400 Q 556,408 564,408 H 742 Q 750,408 750,416 V 476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 443,540 V 572 Q 443,580 435,580 H 208 Q 200,580 200,588 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 517,540 V 588 Q 517,596 509,596 H 412 Q 404,596 404,604 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 718,544 V 604 Q 718,612 710,612 H 616 Q 608,612 608,620 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 782,544 V 620 Q 782,628 790,628 H 804 Q 812,628 812,636 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 204,760 V 788 Q 204,796 212,796 H 315 Q 323,796 323,804 V 928" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 408,760 V 804 Q 408,812 416,812 H 488 Q 496,812 496,820 V 928" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 612,760 V 820 Q 612,828 620,828 H 723 Q 731,828 731,836 V 928" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-link" d="M 277,928 V 852 Q 277,844 269,844 H 96 Q 88,844 88,836 V 200 Q 88,192 96,192 H 452 Q 460,192 460,200 V 276" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow-link)"/>
        <path class="dd-line-link" d="M 685,928 V 868 Q 685,860 677,860 H 502 a 6,6 0 0,0 -12,0 H 329 a 6,6 0 0,0 -12,0 H 283 a 6,6 0 0,0 -12,0 H 80 Q 72,860 72,852 V 216 Q 72,208 80,208 H 82 a 6,6 0 0,1 12,0 H 454 a 6,6 0 0,1 12,0 H 494 Q 502,208 502,216 V 276" fill="none" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow-link)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 508,140 V 168 Q 508,176 516,176 H 536 Q 544,176 544,184 V 276"/>
        <rect class="dd-mask" x="552" y="220" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="576" y="229" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EVENTS</text>
        <rect class="dd-mask" x="312" y="357" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="354" y="366" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DEDUP + ROUTE</text>
        <rect class="dd-mask" x="488" y="428" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="530" y="437" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HIGH PRIORITY</text>
        <rect class="dd-mask" x="605" y="389" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="653" y="398" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NORMAL PRIORITY</text>
        <rect class="dd-mask" x="96" y="512" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="124" y="521" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBHOOKS</text>
        <rect class="dd-mask" x="80" y="528" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="108" y="537" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBHOOKS</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Event Sources">
          <rect class="dd-mask" x="432" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="432" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="440" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="454" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="508" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Sources</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Notification Service">
          <rect class="dd-mask" x="416" y="276" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="416" y="276" width="180" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="424" y="282" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="440" y="291" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="506" y="319" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notification Service</text>
          <text class="dd-wm-accent" x="588" y="334" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: PostgreSQL, Kafka - High Priority Topic, Kafka - Normal Priority Topic">
          <rect class="dd-mask" x="160" y="476" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="160" y="476" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="168" y="482" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="182" y="491" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="236" y="519" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <rect class="dd-mask" x="364" y="476" width="232" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="476" width="232" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="482" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="491" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="519" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka - High Priority Topic</text>
          <rect class="dd-mask" x="648" y="476" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="648" y="476" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="656" y="482" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="674" y="491" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="750" y="514" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka - Normal Priority</text>
          <text class="dd-txt-ink" x="750" y="529" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Topic</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Push Worker, SMS Worker, Email Worker">
          <rect class="dd-mask" x="124" y="696" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="124" y="696" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="132" y="702" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="148" y="711" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="200" y="739" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Push Worker</text>
          <rect class="dd-mask" x="328" y="696" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="696" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="336" y="702" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="352" y="711" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="404" y="739" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SMS Worker</text>
          <rect class="dd-mask" x="532" y="696" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="532" y="696" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="540" y="702" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="556" y="711" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="608" y="739" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Email Worker</text>
          <rect class="dd-mask" x="736" y="696" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="736" y="696" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="744" y="702" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="760" y="711" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="812" y="739" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">In-App Worker</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: APNs / FCM, Twilio, SendGrid">
          <rect class="dd-mask" x="224" y="928" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="224" y="928" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="232" y="934" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="246" y="943" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="300" y="971" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">APNs / FCM</text>
          <rect class="dd-mask" x="428" y="928" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="428" y="928" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="436" y="934" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="450" y="943" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="504" y="971" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Twilio</text>
          <rect class="dd-mask" x="632" y="928" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="632" y="928" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="640" y="934" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="654" y="943" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="708" y="971" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SendGrid</text>
        </g>
        <line class="dd-rule" x1="40" y1="1024" x2="936" y2="1024" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1040" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1052" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1060" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1052" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1060" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1052" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1060" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

## Table Responsibilities

| Table                | Purpose                                | Storage    | Key Characteristic                  |
| -------------------- | -------------------------------------- | ---------- | ----------------------------------- |
| **users**            | Core user info with locale/timezone    | PostgreSQL | Joined on every notification send   |
| **user_preferences** | Per-channel opt-in/out and quiet hours | PostgreSQL | Checked before every send           |
| **device_tokens**    | Push notification device registrations | PostgreSQL | Multiple devices per user           |
| **notifications**    | Central notification record            | PostgreSQL | Idempotency key prevents duplicates |
| **delivery_log**     | Per-attempt delivery tracking          | PostgreSQL | Append-only audit trail             |
| **templates**        | Channel-specific message templates     | PostgreSQL | Versioned, multi-locale             |

## Detailed Field Descriptions

### users (PostgreSQL)

| Field    | Type         | Description                                                                                                         |
| -------- | ------------ | ------------------------------------------------------------------------------------------------------------------- |
| id       | BIGINT, PK   | User identifier.                                                                                                    |
| email    | VARCHAR(255) | Email address for email channel delivery.                                                                           |
| phone    | VARCHAR(20)  | Phone number for SMS channel delivery. Must include country code.                                                   |
| locale   | VARCHAR(10)  | User's language preference (e.g., `en-US`, `zh-CN`). Determines which template locale to use.                       |
| timezone | VARCHAR(50)  | IANA timezone (e.g., `America/New_York`). Critical for quiet hours calculation — must convert to user's local time. |

**Why store timezone?** Quiet hours are defined in the user's local time. A notification at 2am PST is 10am GMT. Without the user's timezone, we cannot enforce quiet hours correctly.

### user_preferences (PostgreSQL)

| Field         | Type                                | Description                                                                                    |
| ------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------- |
| user_id       | BIGINT, FK → users.id               | Which user this preference belongs to.                                                         |
| channel       | ENUM('push','sms','email','in_app') | Which notification channel this row configures. One row per channel per user.                  |
| enabled       | BOOLEAN, DEFAULT true               | Master on/off switch for this channel. Respects user opt-out.                                  |
| quiet_start   | TIME, NULLABLE                      | Start of quiet hours (e.g., 22:00). No notifications during quiet hours unless priority is P0. |
| quiet_end     | TIME, NULLABLE                      | End of quiet hours (e.g., 08:00). Can span midnight (22:00–08:00).                             |
| frequency_cap | INT, NULLABLE                       | Max notifications per hour on this channel. Prevents notification fatigue. Null means no cap.  |

**Why per-channel preferences?** Users often want email for weekly digests but not for every like. They may want push for messages but not for marketing. Per-channel control reduces unsubscribes.

### device_tokens (PostgreSQL)

| Field        | Type                         | Description                                                                                                              |
| ------------ | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| id           | BIGINT, PK                   | Unique token record identifier.                                                                                          |
| user_id      | BIGINT, FK → users.id, INDEX | Which user owns this device. One user may have multiple devices (phone + tablet + web).                                  |
| platform     | ENUM('iOS','Android','Web')  | Determines which push provider to use: APNs for iOS, FCM for Android, Web Push for browsers.                             |
| token        | VARCHAR(500), UNIQUE         | Device-specific push token from the OS. Changes when the user reinstalls the app. UNIQUE constraint prevents duplicates. |
| is_active    | BOOLEAN, DEFAULT true        | Set to false when APNs/FCM reports the token as invalid. Avoids repeatedly sending to dead tokens.                       |
| last_used_at | TIMESTAMP                    | Last time this token successfully received a push. Used to prune stale tokens (e.g., tokens unused for 90 days).         |

**Why track `is_active`?** Push providers (APNs, FCM) report invalid tokens. Without tracking this, we would waste resources sending to millions of expired tokens, slowing down delivery and increasing provider costs.

### notifications (PostgreSQL)

| Field           | Type                                                             | Description                                                                                                                                                                  |
| --------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id              | BIGINT, PK                                                       | Unique notification identifier.                                                                                                                                              |
| user_id         | BIGINT, FK → users.id, INDEX                                     | Target recipient.                                                                                                                                                            |
| template_id     | BIGINT, FK → templates.id                                        | Which template to render. Separating content from delivery logic allows non-engineers to update notification text.                                                           |
| channel         | ENUM('push','sms','email','in_app')                              | Delivery channel. A single event may create multiple notification records (one per channel).                                                                                 |
| priority        | ENUM('P0','P1','P2','P3')                                        | P0: security alerts (bypass quiet hours). P1: transactional (order confirmation). P2: social (someone liked your post). P3: marketing (weekly digest).                       |
| status          | ENUM('pending','queued','sent','delivered','failed','cancelled') | Current lifecycle state. Updated as the notification progresses through the pipeline.                                                                                        |
| idempotency_key | VARCHAR(255), UNIQUE                                             | Caller-provided dedup key (e.g., `like:{post_id}:{user_id}`). UNIQUE constraint ensures the same event does not create duplicate notifications even if the producer retries. |
| payload         | JSONB                                                            | Template variables (e.g., `{"actor": "Alice", "post_title": "My Trip"}`). Stored for debugging and replay.                                                                   |
| scheduled_at    | TIMESTAMP, NULLABLE                                              | Future send time. Null means send immediately. Used for digest emails or timezone-aware scheduling.                                                                          |
| sent_at         | TIMESTAMP, NULLABLE                                              | When the notification was actually dispatched to the provider. Null if not yet sent.                                                                                         |

**Why `idempotency_key`?** In distributed systems, producers may retry on timeout. Without an idempotency key, a retry could send the same notification twice. The UNIQUE constraint ensures exactly-once creation.

### delivery_log (PostgreSQL)

| Field           | Type                                                           | Description                                                                                                                           |
| --------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| id              | BIGINT, PK                                                     | Log entry identifier.                                                                                                                 |
| notification_id | BIGINT, FK → notifications.id, INDEX                           | Which notification this attempt is for.                                                                                               |
| channel         | ENUM('push','sms','email','in_app')                            | Channel used for this attempt. Redundant with notifications.channel but useful for querying without joining.                          |
| status          | ENUM('sent','delivered','opened','clicked','bounced','failed') | Outcome of this attempt. More granular than notifications.status. "opened" and "clicked" come from tracking pixels and link wrapping. |
| provider        | VARCHAR(50)                                                    | Which provider handled delivery (e.g., APNs, FCM, Twilio, SendGrid). Useful for debugging provider-specific issues.                   |
| provider_msg_id | VARCHAR(255)                                                   | Provider's message ID for cross-referencing with their dashboard/logs.                                                                |
| attempt_number  | INT                                                            | Which retry attempt this is (1, 2, 3...). Used to detect persistent failures and trigger fallback channels.                           |
| error_message   | TEXT, NULLABLE                                                 | Provider error details on failure (e.g., "InvalidRegistration"). Null on success.                                                     |
| created_at      | TIMESTAMP                                                      | When this attempt occurred.                                                                                                           |

**Why a separate delivery_log?** A notification may require multiple attempts (retries on failure, fallback to another channel). Storing each attempt as a separate log entry creates a complete audit trail. The notification table tracks the final state; the delivery_log tracks the journey.

### templates (PostgreSQL)

| Field     | Type                                | Description                                                                                                                                  |
| --------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| id        | BIGINT, PK                          | Template identifier.                                                                                                                         |
| name      | VARCHAR(100)                        | Human-readable template name (e.g., `order_confirmation`).                                                                                   |
| channel   | ENUM('push','sms','email','in_app') | Which channel this template is for. The same logical notification may have different templates per channel (short for push, long for email). |
| subject   | VARCHAR(255), NULLABLE              | Email subject line or push title. Null for SMS (no subject). Supports variable interpolation: `"{{actor}} liked your post"`.                 |
| body      | TEXT                                | Template body with variable placeholders. Push: short text. Email: full HTML. SMS: 160 chars.                                                |
| variables | JSONB                               | Schema of expected variables (e.g., `{"actor": "string", "post_title": "string"}`). Used for validation before rendering.                    |
| locale    | VARCHAR(10), DEFAULT 'en'           | Language of this template. Multiple rows for the same name + channel but different locales.                                                  |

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
      <svg viewBox="0 0 960 900" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-notification-system-1-1-title 05-notification-system-1-1-desc">
        <title id="05-notification-system-1-1-title">ER Diagram</title>
        <desc id="05-notification-system-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across users, user_preferences, device_tokens, notifications and 2 related components.</desc>
        <defs>
          <pattern id="05-notification-system-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-notification-system-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-notification-system-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-notification-system-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-notification-system-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-notification-system-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 319,212 V 244 Q 319,252 311,252 H 256 Q 248,252 248,260 V 360" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#05-notification-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 364,212 V 260 Q 364,268 372,268 H 472 Q 480,268 480,276 V 360" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#05-notification-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 409,212 V 276 Q 409,284 417,284 H 474 a 6,6 0 0,1 12,0 H 674 Q 682,284 682,292 V 344" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#05-notification-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 596,232 V 292 Q 596,300 604,300 H 676 a 6,6 0 0,1 12,0 H 734 Q 742,300 742,308 V 344" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#05-notification-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 712,548 V 560 Q 712,568 704,568 H 492 Q 484,568 484,576 V 612" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#05-notification-system-1-1-arrow)"/>
        <rect class="dd-mask" x="256" y="300" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="304" y="309" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE USER HAS…</text>
        <rect class="dd-mask" x="374" y="249" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="422" y="258" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE USER HAS…</text>
        <rect class="dd-mask" x="496" y="265" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="546" y="274" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE USER RECE…</text>
        <rect class="dd-mask" x="621" y="281" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="669" y="290" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE TEMPLATE…</text>
        <rect class="dd-mask" x="548" y="575" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="598" y="584" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONE NOTIFY HA…</text>
        <rect class="dd-mask" x="268" y="64" width="192" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="268" y="64" width="192" height="148" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="268" y1="108" x2="460" y2="108" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="280" y="79" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="280" y="98" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">users</text>
        <text class="dd-txt-ink" x="280" y="124" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT id PK</text>
        <text class="dd-txt-ink" x="280" y="142" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR email</text>
        <text class="dd-txt-ink" x="280" y="160" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR phone</text>
        <text class="dd-txt-ink" x="280" y="178" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR locale</text>
        <text class="dd-txt-ink" x="280" y="196" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR timezone</text>
        <rect class="dd-mask" x="152" y="360" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="152" y="360" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="152" y1="404" x2="344" y2="404" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="164" y="375" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="164" y="394" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">user_preferences</text>
        <text class="dd-txt-ink" x="164" y="420" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT user_id FK</text>
        <text class="dd-txt-ink" x="164" y="438" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM channel</text>
        <text class="dd-txt-ink" x="164" y="456" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN enabled</text>
        <text class="dd-txt-ink" x="164" y="474" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIME quiet_start</text>
        <text class="dd-txt-ink" x="164" y="492" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIME quiet_end</text>
        <text class="dd-txt-ink" x="164" y="510" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT frequency_cap</text>
        <rect class="dd-mask" x="384" y="360" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="384" y="360" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="384" y1="404" x2="576" y2="404" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="396" y="375" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="396" y="394" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">device_tokens</text>
        <text class="dd-txt-ink" x="396" y="420" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT id PK</text>
        <text class="dd-txt-ink" x="396" y="438" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT user_id FK</text>
        <text class="dd-txt-ink" x="396" y="456" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM platform</text>
        <text class="dd-txt-ink" x="396" y="474" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR token UK</text>
        <text class="dd-txt-ink" x="396" y="492" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN is_active</text>
        <text class="dd-txt-ink" x="396" y="510" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP last_used_at</text>
        <rect class="dd-mask" x="616" y="344" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="616" y="344" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="616" y1="388" x2="808" y2="388" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="628" y="359" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="628" y="378" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">notifications</text>
        <text class="dd-txt-ink" x="628" y="404" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT id PK</text>
        <text class="dd-txt-ink" x="628" y="422" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT user_id FK</text>
        <text class="dd-txt-ink" x="628" y="440" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT template_id FK</text>
        <text class="dd-txt-ink" x="628" y="458" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM channel</text>
        <text class="dd-txt-ink" x="628" y="476" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM priority</text>
        <text class="dd-txt-ink" x="628" y="494" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="628" y="512" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR idempotency_key UK</text>
        <text class="dd-txt-ink" x="628" y="530" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="500" y="48" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="500" y="48" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="500" y1="92" x2="692" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="512" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="512" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">templates</text>
        <text class="dd-txt-ink" x="512" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT id PK</text>
        <text class="dd-txt-ink" x="512" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="512" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM channel</text>
        <text class="dd-txt-ink" x="512" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR subject</text>
        <text class="dd-txt-ink" x="512" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT body</text>
        <text class="dd-txt-ink" x="512" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB variables</text>
        <text class="dd-txt-ink" x="512" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR locale</text>
        <rect class="dd-mask" x="384" y="612" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="384" y="612" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="384" y1="656" x2="576" y2="656" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="396" y="627" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="396" y="646" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">delivery_log</text>
        <text class="dd-txt-ink" x="396" y="672" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT id PK</text>
        <text class="dd-txt-ink" x="396" y="690" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BIGINT notification_id FK</text>
        <text class="dd-txt-ink" x="396" y="708" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM channel</text>
        <text class="dd-txt-ink" x="396" y="726" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="396" y="744" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR provider</text>
        <text class="dd-txt-ink" x="396" y="762" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR provider_msg_id</text>
        <text class="dd-txt-ink" x="396" y="780" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT attempt_number</text>
        <text class="dd-txt-ink" x="396" y="798" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <line class="dd-rule" x1="40" y1="848" x2="920" y2="848" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="864" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="874" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="882" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="874" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="882" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```


## Data Flow

### Sending a Notification

```html preview title="Sending a Notification"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sending a Notification</title>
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
    <h1>Sending a Notification</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 2032" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-notification-system-2-2-title 05-notification-system-2-2-desc">
        <title id="05-notification-system-2-2-title">Sending a Notification</title>
        <desc id="05-notification-system-2-2-desc">Architecture diagram for Sending a Notification illustrating relationships across Event occurs, Notification Service receives event, Idempotency key exists?, Skip - already processed and 17 related components.</desc>
        <defs>
          <pattern id="05-notification-system-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-notification-system-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-notification-system-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-notification-system-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-notification-system-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-notification-system-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,104 V 121 Q 480,124 483,124 H 483 Q 486,124 486,127 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 490,224 V 236 Q 490,244 482,244 H 482 Q 474,244 474,252 V 288" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#05-notification-system-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 446,352 V 364 Q 446,372 438,372 H 370 Q 362,372 362,380 V 432" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 510,352 V 380 Q 510,388 518,388 H 598 Q 606,388 606,396 V 432" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 610,488 V 500 Q 610,508 602,508 H 478 Q 470,508 470,516 V 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 466,608 V 620 Q 466,628 474,628 H 475 Q 483,628 483,636 V 672" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 443,740 V 752 Q 443,760 435,760 H 364 Q 356,760 356,768 V 824" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 517,740 V 768 Q 517,776 525,776 H 574 Q 582,776 582,784 V 820" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 550,884 V 896 Q 550,904 542,904 H 376 Q 368,904 368,912 V 964" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 614,884 V 912 Q 614,920 606,920 H 578 Q 570,920 570,928 V 964" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 574,1020 V 1032 Q 574,1040 566,1040 H 485 Q 477,1040 477,1048 V 1084" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1140 V 1204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 457,1268 V 1280 Q 457,1288 449,1288 H 354 Q 346,1288 346,1296 V 1348" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 503,1268 V 1296 Q 503,1304 511,1304 H 592 Q 600,1304 600,1312 V 1348" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 350,1404 V 1416 Q 350,1424 358,1424 H 442 Q 450,1424 450,1432 V 1484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 596,1404 V 1432 Q 596,1440 588,1440 H 522 Q 514,1440 514,1448 V 1484" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,1540 V 1560 H 480 V 1604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 453,1668 V 1680 Q 453,1688 445,1688 H 384 Q 376,1688 376,1696 V 1752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 507,1668 V 1696 Q 507,1704 515,1704 H 612 Q 620,1704 620,1712 V 1748" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 590,1812 V 1824 Q 590,1832 582,1832 H 388 Q 380,1832 380,1840 V 1892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 642,1812 V 1840 Q 642,1848 634,1848 H 594 Q 586,1848 586,1856 V 1892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 490,224 V 236 Q 490,244 482,244 H 482 Q 474,244 474,252 V 288"/>
        <rect class="dd-mask" x="388" y="379" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="404" y="388" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="546" y="369" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="558" y="378" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="384" y="767" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="400" y="776" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="538" y="757" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="550" y="766" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="443" y="885" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="459" y="894" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="580" y="901" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="592" y="910" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="382" y="1295" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="402" y="1304" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">P0/P1</text>
        <rect class="dd-mask" x="532" y="1285" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="552" y="1294" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">P2/P3</text>
        <rect class="dd-mask" x="398" y="1695" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="414" y="1704" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="552" y="1685" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="564" y="1694" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="469" y="1813" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="485" y="1822" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="602" y="1829" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="614" y="1838" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Event occurs, Notification Service receives event">
          <rect class="dd-mask" x="412" y="48" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="48" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event occurs</text>
          <rect class="dd-mask" x="392" y="168" width="180" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="168" width="180" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="193" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notification Service</text>
          <text class="dd-txt-ink" x="482" y="208" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">receives event</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Idempotency key exists?, Skip - already processed, Query user_preferenc">
          <rect class="dd-mask" x="376" y="288" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="376" y="288" width="204" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="384" y="294" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="404" y="303" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="478" y="331" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Idempotency key exists?</text>
          <rect class="dd-mask" x="256" y="432" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="256" y="432" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="362" y="464" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Skip - already processed</text>
          <rect class="dd-mask" x="508" y="432" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="508" y="432" width="196" height="56" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="606" y="464" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Query user_preferences</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Filter enabled channels, In quiet hours AND priority != P0?">
          <rect class="dd-mask" x="376" y="552" width="204" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="552" width="204" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="584" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Filter enabled channels</text>
          <rect class="dd-mask" x="364" y="672" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="672" width="232" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="678" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="392" y="687" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="710" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">In quiet hours AND priority</text>
          <text class="dd-txt-ink" x="480" y="725" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">!= P0?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Defer notification, Frequency cap exceeded?, Skip channel">
          <rect class="dd-mask" x="272" y="824" width="168" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="824" width="168" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="356" y="856" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Defer notification</text>
          <rect class="dd-mask" x="480" y="820" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="480" y="820" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="488" y="826" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="508" y="835" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="582" y="863" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Frequency cap exceeded?</text>
          <rect class="dd-mask" x="296" y="964" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="296" y="964" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="364" y="996" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Skip channel</text>
          <rect class="dd-mask" x="472" y="964" width="196" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="964" width="196" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="570" y="989" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INSERT notification as</text>
          <text class="dd-txt-ink" x="570" y="1004" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">pending</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Resolve + render template, Priority level?">
          <rect class="dd-mask" x="372" y="1084" width="216" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="1084" width="216" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1116" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Resolve + render template</text>
          <rect class="dd-mask" x="404" y="1204" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1204" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="1210" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="432" y="1219" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="1247" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Priority level?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Enqueue to high-priority Kafka topic, Enqueue to normal-priority Kafka ">
          <rect class="dd-mask" x="240" y="1348" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="240" y="1348" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="346" y="1373" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Enqueue to high-priority</text>
          <text class="dd-txt-ink" x="346" y="1388" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka topic</text>
          <rect class="dd-mask" x="492" y="1348" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="492" y="1348" width="224" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="604" y="1373" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Enqueue to normal-priority</text>
          <text class="dd-txt-ink" x="604" y="1388" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka topic</text>
          <rect class="dd-mask" x="376" y="1484" width="204" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1484" width="204" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="1516" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Channel Worker delivers</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Delivery succeeded?, Log success in delivery_log, Retries remaining?">
          <rect class="dd-mask" x="392" y="1604" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="1604" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="1610" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="420" y="1619" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="1647" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Delivery succeeded?</text>
          <rect class="dd-mask" x="260" y="1752" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="260" y="1752" width="232" height="56" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="376" y="1784" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Log success in delivery_log</text>
          <rect class="dd-mask" x="532" y="1748" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="532" y="1748" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="540" y="1754" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="560" y="1763" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="616" y="1791" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Retries remaining?</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Retry with exponential backoff, Try fallback channel">
          <rect class="dd-mask" x="272" y="1892" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="1892" width="196" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="370" y="1917" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Retry with exponential</text>
          <text class="dd-txt-ink" x="370" y="1932" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">backoff</text>
          <rect class="dd-mask" x="508" y="1892" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="508" y="1892" width="180" height="56" rx="20" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="598" y="1924" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Try fallback channel</text>
        </g>
        <line class="dd-rule" x1="40" y1="1980" x2="920" y2="1980" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1996" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="2008" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="2016" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="2008" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="2016" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-input" x="275" y="2008" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="2016" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-store" x="385" y="2008" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="2016" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-optional" x="495" y="2008" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="515" y="2016" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

**Why priority-based queues?** A security alert (P0: "Someone logged in from a new device") must not wait behind 100K marketing emails (P3). Separate Kafka topics with dedicated consumer groups ensure high-priority notifications are processed within seconds.

**Why fallback channels?** If push fails (token expired), the system can fall back to SMS or email. The delivery_log tracks each attempt, so the system knows which channels have been tried and avoids duplicating across channels.

**Why defer during quiet hours instead of dropping?** Dropping means the user never sees the notification. Deferring queues it for delivery when quiet hours end, ensuring nothing is lost while respecting the user's preferences.
