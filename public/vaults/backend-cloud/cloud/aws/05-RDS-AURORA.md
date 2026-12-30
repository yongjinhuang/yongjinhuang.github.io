# Amazon RDS & Aurora

RDS (Relational Database Service) is a managed service that handles the undifferentiated heavy lifting of running relational databases: provisioning, patching, backups, failover, and replication. You pick the engine, instance size, and storage -- AWS operates the rest. **Aurora** is Amazon's cloud-native relational engine, compatible with MySQL and PostgreSQL but re-architected for the cloud with a distributed storage layer that provides significantly better performance, availability, and scalability than standard RDS instances.

---

## Supported Engines

| Engine         | RDS | Aurora                  |
| -------------- | --- | ----------------------- |
| **PostgreSQL** | Yes | Yes (Aurora PostgreSQL) |
| **MySQL**      | Yes | Yes (Aurora MySQL)      |
| **MariaDB**    | Yes | No                      |
| **Oracle**     | Yes | No                      |
| **SQL Server** | Yes | No                      |

Choose Aurora when you want PostgreSQL or MySQL compatibility with higher performance and availability. Choose standard RDS when you need Oracle, SQL Server, MariaDB, or want to avoid Aurora's pricing model.

---

## What Makes Aurora Different

Aurora is not just "RDS but faster." It has a fundamentally different architecture:

- **Distributed storage layer**: Data is automatically replicated **6 copies across 3 Availability Zones**
- **Storage auto-scales**: Grows in 10 GB increments up to 128 TB, no pre-provisioning needed
- **5x MySQL throughput, 3x PostgreSQL throughput** (AWS benchmarks -- real gains are workload-dependent, but the architecture genuinely helps)
- **Continuous backup to S3**: No performance impact from backups
- **Instant crash recovery**: Redo log replay happens at the storage layer, not the database instance
- **Up to 15 read replicas** (vs 5 for standard RDS) with sub-10ms replica lag

### Aurora Storage Architecture

