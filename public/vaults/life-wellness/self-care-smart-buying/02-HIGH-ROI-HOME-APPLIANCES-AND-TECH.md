# Buy-It-For-Life & Problem-Solving Products Matrix

Consumer electronics and home appliances are notoriously opaque markets: identical-looking machines vary wildly in internal motor topology, drying thermodynamics, optical physics, and consumable lock-in. Worse, livestreaming influencers routinely promote high-margin gimmicks while hiding structural flaws like missing lint filters, sour-smelling carbon cartridges, or sub-pixel font blur.

This reference manual provides **exact engineering specifications that matter**, **quantitative sizing formulas**, and **marketing IQ-tax traps to avoid** across the ten highest-ROI product categories for a 32-year-old engineer.

> **Navigation**: Overview: [00-README.md](00-README.md) | Previous: [01-SKIN-DENTAL-GROOMING-AND-WARDROBE.md](01-SKIN-DENTAL-GROOMING-AND-WARDROBE.md) | Next: [03-SERVICES-INSURANCE-AND-PERSONAL-FINANCE.md](03-SERVICES-INSURANCE-AND-PERSONAL-FINANCE.md)

---

## Pre-Purchase Infrastructure & Renovation Check

Before ordering major chore appliances, verify physical water supply, drainage height, electrical amperage, and cabinet clearances. Retrofitting a 3-way water tee (`三通角阀`) takes 15 minutes if planned upfront, whereas discovering a missing drain forces years of manual tank dumping.

