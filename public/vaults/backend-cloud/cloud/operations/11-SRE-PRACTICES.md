# SRE Practices: SLOs, Error Budgets, Toil Reduction, Production Readiness

> Operations perspective: how Site Reliability Engineering translates reliability intentions into measurable, actionable systems.

---

## 1. SRE vs DevOps vs Platform Engineering

### Philosophy Differences

```
                     PHILOSOPHY SPECTRUM
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  DevOps             SRE                  Platform Eng.      │
│  ─────────          ───                  ──────────────     │
│  Cultural           Prescriptive         Product-driven     │
│  movement           methodology          approach           │
│                                                             │
│  "Dev and Ops       "SWE skills          "Build internal     │
│  collaborate"       applied to ops"      developer platforms"│
│                                                             │
│  Outcome:           Outcome:             Outcome:            │
│  Better             Reliability          Developer           │
│  velocity           via SLOs             self-service        │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Google's SRE Book Principles (7 Core Tenets)

1. **Embrace risk** — 100% reliability is wrong; find the right reliability level
2. **SLOs are everything** — SLOs define the work, not the org chart
3. **Eliminate toil** — No more than 50% ops work; rest is project/engineering
4. **Monitor deliberately** — Symptom-based alerting, not cause-based
5. **Automate carefully** — Automation has a cost; safe automation first
6. **Release engineering** — Reliable, reproducible builds and deployments
7. **Simplicity** — Complexity is the enemy of reliability

### Organizational Models

| Model     | Embedded SRE           | Centralized SRE      | Consulting SRE   |
| --------- | ---------------------- | -------------------- | ---------------- |
| Structure | SREs in product teams  | Separate SRE org     | SREs as advisors |
| Pros      | Deep domain knowledge  | Consistent standards | Scales broadly   |
| Cons      | Inconsistent practices | Org silos            | Shallow impact   |
| Best for  | Large product orgs     | Early SRE practice   | Platform teams   |
| On-call   | Product team rotation  | SRE-only rotation    | Hybrid           |

### SRE vs DevOps: The Key Distinction

```
DevOps asks: "How do we ship faster and more safely?"

SRE asks:    "What is the right level of reliability,
              and are we engineering toward it?"