```html preview title="Aurora Storage Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Aurora Storage Architecture</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Aurora Storage Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 540" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-rds-aurora-0-0-title 05-rds-aurora-0-0-desc">
        <title id="05-rds-aurora-0-0-title">Aurora Storage Architecture</title>
        <desc id="05-rds-aurora-0-0-desc">Architecture diagram for Aurora Storage Architecture illustrating relationships across Aurora Writer Instance, AZ-1 Shared Storage (Copy 1, Copy 2), AZ-2 Shared Storage (Copy 3, Copy 4), AZ-3 Shared Storage (Copy 5, Copy</desc>
        <defs>
          <pattern id="05-rds-aurora-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-rds-aurora-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-rds-aurora-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-rds-aurora-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-rds-aurora-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-rds-aurora-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 436,112 V 124 Q 436,132 428,132 H 272 Q 264,132 264,140 V 208" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#05-rds-aurora-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 482,112 V 145 Q 482,148 479,148 H 479 Q 476,148 476,151 V 208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-rds-aurora-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 528,112 V 156 Q 528,164 536,164 H 688 Q 696,164 696,172 V 208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-rds-aurora-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 268,276 V 288 Q 268,296 276,296 H 411 Q 419,296 419,304 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-rds-aurora-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,276 V 304 Q 488,312 480,312 H 480 Q 472,312 472,320 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-rds-aurora-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 700,276 V 320 Q 700,328 692,328 H 533 Q 525,328 525,336 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-rds-aurora-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 436,112 V 124 Q 436,132 428,132 H 272 Q 264,132 264,140 V 208"/>
        <rect class="dd-mask" x="300" y="139" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="350" y="148" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4/6 WRITE QUORUM</text>
        <rect class="dd-mask" x="484" y="172" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="534" y="181" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4/6 WRITE QUORUM</text>
        <rect class="dd-mask" x="562" y="145" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="612" y="154" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4/6 WRITE QUORUM</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Aurora Writer Instance">
          <rect class="dd-mask" x="384" y="48" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="48" width="196" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="408" y="63" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="482" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Aurora Writer Instance</text>
          <text class="dd-wm-accent" x="572" y="106" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: AZ-1 Shared Storage, AZ-2 Shared Storage, AZ-3 Shared Storage">
          <rect class="dd-mask" x="176" y="208" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="176" y="208" width="176" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="184" y="214" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="202" y="223" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="264" y="245" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AZ-1 Shared Storage</text>
          <text class="dd-txt-muted" x="264" y="263" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Copy 1, Copy 2)</text>
          <rect class="dd-mask" x="392" y="208" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="392" y="208" width="176" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="400" y="214" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="418" y="223" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="245" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AZ-2 Shared Storage</text>
          <text class="dd-txt-muted" x="480" y="263" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Copy 3, Copy 4)</text>
          <rect class="dd-mask" x="608" y="208" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="608" y="208" width="176" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="616" y="214" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="634" y="223" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="696" y="245" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AZ-3 Shared Storage</text>
          <text class="dd-txt-muted" x="696" y="263" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Copy 5, Copy 6)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Up to 15 Low-Lag Reader Replicas">
          <rect class="dd-mask" x="368" y="372" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="372" width="224" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="378" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="394" y="387" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="410" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Up to 15 Low-Lag Reader</text>
          <text class="dd-txt-ink" x="480" y="425" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Replicas</text>
          <text class="dd-txt-muted" x="480" y="443" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Share underlying storage volume)</text>
        </g>
        <line class="dd-rule" x1="40" y1="488" x2="920" y2="488" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="504" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="516" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="524" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="160" y="516" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="524" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

Writes succeed as long as 4 of 6 copies acknowledge. Reads succeed with 3 of 6. This means Aurora can tolerate losing an entire AZ plus one additional copy and still serve reads.

---

## Instance Classes

| Class Family        | Use Case                                    | Example        |
| ------------------- | ------------------------------------------- | -------------- |
| **db.r6g / db.r7g** | Memory-optimized (production workloads)     | db.r7g.2xlarge |
| **db.m6g / db.m7g** | General purpose (balanced workloads)        | db.m7g.xlarge  |
| **db.t4g / db.t3**  | Burstable (dev/test, low-traffic)           | db.t4g.medium  |
| **db.x2g**          | Memory-intensive (large in-memory datasets) | db.x2g.xlarge  |

**Graviton instances (g suffix)** offer ~20% better price-performance than Intel equivalents. Use them unless your engine or extension has an ARM compatibility issue.

---

## High Availability

### Multi-AZ Deployments (Standard RDS)

- **Synchronous** standby replica in a different AZ
- Automatic failover on primary failure (~60 seconds for DNS propagation)
- Standby is **not** available for read traffic -- it is purely for failover
- One-click enable; increases cost by ~2x

### Multi-AZ for Aurora

- Aurora is inherently Multi-AZ because of the 6-copy storage layer
- Add Aurora Replicas in different AZs for both read scaling and failover
- Failover promotes a replica in **~30 seconds** (faster than standard RDS)
- Use **failover tiers** (priority 0-15) to control which replica gets promoted

### Read Replicas

| Feature             | RDS Read Replicas              | Aurora Replicas                  |
| ------------------- | ------------------------------ | -------------------------------- |
| Max count           | 5                              | 15                               |
| Replication         | Asynchronous (binlog/WAL)      | Shared storage layer (~10ms lag) |
| Failover target     | Manual promotion               | Automatic failover               |
| Cross-region        | Yes                            | Yes (Aurora Global Database)     |
| Independent scaling | Yes (different instance class) | Yes                              |

```bash
# Create an Aurora read replica
aws rds create-db-instance \
  --db-instance-identifier my-aurora-reader \
  --db-cluster-identifier my-aurora-cluster \
  --engine aurora-mysql \
  --db-instance-class db.r7g.large
```

---

## Storage

### Standard RDS Storage

| Type          | Use Case                              | IOPS                                    |
| ------------- | ------------------------------------- | --------------------------------------- |
| **gp3**       | General purpose, most workloads       | Baseline 3,000 IOPS, scalable to 16,000 |
| **io1 / io2** | I/O-intensive (OLTP, large databases) | Up to 256,000 IOPS                      |
| **magnetic**  | Legacy, do not use                    | Low                                     |

**Storage auto-scaling**: RDS can automatically increase storage when usage exceeds a threshold. Set a max limit to control costs.

### Aurora Storage

Aurora storage is completely different -- it is a shared, distributed, log-structured storage system. You do not choose a storage type. It auto-scales from 10 GB to 128 TB. You pay only for what you use.

---

## Backups and Recovery

### Automated Backups

- Retention period: 1-35 days (default 7)
- Continuous, incremental backups to S3
- No performance impact for Aurora; slight I/O impact for standard RDS during backup window

### Manual Snapshots

- Persist until you explicitly delete them (not subject to retention period)
- Can be shared across accounts or copied across Regions
- Use for pre-migration or pre-major-upgrade safety nets

### Point-in-Time Recovery (PITR)

Restore to any second within the backup retention window. Creates a **new** DB instance (does not restore in-place).

```bash
# Restore to a specific point in time
aws rds restore-db-instance-to-point-in-time \
  --source-db-instance-identifier my-db \
  --target-db-instance-identifier my-db-restored \
  --restore-time "2024-06-15T10:30:00Z"

