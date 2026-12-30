# Data Model: Feature Flags (LaunchDarkly)

A feature flag system enables teams to decouple deployment from release by toggling features at runtime without code changes. The data model must support complex targeting rules (user attributes, segments, percentage rollouts), per-environment configuration, experimentation (A/B testing), and near-real-time propagation to client SDKs. The key challenge is evaluating flags locally in the SDK without network calls, which means the entire flag configuration must be streamable and cacheable.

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
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1508" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="39-feature-flags-0-0-title 39-feature-flags-0-0-desc">
        <title id="39-feature-flags-0-0-title">High-Level Architecture</title>
        <desc id="39-feature-flags-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Admin Dashboard, Application Server, Client SDK Local Cache, Flag Management API and 6 related components.</desc>
        <defs>
          <pattern id="39-feature-flags-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="39-feature-flags-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="39-feature-flags-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="39-feature-flags-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="39-feature-flags-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#39-feature-flags-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 352,140 V 168 Q 352,176 360,176 H 456 Q 464,176 464,184 V 260" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 491,324 V 352 Q 491,360 499,360 H 660 Q 668,360 668,368 V 1248 Q 668,1256 660,1256 H 502 Q 494,1256 494,1264 V 1340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 437,324 V 368 Q 437,376 445,376 H 460 Q 468,376 468,384 V 444" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 460,512 V 542 Q 460,548 466,548 H 466 Q 472,548 472,554 V 616" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 456,680 V 709 Q 456,716 449,716 H 448 Q 441,716 441,723 V 800" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#39-feature-flags-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 564,140 V 184 Q 564,192 572,192 H 676 Q 684,192 684,200 V 724 Q 684,732 676,732 H 674 a 6,6 0 0,0 -12,0 H 495 Q 487,732 487,740 V 800" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 479,868 V 896 Q 479,904 487,904 H 560 Q 568,904 568,912 V 988" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 433,868 V 912 Q 433,920 425,920 H 368 Q 360,920 360,928 V 988" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 364,1052 V 1080 Q 364,1088 372,1088 H 444 Q 452,1088 452,1096 V 1156" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 448,1220 V 1264 Q 448,1272 440,1272 H 434 Q 426,1272 426,1280 V 1340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-0-0-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 456,680 V 709 Q 456,716 449,716 H 448 Q 441,716 441,723 V 800"/>
        <rect class="dd-mask" x="358" y="157" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="408" y="166" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CRUD FLAGS &amp; RU…</text>
        <rect class="dd-mask" x="476" y="404" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="522" y="413" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUBLISH CHANGE</text>
        <rect class="dd-mask" x="480" y="576" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="516" y="585" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUSH UPDATE</text>
        <rect class="dd-mask" x="449" y="752" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="499" y="761" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STREAM FLAG CON…</text>
        <rect class="dd-mask" x="692" y="456" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="732" y="465" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GETFLAG CALL</text>
        <rect class="dd-mask" x="474" y="885" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="524" y="894" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EVALUATE LOCALLY</text>
        <rect class="dd-mask" x="346" y="901" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="396" y="910" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REPORT EXPERIME…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Admin Dashboard, Application Server">
          <rect class="dd-mask" x="276" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="276" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="284" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="298" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="352" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Admin Dashboard</text>
          <rect class="dd-mask" x="480" y="76" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="480" y="76" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="488" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="504" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="564" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Application Server</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Flag Management API">
          <rect class="dd-mask" x="376" y="260" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="260" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="266" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="275" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="464" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flag Management API</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Redis">
          <rect class="dd-mask" x="376" y="444" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="376" y="444" width="176" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="384" y="450" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="402" y="459" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="464" y="481" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis</text>
          <text class="dd-txt-muted" x="464" y="499" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pub/Sub + SDK connections</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Streaming Service">
          <rect class="dd-mask" x="384" y="616" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="616" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="622" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="410" y="631" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="464" y="659" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Streaming Service</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Client SDK">
          <rect class="dd-mask" x="384" y="800" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="800" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="806" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="410" y="815" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="460" y="837" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client SDK</text>
          <text class="dd-txt-muted" x="460" y="855" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local Cache</text>
          <text class="dd-wm-accent" x="528" y="862" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Flag Evaluator, Event Collector">
          <rect class="dd-mask" x="488" y="988" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="988" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="496" y="994" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="510" y="1003" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="564" y="1031" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flag Evaluator</text>
          <rect class="dd-mask" x="284" y="988" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="284" y="988" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="292" y="994" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="306" y="1003" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="360" y="1031" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Collector</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Statistical Analysis Engine">
          <rect class="dd-mask" x="344" y="1156" width="232" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="1156" width="232" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="352" y="1162" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="366" y="1171" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="460" y="1199" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Statistical Analysis Engine</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: PostgreSQL">
          <rect class="dd-mask" x="352" y="1340" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="352" y="1340" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="360" y="1346" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="374" y="1355" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="460" y="1379" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <text class="dd-txt-muted" x="460" y="1397" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">flags, environments, · segments,</text>
          <text class="dd-txt-muted" x="460" y="1410" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">experiments</text>
        </g>
        <line class="dd-rule" x1="40" y1="1456" x2="920" y2="1456" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1472" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1484" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="1484" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="1484" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

