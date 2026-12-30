# Legacy Rescue, Shadow Traffic & Zero-Downtime Surgery

Taking over an undocumented, revenue-critical monolith is **live open-heart surgery**, not greenfield software engineering. The original authors have left, the architecture wiki describes a topology from four years ago, the test suite is either missing or mocked into irrelevance, and the database holds billions of rows backing live financial or operational state. Yet the business cannot afford a freeze, a "big-bang rewrite," or a single minute of unscheduled downtime.

Every successful legacy rescue obeys three non-negotiable operational invariants:

1. **Runtime Truth Supersedes Documentation**: Treat source code comments, ERDs, and tribal lore as unverified hypotheses. Only kernel syscalls, distributed traces, wire traffic, and database query digests define what the system actually does.
2. **Freeze Behavior Before Changing Structure**: Under **Hyrum's Law**, once an API or batch job has enough callers, *every* observable behavior—including rounding quirks, silent `NULL` coercions, and HTTP `200 OK` payloads containing error strings—becomes an implicit contract. Capture and pin existing behavior before moving a single line of business logic.
3. **Lossless, Sub-Minute Reversibility**: Across every migration step $t \in [t_0, t_{\text{done}}]$, rolling back from the new system ($v_{\text{new}}, S_{\text{new}}$) to the legacy system ($v_{\text{old}}, S_{\text{old}}$) must never discard customer writes committed during the forward window:

$$
\forall t \in [t_0, t_{\text{done}}]: \quad \text{Compat}(v_{\text{old}}, S_t) \;\land\; \text{Compat}(v_{\text{new}}, S_t) \;\land\; \Delta_{\text{write\_loss}}(v_{\text{new}} \to v_{\text{old}}) = 0
$$

```html preview title="Legacy Rescue, Shadow Traffic & Zero-Downtime Surgery"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Legacy Rescue, Shadow Traffic &amp; Zero-Downtime Surgery</title>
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
      --motion-total: 3360ms;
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
      max-width: 1824px;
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
    svg { display: block; width: 100%; min-width: 1824px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Developer Craft</p>
    <h1>Legacy Rescue, Shadow Traffic &amp; Zero-Downtime Surgery</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1824 384" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-legacy-rescue-shadow-traffic-and-0-title 04-legacy-rescue-shadow-traffic-and-0-desc">
        <title id="04-legacy-rescue-shadow-traffic-and-0-title">Legacy Rescue, Shadow Traffic &amp; Zero-Downtime Surgery</title>
        <desc id="04-legacy-rescue-shadow-traffic-and-0-desc">Architecture diagram for Legacy Rescue, Shadow Traffic &amp; Zero-Downtime Surgery illustrating relationships across Phase 0: Runtime Archaeology eBPF / APM / SQL Digests, Phase 1: Seam Extraction Feathers Seam Model, Phase </desc>
        <defs>
          <pattern id="04-legacy-rescue-shadow-traffic-and-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-legacy-rescue-shadow-traffic-and-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-legacy-rescue-shadow-traffic-and-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-legacy-rescue-shadow-traffic-and-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-legacy-rescue-shadow-traffic-and-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-legacy-rescue-shadow-traffic-and-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 220,166 H 240 V 170 H 312" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-legacy-rescue-shadow-traffic-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 524,162 H 538 Q 544,162 544,168 V 168 Q 544,174 550,174 H 616" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-legacy-rescue-shadow-traffic-and-0-arrow)"/>
        <path class="dd-line-accent" d="M 840,158 H 852 Q 860,158 860,166 V 170 Q 860,178 868,178 H 932" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-legacy-rescue-shadow-traffic-and-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 1136,166 H 1228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-legacy-rescue-shadow-traffic-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 1460,166 H 1474 Q 1480,166 1480,172 V 172 Q 1480,178 1486,178 H 1552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-legacy-rescue-shadow-traffic-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 1552,154 H 1504 Q 1496,154 1496,146 V 112 Q 1496,104 1488,104 H 884 Q 876,104 876,112 V 146 Q 876,154 884,154 H 932" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#04-legacy-rescue-shadow-traffic-and-0-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 840,158 H 852 Q 860,158 860,166 V 170 Q 860,178 868,178 H 932"/>
        <rect class="dd-mask" x="1136" y="85" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1186" y="94" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">INSTANT LOSSLES…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Phase 0: Runtime Archaeology">
          <rect class="dd-mask" x="48" y="124" width="172" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="48" y="124" width="172" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="56" y="130" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="70" y="139" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="134" y="162" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Phase 0: Runtime</text>
          <text class="dd-txt-ink" x="134" y="177" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Archaeology</text>
          <text class="dd-txt-muted" x="134" y="195" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">eBPF / APM / SQL Digests</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Phase 1: Seam Extraction">
          <rect class="dd-mask" x="312" y="132" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="312" y="132" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="320" y="138" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="334" y="147" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="418" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Phase 1: Seam Extraction</text>
          <text class="dd-txt-muted" x="418" y="187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Feathers Seam Model</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Phase 2: Behavior Pinning">
          <rect class="dd-mask" x="616" y="132" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="616" y="132" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="624" y="138" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="638" y="147" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="728" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Phase 2: Behavior Pinning</text>
          <text class="dd-txt-muted" x="728" y="187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Characterization &amp; Golden Masters</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Phase 3: Dark Launch &amp; Shadow">
          <rect class="dd-mask" x="932" y="124" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="932" y="124" width="204" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="940" y="130" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="956" y="139" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="1034" y="162" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Phase 3: Dark Launch &amp;</text>
          <text class="dd-txt-ink" x="1034" y="177" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shadow</text>
          <text class="dd-txt-muted" x="1034" y="195" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Envoy Mirror + Diff Comparator</text>
          <text class="dd-wm-accent" x="1128" y="202" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Phase 4: Billion-Row Migration">
          <rect class="dd-mask" x="1228" y="124" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1228" y="124" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1236" y="130" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1250" y="139" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1344" y="162" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Phase 4: Billion-Row</text>
          <text class="dd-txt-ink" x="1344" y="177" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Migration</text>
          <text class="dd-txt-muted" x="1344" y="195" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Expand-Contract + Outbox + Backfill</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Phase 5: Progressive Cutover">
          <rect class="dd-mask" x="1552" y="124" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="1552" y="124" width="216" height="84" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="1560" y="130" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1578" y="139" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="1660" y="162" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Phase 5: Progressive</text>
          <text class="dd-txt-ink" x="1660" y="177" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cutover</text>
          <text class="dd-txt-muted" x="1660" y="195" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Canary 1% -&gt; 100% + Reverse-Sync</text>
        </g>
        <line class="dd-rule" x1="40" y1="332" x2="1784" y2="332" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="348" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="360" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="150" y="360" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="360" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-optional" x="385" y="360" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="405" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>6</span> of 6</span>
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

## 1. Phase 0 Archaeology: Mapping Runtime Truth & Breaking Dependency Tangles

Before refactoring a single class or adding a database index, spend the first two weeks executing **Phase 0 Archaeology (运行时考古)**—constructing a verified empirical map of live traffic, hidden dependencies, phantom database writers, and dead code paths. In almost every ten-year-old monolith, **80–95% of production traffic traverses fewer than 15% of endpoints and tables**, while the remaining 85% contains a lethal mixture of genuinely dead code and once-a-quarter compliance or settlement cron jobs.

### Runtime Cartography Matrix

Never rely on a single telemetry source; each observability layer has blind spots that another layer closes.

| Discovery Layer | Primary Tooling | What It Reveals | Classic Blind Spot |
| :--- | :--- | :--- | :--- |
| **Kernel & Socket eBPF** | `bpftrace`, Cilium Hubble, Pixie | Hardcoded partner IPs, uninstrumented DNS lookups, undocumented Redis/SMTP/FTP sockets, file-descriptor leaks | Encrypted TLS payloads without `uprobe` SSL hooks; logical business intent |
| **Distributed APM Traces** | OpenTelemetry, Datadog, Jaeger | End-to-end call graphs, $N+1$ query fan-outs, synchronous RPC chains, tail-latency contributors | Uninstrumented sidecar cron jobs, native C/JNI extensions, head-sampled rare errors |
| **Database Forensics** | `pg_stat_statements`, `auto_explain`, MySQL `performance_schema`, `pt-query-digest` | True table hot spots, dead tables, lock-wait chains, hidden DB triggers, phantom direct-SQL ETL writers | Cache-hit reads that never reach the database; application-layer fan-in callers |
| **Edge & L7 Traffic Heatmaps** | Envoy/Nginx access logs, GoAccess, ClickHouse log tables | Endpoint QPS Pareto curve, status-code distribution, payload sizes, undocumented query parameters & headers | Internal east-west RPCs, message-queue consumers, async batch workers |

### Production Forensics: Uncovering Dead Tables, Lock Contention & Undocumented Sockets

Use read-only catalog forensics and zero-instrumentation kernel probes to ground your rescue roadmap in hard numbers.

<doc-tabs>
<doc-tab title="PostgreSQL Catalog Forensics (SQL)">

```sql
-- 1. Identify truly hot vs. suspected-dead tables (reset stats timestamp matters!)
SELECT
    schemaname || '.' || relname AS table_name,
    pg_size_pretty(pg_total_relation_size(relid)) AS total_size,
    seq_scan,
    idx_scan,
    n_tup_ins + n_tup_upd + n_tup_del AS total_writes,
    n_live_tup,
    n_dead_tup,
    ROUND(100.0 * n_dead_tup / NULLIF(n_live_tup + n_dead_tup, 0), 2) AS dead_pct