```html preview title="Pre-Purchase Infrastructure & Renovation Check"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Pre-Purchase Infrastructure &amp; Renovation Check</title>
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
      max-width: 1188px;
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
    svg { display: block; width: 100%; min-width: 1188px; }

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
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>Pre-Purchase Infrastructure &amp; Renovation Check</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1188 848" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-high-roi-home-appliances-and-tech-0-title 02-high-roi-home-appliances-and-tech-0-desc">
        <title id="02-high-roi-home-appliances-and-tech-0-title">Pre-Purchase Infrastructure &amp; Renovation Check</title>
        <desc id="02-high-roi-home-appliances-and-tech-0-desc">Architecture diagram for Pre-Purchase Infrastructure &amp; Renovation Check illustrating relationships across Apartment Infrastructure Check, Kitchen Under-Sink Zone, Balcony or Laundry Niche, Home Office Workstation and 8 r</desc>
        <defs>
          <pattern id="02-high-roi-home-appliances-and-tech-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-high-roi-home-appliances-and-tech-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-high-roi-home-appliances-and-tech-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-high-roi-home-appliances-and-tech-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-high-roi-home-appliances-and-tech-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-high-roi-home-appliances-and-tech-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 508,116 V 128 Q 508,136 500,136 H 318 Q 310,136 310,144 V 212" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-high-roi-home-appliances-and-tech-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 558,116 V 152 H 562 V 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-high-roi-home-appliances-and-tech-0-arrow)"/>
        <path class="dd-line-muted" d="M 608,116 V 160 Q 608,168 616,168 H 798 Q 806,168 806,176 V 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-high-roi-home-appliances-and-tech-0-arrow)"/>
        <path class="dd-line-muted" d="M 266,276 V 288 Q 266,296 258,296 H 182 Q 174,296 174,304 V 452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-high-roi-home-appliances-and-tech-0-arrow)"/>
        <path class="dd-line-muted" d="M 314,276 V 304 Q 314,312 322,312 H 414 Q 422,312 422,320 V 452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-high-roi-home-appliances-and-tech-0-arrow)"/>
        <path class="dd-line-muted" d="M 362,276 V 320 Q 362,328 370,328 H 416 a 6,6 0 0,1 12,0 H 662 Q 670,328 670,336 V 452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-high-roi-home-appliances-and-tech-0-arrow)"/>
        <path class="dd-line-muted" d="M 504,276 V 336 Q 504,344 512,344 H 664 a 6,6 0 0,1 12,0 H 918 Q 926,344 926,352 V 452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-high-roi-home-appliances-and-tech-0-arrow)"/>
        <path class="dd-line-muted" d="M 554,276 V 352 Q 554,360 562,360 H 664 a 6,6 0 0,1 12,0 H 920 a 6,6 0 0,1 12,0 H 1064 Q 1072,360 1072,368 V 564 Q 1072,572 1064,572 H 188 Q 180,572 180,580 V 664" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-high-roi-home-appliances-and-tech-0-arrow)"/>
        <path class="dd-line-muted" d="M 604,276 V 368 Q 604,376 612,376 H 664 a 6,6 0 0,1 12,0 H 920 a 6,6 0 0,1 12,0 H 1080 Q 1088,376 1088,384 V 580 Q 1088,588 1080,588 H 448 Q 440,588 440,596 V 664" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-high-roi-home-appliances-and-tech-0-arrow)"/>
        <path class="dd-line-muted" d="M 774,276 V 384 Q 774,392 782,392 H 920 a 6,6 0 0,1 12,0 H 1066 a 6,6 0 0,1 12,0 H 1096 Q 1104,392 1104,400 V 596 Q 1104,604 1096,604 H 708 Q 700,604 700,612 V 672" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-high-roi-home-appliances-and-tech-0-arrow)"/>
        <path class="dd-line-muted" d="M 838,276 V 400 Q 838,408 846,408 H 920 a 6,6 0 0,1 12,0 H 1066 a 6,6 0 0,1 12,0 H 1082 a 6,6 0 0,1 12,0 H 1112 Q 1120,408 1120,416 V 612 Q 1120,620 1112,620 H 958 Q 950,620 950,628 V 680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-high-roi-home-appliances-and-tech-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 508,116 V 128 Q 508,136 500,136 H 318 Q 310,136 310,144 V 212"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Apartment Infrastructure Check">
          <rect class="dd-mask" x="452" y="48" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="452" y="48" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="460" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="474" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="558" y="86" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Apartment Infrastructure</text>
          <text class="dd-txt-ink" x="558" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Check</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Kitchen Under-Sink Zone, Balcony or Laundry Niche, Home Office Workstat">
          <rect class="dd-mask" x="208" y="212" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="208" y="212" width="204" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="216" y="218" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="232" y="227" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="310" y="255" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kitchen Under-Sink Zone</text>
          <text class="dd-wm-accent" x="404" y="270" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="452" y="212" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="452" y="212" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="460" y="218" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="474" y="227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="558" y="255" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Balcony or Laundry Niche</text>
          <rect class="dd-mask" x="704" y="212" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="704" y="212" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="712" y="218" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="726" y="227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="806" y="255" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Home Office Workstation</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Reserve 3x 10A Grounded Outlets, Install Dual/Triple-Out Angle Valve, 6">
          <rect class="dd-mask" x="72" y="452" width="204" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="72" y="452" width="204" height="100" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="80" y="458" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="94" y="467" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="174" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Reserve 3x 10A Grounded</text>
          <text class="dd-txt-ink" x="174" y="506" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Outlets</text>
          <text class="dd-txt-muted" x="174" y="524" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(RO Purifier + Dishwasher +</text>
          <text class="dd-txt-muted" x="174" y="537" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Disposer/Hot Tap)</text>
          <rect class="dd-mask" x="316" y="452" width="212" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="316" y="452" width="212" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="324" y="458" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="338" y="467" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="422" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Install Dual/Triple-Out</text>
          <text class="dd-txt-ink" x="422" y="506" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Angle Valve</text>
          <text class="dd-txt-muted" x="422" y="524" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Y-Branch Drain Adapter with</text>
          <text class="dd-txt-muted" x="422" y="537" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Check Valve</text>
          <rect class="dd-mask" x="568" y="452" width="204" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="568" y="452" width="204" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="576" y="458" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="590" y="467" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="670" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">600mm Width x 775-800mm</text>
          <text class="dd-txt-ink" x="670" y="506" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Height</text>
          <text class="dd-txt-muted" x="670" y="524" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">for 14-16 Set Under-Counter</text>
          <text class="dd-txt-muted" x="670" y="537" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Dishwasher</text>
          <rect class="dd-mask" x="812" y="452" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="812" y="452" width="228" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="820" y="458" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="834" y="467" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="926" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">10A Dedicated Circuits for</text>
          <text class="dd-txt-ink" x="926" y="506" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Washer + Heat-Pump Dryer</text>
          <text class="dd-txt-muted" x="926" y="524" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Never share cheap power strips on</text>
          <text class="dd-txt-muted" x="926" y="537" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">high loads)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Low Floor Drain + 3/8-inch Water Line, Cabinet Depth 650mm+ so Doors Cl">
          <rect class="dd-mask" x="64" y="664" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="664" width="224" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="72" y="670" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="86" y="679" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="176" y="703" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Low Floor Drain + 3/8-inch</text>
          <text class="dd-txt-ink" x="176" y="718" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Water Line</text>
          <text class="dd-txt-muted" x="176" y="736" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">for Plumbed Robot Vacuum Base</text>
          <text class="dd-txt-muted" x="176" y="749" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Station</text>
          <rect class="dd-mask" x="328" y="664" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="664" width="224" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="336" y="670" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="350" y="679" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="440" y="703" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cabinet Depth 650mm+ so</text>
          <text class="dd-txt-ink" x="440" y="718" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Doors Close Flush</text>
          <text class="dd-txt-muted" x="440" y="736" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Leave 380mm Base Station Door</text>
          <text class="dd-txt-muted" x="440" y="749" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Clearance</text>
          <rect class="dd-mask" x="592" y="672" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="592" y="672" width="216" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="600" y="678" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="614" y="687" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="700" y="710" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Desk Depth 750-800mm+ for</text>
          <text class="dd-txt-ink" x="700" y="725" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">27-32 inch 4K Monitor</text>
          <text class="dd-txt-muted" x="700" y="743" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with 60mm+ VESA C-Clamp Overhang</text>
          <rect class="dd-mask" x="848" y="680" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="848" y="680" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="856" y="686" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="870" y="695" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="950" y="718" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Under-Desk Cable Tray +</text>
          <text class="dd-txt-ink" x="950" y="733" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Surge-Protected PDU</text>
        </g>
        <line class="dd-rule" x1="40" y1="796" x2="1148" y2="796" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="812" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="824" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="832" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="824" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="832" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="275" y="824" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="832" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

---

## 1. Dishwashers (洗碗机): Reclaiming Every Evening After Cooking

Learning Chinese cooking (`中餐烹饪`) hits a brick wall when every stir-fry leaves an oily wok, cutting board, prep bowls, and range-hood grease filters waiting in the sink. A properly sized dishwasher washes at **70–75 deg C** (melting animal fats that 40 deg C handwashing only smears around), uses **60% less water** than running-tap handwashing, and eliminates >99.9% of *H. pylori* and enteric pathogens.

| Parameter | Spec That Actually Matters (Buy This) | Marketing Gimmick / Trap (Avoid This) | Engineering Rationale |
| :--- | :--- | :--- | :--- |
| **Capacity (`套数`)** | **14 to 16+ Sets (`独嵌两用/嵌入式`)** (even if living solo or as a couple!) | 4–6 set countertop boxes or **Ultrasonic Sink Dishwashers (`水槽洗碗机`)** | Small dishwashers fit bowls *only*—leaving you hand-scrubbing woks, soup pots, and range-hood grates (`能洗碗不能洗锅=买了个寂寞`) |
| **Drying Technology** | **Auto-Open Door (`自动开门烘干`)** OR **Zeolite (`晶蕾/沸石吸湿烘干`)** OR **Dual-Fan PTC Hot Air (`双风机热风`)** | **Pure Condensation (`余温冷凝烘干`)** without auto-open or hot-air fan | Pure condensation leaves water droplets on plastic containers and stainless walls, breeding musty odors overnight |
| **Motor & Spray Arms** | **BLDC Dual-Inverter Motor** (`40–55 kPa` water pressure) + **3 Full-Size Spray Arms / Satellite Arm** | Fixed single-speed AC motor (`< 28 kPa`) + tiny corner auxiliary jets marketed as "5-arm" | BLDC varies pressure dynamically (gentle on glassware, high-pressure scouring on burnt casserole bottoms) at `< 44 dB` |
| **Inner Tub Material** | **100% Full Stainless Steel Tub (`全不锈钢一体内胆`, including bottom sump floor)** | Stainless side walls paired with a **polypropylene (PP) plastic bottom floor (`塑料底盘`)** | Plastic bottom plates scratch easily, retain chili-oil grease film, and warp/smell after 3 years of 72 deg C cycles |
| **Storage Ventilation** | **72h–168h Fresh-Air Exchange (`换气抑菌存储`)** + **Tier-1 Water/Energy Label (`一级水效`)** | "UV light sterilization" inside a sealed damp chamber with zero air exchange | UV light cannot reach shadowed bowl undersides; continuous dry airflow prevents bacterial regrowth |
| **Consumables TCO** | **Separate Dish Powder + Rinse Aid + Softening Salt (`洗碗粉 + 漂洗剂 + 软水盐`)** | Proprietary CNY 3.0/piece multi-chamber pods (`高价多合一凝珠`) for every half-load | Bulk dish powder lets you dose 10g for light loads vs 25g for heavy grease at **CNY 0.35/cycle** instead of CNY 3.0 |

**Critical Usage Rules**: Never squirt liquid hand dish-soap (`洗洁精`) into a dishwasher—foam floods the base sensor pan and trips flood protection! Never put seasoned carbon-steel/cast-iron woks, wooden cutting boards, anodized aluminum (oxidizes black!), or gold-rimmed bone china inside.

---

## 2. Heat-Pump Dryers (独立热泵干衣机 vs 洗烘一体机)

Hanging wet laundry across balcony rods blocks living-room daylight, stiffens cotton fibers, and turns miserable during winter cold snaps or southern `梅雨季/回南天`. However, buying the wrong dryer architecture is the #1 home-appliance regret.

| Architecture | Operating Temp | Lint Filtration | Anti-Tangle Drum | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| **Dedicated Heat-Pump Dryer (`独立热泵式烘干机`)** | **52 – 58 deg C** (closed-loop heat-pump compressor) | **Multi-layer fine lint cage (`四重/五重绒毛收集器`)** | **1:1 Bidirectional Rotation (`1:1正反转` + independent fan)** | **GOLD STANDARD** — fluffy towels, zero wool/cotton shrinkage, strips dust mites & pet hair |
| **Condenser Washer-Dryer Combo (`冷凝式洗烘一体机`)** | **85 – 95 deg C** (resistive heating bake) | **NONE** — wet lint sticks inside internal hot-air metal duct | Single-direction fan coupling | **AVOID** — shrinks tees by 1 size, bakes wrinkles in, and rotting wet lint inside the air duct stinks after 12–18 months |
| **Heat-Pump All-in-One (`热泵洗烘一体机`)** | 55 – 60 deg C | Self-flushing lint screen (complex internal plumbing) | Good on >CNY 10k flagships | Acceptable *only* if balcony space physically forbids stacking (`叠放`) |

**Key Buying Specs for Washer + Heat-Pump Dryer Pair**:
- **Dryer**: Insist on **1:1 forward/reverse drum rotation** (cheaper 8:1 unidirectional drums roll bedsheets into a tight knot with a raw wet center!) and **4+ layer lint filtration** covering the condenser fins so you never have to disassemble the base to vacuum wet sludge.
- **Washing Machine**: Don't pay extra for fancy "24 fabric cloud modes" or micro-bubble gimmicks. Pick a **10 kg front-load inverter drum** with reliable mechanical balance, high-temperature drum self-clean (`90°C筒自洁`), and genuine wash ratio `1.08–1.10` (beware inflated `1.20+` claims tested on 3.5-hour marathon cycles).

---

## 3. Auto-Cleaning Robot Vacuums (全自动上下水扫拖机器人)

Walking barefoot on dust-free hardwood/tile floors every day without lifting a broom is transformative—**if and only if the robot maintains itself**.

- **Why Plumbed-In (`自动上下水版`) Beats Water-Tank (`水箱版`)**: Water-tank base stations require hauling heavy clean water in and pouring foul, anaerobic dirty mop sewage into the toilet every 2–3 days. Whenever apartment plumbing allows (balcony washer tap, bathroom vanity, or kitchen sink via thin 1/4" PE tubing), **always choose the auto-water supply & drain kit**.
- **Specs That Matter**:
  1. **Obstacle Avoidance**: `dToF/LDS LiDAR + 3D Structured Light + RGB Camera` (`激光雷达 + 结构光 + 视觉识别`)—prevents eating USB cables, weighing scales, slippers, or pet accidents.
  2. **Hair Anti-Tangle**: Active blade hair-cutting roller (`主动割毛滚刷`) or conical single-ended zero-tangle brush (`气旋导流零缠绕滚刷`) so long hair never jams axles.
  3. **Mop & Base Hygiene**: Pressurized dual-spin mops or **live-water roller mopping (`活水履带/滚筒实时刮洗`)**, **>= 10 mm automatic mop lift** on carpets, **60–75 deg C hot-water mop washing** (cold water cannot dissolve kitchen grease), and **45 deg C hot-air drying**.
- **Trap Warning — Handheld Wet-Dry Floor Scrubbers (`手持洗地机`)**: Unless you have a toddler dropping rice porridge three times a day, handheld floor scrubbers require 20 minutes of manual pushing *plus* cleaning hair/sludge out of the roller housing afterward—most gather dust within 3 months compared to a scheduled robot.

---

## 4. RO Water Purifiers (反渗透净水器)

Boiling municipal tap water kills bacteria but does **not** remove dissolved heavy metals, calcium/magnesium scale (`水垢`), microplastics, PFAS, or disinfection byproducts. Reverse Osmosis ($0.0001\ \mu\text{m}$ pore diameter) strips virtually everything except $\text{H}_2\text{O}$ molecules.

- **Non-Negotiable Specs**:
  1. **Flux >= 800G to 1200G (`出水流速 >= 2.1–3.0 L/min`)**: Fills a 250 mL glass in 5 seconds and a soup pot in 35 seconds without a bulky pressurized storage tank (`无桶大通量`).
  2. **Zero-Stale-Water (`零陈水 / 纯水回流技术`)**: Standard RO membranes experience osmotic ion diffusion when idle overnight, spiking the first morning cup's TDS above `120 ppm`. Pure-water backflushing keeps first-glass TDS below `15–20 ppm`.
  3. **5-Year Filter TCO Math**: Many brands sell an RO machine for CNY 1,299 but lock chipped RO cartridges at CNY 900 every 18 months! Calculate annual cartridge TCO before buying:
     $$\text{Filter TCO}_{\text{annual}} = \frac{C_{\text{PCB}}}{\text{Lifespan}_{\text{PCB}}} + \frac{C_{\text{RO}}}{\text{Lifespan}_{\text{RO}}} \le \text{CNY } 300/\text{year}$$
     Favor long-life DuPont FilmTec / Toray membranes (4–5 yr RO lifespan) or universal 10-inch standard housing builds (`通用滤瓶DIY/开源架构`) if handy.
- **IQ-Tax Traps**: Reject all **"Weakly Alkaline / Hydrogen-Rich / Small-Molecule / Magnetized Functional Water" (`弱碱性水/富氢水/小分子团水/矿化能量石`)** claims—stomach gastric acid sits at pH 1.5, instantly neutralizing any alkaline water, and trace minerals come from vegetables and dairy, not tap water! Also avoid integrated **heating-inside-RO (`净热一体机`)** units where internal heating tanks complicate descaling and double repair rates; pair a rock-solid cold RO purifier with a separate countertop/wall instant hot dispenser (`即热饮水机/管线机`) instead.

---

## 5. Sleep Engineering: Mattresses & Pillows (床垫与枕头)

You spend **one-third of your adult lifespan** unconscious on your mattress and pillow. Waking up with lumbar stiffness means your mattress is too soft (pelvis sinks like a hammock); waking up with shoulder numbness and lower-back air gaps means your mattress is rock-hard.

| Component | Target Biomechanical Spec | Dangerous / Overpriced Trap | Verification Method |
| :--- | :--- | :--- | :--- |
| **Support Core (弹簧层)** | **Independent Pocketed Coils (`独立袋装弹簧`)**, `2.0–2.2 mm` wire gauge (medium-firm `偏硬护脊`, 6.5–7.5/10 firmness) | Cheap linked Bonnell springs (`整网弹簧` squeaks & transfers motion) OR sagging ultra-plush Euro-top | Lie flat on your back for 15 mins in-store: slide flat palm under L4 lumbar curve—snug contact with zero gap and zero pelvic sinking |
| **Comfort Layer (舒适层)** | **2–3 cm Natural Latex (`泰国/斯里兰卡原液 >= 85–90%`)**, perforated memory foam, or washable **3D Air Fiber (`空气纤维`)** | `> 6 cm` thick soft latex (traps heat & sags hips) or synthetic styrene-butadiene latex (`丁苯合成乳胶` smells pungent & crumbles into yellow powder) | Check removable zipper cover (`可拆洗拉链层`—transparent brands let you inspect internal layers directly; sealed mystery mattresses hide cheap glue!) |
| **Firm Fiber Layer (硬质层)** | **Thermal-Bonded Glue-Free Jute (`无胶热压黄麻`)** or **3E Coconut Fiber (`3E环保椰棕`)** | **Urea-Formaldehyde Glued Coir (`胶水压制劣质棕垫`)** | Cheap glued coir slowly off-gasses carcinogenic **formaldehyde (`甲醛`)** for 5–10 years right beneath your nose! |
| **Cervical Pillow (`护颈枕`)** | **Partitioned Ergonomic Pillow** matched to **compressed loft**: `6–8 cm` center neck zone (back sleep) + `9–12 cm` elevated side wings (side sleep) | Overstuffed hotel feather/polyester pillows (`18 cm` uncompressed -> `2 cm` flat pancake, or overly high loft flexing neck forward like looking at phone all night) | In side sleep, nose-bridge-to-sternum line must run **parallel to the mattress**; in back sleep, chin sits neutral (neither tucked to chest nor tilted skyward) |

---

## 6. Workstation: Ergonomic Chairs, Standing Desks & 4K HiDPI

### Ideal Workstation Viewing & Posture Chain

```html preview title="Ideal Workstation Viewing & Posture Chain"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ideal Workstation Viewing &amp; Posture Chain</title>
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
    <p class="eyebrow">Steps · Life Wellness</p>
    <h1>Ideal Workstation Viewing &amp; Posture Chain</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-high-roi-home-appliances-and-tech-1-title 02-high-roi-home-appliances-and-tech-1-desc">
        <title id="02-high-roi-home-appliances-and-tech-1-title">Ideal Workstation Viewing &amp; Posture Chain</title>
        <desc id="02-high-roi-home-appliances-and-tech-1-desc">Steps diagram for Ideal Workstation Viewing &amp; Posture Chain illustrating relationships across Eyes at Arm's Length (60-75 cm) Gaze 10-15 deg downward Top bezel at eye level, Asymmetric Screen Bar Ra 95+ CRI, 500+ Lux on </desc>
        <defs>
          <pattern id="02-high-roi-home-appliances-and-tech-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-high-roi-home-appliances-and-tech-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-high-roi-home-appliances-and-tech-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-high-roi-home-appliances-and-tech-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-high-roi-home-appliances-and-tech-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-high-roi-home-appliances-and-tech-1-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="80" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="976" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Eyes at Arm&#x27;s Length (60-7…">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="192" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="192" y1="128" x2="192" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="192" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="192" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="180" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="192" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Eyes at Arm&#x27;s Length (60-7…</text>
          <text class="dd-txt-muted" x="192" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Gaze 10-15 deg downward · Top bezel</text>
          <text class="dd-txt-muted" x="192" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">at eye level</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Asymmetric Screen Bar">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Asymmetric Screen Bar</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ra 95+ CRI, 500+ Lux on desk · Zero</text>
          <text class="dd-txt-muted" x="416" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">panel reflection</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Shoulders Relaxed Down">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shoulders Relaxed Down</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Elbows 90-100 deg on 4D Armrests ·</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Flush with Desk Surface (66-72 cm)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Dynamic Lumbar Support">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dynamic Lumbar Support</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cradles L3-L5 Sacral Curve ·</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">100-110 deg Slight Recline</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Seat Pan Depth: 3-4 cm Gap">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="1088" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="1088" y1="128" x2="1088" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1088" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="1088" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1076" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="1088" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Seat Pan Depth: 3-4 cm Gap</text>
          <text class="dd-txt-muted" x="1088" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Behind Knees (Popliteal Clearance)</text>
          <text class="dd-txt-muted" x="1088" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· Feet Flat on Floor or Footrest</text>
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

