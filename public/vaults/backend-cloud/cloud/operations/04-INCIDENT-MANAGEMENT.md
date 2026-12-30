# Incident Management: On-Call, Runbooks, War Rooms, Postmortems

> Operations Interview Prep — Cloud Operations Series

---

## 1. Incident Lifecycle

Every incident follows a predictable lifecycle. Understanding each phase separates reactive firefighting from disciplined operations.

```html preview title="Incident Lifecycle"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Incident Lifecycle</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Backend Cloud</p>
    <h1>Incident Lifecycle</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-incident-management-0-0-title 04-incident-management-0-0-desc">
        <title id="04-incident-management-0-0-title">Incident Lifecycle</title>
        <desc id="04-incident-management-0-0-desc">Steps diagram for 1. Incident Lifecycle illustrating relationships across 1. Detection (MTTD) Alert fires / anomaly / customer report, 2. Triage (&lt;15m SEV1) Confirm scope, assign SEV, IC + War Room open, 3. Mitigation (M</desc>
        <defs>
          <pattern id="04-incident-management-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-incident-management-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-incident-management-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-incident-management-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-incident-management-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-incident-management-0-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Detection (MTTD)">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Detection (MTTD)</text>
          <text class="dd-txt-muted" x="192" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Alert fires / anomaly / · customer</text>
          <text class="dd-txt-muted" x="192" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">report</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Triage (&lt;15m SEV1)">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Triage (&lt;15m SEV1)</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Confirm scope, assign SEV, · IC +</text>
          <text class="dd-txt-muted" x="416" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">War Room open</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Mitigation (MTTR)">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mitigation (MTTR)</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stop the bleeding: rollback, ·</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">failover, feature flag off</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Resolution">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Resolution</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Service restored &amp; · SLIs</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">normalized</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Blameless Postmortem">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Blameless Postmortem</text>
          <text class="dd-txt-muted" x="1088" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Root cause, 5-Whys, · tracked</text>
          <text class="dd-txt-muted" x="1088" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">action items</text>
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

### Phase Breakdown

| Phase      | Goal                    | Key Actions                                             | Owner                       |
| ---------- | ----------------------- | ------------------------------------------------------- | --------------------------- |
| Detection  | Know something is wrong | Alert fires, anomaly detected, user report              | Monitoring system / On-call |
| Triage     | Understand blast radius | Confirm real vs. false alarm, assign SEV, open war room | Incident Commander (IC)     |
| Mitigation | Stop the bleeding       | Rollback, scale, disable feature flag, reroute traffic  | IC + SMEs                   |
| Resolution | Restore full service    | Verify metrics normal, close incident, draft timeline   | IC                          |
| Postmortem | Learn and prevent       | Timeline reconstruction, 5-whys, action items           | Postmortem owner            |

### Time Pressure by Phase

```
SEV1 Timeline (target):
│
│  :00  Alert fires
│  :05  IC acknowledged, war room open, initial comms posted
│  :15  Triage complete, mitigation underway
│  :30  First customer communication if user-facing
│  :60  Service restored (mitigation) OR executive update
│  :90  Full resolution or escalation to extended team
│
│  Postmortem: scheduled within 24-48h of resolution
```

---

## 2. On-Call Rotations

### Rotation Design Principles

A good on-call rotation balances coverage, fairness, and cognitive load. The worst rotations are understaffed, unpredictable, and lack defined handoff rituals.

#### Common Rotation Patterns

```
PRIMARY / SECONDARY MODEL
==========================

Week 1:   Alice (Primary) ──→ Bob (Secondary)
Week 2:   Bob   (Primary) ──→ Carol (Secondary)
Week 3:   Carol (Primary) ──→ Alice (Secondary)

Primary:  Responds first, leads triage
Secondary: Backup if primary unreachable, assists on SEV1/SEV2
```

```
FOLLOW-THE-SUN MODEL (distributed team)
=========================================

 UTC   0    4    8   12   16   20   24
       │    │    │    │    │    │    │
 APAC  ├────┤    │    │    │    ├────┤
       │    │    │    │    │    │    │
 EMEA  │    ├────┤    │    ├────┤    │
       │    │    │    │    │    │    │
 AMER  │    │    ├────┤────┤    │    │

Each region owns 8-hour window
Handoff at region boundary: APAC→EMEA→AMER→APAC
```

### PagerDuty Schedule Example

```yaml
# PagerDuty schedule via Terraform
resource "pagerduty_schedule" "primary" {
  name      = "platform-primary"
  time_zone = "UTC"

  layer {
    name                         = "Weekly rotation"
    start                        = "2024-01-01T00:00:00-00:00"
    rotation_virtual_start       = "2024-01-01T00:00:00-00:00"
    rotation_turn_length_seconds = 604800  # 1 week

    users = [
      pagerduty_user.alice.id,
      pagerduty_user.bob.id,
      pagerduty_user.carol.id,
    ]

    restriction {
      type              = "weekly_restriction"
      start_day_of_week = 1  # Monday
      start_time_of_day = "09:00:00"
      duration_seconds  = 604800
    }
  }
}
```

### Handoff Protocol

A handoff without ritual leads to dropped context. Always use a structured handoff document.

```
HANDOFF TEMPLATE
================

Date: 2024-01-08 09:00 UTC
Outgoing: Alice Chen
Incoming: Bob Park

OPEN INCIDENTS:
  - None currently active

ONGOING INVESTIGATIONS:
  - [INV-2341] Elevated p99 latency on checkout service (~180ms vs 50ms baseline)
    Context: Started 2024-01-07 22:00 UTC after deploy v2.4.1
    Status: Deploy reverted, monitoring 30 min before closing
    Dashboard: https://grafana.internal/d/checkout-perf

SCHEDULED CHANGES THIS WEEK:
  - 2024-01-09 02:00 UTC: DB maintenance window (30 min, auto-approved)
  - 2024-01-10 16:00 UTC: Certificate renewal for api.prod.example.com