| Table                 | Purpose                                  | Why It Exists                                                                                                 |
| --------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **organizations**     | Top-level account grouping               | Billing, access control, and plan tier are organization-level concerns                                        |
| **projects**          | Logical grouping of flags                | Separates flags by product or team; prevents one team's flags from cluttering another's                       |
| **environments**      | Deployment stages (dev/staging/prod)     | A flag may be enabled in dev but disabled in prod; environments provide per-stage configuration               |
| **flags**             | Core flag definition                     | Defines what the flag is and its type; separated from environment-specific state                              |
| **flag_environments** | Per-environment flag state and targeting | The actual toggle and targeting rules; composite PK ensures one config per flag per environment               |
| **segments**          | Reusable user groups                     | Named user groups (e.g., "beta_testers", "enterprise_customers") that can be referenced across multiple flags |
| **experiments**       | A/B test configurations tied to flags    | Enables data-driven decisions by measuring the impact of flag variations on business metrics                  |
| **audit_log**         | Change history for all flag operations   | Compliance and debugging; answers "who changed what, when, and why"                                           |
| **sdk_connections**   | Live SDK connection tracking (Redis)     | Monitors connected SDKs for health and enables targeted pushes                                                |

---

## Detailed Field Descriptions

### organizations

| Field     | Type     | Description                                                                   |
| --------- | -------- | ----------------------------------------------------------------------------- |
| org_id    | PK, UUID | Unique organization identifier                                                |
| name      | VARCHAR  | Organization display name                                                     |
| plan_tier | ENUM     | free, pro, enterprise; determines feature access (segments, experiments, SSO) |

### projects

| Field      | Type               | Description                                         |
| ---------- | ------------------ | --------------------------------------------------- |
| project_id | PK, UUID           | Unique project identifier                           |
| org_id     | FK → organizations | Which organization owns this project                |
| name       | VARCHAR            | Project name (e.g., "Web App", "Mobile App", "API") |

### environments

| Field      | Type          | Description                                                       |
| ---------- | ------------- | ----------------------------------------------------------------- |
| env_id     | PK, UUID      | Unique environment identifier                                     |
| project_id | FK → projects | Which project this environment belongs to                         |
| name       | VARCHAR       | Environment name: dev, staging, prod; custom names also supported |

### flags

| Field         | Type                        | Description                                                                    |
| ------------- | --------------------------- | ------------------------------------------------------------------------------ |
| flag_id       | PK, UUID                    | Unique flag identifier                                                         |
| project_id    | FK → projects               | Which project this flag belongs to                                             |
| key           | VARCHAR, UNIQUE per project | Machine-readable flag key used in code (e.g., "new_checkout_flow")             |
| name          | VARCHAR                     | Human-readable flag name shown in the dashboard                                |
| description   | TEXT                        | What this flag controls and why it exists                                      |
| flag_type     | ENUM                        | boolean, string, number, json; determines what values the flag can return      |
| default_value | JSONB                       | Fallback value when targeting rules do not match or SDK cannot connect         |
| is_archived   | BOOLEAN                     | Soft-delete; archived flags are hidden from UI but preserved for audit history |

### flag_environments

| Field                 | Type             | Description                                                                                                                                    |
| --------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| flag_id               | FK, composite PK | Which flag this configuration applies to                                                                                                       |
| env_id                | FK, composite PK | Which environment this configuration applies to                                                                                                |
| enabled               | BOOLEAN          | Master toggle; if false, the off_variation is returned for all users                                                                           |
| targeting_rules_json  | JSONB            | Ordered list of targeting rules, each with: clauses (attribute/operator/values), rollout percentage, bucketing key, and the variation to serve |
| fallthrough_variation | JSONB            | The variation returned when the flag is enabled but no targeting rules match                                                                   |
| off_variation         | JSONB            | The variation returned when the flag is disabled (enabled = false)                                                                             |

