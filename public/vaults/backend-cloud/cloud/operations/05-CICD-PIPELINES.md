# CI/CD Pipelines — Deploying to Hundreds of Servers Safely

> Operations perspective: how do you ship code to 500 pods across 3 regions without waking up at 3am?

---

## 1. The Deployment Pipeline

Every production deployment follows the same fundamental flow. The goal is to fail fast, catch issues early, and never let untested artifacts touch production.

```html preview title="The Deployment Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Deployment Pipeline</title>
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
      max-width: 2488px;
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
    svg { display: block; width: 100%; min-width: 2488px; }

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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>The Deployment Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 2488 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-cicd-pipelines-0-0-title 05-cicd-pipelines-0-0-desc">
        <title id="05-cicd-pipelines-0-0-title">The Deployment Pipeline</title>
        <desc id="05-cicd-pipelines-0-0-desc">Architecture diagram for 1. The Deployment Pipeline illustrating relationships across 1. Source Commit git push / PR merge, 2. Build Compile, Lint, Multi-stage Docker, 3. Test &amp; Scan Unit/Integration, SAST, CVE Scan, 4. </desc>
        <defs>
          <pattern id="05-cicd-pipelines-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-cicd-pipelines-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-cicd-pipelines-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-cicd-pipelines-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-cicd-pipelines-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-cicd-pipelines-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 200,146 H 220 V 150 H 292" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#05-cicd-pipelines-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 524,142 H 538 Q 544,142 544,148 V 148 Q 544,154 550,154 H 616" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-cicd-pipelines-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 844,138 H 856 Q 864,138 864,146 V 150 Q 864,158 872,158 H 936" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-cicd-pipelines-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1164,134 H 1178 Q 1184,134 1184,140 V 140 Q 1184,146 1190,146 H 1256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-cicd-pipelines-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1468,146 H 1560" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-cicd-pipelines-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1792,146 H 1884" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-cicd-pipelines-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 2112,146 H 2204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-cicd-pipelines-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 200,146 H 220 V 150 H 292"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: 1. Source Commit">
          <rect class="dd-mask" x="48" y="112" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="112" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="124" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Source Commit</text>
          <text class="dd-txt-muted" x="124" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">git push / PR merge</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 2. Build">
          <rect class="dd-mask" x="292" y="112" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="292" y="112" width="232" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="300" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="316" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="408" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. Build</text>
          <text class="dd-txt-muted" x="408" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Compile, Lint, · Multi-stage Docker</text>
          <text class="dd-wm-accent" x="516" y="174" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 3. Test &amp; Scan">
          <rect class="dd-mask" x="616" y="112" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="616" y="112" width="228" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="624" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="638" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="730" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. Test &amp; Scan</text>
          <text class="dd-txt-muted" x="730" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Unit/Integration, · SAST, CVE Scan</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 4. Artifact Registry">
          <rect class="dd-mask" x="936" y="112" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="936" y="112" width="228" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="944" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="958" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1050" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4. Artifact Registry</text>
          <text class="dd-txt-muted" x="1050" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Push SHA Tag, · Cosign Sign + SBOM</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 5. Staging">
          <rect class="dd-mask" x="1256" y="112" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1256" y="112" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1264" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1278" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1362" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">5. Staging</text>
          <text class="dd-txt-muted" x="1362" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Deploy 1:1, · Smoke &amp; E2E Tests</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: 6. Canary">
          <rect class="dd-mask" x="1560" y="112" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="1560" y="112" width="232" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="1568" y="118" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1586" y="127" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="1676" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">6. Canary</text>
          <text class="dd-txt-muted" x="1676" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">5% Production Traffic · (15-30 min)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: 7. Metrics Gate">
          <rect class="dd-mask" x="1884" y="112" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="1884" y="112" width="228" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="1892" y="118" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1910" y="127" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="1998" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">7. Metrics Gate</text>
          <text class="dd-txt-muted" x="1998" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Automated Error/Latency · Analysis</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: 8. Production">
          <rect class="dd-mask" x="2204" y="112" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="2204" y="112" width="228" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="2212" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="2226" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="2318" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">8. Production</text>
          <text class="dd-txt-muted" x="2318" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Progressive Multi-Region · Rollout</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="2448" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-optional" x="275" y="340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="295" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

### Pipeline Stages in Detail

**Stage 1: Source Commit**

- Triggered by: PR merge to `main`, tag push, scheduled (nightly)
- Key checks: branch protection rules, required reviewers, status checks

**Stage 2: Build**

- Compile source code, resolve dependencies
- Build Docker image (multi-stage for smaller final image)
- Lint, static analysis, dependency audit

**Stage 3: Test**

- Unit tests with coverage gate (fail if < 80%)
- Integration tests against real dependencies (testcontainers)
- SAST: static application security testing (Semgrep, CodeQL)
- Secret scanning (truffleHog, GitGuardian)

**Stage 4: Artifact**

- Push versioned image to registry
- Sign artifact with Cosign
- Generate SBOM (Software Bill of Materials)
- Scan image for CVEs (Trivy, Grype)

**Stage 5: Staging**

- Deploy to staging cluster (identical config to prod)
- Smoke tests: is the service responding?
- E2E tests: critical user flows
- Performance baseline comparison

**Stage 6: Canary**

- Route 5% of real production traffic to new version
- Collect metrics: error rate, latency p99, business metrics
- Automated analysis (Flagger, Argo Rollouts)
- Promote or rollback based on thresholds

**Stage 7: Production**

- Progressive rollout (rolling, blue-green, or full canary)
- Real-time monitoring
- Deployment marked successful when health checks pass

### Example GitHub Actions Pipeline

```yaml
# .github/workflows/deploy.yaml
name: Build, Test, Deploy

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository }}