```

SRE is a **role and methodology**. DevOps is a **philosophy**. Platform Engineering is an **implementation pattern**. They are not mutually exclusive.

---

## 2. Service Level Hierarchy

```html preview title="Service Level Hierarchy"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Service Level Hierarchy</title>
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
      --motion-total: 1680ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Backend Cloud</p>
    <h1>Service Level Hierarchy</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-sre-practices-0-0-title 11-sre-practices-0-0-desc">
        <title id="11-sre-practices-0-0-title">Service Level Hierarchy</title>
        <desc id="11-sre-practices-0-0-desc">Steps diagram for 2. Service Level Hierarchy illustrating relationships across SLA (Service Level Agreement — Legal/Business) Contractual customer commitment with financial penalties (e.g., 99.9% uptime), SLO (Service Le</desc>
        <defs>
          <pattern id="11-sre-practices-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="11-sre-practices-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="11-sre-practices-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="11-sre-practices-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="11-sre-practices-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#11-sre-practices-0-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="2" data-index="2" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: SLA (Service Level Agreeme…">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SLA (Service Level Agreeme…</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Contractual customer commitment</text>
          <text class="dd-txt-muted" x="416" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with financial penalties (e.g., 99…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: SLO (Service Level Objecti…">
          <text class="dd-txt-accent" data-role="number" data-step="2" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="2" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SLO (Service Level Objecti…</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Tighter internal reliability target</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&amp; error budget (e.g., 99.95% avail…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: SLI (Service Level Indicat…">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SLI (Service Level Indicat…</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Quantitative telemetry ratio (e.g.,</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">good HTTP requests / total request…</text>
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
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

### Ownership Matrix

| Layer        | Owner                    | Audience                 | Cadence       |
| ------------ | ------------------------ | ------------------------ | ------------- |
| SLI          | SRE / Observability team | Engineering              | Real-time     |
| SLO          | Product + SRE jointly    | Engineering + leadership | Weekly        |
| SLA          | Legal + Product          | Customers                | Contract term |
| Error Budget | SRE                      | Dev + SRE                | Daily         |

### The Key Rule

**SLO must always be tighter than SLA.** If SLO = SLA, any SLO breach is immediately an SLA violation with financial penalties.

```
Recommended gap:  SLO target >= SLA target + 0.1% to 1%

Example:
  SLA: 99.9% availability
  SLO: 99.95% availability
  Gap: 0.05% = 21.9 minutes/month headroom before SLA breach
```

---

## 3. Defining SLIs

### Four Golden Signals as SLI Candidates

```
┌────────────────────────────────────────────────────────────┐
│              FOUR GOLDEN SIGNALS                            │
│                                                             │
│  LATENCY      TRAFFIC       ERRORS        SATURATION        │
│  ────────     ───────       ──────        ──────────        │
│  p50/p95/     RPS, QPS,     Rate,         CPU, mem,         │
│  p99/p999     bandwidth     ratio,        queue depth,      │
│               user          categories    disk I/O          │
│               sessions                                      │
│                                                             │
│  Most SLIs live here ──────────────────────────────────►   │
└────────────────────────────────────────────────────────────┘
```

### Good vs Bad SLI Design

| Property          | Good SLI                  | Bad SLI           |
| ----------------- | ------------------------- | ----------------- |
| User-centric      | "Requests served < 200ms" | "CPU < 70%"       |
| Measurable        | Prometheus/metric         | Human judgment    |
| Ratio-based       | 0.0 to 1.0                | Absolute counts   |
| Aggregatable      | Sums across instances     | Per-instance only |
| Leading indicator | Latency p99               | Error count       |

### SLI Measurement Methods

**Availability SLI:**

```promql
# Good: ratio of successful requests
sum(rate(http_requests_total{status!~"5.."}[5m]))
/
sum(rate(http_requests_total[5m]))
```

**Latency SLI:**

```promql
# Good: proportion of requests under threshold
sum(rate(http_request_duration_seconds_bucket{le="0.2"}[5m]))
/
sum(rate(http_request_duration_seconds_count[5m]))
```

**Throughput SLI:**

```promql
# Good: successful writes per second (as ratio of target)
sum(rate(writes_total{result="success"}[5m]))
/
scalar(target_write_rate)
```

**Correctness SLI (hardest to measure):**

```
Options:
  1. Canary validation — run shadow requests against known-good oracle
  2. Data consistency checks — probe for expected outputs
  3. Synthetic monitors — scripted user journeys with assertions
  4. Client-side error tracking — JS errors, API response validation
```

### SLI Selection Decision Tree

```
Does it reflect USER EXPERIENCE?
  NO  → Don't use it as SLI (use as diagnostic metric)
  YES ↓
Can it be expressed as a RATIO (good / total)?
  NO  → Convert it: "p99 < threshold" becomes
        (requests where latency < threshold) / total_requests
  YES ↓
Is it MEASURABLE in real time?
  NO  → Use synthetic monitoring or batch checks
  YES → Good SLI candidate
```

---

## 4. Setting SLOs

### Target Selection Process

```
Step 1: Measure current state (baseline)
  ↓
Step 2: Identify user happiness threshold
  (ask: what makes users complain? what do they not notice?)
  ↓
Step 3: Gap analysis
  (current reliability vs user happiness point)
  ↓
Step 4: Set SLO just above current state
  (don't over-promise; leave room for improvement)
  ↓
Step 5: Stakeholder negotiation
  (product wants higher; SRE wants lower; find balance)
  ↓
Step 6: Document and commit
```

### The SLO Document Template

```markdown
## SLO: Payment Service — Transaction Success Rate

**Owner:** Payments SRE + Payments Product
**Version:** 2.1
**Review Date:** Quarterly

### SLI Definition

Ratio of payment transactions completing without server-side
error, measured over rolling 28-day window.

Numerator: payment_transactions_total{result="success"}
Denominator: payment_transactions_total

Exclusions:

- Client-side validation errors (4xx)
- Planned maintenance windows (declared >24h in advance)

### SLO Target

99.95% over 28-day rolling window

### Error Budget

- Monthly budget: 0.05% × 28 days × 24h × 60m = 20.16 minutes
- Budget burn alert thresholds: 2%, 5%, 10%, 50%

### Reporting

- Dashboard: [link]
- Weekly report: SRE Monday standup
- Owner escalation: At 50% budget consumed
```

### Multi-Window Multi-Burn-Rate Alerting

This is the Google SRE recommended alerting strategy (from _The Site Reliability Workbook_):

```
BURN RATE CONCEPT:
  If SLO = 99.9%, error budget = 0.1% over 30 days (720 hours)
  Burn rate 1x = consuming budget at exactly the rate that
                 exhausts it over 30 days (720h)
  Burn rate 14.4x = consumes 2% of 30-day budget in 1 hour
                    (exhausts full budget in 720h / 14.4 = 50 hours)

MULTI-WINDOW ALERT TABLE:
┌────────────────┬──────────────┬──────────────┬───────────┐
│ Severity       │ Burn Rate    │ Short Window │ Long Win  │
├────────────────┼──────────────┼──────────────┼───────────┤
│ Page (SEV1)    │ 14.4x        │ 5m           │ 1h        │
│ Page (SEV2)    │ 6x           │ 30m          │ 6h        │
│ Ticket (SEV3)  │ 3x           │ 6h           │ 3d        │
│ Ticket (SEV4)  │ 1x           │ 3d           │ –         │
└────────────────┴──────────────┴──────────────┴───────────┘

Alert fires when BOTH windows exceed burn rate threshold.
Two windows prevent alert flapping on short spikes.
```

**Prometheus alert example:**

```yaml
groups:
  - name: slo_payment_availability
    rules:
      - alert: PaymentSLOBurnRateHigh
        expr: |
          (
            sum(rate(payment_errors_total[1h]))
            / sum(rate(payment_requests_total[1h]))
          ) > (14.4 * 0.001)
          and
          (
            sum(rate(payment_errors_total[5m]))
            / sum(rate(payment_requests_total[5m]))
          ) > (14.4 * 0.001)
        for: 2m
        labels:
          severity: page
        annotations:
          summary: 'Payment SLO burning at >14.4x rate'
          description: 'Burning >2% of 30-day error budget per hour (~50h to full exhaustion)'
```

Experiment with SLO targets, outage error rates, and incident durations below to see how the **1h + 5m multi-window detector** suppresses brief spikes, fires on genuine budget threats, resets within minutes after recovery, and shifts your **30-day error budget** policy state:

```html preview title="Multi-Window SLO Burn-Rate (1h + 5m) & 30-Day Error Budget Simulator"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #f8fafc; --panel: #ffffff; --panel-alt: #f1f5f9;
    --ink: #0f172a; --muted: #475569; --border: #cbd5e1;
    --accent: var(--docs-accent, #2563eb);
    --good: #059669; --warn: #d97706; --bad: #dc2626;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
      --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
      --good: #3fb950; --warn: #d29922; --bad: #f85149;
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0d1117; --panel: #161b22; --panel-alt: #1f2733;
    --ink: #e6edf3; --muted: #8b949e; --border: #30363d;
    --good: #3fb950; --warn: #d29922; --bad: #f85149;
  }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; height: auto; overflow-x: hidden;
    background: var(--bg); color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 13px; line-height: 1.44;
    font-variant-numeric: tabular-nums;
  }
  .wrap { padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; }
  .controls {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 10px 12px;
    display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 195px), 1fr));
    gap: 10px; align-items: end;
  }
  .field { display: flex; flex-direction: column; gap: 4px; }
  .lbl { display: flex; justify-content: space-between; font-size: 11.5px; font-weight: 600; }
  .val { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--accent); font-weight: 700; }
  input[type="range"] { width: 100%; accent-color: var(--accent); cursor: pointer; margin: 0; }
  .seg { display: flex; flex-wrap: wrap; gap: 4px; }
  .btn {
    padding: 4px 8px; border-radius: 6px; border: 1px solid var(--border);
    background: var(--panel-alt); color: var(--ink); font-size: 11px; font-weight: 600;
    cursor: pointer; transition: all 0.14s;
  }
  .btn:hover { border-color: var(--accent); }
  .btn.active { background: var(--accent); color: #fff; border-color: var(--accent); }
  .chart-card {
    background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 8px 10px;
  }
  svg { display: block; width: 100%; height: auto; }
  .kpis {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 168px), 1fr));
    gap: 8px;
  }
  .kpi { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; }
  .kpi-label { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); font-weight: 600; }
  .kpi-val { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13.5px; font-weight: 700; margin-top: 2px; }
  .kpi-sub { font-size: 11px; color: var(--muted); margin-top: 1px; }
  .good { color: var(--good); }
  .warn { color: var(--warn); }
  .bad { color: var(--bad); }
</style>
</head>
<body>
<div class="wrap">
  <div class="controls">
    <div class="field">
      <div class="lbl"><span>SLO Availability Target</span><span class="val" id="sloBudgetTxt">43.2m / 30d</span></div>
      <div class="seg" id="sloBtns">
        <button type="button" class="btn" data-slo="99.0">99.0%</button>
        <button type="button" class="btn active" data-slo="99.9">99.9%</button>
        <button type="button" class="btn" data-slo="99.95">99.95%</button>
        <button type="button" class="btn" data-slo="99.99">99.99%</button>
      </div>
    </div>
    <div class="field">
      <div class="lbl"><span>Outage Error Rate</span><span class="val" id="errVal">3.0%</span></div>
      <input id="errSlider" type="range" min="0.2" max="10" step="0.2" value="3.0" aria-label="Outage HTTP 5xx error rate percent" />
    </div>
    <div class="field">
      <div class="lbl"><span>Outage Duration</span><span class="val" id="durVal">35 min</span></div>
      <input id="durSlider" type="range" min="2" max="90" step="1" value="35" aria-label="Outage duration in minutes" />
    </div>
    <div class="field">
      <div class="lbl"><span>SRE Scenarios</span></div>
      <div class="seg" id="presetBtns">
        <button type="button" class="btn" data-slo="99.9" data-err="4.0" data-dur="3">3m Blip</button>
        <button type="button" class="btn active" data-slo="99.9" data-err="3.0" data-dur="35">35m SEV1</button>
        <button type="button" class="btn" data-slo="99.95" data-err="1.2" data-dur="60">Tight 99.95%</button>
      </div>
    </div>
  </div>

  <div class="chart-card">
    <svg id="viz" viewBox="0 0 860 258" role="img" aria-label="Left: 1h and 5m multi-window burn-rate curves and alert firing interval. Right: 30-day error budget depletion curve."></svg>
  </div>

  <div class="kpis">
    <div class="kpi">
      <div class="kpi-label">Instantaneous Burn Rate</div>
      <div class="kpi-val" id="kpiBurn">30.0x</div>
      <div class="kpi-sub" id="kpiExhaust">Exhausts 30d (720h) in 24.0h</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">1h + 5m Alert Verdict</div>
      <div class="kpi-val bad" id="kpiAlert">PAGE SEV1 (Fires @ +29m)</div>
      <div class="kpi-sub" id="kpiReset">5m window clears alert 4m after fix!</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Incident Budget Burned</div>
      <div class="kpi-val" id="kpiConsumed">2.4% (1.05m eq.)</div>
      <div class="kpi-sub" id="kpiReq">2,592,000 failed req/mo budget @1k RPS</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">30-Day Budget Remaining</div>
      <div class="kpi-val good" id="kpiRemain">72.6% · Healthy</div>
      <div class="kpi-sub" id="kpiPolicy">Includes 25% baseline monthly noise</div>
    </div>
  </div>
</div>

<script>
(function () {
  var curSlo = 99.9;
  var errSlider = document.getElementById('errSlider');
  var durSlider = document.getElementById('durSlider');
  var svg = document.getElementById('viz');

  function render() {
    var errPct = parseFloat(errSlider.value); // e.g. 3.0 (%)
    var durMin = parseInt(durSlider.value, 10);
    var budgetPct = 100 - curSlo; // e.g. 0.1 (%)
    var totalBudgetMin = 43200 * (budgetPct / 100);
    var allowedReq = Math.round(2592000 * 1000 * (budgetPct / 100));

    document.getElementById('sloBudgetTxt').textContent = totalBudgetMin.toFixed(totalBudgetMin < 10 ? 2 : 1) + 'm / 30d';
    document.getElementById('errVal').textContent = errPct.toFixed(1) + '%';
    document.getElementById('durVal').textContent = durMin + ' min';

    var instBurn = errPct / budgetPct; // e.g. 3.0 / 0.1 = 30x
    var baseBurn = 0.25;               // quiet background 0.25x burn

    // Simulate t = 0..160 minutes; outage starts at t0 = 15m, ends at 15 + durMin
    var T_MAX = 160;
    var T_START = 15;
    var T_END = T_START + durMin;
    var raw = [];
    for (var t = -60; t <= T_MAX; t++) {
      raw[t + 60] = (t >= T_START && t < T_END) ? instBurn : baseBurn;
    }

    var b5 = [], b60 = [];
    var fireStart = -1, fireEnd = -1, single1hEnd = -1;
    var peak1h = 0;

    for (var m = 0; m <= T_MAX; m++) {
      var s5 = 0, s60 = 0;
      for (var k = 0; k < 5; k++) s5 += raw[m + 60 - k];
      for (var j = 0; j < 60; j++) s60 += raw[m + 60 - j];
      var v5 = s5 / 5;
      var v60 = s60 / 60;
      b5.push(v5);
      b60.push(v60);
      if (v60 > peak1h) peak1h = v60;

      var both = (v5 > 14.4 && v60 > 14.4);
      if (both && fireStart === -1) fireStart = m;
      if (both) fireEnd = m;
      if (v60 > 14.4) single1hEnd = m;
    }

    // Incident fraction of 30-day (43,200 min) error budget:
    // (durMin / 43200) * instBurn * 100%
    var incBudgetBurnPct = (durMin / 43200) * instBurn * 100;
    var eqDowntimeMin = totalBudgetMin * (incBudgetBurnPct / 100);
    var baselineMonthPct = 25.0; // 0.25x background across 30d = 25%
    var remainPct = Math.max(0, 100 - baselineMonthPct - incBudgetBurnPct);

    // KPI updates
    var exhaustHrs = 720 / instBurn;
    document.getElementById('kpiBurn').textContent = instBurn.toFixed(1) + 'x';
    document.getElementById('kpiExhaust').textContent = 'Steady burn exhausts 720h in ' + (exhaustHrs < 10 ? exhaustHrs.toFixed(1) : Math.round(exhaustHrs)) + 'h';

    var kpiAlert = document.getElementById('kpiAlert');
    var kpiReset = document.getElementById('kpiReset');
    if (fireStart !== -1) {
      var delayAfterStart = fireStart - T_START;
      var resetAfterFix = Math.max(0, fireEnd - T_END + 1);
      var savedTail = Math.max(0, single1hEnd - fireEnd);
      kpiAlert.className = 'kpi-val bad';
      kpiAlert.textContent = 'SEV1 PAGE (t=' + fireStart + 'm..' + fireEnd + 'm)';
      kpiReset.textContent = 'Fires +' + delayAfterStart + 'm in; 5m clears +' + resetAfterFix + 'm after fix (saves ' + savedTail + 'm stale page)';
    } else if (peak1h > 6.0) {
      kpiAlert.className = 'kpi-val warn';
      kpiAlert.textContent = 'BELOW 14.4x (Peak 1h: ' + peak1h.toFixed(1) + 'x)';
      kpiReset.textContent = 'Triggers SEV2 (6x window), no SEV1 page';
    } else {
      kpiAlert.className = 'kpi-val good';
      kpiAlert.textContent = 'SUPPRESSED (Peak 1h: ' + peak1h.toFixed(1) + 'x)';
      kpiReset.textContent = '1h window absorbs brief spike (<2% budget)';
    }

    var kpiC = document.getElementById('kpiConsumed');
    kpiC.textContent = incBudgetBurnPct.toFixed(1) + '% (' + eqDowntimeMin.toFixed(2) + 'm eq.)';
    kpiC.className = 'kpi-val ' + (incBudgetBurnPct > 20 ? 'bad' : (incBudgetBurnPct > 5 ? 'warn' : 'good'));
    document.getElementById('kpiReq').textContent = allowedReq.toLocaleString() + ' failed req/mo budget @1k RPS';

    var kpiR = document.getElementById('kpiRemain');
    var stateName = remainPct > 50 ? 'Healthy' : (remainPct > 10 ? 'Warning (Slow Deploys)' : (remainPct > 0 ? 'Critical (Freeze!)' : 'Exhausted (0%)'));
    kpiR.textContent = remainPct.toFixed(1) + '% · ' + stateName;
    kpiR.className = 'kpi-val ' + (remainPct > 50 ? 'good' : (remainPct > 10 ? 'warn' : 'bad'));

    // Plot 1 (Left): x = 44..424 (380px for 0..160m), y = 30..218 (188px)
    var yMaxBurn = Math.max(22, Math.min(120, Math.max(instBurn * 1.12, 24)));
    function px1(m) { return 44 + (m / T_MAX) * 380; }
    function py1(b) { return 218 - (Math.min(b, yMaxBurn) / yMaxBurn) * 184; }

    var path5 = '', path60 = '';
    for (var i = 0; i <= T_MAX; i++) {
      var cmd = (i === 0 ? 'M ' : ' L ');
      path5 += cmd + px1(i).toFixed(1) + ' ' + py1(b5[i]).toFixed(1);
      path60 += cmd + px1(i).toFixed(1) + ' ' + py1(b60[i]).toFixed(1);
    }

    var y14 = py1(14.4);
    var outageBoxX = px1(T_START);
    var outageBoxW = px1(Math.min(T_MAX, T_END)) - outageBoxX;
    var fireBand = '';
    if (fireStart !== -1) {
      var fx = px1(fireStart);
      var fw = Math.max(3, px1(fireEnd) - fx);
      fireBand = '<rect x="' + fx + '" y="32" width="' + fw + '" height="186" fill="var(--bad)" fill-opacity="0.16"/>'
        + '<text x="' + (fx + fw / 2) + '" y="45" text-anchor="middle" fill="var(--bad)" font-size="9.5" font-weight="700">BOTH &gt; 14.4x</text>';
    }

    // Plot 2 (Right): 30-Day Budget Remaining, x = 478..844 (366px for Day 0..30), y = 32..218
    function px2(day) { return 478 + (day / 30) * 366; }
    function py2(pct) { return 218 - (Math.max(0, Math.min(100, pct)) / 100) * 184; }

    // Day 0..12 gentle slope (-25%/30 per day), Day 12 step drop of incBudgetBurnPct, Day 12..30 gentle slope
    var d12Before = 100 - (12 / 30) * baselineMonthPct;
    var d12After = Math.max(0, d12Before - incBudgetBurnPct);
    var d30End = Math.max(0, d12After - (18 / 30) * baselineMonthPct);
    var budgetPath = 'M ' + px2(0) + ' ' + py2(100)
      + ' L ' + px2(12) + ' ' + py2(d12Before)
      + ' L ' + px2(12.2) + ' ' + py2(d12After)
      + ' L ' + px2(30) + ' ' + py2(d30End);

    // Unmitigated steady burn projection from Day 12
    var daysToZero = exhaustHrs / 24;
    var projEndDay = Math.min(30, 12 + daysToZero * (d12Before / 100));
    var projEndPct = Math.max(0, d12Before - ((projEndDay - 12) / daysToZero) * 100);
    var projPath = 'M ' + px2(12) + ' ' + py2(d12Before) + ' L ' + px2(projEndDay) + ' ' + py2(projEndPct);

    svg.innerHTML = ''
      // Titles
      + '<text x="44" y="18" fill="var(--ink)" font-size="11.5" font-weight="700">Multi-Window Burn-Rate Convolution (0–160 min)</text>'
      + '<text x="478" y="18" fill="var(--ink)" font-size="11.5" font-weight="700">30-Day Error Budget Trajectory (Day 0–30)</text>'

      // Left chart axes & outage shading
      + '<rect x="' + outageBoxX + '" y="32" width="' + outageBoxW + '" height="186" fill="var(--warn)" fill-opacity="0.09"/>'
      + fireBand
      + '<line x1="44" y1="32" x2="44" y2="218" stroke="var(--border)" stroke-width="1.2"/>'
      + '<line x1="44" y1="218" x2="424" y2="218" stroke="var(--border)" stroke-width="1.2"/>'

      // 14.4x threshold line
      + '<line x1="44" y1="' + y14 + '" x2="424" y2="' + y14 + '" stroke="var(--bad)" stroke-dasharray="4,3" stroke-width="1.3"/>'
      + '<text x="422" y="' + (y14 - 4) + '" text-anchor="end" fill="var(--bad)" font-size="9.5" font-weight="700" font-family="monospace">14.4x SEV1 (50h)</text>'

      // Burn curves: 5m (dashed warn) and 1h (solid accent)
      + '<path d="' + path5 + '" fill="none" stroke="var(--warn)" stroke-width="1.8" stroke-dasharray="4,2"/>'
      + '<path d="' + path60 + '" fill="none" stroke="var(--accent)" stroke-width="2.3"/>'

      // Left X-axis labels & legend
      + '<text x="44" y="233" text-anchor="middle" fill="var(--muted)" font-size="9.5" font-family="monospace">0m</text>'
      + '<text x="' + px1(40) + '" y="233" text-anchor="middle" fill="var(--muted)" font-size="9.5" font-family="monospace">40m</text>'
      + '<text x="' + px1(80) + '" y="233" text-anchor="middle" fill="var(--muted)" font-size="9.5" font-family="monospace">80m</text>'
      + '<text x="' + px1(120) + '" y="233" text-anchor="middle" fill="var(--muted)" font-size="9.5" font-family="monospace">120m</text>'
      + '<text x="424" y="233" text-anchor="middle" fill="var(--muted)" font-size="9.5" font-family="monospace">160m</text>'
      + '<text x="44" y="250" fill="var(--accent)" font-size="10" font-weight="700">━ 1h Long Window</text>'
      + '<text x="165" y="250" fill="var(--warn)" font-size="10" font-weight="700">┅ 5m Short Window (Fast Reset)</text>'

      // Right chart axes & policy zones
      + '<line x1="478" y1="' + py2(50) + '" x2="844" y2="' + py2(50) + '" stroke="var(--warn)" stroke-dasharray="3,3" stroke-width="1"/>'
      + '<text x="842" y="' + (py2(50) - 4) + '" text-anchor="end" fill="var(--warn)" font-size="9" font-weight="600">50% Warning</text>'
      + '<line x1="478" y1="' + py2(10) + '" x2="844" y2="' + py2(10) + '" stroke="var(--bad)" stroke-dasharray="3,3" stroke-width="1"/>'
      + '<text x="842" y="' + (py2(10) - 4) + '" text-anchor="end" fill="var(--bad)" font-size="9" font-weight="600">10% Deploy Freeze</text>'
      + '<line x1="478" y1="32" x2="478" y2="218" stroke="var(--border)" stroke-width="1.2"/>'
      + '<line x1="478" y1="218" x2="844" y2="218" stroke="var(--border)" stroke-width="1.2"/>'
      + '<text x="472" y="38" text-anchor="end" fill="var(--muted)" font-size="9.5" font-family="monospace">100%</text>'
      + '<text x="472" y="218" text-anchor="end" fill="var(--muted)" font-size="9.5" font-family="monospace">0%</text>'

      // Unmitigated dashed projection + Actual mitigated budget trajectory
      + '<path d="' + projPath + '" fill="none" stroke="var(--bad)" stroke-width="1.5" stroke-dasharray="4,3"/>'
      + '<path d="' + budgetPath + '" fill="none" stroke="var(--good)" stroke-width="2.4"/>'
      + '<circle cx="' + px2(12.2) + '" cy="' + py2(d12After) + '" r="4" fill="var(--accent)"/>'
      + '<text x="' + (px2(12.2) + 6) + '" y="' + Math.max(44, py2(d12After) - 5) + '" fill="var(--ink)" font-size="9.5" font-weight="700" font-family="monospace">Day 12 (-' + incBudgetBurnPct.toFixed(1) + '%)</text>'

      // Right X-axis labels & legend
      + '<text x="478" y="233" text-anchor="middle" fill="var(--muted)" font-size="9.5" font-family="monospace">D0</text>'
      + '<text x="' + px2(10) + '" y="233" text-anchor="middle" fill="var(--muted)" font-size="9.5" font-family="monospace">D10</text>'
      + '<text x="' + px2(20) + '" y="233" text-anchor="middle" fill="var(--muted)" font-size="9.5" font-family="monospace">D20</text>'
      + '<text x="844" y="233" text-anchor="middle" fill="var(--muted)" font-size="9.5" font-family="monospace">D30</text>'
      + '<text x="478" y="250" fill="var(--good)" font-size="10" font-weight="700">━ Actual Remaining</text>'
      + '<text x="615" y="250" fill="var(--bad)" font-size="10" font-weight="700">┅ Unmitigated Burn (' + (exhaustHrs < 10 ? exhaustHrs.toFixed(1) : Math.round(exhaustHrs)) + 'h)</text>';
  }

  document.querySelectorAll('#sloBtns .btn').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('#sloBtns .btn').forEach(function (x) { x.classList.remove('active'); });
      document.querySelectorAll('#presetBtns .btn').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      curSlo = parseFloat(b.getAttribute('data-slo'));
      render();
    });
  });

  errSlider.addEventListener('input', function () {
    document.querySelectorAll('#presetBtns .btn').forEach(function (x) { x.classList.remove('active'); });
    render();
  });
  durSlider.addEventListener('input', function () {
    document.querySelectorAll('#presetBtns .btn').forEach(function (x) { x.classList.remove('active'); });
    render();
  });

  document.querySelectorAll('#presetBtns .btn').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('#presetBtns .btn').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      curSlo = parseFloat(b.getAttribute('data-slo'));
      errSlider.value = b.getAttribute('data-err');
      durSlider.value = b.getAttribute('data-dur');
      document.querySelectorAll('#sloBtns .btn').forEach(function (sb) {
        sb.classList.toggle('active', parseFloat(sb.getAttribute('data-slo')) === curSlo);
      });
      render();
    });
  });

  render();
})();
</script>
</body>
</html>
```

### Stakeholder Negotiation Framework

```
Product wants: 99.99% (unrealistic, no budget for it)
Engineering has: 99.7% (current baseline)
User tolerance: Users don't notice < 0.1% errors

Negotiation approach:
  1. Show baseline data (don't promise what you can't deliver)
  2. Show cost curve (9s of reliability: 99.9% → 99.99% = 10x infra cost)
  3. Propose improvement roadmap (99.7% → 99.9% in Q1, 99.95% by Q3)
  4. Define what budget buys (each 9 costs N engineer-weeks)
  5. Agree on review cadence (quarterly SLO review)
```

---

## 5. Error Budgets

### Calculation

```
SLO = 99.9% over 30-day rolling window

Total minutes in 30 days:
  30 × 24 × 60 = 43,200 minutes

Error budget (allowed downtime):
  43,200 × (1 - 0.999) = 43.2 minutes/month

Total seconds in 30 days:
  30 × 24 × 3,600 = 2,592,000 seconds

Error budget as request count (at 1,000 RPS):
  2,592,000s × 1,000 req/s × 0.001 = 2,592,000 failed requests/month
```

### Error Budget State Machine

```
                    ┌─────────────────┐
                    │  Budget Healthy  │
                    │  (>50% remain)   │
                    └────────┬────────┘
                             │ burn accelerates
                    ┌────────▼────────┐
                    │  Budget Warning  │
                    │  (10-50% remain) │
                    │  → slow features │
                    └────────┬────────┘
                             │ continued burn
                    ┌────────▼────────┐
                    │  Budget Critical │
                    │  (<10% remain)   │
                    │  → freeze deploy │
                    └────────┬────────┘
                             │ budget exhausted
                    ┌────────▼────────┐
                    │  Budget Gone     │
                    │  (0% remain)     │
                    │  → ops work only │
                    └─────────────────┘
```

### Burn Rate Analysis

```
Current error rate: 0.5%
SLO target:        99.9% (error budget: 0.1%)
Burn rate:         0.5% / 0.1% = 5x

At 5x burn rate:
  Budget exhausted in: 30 days / 5 = 6 days

Action required: Incident declared, fixes prioritized
```

### Error Budget Policy (Template)

```markdown
## Error Budget Policy: API Platform

### Policy Triggers

| Budget Remaining | State    | Required Actions                              |
| ---------------- | -------- | --------------------------------------------- |
| 100% - 50%       | Healthy  | Normal operations, features ship freely       |
| 50% - 25%        | Warning  | SRE review of all high-risk deployments       |
| 25% - 10%        | Danger   | Freeze non-critical feature deployments       |
| 10% - 0%         | Critical | Full deployment freeze; reliability work only |
| 0% (exhausted)   | Breached | Exec review; SLO renegotiation consideration  |

### Development Freeze Mechanics

1. SRE sends freeze notification to #engineering channel
2. All deploy pipelines require SRE approval (Slack workflow)
3. Exception process: VP-level approval for critical fixes
4. Freeze lifts at start of next calendar month (budget resets)
5. Post-freeze: retrospective on what consumed budget

### Budget Restoration (when exhausted)

- Option A: Wait for monthly reset
- Option B: Negotiate SLO reduction with stakeholders
- Option C: Demonstrate sustained reliability improvement
  (3 consecutive days at SLO = early budget restoration)
```

---

## 6. Toil Identification & Reduction

### What Is Toil?

Toil has six characteristics (Google SRE definition):

```
┌──────────────────────────────────────────────────────────┐
│                    TOIL CHARACTERISTICS                   │
│                                                           │
│  1. MANUAL        — Requires human to run a script        │
│  2. REPETITIVE    — Done repeatedly, same task            │
│  3. AUTOMATABLE   — Could be done by a machine            │
│  4. REACTIVE      — Triggered by external request         │
│  5. NO ENDURING   — No permanent improvement results      │
│     VALUE                                                 │
│  6. O(n) GROWTH   — Grows linearly with service scale     │
│                                                           │
└──────────────────────────────────────────────────────────┘
```

### Toil Examples vs Non-Toil

| Task                                | Toil?   | Why                                     |
| ----------------------------------- | ------- | --------------------------------------- |
| Restart stuck cron job              | Yes     | Manual, repetitive, automatable         |
| Respond to capacity alert, scale up | Yes     | Reactive, automatable                   |
| Write runbook for issue             | No      | Enduring value                          |
| Design auto-scaling policy          | No      | Engineering work                        |
| Run weekly cert rotation script     | Yes     | Repetitive, no enduring value           |
| Automate cert rotation              | No      | Eliminates toil                         |
| Handle oncall escalation            | Partial | If escalation → systemic fix = not toil |

### Measuring Toil

```bash
# Time tracking categories (use JIRA or similar)
# Each ticket tagged: [toil] [project] [incident] [oncall]

# Weekly toil report query
jira_query="project=SRE AND labels=toil AND created >= -7d"

# Calculate toil percentage
toil_hours=$(jira_time_spent --filter "labels=toil" --last 30d)
total_hours=$(jira_time_spent --last 30d)
toil_pct=$(echo "scale=1; $toil_hours / $total_hours * 100" | bc)
echo "Toil: ${toil_pct}% (target: <50%)"
```

### The 50% Rule

```
Google's mandate: SRE teams must spend < 50% of time on ops/toil.
Remaining > 50% must be engineering/project work.

If toil > 50%:
  ┌─────────────────────────────────────────────────────┐
  │  ESCALATION PATH                                     │
  │                                                      │
  │  1. Report to management with data                   │
  │  2. Temporarily return ops work to dev teams         │
  │  3. Negotiate: dev team fixes root causes            │
  │  4. SRE handles until automation is built            │
  │  5. Track and trend — continuous improvement         │
  └─────────────────────────────────────────────────────┘
```

### Automation ROI Calculation

```
Problem: Manual database backup verification
  - Frequency: Daily
  - Time per run: 45 minutes
  - Monthly cost: 45 min × 30 days = 22.5 hours

Automation investment:
  - Engineer time to automate: 16 hours
  - Ongoing maintenance: 1 hour/month

ROI calculation:
  Monthly savings: 22.5h - 1h = 21.5 hours
  Breakeven: 16h / 21.5h ≈ 0.74 months (~3 weeks)
  Annual savings: 21.5h × 12 = 258 engineer-hours
  At $150/hr fully loaded: $38,700/year

Decision: AUTOMATE (ROI payback < 1 month)
```

### Toil Budget Framework

```
Team of 5 SREs, 40h/week each = 200 hours/week

Toil budget (50% cap): 100 hours/week

Current toil inventory:
  - Oncall response handling:    30h/week
  - Manual deployments:          25h/week
  - Ticket-driven DB queries:    20h/week
  - Weekly capacity reports:     15h/week
  Total:                         90h/week ← under budget, OK

Next quarter projections (organic growth +30%):
  Projected toil:               117h/week ← BREACH

Action plan:
  - Automate manual deployments (saves 25h): Q1 priority
  - Self-service DB query tool (saves 20h): Q2 priority
```

---

## 7. Production Readiness Reviews

### PRR Checklist

```
PRR CHECKLIST v2.0
Service: ________________   Date: ________   Reviewer: ________

RELIABILITY
  [ ] Defined SLIs for all user-facing operations
  [ ] SLO document signed off by product and SRE
  [ ] Error budget policy written and acknowledged
  [ ] Load tested to 2x expected peak traffic
  [ ] Chaos testing performed (at least 1 failure scenario)
  [ ] Graceful degradation behavior documented

MONITORING & ALERTING
  [ ] All SLI metrics instrumented and emitting
  [ ] Multi-window burn-rate alerts configured
  [ ] Dashboards created (SLI/SLO, latency, saturation)
  [ ] Runbooks written for all P1/P2 alerts
  [ ] Synthetic monitoring / health checks in place
  [ ] Distributed tracing integrated (sample rate configured)

INCIDENT MANAGEMENT
  [ ] Oncall rotation established
  [ ] Escalation path documented
  [ ] War room / incident channel set up
  [ ] Postmortem template linked
  [ ] On-call documentation complete (service overview, dependencies)

DEPLOYMENT & CHANGE
  [ ] CI/CD pipeline with automated tests (>80% coverage)
  [ ] Feature flags implemented for major features
  [ ] Canary/progressive rollout configured
  [ ] Automated rollback trigger defined (error rate threshold)
  [ ] Deployment runbook / change procedure documented

CAPACITY & SCALING
  [ ] Autoscaling configured with tested HPA/VPA policies
  [ ] Resource limits set on all containers
  [ ] Capacity model documented (units, growth assumptions)
  [ ] Load shedding configured (circuit breakers, rate limits)
  [ ] Database connection pooling configured

SECURITY & COMPLIANCE
  [ ] Secret management via vault/KMS (no hardcoded secrets)
  [ ] RBAC roles defined (least privilege)
  [ ] Network policies applied
  [ ] Audit logging enabled
  [ ] Compliance review completed (if required)

DEPENDENCIES
  [ ] Upstream SLOs reviewed and dependencies mapped
  [ ] Fallback behavior for each critical dependency defined
  [ ] Timeout + retry policies set for all outbound calls
  [ ] Dependency SLOs support your own SLO math
```

### Launch Criteria and Gates

```
PROGRESSIVE LAUNCH MODEL:

  Phase 0: Internal (employees only)
  ┌────────────────────────────────┐
  │ Gate: PRR checklist 100%       │
  │ Gate: Load test passed         │
  │ Gate: Runbooks complete        │
  └───────────────┬────────────────┘
                  │ 1 week at p0
  Phase 1: 1% of production traffic
  ┌────────────────────────────────┐
  │ Gate: Error rate < 0.1%        │
  │ Gate: Latency p99 within SLO   │
  │ Gate: No SEV1/SEV2 incidents   │
  └───────────────┬────────────────┘
                  │ 48 hours at 1%
  Phase 2: 10% of traffic
  ┌────────────────────────────────┐
  │ Gate: Same as Phase 1          │
  │ Gate: Error budget burn < 1x   │
  └───────────────┬────────────────┘
                  │ 72 hours at 10%
  Phase 3: 100% rollout
```

---

## 8. Reliability Engineering Patterns

### Circuit Breaker

```html preview title="Circuit Breaker"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Circuit Breaker</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">State Machine · Backend Cloud</p>
    <h1>Circuit Breaker</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 596" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-sre-practices-1-1-title 11-sre-practices-1-1-desc">
        <title id="11-sre-practices-1-1-title">Circuit Breaker</title>
        <desc id="11-sre-practices-1-1-desc">State Machine diagram for Circuit Breaker illustrating relationships across [start], CLOSED, OPEN, HALF_OPEN.</desc>
        <defs>
          <pattern id="11-sre-practices-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="11-sre-practices-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="11-sre-practices-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="11-sre-practices-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="11-sre-practices-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#11-sre-practices-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 496,64 V 76 Q 496,84 504,84 H 515 Q 523,84 523,92 V 144" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-sre-practices-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 500,208 V 220 Q 500,228 508,228 H 519 Q 527,228 527,236 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-sre-practices-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 504,352 V 364 Q 504,372 512,372 H 523 Q 531,372 531,380 V 448" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#11-sre-practices-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 461,448 V 396 Q 461,388 453,388 H 412 Q 404,388 404,380 V 108 Q 404,100 412,100 H 469 Q 477,100 477,108 V 144" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-sre-practices-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 496,448 V 412 Q 496,404 488,404 H 467 a 6,6 0 0,0 -12,0 H 396 Q 388,404 388,396 V 252 Q 388,244 396,244 H 398 a 6,6 0 0,1 12,0 H 473 Q 481,244 481,252 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-sre-practices-1-1-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 504,352 V 364 Q 504,372 512,372 H 523 Q 531,372 531,380 V 448"/>
        <rect class="dd-mask" x="535" y="252" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="583" y="261" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FAILURE / SLOW…</text>
        <rect class="dd-mask" x="539" y="404" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="589" y="413" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WAIT DURATION E…</text>
        <rect class="dd-mask" x="412" y="238" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="462" y="247" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PROBE REQS SUCC…</text>
        <rect class="dd-mask" x="280" y="318" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="330" y="327" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ANY PROBE REQ F…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="496" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: CLOSED">
          <rect class="dd-mask" x="424" y="144" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="424" y="144" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="432" y="150" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="450" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="500" y="187" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CLOSED</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: OPEN">
          <rect class="dd-mask" x="424" y="288" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="424" y="288" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="432" y="294" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="450" y="303" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="500" y="331" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">OPEN</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: HALF_OPEN">
          <rect class="dd-mask" x="424" y="448" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="424" y="448" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="432" y="454" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="450" y="463" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="500" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HALF_OPEN</text>
          <text class="dd-wm-accent" x="568" y="506" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <line class="dd-rule" x1="40" y1="544" x2="920" y2="544" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="560" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="572" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="580" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="572" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="580" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Retry with Exponential Backoff and Jitter

```python
import random
import time

def retry_with_backoff(func, max_attempts=5, base_delay=0.1):
    for attempt in range(max_attempts):
        try:
            return func()
        except TransientError as e:
            if attempt == max_attempts - 1:
                raise
            # Exponential backoff with full jitter
            cap = 30  # max 30 seconds
            base = base_delay * (2 ** attempt)
            delay = random.uniform(0, min(cap, base))
            time.sleep(delay)

# Key: jitter prevents thundering herd on recovery
# Full jitter: sleep = random(0, min(cap, base * 2^attempt))
```

### Timeout Hierarchy

```
TIMEOUT LAYERS:

  User request (browser)    30s timeout
       │
  API Gateway               10s timeout
       │
  Service A                  5s timeout
       │
  Service B (downstream)     2s timeout
       │
  Database query             1s timeout

Rule: each layer timeout < parent layer timeout
      prevents cascading wait chains
```

### Graceful Degradation

```
FEATURE PRIORITY TIERS:

  Tier 1 (Core — never shed):
    - Authentication
    - Primary data read path
    - Payment processing

  Tier 2 (Important — shed under load):
    - Recommendations
    - Analytics events
    - Real-time notifications

  Tier 3 (Nice-to-have — shed first):
    - A/B experiment tracking
    - Non-critical logging
    - Third-party enrichment

Implementation:
  if (load_shedder.is_overloaded()) {
    skip_tier3_features();
    if (critically_overloaded()) {
      skip_tier2_features();
    }
  }
```

### Bulkhead Pattern

```
WITHOUT BULKHEADS:          WITH BULKHEADS:
┌──────────────────┐        ┌──────┐ ┌──────┐ ┌──────┐
│   Thread Pool    │        │ Pool │ │ Pool │ │ Pool │
│   (shared)       │        │ A    │ │ B    │ │ C    │
│                  │        │(10)  │ │(10)  │ │(10)  │
│  A: 28 threads   │        └──────┘ └──────┘ └──────┘
│  B:  2 threads   │
│  C:  0 threads   │        Service A surge uses
│  (A exhausted    │        only Pool A — B and C
│   all threads)   │        remain available
└──────────────────┘
```

---

## 9. Capacity Planning the SRE Way

### Traffic Modeling

```
CAPACITY MODEL TEMPLATE:

Service: API Gateway
Current P95 RPS:   5,000 req/s
Current headroom:  40% (at 5,000 RPS, capacity = 8,333 RPS)

GROWTH COMPONENTS:
  Organic (YoY):          +25%/year = +2.08%/month
  Known launches (Q2):    +15% one-time bump (May 1)
  Marketing campaigns:    +40% for 48h (3 planned/quarter)
  Seasonal peak (Dec):    +60% vs annual average

12-MONTH PROJECTION:
  Month  | Organic | Launch | Campaign | Peak RPS | Capacity Req
  -------|---------|--------|----------|----------|-------------
  Apr    | +2%     | -      | -        | 5,100    | 8,500
  May    | +4%     | +15%   | -        | 6,040    | 10,067
  Jun    | +6%     | -      | +40%*    | 7,280    | 12,133
  ...
  Dec    | +28%    | -      | -        | 8,320×1.6| 22,187

  *Campaign: peak lasts 48h; provision for it or use burst

RECOMMENDATION:
  Provision baseline for May post-launch (6,040 RPS = 10,067 cap)
  Configure autoscaling burst headroom for campaigns/seasonal
  Set max scale ceiling for Dec + 20% buffer = 26,624 RPS cap
```

### Headroom Targets

```
Headroom policy (example):
  Normal operations:    30% headroom above P95 traffic
  Pre-launch:          50% headroom (absorb ramp)
  Holiday/peak season: 60% headroom (reduced risk)
  Critical path svcs:  Minimum 2× peak capacity at all times
```

### Organic vs Inorganic Growth

| Growth Type        | Planning Horizon      | Data Source            | Who Provides |
| ------------------ | --------------------- | ---------------------- | ------------ |
| Organic            | 12-18 months          | Historical trend + MoM | Analytics    |
| Product launch     | Event-specific        | PM roadmap             | Product      |
| Marketing campaign | Event-specific        | Campaign calendar      | Marketing    |
| External event     | Reactive              | News monitoring        | Sales        |
| Viral/unexpected   | N/A — must have burst | Circuit breakers       | SRE          |

---

## 10. Change Management

### Change Velocity vs Reliability

```
CHANGE RISK MODEL:

  Risk = f(blast_radius × exposure_time × change_complexity)

  High risk:  Large blast radius + long exposure + complex change
  Low risk:   Narrow blast radius + short exposure + simple change

  Example:
    Database schema migration (prod, all users):
      blast_radius = HIGH, exposure = MEDIUM, complexity = HIGH
      → requires change window, staged rollout, DBA review

    CSS color update behind feature flag (1% users):
      blast_radius = LOW, exposure = SHORT, complexity = LOW
      → deploy anytime, no window required
```

### Change Advisory Board (CAB) Tiering

| Change Tier | Description              | Approval Required      | Timing           |
| ----------- | ------------------------ | ---------------------- | ---------------- |
| Standard    | Pre-approved, documented | None                   | Anytime          |
| Normal      | Reviewed, tested         | Team lead              | Change window    |
| Major       | High blast radius        | CAB + SRE              | Scheduled window |
| Emergency   | Break-fix under incident | On-call lead + manager | Immediately      |

### Progressive Rollout with Automated Rollback

```yaml
# Argo Rollouts example
apiVersion: argoproj.io/v1alpha1
kind: Rollout
spec:
  strategy:
    canary:
      steps:
        - setWeight: 5
        - pause: { duration: 10m }
        - setWeight: 25
        - pause: { duration: 10m }
        - setWeight: 50
        - pause: { duration: 10m }
        - setWeight: 100
      analysis:
        templates:
          - templateName: error-rate
        args:
          - name: slo-threshold
            value: '0.001'
      # If analysis fails at any step → auto-rollback
```

### Change Window Policy

```
CHANGE WINDOWS:

  LOW TRAFFIC WINDOWS (recommended for major changes):
    Weekdays:  02:00 - 06:00 UTC (low global traffic)
    Weekend:   Saturday 06:00 - Sunday 10:00 UTC

  FROZEN PERIODS (no changes):
    - 72h before major launches
    - Black Friday / Cyber Monday window (Nov 25 - Dec 2)
    - End-of-quarter financial close (last 3 days of quarter)
    - Active P1 incidents (until resolved + 2h)

  CHANGE FREQUENCY TARGETS:
    Deployment frequency:  Multiple times/day (DORA Elite)
    Lead time for changes: < 1 hour (DORA Elite)
    Change failure rate:   < 5%
    MTTR:                  < 1 hour
```

---

## 11. Operational Overload

### Recognizing Overload Signals

```
OVERLOAD INDICATORS:
  ☐ Toil > 60% of engineering time
  ☐ Postmortems not completed (backlog > 5 open)
  ☐ Runbooks outdated (last updated > 6 months)
  ☐ Oncall engineers regularly paged > 5 times/night
  ☐ Project work stalled for > 2 sprints
  ☐ SRE team attrition rate increasing
  ☐ Incidents reopening without root cause fix
```

### Escalation Path When Underwater

```
OVERLOAD RESPONSE PROTOCOL:

  Step 1: Document and quantify (data, not feelings)
    - Toil hours per week (tracked in JIRA)
    - Oncall burden metrics (PagerDuty reports)
    - Backlog of unfixed reliability debt

  Step 2: Immediate triage
    - Identify top 3 toil sources (80/20 rule)
    - Temporarily return low-priority tickets to dev teams
    - Cancel non-essential meetings for 2 weeks

  Step 3: Escalate to management with data
    - "We are at 70% toil, target is 50%"
    - "Without relief, we project SRE burnout in 8 weeks"
    - Propose: hire 1 SRE, or dev team takes 3 toil items

  Step 4: Structural fixes (medium term)
    - Embed SRE with highest-burden team for 1 sprint
    - Reliability sprints: dev teams fix their toil
    - Prioritize automation projects

  Step 5: Staffing model review
    - Rule of thumb: 1 SRE per 10-12 engineers
    - If SRE covers > 15 engineers: understaffed signal
```

### Project vs Ops Work Balance

```
TIME ALLOCATION MODEL:

  Ideal (Google SRE model):
  ┌────────────────────────────────────────────┐
  │  Project/Engineering  ████████████  50-60%  │
  │  Oncall response      ████          20-25%  │
  │  Toil                 ████          15-25%  │
  │  Admin/meetings       ██            5-10%   │
  └────────────────────────────────────────────┘

  Overloaded state:
  ┌────────────────────────────────────────────┐
  │  Project/Engineering  ███           10-15%  │
  │  Oncall response      ████████      35-40%  │
  │  Toil                 █████████     40-45%  │
  │  Admin/meetings       ██             5-10%  │
  └────────────────────────────────────────────┘
  → Trigger escalation
```

---

## 12. Building an SRE Culture

### Blamelessness

```
BLAMELESS POSTMORTEM PRINCIPLES:

  BLAME-ORIENTED (WRONG):
    "Bob didn't run the checklist"
    "The on-call engineer should have caught this"
    "This was an obvious mistake"

  BLAMELESS (CORRECT):
    "The checklist didn't surface this failure mode"
    "Our monitoring didn't alert until users were impacted"
    "The runbook didn't cover this edge case"

BLAMELESS FRAME:
  Assume people are doing their best with:
    - The information they had at the time
    - The tools available to them
    - The constraints they were operating under

  System failure → system fix (not person fix)
```

### Learning From Failure

**Postmortem Template:**

```markdown
## Incident Postmortem: [Incident Title] — [Date]

**Severity:** P1 / P2 / P3
**Duration:** [start] → [end] (total: X hours Y minutes)
**Impact:** [quantified: N users affected, $X revenue impact]
**SLO Impact:** Consumed X minutes of error budget (Y% of monthly)

### Timeline (UTC)

| Time  | Event                                          |
| ----- | ---------------------------------------------- |
| 14:02 | Alert fires: Payment error rate >2%            |
| 14:07 | On-call acknowledges, begins investigation     |
| 14:23 | Root cause identified: DB connection pool leak |
| 14:31 | Mitigation applied: service restart            |
| 14:35 | Error rate returns to normal                   |
| 14:50 | Incident closed, monitoring for recurrence     |

### Root Cause Analysis (5 Whys)

1. Why? Payment errors spiked
2. Why? DB connections exhausted
3. Why? Connection pool not released on exception path
4. Why? Exception handler missing `finally` block
5. Why? Code review didn't catch this pattern

### Contributing Factors

- No automated test for connection exhaustion scenario
- Alert threshold too conservative (2% not 0.5%)
- Runbook didn't include connection pool diagnostics

### Action Items

| Item                                | Owner    | Due     | Priority |
| ----------------------------------- | -------- | ------- | -------- |
| Fix exception handler with finally  | Dev team | +3 days | P0       |
| Add connection pool exhaustion test | Dev team | +1 week | P1       |
| Lower alert threshold to 0.5%       | SRE      | +2 days | P1       |
| Update DB runbook                   | SRE      | +1 week | P2       |
```

### Documentation Culture

```
DOCUMENTATION HIERARCHY:
  ┌─────────────────────────────────────────────┐
  │  RUNBOOKS          ← operational how-tos    │
  │  (when alert X fires, do steps A, B, C)     │
  ├─────────────────────────────────────────────┤
  │  PLAYBOOKS         ← incident response      │
  │  (for incident type Y, follow this process) │
  ├─────────────────────────────────────────────┤
  │  POSTMORTEMS       ← learning artifacts     │
  │  (what happened, what we learned, fixes)    │
  ├─────────────────────────────────────────────┤
  │  ARCHITECTURE DOCS ← how the system works   │
  │  (for new team members, onboarding)         │
  └─────────────────────────────────────────────┘

QUALITY SIGNAL: Is your new hire on-call alone in week 3?
  If yes → your runbooks are insufficient
  If no  → documentation is doing its job
```

---

## 13. SRE Toolchain

### The Integrated Stack

```
┌─────────────────────────────────────────────────────────────┐
│                    SRE TOOLCHAIN                             │
│                                                             │
│  OBSERVABILITY          INCIDENT MGMT    CHANGE MGMT        │
│  ─────────────          ─────────────    ──────────         │
│  Prometheus/Thanos      PagerDuty        ArgoCD             │
│  Grafana                OpsGenie         Spinnaker          │
│  Jaeger/Tempo           Statuspage       GitHub Actions     │
│  Loki/ELK               Incident.io      Flux               │
│  OpenTelemetry          Jira/Linear      Atlantis (TF)      │
│                                                             │
│  CAPACITY PLANNING      SLO MANAGEMENT   CHAOS              │
│  ─────────────────      ──────────────   ─────              │
│  KEDA metrics           Nobl9            Chaos Monkey       │
│  Goldilocks (VPA)       Sloth            LitmusChaos        │
│  Kubecost               OpenSLO          Gremlin            │
│  AWS Cost Explorer      Pyrra            Chaos Mesh         │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Sloth: SLO as Code

```yaml
# sloth.yaml — SLO definition as code
version: 'prometheus/v1'
service: 'payment-service'
labels:
  team: 'payments-sre'
slos:
  - name: 'requests-availability'
    objective: 99.9
    description: '99.9% of payment requests succeed'
    sli:
      events:
        error_query: sum(rate(http_requests_total{job="payment",code=~"5.."}[{{.window}}]))
        total_query: sum(rate(http_requests_total{job="payment"}[{{.window}}]))
    alerting:
      name: PaymentAvailability
      page_alert:
        labels: { severity: 'page' }
      ticket_alert:
        labels: { severity: 'ticket' }
```

### Monitoring Stack Integration

```
DATA FLOW:

  Application
    │ (metrics via /metrics endpoint)
    ▼
  Prometheus (scrape every 15s)
    │ (long-term storage)
    ▼
  Thanos (global query view, dedup)
    │ (visualization)
    ▼
  Grafana (dashboards, alerts)
    │ (alert routing)
    ▼
  Alertmanager → PagerDuty → On-call engineer
                           → Slack #incidents
                           → Statuspage (auto-update)
```

---

## 14. Real-World SRE Implementation

### Building SRE from Scratch: 200-Engineer Organization

**Phase 1: Foundation (Months 1-3)**

```
STARTING POINT:
  - No SLOs defined
  - Monitoring = mostly infrastructure metrics
  - Oncall = everyone panics
  - No postmortems
  - Deployments manual/inconsistent

PHASE 1 GOALS:
  1. Hire first 3 SREs (generalist with SWE + ops background)
  2. Baseline: instrument top 5 services, capture SLIs
  3. Define SLOs for top 5 services (provisional — can change)
  4. Establish oncall rotation: one SRE + shadow from dev team
  5. First postmortem process: template + blameless norm set
  6. Tooling: deploy Prometheus + Grafana + PagerDuty
```

**Phase 2: Maturity (Months 4-9)**

```
PHASE 2 GOALS:
  1. All production services have SLOs + error budget dashboards
  2. PRR process launched: gate new services through PRR
  3. Toil measurement started: JIRA labels + weekly report
  4. Automated rollback for all services (Argo Rollouts)
  5. Oncall runbooks for all P1/P2 alert categories
  6. Reliability sprints: dev teams take toil items quarterly
  7. Error budget policy active: deployment freeze mechanics tested
```

**Phase 3: Scale (Months 10-18)**

```
PHASE 3 GOALS:
  1. SRE embedded in top 3 product teams (5-6 engineers each)
  2. Platform SRE team owns common tooling
  3. Chaos engineering program (monthly game days)
  4. Capacity planning model for all services
  5. Developer self-service reliability tooling
  6. SRE community of practice across all teams
  7. DORA metrics tracked: deploy frequency, MTTR, CFR, lead time
```

### DORA Metrics Baseline + Targets

```
DORA METRICS (DevOps Research & Assessment):

                Current Baseline  Target (12mo)  Elite Level
Deployment Freq  Weekly           Daily           Multiple/day
Lead Time        1-2 weeks        < 1 day         < 1 hour
Change Fail Rate 20%              <10%            <5%
MTTR             4 hours          <1 hour         <1 hour
```

### Org Model at 200 Engineers

```
SRE TEAM STRUCTURE (200-engineer org):

  Total SREs: 10-14 (ratio: ~1:15-20 engineers)

  ┌─────────────────────────────────────────────────┐
  │  PLATFORM SRE (4 SREs)                          │
  │  - Monitoring infra (Prom/Grafana/Thanos)        │
  │  - Incident management tooling                  │
  │  - CI/CD reliability (pipeline SLOs)            │
  │  - SRE education + PRR process owner            │
  ├─────────────────────────────────────────────────┤
  │  EMBEDDED SRE — Product Area A (3 SREs)         │
  │  - Dedicated to top-revenue product area        │
  │  - SLO ownership + oncall + project work        │
  ├─────────────────────────────────────────────────┤
  │  EMBEDDED SRE — Product Area B (3 SREs)         │
  │  - Same model, different product area           │
  ├─────────────────────────────────────────────────┤
  │  CONSULTING SRE (2-4 SREs)                      │
  │  - PRR reviews for all other services           │
  │  - Reliability consulting on demand             │
  │  - Training and documentation                   │
  └─────────────────────────────────────────────────┘
```

### SRE Implementation Anti-Patterns

| Anti-Pattern                 | Problem                       | Correct Approach                |
| ---------------------------- | ----------------------------- | ------------------------------- |
| SLOs set to current baseline | No improvement pressure       | Set SLO 0.1-0.5% above baseline |
| 100% availability SLO        | Impossible; no error budget   | Find user happiness threshold   |
| SRE owns all oncall          | Dev teams ignore reliability  | Dev teams share oncall burden   |
| No PRR gate                  | Unreliable services deployed  | PRR required for GA launch      |
| Toil accepted as normal      | Engineers burn out; attrition | Treat 50% toil as P1 issue      |
| Blameful postmortems         | Engineers hide incidents      | Blameless; learning focus       |
| Alert on every metric        | Alert fatigue                 | Alert only on SLI/SLO burns     |

---

## Quick Reference: Key Formulas

```
ERROR BUDGET:
  budget_minutes = window_minutes × (1 - slo_target)
  Example: 43,200 × (1 - 0.999) = 43.2 min/month

BURN RATE:
  burn_rate = current_error_rate / error_budget_rate
  time_to_exhaustion = window_duration / burn_rate

TOIL PERCENTAGE:
  toil_pct = toil_hours / total_hours × 100
  Target: < 50%

HEADROOM:
  headroom = (capacity - current_load) / capacity × 100
  Target: > 30% for normal ops

DORA CHANGE FAILURE RATE:
  cfr = failed_deployments / total_deployments × 100
  Elite: < 5%

SLO TIGHTENING RULE:
  slo_internal > sla_external
  Minimum gap: 0.05% to 0.1% (depending on service criticality)
```

---

_Related: [04-INCIDENT-MANAGEMENT.md](./04-INCIDENT-MANAGEMENT.md) — Incident command structure, war rooms, blameless postmortems in depth_