KNOWN FRAGILE SYSTEMS:
  - payment-processor: circuit breaker triggered 3x last week on Stripe webhooks
    Runbook: https://wiki.internal/runbooks/payment-circuit-breaker

THINGS TO WATCH:
  - Traffic spike expected Monday 10am EST (marketing campaign launch)

ESCALATION CONTACTS:
  - DB issues: Dave Kim (Slack: @dave, phone on PD)
  - Payment: Sarah Lopez (Slack: @sarah)
```

### Burnout Prevention

| Practice                  | Implementation                                                       |
| ------------------------- | -------------------------------------------------------------------- |
| Maximum pages per night   | Alert when on-call receives >3 pages/night; review alert quality     |
| Minimum rotation size     | Never fewer than 3 engineers; 4-5 is healthy                         |
| Compensation              | Explicit on-call stipend or comp time policy; document it            |
| Alert hygiene sprints     | Quarterly rotation to reduce false alarms; track "actionable page %" |
| Business-hours escalation | SEV3/SEV4 alerts queue to next business day unless escalated         |
| Guaranteed sleep window   | No pages without override between 23:00–07:00 local time             |
| Post-incident recovery    | After SEV1: 24h before next on-call shift                            |

---

## 3. Severity Levels

### SEV Definitions

| Level | Name     | Definition                                                         | Response SLA                              | Who Gets Paged                                  |
| ----- | -------- | ------------------------------------------------------------------ | ----------------------------------------- | ----------------------------------------------- |
| SEV1  | Critical | Complete service outage or data loss; >25% users affected          | Acknowledge: 5 min; Mitigate: 60 min      | Primary + Secondary + Engineering Lead + VP Eng |
| SEV2  | Major    | Significant degradation; core feature broken; <25% users affected  | Acknowledge: 15 min; Mitigate: 2h         | Primary + Secondary + Team Lead                 |
| SEV3  | Minor    | Non-critical feature broken; workaround exists; <5% users affected | Acknowledge: 30 min; Next business day OK | Primary only                                    |
| SEV4  | Low      | Cosmetic issue, performance slightly degraded, no user impact      | Business hours                            | Primary (queued)                                |

### Escalation Matrix

```
ESCALATION MATRIX
=================

          SEV1           SEV2           SEV3           SEV4
          ─────          ─────          ─────          ─────
 0-5m     IC + SME       IC             Primary        Queue
 5-15m    Eng Lead       Team Lead      —              —
 15-30m   VP Eng         —              —              —
 30-60m   CTO / CEO      VP Eng         Eng Lead       —
 60m+     Board comms?   —              —              —

IC  = Incident Commander (on-call primary)
SME = Subject Matter Expert for affected system
```

### Severity Decision Flowchart

```
Is there complete service outage?
  YES ──→ SEV1
  NO  ──→ Is a core user flow broken (login, checkout, data access)?
            YES ──→ Are >25% of users affected?
                      YES ──→ SEV1
                      NO  ──→ SEV2
            NO  ──→ Is the feature degraded with no workaround?
                      YES ──→ SEV3
                      NO  ──→ SEV4
```

---

## 4. The First 5 Minutes of an Incident

The first 5 minutes determine how quickly you recover. A calm, systematic approach beats frantic action.

### Checklist: First 5 Minutes

```
FIRST 5 MINUTES PROTOCOL
=========================

STEP 1 — ACKNOWLEDGE (0:00–1:00)
  [ ] Acknowledge the alert in PagerDuty / OpsGenie
  [ ] Post in #incidents: "ACKed [ALERT-NAME], investigating"

STEP 2 — CONFIRM (1:00–2:00)
  [ ] Is this a real incident or false alarm?
      → Check dashboard: is the metric actually bad?
      → Check status page: is there an existing known issue?
      → Query: is the alerting system itself healthy?
  [ ] If false alarm → suppress, file ticket for alert fix, done

STEP 3 — SCOPE (2:00–3:00)
  [ ] What is broken? (service, endpoint, region, tier)
  [ ] Who is affected? (% users, internal only, external)
  [ ] Is it getting worse, stable, or improving?
  [ ] Assign SEV based on scope

STEP 4 — DECLARE (3:00–4:00)
  [ ] Open incident channel: #inc-YYYYMMDD-short-description
  [ ] Post initial message (use template below)
  [ ] Page additional people if SEV1/SEV2

STEP 5 — STABILIZE (4:00–5:00)
  [ ] Stop active change: if a recent deploy, prepare rollback
  [ ] Do NOT make changes yet — observe first
  [ ] Start the incident timeline doc
```

### Initial Incident Message Template

```
[SEV2 INCIDENT DECLARED] Checkout latency elevated

Status:     INVESTIGATING
IC:         @alice
Started:    2024-01-08 14:32 UTC
Affected:   Checkout flow — all regions
Symptoms:   p99 latency 850ms (baseline: 120ms), error rate 2.1% (baseline: 0.1%)
User impact: ~12% of checkout attempts failing

Timeline doc: https://docs.internal/incidents/2024-01-08-checkout-latency
Dashboard:    https://grafana.internal/d/checkout-overview