jobs:
  build-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Run unit tests
        run: |
          docker build --target test -t test-image .
          docker run --rm test-image npm test -- --coverage
          # Fail pipeline if coverage < 80%

      - name: Login to Container Registry
        uses: docker/login-action@v3
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Build and push image
        uses: docker/build-push-action@v5
        with:
          push: ${{ github.event_name != 'pull_request' }}
          tags: |
            ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ github.sha }}
            ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:latest
          cache-from: type=gha
          cache-to: type=gha,mode=max

      - name: Sign image with Cosign
        if: github.event_name != 'pull_request'
        run: |
          cosign sign --yes \
            ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ github.sha }}

      - name: Generate SBOM
        run: |
          syft ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ github.sha }} \
            -o spdx-json > sbom.json
          cosign attach sbom --sbom sbom.json \
            ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ github.sha }}

      - name: Scan for vulnerabilities
        run: |
          trivy image --exit-code 1 --severity CRITICAL \
            ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ github.sha }}

  deploy-staging:
    needs: build-test
    if: github.ref == 'refs/heads/main'
    environment: staging
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to staging
        run: |
          kubectl set image deployment/my-service \
            my-service=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ github.sha }} \
            --namespace=staging
          kubectl rollout status deployment/my-service --namespace=staging --timeout=5m

      - name: Run smoke tests
        run: |
          ./scripts/smoke-test.sh https://staging.myapp.com

  deploy-production:
    needs: deploy-staging
    environment: production
    runs-on: ubuntu-latest
    steps:
      - name: Deploy canary
        run: |
          # Update canary deployment only (5% traffic)
          kubectl set image deployment/my-service-canary \
            my-service=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ github.sha }} \
            --namespace=production
          # Wait for canary analysis (Flagger/Argo Rollouts handles this)
          kubectl wait canary/my-service --for=condition=Promoted --timeout=30m
```

---

## 2. Artifact Management

Immutable artifacts are the foundation of safe deployments. The artifact that passed tests in staging is the exact artifact that goes to production — never rebuilt.

### Artifact Versioning Strategy

```
┌──────────────────────────────────────────────────────────────────────┐
│                     ARTIFACT VERSIONING                              │
├──────────────────────┬───────────────────────────────────────────────┤
│  Tag Type            │  Example / When Used                          │
├──────────────────────┼───────────────────────────────────────────────┤
│  Git SHA             │  ghcr.io/org/app:a3f9c12  (immutable, always) │
│  Semantic version    │  ghcr.io/org/app:v2.3.1   (release tags)      │
│  Branch name         │  ghcr.io/org/app:main     (mutable, for dev)  │
│  Environment         │  ghcr.io/org/app:staging  (promoted artifact) │
│  latest              │  ghcr.io/org/app:latest   (never in prod)     │
└──────────────────────┴───────────────────────────────────────────────┘
```

**Rule**: Production deployments MUST reference an immutable tag (SHA or semver). Never deploy `latest` to production.

### Promotion Between Environments

Promotion means tagging an already-built image with a new environment label. No rebuild happens.

```bash
# Promote staging image to production tag
STAGING_SHA=$(kubectl get deployment my-service -n staging \
  -o jsonpath='{.spec.template.spec.containers[0].image}' | cut -d: -f2)

# Re-tag the same image (no rebuild)
docker pull ghcr.io/org/app:${STAGING_SHA}
docker tag ghcr.io/org/app:${STAGING_SHA} ghcr.io/org/app:production
docker push ghcr.io/org/app:production

# Or with Skopeo (no local docker daemon needed)
skopeo copy \
  docker://ghcr.io/org/app:${STAGING_SHA} \
  docker://ghcr.io/org/app:production
```

### AMI Pipeline (for VM-based infrastructure)

```
┌──────────────┐    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│   Packer     │───▶│  Base AMI    │───▶│  App AMI     │───▶│  Validated   │
│  Template    │    │  OS patches  │    │  App baked   │    │  AMI ready   │
│  HCL config  │    │  Hardening   │    │  Config mgmt │    │  for Launch  │
│              │    │  CIS bench   │    │  systemd svc │    │  Template    │
└──────────────┘    └──────────────┘    └──────────────┘    └──────────────┘
```

```hcl
# packer/app.pkr.hcl
source "amazon-ebs" "app" {
  ami_name      = "my-app-${var.version}-${formatdate("YYYY-MM-DD", timestamp())}"
  instance_type = "t3.medium"
  source_ami_filter {
    filters = {
      name                = "amzn2-ami-hvm-*-x86_64-gp2"
      root-device-type    = "ebs"
      virtualization-type = "hvm"
    }
    most_recent = true
    owners      = ["amazon"]
  }
  ssh_username = "ec2-user"
}

build {
  sources = ["source.amazon-ebs.app"]
  provisioner "shell" {
    script = "scripts/install-app.sh"
    environment_vars = ["APP_VERSION=${var.version}"]
  }
  provisioner "shell" {
    script = "scripts/harden.sh"  # CIS hardening
  }
  post-processor "manifest" {
    output = "manifest.json"  # Record AMI ID for downstream use
  }
}
```

---

## 3. Deployment Strategies Deep Dive

### 3.1 Rolling Update

The default Kubernetes strategy. Replace old pods gradually, maintaining minimum availability.

```
TIME ──────────────────────────────────────────────────────────────────▶

t=0   [v1][v1][v1][v1][v1][v1][v1][v1][v1][v1]  10 pods, all v1

t=1   [v2][v2][  ][v1][v1][v1][v1][v1][v1][v1]  maxSurge=2 added, 2 terminated
         ▲                    ▲
         new pods             old pods being drained

t=2   [v2][v2][v2][v2][  ][  ][v1][v1][v1][v1]

t=3   [v2][v2][v2][v2][v2][v2][  ][  ][v1][v1]

t=4   [v2][v2][v2][v2][v2][v2][v2][v2][  ][  ]

t=5   [v2][v2][v2][v2][v2][v2][v2][v2][v2][v2]  complete
```

**Key parameters:**

```yaml
# kubernetes/deployment.yaml
spec:
  replicas: 10
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 2 # At most 2 pods down at any time
      maxSurge: 2 # At most 2 extra pods above desired
  template:
    spec:
      containers:
        - name: app
          readinessProbe: # CRITICAL: pod must be ready before old pod is killed
            httpGet:
              path: /health/ready
              port: 8080
            initialDelaySeconds: 10
            periodSeconds: 5
            failureThreshold: 3
          lifecycle:
            preStop:
              exec:
                command: ['/bin/sleep', '5'] # Drain connections before SIGTERM
      terminationGracePeriodSeconds: 60
```

**Readiness gates** prevent traffic being sent to pods that haven't warmed up:

```yaml
spec:
  readinessGates:
    - conditionType: 'feature-gates.example.com/ready'