# Take a manual snapshot
aws rds create-db-snapshot \
  --db-instance-identifier my-db \
  --db-snapshot-identifier my-db-pre-migration

# List snapshots
aws rds describe-db-snapshots --db-instance-identifier my-db
```

---

## Parameter Groups and Option Groups

### Parameter Groups

Database configuration (e.g., `max_connections`, `shared_buffers`, `innodb_buffer_pool_size`). Applied at the cluster level (Aurora) or instance level (RDS).

```bash
# Create a custom parameter group
aws rds create-db-parameter-group \
  --db-parameter-group-name my-pg16-params \
  --db-parameter-group-family postgres16 \
  --description "Custom PostgreSQL 16 parameters"

# Modify a parameter
aws rds modify-db-parameter-group \
  --db-parameter-group-name my-pg16-params \
  --parameters "ParameterName=max_connections,ParameterValue=500,ApplyMethod=pending-reboot"
```

Some parameters require a reboot; others apply immediately. Always check `ApplyMethod`.

### Option Groups

Engine-specific features (Oracle TDE, SQL Server native backup, etc.). Less commonly used with PostgreSQL/MySQL.

---

## RDS Proxy

A fully managed database proxy that sits between your application and RDS/Aurora.

**Why use it:**

- **Connection pooling**: Reuses database connections. Critical for Lambda (each invocation opens a new connection)
- **IAM authentication**: Authenticate to the database using IAM roles instead of passwords
- **Faster failover**: Reduces failover time by maintaining connections to the standby and transparently routing traffic

```
Lambda Functions (100s of concurrent) --> RDS Proxy --> Aurora (max_connections = 500)
```

Without RDS Proxy, 1,000 concurrent Lambda invocations = 1,000 database connections = dead database.

```bash
aws rds create-db-proxy \
  --db-proxy-name my-proxy \
  --engine-family POSTGRESQL \
  --auth Description="IAM auth",AuthScheme=SECRETS,SecretArn=arn:aws:secretsmanager:...,IAMAuth=REQUIRED \
  --role-arn arn:aws:iam::123456789012:role/rds-proxy-role \
  --vpc-subnet-ids subnet-abc subnet-def
```

---

## Aurora Serverless v2

Scales compute capacity up and down automatically based on workload. You set a minimum and maximum ACU (Aurora Capacity Unit) range.

| Feature                 | Detail                             |
| ----------------------- | ---------------------------------- |
| Scaling granularity     | 0.5 ACU increments                 |
| Min ACU                 | 0.5 (effectively scales near zero) |
| Max ACU                 | 256                                |
| Scale-up time           | Seconds                            |
| Mixing with provisioned | Yes, same cluster can have both    |

**Good for:** Dev/test environments, unpredictable workloads, off-hours scaling. **Not ideal for:** Consistently high, latency-sensitive production loads where provisioned instances give more predictable performance.

```bash
aws rds create-db-cluster \
  --db-cluster-identifier my-serverless-cluster \
  --engine aurora-mysql \
  --engine-version 8.0.mysql_aurora.3.04.0 \
  --serverless-v2-scaling-configuration MinCapacity=0.5,MaxCapacity=16 \
  --master-username admin \
  --master-user-password "$(aws secretsmanager get-random-password --output text)"
```

---

## Performance Insights

Built-in performance monitoring that helps you identify the SQL queries and wait events consuming the most database resources.

- **Top SQL**: See which queries consume the most CPU, I/O, or time
- **Wait events**: Understand what the database is waiting on (lock contention, I/O, network)
- **DB load**: Visualize active sessions vs. max vCPUs
- Free tier retains 7 days of data; paid tier retains up to 2 years

Enable it -- there is no reason not to. The overhead is negligible.

```bash
aws rds modify-db-instance \
  --db-instance-identifier my-db \
  --enable-performance-insights \
  --performance-insights-retention-period 731