Next update in 15 minutes.
```

### Incident Commander Role

The IC is the single decision-maker. They do not debug — they direct.

| IC Responsibility            | What It Means                                               |
| ---------------------------- | ----------------------------------------------------------- |
| Declare and own the incident | One person calls the SEV, opens the channel, is accountable |
| Assign roles                 | Designate comms lead, scribe, SMEs                          |
| Drive mitigation             | Ask "what's our next action and ETA?" every 10-15 min       |
| Make go/no-go calls          | Authorize rollbacks, traffic shifts, emergency changes      |
| Close the incident           | Declare resolution, assign postmortem owner                 |

---

## 5. War Rooms / Incident Bridges

### War Room Structure

```
WAR ROOM PARTICIPANTS
======================

  ┌─────────────────────────────────────────────────────┐
  │  INCIDENT COMMANDER (IC)                            │
  │  • Owns the incident end-to-end                     │
  │  • Makes all decisions                              │
  │  • Keeps meeting focused                            │
  └──────────────────┬──────────────────────────────────┘
                     │
         ┌───────────┴───────────┐
         │                       │
  ┌──────▼──────┐         ┌──────▼──────┐
  │ COMMS LEAD  │         │   SCRIBE    │
  │ External    │         │ Timeline    │
  │ status page │         │ decisions   │
  │ Stakeholder │         │ actions     │
  │ updates     │         │ log         │
  └─────────────┘         └─────────────┘
         │
  ┌──────▼──────────────────────────────────┐
  │  SUBJECT MATTER EXPERTS (SMEs)          │
  │  • Database SME (if DB involved)        │
  │  • Infrastructure SME                   │
  │  • Service owner SME                    │
  │  • Security SME (if breach suspected)   │
  └─────────────────────────────────────────┘
```

### Communication Channels

| Channel                     | Purpose                                   | Audience                         |
| --------------------------- | ----------------------------------------- | -------------------------------- |
| `#inc-YYYYMMDD-description` | Working channel: all technical discussion | Responders only                  |
| `#incidents`                | Broadcast channel: high-level updates     | All engineers                    |
| `#customer-success`         | Customer impact updates                   | CS team, support                 |
| Status page                 | Public-facing updates                     | Customers                        |
| Email                       | Executive and customer comms for SEV1     | Leadership, enterprise customers |

### War Room Cadence

```
SEV1 WAR ROOM RHYTHM
====================

 T+0m    IC declares, opens bridge, assigns roles
 T+5m    Scribe documents: who is present, what we know
 T+10m   First SME hypothesis: "What changed? What's different?"
 T+15m   Mitigation decision: rollback? scale? flag? IC authorizes
 T+20m   Comms lead posts first external update (if user-facing)
 T+30m   Status check: is mitigation working? metrics improving?
 T+45m   Executive update from comms lead
 T+60m   Resolution OR escalate / bring in additional SMEs
```

### Scribe Log Format

```
INCIDENT SCRIBE LOG — INC-2024-0108-checkout
=============================================

14:32 UTC  Alert fired: checkout_p99_latency > 500ms for 5 min
14:33 UTC  Alice ACKed. Declared SEV2.
14:35 UTC  War room opened. Alice (IC), Bob (Scribe), Carol (Comms), Dave (DB SME)
14:38 UTC  Confirmed: checkout service returning 503s, DB CPU at 94%
14:40 UTC  Hypothesis: deploy v2.4.1 (14:20 UTC) added N+1 query in checkout flow
14:42 UTC  Decision: rollback v2.4.1 — IC authorized
14:45 UTC  Rollback initiated by Dave. ETA: 5 minutes.
14:51 UTC  Rollback complete. DB CPU dropping: 94% → 62% → 41%
14:54 UTC  p99 latency: 850ms → 210ms → 130ms. Error rate: 2.1% → 0.2%
15:00 UTC  Metrics normalized. IC declared mitigation complete.
15:05 UTC  Monitoring 30 min before full resolution.
15:35 UTC  No regression. IC declared incident RESOLVED.
15:36 UTC  Action: postmortem scheduled 2024-01-09 10:00 UTC. Owner: Alice.
```

---

## 6. Runbooks

### Runbook Structure

A runbook must answer: "What is happening, how do I confirm it, and what do I do about it?"

```
RUNBOOK TEMPLATE
================

# [SERVICE] — [PROBLEM TITLE]

## Overview
Brief description of the problem and its business impact.

## Symptoms
- Alert name and threshold
- Observable symptoms (metrics, logs, user reports)

## Prerequisites
- Tools needed (kubectl, psql, aws cli)
- Access required (production DB access, AWS console)
- Links to dashboards

## Diagnosis Steps
Step-by-step commands to confirm the problem and determine root cause.
Include expected output.

## Mitigation Steps
Ordered actions from least to most disruptive.
Each step: command + expected result + rollback if it makes things worse.

## Resolution
How to confirm the issue is fully resolved.

## Post-Resolution
- Metrics to monitor for 30 minutes
- Ticket to file
- Postmortem trigger conditions

## Escalation
Who to call if runbook doesn't resolve the issue.

## Related Runbooks
Links to related runbooks.
```

### Runbook: High CPU on Application Server

````markdown
# Application Server — High CPU (>85% for 10 min)

## Symptoms

- Alert: app_cpu_utilization > 85% for 10 min
- Degraded response times, potential 503s

## Diagnosis

```bash
# 1. Which instances are affected?
aws cloudwatch get-metric-statistics \
  --namespace AWS/EC2 \
  --metric-name CPUUtilization \
  --dimensions Name=AutoScalingGroupName,Value=app-prod-asg \
  --start-time "$(date -u -d '30 minutes ago' +%Y-%m-%dT%H:%M:%S)" \
  --end-time "$(date -u +%Y-%m-%dT%H:%M:%S)" \
  --period 60 --statistics Average

# 2. What process is consuming CPU?
ssh app-prod-01
top -bn1 | head -20

# 3. Is there a traffic spike?
# Check: Grafana -> Application -> RPS dashboard

# 4. Recent deploys?
kubectl rollout history deployment/app-prod
```

## Mitigation (in order of preference)

### Option A — Scale out (preferred, least risk)

```bash
aws autoscaling set-desired-capacity \
  --auto-scaling-group-name app-prod-asg \
  --desired-capacity 12 # was 8; add 4 instances
# Verify: wait 3 min, check CPU per instance
# Rollback: set desired-capacity back to 8
```

### Option B — Rollback recent deploy

```bash
kubectl rollout undo deployment/app-prod
kubectl rollout status deployment/app-prod
# Verify: check CPU drops within 5 min after rollout
```