### Ergonomic Chair & Standing Desk Specs
- **Ergonomic Chair (`人体工学椅`)**:
  - **Safety Floor**: Certified **Class-4 Gas Lift (`TUV/SGS四级气压棒`)** + steel chassis—non-negotiable.
  - **Seat Depth Adjustment (`座深前后滑轨`)**: Essential so your sacrum touches the backrest without the front edge compressing your popliteal artery behind the knees.
  - **Backrest Architecture**: Prefer **unified or mild adaptive lumbar support (`一体式/自适应追腰`)** over exaggerated protruding dual-back/split lumbar cushions (`激进顶腰分体腰靠`) unless sit-tested for 45+ minutes—aggressive lumbar pads feel supportive for 3 minutes in a showroom but cause muscle spasm after 4 hours of coding.
  - **Mesh vs. Molded Foam**: High-tension imported mesh (Matrex/Wintex) excels for `< 85 kg` users in warm rooms; users `> 85–90 kg` often find rigid mesh perimeter frames press into outer thighs and fare better on high-density molded foam seats (e.g., Steelcase Leap / Haworth Zody / Herman Miller Embody class or top domestic tier sit-tested offline).
- **Standing Desk (`电动升降桌`)**:
  - **Specs**: **Dual-motor, 3-stage steel legs (`双电机三节腿`)**, minimum height reaching **<= 62–65 cm** (most fixed desks sit at 75 cm—far too high for seated typing without shrugging your trapezius muscles, which is why a height-adjustable desk actually fixes *seated* ergonomics first!), ENF-grade low-formaldehyde or solid wood desktop (`75–80 cm` depth), integrated under-desk cable trough.
  - **The 20-8-2 Cadence**: Standing immobile for 4 hours pools venous blood in your calves and strains plantar fascia. Alternate **20 minutes sitting, 8 minutes standing, and 2 minutes walking/stretching**.

