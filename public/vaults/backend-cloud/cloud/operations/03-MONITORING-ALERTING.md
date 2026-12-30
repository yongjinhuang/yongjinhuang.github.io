# Monitoring & Alerting — Observability for 10K+ Hosts

> Operations perspective: How to instrument, collect, store, query, and act on telemetry at scale.

---

## 1. The Observability Stack

Observability is the ability to understand a system's internal state from its external outputs.
At 10K+ hosts, you need all three pillars working together — and they must be cheap to ingest,
fast to query, and reliable enough to trust during an incident.

```
                    ┌─────────────────────────────────────────────────────┐
                    │                    OBSERVABILITY                     │
                    │                                                     │
                    │   ┌───────────┐  ┌───────────┐  ┌───────────┐    │
                    │   │  METRICS  │  │   LOGS    │  │  TRACES   │    │
                    │   │           │  │           │  │           │    │
                    │   │ Numeric   │  │ Timestamped│  │ Request   │    │
                    │   │ time-series│  │ text events│  │ path graph│    │
                    │   │           │  │           │  │           │    │
                    │   │ "WHAT is  │  │ "WHY did  │  │ "WHERE is │    │
                    │   │ happening"│  │ it happen"│  │ the time" │    │
                    │   └─────┬─────┘  └─────┬─────┘  └─────┬─────┘    │
                    │         │              │              │           │
                    │         └──────────────┼──────────────┘           │
                    │                        │                           │
                    │               ┌────────▼────────┐                 │
                    │               │   Correlation   │                 │
                    │               │  (trace_id in   │                 │
                    │               │  logs & metrics)│                 │
                    │               └─────────────────┘                 │
                    └─────────────────────────────────────────────────────┘
```

### When to use each pillar

| Pillar  | Best for                                | Cost model       | Query latency |
| ------- | --------------------------------------- | ---------------- | ------------- |
| Metrics | Trending, alerting, dashboards          | Low (aggregated) | Milliseconds  |
| Logs    | Root-cause analysis, audit trail        | High (raw text)  | Seconds       |
| Traces  | Latency breakdown, service dependencies | Medium (sampled) | Seconds       |

### The correlation chain

```
Alert fires (metric threshold)
    ↓
Engineer opens dashboard (metrics — WHAT)
    ↓
Drills into logs for the affected host (logs — WHY)
    ↓
Finds a slow request, follows trace_id (traces — WHERE)
    ↓
Identifies slow downstream service
```

This chain only works if all three share a **common identifier**: `trace_id`, `service`, `host`, `pod`.

---

## 2. Metrics Pipeline

Every metric travels through a defined pipeline. Understanding each stage helps you debug
collection gaps, cardinality explosions, and alert delays.

```html preview title="Metrics Pipeline"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Metrics Pipeline</title>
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
      max-width: 1412px;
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
    svg { display: block; width: 100%; min-width: 1412px; }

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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Metrics Pipeline</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1412 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-monitoring-alerting-0-0-title 03-monitoring-alerting-0-0-desc">
        <title id="03-monitoring-alerting-0-0-title">Metrics Pipeline</title>
        <desc id="03-monitoring-alerting-0-0-desc">Architecture diagram for 2. Metrics Pipeline illustrating relationships across 1. Instrumented Services (/metrics / OTLP), 2. Collection (Prometheus Scrape / Push), 3. Aggregation (Recording &amp; Alert Rules), 4. Long-Term </desc>
        <defs>
          <pattern id="03-monitoring-alerting-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-monitoring-alerting-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-monitoring-alerting-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-monitoring-alerting-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-monitoring-alerting-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-monitoring-alerting-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 260,146 H 280 V 150 H 352" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-monitoring-alerting-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 536,142 H 550 Q 556,142 556,148 V 148 Q 556,154 562,154 H 628" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-monitoring-alerting-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 804,138 H 816 Q 824,138 824,146 V 150 Q 824,158 832,158 H 896" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-monitoring-alerting-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 1076,139 H 1088 Q 1096,139 1096,131 V 106 Q 1096,98 1104,98 H 1184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-monitoring-alerting-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1076,161 H 1104 Q 1112,161 1112,169 V 194 Q 1112,202 1120,202 H 1168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-monitoring-alerting-0-0-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 804,138 H 816 Q 824,138 824,146 V 150 Q 824,158 832,158 H 896"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: 1. Instrumented Services">
          <rect class="dd-mask" x="48" y="112" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="48" y="112" width="212" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="56" y="118" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="74" y="127" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="154" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Instrumented Services</text>
          <text class="dd-txt-muted" x="154" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(/metrics / OTLP)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 2. Collection">
          <rect class="dd-mask" x="352" y="112" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="112" width="184" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="360" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="374" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="444" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">2. Collection</text>
          <text class="dd-txt-muted" x="444" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Prometheus Scrape / Push)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 3. Aggregation">
          <rect class="dd-mask" x="628" y="112" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="628" y="112" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="636" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="650" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="716" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3. Aggregation</text>
          <text class="dd-txt-muted" x="716" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Recording &amp; Alert Rules)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 4. Long-Term Storage">
          <rect class="dd-mask" x="896" y="112" width="180" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="896" y="112" width="180" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="904" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="918" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="986" y="153" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">4. Long-Term Storage</text>
          <text class="dd-txt-muted" x="986" y="171" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(TSDB / Thanos / Mimir)</text>
          <text class="dd-wm-accent" x="1068" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 5. Visualization, 6. Alerting">
          <rect class="dd-mask" x="1184" y="64" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1184" y="64" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1192" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1206" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1260" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">5. Visualization</text>
          <text class="dd-txt-muted" x="1260" y="119" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Grafana Dashboards)</text>
          <rect class="dd-mask" x="1168" y="168" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1168" y="168" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1176" y="174" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1190" y="183" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1262" y="205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">6. Alerting</text>
          <text class="dd-txt-muted" x="1262" y="223" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Alertmanager -&gt; PagerDuty)</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1372" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-optional" x="40" y="340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-backend" x="165" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="185" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="280" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### Collection methods

**Pull (Prometheus model)**

- Prometheus scrapes `/metrics` endpoints on a schedule (default: 15s)
- Service discovery via Kubernetes, Consul, EC2 tags, file-based SD
- Pros: Simple, self-documenting endpoints, no push coordination
- Cons: Firewall traversal issues, scrape interval jitter

**Push (StatsD/Telegraf/OTLP model)**

- Agents push to a gateway or aggregator
- Required for ephemeral jobs (batch, cron) via Pushgateway
- Pros: Works behind NAT, low-latency for short-lived jobs
- Cons: Stale metrics if source dies silently

### Aggregation with recording rules

Pre-compute expensive queries at ingest time:

```yaml
# prometheus-recording-rules.yaml
groups:
  - name: http_request_rates
    interval: 1m
    rules:
      - record: job:http_requests_total:rate5m
        expr: rate(http_requests_total[5m])

      - record: job:http_request_duration_p99:5m
        expr: histogram_quantile(0.99, rate(http_request_duration_bucket[5m]))

      - record: instance:node_cpu_utilization:rate5m
        expr: |
          1 - avg by (instance) (
            rate(node_cpu_seconds_total{mode="idle"}[5m])
          )