# External controller (e.g., Argo Rollouts) sets this condition
# Pod receives traffic only when both readiness probe AND gate pass
```

**When rolling update fails**: Kubernetes stops the rollout and leaves a mixed state. Always check:

```bash
kubectl rollout status deployment/my-service -n production
kubectl rollout history deployment/my-service -n production
kubectl rollout undo deployment/my-service -n production  # rollback
```

---

### 3.2 Blue-Green Deployment

Two identical environments. Switch all traffic at once. Instant rollback by switching back.

```
                        ┌─────────────────────────────┐
                        │      LOAD BALANCER           │
                        │    (or Ingress/Service)      │
                        └──────────────┬───────────────┘
                                       │
                        Traffic Switch │ (100% atomic)
                       ┌───────────────┴──────────────┐
                       │                              │
              ─ ─ ─ ─ ─▼─ ─ ─ ─ ─                  ─▼─────────────
             │  BLUE (current v1)  │                │GREEN (new v2)│
             │  10 pods running    │                │10 pods ready │
             │  serving 100%       │                │idle/warm     │
              ─ ─ ─ ─ ─ ─ ─ ─ ─ ─                  ──────────────
             ▲
             Rollback: switch back in seconds
```

**Traffic switching in Kubernetes (Service selector swap):**

```bash
# Blue currently active (selector: version=blue)
kubectl patch service my-service \
  -p '{"spec":{"selector":{"version":"green"}}}' \
  -n production

# To rollback, flip back to blue
kubectl patch service my-service \
  -p '{"spec":{"selector":{"version":"blue"}}}' \
  -n production
```

**AWS with Application Load Balancer:**

```bash
# Get listener ARN
LISTENER_ARN=$(aws elbv2 describe-listeners \
  --load-balancer-arn $ALB_ARN \
  --query 'Listeners[0].ListenerArn' --output text)

# Switch to green target group (100% traffic)
aws elbv2 modify-listener \
  --listener-arn $LISTENER_ARN \
  --default-actions Type=forward,TargetGroupArn=$GREEN_TG_ARN
```

**Database migration challenge with Blue-Green:**

```
PROBLEM: Schema changes must be compatible with BOTH blue and green simultaneously
         during the transition window.

WRONG APPROACH:
  v1 code → reads column "user_name"
  Rename column "user_name" → "username"
  v2 code → reads column "username"
  ❌ During switch, if rollback needed, v1 breaks (column renamed)

CORRECT APPROACH (Expand-Contract):
  Phase 1 (expand):  Add new column "username", keep "user_name"
  Phase 2 (migrate): Deploy v2 that writes to BOTH columns
  Phase 3 (switch):  Blue-green switch to v2
  Phase 4 (contract): Drop old column "user_name" (separate deploy)
```

---

### 3.3 Canary Deployment

Route a small percentage of real traffic to the new version. Collect metrics. Decide to promote or rollback.

```
                    ┌────────────────────────────────┐
                    │         INGRESS / LB            │
                    └──────────┬────────────┬─────────┘
                               │            │
                          95%  │       5%   │
                               │            │
                    ┌──────────▼──┐   ┌─────▼──────┐
                    │  STABLE v1  │   │  CANARY v2 │
                    │  475 pods   │   │   25 pods  │
                    │             │   │            │
                    └─────────────┘   └────────────┘
                                            │
                                     Metrics Collection
                                     - Error rate < 1%?
                                     - p99 latency < 200ms?
                                     - Conversion rate stable?
                                            │
                                   ┌────────┴─────────┐
                                   │                  │
                                PASS               FAIL
                                   │                  │
                              ┌────▼────┐        ┌────▼────┐
                              │ PROMOTE │        │ROLLBACK │
                              │ 100% v2 │        │ 0% v2   │
                              └─────────┘        └─────────┘
```

**Nginx Ingress canary annotations:**

```yaml
# canary-ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: my-service-canary
  annotations:
    nginx.ingress.kubernetes.io/canary: 'true'
    nginx.ingress.kubernetes.io/canary-weight: '5' # 5% traffic
    # Or by header for internal testing:
    nginx.ingress.kubernetes.io/canary-by-header: 'X-Canary'
    nginx.ingress.kubernetes.io/canary-by-header-value: 'always'
spec:
  rules:
    - host: myapp.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: my-service-canary
                port:
                  number: 80
```

---

### 3.4 Feature Flags

Decouple deployment from release. Code ships dark; features turn on independently.

```
┌───────────────────────────────────────────────────────────────────┐
│                 DEPLOYMENT vs RELEASE                             │
├───────────────────────────────────────────────────────────────────┤
│  Deployment: Code is on the server (all users)                    │
│  Release:    Feature is visible/active (controlled users)         │
│                                                                   │
│  Monday:   Deploy v2.5 with new checkout flow (dark)              │
│  Tuesday:  Enable for 1% of users (canary release)                │
│  Thursday: Enable for 10% (beta testers)                          │
│  Next week: Enable for 100% (full release)                        │
│  Anytime:  Kill switch → disable for 100% in seconds             │
└───────────────────────────────────────────────────────────────────┘
```

**LaunchDarkly pattern:**

```typescript
// Feature flag evaluation at runtime
const ldClient = LaunchDarkly.init(process.env.LD_SDK_KEY);

const user = { key: userId, email, country };
const showNewCheckout = await ldClient.variation(
  'new-checkout-flow',
  user,
  false // default if flag service is down
);

if (showNewCheckout) {
  return renderNewCheckout(cart);
} else {
  return renderLegacyCheckout(cart);
}
```

**Flagsmith (self-hosted) via REST:**

```bash
# Toggle feature on for specific segment
curl -X POST https://api.flagsmith.com/api/v1/features/ \
  -H "Authorization: Token $FLAGSMITH_TOKEN" \
  -d '{"name": "new_checkout", "enabled": true, "feature_segment": {"segment": "beta_users"}}'
```

---

## 4. Progressive Delivery with Argo Rollouts

Argo Rollouts extends Kubernetes with sophisticated deployment strategies.

```yaml
# argo-rollout.yaml
apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata:
  name: my-service
spec:
  replicas: 100
  strategy:
    canary:
      canaryService: my-service-canary
      stableService: my-service-stable
      trafficRouting:
        nginx:
          stableIngress: my-service-stable
      steps:
        - setWeight: 5 # Step 1: 5% traffic
        - pause: { duration: 10m }
        - analysis: # Step 2: automated metric check
            templates:
              - templateName: success-rate
        - setWeight: 25 # Step 3: 25% traffic
        - pause: { duration: 5m }
        - setWeight: 50
        - pause: { duration: 5m }
        - setWeight: 100 # Full rollout
      analysis:
        successfulRunHistoryLimit: 3
        unsuccessfulRunHistoryLimit: 3

---
# Analysis template — automated decision gate
apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata:
  name: success-rate