### Option C — Kill runaway process (last resort)

```bash
ssh app-prod-01
ps aux | sort -k3 -r | head -5
kill -15 <PID> # SIGTERM first
# If no response after 30s: kill -9 <PID>
```

## Resolution Criteria

- CPU < 60% across all instances for 10 continuous minutes
- Error rate < 0.1%
- p99 latency < 200ms

## Escalation

App team lead: @dave-k (Slack), +1-555-0102 (PD)
````

### Runbook: Disk Full

````markdown
# Host — Disk Full (>90% utilization)

## Diagnosis

```bash
# Which partition?
df -h

# What's consuming space?
du -sh /var/log/* | sort -rh | head -20
du -sh /tmp/* | sort -rh | head -10

# Application logs specifically:
du -sh /var/log/app/* | sort -rh | head -10

# Docker if applicable:
docker system df
docker system prune --dry-run
```

## Mitigation

### Step 1 — Rotate/compress logs (safe)

```bash
logrotate -f /etc/logrotate.conf
find /var/log -name "*.log" -mtime +7 -exec gzip {} \;
```

### Step 2 — Clear temp files (safe)

```bash
find /tmp -mtime +1 -delete
find /var/tmp -mtime +7 -delete
```

### Step 3 — Docker cleanup (verify no active containers first)

```bash
docker images -f "dangling=true" -q | xargs -r docker rmi
docker volume prune -f
```

### Step 4 — Expand volume (if AWS EBS)

```bash
# Increase EBS volume size (no downtime on modern kernels)
aws ec2 modify-volume --volume-id vol-XXXXXXXX --size 100 # was 50GB

# After resize, grow filesystem:
sudo growpart /dev/xvda 1
sudo resize2fs /dev/xvda1 # ext4
# OR: sudo xfs_growfs /   # xfs
```

## Resolution Criteria

- Disk utilization < 70%
- Application writing logs without errors
````

### Runbook: OOM (Out of Memory)

````markdown
# Application — OOM Kills / Memory Exhaustion

## Symptoms

- Alert: container_memory_usage_bytes > 90% of limit
- Kubernetes: OOMKilled in pod status
- Application: 502/503 errors during restart

## Diagnosis

```bash
# Kubernetes OOM check:
kubectl get pods -n production | grep -v Running
kubectl describe pod <pod-name> -n production | grep -A5 "Last State"
# Look for: Reason: OOMKilled

# Memory usage per pod:
kubectl top pods -n production --sort-by=memory | head -20

# Memory leak indicators (steady growth over time):
# Check: Grafana -> Memory usage per pod -> last 24h trend
```

## Mitigation

### Immediate: Restart affected pods

```bash
kubectl rollout restart deployment/app-prod -n production
```

### Short-term: Increase memory limit

```bash
kubectl patch deployment app-prod -n production \
  --patch '{"spec":{"template":{"spec":{"containers":[{"name":"app","resources":{"limits":{"memory":"2Gi"},"requests":{"memory":"1Gi"}}}]}}}}'
```

### If memory leak suspected: rollback

```bash
kubectl rollout undo deployment/app-prod -n production
```

## Escalation

- If steady growth pattern: file bug, assign to service owner
- If all pods affected simultaneously: likely traffic-related, scale out first
````

### Runbook: Connection Pool Exhaustion

````markdown
# Database — Connection Pool Exhaustion

## Symptoms

- Alert: db_connections_used / db_connections_max > 90%
- Application errors: "too many connections", "connection timeout"
- Logs: FATAL: remaining connection slots are reserved for non-replication superuser connections

## Diagnosis

```sql
-- PostgreSQL: check current connections (via psql -h db-prod.internal -U admin)
SELECT count(*), state, wait_event_type, wait_event
FROM pg_stat_activity
GROUP BY state, wait_event_type, wait_event
ORDER BY count DESC;

-- Which application is holding connections?
SELECT application_name, count(*), state
FROM pg_stat_activity
WHERE state != 'idle'
GROUP BY application_name, state
ORDER BY count DESC;

-- Long-running queries (potential locks):
SELECT pid, now() - pg_stat_activity.query_start AS duration, query, state
FROM pg_stat_activity
WHERE (now() - pg_stat_activity.query_start) > interval '5 minutes'
ORDER BY duration DESC;
```

## Mitigation

### Step 1 — Kill idle connections (safe)

```sql
SELECT pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE state = 'idle'
  AND query_start < now() - interval '10 minutes'
  AND pid != pg_backend_pid();
```

### Step 2 — Kill long-running blocking queries

```sql
-- Identify blocking query PID from above, then:
SELECT pg_terminate_backend(<PID>);
```

### Step 3 — Reduce pool size at application level

- If using PgBouncer, reduce `pool_size` temporarily
- If direct connections, reduce app replicas

### Step 4 — Increase max_connections (requires DB restart — last resort)

- Document in change ticket, get IC approval

## Resolution Criteria

- Connection count < 80% of max_connections
- Application error rate < 0.1%
- No connection timeout errors in logs
````

### Runbook: Certificate Expiry

````markdown
# TLS Certificate Expiring / Expired

## Detection (proactive — before expiry)

```bash
# Check cert expiry:
echo | openssl s_client -servername api.example.com \
  -connect api.example.com:443 2>/dev/null | \
  openssl x509 -noout -dates

# Or via AWS ACM:
aws acm list-certificates --query 'CertificateSummaryList[*].[DomainName,Status]'
aws acm describe-certificate --certificate-arn arn:aws:acm:... | jq '.Certificate.NotAfter'
```

## Mitigation

### AWS ACM (auto-renew managed certs — usually automatic)

```bash
# Verify auto-renewal is on:
aws acm describe-certificate --certificate-arn arn:aws:acm:... | \
  jq '.Certificate.RenewalEligibility'

# Trigger manual renewal if needed:
aws acm renew-certificate --certificate-arn arn:aws:acm:...
```