```

Recording rules reduce query time from seconds to milliseconds on dashboards.

---

## 3. Prometheus at Scale

A single Prometheus instance can handle ~1M active time series. At 10K hosts with
~200 series/host, you have 2M+ series — beyond single-instance capacity.

### Federation topology

```
                    ┌─────────────────────────────────┐
                    │         Global Prometheus        │
                    │    (federate/aggregate rules)    │
                    └──────┬──────────┬───────────────┘
                           │          │
                  ┌────────▼──┐  ┌────▼──────┐
                  │ Region-1  │  │ Region-2  │
                  │ Prometheus│  │ Prometheus│
                  └──┬─────┬──┘  └──┬──────┬─┘
                     │     │        │      │
               ┌─────▼┐ ┌──▼──┐ ┌──▼──┐ ┌─▼────┐
               │Shard1│ │Shard│ │Shard│ │Shard4│
               │      │ │  2  │ │  3  │ │      │
               └──────┘ └─────┘ └─────┘ └──────┘
               ~500K     ~500K   ~500K    ~500K
               series    series  series   series
```

**Federation scrape config (global Prometheus)**

```yaml
scrape_configs:
  - job_name: 'federate'
    scrape_interval: 15s
    honor_labels: true
    metrics_path: '/federate'
    params:
      match[]:
        - '{job="kubernetes-pods"}'
        - 'job:http_requests_total:rate5m' # Only pre-aggregated
        - 'job:http_request_duration_p99:5m'
    static_configs:
      - targets:
          - 'prometheus-region-1:9090'
          - 'prometheus-region-2:9090'
```

### Thanos for long-term storage

```
┌─────────────┐    ┌─────────────┐    ┌──────────────────┐
│  Prometheus │    │   Thanos    │    │   Object Store   │
│  + Thanos   │───▶│   Sidecar  │───▶│  (S3/GCS/Azure)  │
│  Sidecar    │    │  (uploads  │    │  2yr retention   │
└─────────────┘    │  2h blocks)│    └──────────────────┘
                   └─────────────┘
                                           │
                   ┌───────────────────────▼────────────┐
                   │           Thanos Query              │
                   │  (fan-out queries across stores)    │
                   └───────────────────────┬────────────┘
                                           │
                   ┌───────────────────────▼────────────┐
                   │            Grafana                  │
                   │     (uses Thanos Query as source)   │
                   └────────────────────────────────────┘
```

**Thanos vs Cortex vs Mimir**

| Feature                | Thanos         | Cortex       | Grafana Mimir |
| ---------------------- | -------------- | ------------ | ------------- |
| Storage backend        | Object store   | Object store | Object store  |
| Query deduplication    | Yes            | Yes          | Yes           |
| Multi-tenancy          | Limited        | Full         | Full          |
| Horizontal scale       | Good           | Excellent    | Excellent     |
| Operational complexity | Medium         | High         | Medium        |
| Remote write support   | Thanos Receive | Yes          | Yes           |
| Recommended for        | <50 Prometheus | Large SaaS   | Large SaaS    |

### Cardinality management

Cardinality = number of unique label combinations. This is the #1 scaling problem.

**Dangerous patterns:**

```
# BAD: unbounded cardinality
http_requests_total{user_id="12345", session_id="abc-xyz", request_body="..."}

# GOOD: bounded cardinality
http_requests_total{service="api", endpoint="/users", status="200", method="GET"}
```

**Identifying cardinality explosions:**

```bash
# Top 10 metrics by series count
curl -s http://prometheus:9090/api/v1/label/__name__/values | \
  jq '.data[]' | while read metric; do
    count=$(curl -s "http://prometheus:9090/api/v1/series?match[]=${metric}" | \
      jq '.data | length')
    echo "$count $metric"
  done | sort -rn | head -10