spec:
  metrics:
    - name: success-rate
      interval: 1m
      # Fail if success rate < 99%
      successCondition: result[0] >= 0.99
      failureLimit: 3
      provider:
        prometheus:
          address: http://prometheus:9090
          query: |
            sum(rate(http_requests_total{status!~"5..",deployment="{{args.service-name}}"}[5m]))
            /
            sum(rate(http_requests_total{deployment="{{args.service-name}}"}[5m]))
    - name: latency-p99
      interval: 1m
      successCondition: result[0] <= 0.2 # 200ms
      provider:
        prometheus:
          address: http://prometheus:9090
          query: |
            histogram_quantile(0.99,
              rate(http_request_duration_seconds_bucket{deployment="{{args.service-name}}"}[5m])
            )
```

**Flagger** (alternative, works with Istio/Linkerd):

```yaml
# flagger-canary.yaml
apiVersion: flagger.app/v1beta1
kind: Canary
metadata:
  name: my-service
spec:
  targetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: my-service
  progressDeadlineSeconds: 600
  service:
    port: 80
    targetPort: 8080
  analysis:
    interval: 1m
    threshold: 5 # max failed checks before rollback
    maxWeight: 50 # max canary traffic weight
    stepWeight: 10 # increment per step
    metrics:
      - name: request-success-rate
        thresholdRange:
          min: 99
        interval: 1m
      - name: request-duration
        thresholdRange:
          max: 500 # ms
        interval: 1m
    webhooks:
      - name: load-test
        url: http://loadtester/
        timeout: 5s
        metadata:
          type: cmd
          cmd: 'hey -z 1m -q 10 -c 2 http://my-service-canary/'
```

**Promotion gates** — manual approval before promoting:

```bash
# Pause rollout at current step, waiting for human approval
kubectl argo rollouts pause my-service -n production

# After review, approve promotion
kubectl argo rollouts promote my-service -n production

# Or abort and rollback
kubectl argo rollouts abort my-service -n production
```

---

## 5. Database Migrations in CI/CD

Schema changes are the #1 source of deployment incidents. The **expand-contract pattern** is the safest approach.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      EXPAND-CONTRACT PATTERN                            │
└─────────────────────────────────────────────────────────────────────────┘

GOAL: Rename column "user_name" → "username"

Phase 1: EXPAND (backward-compatible schema change)
  - Add new column "username" (nullable, no default)
  - Keep old column "user_name"
  - Both columns exist simultaneously
  Deploy: App v1 still reads/writes "user_name"

Phase 2: DUAL-WRITE
  - Deploy app that writes to BOTH "user_name" AND "username"
  - Backfill existing rows: UPDATE t SET username = user_name WHERE username IS NULL
  - Both columns stay in sync

Phase 3: SWITCH READS
  - Deploy app that reads from "username", writes to both
  - Verify data consistency

Phase 4: SINGLE-WRITE
  - Deploy app that reads/writes only "username"
  - Stop writing to "user_name"

Phase 5: CONTRACT (cleanup)
  - Drop old column "user_name"
  - Run in separate deploy, weeks later
  - Deploy: App no longer references old column
```

### Flyway Migration Example

```sql
-- V20240315_01__add_username_column.sql
-- Phase 1: Expand
ALTER TABLE users ADD COLUMN username VARCHAR(255);
CREATE INDEX idx_users_username ON users(username);

-- V20240315_02__backfill_username.sql
-- Phase 2: Backfill (run in batches for large tables)
UPDATE users
SET username = user_name
WHERE username IS NULL
  AND id BETWEEN 1 AND 100000;
-- Repeat for all ID ranges

-- V20240322_01__drop_user_name.sql
-- Phase 5: Contract (separate PR, weeks later)
ALTER TABLE users DROP COLUMN user_name;
```

**Flyway in pipeline:**

```yaml
# docker-compose for migration job
services:
  migrate:
    image: flyway/flyway:10
    command: migrate
    environment:
      FLYWAY_URL: jdbc:postgresql://${DB_HOST}:5432/${DB_NAME}
      FLYWAY_USER: ${DB_USER}
      FLYWAY_PASSWORD: ${DB_PASSWORD}
      FLYWAY_LOCATIONS: filesystem:/migrations
    volumes:
      - ./migrations:/migrations
```

```bash
# Kubernetes migration Job (runs before deployment)
kubectl apply -f migration-job.yaml
kubectl wait job/db-migrate --for=condition=complete --timeout=10m
# If migration fails, abort deployment
```

### Zero-downtime migration rules

```
┌──────────────────────────────────────────────────────────────────────┐
│  SAFE operations (can run while app is live)                         │
├──────────────────────────────────────────────────────────────────────┤
│  + Add new table                                                      │
│  + Add nullable column (no default)                                  │
│  + Add index CONCURRENTLY (Postgres)                                 │
│  + Add foreign key NOT VALID (validate separately)                   │
│  + Create new enum value (Postgres 9.1+)                             │
└──────────────────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────────────────┐
│  DANGEROUS operations (require expand-contract or maintenance window) │
├──────────────────────────────────────────────────────────────────────┤
│  - Rename column or table                                             │
│  - Drop column or table                                               │
│  - Change column type                                                 │
│  - Add NOT NULL without default                                       │
│  - Add column with DEFAULT (rewrites table in older Postgres)         │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 6. Rollback Strategies

### Automated Rollback Triggers

```
┌────────────────────────────────────────────────────────────────────────┐
│                   ROLLBACK DECISION TREE                               │
└────────────────────────────────────────────────────────────────────────┘

Deployment in progress
        │
        ▼
  Error rate spike?  ──YES──▶  > threshold (e.g., 5x baseline)?
        │                              │           │
        NO                            NO          YES
        │                              │           │
        ▼                              ▼           ▼
  p99 latency spike? ──YES──▶  Wait 2m more?  AUTO-ROLLBACK
        │                              │
        NO                             NO → alert on-call
        │
        ▼
  Pod crash loops?  ──YES──▶  > X restarts? ──YES──▶  AUTO-ROLLBACK
        │
        NO
        │
        ▼
  Deployment healthy ✓
```

**Kubernetes automated rollback via deployment policy:**

```yaml
spec:
  progressDeadlineSeconds: 600 # Auto-rollback if not progressed in 10min
  minReadySeconds: 30 # Pod must be ready 30s before counting as available
```

```bash
# Manual rollback
kubectl rollout undo deployment/my-service -n production

# Rollback to specific revision
kubectl rollout history deployment/my-service -n production
kubectl rollout undo deployment/my-service --to-revision=3 -n production