### Let's Encrypt (certbot)

```bash
certbot renew --cert-name api.example.com --dry-run
certbot renew --cert-name api.example.com
systemctl reload nginx
```

### Manual cert replacement

```bash
# 1. Obtain new cert from CA
# 2. Validate certificate contents
openssl x509 -in new.crt -noout -text
# 3. Verify certificate and private key modulus match
openssl x509 -noout -modulus -in new.crt | md5sum
openssl rsa -noout -modulus -in new.key | md5sum
# 4. Deploy to load balancer / web server
# 5. Verify live endpoint
echo | openssl s_client -connect api.example.com:443
```
````

---

## 7. Mitigation Playbooks

### Rollback

```bash
# Kubernetes deployment rollback
kubectl rollout undo deployment/<name> -n <namespace>
kubectl rollout status deployment/<name> -n <namespace>
kubectl rollout history deployment/<name> -n <namespace>  # verify version

# Rollback to specific revision
kubectl rollout undo deployment/<name> --to-revision=3 -n <namespace>

# Verify rollback successful:
kubectl get pods -n <namespace> -w  # watch pods restart
kubectl describe deployment/<name> -n <namespace> | grep Image
```

### Feature Flag Disable

```bash
# LaunchDarkly CLI
ld-cli feature-flags update \
  --flag-key checkout-v2 \
  --project production \
  --environment production \
  --patch '[{"op":"replace","path":"/on","value":false}]'

# Verify
ld-cli feature-flags get --flag-key checkout-v2 --project production

# Internal flag service (example)
curl -X PATCH https://flags.internal/api/flags/checkout-v2 \
  -H "Authorization: Bearer $FLAG_API_TOKEN" \
  -d '{"enabled": false}'
```

### Traffic Shifting

```bash
# AWS ALB: shift traffic between target groups
aws elbv2 modify-rule \
  --rule-arn arn:aws:elasticloadbalancing:... \
  --actions '[
    {"Type":"forward","ForwardConfig":{"TargetGroups":[
      {"TargetGroupArn":"arn:aws:...v1...","Weight":100},
      {"TargetGroupArn":"arn:aws:...v2...","Weight":0}
    ]}}
  ]'

# Kubernetes: canary rollback (adjust weights)
kubectl patch virtualservice checkout -n production --patch '{
  "spec": {
    "http": [{
      "route": [
        {"destination": {"host": "checkout", "subset": "v1"}, "weight": 100},
        {"destination": {"host": "checkout", "subset": "v2"}, "weight": 0}
      ]
    }]
  }
}'
```

### Scale-Up

```bash
# Kubernetes: manual scale
kubectl scale deployment app-prod --replicas=20 -n production

# AWS Auto Scaling: force immediate scale
aws autoscaling set-desired-capacity \
  --auto-scaling-group-name app-prod-asg \
  --desired-capacity 20

# AWS ECS: update service
aws ecs update-service \
  --cluster prod \
  --service app-prod \
  --desired-count 20
```

### Circuit Breaker Activation

```bash
# Istio: inject fault to stop traffic to unhealthy service
kubectl apply -f - <<EOF
apiVersion: networking.istio.io/v1alpha3
kind: DestinationRule
metadata:
  name: payment-circuit-breaker
  namespace: production
spec:
  host: payment-service
  trafficPolicy:
    outlierDetection:
      consecutive5xxErrors: 5
      interval: 10s
      baseEjectionTime: 30s
      maxEjectionPercent: 100
EOF
```

---

## 8. Communication During Incidents

### Status Page Update Templates

```
STATUS PAGE — INVESTIGATING (post within 15 min of SEV1 declaration)
====================================================================
Title: Elevated Error Rates — Checkout Service
Status: Investigating

We are investigating reports of elevated error rates affecting the checkout
service. Some users may experience failures when attempting to complete a
purchase. Our team is actively working to identify and resolve the issue.

Last updated: 2024-01-08 14:45 UTC | Next update: 2024-01-08 15:15 UTC
```

```
STATUS PAGE — IDENTIFIED
========================
Title: Elevated Error Rates — Checkout Service
Status: Identified

We have identified the root cause of elevated error rates in the checkout
service. The issue is related to a recent deployment that introduced a
database query regression. We are in the process of rolling back this
change.

Affected: Checkout, Payment Processing
Impact: ~12% of checkout attempts returning errors

Last updated: 2024-01-08 14:58 UTC | Next update: 2024-01-08 15:20 UTC
```

```
STATUS PAGE — RESOLVED
======================
Title: Elevated Error Rates — Checkout Service
Status: Resolved

The issue affecting the checkout service has been resolved. We rolled back
the v2.4.1 deployment at 14:51 UTC and confirmed service restoration at
15:35 UTC. Error rates have returned to baseline (<0.1%) and all checkout
flows are operating normally.

We will publish a postmortem within 48 hours.

Duration: 14:32 UTC – 15:35 UTC (63 minutes)
```

### Internal Stakeholder Update Template

```
INCIDENT UPDATE — SEV2 — [T+30 min]
=====================================
TO: #engineering-leads, #customer-success
FROM: Carol (Comms Lead)

INCIDENT: INC-2024-0108-checkout-latency
DURATION: 63 minutes (14:32–15:35 UTC)
STATUS: RESOLVED

IMPACT:
- ~12% of checkout attempts failed during incident window
- Estimated affected transactions: ~840 (based on normal traffic)
- No data loss; failed transactions must be retried by users

ROOT CAUSE (preliminary):
- Deploy v2.4.1 introduced N+1 query in checkout service
- DB CPU spiked to 94%, causing connection timeouts

RESOLUTION:
- Rolled back to v2.4.0 at 14:51 UTC
- Service normalized at 15:00 UTC

NEXT STEPS:
- Postmortem: 2024-01-09 10:00 UTC (Alice leading)
- Immediate: v2.4.1 reverted to staging for query fix
- Customer comms: CS team reaching out to affected enterprise accounts

INCIDENT TIMELINE: https://docs.internal/incidents/2024-01-08-checkout
```