FROM pg_stat_user_tables
ORDER BY total_writes DESC, (seq_scan + idx_scan) DESC
LIMIT 30;

-- 2. Surface the top cumulative execution-time & I/O queries via pg_stat_statements (PG 13+)
SELECT
    queryid,
    calls,
    ROUND(total_exec_time::numeric, 1) AS total_ms,
    ROUND(mean_exec_time::numeric, 2) AS mean_ms,
    rows,
    shared_blks_read,
    ROUND(100.0 * shared_blks_hit / NULLIF(shared_blks_hit + shared_blks_read, 0), 2) AS cache_hit_pct,
    LEFT(query, 120) AS query_sample
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 25;

-- 3. Uncover hidden database-enforced coupling: triggers, views & foreign keys
SELECT
    event_object_table AS table_name,
    trigger_name,
    action_timing,
    event_manipulation,
    action_statement
FROM information_schema.triggers
WHERE trigger_schema NOT IN ('pg_catalog', 'information_schema')
ORDER BY event_object_table, trigger_name;
```

</doc-tab>
<doc-tab title="eBPF Outbound Socket Audit (bpftrace)">

```bash
# Audit every outbound IPv4 TCP connection made by a legacy monolith binary or PID
# Catches hardcoded partner IPs, legacy SOAP services, and shadow DB pools without restarting the process.
sudo bpftrace -e '
#include <net/sock.h>
#include <linux/socket.h>

kprobe:tcp_connect /comm == "legacy-billing" && ((struct sock *)arg0)->__sk_common.skc_family == AF_INET/ {
    $sk = (struct sock *)arg0;
    $daddr = ntop($sk->__sk_common.skc_daddr);
    $dport = $sk->__sk_common.skc_dport;
    $dport_host = ($dport >> 8) | (($dport << 8) & 0xff00);
    @outbound_endpoints[comm, pid, $daddr, $dport_host] = count();
}

interval:s:60 {
    time("%Y-%m-%d %H:%M:%S --- Outbound TCP Connect Heatmap ---\n");
    print(@outbound_endpoints);
}
'
```

</doc-tab>
</doc-tabs>

> [!TIP]
> **Watch for `pg_stat_reset()` and Seasonal Cron Jobs**: A table showing `seq_scan = 0 AND total_writes = 0` over 48 hours is *not* confirmed dead. Check `stats_reset` in `pg_stat_database`, inspect `/etc/cron.*`, Kubernetes `CronJob` manifests, Airflow DAGs, and BI warehouse (`Snowflake`/`BigQuery`) CDC connectors before classifying any table as unused.

### Michael Feathers' Seam Model: Breaking Dependency Tangles Safely

Once runtime forensics identify the high-value target module, you hit the classic **Legacy Code Dilemma** articulated by Michael Feathers (*Working Effectively with Legacy Code*): *to change code safely you need tests, but to put tests in place you often have to change the code*.

The escape hatch is the **Seam Model (接缝模型)**:

- **Seam**: A place in a codebase where you can alter behavior **without editing in that place**.
- **Enabling Point**: The specific locus where you make the decision to route execution down behavior $A$ (production) or behavior $B$ (test stub / shadow candidate).

| Seam Type | Mechanism | Enabling Point | Ideal Rescue Scenario |
| :--- | :--- | :--- | :--- |
| **Object Seam** | Polymorphism / interface injection / subclass override | Constructor argument, factory method, or DI container | Decoupling business rules from `Clock.now()`, global DB handles, or payment SDKs |
| **Link Seam** | Dynamic linker (`LD_PRELOAD`), classpath/module resolution, Go build tags (`//go:build`), Node/TS module mocks | Build/linker command line or test runner config | Interposing on static C/C++/Java singletons you cannot modify yet |
| **Preprocessing Seam** | C/C++ `#ifdef` macro substitution or compile-time conditional flags | Compiler `-D` flags | Legacy embedded/C++ monoliths with deeply nested static calls |
| **Network / Process Seam** | Envoy sidecar, PgBouncer/ProxySQL, DNS override, HTTP egress proxy | Routing table, proxy config, or environment variable | Strangling an opaque binary or proprietary runtime without recompiling it |

When a 2,000-line legacy service calls `GlobalDbPool.query()` and `Date.now()` inline inside a billing calculation, do not attempt a clean hexagonal rewrite on Day 1. Apply the minimal mechanical edit—**Extract and Override Call** or **Parameterize Constructor with Legacy Default**—so existing callers require zero edits while tests gain a deterministic seam:

```typescript
// BEFORE: Untestable monolith handler coupled to wall-clock time and static singleton DB
export class LegacyInvoiceEngine {
  async calculateInvoice(accountId: string): Promise<Invoice> {
    const now = new Date(); // Non-deterministic wall clock
    const account = await GlobalDbSingleton.fetchAccount(accountId); // Hardwired prod DB
    const taxRate = await LegacyTaxSoapClient.lookup(account.zipCode); // Live SOAP call
    // ... 600 lines of undocumented rounding, proration & discount precedence ...
    return buildInvoice(account, taxRate, now);
  }
}

// AFTER: Minimal Object Seam via default-parameterized collaborator interface (zero caller breakage)
export interface InvoiceSeam {
  now(): Date;
  fetchAccount(accountId: string): Promise<AccountRecord>;
  lookupTaxRate(zipCode: string): Promise<number>;
}

const defaultProdSeam: InvoiceSeam = {
  now: () => new Date(),
  fetchAccount: (id) => GlobalDbSingleton.fetchAccount(id),
  lookupTaxRate: (zip) => LegacyTaxSoapClient.lookup(zip),
};

export class LegacyInvoiceEngine {
  constructor(private readonly seam: InvoiceSeam = defaultProdSeam) {}

  async calculateInvoice(accountId: string): Promise<Invoice> {
    const now = this.seam.now();
    const account = await this.seam.fetchAccount(accountId);
    const taxRate = await this.seam.lookupTaxRate(account.zipCode);
    return buildInvoice(account, taxRate, now);
  }
}
```

When adding *new* behavior to a tangled function whose control flow you do not yet trust, prefer **Sprout Method / Sprout Class** (write the new logic in a cleanly tested standalone unit and invoke it via a single surgical hook inside the legacy function) or **Wrap Method** (rename the old method, expose a wrapper with the original signature, and execute new pre/post logic outside the fragile core).

---

## 2. Characterization Tests & Golden-Master Approval Testing

Traditional unit tests verify *intent* ("what the code should do"). On a legacy rescue, intent is unknowable from code inspection alone. Instead, you write **Characterization Tests (特征测试)** and **Golden-Master Approval Tests (黄金样本审批测试)** to document and lock down *actual* behavior—bugs, quirks, and edge cases included.

### Why Bugs Must Be Frozen as Features First

Consider a legacy billing engine that rounds half-cent discounts *down* for `USD` accounts created before 2019, truncates UTF-8 descriptions at 64 bytes rather than 64 code points, and returns HTTP `200 OK` with `{"error_code": "INSUFFICIENT_FUNDS"}` instead of `422`. If you "clean up" those quirks during a migration:

- Downstream accounting reconciliation jobs expecting penny-exact parity fail on Day 1.
- Mobile clients compiled two years ago that parse `200 OK` JSON bodies crash when given `422`.
- You can no longer distinguish **accidental regressions introduced by your refactor** from **intentional behavior fixes**.

**Rule of Surgical Separation**: First achieve **100% bug-for-bug parity** behind a characterization safety net. Only *after* the new architecture owns 100% of traffic should you file explicit, versioned product changes to retire legacy quirks.

### Constructing a High-Coverage Golden-Master Corpus

A Golden-Master test feeds a high-entropy matrix of inputs—combining **scrubbed production traffic replays** with **combinatorial boundary vectors**—into the untouched legacy code and persists the canonicalized outputs (`.approved.json`) in version control.

1. **Production Input Sampling**: Capture 5,000–50,000 representative requests across all active tenant tiers, currencies, locales, and time windows (month-end billing, leap-day February 29, DST spring-forward/fall-back, zero-value and negative adjustments).
2. **Combinatorial Pairwise Expansion**: Generate Cartesian/pairwise combinations of edge flags (`is_enterprise x currency x tax_exempt x promo_code x partial_refund`) to trigger deeply nested legacy `if/else` branches that rarely fire on an average Tuesday.
3. **Deterministic Canonicalization & Scrubbing**: Normalize volatile fields (timestamps, UUIDs, map iteration order, transient request IDs) before hashing or diffing so snapshots never flake.