### segments

| Field          | Type          | Description                                                                       |
| -------------- | ------------- | --------------------------------------------------------------------------------- |
| segment_id     | PK, UUID      | Unique segment identifier                                                         |
| project_id     | FK → projects | Which project this segment belongs to                                             |
| name           | VARCHAR       | Segment name (e.g., "beta_testers", "internal_employees")                         |
| rules_json     | JSONB         | Attribute-based rules for dynamic membership (e.g., email ends with @company.com) |
| included_users | ARRAY         | Explicitly included user keys; always in the segment regardless of rules          |
| excluded_users | ARRAY         | Explicitly excluded user keys; never in the segment regardless of rules           |

### experiments

| Field         | Type              | Description                                                              |
| ------------- | ----------------- | ------------------------------------------------------------------------ |
| experiment_id | PK, UUID          | Unique experiment identifier                                             |
| flag_id       | FK → flags        | Which flag this experiment is testing                                    |
| env_id        | FK → environments | Which environment the experiment runs in (typically prod)                |
| metric_name   | VARCHAR           | What metric is being measured (e.g., "conversion_rate", "latency_p99")   |
| variants_json | JSONB             | Experiment variants with traffic allocation percentages                  |
| status        | ENUM              | draft, running, concluded; controls whether data is being collected      |
| start_date    | TIMESTAMP         | When the experiment started; data before this is excluded from analysis  |
| end_date      | TIMESTAMP         | When the experiment ended; null while running                            |
| results_json  | JSONB             | Statistical results: per-variant metrics, confidence intervals, p-values |

### audit_log

| Field          | Type               | Description                                                               |
| -------------- | ------------------ | ------------------------------------------------------------------------- |
| id             | PK, UUID           | Unique audit entry identifier                                             |
| org_id         | FK → organizations | Which organization this event belongs to                                  |
| user_id        | UUID               | Who made the change                                                       |
| action         | VARCHAR            | What happened (flag.created, flag.updated, flag.toggled, segment.updated) |
| resource_type  | VARCHAR            | Type of resource changed (flag, segment, environment)                     |
| resource_id    | UUID               | Which specific resource was changed                                       |
| old_value_json | JSONB              | State before the change; enables diff view and rollback                   |
| new_value_json | JSONB              | State after the change                                                    |
| created_at     | TIMESTAMP          | When the change was made                                                  |

### sdk_connections (Redis)