### Customer Communication (Enterprise)

```
Subject: Incident Report — Checkout Service Disruption (2024-01-08)

Dear [Customer Name],

We are writing to inform you of a service disruption that affected our
checkout service on January 8, 2024, between 14:32 and 15:35 UTC (63 minutes).

WHAT HAPPENED
A software deployment introduced a performance regression in our checkout
database layer, resulting in elevated error rates. Approximately 12% of
checkout requests during this window returned errors.

IMPACT TO YOUR ACCOUNT
Our records indicate [X] failed transactions from your account during
this period. These transactions were not charged and will need to be
retried.

WHAT WE DID
Our on-call team identified and mitigated the issue within 63 minutes
by rolling back the software change. We are conducting a full postmortem
to prevent recurrence.

WHAT WE ARE DOING
- Query optimization review before re-deployment of v2.4.1
- Improved canary deployment process to catch performance regressions
- Enhanced database monitoring for query performance

We sincerely apologize for the disruption. If you have any questions
or concerns, please contact your account manager or our support team.

Regards,
[Engineering Operations Team]
```

---

## 9. Blameless Postmortems

### The Blameless Principle

Blameless postmortems assume that engineers acted with the best intentions given the information available at the time. The goal is system improvement, not individual blame. When people fear blame, they hide problems — which makes systems less safe.

### Postmortem Structure

```
POSTMORTEM TEMPLATE
===================

# Postmortem: [Short Title]
Date: YYYY-MM-DD
Author: [Name]
Severity: SEV[N]
Status: Draft / In Review / Final

## Summary
2-3 sentence executive summary: what happened, duration, impact.

## Impact
- Duration: [X minutes]
- Users affected: [N or %]
- Transactions failed: [N]
- SLO impact: [X% of error budget consumed]
- Revenue impact (if known): [$N]

## Timeline (UTC)
| Time  | Event |
|-------|-------|
| 14:20 | v2.4.1 deployed to production |
| 14:32 | Alert fired: checkout_p99_latency > 500ms |
| 14:33 | Alice acknowledged, declared SEV2 |
| ...   | ... |
| 15:35 | Incident resolved |

## Root Cause
The immediate cause was [X]. This was made possible by [Y] and [Z].

## Contributing Factors
(NOT "who did it" — "what systemic conditions allowed this")
1. No automated query performance testing in CI pipeline
2. Canary deployment did not route sufficient traffic to detect DB load
3. DB performance alerts had 10-minute window (too slow for detection)

## 5-Whys Analysis
Why did the checkout service degrade?
  → DB CPU hit 94% causing connection timeouts
Why did DB CPU spike?
  → v2.4.1 introduced N+1 query in checkout flow
Why did N+1 query reach production?
  → No query performance testing in CI; PR review missed it
Why is there no query performance testing?
  → Not in team standards; was a known gap but not prioritized
Why was it not prioritized?
  → No incident previously triggered it; risk not visible to team

## Action Items
| Item | Owner | Priority | Due Date |
|------|-------|----------|----------|
| Add query explain-plan check to CI pipeline | Dave K | P1 | 2024-01-22 |
| Reduce canary traffic window from 1h to 15m with DB monitoring | Bob P | P1 | 2024-01-15 |
| Add DB query p99 latency alert with 2-min window | Carol L | P2 | 2024-01-19 |
| Document checkout query patterns in architecture wiki | Dave K | P3 | 2024-02-01 |

## What Went Well
- IC declared incident within 60 seconds of alert
- Rollback was completed in 6 minutes (excellent)
- Clear communication to stakeholders throughout
- Runbook for DB CPU existed and was used effectively

## Lessons Learned
- Canary deployments need DB-layer observability, not just HTTP success rates
- N+1 queries are a deployment risk that needs CI gates

## Appendix
- Incident channel log: [link]
- Dashboard snapshots: [link]
- Relevant code change: [link to PR]
```

### 5-Whys Technique

```
5-WHYS FORMAT
=============

Start: "The incident occurred because..."

Why 1: Why did users see checkout errors?
Answer: Because the checkout service was returning 503s

Why 2: Why was it returning 503s?
Answer: Because DB connections were exhausted

Why 3: Why were DB connections exhausted?
Answer: Because query count per request increased ~50x

Why 4: Why did query count increase?
Answer: Because v2.4.1 introduced an N+1 query loading cart items

Why 5: Why did this reach production?
Answer: Because our CI has no query performance regression tests

ROOT CAUSE: Lack of query performance testing in CI pipeline

Note: 5-whys often branches. Follow all significant branches.
Stop when you reach something actionable (a system or process to change).
Do not stop at a person's name.
```

### Postmortem Sharing Culture

| Practice                   | How                                                                 |
| -------------------------- | ------------------------------------------------------------------- |
| Regular postmortem reviews | Monthly "incident review" meeting open to all engineers             |
| Postmortem archive         | All postmortems in searchable wiki (not private docs)               |
| Action item tracking       | All action items in Jira with DRI (Directly Responsible Individual) |
| 30-day check-in            | Review action item completion 30 days post-incident                 |
| Cross-team sharing         | High-value postmortems shared in eng-all Slack channel              |

---

## 10. Incident Metrics

### Core Metrics Definitions

| Metric                            | Formula                                         | Target          | Notes                           |
| --------------------------------- | ----------------------------------------------- | --------------- | ------------------------------- |
| MTTD (Mean Time to Detect)        | Avg time from incident start to alert fire      | < 5 min         | Measures monitoring quality     |
| MTTA (Mean Time to Acknowledge)   | Avg time from alert to first human response     | < 5 min (SEV1)  | Measures on-call responsiveness |
| MTTR (Mean Time to Resolve)       | Avg time from detection to resolution           | < 60 min (SEV1) | Primary SRE KPI                 |
| MTBF (Mean Time Between Failures) | Total uptime / number of incidents              | Maximize        | Service reliability             |
| MTTM (Mean Time to Mitigate)      | Avg time from detection to blast radius reduced | < 30 min (SEV1) | Mitigation vs. root cause fix   |