### 4K HiDPI Monitors & Asymmetric Screen Bars
- **Why 27-Inch 4K (or 5K) Is Mandatory on macOS**: Modern macOS removed sub-pixel font antialiasing, optimizing its CoreGraphics compositor exclusively for `@2x` HiDPI scaling (~110 PPI logical / ~218 PPI physical).
  - A **27-inch 2K (2560x1440 = 109 PPI)** monitor renders at `@1x`, making IDE code fonts and CJK strokes visibly fringed and jagged.
  - A **27-inch 4K (3840x2160 = 163 PPI)** monitor set to `2560x1440 HiDPI` renders internally at `5120x2880` (`@2x`) and downsamples cleanly onto 8.3 million physical pixels—delivering crisp Retina-like clarity at one-quarter the cost of a 5K display (with negligible GPU overhead on Apple M1–M4 Silicon).
- **Monitor Checklist**: 27-inch 4K IPS Black (`2000:1` contrast) or Mini-LED, **TUV Hardware Low Blue Light (`硬件防蓝光` keeps white balanced at 6500K without sickly yellow software tint)**, DC flicker-free, **USB-C 90W+ single-cable charging + KVM/USB hub**, mounted on a **gas-spring VESA monitor arm** (`显示器支架臂` frees 40% of desk surface).
- **Asymmetric Optical Screen Bar (`屏幕挂灯`)**: Clamps atop the monitor bezel, casting a sharp optical cutoff beam onto your keyboard/notes (`>= 500 lux`, $R_a \ge 95$) with **zero glare on the screen**, eliminating eye strain caused by staring at a bright monitor in a dim room.