```typescript
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface ScrubRule {
  readonly pathPattern: RegExp;
  readonly replacement: string;
}

const DEFAULT_SCRUB_RULES: readonly ScrubRule[] = [
  { pathPattern: /\.(createdAt|updatedAt|processedAt|timestamp)$/, replacement: '<ISO_TIMESTAMP>' },
  { pathPattern: /\.(traceId|requestId|correlationId)$/, replacement: '<TRACE_ID>' },
  { pathPattern: /\.idempotencyKey$/, replacement: '<UUID>' },
];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Recursively sorts object keys, normalizes IEEE-754 negative zero (-0 -> 0),
 * and scrubs volatile fields so Golden-Master snapshots are byte-deterministic.
 */
export function canonicalizeForApproval(
  value: unknown,
  currentPath = '$',
  rules: readonly ScrubRule[] = DEFAULT_SCRUB_RULES
): unknown {
  for (const rule of rules) {
    if (rule.pathPattern.test(currentPath)) {
      return rule.replacement;
    }
  }
  if (typeof value === 'number') {
    if (Object.is(value, -0)) return 0;
    return Number.isFinite(value) && !Number.isInteger(value) ? Number(value.toFixed(6)) : value;
  }
  if (typeof value === 'string' && UUID_REGEX.test(value)) {
    return '<UUID_SCRUBBED>';
  }
  if (Array.isArray(value)) {
    return value.map((item, idx) => canonicalizeForApproval(item, `${currentPath}[${idx}]`, rules));
  }
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = canonicalizeForApproval(
        (value as Record<string, unknown>)[key],
        `${currentPath}.${key}`,
        rules
      );
    }
    return sorted;
  }
  return value;
}

export function verifyGoldenMaster(caseName: string, actualPayload: unknown, snapshotDir: string): void {
  const canonical = JSON.stringify(canonicalizeForApproval(actualPayload), null, 2) + '\n';
  const approvedPath = path.join(snapshotDir, `${caseName}.approved.json`);
  const receivedPath = path.join(snapshotDir, `${caseName}.received.json`);

  if (!fs.existsSync(approvedPath)) {
    fs.writeFileSync(receivedPath, canonical, 'utf8');
    throw new Error(`Missing approved master. Inspect and promote: mv ${receivedPath} ${approvedPath}`);
  }

  const approved = fs.readFileSync(approvedPath, 'utf8');
  const hashA = crypto.createHash('sha256').update(approved).digest('hex');
  const hashB = crypto.createHash('sha256').update(canonical).digest('hex');

  if (hashA !== hashB) {
    fs.writeFileSync(receivedPath, canonical, 'utf8');
    throw new Error(
      `Golden-Master drift detected for "${caseName}". Diff: diff -u ${approvedPath} ${receivedPath}`
    );
  }
  if (fs.existsSync(receivedPath)) fs.unlinkSync(receivedPath);
}
```

> [!WARNING]
> **Side-Effect & PII Containment**: Never replay raw production payloads into a characterization runner without two hard barriers: (1) **deterministic PII tokenization** (replace real emails, SSNs, PANs, and OAuth tokens with format-preserving synthetic tokens before writing fixtures to disk/Git), and (2) **egress isolation** (stub or blackhole every external payment gateway, email/SMS provider, and partner webhook so test replays can never charge a real card or spam customers).

---

## 3. Dark Launches & Shadow Traffic Verification

Offline Golden Masters validate known inputs, but production always harbors long-tail request shapes, malformed UTF-8 headers, concurrency races, and stale database rows that never appear in staging fixtures. **Dark Launches (暗发布)** and **Shadow Traffic Verification (影子流量验证)** prove behavioral and performance equivalence against **100% real production entropy** while exposing **0% of users** to candidate defects.

### Dark Launch vs. L7 Shadow Mirroring

- **In-Process Dark Launch (GitHub Scientist Pattern)**: Inside the running monolith (or BFF), execute the legacy path (`control`) and the new path (`candidate`) for the same logical request. Always return `control` to the caller; asynchronously score diffs, latency deltas, and exceptions. Ideal for **Branch by Abstraction** and fine-grained internal domain rewrites.
- **L7 Proxy Shadow Mirroring (Envoy / Nginx)**: Duplicate live HTTP/gRPC traffic at the ingress proxy, forwarding the primary request to `legacy_monolith` and asynchronously firing a copy to `candidate_service_shadow`, completely discarding the shadow response on the wire. Ideal for **Strangler Fig** service extractions, language rewrites (e.g., Ruby/Java $\to$ Go/Rust), and verifying real kernel/connection-pool/GC behavior under production load.