# Verify rollback completed
kubectl rollout status deployment/my-service -n production
```

### Rollback vs Roll Forward

```
┌─────────────────────────────────────────────────────────────────────┐
│                  ROLLBACK vs ROLL FORWARD                           │
├──────────────────────┬──────────────────────────────────────────────┤
│  Rollback            │  Roll Forward                                │
├──────────────────────┼──────────────────────────────────────────────┤
│  Revert to previous  │  Fix forward with hotfix deploy              │
│  artifact version    │  in new commit                               │
├──────────────────────┼──────────────────────────────────────────────┤
│  Use when:           │  Use when:                                   │
│  - Critical bug      │  - Schema already migrated forward           │
│  - Unknown cause     │  - Quick config fix needed                   │
│  - Data corruption   │  - Rollback would lose data                  │
│    risk              │  - Root cause known and fixable fast         │
├──────────────────────┼──────────────────────────────────────────────┤
│  Risk: DB schema     │  Risk: Takes time; bug still active          │
│  incompatibility if  │  during fix pipeline                         │
│  migration happened  │                                              │
└──────────────────────┴──────────────────────────────────────────────┘
```

### Database Rollback Challenges

```
ADDITIVE migrations are safe to rollback (DROP the new column):
  V1: Add column "feature_flag_enabled"
  Rollback: DROP COLUMN feature_flag_enabled  ← safe, no data loss

DESTRUCTIVE migrations CANNOT be safely rolled back:
  V1: DROP TABLE legacy_orders
  Rollback: Table is gone. Data is gone. ← cannot undo

PREVENTION:
  1. Never DROP in same deploy as application change
  2. Soft deletes first: set deleted_at = NOW()
  3. Keep deleted tables for 30+ days as backup
  4. Flyway undo scripts (requires Flyway Teams)
```

---

## 7. Multi-Region Deployments

Deploying to 500 pods across 3 regions introduces ordering, blast radius, and data consistency concerns.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    MULTI-REGION DEPLOYMENT ORDER                        │
└─────────────────────────────────────────────────────────────────────────┘

                           ┌─────────────┐
                           │  CI/CD      │
                           │  System     │
                           └──────┬──────┘
                                  │
                    ┌─────────────▼──────────────┐
                    │                            │
              Phase 1                      Wait for
              Deploy to                    health check
              us-east-2                    + metrics
              (10% traffic                 validation
              globally)                    (10 min)
                    │                            │
                    └─────────────┬──────────────┘
                                  │  PASS
                    ┌─────────────▼──────────────┐
                    │  Phase 2: us-west-2         │
                    │  (35% traffic globally)     │
                    └─────────────┬──────────────┘
                                  │  PASS (5 min)
                    ┌─────────────▼──────────────┐
                    │  Phase 3: eu-west-1         │
                    │  (55% traffic globally)     │
                    └─────────────┬──────────────┘
                                  │  PASS (5 min)
                    ┌─────────────▼──────────────┐
                    │  COMPLETE                   │
                    │  All regions on new version │
                    └─────────────────────────────┘
```

### Regional Traffic Shifting (AWS Route53)

```bash
# Weighted routing: 10% to canary region during testing
aws route53 change-resource-record-sets \
  --hosted-zone-id $HOSTED_ZONE_ID \
  --change-batch '{
    "Changes": [{
      "Action": "UPSERT",
      "ResourceRecordSet": {
        "Name": "api.myapp.com",
        "Type": "A",
        "SetIdentifier": "us-east-2-canary",
        "Weight": 10,
        "AliasTarget": {
          "HostedZoneId": "$ALB_ZONE",
          "DNSName": "$US_EAST_2_ALB",
          "EvaluateTargetHealth": true
        }
      }
    }]
  }'
```

### Blast Radius Control

```
┌──────────────────────────────────────────────────────────────────────┐
│  BLAST RADIUS CONTROL STRATEGIES                                     │
├──────────────────────────────────────────────────────────────────────┤
│  1. Deploy to lowest-traffic region first (often us-east-2 vs        │
│     us-east-1 for US; ap-southeast-1 for Asia overnight US time)     │
│                                                                      │
│  2. Canary region: dedicated region gets 1% of global traffic        │
│     via geolocation or weighted routing                              │
│                                                                      │
│  3. Cell-based architecture: deploy to one "cell" (isolated          │
│     cluster) before all cells in a region                            │
│                                                                      │
│  4. AZ-aware rolling: roll one AZ at a time within a region         │
│     before moving to next region                                     │
│                                                                      │
│  5. Automated stop: if error rate in region 1 spikes,               │
│     pipeline stops — regions 2 and 3 never get the bad deploy        │
└──────────────────────────────────────────────────────────────────────┘
```

### Multi-Region Pipeline YAML

```yaml
# .github/workflows/multi-region-deploy.yaml
jobs:
  deploy-us-east-2:
    environment: production-us-east-2
    steps:
      - name: Deploy to us-east-2
        run: |
          helm upgrade my-service ./charts/my-service \
            --kube-context $US_EAST_2_CONTEXT \
            --set image.tag=${{ github.sha }} \
            --set replicaCount=50 \
            --wait --timeout=10m

      - name: Validate us-east-2 health
        run: |
          ./scripts/validate-region.sh us-east-2 \
            --error-rate-threshold 0.01 \
            --latency-p99-threshold 200 \
            --duration 10m

  deploy-us-west-2:
    needs: deploy-us-east-2
    environment: production-us-west-2
    steps:
      - name: Deploy to us-west-2
        run: |
          helm upgrade my-service ./charts/my-service \
            --kube-context $US_WEST_2_CONTEXT \
            --set image.tag=${{ github.sha }} \
            --set replicaCount=150 \
            --wait --timeout=10m

  deploy-eu-west-1:
    needs: deploy-us-west-2
    environment: production-eu-west-1
    steps:
      - name: Deploy to eu-west-1
        run: |
          helm upgrade my-service ./charts/my-service \
            --kube-context $EU_WEST_1_CONTEXT \
            --set image.tag=${{ github.sha }} \
            --set replicaCount=300 \
            --wait --timeout=10m
```

---

## 8. Pipeline Security