---

## 7. Air, Humidity, Security & Travel EDC Quick-Spec Matrix

| Category | Core Engineering Spec to Demand | Common IQ-Tax / Failure Mode to Reject |
| :--- | :--- | :--- |
| **Compressor Dehumidifier (`压缩机除湿机`)** | `20–50 L/day` daily capacity, Panasonic/GMCC rotary compressor, continuous drain hose port, target **45–55% RH** | **Peltier Semiconductor Mini-Dehumidifiers (`百元半导体除湿机`)** — extracts `< 250 mL/day`, completely useless in a real room! |
| **Mist-Free Humidifier (`冷蒸发无雾加湿器`)** | Evaporative washable filter wick (`>= 400–800 mL/h`), silver-ion/UV water sterilization + auto blow-dry filter when empty | **Ultrasonic Mist Humidifier (`超声波有雾加湿器`) filled with tap water** — atomizes dissolved calcium/bacteria into airborne PM2.5 > 300 inhaled into lungs! |
| **Air Purifier (`空气净化器`)** | Particulate CADR `>= 500 m^3/h`, Formaldehyde CADR `>= 300 m^3/h`, **Amino/Catalytic Formaldehyde Decomposition (`固化分解技术`)**, sleep `<= 32 dB` | Plain activated-carbon filters in humid summer (`活性炭吸饱湿气后发酸异味`), ozone-generating "ionizers" (`臭氧超标伤肺`), tiny desktop purifiers |
| **Smart Door Lock (`智能门锁`)** | **C-Grade True Mortise Cylinder (`C级真插芯`)**, **Palm Vein (`掌静脉`) + 3D Structured Light Face**, **Mechanical Indoor Escape Handle** | Electronic-only indoor button with no mechanical override (deadly fire trap if battery/PCB burns!), 2D photo-spoofable camera unlock |
| **GaN Charger & Power Bank** | `65W–140W` GaN PD 3.1 multi-port (`< 80 mV` low voltage ripple), `10,000–20,000 mAh` (`< 100 Wh` airline cabin limit, **clear 3C certification logo** required by Chinese airports!) | Uncertified ultra-cheap chargers with high voltage ripple (`纹波过高导致触控屏漂移伤主板`), `> 100 Wh` bricks confiscated at airport security |
| **ANC Headphones & Carry-On** | Flagship Active Noise Cancelling (`-25 to -30 dB` low-frequency attenuation on planes/high-speed rail); `20-inch` **100% Polycarbonate (Covestro)** carry-on with **Hinomoto silent wheels (`日乃本静音万向轮`)** | Brittle ABS+PC composite shells that crack at corners; zipperless heavy aluminum frames exceeding 7 kg carry-on weight limits before packing! |