```html preview title="Dark Launch vs. L7 Shadow Mirroring"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dark Launch vs. L7 Shadow Mirroring</title>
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
    <p class="eyebrow">Architecture · Developer Craft</p>
    <h1>Dark Launch vs. L7 Shadow Mirroring</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1080" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-legacy-rescue-shadow-traffic-and-1-title 04-legacy-rescue-shadow-traffic-and-1-desc">
        <title id="04-legacy-rescue-shadow-traffic-and-1-title">Dark Launch vs. L7 Shadow Mirroring</title>
        <desc id="04-legacy-rescue-shadow-traffic-and-1-desc">Architecture diagram for Dark Launch vs. L7 Shadow Mirroring illustrating relationships across Live Client Traffic, Envoy L7 Ingress Proxy, Legacy Monolith Cluster, Shadow Collector / Comparator and 4 related components.</desc>
        <defs>
          <pattern id="04-legacy-rescue-shadow-traffic-and-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-legacy-rescue-shadow-traffic-and-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-legacy-rescue-shadow-traffic-and-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-legacy-rescue-shadow-traffic-and-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-legacy-rescue-shadow-traffic-and-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-legacy-rescue-shadow-traffic-and-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,132 V 149 Q 480,152 483,152 H 483 Q 486,152 486,155 V 196" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-legacy-rescue-shadow-traffic-and-1-arrow)"/>
        <path class="dd-line-muted" d="M 451,260 V 272 Q 451,280 459,280 H 502 Q 510,280 510,288 V 356" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-legacy-rescue-shadow-traffic-and-1-arrow)"/>
        <path class="dd-line-muted" d="M 446,356 V 304 Q 446,296 438,296 H 244 Q 236,296 236,288 V 32 Q 236,24 244,24 H 468 Q 476,24 476,32 V 68" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-legacy-rescue-shadow-traffic-and-1-arrow)"/>
        <path class="dd-line-link" d="M 513,260 V 304 Q 513,312 521,312 H 712 Q 720,312 720,320 V 432 Q 720,440 712,440 H 514 Q 506,440 506,448 V 500" fill="none" stroke="#2e5aa8" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#04-legacy-rescue-shadow-traffic-and-1-arrow-link)"/>
        <path class="dd-line-accent" d="M 464,568 V 580 Q 464,588 456,588 H 372 Q 364,588 364,596 V 656" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-legacy-rescue-shadow-traffic-and-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 470,420 V 448 Q 470,456 462,456 H 462 Q 454,456 454,464 V 500" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#04-legacy-rescue-shadow-traffic-and-1-arrow)"/>
        <path class="dd-line-muted" d="M 516,568 V 596 Q 516,604 524,604 H 598 Q 606,604 606,612 V 648" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-legacy-rescue-shadow-traffic-and-1-arrow)"/>
        <path class="dd-line-muted" d="M 610,732 V 744 Q 610,752 602,752 H 498 Q 490,752 490,760 V 796" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-legacy-rescue-shadow-traffic-and-1-arrow)"/>
        <path class="dd-line-muted" d="M 483,864 V 879 Q 483,884 478,884 H 478 Q 473,884 473,889 V 928" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-legacy-rescue-shadow-traffic-and-1-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 464,568 V 580 Q 464,588 456,588 H 372 Q 364,588 364,596 V 656"/>
        <rect class="dd-mask" x="518" y="312" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="568" y="321" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">100% PRIMARY PA…</text>
        <rect class="dd-mask" x="244" y="154" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="294" y="163" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">AUTHORITATIVE R…</text>
        <rect class="dd-mask" x="563" y="447" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-link" x="613" y="456" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MIRROR POLICY (…</text>
        <rect class="dd-mask" x="462" y="472" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="512" y="481" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ASYNC TEE (SAMP…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Live Client Traffic">
          <rect class="dd-mask" x="392" y="68" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="392" y="68" width="176" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="400" y="74" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="416" y="83" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="111" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Live Client Traffic</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Envoy L7 Ingress Proxy">
          <rect class="dd-mask" x="384" y="196" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="196" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="202" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="408" y="211" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="482" y="239" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Envoy L7 Ingress Proxy</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Legacy Monolith Cluster">
          <rect class="dd-mask" x="376" y="356" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="356" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="362" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="371" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="478" y="399" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Legacy Monolith Cluster</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Shadow Collector / Comparator">
          <rect class="dd-mask" x="396" y="500" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="396" y="500" width="168" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="404" y="506" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="420" y="515" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="538" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shadow Collector /</text>
          <text class="dd-txt-ink" x="480" y="553" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Comparator</text>
          <text class="dd-wm-accent" x="556" y="562" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Candidate Service Cluster, Noise Normalizer">
          <rect class="dd-mask" x="256" y="656" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="256" y="656" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="264" y="662" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="278" y="671" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="364" y="693" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Candidate Service Cluster</text>
          <text class="dd-txt-muted" x="364" y="711" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Dry-Run / Sandboxed Egress)</text>
          <rect class="dd-mask" x="512" y="648" width="188" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="512" y="648" width="188" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="520" y="654" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="534" y="663" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="606" y="687" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Noise Normalizer</text>
          <text class="dd-txt-muted" x="606" y="705" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Timestamps / UUIDs / Float</text>
          <text class="dd-txt-muted" x="606" y="718" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Epsilon)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Deterministic Diff Scorer">
          <rect class="dd-mask" x="372" y="796" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="796" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="802" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="811" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="833" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Deterministic Diff Scorer</text>
          <text class="dd-txt-muted" x="480" y="851" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(P0 / P1 / P2 Severity Buckets)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Prometheus &amp; Diff Warehouse">
          <rect class="dd-mask" x="364" y="928" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="928" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="934" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="943" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="480" y="965" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Prometheus &amp; Diff Warehouse</text>
          <text class="dd-txt-muted" x="480" y="983" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Zero-P0 Gate Verification)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1028" x2="920" y2="1028" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1044" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1056" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1064" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1056" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1064" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1056" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1064" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1056" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1064" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Envoy vs. Nginx Traffic Mirroring Internals

In production, **Envoy** is strongly preferred over **Nginx `ngx_http_mirror_module`** for high-throughput shadow verification:

- **Backpressure Isolation**: Envoy dispatches mirrored requests asynchronously using bounded cluster circuit breakers (`max_connections`, `max_pending_requests`, `max_requests`). If the shadow service hangs or crashes, Envoy immediately drops excess shadow requests (`upstream_rq_pending_overflow`) with **zero latency impact** on the primary user response. In Nginx, mirroring large request bodies (`mirror_request_body on;`) forces full body buffering into memory or disk temp files before proxying, and misconfigured subrequest timeouts can hold worker connections open.
- **Dynamic Fraction Control**: Envoy supports live `runtime_fraction` updates (e.g., `0.1% -> 1% -> 10% -> 100%`) via xDS/runtime filesystem reload without restarting workers or dropping keep-alive connections.
- **Shadow Identification**: Envoy automatically appends `-shadow` to the `Host`/`:authority` header on mirrored traffic (unless `disable_shadow_host_suffix_append: true`), allowing downstream middleware and observability pipelines to unambiguously detect shadow invocations and disable external side effects.

### Production Envoy Shadow Mirroring Configuration (`envoy.yaml`)

```yaml
static_resources:
  listeners:
    - name: ingress_http
      address:
        socket_address: { address: 0.0.0.0, port_value: 8080 }
      filter_chains:
        - filters:
            - name: envoy.filters.network.http_connection_manager
              typed_config:
                "@type": type.googleapis.com/envoy.extensions.filters.network.http_connection_manager.v3.HttpConnectionManager
                stat_prefix: legacy_rescue_ingress
                route_config:
                  name: pricing_strangler_routes
                  virtual_hosts:
                    - name: pricing_api
                      domains: ["*"]
                      routes:
                        # Mirror ONLY idempotent read endpoints first (GET/HEAD)
                        - match:
                            prefix: "/v1/pricing/quote"
                            headers:
                              - name: ":method"
                                string_match: { exact: "GET" }
                          route:
                            cluster: legacy_monolith
                            timeout: 2s
                            request_mirror_policies:
                              - cluster: candidate_pricing_shadow
                                runtime_fraction:
                                  # Ramp 10% (1000 / 10000) dynamically via runtime key without restart
                                  default_value: { numerator: 1000, denominator: TEN_THOUSAND }
                                  runtime_key: "shadow.pricing.mirror_fraction"
                                trace_sampled: false
                        # Write endpoints remain unmirrored until dry-run sandbox + outbox verification
                        - match: { prefix: "/" }
                          route:
                            cluster: legacy_monolith
                            timeout: 5s
                http_filters:
                  - name: envoy.filters.http.router
                    typed_config:
                      "@type": type.googleapis.com/envoy.extensions.filters.http.router.v3.Router

  clusters:
    - name: legacy_monolith
      type: STRICT_DNS
      connect_timeout: 500ms
      lb_policy: LEAST_REQUEST
      load_assignment:
        cluster_name: legacy_monolith
        endpoints:
          - lb_endpoints:
              - endpoint:
                  address:
                    socket_address: { address: legacy-monolith.prod.svc.cluster.local, port_value: 8000 }

    - name: candidate_pricing_shadow
      type: STRICT_DNS
      connect_timeout: 250ms
      lb_policy: ROUND_ROBIN
      # Strict circuit breakers ensure a wedged shadow cluster NEVER leaks memory or stalls Envoy workers
      circuit_breakers:
        thresholds:
          - priority: DEFAULT
            max_connections: 128
            max_pending_requests: 64
            max_requests: 256
            max_retries: 0
      load_assignment:
        cluster_name: candidate_pricing_shadow
        endpoints:
          - lb_endpoints:
              - endpoint:
                  address:
                    socket_address: { address: candidate-pricing.prod.svc.cluster.local, port_value: 8000 }
```

> [!IMPORTANT]
> **Shadowing Write Endpoints Safely**: Never point mirrored `POST`/`PUT`/`DELETE` traffic at a candidate service connected to production databases, payment processors, or Kafka topics. Write-path shadowing requires three explicit defenses: (1) a dedicated shadow database or transaction-rolled-back dry-run executor (`BEGIN; ...; ROLLBACK;` with captured row deltas), (2) an egress network policy (`NetworkPolicy` / Envoy egress proxy) returning synthetic `200 OK` stubs for all third-party webhooks/emails/charges, and (3) a middleware guard that rejects any request carrying the `-shadow` authority suffix unless `SHADOW_SANDBOX_MODE=true` is explicitly enabled in the container environment.

### Scientist-Style Asynchronous Comparator with Noise Normalization & Deterministic Diff Scoring

Raw byte-for-byte comparison of `control` and `candidate` responses produces a 99% false-positive rate due to microsecond timestamp differences, fresh UUIDs, unsorted set arrays, and minor floating-point formatting (`10.5` vs `10.50`). A production comparator separates **execution isolation**, **domain noise normalization**, and **severity-weighted diff scoring**.

<doc-tabs>
<doc-tab title="Go Scientist Comparator (Production)">

```go
package shadow

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"reflect"
	"regexp"
	"sort"
	"time"
)

type DiffSeverity string

const (
	SeverityNone  DiffSeverity = "NONE"
	SeverityNoise DiffSeverity = "NOISE" // Expected volatile fields (timestamps, trace IDs)
	SeverityP2    DiffSeverity = "P2"    // Formatting, ordering, sub-epsilon float jitter
	SeverityP1    DiffSeverity = "P1"    // Missing optional fields, non-critical metadata drift
	SeverityP0    DiffSeverity = "P0"    // Status mismatch, monetary/authz divergence, candidate panic
)

type DiffField struct {
	Path      string       `json:"path"`
	Control   any          `json:"control"`
	Candidate any          `json:"candidate"`
	Severity  DiffSeverity `json:"severity"`
}

type Observation[T any] struct {
	Value    T
	Duration time.Duration
	Err      error
	Panicked bool
}

type DiffReport struct {
	Experiment   string        `json:"experiment"`
	ControlDur   time.Duration `json:"control_duration_ns"`
	CandidateDur time.Duration `json:"candidate_duration_ns"`
	MaxSeverity  DiffSeverity  `json:"max_severity"`
	DiffScore    float64       `json:"diff_score"` // 0.0 = exact normalized parity
	Mismatches   []DiffField   `json:"mismatches,omitempty"`
}

type ExperimentConfig struct {
	Name             string
	CandidateTimeout time.Duration
	FloatEpsilon     float64
	IgnorePaths      map[string]bool
	CriticalPaths    map[string]bool // e.g. "$.total_minor_units", "$.currency", "$.authorized"
	UnorderedArrays  map[string]bool // e.g. "$.eligible_discounts"
	Publish          func(report DiffReport)
}

var (
	reISO8601 = regexp.MustCompile(`^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$`)
	reUUID    = regexp.MustCompile(`(?i)^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`)
)