| Field          | Type      | Description                                                                    |
| -------------- | --------- | ------------------------------------------------------------------------------ |
| connection_id  | KEY       | Unique connection identifier                                                   |
| env_id         | VARCHAR   | Which environment this SDK is connected to; determines which flags it receives |
| last_heartbeat | TIMESTAMP | Last time this SDK sent a heartbeat; stale connections are cleaned up          |
| sdk_version    | VARCHAR   | SDK version for compatibility tracking and deprecation management              |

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
      <svg viewBox="0 0 960 1568" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="39-feature-flags-1-1-title 39-feature-flags-1-1-desc">
        <title id="39-feature-flags-1-1-title">ER Diagram</title>
        <desc id="39-feature-flags-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across organizations, projects, audit_log, environments and 5 related components.</desc>
        <defs>
          <pattern id="39-feature-flags-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="39-feature-flags-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="39-feature-flags-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="39-feature-flags-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="39-feature-flags-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#39-feature-flags-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 434,160 V 172 Q 434,180 426,180 H 352 Q 344,180 344,188 V 288" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#39-feature-flags-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 494,160 V 188 Q 494,196 502,196 H 568 Q 576,196 576,204 V 240" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#39-feature-flags-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 393,400 V 456 Q 393,464 401,464 H 684 Q 692,464 692,472 V 1040 Q 692,1048 684,1048 H 506 Q 498,1048 498,1056 V 1108" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#39-feature-flags-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 303,400 V 472 Q 303,480 311,480 H 332 Q 340,480 340,488 V 540" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#39-feature-flags-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 348,400 V 488 Q 348,496 356,496 H 572 Q 580,496 580,504 V 556" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#39-feature-flags-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 374,744 V 756 Q 374,764 382,764 H 700 Q 708,764 708,772 V 1232 Q 708,1240 700,1240 H 386 Q 378,1240 378,1248 V 1316" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#39-feature-flags-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 430,1220 V 1248 Q 430,1256 422,1256 H 384 a 6,6 0 0,0 -12,0 H 326 Q 318,1256 318,1264 V 1316" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#39-feature-flags-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 490,1220 V 1264 Q 490,1272 498,1272 H 564 Q 572,1272 572,1280 V 1332" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#39-feature-flags-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 314,744 V 772 Q 314,780 322,780 H 456 Q 464,780 464,788 V 824" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#39-feature-flags-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 468,1028 V 1056 Q 468,1064 460,1064 H 446 Q 438,1064 438,1072 V 1108" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#39-feature-flags-1-1-arrow)"/>
        <rect class="dd-mask" x="352" y="228" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="384" y="237" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="485" y="177" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="535" y="186" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· TRACKS CHANGES</text>
        <rect class="dd-mask" x="700" y="750" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="732" y="759" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="311" y="434" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="343" y="443" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="432" y="477" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="464" y="486" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="716" y="996" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="766" y="1005" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· PER-ENVIRONME…</text>
        <rect class="dd-mask" x="332" y="1237" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="374" y="1246" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· FLAG STATES</text>
        <rect class="dd-mask" x="481" y="1253" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="531" y="1262" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· LIVE SDK STRE…</text>
        <rect class="dd-mask" x="357" y="761" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="389" y="770" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="446" y="1080" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="478" y="1089" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RELATES</text>
        <rect class="dd-mask" x="368" y="48" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="368" y="48" width="192" height="112" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="92" x2="560" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="380" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="380" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">organizations</text>
        <text class="dd-txt-ink" x="380" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID org_id PK</text>
        <text class="dd-txt-ink" x="380" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="380" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM plan_tier</text>
        <rect class="dd-mask" x="248" y="288" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="248" y="288" width="192" height="112" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="248" y1="332" x2="440" y2="332" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="260" y="303" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="260" y="322" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">projects</text>
        <text class="dd-txt-ink" x="260" y="348" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID project_id PK</text>
        <text class="dd-txt-ink" x="260" y="366" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID org_id FK</text>
        <text class="dd-txt-ink" x="260" y="384" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <rect class="dd-mask" x="480" y="240" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="240" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="480" y1="284" x2="672" y2="284" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="492" y="255" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="492" y="274" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">audit_log</text>
        <text class="dd-txt-ink" x="492" y="300" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID id PK</text>
        <text class="dd-txt-ink" x="492" y="318" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID org_id FK</text>
        <text class="dd-txt-ink" x="492" y="336" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id</text>
        <text class="dd-txt-ink" x="492" y="354" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR action</text>
        <text class="dd-txt-ink" x="492" y="372" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR resource_type</text>
        <text class="dd-txt-ink" x="492" y="390" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID resource_id</text>
        <text class="dd-txt-ink" x="492" y="408" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB old_value_json</text>
        <text class="dd-txt-ink" x="492" y="426" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="368" y="1108" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="368" y="1108" width="192" height="112" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="1152" x2="560" y2="1152" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="380" y="1123" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="380" y="1142" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">environments</text>
        <text class="dd-txt-ink" x="380" y="1168" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID env_id PK</text>
        <text class="dd-txt-ink" x="380" y="1186" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID project_id FK</text>
        <text class="dd-txt-ink" x="380" y="1204" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <rect class="dd-mask" x="248" y="540" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="248" y="540" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="248" y1="584" x2="440" y2="584" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="260" y="555" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="260" y="574" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">flags</text>
        <text class="dd-txt-ink" x="260" y="600" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID flag_id PK</text>
        <text class="dd-txt-ink" x="260" y="618" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID project_id FK</text>
        <text class="dd-txt-ink" x="260" y="636" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR key UK</text>
        <text class="dd-txt-ink" x="260" y="654" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="260" y="672" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT description</text>
        <text class="dd-txt-ink" x="260" y="690" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM flag_type</text>
        <text class="dd-txt-ink" x="260" y="708" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB default_value</text>
        <text class="dd-txt-ink" x="260" y="726" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="480" y="556" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="556" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="480" y1="600" x2="672" y2="600" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="492" y="571" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="492" y="590" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">segments</text>
        <text class="dd-txt-ink" x="492" y="616" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID segment_id PK</text>
        <text class="dd-txt-ink" x="492" y="634" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID project_id FK</text>
        <text class="dd-txt-ink" x="492" y="652" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="492" y="670" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB rules_json</text>
        <text class="dd-txt-ink" x="492" y="688" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ARRAY included_users</text>
        <text class="dd-txt-ink" x="492" y="706" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ARRAY excluded_users</text>
        <rect class="dd-mask" x="248" y="1316" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="248" y="1316" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="248" y1="1360" x2="440" y2="1360" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="260" y="1331" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="260" y="1350" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">flag_environments</text>
        <text class="dd-txt-ink" x="260" y="1376" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID flag_id PK, FK</text>
        <text class="dd-txt-ink" x="260" y="1394" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID env_id PK, FK</text>
        <text class="dd-txt-ink" x="260" y="1412" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN enabled</text>
        <text class="dd-txt-ink" x="260" y="1430" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB targeting_rules_json</text>
        <text class="dd-txt-ink" x="260" y="1448" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB fallthrough_variation</text>
        <text class="dd-txt-ink" x="260" y="1466" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB off_variation</text>
        <rect class="dd-mask" x="480" y="1332" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="1332" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="480" y1="1376" x2="672" y2="1376" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="492" y="1347" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="492" y="1366" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">sdk_connections</text>
        <text class="dd-txt-ink" x="492" y="1392" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">KEY connection_id</text>
        <text class="dd-txt-ink" x="492" y="1410" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR env_id</text>
        <text class="dd-txt-ink" x="492" y="1428" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP last_heartbeat</text>
        <text class="dd-txt-ink" x="492" y="1446" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR sdk_version</text>
        <rect class="dd-mask" x="368" y="824" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="368" y="824" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="368" y1="868" x2="560" y2="868" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="380" y="839" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="380" y="858" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">experiments</text>
        <text class="dd-txt-ink" x="380" y="884" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID experiment_id PK</text>
        <text class="dd-txt-ink" x="380" y="902" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID flag_id FK</text>
        <text class="dd-txt-ink" x="380" y="920" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID env_id FK</text>
        <text class="dd-txt-ink" x="380" y="938" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR metric_name</text>
        <text class="dd-txt-ink" x="380" y="956" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB variants_json</text>
        <text class="dd-txt-ink" x="380" y="974" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="380" y="992" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP start_date</text>
        <text class="dd-txt-ink" x="380" y="1010" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <line class="dd-rule" x1="40" y1="1516" x2="920" y2="1516" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1532" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1542" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1550" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="1542" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1550" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---