### Supply Chain Security

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    SOFTWARE SUPPLY CHAIN                                │
│                                                                         │
│  Source ──▶ Build ──▶ Package ──▶ Deploy                               │
│    │           │          │           │                                 │
│  SLSA L1     SLSA L2    SLSA L3    Policy                               │
│  Signed      Hermetic   Verified    OPA/Kyverno                         │
│  commits     builds     provenance  admission                           │
└─────────────────────────────────────────────────────────────────────────┘
```

**SLSA (Supply chain Levels for Software Artifacts):**

| Level  | Requirement       | How                        |
| ------ | ----------------- | -------------------------- |
| SLSA 1 | Provenance exists | Generated by build system  |
| SLSA 2 | Provenance signed | Build service signs it     |
| SLSA 3 | Hermetic build    | Isolated build environment |
| SLSA 4 | Two-party review  | All changes reviewed       |

**Cosign image signing:**

```bash
# Generate key pair (store private key in secrets manager)
cosign generate-key-pair --kms awskms:///arn:aws:kms:us-east-1:123:key/abc

# Sign image after build
cosign sign --key awskms:///arn:aws:kms:us-east-1:123:key/abc \
  ghcr.io/org/app:${{ github.sha }}

# Verify before deploying (in admission webhook or pipeline)
cosign verify \
  --key cosign.pub \
  ghcr.io/org/app:${{ github.sha }}
```

**Kyverno policy — block unsigned images:**

```yaml
# kyverno-policy.yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: require-signed-images
spec:
  validationFailureAction: enforce
  rules:
    - name: check-image-signature
      match:
        any:
          - resources:
              kinds: [Pod]
              namespaces: [production]
      verifyImages:
        - imageReferences:
            - 'ghcr.io/org/*'
          attestors:
            - entries:
                - keys:
                    publicKeys: |-
                      -----BEGIN PUBLIC KEY-----
                      ...your cosign public key...
                      -----END PUBLIC KEY-----
```

**OPA policy — prevent deploy from untrusted registries:**

```rego
# policy/registry.rego (OPA v1.0+ syntax)
package kubernetes.admission

import rego.v1

deny contains msg if {
  input.request.kind.kind == "Pod"
  image := input.request.object.spec.containers[_].image
  not startswith(image, "ghcr.io/org/")
  msg := sprintf("Image '%v' is from untrusted registry", [image])
}

deny contains msg if {
  input.request.kind.kind == "Pod"
  image := input.request.object.spec.containers[_].image
  # Reject :latest tag in production
  endswith(image, ":latest")
  input.request.namespace == "production"
  msg := "Production deployments must use immutable image tags"
}
```

### Vulnerability Scanning in Pipeline

```bash
# Trivy: scan for CVEs, secrets, misconfigs
trivy image \
  --exit-code 1 \
  --severity CRITICAL,HIGH \
  --ignore-unfixed \
  --format sarif \
  --output trivy-results.sarif \
  ghcr.io/org/app:${{ github.sha }}

# Upload results to GitHub Security tab
gh api \
  --method POST \
  /repos/org/app/code-scanning/sarifs \
  --field sarif=@trivy-results.sarif \
  --field ref=${{ github.ref }} \
  --field commit_sha=${{ github.sha }}
```

---

## 9. GitOps

GitOps is the operations model where Git is the single source of truth for deployment state. The cluster continuously reconciles toward what Git says.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          GITOPS FLOW                                    │
│                                                                         │
│   Developer                  Git Repo                  Cluster          │
│      │                           │                         │            │
│      │──── git push ────────────▶│                         │            │
│      │                           │◀─── ArgoCD polls ───────│            │
│      │                           │      every 3 min        │            │
│      │                           │                         │            │
│      │                           │──── diff detected ─────▶│            │
│      │                           │                         │            │
│      │                           │         ArgoCD syncs    │            │
│      │                           │         (applies diff)  │            │
│      │                           │                         │            │
│      │                           │◀─── sync complete ──────│            │
│      │                           │                         │            │
│                                                                         │
│  KEY PROPERTY: No one SSHes to the cluster. All changes go via Git.    │
└─────────────────────────────────────────────────────────────────────────┘
```

### ArgoCD Application

```yaml
# argocd-app.yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: my-service-production
  namespace: argocd
spec:
  project: production
  source:
    repoURL: https://github.com/org/k8s-manifests
    targetRevision: main
    path: apps/my-service/production
  destination:
    server: https://kubernetes.default.svc
    namespace: production
  syncPolicy:
    automated:
      prune: true # Delete resources removed from Git
      selfHeal: true # Revert manual cluster changes
    syncOptions:
      - CreateNamespace=true
      - PruneLast=true # Delete old resources after new ones are healthy
    retry:
      limit: 5
      backoff:
        duration: 5s
        factor: 2
        maxDuration: 3m
```

### Sync Waves — controlling deployment order

```yaml
# Run database migration before application pods
# Wave numbers: lower waves sync first
---
# Wave -1: Run migration job first
apiVersion: batch/v1
kind: Job
metadata:
  name: db-migrate
  annotations:
    argocd.argoproj.io/sync-wave: '-1'
spec:
  template:
    spec:
      containers:
        - name: migrate
          image: ghcr.io/org/app:v2.3.1
          command: ['./migrate', 'up']
---
# Wave 0: Deploy application after migration
apiVersion: apps/v1
kind: Deployment
metadata:
  name: my-service
  annotations:
    argocd.argoproj.io/sync-wave: '0'
```

### Drift Detection

```bash
# Check if cluster state matches Git
argocd app diff my-service-production

# Show all apps out of sync
argocd app list --output wide | grep OutOfSync

# Get current sync status programmatically
argocd app get my-service-production -o json | \
  jq '.status.sync.status'
```

### Flux (alternative GitOps engine)

```yaml
# flux-kustomization.yaml
apiVersion: kustomize.toolkit.fluxcd.io/v1
kind: Kustomization
metadata:
  name: my-service
  namespace: flux-system
spec:
  interval: 5m
  path: ./apps/my-service/production
  prune: true
  sourceRef:
    kind: GitRepository
    name: k8s-manifests
  healthChecks:
    - apiVersion: apps/v1
      kind: Deployment
      name: my-service
      namespace: production
  timeout: 10m
  # Automated image update
  images:
    - name: ghcr.io/org/app
      newTag: ${{ IMAGE_TAG }} # Updated by Flux image automation
```

---

## 10. Pipeline Observability — DORA Metrics

DORA (DevOps Research and Assessment) metrics measure deployment pipeline health.

```
┌───────────────────────────────────────────────────────────────────────┐
│                         DORA METRICS                                  │
├────────────────────────┬──────────────┬──────────────────────────────┤
│  Metric                │  Elite       │  What It Measures            │
├────────────────────────┼──────────────┼──────────────────────────────┤
│  Deployment Frequency  │  Multiple/day│  How often you ship          │
│  Lead Time for Changes │  < 1 hour    │  Commit to production time   │
│  Change Failure Rate   │  < 5%        │  % deploys causing incidents │
│  MTTR (recover time)   │  < 1 hour    │  Time to restore service     │
└────────────────────────┴──────────────┴──────────────────────────────┘
```