// Run executes control synchronously on the request critical path and runs candidate
// asynchronously in a bounded, panic-recovered goroutine. Caller latency is NEVER impacted.
func Run[T any](
	ctx context.Context,
	cfg ExperimentConfig,
	controlFn func(context.Context) (T, error),
	candidateFn func(context.Context) (T, error),
) (T, error) {
	cStart := time.Now()
	ctrlVal, ctrlErr := controlFn(ctx)
	ctrlObs := Observation[T]{Value: ctrlVal, Duration: time.Since(cStart), Err: ctrlErr}

	// Detach from caller cancellation so completing the HTTP response does not abort shadow scoring.
	shadowCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), cfg.CandidateTimeout)

	go func() {
		defer cancel()
		candObs := executeSafely(shadowCtx, candidateFn)
		report := compareObservations(cfg, ctrlObs, candObs)
		if cfg.Publish != nil {
			cfg.Publish(report)
		}
	}()

	return ctrlVal, ctrlErr
}

func executeSafely[T any](ctx context.Context, fn func(context.Context) (T, error)) (obs Observation[T]) {
	start := time.Now()
	defer func() {
		obs.Duration = time.Since(start)
		if r := recover(); r != nil {
			obs.Panicked = true
			obs.Err = fmt.Errorf("candidate panic: %v", r)
		}
	}()
	obs.Value, obs.Err = fn(ctx)
	return obs
}

func compareObservations[T any](cfg ExperimentConfig, ctrl, cand Observation[T]) DiffReport {
	report := DiffReport{
		Experiment:   cfg.Name,
		ControlDur:   ctrl.Duration,
		CandidateDur: cand.Duration,
		MaxSeverity:  SeverityNone,
	}

	if cand.Panicked || (ctrl.Err == nil) != (cand.Err == nil) {
		report.MaxSeverity = SeverityP0
		report.DiffScore = 100.0
		report.Mismatches = append(report.Mismatches, DiffField{
			Path:      "$.error",
			Control:   fmt.Sprint(ctrl.Err),
			Candidate: fmt.Sprint(cand.Err),
			Severity:  SeverityP0,
		})
		return report
	}

	ctrlNorm := normalizeValue(toGenericJSON(ctrl.Value), "$", cfg)
	candNorm := normalizeValue(toGenericJSON(cand.Value), "$", cfg)

	var mismatches []DiffField
	diffRecursive("$", ctrlNorm, candNorm, cfg, &mismatches)
	report.Mismatches = mismatches

	severityWeight := map[DiffSeverity]float64{
		SeverityNone: 0, SeverityNoise: 0, SeverityP2: 1, SeverityP1: 10, SeverityP0: 100,
	}
	for _, m := range mismatches {
		report.DiffScore += severityWeight[m.Severity]
		if severityWeight[m.Severity] > severityWeight[report.MaxSeverity] {
			report.MaxSeverity = m.Severity
		}
	}
	return report
}

func toGenericJSON(v any) any {
	raw, _ := json.Marshal(v)
	var out any
	_ = json.Unmarshal(raw, &out)
	return out
}

func normalizeValue(v any, path string, cfg ExperimentConfig) any {
	if cfg.IgnorePaths[path] {
		return "<IGNORED>"
	}
	switch x := v.(type) {
	case string:
		if reISO8601.MatchString(x) {
			return "<TIMESTAMP>"
		}
		if reUUID.MatchString(x) {
			return "<UUID>"
		}
		return x
	case map[string]any:
		out := make(map[string]any, len(x))
		for k, val := range x {
			out[k] = normalizeValue(val, path+"."+k, cfg)
		}
		return out
	case []any:
		out := make([]any, len(x))
		for i, item := range x {
			out[i] = normalizeValue(item, path+"[]", cfg)
		}
		if cfg.UnorderedArrays[path] {
			sort.Slice(out, func(i, j int) bool {
				bi, _ := json.Marshal(out[i])
				bj, _ := json.Marshal(out[j])
				return string(bi) < string(bj)
			})
		}
		return out
	default:
		return v
	}
}

func diffRecursive(path string, a, b any, cfg ExperimentConfig, out *[]DiffField) {
	if fa, okA := a.(float64); okA {
		if fb, okB := b.(float64); okB {
			if math.Abs(fa-fb) <= cfg.FloatEpsilon {
				return
			}
		}
	}
	if reflect.DeepEqual(a, b) {
		return
	}
	mapA, okA := a.(map[string]any)
	mapB, okB := b.(map[string]any)
	if okA && okB {
		keys := map[string]struct{}{}
		for k := range mapA {
			keys[k] = struct{}{}
		}
		for k := range mapB {
			keys[k] = struct{}{}
		}
		for k := range keys {
			diffRecursive(path+"."+k, mapA[k], mapB[k], cfg, out)
		}
		return
	}
	sliceA, okSA := a.([]any)
	sliceB, okSB := b.([]any)
	if okSA && okSB && len(sliceA) == len(sliceB) {
		for i := range sliceA {
			diffRecursive(fmt.Sprintf("%s[%d]", path, i), sliceA[i], sliceB[i], cfg, out)
		}
		return
	}
	sev := SeverityP1
	if cfg.CriticalPaths[path] {
		sev = SeverityP0
	}
	*out = append(*out, DiffField{Path: path, Control: a, Candidate: b, Severity: sev})
}
```

</doc-tab>
<doc-tab title="TypeScript Async Diff Scorer">

```typescript
export interface ShadowPolicy {
  readonly experiment: string;
  readonly timeoutMs: number;
  readonly floatEpsilon: number;
  readonly ignorePaths: ReadonlySet<string>;
  readonly criticalPaths: ReadonlySet<string>;
  readonly onReport: (report: ShadowDiffReport) => void;
}

export interface ShadowDiffReport {
  readonly experiment: string;
  readonly controlMs: number;
  readonly candidateMs: number;
  readonly status: 'MATCH' | 'P2_DRIFT' | 'P1_DRIFT' | 'P0_CRITICAL';
  readonly score: number;
  readonly diffs: Array<{ path: string; control: unknown; candidate: unknown }>;
}

export async function runScientist<T>(
  policy: ShadowPolicy,
  controlFn: () => Promise<T>,
  candidateFn: (signal: AbortSignal) => Promise<T>
): Promise<T> {
  const t0 = performance.now();
  const controlVal = await controlFn();
  const controlMs = performance.now() - t0;

  // Fire-and-forget shadow evaluation bounded by AbortSignal.timeout
  void (async () => {
    const t1 = performance.now();
    const signal = AbortSignal.timeout(policy.timeoutMs);
    try {
      const candidateVal = await candidateFn(signal);
      const candidateMs = performance.now() - t1;
      const diffs = collectNormalizedDiffs('$', controlVal, candidateVal, policy);
      const hasP0 = diffs.some((d) => policy.criticalPaths.has(d.path));
      policy.onReport({
        experiment: policy.experiment,
        controlMs,
        candidateMs,
        status: diffs.length === 0 ? 'MATCH' : hasP0 ? 'P0_CRITICAL' : 'P1_DRIFT',
        score: diffs.reduce((acc, d) => acc + (policy.criticalPaths.has(d.path) ? 100 : 10), 0),
        diffs,
      });
    } catch (err) {
      policy.onReport({
        experiment: policy.experiment,
        controlMs,
        candidateMs: performance.now() - t1,
        status: 'P0_CRITICAL',
        score: 100,
        diffs: [{ path: '$.exception', control: null, candidate: String(err) }],
      });
    }
  })();

  return controlVal;
}