---

## 8. Travel & Daily Carry (EDC) Modular Kit Architecture

Frequent high-speed rail trips, flights, and international travel become effortless when you keep a **permanently pre-packed Tech & Toiletries Pouch** inside your carry-on bag so you never unplug your home desk charger or forget a toothbrush charger before an early flight.

### The Permanent One-Pouch Travel Tech Kit
1. **Power Core**: One `100W` 3-port GaN foldable-prong charger (`2x USB-C + 1x USB-A`) + two `1.5m–2.0m` braided `240W E-Marker` USB-C cables (hotel wall outlets are notoriously far from the bedside nightstand!).
2. **Aviation-Compliant Power Bank**: `10,000 mAh` (`37 Wh`) slim Qi2/wired USB-C pack for city days, or `20,000 mAh` (`72–74 Wh`) laptop-capable bank. **Mandatory 2025+ China Domestic Flight Rule**: Every power bank carried onto Chinese flights MUST display a legible **CCC (`3C认证`) mark** and rated Wh capacity on its casing, and stay strictly `<= 100 Wh` without airline approval.
3. **Acoustic & Visual Isolation**:
   - Active Noise Cancelling earbuds/headphones reduce `80–85 dB` cabin engine drone to `< 55 dB`, cutting post-flight nervous-system exhaustion in half.
   - Contoured **3D blackout silk/memory-foam sleep mask (`3D立体遮光眼罩`—zero pressure on eyelids during REM sleep)** + `32–35 dB NRR` soft slow-rebound foam earplugs (e.g., 3M 1100 / Moldex Pura-Fit) for noisy hotel corridors.