### Operational Health Dashboard

```
MONTHLY INCIDENT METRICS DASHBOARD
====================================

Incident Volume:
  Total incidents:        23
  SEV1:                    2
  SEV2:                    7
  SEV3:                   14

Detection (MTTD):
  Average:               3m 42s  ✓ (target: <5m)
  Worst case:           18m 00s  ✗ (investigate alert gap)

Response (MTTA):
  SEV1 average:          2m 10s  ✓
  SEV2 average:          8m 45s  ✓

Resolution (MTTR):
  SEV1 average:         47m 30s  ✓ (target: <60m)
  SEV2 average:         2h 15m   ✓ (target: <4h)

Alert Quality:
  Total pages:          187
  Actionable pages:     142 (76%)  ⚠ (target: >85%)
  False positive rate:   24%       ✗ ACTION NEEDED

On-Call Load:
  Pages per shift (avg): 4.2       ✓ (target: <8)
  Night pages (23-07):   0.8/night ✓
  Escalations:            3

Postmortem Completion:
  Required:               9 (SEV1+SEV2)
  Completed on time:      8 (89%)
  Action items created:  31
  Action items closed:   18 (58%)  ⚠ track to completion
```

### SLO Error Budget Impact

```
ERROR BUDGET TRACKING
=====================

Service: checkout-api
SLO: 99.9% availability (monthly)
Error budget: 43.8 min/month

January:
  INC-0108 (SEV2):  63 min  ← EXCEEDS monthly budget
  INC-0115 (SEV3):   8 min
  INC-0122 (SEV3):   3 min

Total consumed: 74 min (169% of budget)
Budget status:  EXHAUSTED — freeze non-critical deploys
Action: SEV1 response: all feature deploys require SRE approval
```

---

## 11. Tools of the Trade

### Alert and On-Call Management

| Tool                       | Strengths                                                         | Best For                                 |
| -------------------------- | ----------------------------------------------------------------- | ---------------------------------------- |
| PagerDuty                  | Mature routing, escalation policies, rich integrations, analytics | Most production environments             |
| OpsGenie                   | Strong Jira integration, lower cost, good mobile app              | Teams on Atlassian stack                 |
| VictorOps (Splunk On-Call) | Good for Splunk users, timeline view                              | Splunk-heavy environments                |
| Rootly                     | Modern UX, Slack-native incident management                       | Teams wanting Slack-first workflow       |
| FireHydrant                | Full incident lifecycle, retrospective tooling                    | Teams wanting postmortem tooling bundled |

### Status Pages

| Tool                 | Strengths                                                     |
| -------------------- | ------------------------------------------------------------- |
| Atlassian Statuspage | Industry standard, Jira/PD integration, subscriber management |
| Instatus             | Modern, affordable, good API                                  |
| Cachet               | Open-source, self-hosted                                      |
| Betteruptime         | Combined monitoring + status page                             |

### Incident Response in Slack

```
# Slack bot commands (example: Rootly / Incident.io)

/incident declare
/incident update "Rollback complete, monitoring metrics"
/incident severity sev2
/incident assign-ic @alice
/incident resolve

# Auto-creates: incident channel, timeline doc, Jira ticket
# Auto-posts: status page updates, stakeholder notifications
```

### PagerDuty Configuration Example

```yaml
# Escalation policy (Terraform)
resource "pagerduty_escalation_policy" "platform_sev1" {
name      = "Platform SEV1"
num_loops = 2

rule {
escalation_delay_in_minutes = 5
target {
type = "schedule_reference"
id   = pagerduty_schedule.primary.id
}
}

rule {
escalation_delay_in_minutes = 5
target {
type = "schedule_reference"
id   = pagerduty_schedule.secondary.id
}
}

rule {
escalation_delay_in_minutes = 10
target {
type = "user_reference"
id   = pagerduty_user.engineering_lead.id
}
}
}
```

### Alert Routing Logic

```
PAGERDUTY ROUTING
=================

Alert fires in Prometheus / CloudWatch / Datadog
          │
          ▼
    PagerDuty Event Rules
          │
     ┌────┴────────────┬──────────────────┐
     │                 │                  │
  severity=critical  severity=warning   severity=info
     │                 │                  │
  SEV1/SEV2 policy  SEV3 policy        Log only
  (page immediately) (business hours)   (no page)
```

---

## 12. Real-World Incident Walkthrough: Cascading Failure

### Scenario Setup

```
SYSTEM TOPOLOGY
===============

  [Users] → [CDN] → [ALB] → [API Gateway] → [Checkout Service]
                                                     │
                                          ┌──────────┴──────────┐
                                          │                      │
                                   [Inventory DB]         [Payment Service]
                                   (PostgreSQL RDS)              │
                                                         [Stripe API]
```

### The Cascade: Timeline