function collectNormalizedDiffs(
  path: string,
  a: unknown,
  b: unknown,
  policy: ShadowPolicy
): Array<{ path: string; control: unknown; candidate: unknown }> {
  if (policy.ignorePaths.has(path)) return [];
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) <= policy.floatEpsilon ? [] : [{ path, control: a, candidate: b }];
  }
  if (Object.is(a, b)) return [];
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
    const out: Array<{ path: string; control: unknown; candidate: unknown }> = [];
    for (let i = 0; i < a.length; i++) {
      out.push(...collectNormalizedDiffs(`${path}[${i}]`, a[i], b[i], policy));
    }
    return out;
  }
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    const out: Array<{ path: string; control: unknown; candidate: unknown }> = [];
    for (const k of keys) {
      out.push(
        ...collectNormalizedDiffs(
          `${path}.${k}`,
          (a as Record<string, unknown>)[k],
          (b as Record<string, unknown>)[k],
          policy
        )
      );
    }
    return out;
  }
  return [{ path, control: a, candidate: b }];
}
```

</doc-tab>
</doc-tabs>

### Quantitative Exit Gate: How Many Shadow Requests Prove Parity?

"We ran shadow traffic for an hour and it looked clean" is not an engineering standard. Treat shadow verification as a binomial hypothesis test. If you observe **zero** `P0` mismatches across $N$ independent production requests, the upper bound on the true residual defect rate $\epsilon$ at confidence level $1 - \alpha$ is governed by:

$$
(1 - \epsilon)^N \le \alpha \implies N \ge \frac{-\ln(\alpha)}{\epsilon}
$$

- To assert with **$99.9\%$ confidence** ($\alpha = 10^{-3}$) that the true `P0` defect rate is below **1 in 1,000,000** ($\epsilon = 10^{-6}$), you must observe:
  $$N \ge \frac{-\ln(0.001)}{10^{-6}} \approx 6.91 \times 10^6 \text{ clean shadowed requests}$$
- **Calendar Coverage Constraint**: Volume alone is insufficient if all $7\text{M}$ requests occurred during a single Tuesday afternoon. Require **both** $N \ge N_{\text{min}}$ **and** continuous zero-`P0` coverage across at least one full business cycle (weekday peak, weekend batch jobs, UTC midnight rollover, and billing/settlement trigger).

---

## 4. Billion-Row Zero-Downtime Schema & Service Migrations

Splitting a multi-terabyte monolith table—for example, migrating a 1.2-billion-row `orders` table ($900\text{ GB}$ including B-tree indexes) to a new schema or extracted microservice—fails catastrophically under naive DDL or application-level dual-writes.

### Why Naive DDL Takes Down Billion-Row Databases

1. **PostgreSQL Lock Queue Amplification**: Even a sub-millisecond metadata `ALTER TABLE` requires an `AccessExclusiveLock`. If a 30-second reporting query currently holds an `AccessShareLock` on `orders`, your `ALTER TABLE` blocks in the lock queue—and **every incoming OLTP `SELECT`, `INSERT`, and `UPDATE` queues behind your waiting `ALTER TABLE`**. Within 5 seconds, connection pools saturate and the entire platform goes dark.
2. **MySQL Metadata Lock (MDL) & Unthrottled Replication Lag**: Running `ALTER TABLE ... ALGORITHM=COPY` locks writes for hours. Even `ALGORITHM=INPLACE` generates massive binlog events that apply **serially** on single-threaded or row-conflicting replicas, spiking `Seconds_Behind_Master` from `0s` to `1,800s` and starving read-replica traffic.
3. **MVCC Write Amplification & Bloat**: Executing a single `UPDATE orders SET amount_minor = amount_dollars * 100;` across $10^9$ rows in PostgreSQL doubles table size on disk, saturates WAL bandwidth, blocks `autovacuum` from reclaiming dead tuples, and risks catastrophic transaction-ID wraparound (`autovacuum_freeze_max_age`).

### Online Schema Migration Tooling Comparison

| Tool / Mechanism | Engine | Core Mechanism | Lock Profile | Replication Lag Protection | Key Operational Pitfall |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`gh-ost`** | MySQL / MariaDB | **Triggerless**: creates `_table_gho`, copies chunks, tails row-based binlog asynchronously, swaps via atomic `RENAME TABLE` | Brief atomic metadata swap with cutover lock sentry | Built-in live throttling via `--max-lag-millis`, `--max-load`, `--critical-load`, & UNIX socket pause | Requires `binlog_format=ROW` and `binlog_row_image=FULL`; cannot migrate tables with incoming foreign keys |
| **`pt-online-schema-change`** | MySQL / MariaDB | **Trigger-based**: attaches synchronous `AFTER INSERT/UPDATE/DELETE` triggers writing to `_table_new` | Brief final `RENAME TABLE` swap | `--max-lag` & `--max-load` pause chunk copy (but **triggers still fire on every live write!**) | Trigger overhead & lock contention on hot rows; incompatible with tables that already define triggers |
| **`pg_repack`** | PostgreSQL | Creates log table + trigger, copies table into clean replacement heap, replays log deltas, swaps catalog entries | Brief `AccessExclusiveLock` only at setup & final catalog swap | Manual/external throttle (`--wait-timeout`, `--no-kill-backend` avoids killing queries) | Requires ~2× free disk space and a `PRIMARY KEY` or `NOT NULL UNIQUE` index; spikes WAL generation |
| **Native Additive DDL + `CONCURRENTLY`** | PostgreSQL 11+ | `ADD COLUMN ... NULL` (metadata-only), `ADD CONSTRAINT ... NOT VALID`, `VALIDATE CONSTRAINT`, `CREATE INDEX CONCURRENTLY` | `AccessExclusiveLock` bounded by `SET lock_timeout = '1500ms'`; scans use `ShareUpdateExclusiveLock` | Controlled by batched keyset backfiller | `CREATE INDEX CONCURRENTLY` can leave `INVALID` index on deadlock/constraint error—must inspect `pg_index.indisvalid` |

```bash
# Example: Production gh-ost invocation for a 1B-row MySQL table with live lag throttling
gh-ost \
  --host="replica-01.prod.internal" \
  --assume-master-host="primary-01.prod.internal" \
  --database="commerce" \
  --table="orders" \
  --alter="ADD COLUMN amount_minor BIGINT NULL, ADD INDEX idx_orders_acct_created (account_id, created_at)" \
  --chunk-size=2000 \
  --max-lag-millis=500 \
  --throttle-control-replicas="replica-02.prod.internal:3306,replica-03.prod.internal:3306" \
  --max-load="Threads_running=30" \
  --critical-load="Threads_running=120" \
  --critical-load-interval-millis=2000 \
  --cut-over=atomic \
  --default-retries=120 \
  --serve-socket-file="/tmp/gh-ost.commerce.orders.sock" \
  --postpone-cut-over-flag-file="/tmp/gh-ost.postpone.flag" \
  --execute