4. **Luggage & Tracking**:
   - `20-inch` pure polycarbonate spinner (`< 3.1 kg` tare weight, wide-trolley or standard recessed handle, YKK dual-coil puncture-resistant zipper `双层防爆拉链`) + compression packing cubes (`压缩收纳袋`).
   - Drop one **UWB / Find My tracker (e.g., Apple AirTag)** inside the lining of every checked and carry-on bag to verify carousel arrival directly from your seat.

---

## 9. Smart Home Protocol Hygiene & Appliance Maintenance Matrix

### Avoid Cloud-Locked Smart Home Silos
When adding smart locks, curtain motors, AC companions (`空调伴侣`), or temp/humidity sensors:
- **Prefer Local Mesh Protocols (`Zigbee 3.0 / Bluetooth Mesh / Thread + Matter`)** paired with a wired local gateway (`中枢网关`) over dozens of cheap `2.4 GHz Wi-Fi` bulbs and plugs. Fifty cheap Wi-Fi IoT chips congest airtime on your main router and go completely brain-dead whenever your ISP fiber drops or a small brand shuts down its cloud servers.
- **Keep Physical Wall Switches Functional**: Use smart relays/switches with decoupled wireless mode (`凌动开关 / 智能墙壁开关转无线`) rather than cutting hardwired neutral power to smart lights.