## Data Flow

1. **Flag Creation**: Admin creates a `flag` with a key, type, and default value. This creates the flag definition but no environment-specific configuration yet.

2. **Environment Configuration**: For each relevant environment (dev, staging, prod), a `flag_environments` record is created. Initially, `enabled = false` with targeting_rules_json empty. The admin then configures targeting rules.

3. **Targeting Rules**: Rules are evaluated in order. Each rule has clauses (e.g., `user.country == "US" AND user.plan == "enterprise"`), an optional segment reference, and a rollout percentage. The first matching rule determines the variation returned.

4. **Flag Update & Propagation**: When a flag or its targeting rules change, a version counter is incremented on the flag_environments record. A Redis pub/sub message is broadcast to all connected SDKs for that environment. SDKs receive the update within 500ms.

5. **SDK Evaluation (Local)**: Connected SDKs maintain a local cache of all flag configurations for their environment. When application code calls `getFlag("new_checkout_flow", user)`, the SDK evaluates locally with no network call:

   - Check if flag is enabled → if not, return off_variation
   - Evaluate targeting_rules in order → check user attributes against clauses
   - If a rule matches, use the rule's rollout percentage with consistent hashing (bucketing key) to determine the variation
   - If no rules match, return fallthrough_variation

6. **Segment Matching**: During rule evaluation, if a clause references a segment, the SDK checks if the user matches the segment's rules, included_users, or excluded_users lists.

7. **Experimentation**: When an experiment is running, the SDK reports which variation each user received and whether the metric event occurred. Results are aggregated server-side with statistical significance testing (p-values, confidence intervals).