# Prometheus TSDB cardinality analysis
curl http://prometheus:9090/api/v1/status/tsdb | jq '.data.seriesCountByMetricName[:10]'
```

**Recording rules to reduce cardinality:**

```yaml
# Aggregate away high-cardinality labels before storage
- record: service:http_requests_total:rate5m
  expr: |
    sum by (service, endpoint, status) (
      rate(http_requests_total[5m])
    )
  # Drops: instance, pod, container labels — reduces 100x series
```

---

## 4. Grafana Dashboards

### Dashboard-as-code with provisioning

Never click-to-create dashboards in production. Store as JSON, provision via ConfigMap or Git.

**Grafana provisioning directory structure:**

```
grafana/
├── provisioning/
│   ├── datasources/
│   │   └── prometheus.yaml
│   ├── dashboards/
│   │   └── dashboards.yaml        ← tells Grafana where to load
│   └── alerting/
│       └── alerts.yaml
└── dashboards/
    ├── infrastructure/
    │   ├── node-overview.json
    │   └── kubernetes-cluster.json
    └── application/
        ├── api-service.json
        └── database.json
```

**datasources provisioning:**

```yaml
# grafana/provisioning/datasources/prometheus.yaml
apiVersion: 1
datasources:
  - name: Prometheus
    type: prometheus
    url: http://thanos-query:9090
    isDefault: true
    jsonData:
      timeInterval: '15s'
      queryTimeout: '60s'
      httpMethod: POST

  - name: Loki
    type: loki
    url: http://loki:3100
    jsonData:
      derivedFields:
        - datasourceUid: tempo
          matcherRegex: "trace_id=(\\w+)"
          name: TraceID
          url: '$${__value.raw}'
```

### Dashboard variables

Variables make dashboards reusable across environments:

```json
{
  "templating": {
    "list": [
      {
        "name": "env",
        "type": "query",
        "query": "label_values(up, environment)",
        "refresh": 2,
        "multi": false
      },
      {
        "name": "service",
        "type": "query",
        "query": "label_values(up{environment=\"$env\"}, job)",
        "refresh": 2,
        "multi": true,
        "includeAll": true
      },
      {
        "name": "instance",
        "type": "query",
        "query": "label_values(up{job=~\"$service\"}, instance)",
        "multi": true
      }
    ]
  }
}
```

### RED and USE methods

**RED (for services — request-oriented):**

- **R**ate: requests per second
- **E**rrors: error rate (%)
- **D**uration: latency (p50, p95, p99)

```promql
# Rate
sum(rate(http_requests_total{job="$service", env="$env"}[5m]))

# Error rate
sum(rate(http_requests_total{job="$service", status=~"5.."}[5m]))
/ sum(rate(http_requests_total{job="$service"}[5m])) * 100

# p99 latency
histogram_quantile(0.99,
  sum by (le) (
    rate(http_request_duration_seconds_bucket{job="$service"}[5m])
  )
)
```

**USE (for resources — utilization-oriented):**

- **U**tilization: % of time resource is busy
- **S**aturation: queue depth / backlog
- **E**rrors: error count

```promql
# CPU utilization
1 - avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m]))

# CPU saturation (run queue length)
avg by (instance) (node_load1) / count by (instance) (
  node_cpu_seconds_total{mode="idle"}
)

# Disk I/O utilization
rate(node_disk_io_time_seconds_total[5m])

# Network saturation (bytes in/out vs link capacity)
rate(node_network_receive_bytes_total[5m]) / 1e9  # GB/s
```

---

## 5. Log Aggregation at Scale

### Architecture: Fluent Bit → Kafka → Storage

```
┌──────────────┐   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│  App/System  │   │  Fluent Bit  │   │    Kafka     │   │ Elasticsearch│
│    Logs      │──▶│  (per node   │──▶│  (durable    │──▶│  or Loki     │
│              │   │   DaemonSet) │   │  buffer)     │   │  (storage)   │
└──────────────┘   └──────────────┘   └──────────────┘   └──────────────┘
                                              │
                                    ┌─────────▼──────────┐
                                    │  Logstash/Vector    │
                                    │  (transform, enrich)│
                                    └────────────────────┘
```

**Why Kafka in the middle?**

- Decouples producers from consumers — Elasticsearch can fall behind without losing logs
- Replay capability — re-process logs after a pipeline fix
- Fan-out — send same logs to security SIEM and observability stack simultaneously
- Backpressure absorption during traffic spikes

### Fluent Bit configuration

```ini
# fluent-bit.conf
[SERVICE]
    Flush         5
    Daemon        Off
    Log_Level     info
    Parsers_File  parsers.conf