```

### The 4-Step Expand-Contract Pattern & SQL Migration State Machine

Whether refactoring columns inside one database or extracting a full microservice database, govern the lifecycle through an explicit, monotonic **SQL Migration State Machine** rather than ad-hoc Confluence checklists.

<doc-steps>
<doc-step title="Step 1: EXPAND — Non-Blocking Additive Schema & Outbox Setup">

Deploy purely additive DDL (`NULL` columns, new target tables, outbox table, `CONCURRENTLY` indexes, `NOT VALID` check constraints) using strict `lock_timeout` retry loops. Legacy $v_1$ binaries remain 100% oblivious and unaffected.

</doc-step>
<doc-step title="Step 2: DUAL-WRITE & BACKFILL — Transactional Outbox + Fenced Keyset Worker">

Do **not** perform naive application-level dual-writes across two separate databases (a crash between DB-A commit and DB-B write causes permanent silent divergence, and concurrent threads can land writes in inverted order on DB-B). Instead, commit the business mutation and an **outbox event** atomically inside DB-A's local transaction; a CDC connector (Debezium via `pgoutput` logical replication or MySQL row-based binlog) streams ordered mutations to DB-B. Simultaneously, run an **idempotent, keyset-paginated backfiller** fenced by monotonic version/timestamp predicates so historical rows never overwrite newer live CDC writes.

</doc-step>
<doc-step title="Step 3: VERIFY & CUTOVER — Continuous Drift Reconciliation + Progressive Ramp">

Run continuous bucketed checksum audits comparing DB-A and DB-B until drift is identically zero. Ramp reads via dark launch $\to$ shadow diff $\to$ canary cutover. Once writes shift to the new service ($S_{\text{new}}$), activate **Reverse-Sync** back to $S_{\text{legacy}}$ for the entire rollback soak window.

</doc-step>
<doc-step title="Step 4: CONTRACT — Freeze Legacy, Scream Test & Reclaim Storage">

After the rollback horizon closes with zero incidents, disable reverse-sync, run a **7-day read-only Scream Test** on legacy tables/columns (catching forgotten BI queries and cron jobs before data is destroyed), deploy binaries with explicit column lists (never `SELECT *`), and drop legacy columns, triggers, and outbox infrastructure.

</doc-step>
</doc-steps>

### Concrete SQL Migration State Machine, Outbox & Fenced Backfill

```sql
-- =============================================================================
-- 1. Monotonic Migration State Machine (prevents out-of-order phase execution)
-- =============================================================================
CREATE TABLE IF NOT EXISTS schema_migration_fsm (
    migration_id    TEXT PRIMARY KEY,
    phase           TEXT NOT NULL CHECK (phase IN (
                        'EXPAND', 'DUAL_WRITE_BACKFILL', 'SHADOW_VERIFY',
                        'CANARY_CUTOVER', 'REVERSE_SYNC_SOAK', 'CONTRACT_DONE'
                    )),
    cursor_pk       BIGINT NOT NULL DEFAULT 0,
    rows_backfilled BIGINT NOT NULL DEFAULT 0,
    drift_count     BIGINT NOT NULL DEFAULT 0,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================================================
-- 2. Phase 1 EXPAND: Bounded-lock DDL + Transactional Outbox (PostgreSQL)
-- =============================================================================
SET lock_timeout = '1500ms';
SET statement_timeout = '10s';

ALTER TABLE orders ADD COLUMN IF NOT EXISTS amount_minor BIGINT NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS row_version BIGINT NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS outbox_events (
    event_id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    aggregate_type TEXT NOT NULL,
    aggregate_id   BIGINT NOT NULL,
    row_version    BIGINT NOT NULL,
    sync_origin    TEXT NOT NULL CHECK (sync_origin IN ('legacy_monolith', 'new_order_svc')),
    payload        JSONB NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Partial index keeps backfill scans tiny; Debezium tails WAL directly via pgoutput.
-- CRITICAL: Reset statement_timeout = 0 before CONCURRENTLY on a 1B-row table so the
-- 10s DDL timeout above does not kill the build and leave an INVALID index behind!
SET statement_timeout = '0';
SET maintenance_work_mem = '512MB';
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_backfill_null
    ON orders (id) WHERE amount_minor IS NULL;
RESET statement_timeout;
RESET maintenance_work_mem;

-- =============================================================================
-- 3. Phase 2 Fenced Idempotent Backfill Batch (Keyset Pagination — NEVER OFFSET)
-- =============================================================================
-- Executed in a loop by the throttled worker; updates ONLY rows untouched by live writes.
WITH batch AS (
    SELECT id, amount_dollars, row_version
    FROM orders
    WHERE id > $1               -- $1 = last committed cursor_pk
      AND amount_minor IS NULL  -- Fence: skips rows already populated by live dual-write
    ORDER BY id ASC
    LIMIT $2                    -- $2 = adaptive batch size (e.g., 500..5000)
    FOR UPDATE SKIP LOCKED      -- Never block live OLTP transactions holding row locks!
)
UPDATE orders o
SET amount_minor = ROUND(b.amount_dollars * 100)::BIGINT
FROM batch b
WHERE o.id = b.id
  AND o.row_version = b.row_version -- Optimistic fence against concurrent update
  AND o.amount_minor IS NULL
RETURNING o.id;

-- =============================================================================
-- 4. Cross-Service Fenced Upsert (Target DB-B applying CDC or Backfill rows)
-- =============================================================================
INSERT INTO target_orders (id, account_id, amount_minor, source_version, updated_at)
VALUES ($1, $2, $3, $4, $5)
ON CONFLICT (id) DO UPDATE
SET account_id     = EXCLUDED.account_id,
    amount_minor   = EXCLUDED.amount_minor,
    source_version = EXCLUDED.source_version,
    updated_at     = EXCLUDED.updated_at
WHERE target_orders.source_version < EXCLUDED.source_version; -- Monotonic LWW fence!
```

### Adaptive Backfill Throttling & Continuous Drift-Audit Reconciliation

Backfilling $10^9$ rows at reckless speed destroys primary IOPS and saturates replication slots. Treat the backfiller as a closed-loop feedback controller monitoring live database health:

$$
T_{\text{backfill}} = \frac{N_{\text{rows}}}{B / (t_{\text{batch}} + \Delta t_{\text{sleep}})}, \qquad
\Delta t_{\text{sleep}} = \begin{cases}
\Delta t_{\min} & \text{if } L_{\text{WAL}} < 32\text{ MiB} \;\land\; \text{CPU} < 55\% \\
\Delta t \times 2 & \text{if } 32\text{ MiB} \le L_{\text{WAL}} < 128\text{ MiB} \\
\text{PAUSE} & \text{if } L_{\text{WAL}} \ge 128\text{ MiB} \;\lor\; \text{CPU} \ge 75\%
\end{cases}
$$

Query PostgreSQL replica WAL lag before every chunk:

```sql
-- Adaptive throttle probe: returns worst-case replay lag in bytes across all streaming replicas
SELECT
    COALESCE(MAX(pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn)), 0) AS max_replay_lag_bytes,
    COALESCE(MAX(EXTRACT(EPOCH FROM replay_lag)), 0) AS max_replay_lag_sec
FROM pg_stat_replication
WHERE state = 'streaming';
```

To verify that all $10^9$ migrated rows match without pulling terabytes over the network, run a **Continuous Drift-Audit Reconciler (持续漂移校验器)** using range-bucketed 64-bit XOR hashes (a shallow Merkle tree over primary-key intervals):

```sql
-- Compute a deterministic 64-bit order-independent fingerprint per 100,000-ID bucket (PG 14+ for BIT_XOR(bigint)).
-- Wrap nullable columns with COALESCE so NULL values do not turn the concatenation NULL and hide rows from BIT_XOR!
-- Run against read replicas of DB-A and DB-B; drill down ONLY into buckets whose XOR differs!
SELECT
    (id / 100000) AS bucket_id,
    COUNT(*) AS row_count,
    BIT_XOR(
        hashtextextended(
            id::text || '|' || account_id::text || '|' ||
            COALESCE(amount_minor::text, '<NULL>') || '|' ||
            COALESCE(status, '<NULL>'),
            0
        )
    ) AS bucket_checksum
FROM orders
WHERE id >= $1 AND id < $2
  AND updated_at < now() - INTERVAL '30 seconds' -- Exclude in-flight CDC lag window
GROUP BY 1
ORDER BY 1;
```

Whenever a bucket's `row_count` or `bucket_checksum` diverges between $S_{\text{legacy}}$ and $S_{\text{new}}$, the reconciler bisects that 100,000-row range down to the exact primary keys, emits a structured `migration_drift_rows_total` metric (alerting on any systematic root cause such as a missing trigger or timezone cast bug), and re-enqueues the divergent IDs through the fenced upsert pipeline. **Never mask systematic drift by blindly auto-repairing without alerting**—auto-repair hides bugs until cutover day.

---

## 5. Progressive Cutover & Instant Rollback Invariants

The most dangerous moment in any legacy rescue is **not** 0% traffic or 100% traffic—it is **10% to 50% write cutover**. If 50% of customer mutations commit to the new service ($S_{\text{new}}$) and a subtle memory leak or downstream partner incompatibility forces an emergency rollback to the legacy monolith ($S_{\text{legacy}}$), **any write that did not propagate back to $S_{\text{legacy}}$ is permanently orphaned or lost**.

### Reverse-Sync & Loop-Breaking Architecture

To uphold $\Delta_{\text{write\_loss}}(v_{\text{new}} \to v_{\text{old}}) = 0$ across every canary step, establish **asynchronous Reverse-Sync (反向同步)** from $S_{\text{new}} \to S_{\text{legacy}}$ *before* shifting even 1% of write authority:

1. **Authoritative Ownership Partitioning**: Partition write traffic deterministically by **tenant ID** or **account ID** (`hash(account_id) % 100 < canary_pct`), **never randomly per HTTP request**. Per-request randomization breaks read-your-own-writes whenever replication lag exceeds request inter-arrival time.
2. **Bidirectional Ping-Pong Loop Prevention**: If Forward CDC streams $S_{\text{legacy}} \to S_{\text{new}}$ and Reverse CDC streams $S_{\text{new}} \to S_{\text{legacy}}$, an unguarded write bounces infinitely between both databases. Stamp every outbox event or CDC transaction with an immutable **`sync_origin`** marker (or PostgreSQL `pg_replication_origin` / dedicated `sync_service` DB role):
   - Forward CDC ignores any transaction/event where `sync_origin = 'new_order_svc'`.
   - Reverse CDC ignores any transaction/event where `sync_origin = 'legacy_monolith'`.
3. **Sub-Second Kill Switch**: Store the canary cohort table and global `write_authority_mode` in a low-latency dynamic config store (etcd, Consul, LaunchDarkly, or Envoy xDS) cached in memory with $< 500\text{ ms}$ propagation. Flipping `canary_pct = 0` immediately routes all writes back to $S_{\text{legacy}}$, which already holds every recent mutation via Reverse-Sync.

```html preview title="Reverse-Sync & Loop-Breaking Architecture"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reverse-Sync &amp; Loop-Breaking Architecture</title>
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
      max-width: 1380px;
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
    svg { display: block; width: 100%; min-width: 1380px; }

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
    <p class="eyebrow">Architecture · Developer Craft</p>
    <h1>Reverse-Sync &amp; Loop-Breaking Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1380 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-legacy-rescue-shadow-traffic-and-2-title 04-legacy-rescue-shadow-traffic-and-2-desc">
        <title id="04-legacy-rescue-shadow-traffic-and-2-title">Reverse-Sync &amp; Loop-Breaking Architecture</title>
        <desc id="04-legacy-rescue-shadow-traffic-and-2-desc">Architecture diagram for Reverse-Sync &amp; Loop-Breaking Architecture illustrating relationships across Sticky Tenant Router hash(tenant_id) % 100, Legacy Monolith (v_old), New Service (v_new), Legacy DB (S_legacy) and 2 re</desc>
        <defs>
          <pattern id="04-legacy-rescue-shadow-traffic-and-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-legacy-rescue-shadow-traffic-and-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-legacy-rescue-shadow-traffic-and-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-legacy-rescue-shadow-traffic-and-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-legacy-rescue-shadow-traffic-and-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-legacy-rescue-shadow-traffic-and-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 496,155 H 508 Q 516,155 516,147 V 124 Q 516,116 524,116 H 588" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-legacy-rescue-shadow-traffic-and-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 496,177 H 524 Q 532,177 532,185 V 208 Q 532,216 540,216 H 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-legacy-rescue-shadow-traffic-and-2-arrow)"/>
        <path class="dd-line-muted" d="M 792,120 H 804 Q 812,120 812,128 V 173 Q 812,181 820,181 H 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-legacy-rescue-shadow-traffic-and-2-arrow)"/>
        <path class="dd-line-muted" d="M 780,220 H 820 Q 828,220 828,228 V 260 Q 828,268 836,268 H 1084 Q 1092,268 1092,260 V 197 Q 1092,189 1100,189 H 1172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-legacy-rescue-shadow-traffic-and-2-arrow)"/>
        <path class="dd-line-muted" d="M 1072,162 H 1105 Q 1108,162 1108,165 V 165 Q 1108,168 1111,168 H 1172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-legacy-rescue-shadow-traffic-and-2-arrow)"/>
        <path class="dd-line-muted" d="M 1172,147 H 1132 Q 1124,147 1124,139 V 72 Q 1124,64 1116,64 H 852 Q 844,64 844,72 V 151 Q 844,159 852,159 H 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-legacy-rescue-shadow-traffic-and-2-arrow)"/>
        <path class="dd-line-muted" d="M 224,174 H 244 V 171 H 316" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#04-legacy-rescue-shadow-traffic-and-2-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 496,155 H 508 Q 516,155 516,147 V 124 Q 516,116 524,116 H 588"/>
        <rect class="dd-mask" x="936" y="45" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="984" y="54" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REVERSE OUTBOX…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Instant Kill-Switch">
          <rect class="dd-mask" x="48" y="132" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="132" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="138" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="147" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="136" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Instant Kill-Switch</text>
          <text class="dd-txt-muted" x="136" y="187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Set p = 0% (sub-second)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Sticky Tenant Router">
          <rect class="dd-mask" x="316" y="128" width="180" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="316" y="128" width="180" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="324" y="134" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="340" y="143" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="406" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sticky Tenant Router</text>
          <text class="dd-txt-muted" x="406" y="187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">hash(tenant_id) % 100</text>
          <text class="dd-wm-accent" x="488" y="198" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Legacy Monolith (v_old), New Service (v_new)">
          <rect class="dd-mask" x="588" y="84" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="588" y="84" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="596" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="610" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="690" y="127" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Legacy Monolith (v_old)</text>
          <rect class="dd-mask" x="604" y="184" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="604" y="184" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="612" y="190" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="626" y="199" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="692" y="227" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">New Service (v_new)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Legacy DB (S_legacy)">
          <rect class="dd-mask" x="892" y="128" width="180" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="892" y="128" width="180" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="900" y="134" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="914" y="143" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="982" y="177" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Legacy DB (S_legacy)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: New DB (S_new)">
          <rect class="dd-mask" x="1172" y="120" width="152" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1172" y="120" width="152" height="96" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1180" y="126" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1194" y="135" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="1248" y="179" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">New DB (S_new)</text>
        </g>
        <line class="dd-rule" x1="40" y1="348" x2="1340" y2="348" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="364" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="376" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="384" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="376" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="384" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="376" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="384" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Progressive Canary Ramp Runbook ($1\% \to 10\% \to 50\% \to 100\%$)