8. **Audit Trail**: Every change to flags, segments, or environments creates an `audit_log` entry with the old and new state. This enables one-click rollback and regulatory compliance.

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
      <svg viewBox="0 0 960 1592" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="39-feature-flags-2-2-title 39-feature-flags-2-2-desc">
        <title id="39-feature-flags-2-2-title">Data Flow</title>
        <desc id="39-feature-flags-2-2-desc">Architecture diagram for Data Flow illustrating relationships across Admin creates/updates flag, Save flag_environments config Increment version counter, Broadcast via Redis Pub/Sub, Connected SDKs receive update within </desc>
        <defs>
          <pattern id="39-feature-flags-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="39-feature-flags-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="39-feature-flags-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="39-feature-flags-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="39-feature-flags-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#39-feature-flags-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 352,104 V 116 Q 352,124 360,124 H 386 Q 394,124 394,132 V 184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 398,260 V 272 Q 398,280 390,280 H 252 Q 244,280 244,288 V 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 248,412 V 424 Q 248,432 256,432 H 382 Q 390,432 390,440 V 508" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 402,584 V 596 Q 402,604 394,604 H 286 Q 278,604 278,612 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 620,104 V 134 Q 620,140 614,140 H 614 Q 608,140 608,146 V 192" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 585,256 V 288 Q 585,296 577,296 H 498 Q 490,296 490,304 V 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 631,256 V 304 Q 631,312 639,312 H 728 Q 736,312 736,320 V 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 740,412 V 440 Q 740,448 732,448 H 643 Q 635,448 635,456 V 512" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#39-feature-flags-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 581,580 V 612 Q 581,620 573,620 H 527 Q 519,620 519,628 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 496,764 V 779 Q 496,784 491,784 H 491 Q 486,784 486,789 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 473,696 V 644 Q 473,636 465,636 H 284 a 6,6 0 0,0 -12,0 H 116 Q 108,636 108,628 V 472 Q 108,464 116,464 H 384 a 6,6 0 0,1 12,0 H 581 Q 589,464 589,472 V 512" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 627,580 V 644 Q 627,652 635,652 H 698 Q 706,652 706,660 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,888 V 900 Q 482,908 490,908 H 492 Q 500,908 500,916 V 952" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,1136 V 1149 Q 478,1156 485,1156 H 486 Q 493,1156 493,1163 V 1200" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 490,1008 V 1028 H 488 V 1072" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 488,1260 V 1324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 488,1384 V 1404 H 490 V 1448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-feature-flags-2-2-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 740,412 V 440 Q 740,448 732,448 H 643 Q 635,448 635,456 V 512"/>
        <rect class="dd-mask" x="526" y="277" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="538" y="286" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="668" y="293" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="684" y="302" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="527" y="652" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="543" y="661" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="494" y="800" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="514" y="809" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MATCH</text>
        <rect class="dd-mask" x="320" y="445" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="348" y="454" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO MATCH</text>
        <rect class="dd-mask" x="620" y="633" width="92" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="666" y="642" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO RULES MATCH</text>
        <rect class="dd-mask" x="501" y="1172" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="517" y="1181" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Admin creates/updates flag, Save flag_environments config, App calls ge">
          <rect class="dd-mask" x="240" y="48" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="240" y="48" width="224" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="352" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Admin creates/updates flag</text>
          <rect class="dd-mask" x="296" y="184" width="196" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="296" y="184" width="196" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="394" y="211" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Save flag_environments</text>
          <text class="dd-txt-ink" x="394" y="226" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">config</text>
          <text class="dd-txt-muted" x="394" y="244" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Increment version counter</text>
          <rect class="dd-mask" x="504" y="48" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="504" y="48" width="232" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="620" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">App calls getFlag key, user</text>
          <rect class="dd-mask" x="532" y="192" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="532" y="192" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="540" y="198" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="560" y="207" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="608" y="235" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flag enabled?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Broadcast via Redis Pub/Sub, Return off_variation, Evaluate targeting_r">
          <rect class="dd-mask" x="128" y="356" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="128" y="356" width="232" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="244" y="388" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Broadcast via Redis Pub/Sub</text>
          <rect class="dd-mask" x="400" y="356" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="356" width="180" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="388" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return off_variation</text>
          <rect class="dd-mask" x="620" y="356" width="232" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="620" y="356" width="232" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="736" y="381" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Evaluate targeting_rules in</text>
          <text class="dd-txt-ink" x="736" y="396" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">order</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Connected SDKs receive update, SDK updates local cache, Rule matches">
          <rect class="dd-mask" x="296" y="508" width="196" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="296" y="508" width="196" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="394" y="535" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Connected SDKs receive</text>
          <text class="dd-txt-ink" x="394" y="550" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">update</text>
          <text class="dd-txt-muted" x="394" y="568" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">within 500ms</text>
          <rect class="dd-mask" x="176" y="704" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="176" y="704" width="204" height="56" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="278" y="736" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SDK updates local cache</text>
          <rect class="dd-mask" x="532" y="512" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="532" y="512" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="540" y="518" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="560" y="527" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="608" y="549" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rule matches</text>
          <text class="dd-txt-muted" x="608" y="567" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">user attributes?</text>
          <rect class="dd-mask" x="420" y="696" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="420" y="696" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="428" y="702" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="448" y="711" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="496" y="733" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Check segment</text>
          <text class="dd-txt-muted" x="496" y="751" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">membership?</text>
          <rect class="dd-mask" x="612" y="704" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="612" y="704" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="706" y="729" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return</text>
          <text class="dd-txt-ink" x="706" y="744" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">fallthrough_variation</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Apply rollout percentage">
          <rect class="dd-mask" x="384" y="828" width="212" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="828" width="212" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="854" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Apply rollout percentage</text>
          <text class="dd-txt-muted" x="490" y="872" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">consistent hashing</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Return matched variation">
          <rect class="dd-mask" x="384" y="952" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="952" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="984" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return matched variation</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Experiment running?, Report variation + metric">
          <rect class="dd-mask" x="400" y="1072" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="1072" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="1078" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="428" y="1087" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="488" y="1115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Experiment running?</text>
          <rect class="dd-mask" x="380" y="1200" width="216" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="380" y="1200" width="216" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="1226" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Report variation + metric</text>
          <text class="dd-txt-muted" x="488" y="1244" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">to event collector</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Aggregate results">
          <rect class="dd-mask" x="380" y="1324" width="216" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="380" y="1324" width="216" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="1350" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Aggregate results</text>
          <text class="dd-txt-muted" x="488" y="1368" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">statistical significance testing</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Store results_json">
          <rect class="dd-mask" x="388" y="1448" width="204" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="388" y="1448" width="204" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="1474" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Store results_json</text>
          <text class="dd-txt-muted" x="490" y="1492" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">p-values, confidence intervals</text>
        </g>
        <line class="dd-rule" x1="40" y1="1540" x2="920" y2="1540" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1556" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1568" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1576" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="1568" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1576" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-store" x="265" y="1568" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1576" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="1568" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="1576" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