**Lead Time breakdown:**

```
┌──────────────────────────────────────────────────────────────────┐
│  LEAD TIME = PR Open → Production Deployed                       │
│                                                                  │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐           │
│  │  Code   │  │  Build  │  │  Stage  │  │  Prod   │           │
│  │  Review │  │  &Test  │  │  Deploy │  │  Deploy │           │
│  │  2-4h   │  │  5-15m  │  │  30-60m │  │  15-30m │           │
│  └─────────┘  └─────────┘  └─────────┘  └─────────┘           │
│                                                                  │
│  Total: ~3-6 hours (good), ~1 day (acceptable), >1 week (poor) │
└──────────────────────────────────────────────────────────────────┘
```

**Tracking deployments in Datadog:**

```bash
# Mark deployment event in Datadog
curl -X POST "https://api.datadoghq.com/api/v1/events" \
  -H "DD-API-KEY: ${DD_API_KEY}" \
  -d '{
    "title": "Deployment: my-service v2.3.1",
    "text": "Deployed my-service:'"${IMAGE_SHA}"' to production",
    "tags": [
      "service:my-service",
      "version:v2.3.1",
      "env:production",
      "deployer:github-actions"
    ],
    "alert_type": "info",
    "source_type_name": "deployment"
  }'
```

**Prometheus deployment tracking:**

```yaml
# prometheus-deployment-metric.yaml
# Use a Pushgateway to record deployment timestamp
- job_name: push_deployment
  script: |
    cat <<EOF | curl --data-binary @- http://pushgateway:9091/metrics/job/deployments
    # TYPE deployment_timestamp gauge
    deployment_timestamp{service="my-service",version="${IMAGE_TAG}",env="production"} $(date +%s)
    EOF
```

---

## 11. Real-World Pipeline: 500 Pods Across 3 Regions

Putting it all together: deploying a microservice to 500 pods across us-east-2 (50 pods), us-west-2 (150 pods), eu-west-1 (300 pods).

### Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                      GLOBAL DEPLOYMENT TOPOLOGY                             │
│                                                                             │
│  ┌─────────────────────────┐                                                │
│  │    GitHub Actions        │  Triggered: push to main                      │
│  │    (Orchestrator)        │  Duration: ~45 min end-to-end                 │
│  └────────────┬─────────────┘                                               │
│               │                                                             │
│    ┌──────────▼───────────────────────────────────────────────┐             │
│    │  Phase 0: Build & Test (~10 min)                         │             │
│    │  - Docker multi-stage build                              │             │
│    │  - Unit tests (must pass)                                │             │
│    │  - Trivy scan (block on CRITICAL CVE)                    │             │
│    │  - Push to GHCR with SHA tag                             │             │
│    │  - Cosign sign                                           │             │
│    └──────────────────────────────┬───────────────────────────┘             │
│                                   │                                         │
│    ┌──────────────────────────────▼───────────────────────────┐             │
│    │  Phase 1: Database Migration (~5 min)                    │             │
│    │  - Run Flyway migration job in staging                   │             │
│    │  - Run Flyway migration job in production (us-east-2)   │             │
│    │  - Verify schema version matches expected                │             │
│    └──────────────────────────────┬───────────────────────────┘             │
│                                   │                                         │
│    ┌──────────────────────────────▼───────────────────────────┐             │
│    │  Phase 2: Staging Deploy (~5 min)                        │             │
│    │  - Argo Rollout in staging cluster                       │             │
│    │  - 100% rollout (no canary in staging)                   │             │
│    │  - Smoke tests + E2E critical paths                      │             │
│    └──────────────────────────────┬───────────────────────────┘             │
│                                   │                                         │
│    ┌──────────────────────────────▼───────────────────────────┐             │
│    │  Phase 3: us-east-2 Canary (~15 min)                    │             │
│    │  - Deploy canary: 5 pods out of 50 (10%)                │             │
│    │  - Route 10% traffic via Nginx ingress weights           │             │
│    │  - Argo Rollouts analysis: error rate, p99 latency       │             │
│    │  - Auto-promote if metrics pass; auto-rollback if fail   │             │
│    │  - On success: rolling update remaining 45 pods          │             │
│    └──────────────────────────────┬───────────────────────────┘             │
│                                   │                                         │
│    ┌──────────────────────────────▼───────────────────────────┐             │
│    │  Phase 4: us-west-2 Canary (~15 min)                    │             │
│    │  - Same pattern, 15/150 pods as canary                  │             │
│    │  - Health gate from phase 3 must pass first             │             │
│    └──────────────────────────────┬───────────────────────────┘             │
│                                   │                                         │
│    ┌──────────────────────────────▼───────────────────────────┐             │
│    │  Phase 5: eu-west-1 Full Rollout (~10 min)               │             │
│    │  - 300 pods, rolling update, maxUnavailable=30           │             │
│    │  - GDPR region: additional compliance scan               │             │
│    └──────────────────────────────┬───────────────────────────┘             │
│                                   │                                         │
│    ┌──────────────────────────────▼───────────────────────────┐             │
│    │  Phase 6: Post-deploy (~5 min)                           │             │
│    │  - Tag image as :production in registry                  │             │
│    │  - Post deployment event to Datadog                      │             │
│    │  - Update deployment record in incident management       │             │
│    │  - Notify Slack #deployments channel                     │             │
│    └──────────────────────────────────────────────────────────┘             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Complete Pipeline YAML