### Preventive Maintenance Schedule to Prevent Secondary Pollution

Neglected cleaning appliances eventually become contamination sources themselves. Follow this exact servicing table:

| Appliance | Critical Failure Mode if Unmaintained | Exact Maintenance Action | Frequency |
| :--- | :--- | :--- | :--- |
| **Dishwasher** | Food grease clogs sump mesh -> weak spray pressure & foul drain odor | Twist out bottom cylindrical filter mesh, rinse with brush under hot tap; run empty `70°C` cycle with **citric acid / dishwasher cleaner (`机体清洁剂`)** | Filter: Every 2 wks; Machine-clean: Every 2–3 mos |
| **Heat-Pump Dryer** | Lint bypasses torn seal onto wet evaporator fins -> 2x drying time | Wipe primary inner-door fluff screen **after every single load**; vacuum/rinse lower base sponge filter (`底座海绵滤网`) | Door screen: Every load; Base filter: Monthly |
| **Front-Load Washer** | Black mold & detergent biofilm inside rubber door gasket (`胶圈发霉`) | **Leave washer door cracked open 15 deg after every wash** so drum dries out; run `90°C` drum clean with sodium percarbonate (`过碳酸钠/泡腾片`) | Crack door: Always; `90°C` clean: Every 2 mos |
| **Robot Vacuum/Mop** | Hair wraps caster wheel; biofilm clogs dirty-water drain float switch | Rinse removable mop-wash tray (`清洁肋底盘`), wipe cliff/LiDAR windows with dry microfiber, replace dustbag | Tray & sensors: Monthly; Dustbag: Every 60 days |
| **Wall-Split Air Conditioner** | *Legionella* / mold dust cake on evaporator fins (`蒸发器翅片霉味`) | Pull out nylon mesh pre-screen and shower off every **6 weeks in summer**; spray foaming coil cleaner (`空调清洗剂`) onto aluminum fins before summer starts | Mesh: Every 6 wks; Fin foam clean: Annually |
| **RO Water Purifier** | TDS creeps `> 40 ppm` or flow drops by 50% | Keep a CNY 25 **TDS meter pen** in kitchen drawer; test pure-water outlet quarterly; flush for 3 minutes after returning from >5-day trips | TDS spot-check: Quarterly; Cartridges: Per indicator |