- **Why separate flags from flag_environments?** A flag's identity (key, type, description) is the same across all environments, but its state (enabled/disabled, targeting rules) differs. Separating them prevents the need to duplicate flag metadata for every environment.

- **Why evaluate flags locally in the SDK?** Network calls on every flag evaluation would add latency to every request and create a single point of failure. Local evaluation is sub-millisecond and works even when the flag service is down (using cached state). The trade-off is eventual consistency -- there is a brief window after a flag change where some SDKs serve the old value.

- **Why targeting_rules_json as JSONB instead of normalized tables?** Targeting rules have a recursive, tree-like structure (clauses within rules, with AND/OR operators). Normalizing this into relational tables would require many joins and complex queries. JSONB keeps the rule structure intact and enables atomic updates. The rules are always read as a whole unit, never queried by individual clause.

- **Why consistent hashing for percentage rollouts?** A user must always see the same variation for a given flag, even across different SDK instances and server restarts. Consistent hashing (hash(user_key + flag_key) % 100) provides deterministic assignment without any shared state.

- **Why explicit included/excluded users on segments?** Attribute-based rules handle the general case, but sometimes you need to force-include a specific user (e.g., the CEO during a demo) or force-exclude a user (e.g., a test account). Explicit lists take priority over rules.

- **Why Redis pub/sub for propagation?** Polling would introduce unacceptable lag (at 1-minute polling, a critical flag change could take up to 60 seconds to propagate). Pub/sub delivers changes within 500ms. Redis is the right choice because it is already in most stacks and handles millions of connections efficiently.

- **Why store old_value_json and new_value_json in audit_log?** Knowing that a flag was "updated" is not enough for debugging production issues. You need to see exactly what changed. Storing both states enables a diff view in the UI and one-click rollback to any previous state.