```yaml
# .github/workflows/deploy-production.yaml
name: Deploy to Production (500 pods, 3 regions)

on:
  push:
    branches: [main]

env:
  REGISTRY: ghcr.io
  IMAGE: ghcr.io/${{ github.repository }}
  IMAGE_TAG: ${{ github.sha }}

jobs:
  # ─── PHASE 0: Build & Security ──────────────────────────────────────────
  build:
    runs-on: ubuntu-latest
    outputs:
      image: ${{ env.IMAGE }}:${{ env.IMAGE_TAG }}
    steps:
      - uses: actions/checkout@v4

      - name: Build image
        uses: docker/build-push-action@v5
        with:
          push: true
          tags: ${{ env.IMAGE }}:${{ env.IMAGE_TAG }}

      - name: Security scan
        run: |
          trivy image --exit-code 1 --severity CRITICAL \
            ${{ env.IMAGE }}:${{ env.IMAGE_TAG }}

      - name: Sign and SBOM
        run: |
          cosign sign --yes ${{ env.IMAGE }}:${{ env.IMAGE_TAG }}
          syft ${{ env.IMAGE }}:${{ env.IMAGE_TAG }} -o spdx-json | \
            cosign attest --yes --type spdx - ${{ env.IMAGE }}:${{ env.IMAGE_TAG }}

  # ─── PHASE 1: Database Migration ────────────────────────────────────────
  db-migrate:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - name: Run migrations (production)
        run: |
          kubectl apply -f k8s/migration-job.yaml \
            --context $PROD_US_EAST_2_CONTEXT
          kubectl wait job/db-migrate \
            --for=condition=complete \
            --timeout=10m \
            --context $PROD_US_EAST_2_CONTEXT

  # ─── PHASE 2: Staging ───────────────────────────────────────────────────
  deploy-staging:
    needs: db-migrate
    environment: staging
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to staging
        run: |
          kubectl argo rollouts set image my-service \
            my-service=${{ env.IMAGE }}:${{ env.IMAGE_TAG }} \
            --context $STAGING_CONTEXT -n staging
          kubectl argo rollouts status my-service \
            --context $STAGING_CONTEXT -n staging --timeout=10m

      - name: Smoke + E2E tests
        run: |
          ./scripts/smoke-test.sh https://staging.myapp.com
          npx playwright test --project=smoke --base-url=https://staging.myapp.com

  # ─── PHASE 3: us-east-2 ─────────────────────────────────────────────────
  deploy-us-east-2:
    needs: deploy-staging
    environment: production-us-east-2
    runs-on: ubuntu-latest
    steps:
      - name: Canary deploy us-east-2
        run: |
          kubectl argo rollouts set image my-service \
            my-service=${{ env.IMAGE }}:${{ env.IMAGE_TAG }} \
            --context $PROD_US_EAST_2_CONTEXT -n production
          # Argo Rollouts handles canary steps + analysis from rollout spec
          kubectl argo rollouts status my-service \
            --context $PROD_US_EAST_2_CONTEXT -n production --timeout=30m

  # ─── PHASE 4: us-west-2 ─────────────────────────────────────────────────
  deploy-us-west-2:
    needs: deploy-us-east-2
    environment: production-us-west-2
    runs-on: ubuntu-latest
    steps:
      - name: Deploy us-west-2
        run: |
          kubectl argo rollouts set image my-service \
            my-service=${{ env.IMAGE }}:${{ env.IMAGE_TAG }} \
            --context $PROD_US_WEST_2_CONTEXT -n production
          kubectl argo rollouts status my-service \
            --context $PROD_US_WEST_2_CONTEXT -n production --timeout=30m

  # ─── PHASE 5: eu-west-1 ─────────────────────────────────────────────────
  deploy-eu-west-1:
    needs: deploy-us-west-2
    environment: production-eu-west-1
    runs-on: ubuntu-latest
    steps:
      - name: Deploy eu-west-1
        run: |
          kubectl argo rollouts set image my-service \
            my-service=${{ env.IMAGE }}:${{ env.IMAGE_TAG }} \
            --context $PROD_EU_WEST_1_CONTEXT -n production
          kubectl argo rollouts status my-service \
            --context $PROD_EU_WEST_1_CONTEXT -n production --timeout=30m

  # ─── PHASE 6: Post-deploy ───────────────────────────────────────────────
  post-deploy:
    needs: deploy-eu-west-1
    runs-on: ubuntu-latest
    steps:
      - name: Tag image as production
        run: |
          skopeo copy \
            docker://${{ env.IMAGE }}:${{ env.IMAGE_TAG }} \
            docker://${{ env.IMAGE }}:production

      - name: Notify success
        run: |
          curl -X POST $SLACK_WEBHOOK \
            -d '{"text":"✅ Deployed my-service '${{ env.IMAGE_TAG }}' to all 3 regions (500 pods)"}'

      - name: Record deployment
        run: |
          curl -X POST "https://api.datadoghq.com/api/v1/events" \
            -H "DD-API-KEY: ${DD_API_KEY}" \
            -d '{
              "title":"Deployed my-service to production",
              "tags":["service:my-service","sha:'"${{ env.IMAGE_TAG }}"'","regions:3"],
              "alert_type":"success"
            }'
```

---

## Quick Reference: Common Ops Commands

```bash
# Check rollout status
kubectl argo rollouts get rollout my-service -n production --watch

# Pause a canary manually
kubectl argo rollouts pause my-service -n production

# Promote a paused canary
kubectl argo rollouts promote my-service -n production

# Abort and rollback immediately
kubectl argo rollouts abort my-service -n production

# Check ArgoCD sync status
argocd app get my-service-production

# Force ArgoCD sync
argocd app sync my-service-production --force

# Rollback Kubernetes deployment
kubectl rollout undo deployment/my-service -n production

# View rollout history
kubectl rollout history deployment/my-service -n production

# Check canary weight
kubectl get ingress my-service-canary -n production \
  -o jsonpath='{.metadata.annotations.nginx\.ingress\.kubernetes\.io/canary-weight}'

# Trivy scan a running pod's image
IMAGE=$(kubectl get pod -n production -l app=my-service \
  -o jsonpath='{.items[0].spec.containers[0].image}')
trivy image $IMAGE

# Check image signature
cosign verify --certificate-identity-regexp=".*" \
  --certificate-oidc-issuer="https://token.actions.githubusercontent.com" \
  ghcr.io/org/app:${SHA}
```

---

## Interview Checklist

| Topic                           | Key Points to Demonstrate                                   |
| ------------------------------- | ----------------------------------------------------------- |
| Pipeline stages                 | Know the commit → artifact → staging → canary → prod flow   |
| Immutable artifacts             | SHA-tagged images, no rebuilds between environments         |
| Rolling vs Blue-Green vs Canary | Trade-offs: risk, speed, infrastructure cost                |
| Database migrations             | Expand-contract, never rename/drop in same deploy as code   |
| Rollback triggers               | Automated on error rate spike; when to roll back vs forward |
| Multi-region ordering           | Start with smallest blast radius; gate on regional health   |
| GitOps                          | Pull-based model, drift detection, sync waves for ordering  |
| Supply chain                    | Cosign signing, SBOM, Kyverno admission policies            |
| DORA metrics                    | Deployment frequency, lead time, CFR, MTTR                  |
| Feature flags                   | Decouple deploy from release; kill switch capability        |