[INPUT]
    Name              tail
    Path              /var/log/containers/*.log
    Parser            cri
    Tag               kube.*
    Refresh_Interval  5
    Mem_Buf_Limit     50MB
    Skip_Long_Lines   On

[FILTER]
    Name                kubernetes
    Match               kube.*
    Kube_URL            https://kubernetes.default.svc:443
    Merge_Log           On
    Keep_Log            Off
    K8S-Logging.Parser  On
    K8S-Logging.Exclude On

[FILTER]
    Name   grep
    Match  kube.*
    Exclude log ^\s*$          # Drop empty lines

[OUTPUT]
    Name        kafka
    Match       *
    Brokers     kafka-1:9092,kafka-2:9092,kafka-3:9092
    Topics      k8s-logs
    Timestamp_Key @timestamp
    Retry_Limit   False
```

### Structured logging

At scale, unstructured logs are useless. Enforce JSON everywhere:

```json
{
  "timestamp": "2024-01-15T10:30:45.123Z",
  "level": "ERROR",
  "service": "payment-api",
  "version": "v2.3.1",
  "trace_id": "4f8a9b2c1d3e5f6a",
  "span_id": "7b8c9d0e",
  "user_id": "usr_123456",
  "message": "Payment processing failed",
  "error": "stripe: card declined",
  "duration_ms": 342,
  "http_method": "POST",
  "http_path": "/v1/payments",
  "http_status": 402
}
```

**What to always include:**

- `timestamp` (RFC3339 with milliseconds)
- `level` (DEBUG, INFO, WARN, ERROR, FATAL)
- `service` and `version`
- `trace_id` and `span_id` (for correlation)
- `message` (human-readable)
- Structured error context (not string concatenation)

### Log levels and sampling

```
FATAL  ──── 100% sampled, immediate alert
ERROR  ──── 100% sampled, alert if sustained
WARN   ──── 100% sampled, no alert (monitor trend)
INFO   ──── 10% sampled in production (high volume)
DEBUG  ──── 0% in production (toggle per-service)
TRACE  ──── 0% in production (only local dev)
```

**Dynamic log-level adjustment without restart:**

```bash
# Spring Boot Actuator
curl -X POST http://service:8080/actuator/loggers/com.example.payments \
  -H 'Content-Type: application/json' \
  -d '{"configuredLevel": "DEBUG"}'

# Kubernetes — use a ConfigMap + env var reloader
kubectl set env deployment/payment-api LOG_LEVEL=DEBUG
```

### Retention policy

```
Hot (0-7 days)    → Elasticsearch SSD  → full text search, fast queries
Warm (7-30 days)  → Elasticsearch HDD  → searchable, slower
Cold (30-90 days) → S3 / GCS           → queryable via Athena/BigQuery
Archive (90d+)    → Glacier            → compliance only, restore-to-read
```

---

## 6. Distributed Tracing

### OpenTelemetry collector pipeline

```
┌────────────────────────────────────────────────────────────┐
│                  Application Services                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │
│  │ Service A│  │ Service B│  │ Service C│  │  DB      │ │
│  │ (OTLP)  │  │ (OTLP)  │  │ (OTLP)  │  │ (OTLP)  │ │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘ │
└───────┼──────────────┼──────────────┼──────────────┼───────┘
        └──────────────┴──────────────┴──────────────┘
                                │
                    ┌───────────▼───────────┐
                    │  OTel Collector       │
                    │  (receive, process,   │
                    │   batch, export)      │
                    └───────────┬───────────┘
                                │
                    ┌───────────▼───────────┐
                    │  Grafana Tempo        │
                    │  (or Jaeger)          │
                    │  trace storage        │
                    └───────────────────────┘
```

### OTel Collector configuration

```yaml
# otel-collector-config.yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318

processors:
  batch:
    timeout: 1s
    send_batch_size: 1024

  tail_sampling:
    decision_wait: 10s
    num_traces: 100000
    expected_new_traces_per_sec: 10000
    policies:
      - name: errors-policy
        type: status_code
        status_code: { status_codes: [ERROR] }
      - name: slow-traces
        type: latency
        latency: { threshold_ms: 500 }
      - name: probabilistic-sample
        type: probabilistic
        probabilistic: { sampling_percentage: 1 } # 1% of normal traces

exporters:
  otlp/tempo:
    endpoint: tempo:4317
    tls:
      insecure: true

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [batch, tail_sampling]
      exporters: [otlp/tempo]
```

### Trace sampling strategies

| Strategy      | Use case                    | Cost   | Coverage  |
| ------------- | --------------------------- | ------ | --------- |
| Head sampling | Simple, early decision      | Low    | Biased    |
| Tail sampling | Keep errors + slow traces   | Medium | Good      |
| Probabilistic | Uniform random % of traces  | Low    | Uniform   |
| Rate-limiting | N traces/second per service | Medium | Even      |
| Adaptive      | Dynamic based on error rate | High   | Excellent |

**Recommended: Tail sampling with error + latency policies + 1% probabilistic.**

### Trace-to-log correlation

```python
# Python example — inject trace context into log fields
import logging
from opentelemetry import trace

def get_logger(name: str) -> logging.Logger:
    logger = logging.getLogger(name)
    return logger

class TraceContextFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        span = trace.get_current_span()
        if span.is_recording():
            ctx = span.get_span_context()
            record.trace_id = format(ctx.trace_id, '032x')
            record.span_id = format(ctx.span_id, '016x')
        else:
            record.trace_id = ''
            record.span_id = ''
        return True
```

This ensures every log line emitted within a traced request carries `trace_id` and `span_id`,
enabling a direct link from Grafana Loki log line → Tempo trace visualization.

---

## 7. Alerting Philosophy

### Symptom-based vs cause-based alerting

```
WRONG (cause-based):
  alert: CPUHigh
  expr: cpu_usage > 80%
  → Fires constantly, often not actionable

CORRECT (symptom-based):
  alert: HighErrorRate
  expr: http_error_rate > 1%
  → Users are experiencing errors RIGHT NOW
```

**The test:** "Is a user impacted?" If no, it's not an alert — it's a dashboard metric.

### Alert severity levels

| Severity | SLA impact | Response time | Channel          | Example                      |
| -------- | ---------- | ------------- | ---------------- | ---------------------------- |
| P1/CRIT  | Yes, now   | 5 minutes     | PagerDuty + call | Service down, >5% error rate |
| P2/HIGH  | Imminent   | 30 minutes    | PagerDuty        | Latency p99 > 2s             |
| P3/WARN  | Potential  | Next business | Slack            | Disk >80%, pod restarts      |
| P4/INFO  | No         | Sprint        | Ticket           | Deprecated API used          |

### Prometheus alert rules

```yaml
# alert-rules.yaml
groups:
  - name: service_slos
    rules:
      # Symptom: users see errors
      - alert: HighErrorRate
        expr: |
          (
            sum by (job) (rate(http_requests_total{status=~"5.."}[5m]))
            /
            sum by (job) (rate(http_requests_total[5m]))
          ) > 0.01
        for: 2m
        labels:
          severity: critical
          team: platform
        annotations:
          summary: 'High error rate on {{ $labels.job }}'
          description: |
            Error rate is {{ $value | humanizePercentage }} over the last 5m.
            Threshold: 1%
          runbook: 'https://wiki.internal/runbooks/high-error-rate'
          dashboard: 'https://grafana.internal/d/service-overview'

      # Symptom: users experience slowness
      - alert: HighP99Latency
        expr: |
          histogram_quantile(0.99,
            sum by (job, le) (
              rate(http_request_duration_seconds_bucket[5m])
            )
          ) > 2.0
        for: 5m
        labels:
          severity: high
          team: platform
        annotations:
          summary: 'p99 latency > 2s on {{ $labels.job }}'
          description: 'p99={{ $value | humanizeDuration }}'
          runbook: 'https://wiki.internal/runbooks/high-latency'

      # Cause: disk filling — actionable before user impact
      - alert: DiskWillFillIn4Hours
        expr: |
          predict_linear(
            node_filesystem_free_bytes{mountpoint="/"}[1h], 4 * 3600
          ) < 0
        for: 15m
        labels:
          severity: warning
          team: infra
        annotations:
          summary: 'Disk predicted full in 4h on {{ $labels.instance }}'
          description: 'Mount {{ $labels.mountpoint }} predicted full at current write rate'

  - name: slo_burn_rate
    rules:
      # Multi-window, multi-burn-rate SLO alerting (Google SRE book)
      - alert: SLOBurnRateFast
        expr: |
          (
            job:slo_error_rate:rate1h{job="payment-api"} > (14.4 * 0.001)
            and
            job:slo_error_rate:rate5m{job="payment-api"} > (14.4 * 0.001)
          )
        labels:
          severity: critical
          slo: payment_api_availability
        annotations:
          summary: 'Fast burn rate — SLO budget depleting rapidly'
          description: 'Burning 2% of 30-day error budget per hour (full budget exhausted in 50 hours at 14.4x)'
```

### AlertManager routing

```yaml
# alertmanager.yaml
global:
  resolve_timeout: 5m
  pagerduty_url: 'https://events.pagerduty.com/v2/enqueue'

route:
  group_by: ['alertname', 'job', 'severity']
  group_wait: 30s
  group_interval: 5m
  repeat_interval: 4h
  receiver: 'slack-default'

  routes:
    - match:
        severity: critical
      receiver: pagerduty-platform
      continue: true # also notify Slack

    - match:
        severity: critical
        team: database
      receiver: pagerduty-dba

    - match:
        severity: warning
      receiver: slack-warnings

receivers:
  # Alertmanager does not expand env vars in YAML; mount secret files instead
  - name: pagerduty-platform
    pagerduty_configs:
      - service_key_file: '/etc/alertmanager/secrets/pagerduty_platform_key'
        description: '{{ .CommonAnnotations.summary }}'
        details:
          runbook: '{{ .CommonAnnotations.runbook }}'
          dashboard: '{{ .CommonAnnotations.dashboard }}'

  - name: slack-warnings
    slack_configs:
      - api_url_file: '/etc/alertmanager/secrets/slack_webhook_url'
        channel: '#alerts-warnings'
        title: '{{ .CommonAnnotations.summary }}'
        text: '{{ .CommonAnnotations.description }}'
        actions:
          - type: button
            text: 'Runbook'
            url: '{{ .CommonAnnotations.runbook }}'
          - type: button
            text: 'Dashboard'
            url: '{{ .CommonAnnotations.dashboard }}'

inhibit_rules:
  # If service is down, suppress latency alerts for same service
  - source_match:
      alertname: ServiceDown
    target_match_re:
      alertname: HighP99Latency|HighErrorRate
    equal: ['job']
```

### Alert fatigue prevention checklist

- Every alert has a runbook link
- Every alert requires a human action (if not, convert to dashboard)
- Alerts use `for:` duration to avoid flapping (minimum 2m for critical, 5m for warning)
- Inhibition rules suppress child alerts when parent fires
- Dead-man's-switch alert verifies the alerting pipeline is alive
- Monthly alert review: delete any alert that fired >20 times without action

---

## 8. Synthetic Monitoring

### Blackbox Exporter probes

```yaml
# blackbox.yaml
modules:
  http_2xx:
    prober: http
    timeout: 10s
    http:
      valid_http_versions: ['HTTP/1.1', 'HTTP/2.0']
      valid_status_codes: [200, 201, 204]
      method: GET
      follow_redirects: true
      preferred_ip_protocol: ip4
      tls_config:
        insecure_skip_verify: false

  http_post_200:
    prober: http
    http:
      method: POST
      headers:
        Content-Type: application/json
      body: '{"health": "check"}'

  tcp_connect:
    prober: tcp
    timeout: 5s

  tls_expiry:
    prober: http
    http:
      fail_if_not_ssl: true
      tls_config:
        insecure_skip_verify: false
```

**Prometheus scrape config for Blackbox:**

```yaml
scrape_configs:
  - job_name: 'blackbox-http'
    metrics_path: /probe
    params:
      module: [http_2xx]
    static_configs:
      - targets:
          - https://api.example.com/health
          - https://app.example.com
          - https://checkout.example.com/ping
    relabel_configs:
      - source_labels: [__address__]
        target_label: __param_target
      - source_labels: [__param_target]
        target_label: instance
      - target_label: __address__
        replacement: blackbox-exporter:9115
```

**Alerts on probe failures:**

```yaml
- alert: EndpointDown
  expr: probe_success == 0
  for: 2m
  labels:
    severity: critical
  annotations:
    summary: 'Endpoint {{ $labels.instance }} is down'

- alert: SSLCertExpiringIn14Days
  expr: probe_ssl_earliest_cert_expiry - time() < 14 * 24 * 3600
  labels:
    severity: warning
  annotations:
    summary: 'SSL cert for {{ $labels.instance }} expires in < 14 days'
    description: 'Expiry: {{ $value | humanizeDuration }} from now'
```

### Canary deployment verification

```bash
#!/bin/bash
# canary-verify.sh — run after deployment, block promotion on failure

CANARY_HOST="canary.example.com"
STABLE_HOST="stable.example.com"
MAX_ERROR_DELTA=0.005   # canary error rate must be within 0.5% of stable
MAX_LATENCY_RATIO=1.1   # canary p99 must be < 110% of stable

canary_error_rate=$(curl -s "http://prometheus:9090/api/v1/query" \
  --data-urlencode "query=sum(rate(http_requests_total{job=\"canary\",status=~\"5..\"}[5m])) / sum(rate(http_requests_total{job=\"canary\"}[5m]))" \
  | jq -r '.data.result[0].value[1]')

stable_error_rate=$(curl -s "http://prometheus:9090/api/v1/query" \
  --data-urlencode "query=sum(rate(http_requests_total{job=\"stable\",status=~\"5..\"}[5m])) / sum(rate(http_requests_total{job=\"stable\"}[5m]))" \
  | jq -r '.data.result[0].value[1]')

delta=$(echo "$canary_error_rate - $stable_error_rate" | bc -l)

if (( $(echo "$delta > $MAX_ERROR_DELTA" | bc -l) )); then
  echo "FAIL: Canary error rate delta $delta exceeds $MAX_ERROR_DELTA — rolling back"
  exit 1
fi

echo "PASS: Canary within acceptable error rate bounds"
exit 0
```

---

## 9. Infrastructure Monitoring

### node_exporter key metrics

```bash
# Install
sudo apt install prometheus-node-exporter
# or via Docker
docker run -d --net="host" --pid="host" -v "/:/host:ro,rslave" \
  quay.io/prometheus/node-exporter --path.rootfs=/host
```

**Essential PromQL for infrastructure:**

```promql
# CPU utilization per host
100 - (avg by (instance) (
  rate(node_cpu_seconds_total{mode="idle"}[5m])
) * 100)

# Memory available percentage
(node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes) * 100

# Disk I/O utilization (% of time disk was busy)
rate(node_disk_io_time_seconds_total{device!~"dm-.*"}[5m]) * 100

# Filesystem usage
(1 - node_filesystem_free_bytes / node_filesystem_size_bytes) * 100

# Network saturation: receive bandwidth
rate(node_network_receive_bytes_total{device!="lo"}[5m]) * 8  # bits/sec

# Open file descriptor usage
node_filefd_allocated / node_filefd_maximum

# System load vs CPU count
node_load5 / count without (cpu, mode) (node_cpu_seconds_total{mode="idle"})
```

### Disk fill prediction

```promql
# Time until disk full at current consumption rate
predict_linear(node_filesystem_free_bytes{mountpoint="/data"}[6h], 7 * 24 * 3600)
```

```yaml
# Tiered disk alerts
- alert: DiskUsageHigh
  expr: (1 - node_filesystem_free_bytes / node_filesystem_size_bytes) > 0.80
  for: 5m
  labels:
    severity: warning

- alert: DiskUsageCritical
  expr: (1 - node_filesystem_free_bytes / node_filesystem_size_bytes) > 0.90
  for: 2m
  labels:
    severity: critical

- alert: DiskPredictedFull24h
  expr: predict_linear(node_filesystem_free_bytes[2h], 24 * 3600) < 0
  for: 10m
  labels:
    severity: high
```

### CloudWatch integration (AWS)

```yaml
# cloudwatch-exporter config for EC2/RDS/ELB
region: us-east-1
metrics:
  - aws_namespace: AWS/EC2
    aws_metric_name: CPUUtilization
    aws_dimensions: [InstanceId]
    aws_statistics: [Average, Maximum]
    period_seconds: 60

  - aws_namespace: AWS/RDS
    aws_metric_name: DatabaseConnections
    aws_dimensions: [DBInstanceIdentifier]
    aws_statistics: [Average]
    period_seconds: 60

  - aws_namespace: AWS/ApplicationELB
    aws_metric_name: TargetResponseTime
    aws_dimensions: [LoadBalancer, TargetGroup]
    aws_statistics: [p50, p95, p99]
    period_seconds: 60
    aws_extended_statistics:
      - p50
      - p95
      - p99
```

---

## 10. Building On-Call Dashboards

### The 4 Golden Signals

Defined by Google SRE — the minimum viable dashboard for any service:

```
┌──────────────────────────────────────────────────────────────────────────┐
│                     SERVICE OVERVIEW: payment-api                        │
│                                                                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │
│  │   LATENCY   │  │   TRAFFIC   │  │   ERRORS    │  │ SATURATION  │  │
│  │             │  │             │  │             │  │             │  │
│  │  p50: 45ms  │  │  1,234 RPS  │  │  0.12%      │  │  CPU: 42%   │  │
│  │  p95: 120ms │  │             │  │  ████████   │  │  Mem: 68%   │  │
│  │  p99: 340ms │  │  ▁▃▅▇▆▅▄▃  │  │  (GREEN)    │  │  Queue: 12  │  │
│  │             │  │             │  │             │  │             │  │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘  │
└──────────────────────────────────────────────────────────────────────────┘
```

**PromQL for each golden signal:**

```promql
# Latency — histogram quantiles
histogram_quantile(0.99,
  sum by (le) (rate(http_request_duration_seconds_bucket{job="$service"}[5m]))
)

# Traffic — request rate
sum(rate(http_requests_total{job="$service"}[5m]))

# Errors — error ratio
sum(rate(http_requests_total{job="$service", status=~"5.."}[5m]))
/ sum(rate(http_requests_total{job="$service"}[5m]))

# Saturation — highest bottleneck
max by (instance) (
  (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes))
)
```

### Dependency map panel

Use the Node Graph panel in Grafana to visualize service dependencies with health status.
Drive it from OpenTelemetry span data via Tempo or from a custom service catalog metric:

```promql
# Edge weight: request rate between services
sum by (source, destination) (
  rate(service_to_service_requests_total[5m])
)
```

### On-call dashboard layout

```
┌─────────────────────────────────────────────────────────────────────┐
│ Row 1: Active Alerts + SLO burn rate budget remaining               │
├─────────────────────────────────────────────────────────────────────┤
│ Row 2: 4 Golden Signals (traffic, latency, errors, saturation)      │
├─────────────────────────────────────────────────────────────────────┤
│ Row 3: Dependency health map + downstream error rates               │
├─────────────────────────────────────────────────────────────────────┤
│ Row 4: Infrastructure — CPU, memory, disk, network per host group   │
├─────────────────────────────────────────────────────────────────────┤
│ Row 5: Recent deployments timeline + config changes                 │
├─────────────────────────────────────────────────────────────────────┤
│ Row 6: Links: Runbooks | Logs | Traces | Post-mortem template       │
└─────────────────────────────────────────────────────────────────────┘
```

### Runbook linking pattern

Every alert annotation must have a `runbook` link. Structure runbooks as:

```markdown
# HighErrorRate Runbook

## Impact

Users are receiving 5xx errors. Check SLO dashboard for budget remaining.

## Triage Steps

1. Identify which endpoints are erroring:
   `rate(http_requests_total{status=~"5.."}[5m]) by (endpoint)`
2. Check recent deployments in deployment timeline
3. Check downstream dependencies for elevated errors
4. Review error logs: `{job="payment-api"} |= "ERROR" | json`

## Escalation

- If fix not found in 15m: escalate to service owner via PagerDuty
- If data integrity risk: escalate to DBA immediately
```

---

## 11. Real-World Monitoring Architecture (5000-Host Platform)

### Scale parameters

| Parameter                  | Value                 |
| -------------------------- | --------------------- |
| Total hosts                | 5,000                 |
| Kubernetes pods            | ~30,000               |
| Active time series         | ~2,000,000            |
| Metrics ingestion rate     | ~150,000 samples/sec  |
| Log volume                 | ~2 TB/day             |
| Trace volume               | ~500 GB/day (sampled) |
| Prometheus scrape interval | 15s                   |
| Long-term retention        | 13 months (S3)        |

### Full architecture

```
                        INSTRUMENTATION LAYER
┌──────────────────────────────────────────────────────────────────────┐
│  K8s Pods         Bare Metal Hosts       Managed Services (AWS)      │
│  (OTLP SDK)       (node_exporter)        (CloudWatch Exporter)       │
└──────┬───────────────────┬─────────────────────┬─────────────────────┘
       │                   │                     │
       ▼                   ▼                     ▼
                    COLLECTION LAYER
┌──────────────────────────────────────────────────────────────────────┐
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                    Prometheus Shards                         │   │
│  │                                                             │   │
│  │  Shard A (region-1a)   Shard B (region-1b)   Shard C (1c) │   │
│  │  ~700K series          ~700K series           ~600K series │   │
│  │  2x replicas each (HA)                                     │   │
│  └─────────────────────────┬───────────────────────────────────┘   │
│                             │ remote_write                          │
│                             ▼                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │              Grafana Mimir (multi-tenant TSDB)               │  │
│  │  Ingester × 6    Querier × 4    Compactor × 2               │  │
│  │  Rule evaluator  Store gateway (reads from S3)               │  │
│  └──────────────────────────┬───────────────────────────────────┘  │
│                             │                                       │
│                             ▼                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │              S3 Object Store (13mo retention)                │  │
│  │  Parquet blocks, 2h granularity, lifecycle policy            │  │
│  └──────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘

                         LOGS LAYER
┌──────────────────────────────────────────────────────────────────────┐
│  Fluent Bit (DaemonSet, 5000 agents)                                 │
│     → Kafka (6 brokers, 3x replication, 72h retention)              │
│        → Logstash (enrichment, routing)                              │
│           → Elasticsearch (7-day hot/warm)                          │
│           → Loki (structured logs, label-indexed, cheaper)          │
│           → S3 (cold archive via Index Lifecycle Management)         │
└──────────────────────────────────────────────────────────────────────┘

                        TRACES LAYER
┌──────────────────────────────────────────────────────────────────────┐
│  OTel Collectors (10 instances, load-balanced)                       │
│     → Tail sampling (keep errors + latency > 500ms + 1% of rest)   │
│        → Grafana Tempo (object store backend, S3)                   │
│           → 7-day retention, trace-to-metrics, trace-to-logs        │
└──────────────────────────────────────────────────────────────────────┘

                      VISUALIZATION & ALERTING
┌──────────────────────────────────────────────────────────────────────┐
│  Grafana (3 instances, HA)                                           │
│     Datasources: Mimir, Loki, Tempo, Elasticsearch                  │
│     Dashboards: 200+ provisioned via GitOps                         │
│                                                                      │
│  Alertmanager (3 instances, clustered)                               │
│     → PagerDuty (P1/P2)                                             │
│     → Slack (P3/P4)                                                 │
│     → OpsGenie (escalation policies)                                │
└──────────────────────────────────────────────────────────────────────┘
```

### Resource sizing (approximate)

| Component             | Instances | CPU  | Memory | Storage          |
| --------------------- | --------- | ---- | ------ | ---------------- |
| Prometheus shards     | 6         | 4c   | 32 GB  | 500 GB NVMe each |
| Mimir ingesters       | 6         | 8c   | 64 GB  | 200 GB SSD each  |
| Mimir queriers        | 4         | 4c   | 16 GB  | —                |
| Grafana               | 3         | 2c   | 8 GB   | —                |
| Alertmanager          | 3         | 1c   | 4 GB   | —                |
| Kafka brokers         | 6         | 8c   | 32 GB  | 4 TB HDD each    |
| Elasticsearch data    | 12        | 8c   | 64 GB  | 4 TB SSD each    |
| Tempo                 | 4         | 4c   | 16 GB  | S3 backend       |
| OTel collectors       | 10        | 4c   | 8 GB   | —                |
| Fluent Bit (per host) | 5000      | 0.1c | 128 MB | —                |

### Operational runbook: responding to 2M series alert

```bash
# 1. Identify which job is causing the explosion
curl -s http://mimir:9090/api/v1/status/tsdb \
  | jq '.data.seriesCountByMetricName | to_entries | sort_by(-.value) | .[0:10]'

# 2. Check label cardinality for that metric
curl -s "http://mimir:9090/api/v1/label/__name__/values" | \
  jq -r '.data[]' | while read m; do
    series=$(curl -s "http://mimir:9090/api/v1/series?match[]=$m&start=$(date -d '5min ago' +%s)&end=$(date +%s)" | jq '.data | length')
    [ "$series" -gt 10000 ] && echo "$series $m"
  done | sort -rn

# 3. Find which labels are high-cardinality
curl -s "http://mimir:9090/api/v1/labels" | jq -r '.data[]' | while read label; do
  count=$(curl -s "http://mimir:9090/api/v1/label/$label/values" | jq '.data | length')
  echo "$count $label"
done | sort -rn | head -20

# 4. Drop high-cardinality labels via metric_relabel_configs
# Add to prometheus scrape config:
#   metric_relabel_configs:
#     - source_labels: [__name__]
#       regex: 'offending_metric.*'
#       action: drop
```

### SLO budget tracking

```promql
# Error budget remaining (30-day rolling window)
# SLO: 99.9% availability = 0.1% error budget

(
  1 - (
    sum(rate(http_requests_total{job="payment-api", status=~"5.."}[30d]))
    /
    sum(rate(http_requests_total{job="payment-api"}[30d]))
  )
) / 0.001  # divide by error budget (1 - SLO)
-- returns: 1.0 = 100% budget remaining, 0.0 = exhausted
```

---

## Quick Reference: Key Commands

```bash
# Prometheus — query via API
curl 'http://prometheus:9090/api/v1/query?query=up'
curl 'http://prometheus:9090/api/v1/query_range?query=rate(http_requests_total[5m])&start=2024-01-01T00:00:00Z&end=2024-01-01T01:00:00Z&step=60'

# Reload Prometheus config (no restart)
curl -X POST http://prometheus:9090/-/reload

# Check Alertmanager status
amtool alert query --alertmanager.url=http://alertmanager:9093
amtool silence add alertname=Watchdog --duration=2h --comment="Maintenance window"

# Grafana — import dashboard via API
curl -X POST http://admin:admin@grafana:3000/api/dashboards/db \
  -H 'Content-Type: application/json' \
  -d @dashboard.json

# Elasticsearch — check index health
curl http://elasticsearch:9200/_cat/indices?v&s=store.size:desc | head -20
curl http://elasticsearch:9200/_cat/shards?v | grep UNASSIGNED

# Kafka — check consumer lag (log pipeline health)
kafka-consumer-groups.sh --bootstrap-server kafka:9092 \
  --describe --group logstash-consumer

# Loki — query logs
logcli query '{job="payment-api"} |= "ERROR" | json | level="ERROR"' \
  --from="2024-01-15T10:00:00Z" --to="2024-01-15T11:00:00Z" \
  --limit=100
```

---

## Interview Cheat Sheet

| Question                              | Key Answer                                                       |
| ------------------------------------- | ---------------------------------------------------------------- |
| "How do you handle 2M time series?"   | Sharding + federation + Thanos/Mimir + cardinality governance    |
| "Why does my alert keep flapping?"    | Missing `for:` duration, metric too volatile — use longer window |
| "Logs vs metrics for alerting?"       | Metrics for alerting (fast), logs for root cause (slow)          |
| "How do you prevent alert fatigue?"   | Symptom-based, inhibition rules, mandatory runbooks, reviews     |
| "What's tail sampling?"               | Decide to keep/drop trace AFTER seeing full span (errors/slow)   |
| "RED vs USE?"                         | RED = services (requests), USE = resources (infrastructure)      |
| "How do you correlate logs + traces?" | Inject trace_id into log fields via OTel context propagation     |
| "Disk prediction in Prometheus?"      | `predict_linear(metric[window], seconds_to_project)`             |
| "How to reduce Prometheus costs?"     | Recording rules, drop unused metrics, cardinality audits         |
| "What are the 4 golden signals?"      | Latency, Traffic, Errors, Saturation                             |