```

---

## Security

### Encryption at Rest

- Uses AWS KMS (customer-managed or AWS-managed key)
- Must be enabled at creation time -- **you cannot encrypt an existing unencrypted instance in-place**
- Workaround: take a snapshot, copy it with encryption, restore from the encrypted snapshot

### Encryption in Transit

- SSL/TLS connections -- enforce via parameter group (`rds.force_ssl = 1` for PostgreSQL)
- Download the RDS CA bundle and configure your client to verify it

### IAM Database Authentication

- Authenticate to MySQL and PostgreSQL using IAM roles instead of passwords
- Short-lived tokens (15-minute lifetime)
- Best combined with RDS Proxy for connection management

```bash
# Generate an IAM auth token
aws rds generate-db-auth-token \
  --hostname my-db.cluster-xxxxx.us-east-1.rds.amazonaws.com \
  --port 5432 \
  --username iam_user
```

### Network Isolation

- Always deploy in a **private subnet** within a VPC
- Use **security groups** to restrict access to specific CIDR blocks or other security groups
- Never expose RDS to the public internet in production

---

## Common CLI Commands

```bash
# Create a standard RDS instance
aws rds create-db-instance \
  --db-instance-identifier my-postgres \
  --engine postgres \
  --engine-version 16.3 \
  --db-instance-class db.r7g.large \
  --allocated-storage 100 \
  --storage-type gp3 \
  --master-username admin \
  --master-user-password "$DB_PASSWORD" \
  --multi-az \
  --vpc-security-group-ids sg-xxxxx

# Describe instances
aws rds describe-db-instances --db-instance-identifier my-postgres

# Modify an instance (e.g., scale up)
aws rds modify-db-instance \
  --db-instance-identifier my-postgres \
  --db-instance-class db.r7g.xlarge \
  --apply-immediately

# Create a snapshot
aws rds create-db-snapshot \
  --db-instance-identifier my-postgres \
  --db-snapshot-identifier my-postgres-snapshot

# Delete an instance (skip final snapshot for dev)
aws rds delete-db-instance \
  --db-instance-identifier my-dev-db \
  --skip-final-snapshot

# Reboot (applies pending parameter changes)
aws rds reboot-db-instance --db-instance-identifier my-postgres
```

---

## Common Gotchas

| Gotcha                                        | Detail                                                                                                                                                                                                                          |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Storage auto-scaling cannot shrink**        | Once storage grows, it never decreases. Over-provisioning is permanent.                                                                                                                                                         |
| **Multi-AZ failover takes ~60s**              | DNS TTL propagation. Your app must handle transient connection errors and retry.                                                                                                                                                |
| **Maintenance windows**                       | AWS applies patches during your maintenance window. Set it to low-traffic hours. Defer if needed, but do not skip indefinitely.                                                                                                 |
| **Major version upgrades need planning**      | Test on a snapshot clone first. Some upgrades require downtime. Aurora blue/green deployments help.                                                                                                                             |
| **Cannot encrypt an existing instance**       | Must snapshot -> copy with encryption -> restore. Plan encryption from day one.                                                                                                                                                 |
| **Read replica lag**                          | Standard RDS replicas use async replication. Under write-heavy loads, lag can be minutes. Aurora replicas share storage, so lag is typically <10ms.                                                                             |
| **max_connections scales with instance size** | Tiny instances (db.t4g.micro) may have max_connections as low as 40. Know your limits before deploying.                                                                                                                         |
| **Aurora I/O costs**                          | Aurora charges per million I/O requests. For very I/O-intensive workloads, this can exceed the cost savings from not provisioning storage. Aurora I/O-Optimized pricing eliminates per-I/O charges for a higher instance price. |
| **Blue/Green deployments**                    | Use RDS Blue/Green Deployments for major upgrades. It creates a staging environment that mirrors production, lets you test, then switches over with minimal downtime.                                                           |
| **Snapshot restore creates a new instance**   | PITR and snapshot restores always create a new endpoint. Your app config must be updated (or use RDS Proxy / Route 53 CNAME).                                                                                                   |