```
2024-01-08 14:00 UTC — Root Cause: Stripe webhook endpoint slow
  ├── Stripe sends webhooks for payment confirmation
  ├── Checkout service webhook handler not async
  └── Each webhook holds a DB connection for 45 seconds

14:15 UTC — Connection Pool Pressure Builds
  ├── Normal traffic + slow webhooks = connections growing
  ├── DB connections: 65/100 (normal is 40)
  └── No alert yet (threshold: 90%)

14:25 UTC — v2.4.1 Deployed (unfortunate timing)
  ├── New feature: cart item eager loading
  ├── Adds 12 queries per checkout request (was 3)
  └── DB connections: 85/100 — alert fires but is snoozed by deploying engineer

14:32 UTC — CRITICAL THRESHOLD
  ├── DB connections: 100/100 — EXHAUSTED
  ├── New checkout requests: can't get connection → 503
  ├── Alert: checkout_error_rate > 1% fires → PagerDuty pages Alice
  └── Alert: db_connections_used > 90% fires → ALSO pages Alice

14:33 UTC — Alice Acknowledges, Declares SEV2
  ├── Sees TWO alerts: error rate AND db connections
  ├── Initial hypothesis: "deploy v2.4.1 caused this"
  └── Opens #inc-20240108-checkout-cascade

14:38 UTC — War Room Assembles
  ├── IC: Alice | Scribe: Bob | Comms: Carol | DB SME: Dave | Payments SME: Sarah
  ├── Dave checks DB: "100/100 connections, lots of idle-in-transaction"
  └── Sarah: "I see webhook processing threads backed up"

14:42 UTC — TWO Hypotheses
  ├── Hypothesis A: v2.4.1 N+1 queries (Alice)
  └── Hypothesis B: Stripe webhook thread leak (Sarah)

  IC DECISION: "Both could be contributing. Rollback v2.4.1 first
               (reversible, faster). Sarah investigate webhooks in parallel."

14:45 UTC — Rollback v2.4.1 Initiated
  ├── Dave executes: kubectl rollout undo deployment/checkout-prod
  └── ETA: 4 minutes

14:49 UTC — Partial Recovery
  ├── DB connections: 100 → 78 (rollback helped but not resolved)
  ├── Error rate: 12% → 6% (improved, not resolved)
  └── Sarah: "Found it — webhook handler is SYNCHRONOUS, holding connections"

14:52 UTC — Root Cause Confirmed: Webhook Thread Exhaustion
  ├── Decision: disable webhook processing temporarily
  └── Feature flag: webhooks_sync_processing → OFF (async queue instead)

14:55 UTC — Recovery
  ├── DB connections: 78 → 45 → 32
  ├── Error rate: 6% → 1% → 0.1%
  └── p99 latency: 850ms → 220ms → 140ms

15:00 UTC — Mitigation Complete
15:35 UTC — Monitoring clear, incident RESOLVED

TOTAL DURATION: 63 minutes
ROOT CAUSE: Synchronous Stripe webhook handler (pre-existing) + v2.4.1
            query regression (timing) created cascading connection exhaustion
```

### Postmortem: Key Findings

```
CONTRIBUTING FACTORS (cascading failure analysis)
==================================================

Factor 1: Synchronous webhook handler (pre-existing technical debt)
  Risk was known: TODO comment in code since 2023-09
  Impact: Held DB connections during Stripe processing (~45s each)

Factor 2: High webhook volume on deployment day
  Stripe ran bulk webhook replay (not communicated)
  Amplified Factor 1 to near-limit levels before deploy

Factor 3: Deploy at 90% DB connection threshold
  Engineer snoozed DB alert during deploy ("probably the deploy")
  Policy: never deploy when connection alert is active

Factor 4: No circuit breaker on webhook endpoint
  If webhook processor fell behind, no backpressure to Stripe

Factor 5: DB connection alert threshold too high (90%)
  Should be 75% to provide reaction time

ACTION ITEMS:
  P0: Make webhook handler async (queued) — 1 week sprint
  P1: Add circuit breaker to webhook endpoint
  P1: Lower DB connection alert to 75%
  P2: Policy: no deployments when any DB alert is active
  P3: Add Stripe webhook volume to anomaly detection
```

### Lessons for Interviews

When asked about a cascading failure, demonstrate:

1. **Signals not causes**: "We had two alerts fire simultaneously — that told me we might have a compounding problem, not a single root cause"
2. **Parallel investigation**: "We split into two teams: one on the deploy, one on the DB connection pattern"
3. **Reversible first**: "We chose to rollback the deploy first because it was reversible in 4 minutes; the webhook fix would take longer"
4. **Systemic thinking**: "The real lesson wasn't the deploy — it was that synchronous webhook processing was a known risk we hadn't addressed"
5. **Blameless framing**: "The engineer who snoozed the alert made a reasonable judgment call with incomplete information; we fixed the process so the alert would be clearer"

---

## Quick Reference: Interview Cheat Sheet

### Common Interview Questions and Key Points

| Question                                      | Key Points to Hit                                                                                          |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| "Walk me through an incident you handled"     | Use: detection→triage→mitigation→resolution→postmortem structure                                           |
| "How do you design an on-call rotation?"      | Cover: rotation size, primary/secondary, handoff ritual, burnout prevention, alert quality                 |
| "What makes a good runbook?"                  | Diagnosis steps with commands, ordered mitigation (least→most disruptive), resolution criteria, escalation |
| "How do you run a postmortem?"                | Blameless, timeline reconstruction, 5-whys to systemic causes, action items with owners/dates              |
| "What's your MTTR and how do you improve it?" | MTTD + MTTA + mitigation speed; improve each independently                                                 |
| "How do you prevent alert fatigue?"           | Alert quality sprints, track actionable%, escalate false positive alerts as bugs                           |
| "What do you do in the first 5 minutes?"      | Acknowledge→confirm→scope→declare→stabilize (don't make changes immediately)                               |

### On-Call Health Check

```
HEALTHY ON-CALL SIGNS:
  ✓ Pages are actionable >85% of the time
  ✓ Average <5 pages per on-call shift
  ✓ MTTD < 5 minutes for SEV1
  ✓ MTTR < 60 minutes for SEV1
  ✓ Postmortems completed within 48h
  ✓ Action items closed within 30 days
  ✓ Rotation has ≥ 4 engineers

UNHEALTHY SIGNS (red flags):
  ✗ Engineers dreading on-call
  ✗ Frequent alert snoozing
  ✗ Postmortems focus on individual blame
  ✗ Same incidents recurring without action items
  ✗ On-call compensation not defined
  ✗ No runbooks for top 5 alert types
```