<doc-steps>
<doc-step title="Stage 0 (0%): Dark Launch, Shadow Proof & Reverse-Sync Dry Run">

Confirm $N \ge -\ln(\alpha)/\epsilon$ shadowed requests with **zero `P0` diffs**, drift audit at **0 unexplainable rows** for 72 consecutive hours, and end-to-end Reverse-Sync verified using synthetic canary test accounts (verify no ping-pong loop in `outbox_events` and `< 250 ms` p99 reverse replication lag).

</doc-step>
<doc-step title="Stage 1 (1%): Internal Dogfood & Synthetic Tenant Cohort">

Route internal staff accounts and low-risk synthetic tenants to $S_{\text{new}}$. Practice one **live rollback drill** ($1\% \to 0\% \to 1\%$) during business hours while actively mutating test orders—proving empirically that rollback preserves 100% of writes and triggers zero alert storms.

</doc-step>
<doc-step title="Stage 2 (10%): Representative Production Slice (24–72h Soak)">

Expand hash bucket to 10% of production tenants. Observe full diurnal traffic curves, garbage collection pauses, connection-pool saturation, cache hit ratios, and third-party API rate limits. Hold for at least one midnight UTC batch/settlement cycle.

</doc-step>
<doc-step title="Stage 3 (50%): Peak-Load Stress & Saturation Validation">

Ramp to 50% during controlled peak hours (never Friday afternoon). Compare side-by-side Golden Signals between the 50% legacy cohort and 50% candidate cohort (`p50/p95/p99` latency, `5xx` rate, DB CPU, IOPS, lock waits). Verify Reverse-Sync throughput scales linearly without queuing under peak write burst.

</doc-step>
<doc-step title="Stage 4 (100% + Rollback Soak): Full Cutover with Hot Reverse-Sync">

Route 100% of traffic to $S_{\text{new}}$, but **keep Reverse-Sync active for the full business rollback horizon** (typically 7–14 days, spanning at least one monthly/weekly billing, invoicing, or partner reconciliation cycle). Any newly discovered edge case still rolls back cleanly in $< 5\text{ seconds}$.

</doc-step>
<doc-step title="Stage 5 (Decommission): Freeze, Scream Test & Contract">

Disable Reverse-Sync. Revoke `INSERT`, `UPDATE`, and `DELETE` privileges from the legacy application role on the retired tables—or route legacy endpoints to return `410 Gone` behind a feature flag—for a **7-day Scream Test (尖叫测试)**. Monitor for unexpected failures from forgotten reporting scripts, partner integrations, or quarterly cron jobs. Only after 7 silent days should you archive a cold Parquet/SQL snapshot to object storage and execute `DROP TABLE` / `DROP COLUMN`.

</doc-step>
</doc-steps>

### Automated Canary Abort Criteria (Hard Guardrails)

Never rely on manual dashboard eyeballing during a ramp. Wire automated canary rollback triggers directly to your telemetry pipeline:

| Signal Category | Exact Metric / Probe | Hard Abort Threshold | Automated Action |
| :--- | :--- | :--- | :--- |
| **Correctness / Error Rate** | `sum(rate(http_requests_total{service="new",code=~"5.."}[2m])) / sum(rate(http_requests_total{service="new"}[2m]))` | $> 0.1\%$ absolute OR $> 2\times$ legacy baseline for 2 consecutive minutes | Immediate kill-switch flip (`canary_pct = 0`) + page on-call |
| **Tail Latency Regression** | `histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket{service="new"}[5m])))` | $> 1.5\times$ legacy `p99` OR exceeds SLO budget for 5 minutes | Halt ramp; auto-rollback if $> 2.0\times$ legacy `p99` |
| **Reverse-Sync Lag** | `max(reverse_sync_lag_seconds{pipeline="new_to_legacy"})` | $> 5\text{ s}$ sustained for 3 minutes (threatens lossless rollback SLA) | Freeze canary progression; rollback if lag exceeds $30\text{ s}$ or DLQ $> 0$ |
| **Data Drift Audit** | `increase(migration_drift_rows_total{severity="P0"}[15m])` | $> 0$ unexplained `P0` financial/state divergences | Immediate rollback (`canary_pct = 0`) + freeze promotion |
| **Sync Loop Detection** | `sum(rate(outbox_events_total{sync_origin="new_order_svc"}[1m])) / clamp_min(sum(rate(http_requests_total{method!="GET"}[1m])), 1)` | Ratio $> 1.2\times$ expected write fan-out (signals replication ping-pong) | Circuit-break reverse-sync consumer + rollback canary |

---

## 6. Legacy Rescue Field Checklist

Before signing off on any surgical cutover of a revenue-critical legacy system, verify every gate below is backed by an artifact rather than verbal assurance:

- [ ] **Phase 0 Runtime Map Complete**: Verified via `pg_stat_statements`, `information_schema.triggers`, eBPF outbound socket trace, and 30-day L7 access-log Pareto heatmap—not legacy wikis.
- [ ] **Characterization Suite Green**: Golden-Master corpus covers top 99% of production payload shapes plus boundary edge cases, with PII scrubbed and all external side effects isolated behind seams.
- [ ] **Shadow Parity Statistically Proven**: Zero `P0` diffs across $N \ge -\ln(\alpha)/\epsilon$ mirrored production requests spanning a full business cycle; Envoy shadow cluster bounded by strict circuit breakers.
- [ ] **Schema Evolution Lock-Safe**: Every DDL guarded by `SET lock_timeout = '1500ms'`, `NOT VALID` constraints, `CONCURRENTLY` index builds, or `gh-ost` lag-throttled cutovers; `SELECT *` eliminated before Phase 4 contraction.
- [ ] **Backfill Idempotent & Throttled**: Keyset pagination (`WHERE id > $cursor`), optimistic version fencing (`source_version < EXCLUDED.source_version`), dynamic WAL/replica-lag pause, and bucketed XOR drift audit at zero unexplained mismatches.
- [ ] **Rollback Empirically Drilled**: Reverse-Sync loop-prevention verified (`sync_origin` filter), sticky tenant routing active, and a live $1\% \to 0\% \to 1\%$ rollback drill executed with verified zero write loss.
