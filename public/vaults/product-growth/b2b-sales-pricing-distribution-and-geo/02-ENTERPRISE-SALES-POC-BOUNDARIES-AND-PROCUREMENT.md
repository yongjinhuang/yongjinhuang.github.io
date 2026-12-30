# Enterprise Sales, Anti-Free-Work POCs & Procurement Mechanics

Closing an enterprise B2B software contract ($10k–$250k+ ACV) is not a persuasion exercise—it is a **distributed consensus protocol** across heterogeneous, risk-averse internal nodes (Engineering, InfoSec, Legal, Procurement, and Finance) that have asymmetric incentives and unilateral veto power. Technical founders and Staff engineers routinely burn six months in "ghosting" cycles because they optimize exclusively for the technical demo while ignoring the Byzantine failure modes of budget authority, vendor risk governance, and contract redlining.

Every hour a senior engineer spends on an unqualified Proof of Concept (POC) carries steep compounding opportunity cost. Enterprise pipeline health obeys the **Sales Velocity Equation**:

$$
V_{\text{sales}} = \frac{N_{\text{opp}} \times \overline{\text{ACV}} \times W}{L_{\text{cycle}}}
$$

where $N_{\text{opp}}$ is the count of *genuinely qualified* opportunities, $\overline{\text{ACV}}$ is average annual contract value, $W \in [0, 1]$ is win rate, and $L_{\text{cycle}}$ is median sales cycle length in days. An unguarded 90-day free POC that drags out to 180 days of serialized security and legal review cuts $V_{\text{sales}}$ by $50\%$ directly via $L_{\text{cycle}}$—and collapses $W$ when internal champions rotate, budgets freeze at fiscal quarter boundaries, or prospects use your benchmark numbers to extract a 20% renewal discount from their incumbent vendor.

```html preview title="Enterprise Sales, Anti-Free-Work POCs & Procurement Mechan"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Enterprise Sales, Anti-Free-Work POCs &amp; Procurement Mechan</title>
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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>Enterprise Sales, Anti-Free-Work POCs &amp; Procurement Mechan</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-enterprise-sales-poc-boundaries-a-0-title 02-enterprise-sales-poc-boundaries-a-0-desc">
        <title id="02-enterprise-sales-poc-boundaries-a-0-title">Enterprise Sales, Anti-Free-Work POCs &amp; Procurement Mechan</title>
        <desc id="02-enterprise-sales-poc-boundaries-a-0-desc">Architecture diagram for Enterprise Sales, Anti-Free-Work POCs &amp; Procurement Mechan illustrating relationships across Inbound / Outbound Lead, Discovery &amp; Pain Quantification, MEDDPICC &gt;= 10/16 &amp; EB Identified?, Disquali</desc>
        <defs>
          <pattern id="02-enterprise-sales-poc-boundaries-a-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-enterprise-sales-poc-boundaries-a-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-enterprise-sales-poc-boundaries-a-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-enterprise-sales-poc-boundaries-a-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-enterprise-sales-poc-boundaries-a-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-enterprise-sales-poc-boundaries-a-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 462,104 V 121 Q 462,124 459,124 H 459 Q 456,124 456,127 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-0-arrow)"/>
        <path class="dd-line-muted" d="M 468,224 V 244 H 472 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-0-arrow)"/>
        <path class="dd-line-muted" d="M 439,356 V 368 Q 439,376 431,376 H 346 Q 338,376 338,384 V 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-0-arrow)"/>
        <path class="dd-line-accent" d="M 489,356 V 384 Q 489,392 497,392 H 574 Q 582,392 582,400 V 436" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-enterprise-sales-poc-boundaries-a-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 536,496 V 508 Q 536,516 528,516 H 206 Q 198,516 198,524 V 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-0-arrow)"/>
        <path class="dd-line-muted" d="M 586,496 V 524 Q 586,532 578,532 H 454 Q 446,532 446,540 V 592" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-0-arrow)"/>
        <path class="dd-line-muted" d="M 636,496 V 540 Q 636,548 644,548 H 700 Q 708,548 708,556 V 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-0-arrow)"/>
        <path class="dd-line-muted" d="M 202,668 V 692 Q 202,700 210,700 H 468 Q 476,700 476,708 V 776" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-0-arrow)"/>
        <path class="dd-line-muted" d="M 429,844 V 856 Q 429,864 421,864 H 358 Q 350,864 350,872 V 956" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-0-arrow)"/>
        <path class="dd-line-muted" d="M 483,844 V 872 Q 483,880 491,880 H 522 Q 530,880 530,888 V 956" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-0-arrow)"/>
        <path class="dd-line-muted" d="M 450,680 V 708 Q 450,716 458,716 H 470 a 6,6 0 0,1 12,0 H 836 Q 844,716 844,724 V 888 Q 844,896 836,896 H 582 Q 574,896 574,904 V 956" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-0-arrow)"/>
        <path class="dd-line-muted" d="M 712,668 V 724 Q 712,732 720,732 H 852 Q 860,732 860,740 V 904 Q 860,912 852,912 H 626 Q 618,912 618,920 V 956" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-0-arrow)"/>
        <path class="dd-line-muted" d="M 578,1016 V 1028 Q 578,1036 570,1036 H 473 Q 465,1036 465,1044 V 1080" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-0-arrow)"/>
        <path class="dd-line-muted" d="M 453,1156 V 1173 Q 453,1176 456,1176 H 456 Q 459,1176 459,1179 V 1220" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 489,356 V 384 Q 489,392 497,392 H 574 Q 582,392 582,400 V 436"/>
        <rect class="dd-mask" x="338" y="383" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="388" y="392" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (SINGLE-THRE…</text>
        <rect class="dd-mask" x="486" y="373" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="536" y="382" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES (GIVE-GET C…</text>
        <rect class="dd-mask" x="358" y="904" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="370" y="913" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="538" y="912" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="588" y="921" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES (TECH WIN M…</text>
        <rect class="dd-mask" x="597" y="697" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="647" y="706" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SECURITY SIGN-O…</text>
        <rect class="dd-mask" x="689" y="893" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="739" y="902" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REDLINES CLEARED</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Inbound / Outbound Lead, Discovery &amp; Pain Quantification">
          <rect class="dd-mask" x="360" y="48" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="48" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="462" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Inbound / Outbound Lead</text>
          <rect class="dd-mask" x="384" y="168" width="152" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="168" width="152" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="460" y="193" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Discovery &amp; Pain</text>
          <text class="dd-txt-ink" x="460" y="208" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Quantification</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: MEDDPICC &gt;= 10/16">
          <rect class="dd-mask" x="384" y="288" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="288" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="294" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="412" y="303" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="464" y="325" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MEDDPICC &gt;= 10/16</text>
          <text class="dd-txt-muted" x="464" y="343" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&amp; EB Identified?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Disqualify or Route to, Signed POC Charter + MAP">
          <rect class="dd-mask" x="240" y="436" width="196" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="240" y="436" width="196" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="338" y="462" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Disqualify or Route to</text>
          <text class="dd-txt-muted" x="338" y="480" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Self-Serve Sandbox</text>
          <rect class="dd-mask" x="476" y="436" width="212" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="476" y="436" width="212" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="582" y="462" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Signed POC Charter + MAP</text>
          <text class="dd-txt-muted" x="582" y="480" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(3 KPIs + Target Go-Live)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Track A: Time-Boxed POC, Track B: InfoSec &amp; Compliance, Track C: Legal ">
          <rect class="dd-mask" x="96" y="608" width="204" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="96" y="608" width="204" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="198" y="634" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Track A: Time-Boxed POC</text>
          <text class="dd-txt-muted" x="198" y="652" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(14-30 Days, Paid or Opt-Out)</text>
          <rect class="dd-mask" x="340" y="592" width="212" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="340" y="592" width="212" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="446" y="618" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Track B: InfoSec &amp;</text>
          <text class="dd-txt-ink" x="446" y="633" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Compliance</text>
          <text class="dd-txt-muted" x="446" y="651" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Trust Center + CAIQ/SIG Lite +</text>
          <text class="dd-txt-muted" x="446" y="664" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">DPA)</text>
          <rect class="dd-mask" x="592" y="608" width="232" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="592" y="608" width="232" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="708" y="634" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Track C: Legal &amp; Commercial</text>
          <text class="dd-txt-muted" x="708" y="652" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(MSA + Order Form + LoL Redlines)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 3 Quantitative KPIs">
          <rect class="dd-mask" x="376" y="776" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="376" y="776" width="176" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="384" y="782" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="404" y="791" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="464" y="813" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">3 Quantitative KPIs</text>
          <text class="dd-txt-muted" x="464" y="831" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Verified in Telemetry?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Structured Teardown &amp;, Executive Value Brief">
          <rect class="dd-mask" x="256" y="956" width="188" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="256" y="956" width="188" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="350" y="982" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Structured Teardown &amp;</text>
          <text class="dd-txt-muted" x="350" y="1000" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Auto-Expire Credentials</text>
          <rect class="dd-mask" x="484" y="956" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="484" y="956" width="188" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="578" y="982" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Executive Value Brief</text>
          <text class="dd-txt-muted" x="578" y="1000" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&amp; Procurement PO Issuance</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Countersigned MSA + Order Form">
          <rect class="dd-mask" x="352" y="1080" width="216" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="1080" width="216" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="460" y="1107" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Countersigned MSA + Order</text>
          <text class="dd-txt-ink" x="460" y="1122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Form</text>
          <text class="dd-txt-muted" x="460" y="1140" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Net-30 / Annual Upfront)</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Production Cutover &amp;">
          <rect class="dd-mask" x="372" y="1220" width="180" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="372" y="1220" width="180" height="60" rx="20" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="462" y="1246" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Production Cutover &amp;</text>
          <text class="dd-txt-muted" x="462" y="1264" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Land-and-Expand Telemetry</text>
        </g>
        <line class="dd-rule" x1="40" y1="1312" x2="920" y2="1312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="1340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="1340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-optional" x="385" y="1340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="405" y="1348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

Notice the structural topology of the pipeline above: **Tracks A, B, and C execute concurrently**, never serially. Serializing technical evaluation before InfoSec and Legal turns a 35-day deal into a 140-day death march.

---

## 1. Decoding the Enterprise Buying Committee with MEDDPICC

The single most expensive misconception among technical sellers is assuming that the person who loves your architecture can buy it. **An enthusiastic Engineering Manager (EM) or Principal Engineer cannot sign a $50,000 Purchase Order (PO).** In mid-market and enterprise organizations, software purchasing splits into three distinct authority domains:

1. **Technical Evaluation Authority** (Staff Engineer, Architect, EM): Can validate latency, API ergonomics, and operational burden—can *veto* a bad tool, cannot release funds.
2. **Economic & Budget Authority** (VP Engineering, CTO, CFO, Business Unit GM): Owns the P&L line item, controls **Delegation of Authority (DoA)** signature limits, and balances your request against headcount or competing Q3 initiatives.
3. **Governance & Veto Authority** (CISO / InfoSec, General Counsel, Procurement): Compensated almost entirely on **risk avoidance and cost containment** (avoiding breaches, uncapped liability, and list-price overpays), not on shipping engineering velocity.

### Typical Enterprise Delegation of Authority (DoA) Thresholds

Understanding internal signature thresholds lets you size contract structures intentionally rather than stumbling into an unexpected board-level RFP:

| ACV Band | Typical Approver | Procurement Friction | Optimal Deal Architecture |
| :--- | :--- | :--- | :--- |
| **$< \$10\text{k}$** | Engineering Manager / Team Lead | Corporate credit card; zero InfoSec or click-wrap ToS | Self-serve PLG; **never** run custom POCs or custom MSAs |
| **$\$10\text{k} - \$30\text{k}$** | Director of Engineering | Light InfoSec review (Trust Center + DPA); standard Order Form | 14-day guided sandbox; annual upfront; standard click-wrap/Bonterms MSA |
| **$\$30\text{k} - \$100\text{k}$** | VP Engineering / CTO | Formal SIG Lite / CAIQ review; Legal redlines; vendor onboarding (Coupa/Ariba) | Paid pilot ($5k–$10k credited) or 30-day conditional opt-out Order Form |
| **$\$100\text{k} - \$250\text{k}+$** | CFO / CIO + Procurement Committee | Multi-vendor RFP, penetration test audit, bespoke MSA, cyber insurance verification | Multi-threaded MEDDPICC, executive sponsor alignment, formal MAP, multi-year ramp |

> [!TIP]
> **The Land-Below-Threshold Tactic**: If a Fortune 500 prospect's formal RFP threshold kicks in at $\$50{,}000$, structure an initial Phase 1 production deployment for one business unit at $\$42{,}000$ ACV with a pre-negotiated volume tier table in the Order Form for enterprise-wide expansion in Quarter 2. You clear vendor onboarding once, prove production ROI, and expand without triggering an 8-month procurement circus.

### The MEDDPICC Qualification Scorecard

**MEDDPICC** (originating from PTC's enterprise sales engine) functions as a **runtime state schema** for deal truth. Never track deals by subjective percentages ("60% likely to close")—track them by **falsifiable evidence** across eight mandatory fields. Score each field $0$ (unknown / assumed), $1$ (verbal claim by engineer), or $2$ (independently verified in writing or directly with the owner):

| Dimension | Definition | "Happy Ears" Trap (Score = 0–1) | Verified Green Signal (Score = 2) |
| :--- | :--- | :--- | :--- |
| **M — Metrics** | Quantified economic impact (hard dollars saved, revenue lifted, or risk reduced) | *"Engineers say this will save a lot of time on debugging."* | *"Cuts CI compute spend by $180k/yr and reclaims 2.4 FTEs ($420k loaded); validated by VP Eng in business case."* |
| **E — Economic Buyer (EB)** | The person with unilateral authority to allocate, reallocate, or create budget | *"My Director handles budgets; I'll forward him your slide deck."* | Direct 1:1 call completed with the VP/CFO who confirmed budget source, priority rank, and ROI threshold. |
| **D — Decision Criteria** | Technical, operational, and commercial rubric used to pick a winner | *"They want fast queries and good Terraform support."* | Written 3-metric scorecard co-authored with the team where your core differentiator is weighted #1. |
| **D — Decision Process** | Exact sequence of technical sign-off, executive review, and governance gates | *"We'll try it for a few weeks and then see."* | Dated reverse-timeline (MAP) naming every reviewer, committee meeting date, and approval sequence. |
| **P — Paper Process** | Mechanical steps from "verbal yes" to cash in bank (InfoSec, Legal, PO, Coupa) | *"Legal usually takes a week or two."* | Named InfoSec analyst + Legal counsel contacted on Day 1; vendor portal invite issued; redline SLA agreed. |
| **I — Identify Pain** | Acute, budgeted operational/business pain tied to a **Compelling Event** | *"Nice-to-have architecture cleanup for next year."* | *"Legacy vendor contract renews Nov 30 at +40% uplift; SEV-1 outage cost $310k in SLA credits last month."* |
| **C — Champion** | Internal advocate with power, personal stakes, and active internal selling | Friendly Staff Engineer who enjoys your docs and demos (**Coach**, not Champion). | Director/Principal who co-edits the executive memo, introduces you to the EB, and shares internal objections. |
| **C — Competition** | Direct vendors, **Status Quo (Do Nothing)**, and **"Build In-House"** | *"They said they aren't evaluating any other vendors."* | Mapped total cost of ownership vs incumbent AND vs the "two engineers can build this in a sprint" myth. |

> [!IMPORTANT]
> **Hard Engineering Allocation Gate**: Do not commit custom Staff/Solutions Engineering hours to a deal scoring **$< 10/16$**, or any deal where **Economic Buyer $= 0$** AND **Paper Process $= 0$**. A deal with 2/2 on Technical Criteria and 0/2 on Economic Buyer + Identify Pain is an unpaid R&D lab, not a sales opportunity.

### Champion vs. Coach: The Give-Get Litmus Test

Engineers routinely confuse a **Coach** (someone who likes you and gives you technical information) with a **Champion** (someone who has organizational power, derives personal career upside from your deployment succeeding, and actively sells for you when you leave the Zoom call).

Test whether your technical contact is a true Champion *before* writing code using a **Give-Get Exchange**:
- **Wrong (Unconditional Give)**: *"Sure, let me spend three days building a custom Okta SCIM sync and Snowflake connector for your POC environment."*
- **Right (Conditional Give-Get)**: *"I can prioritize the custom Snowflake connector for your 21-day pilot starting Monday. In exchange, can you (1) get our 3-metric POC success criteria co-signed by your VP of Engineering by Thursday, and (2) introduce our security lead to your InfoSec reviewer so questionnaire review runs in parallel?"*

If the contact hesitates, deflects (*"Let's not bother my VP until we prove it works technically"*), or disappears, you just saved 80 hours of engineering time. You have a Coach without internal political capital—either co-build a 1-page business case to earn an EB introduction together, or demote the prospect to self-serve.

### Defeating the "Build In-House" Competitor

In developer-tool and infrastructure sales, your deadliest competitor is rarely another startup—it is an internal Principal Engineer claiming *"we can build a leaner version in Go over two sprints."* Never argue with their engineering pride; dismantle the fallacy using **3-Year Fully Loaded Total Cost of Ownership (TCO)** ($\text{TCO}_{\text{build}}$):

$$
\text{TCO}_{\text{build}}(T) = \underbrace{H_{\text{init}} \cdot r_{\text{eng}}}_{\text{Initial Build}} + \sum_{y=1}^{T} \Big(\underbrace{f_{\text{maint}} \cdot \text{FTE}_{\text{loaded}}}_{\text{Ongoing Maintenance (20-35\%)}} + \underbrace{C_{\text{oncall}, y}}_{\text{Pager \& Incident Tax}} + \underbrace{C_{\text{opp}, y}}_{\text{Delayed Core Roadmap}}\Big)
$$

A "two-sprint" internal tool built by 2 senior engineers ($\approx \$60\text{k}$ initial build) rapidly mutates into $0.5\text{ FTE}$ of permanent maintenance, upgrades, SSO/RBAC patching, SOC 2 audit evidence, and bus-factor risk when the original author leaves—costing **$\$140\text{k} - \$220\text{k}/\text{year}$** in hidden opex compared to a $\$48\text{k}/\text{year}$ commercial license with an SLA.

---

## 2. Designing Anti-Free-Work POCs & Mutual Action Plans (MAP)

Unstructured, open-ended free POCs are the primary graveyard of technical startups. Without hard commercial boundaries, a POC suffers from three structural pathologies:
1. **Scope Creep as Free Consulting**: The buyer keeps adding edge-case integrations ("can you also parse our legacy mainframe CSVs?") because marginal engineering cost to them is $\$0$.
2. **Moving Goalposts**: At Day 30, with no written exit criteria, the team says *"looks great, let's soak it for another 45 days and show the sister team."*
3. **Production Parasitism**: The prospect points live staging or production workloads at your free POC cluster and stalls procurement indefinitely because they already capture the value without paying.

### The Quantitative Economics of POC Opportunity Cost

Before offering a high-touch POC, compute the **Minimum Viable ACV Floor** required to break even on technical pre-sales investment. Let $H_{\text{eng}}$ be total pre-sales + integration + support hours, $r_{\text{eng}}$ be fully loaded hourly engineering cost (typically $\$150 - \$250/\text{hr}$ including opportunity cost), $C_{\text{infra}}$ be dedicated cloud sandbox spend, $m_{\text{gross}}$ be SaaS gross margin (e.g., $0.80$), and $P_{\text{win}}$ be historical POC-to-Close conversion rate:

$$
\text{Expected Gross Contribution} = P_{\text{win}} \cdot (\text{ACV} \cdot m_{\text{gross}}) - \big(H_{\text{eng}} \cdot r_{\text{eng}} + C_{\text{infra}}\big)
$$

Consider a typical lean-team trap: 60 hours of Staff engineer effort at $\$200/\text{hr}$ ($\$12{,}000$) plus $\$1{,}000$ in sandbox compute on an $\$18{,}000$ ACV deal with $m_{\text{gross}} = 0.80$ and $P_{\text{win}} = 0.35$:

$$
\text{EGC} = 0.35 \cdot (\$18{,}000 \times 0.80) - \$13{,}000 = \$5{,}040 - \$13{,}000 = -\$7{,}960
$$

Even if you close the deal, your **blended CAC payback period** exceeds 24 months. Either push sub-$\$25\text{k}$ deals into automated self-serve sandboxes, charge an upfront pilot fee, or restrict bespoke engineering POCs strictly to qualified deals $\ge \$50\text{k}$ ACV with $P_{\text{win}} \ge 0.65$.

### Three Anti-Free-Work POC Architectures

<doc-tabs>
<doc-tab title="1. Paid Pilot (Credited to Year-1 ACV)">

**Structure**: Charge a non-refundable fixed pilot fee (e.g., **$\$5{,}000 - \$15{,}000$** for a 30-day scope, roughly 10%–15% of target ACV), **100% credited** toward the Year-1 annual subscription if they convert within 14 days of technical sign-off.

**Why It Works Mechanically**:
- **Instant Tire-Kicker Filter**: Engineers exploring for curiosity refuse to ask their VP for $\$7{,}500$; teams with genuine pain approve it within a week under discretionary spend.
- **Forces Vendor Onboarding Early**: To pay a $\$7{,}500$ invoice, Finance must add you to Coupa/Ariba/NetSuite and collect your W-9/ACH details *before* the pilot begins—removing 2–4 weeks of post-POC procurement lag.
- **Covers Engineering Burn**: Even if a corporate reorg kills the deal, your pre-sales engineering hours are cash-flow neutral.

**Best For**: $\$40\text{k} - \$250\text{k}+$ ACV deals requiring bespoke connectors, VPC peering, or dedicated Solutions Engineering support.

</doc-tab>
<doc-tab title="2. Conditional Opt-Out Contract (Reverse Trial)">

**Structure**: Execute the full annual **MSA + Order Form** upfront (e.g., $\$60{,}000/\text{yr}$) containing a **30-Day Performance Opt-Out Clause** tied to 3 objective, binary technical KPIs. If your product misses any KPI and fails to remediate within 5 business days, the customer exits with $\$0$ owed (or 100% refund). If all 3 KPIs pass, the contract automatically continues into the 12-month term with zero second-round negotiation.

**Why It Works Mechanically**:
- **Eliminates the "Second Closing Cliff"**: Legal, InfoSec, and Procurement are finished *before* Day 1 of implementation.
- **Prevents Ghosting**: Inertia now works *for* you instead of against you; to cancel, the buyer must document an objective KPI miss rather than simply ignoring your emails.

**Best For**: Mid-market and Enterprise deals ($\$25\text{k} - \$120\text{k}$ ACV) where buyers push back on paying a separate pilot fee ("Procurement won't process two POs").

</doc-tab>
<doc-tab title="3. Time-Boxed Production-Mirror Sandbox">

**Structure**: Zero custom integration code. Provision an ephemeral multi-tenant or single-tenant sandbox via Terraform with **hard-coded 14-day TTL auto-teardown**, pre-loaded with anonymized replay traffic or a standardized CLI ingestor.

**Why It Works Mechanically**:
- **Capped Marginal Cost**: Engineering support is bounded to two 30-minute architecture calls and a shared Slack Connect channel.
- **Automated Scarcity**: Credential expiry at Day 14 enforces a natural go/no-go decision without awkward manual policing.

**Best For**: $\$10\text{k} - \$30\text{k}$ ACV deals where custom engineering violates unit economics.

</doc-tab>
</doc-tabs>

### The 5-Step Anti-Free-Work POC Execution Runbook

<doc-steps>
<doc-step title="Step 1: Lock the 3-KPI POC Charter Before Writing Code">

Never provision credentials or write a single line of glue code until both the **Technical Lead** and the **Economic Buyer (or Champion with documented EB sign-off)** approve a 1-page POC Charter specifying:
1. **Exact Scope & Explicit Non-Goals**: Name the exact 1–2 data sources, environments, and user personas included—and explicitly list excluded legacy systems.
2. **Exactly 3 Quantitative, Falsifiable Success Criteria**:
   - *KPI 1 (Performance/Scale)*: Sustained ingestion at $\ge 5{,}000\text{ events/s}$ with p99 query latency $\le 45\text{ ms}$ over a 72-hour soak.
   - *KPI 2 (Accuracy/Effectiveness)*: Precision $\ge 98.5\%$ and recall $\ge 96.0\%$ against the customer's labeled 10,000-record golden dataset.
   - *KPI 3 (Operational/Workflow)*: End-to-end onboarding via Terraform + OIDC SSO completed by a customer engineer in $< 2\text{ hours}$ with zero manual console clicks.
3. **Commercial Pre-Agreement**: Agreed list-to-net pricing envelope if all 3 KPIs pass (*"Assuming we pass KPIs 1–3, does the $\$72{,}000/\text{yr}$ budget envelope work so we don't spend 3 weeks proving tech we can't transact commercially?"*).

</doc-step>
<doc-step title="Step 2: Trigger Parallel InfoSec & Paper Tracks on Day 0">

On the exact day the POC kicks off, deliver your **Security & Legal Starter Pack** (Trust Center link, SOC 2 Type II report, pre-filled CAIQ v4/SIG Lite, GDPR DPA, and clean MSA/Order Form draft) directly to the buyer's InfoSec and Legal contacts. If the customer refuses to initiate Security/Legal review until Day 30, explicitly update the MAP go-live date by $+45\text{ days}$ so the Economic Buyer sees the schedule slip immediately.

</doc-step>
<doc-step title="Step 3: Execute with Instrumented Telemetry & Weekly Steering">

Run a strict **14-to-30 calendar day** clock. Instrument KPIs directly inside a shared live dashboard so there is zero subjective debate at Day 21. Hold a 15-minute weekly steering sync with an immutable agenda: (a) Live KPI telemetry status (Red/Yellow/Green), (b) Customer-side blockers (e.g., IAM role provisioning delays—never let customer delays silently eat your POC clock without formally resetting dates), and (c) Parallel InfoSec/Legal redline status.

</doc-step>
<doc-step title="Step 4: Issue the 1-Page Executive Value Realization Brief">

At Day 21–28, once all 3 KPIs turn green, do **not** send a 40-slide technical dump. Co-author a 1-page **Technical Win & ROI Brief** with your Champion tailored for the CFO/VP:
- *Top third*: Binary KPI scorecard (Target vs. Measured Telemetry).
- *Middle third*: Annualized financial impact formula tied to the buyer's own baseline metrics (e.g., $\$310\text{k}$ annual cloud/labor savings vs. $\$72\text{k}$ ACV $= 4.3\times$ Year-1 ROI, $2.8\text{-month}$ payback).
- *Bottom third*: Remaining paper-process items required to hit the committed Production Go-Live date.

</doc-step>
<doc-step title="Step 5: Enforce Hard TTL Teardown or Production Cutover">

Never allow an expired POC environment to linger in production. Enforce automated credential expiration (`exp` claim on OIDC/API keys, AWS IAM session policies, or license-file hard stop) at $T_{\text{end}} + 7\text{ days}$. If procurement is genuinely in final redlines with a signed Order Form pending PO issuance, grant a formal **14-day written bridge extension** countersigned by the VP—never an open-ended verbal shrug.

</doc-step>
</doc-steps>

### Reverse-Engineering the Mutual Action Plan (MAP)

A **Mutual Action Plan (MAP)** is a shared, co-owned execution schedule working **backward from the customer's Compelling Event / Go-Live Date ($T_0$)**. Unlike a vendor sales pitch, a MAP assigns explicit **Customer-Owned Action Items** alongside Vendor actions—exposing silent disengagement within 72 hours when a buyer misses their own milestone.

```html preview title="Reverse-Engineering the Mutual Action Plan (MAP)"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reverse-Engineering the Mutual Action Plan (MAP)</title>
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
      max-width: 1732px;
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
    svg { display: block; width: 100%; min-width: 1732px; }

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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>Reverse-Engineering the Mutual Action Plan (MAP)</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1732 544" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-enterprise-sales-poc-boundaries-a-1-title 02-enterprise-sales-poc-boundaries-a-1-desc">
        <title id="02-enterprise-sales-poc-boundaries-a-1-title">Reverse-Engineering the Mutual Action Plan (MAP)</title>
        <desc id="02-enterprise-sales-poc-boundaries-a-1-desc">Architecture diagram for Reverse-Engineering the Mutual Action Plan (MAP) illustrating relationships across T-45: Sign POC Charter &amp; Confirm Pricing Envelope, T-42: Launch Trust Center, DPA &amp; MSA Redline Pack, T-34 to T-</desc>
        <defs>
          <pattern id="02-enterprise-sales-poc-boundaries-a-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-enterprise-sales-poc-boundaries-a-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-enterprise-sales-poc-boundaries-a-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-enterprise-sales-poc-boundaries-a-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-enterprise-sales-poc-boundaries-a-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-enterprise-sales-poc-boundaries-a-1-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="56" y="116" width="256" height="224" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="68" y="120" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="134" y="129" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">T-45 TO T-35: ALIGNME…</text>
        <rect class="dd-zone" x="420" y="52" width="244" height="352" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="432" y="56" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="498" y="65" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">T-34 TO T-14: PARALLE…</text>
        <rect class="dd-zone" x="772" y="168" width="920" height="120" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="784" y="172" width="128" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="848" y="181" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">T-13 TO T-0: CLOSE &amp;…</text>
        <path class="dd-line-muted" d="M 292,178 H 324 Q 332,178 332,170 V 122 Q 332,114 340,114 H 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-1-arrow)"/>
        <path class="dd-line-muted" d="M 296,275 H 340 Q 348,275 348,267 V 234 Q 348,226 356,226 H 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-1-arrow)"/>
        <path class="dd-line-muted" d="M 296,297 H 356 Q 364,297 364,305 V 338 Q 364,346 372,346 H 452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-1-arrow)"/>
        <path class="dd-line-accent" d="M 648,118 H 676 Q 684,118 684,126 V 215 Q 684,223 692,223 H 788" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-enterprise-sales-poc-boundaries-a-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 636,230 H 693 Q 700,230 700,237 V 238 Q 700,245 707,245 H 788" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-1-arrow)"/>
        <path class="dd-line-muted" d="M 628,350 H 708 Q 716,350 716,358 V 416 Q 716,424 724,424 H 1004 Q 1012,424 1012,416 V 249 Q 1012,241 1020,241 H 1108" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-1-arrow)"/>
        <path class="dd-line-muted" d="M 976,234 H 1021 Q 1028,234 1028,227 V 226 Q 1028,219 1035,219 H 1108" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-1-arrow)"/>
        <path class="dd-line-muted" d="M 1332,238 H 1368 V 234 H 1464" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-enterprise-sales-poc-boundaries-a-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 648,118 H 676 Q 684,118 684,126 V 215 Q 684,223 692,223 H 788"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: T-45: Sign POC Charter &amp;, T-42: Launch Trust Center,">
          <rect class="dd-mask" x="80" y="144" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="80" y="144" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="88" y="150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="102" y="159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="186" y="181" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T-45: Sign POC Charter &amp;</text>
          <text class="dd-txt-muted" x="186" y="199" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Confirm Pricing Envelope</text>
          <rect class="dd-mask" x="72" y="248" width="224" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="72" y="248" width="224" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="80" y="254" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="94" y="263" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="184" y="289" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T-42: Launch Trust Center,</text>
          <text class="dd-txt-muted" x="184" y="307" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">DPA &amp; MSA Redline Pack</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: T-34 to T-14: 21-Day POC, T-34 to T-20: InfoSec Review, T-30 to T-14: L">
          <rect class="dd-mask" x="436" y="80" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="436" y="80" width="212" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="444" y="86" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="462" y="95" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ASYNC</text>
          <text class="dd-txt-ink" x="542" y="117" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T-34 to T-14: 21-Day POC</text>
          <text class="dd-txt-muted" x="542" y="135" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(3 Telemetry KPIs)</text>
          <rect class="dd-mask" x="448" y="184" width="188" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="448" y="184" width="188" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="456" y="190" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="470" y="199" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="542" y="222" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T-34 to T-20: InfoSec</text>
          <text class="dd-txt-ink" x="542" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Review</text>
          <text class="dd-txt-muted" x="542" y="255" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&amp; ZDR Architecture Sign-Off</text>
          <rect class="dd-mask" x="452" y="304" width="176" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="452" y="304" width="176" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="460" y="310" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="474" y="319" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="540" y="342" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T-30 to T-14: Legal</text>
          <text class="dd-txt-ink" x="540" y="357" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redlines</text>
          <text class="dd-txt-muted" x="540" y="375" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(LoL, IP, SLA Clauses)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: T-12: Tech Win Memo &amp;">
          <rect class="dd-mask" x="788" y="196" width="188" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="788" y="196" width="188" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="796" y="202" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="812" y="211" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="882" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T-12: Tech Win Memo &amp;</text>
          <text class="dd-txt-muted" x="882" y="255" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">EB Final Approval</text>
          <text class="dd-wm-accent" x="968" y="266" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: T-07: Countersigned MSA/OF">
          <rect class="dd-mask" x="1108" y="196" width="224" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1108" y="196" width="224" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1116" y="202" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1130" y="211" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1220" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T-07: Countersigned MSA/OF</text>
          <text class="dd-txt-muted" x="1220" y="255" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&amp; Coupa PO Issued</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: T-00: Production Cutover">
          <rect class="dd-mask" x="1464" y="200" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1464" y="200" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1472" y="206" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1486" y="215" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1570" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">T-00: Production Cutover</text>
          <text class="dd-txt-muted" x="1570" y="255" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Compelling Event Met)</text>
        </g>
        <line class="dd-rule" x1="40" y1="492" x2="1692" y2="492" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="508" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="520" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-optional" x="155" y="520" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="175" y="528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-focal" x="280" y="520" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="528" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

#### Sample Mutual Action Plan (Shared Execution Table)

Keep the MAP as a living, version-controlled artifact (Notion, Linear, or a clean shared Markdown doc) reviewed every Monday:

| Target Date | Offset | Workstream | Milestone / Deliverable | Owner | Exit Artifact | Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| **May 01** | `T-45` | Commercial | Align on $72k ACV pricing band & sign 3-KPI POC Charter | VP Eng (Buyer) + Founder | Signed 1-page Charter | Done |
| **May 04** | `T-42` | Security | Grant Buyer InfoSec access to Trust Center + SOC 2 + CAIQ v4 | Vendor Security + Buyer InfoSec | NDA clicked; docs downloaded | Done |
| **May 04** | `T-42` | Legal | Deliver clean MSA + Order Form + GDPR DPA to Buyer Counsel | Vendor Ops + Buyer Legal | Word `.docx` redline thread open | In Progress |
| **May 06** | `T-40` | Technical | Provision isolated VPC-peered sandbox + AWS IAM role | Buyer Staff Eng + Vendor SE | Live telemetry pipeline passing smoke test | In Progress |
| **May 18** | `T-28` | Security | Resolve any residual questionnaire/ZDR follow-ups | Vendor CTO + Buyer InfoSec | InfoSec "Approved with Zero Blockers" ticket | Pending |
| **May 25** | `T-21` | Technical | Complete 72h soak test; verify KPIs 1, 2, and 3 | Buyer Staff Eng + Vendor SE | Signed Executive Value Realization Brief | Pending |
| **May 29** | `T-17` | Legal | Finalize MSA redlines via 30-min principal issues call | Buyer GC + Vendor Founder | Clean execution-ready PDFs | Pending |
| **Jun 04** | `T-11` | Procurement | Complete Coupa vendor onboarding (W-9, COI, ACH) & issue PO | Buyer Procurement + Vendor Finance | Approved PO Number (`PO-2026-8841`) | Pending |
| **Jun 08** | `T-07` | Commercial | Countersign MSA + Order Form; initiate Net-30 invoice | Buyer CFO + Vendor CEO | Fully executed contract package | Pending |
| **Jun 15** | `T-00` | Production | Production cutover (2 weeks prior to legacy contract expiry) | Joint Engineering Teams | Prod traffic live; POC sandbox torn down | Target |

> [!WARNING]
> **The "No-Slip" Recalibration Rule**: Whenever the buyer slips a customer-owned milestone (e.g., InfoSec delays review by 10 days), immediately move `T-00` out by 10 days in the shared MAP and email the Economic Buyer: *"Because InfoSec review shifted from May 18 to May 28, our production cutover moves to June 25—putting us 5 days before your legacy renewal penalty. Should we escalate internally to hold May 18, or plan for a July cutover?"* Never quietly absorb customer delays and promise an impossible end-of-quarter close.

---

## 3. Surviving Enterprise Security & Compliance Reviews as a Lean Team

Enterprise InfoSec reviews kill more early-stage deals than missing product features. Yet a 5-person engineering team can consistently clear Fortune 500 security assessments in **5–10 business days** by treating security compliance as **immutable infrastructure and self-serve documentation** rather than an ad-hoc spreadsheet fire drill.

### The Lean Trust Center Architecture

Build a public-facing **Trust Center** (`trust.yourdomain.com` via Vanta, Drata, SafeBase, or Conveyor) *before* your third enterprise deal. Gate sensitive artifacts behind an automated **click-wrap mutual NDA** so InfoSec analysts can self-serve in 60 seconds without email ping-pong:

| Trust Center Artifact | Public vs. NDA-Gated | What Enterprise InfoSec Actually Checks |
| :--- | :---: | :--- |
| **Security Architecture & Data Flow Diagram (DFD)** | Public / NDA | Encryption in transit (TLS 1.3) & at rest (AES-256-GCM), tenant isolation model (row-level vs. schema vs. VPC), egress boundaries |
| **SOC 2 Type II Report + Bridge Letter** | NDA-Gated | Audit period coverage, auditor reputation (AICPA CPA firm), qualified vs. unqualified opinion, management responses to exceptions |
| **Annual Third-Party Penetration Test Summary** | NDA-Gated | Gray-box web/API/cloud test by CREST/OSCP firm; proof that all Critical/High findings were remediated & retested |
| **Pre-Completed CAIQ v4 & SIG Lite** | NDA-Gated | Standardized answers to 260–330 controls so analysts skip sending a custom 400-row Excel sheet |
| **Subprocessors Register (with RSS/Webhook)** | Public | Complete list of fourth-party infrastructure/LLM/payment vendors, legal entity, processing purpose, and hosting region |
| **GDPR DPA (Pre-Signed PDF) + SCCs** | Public | Ready-to-countersign Data Processing Addendum with 2021 EU SCCs & Technical/Organizational Measures (TOMs) Annex II |
| **BCDR & Incident Response Evidence** | NDA-Gated | Dated annual tabletop & restore test proving documented RTO (e.g., $\le 4\text{ h}$) and RPO (e.g., $\le 15\text{ min}$) |
| **Certificate of Insurance (COI)** | NDA-Gated | Cyber Liability / Tech E&O coverage limits (typically $\$2\text{M} - \$5\text{M}$ aggregate for enterprise deals) |

### Questionnaire Deflection & Automation Strategy

Enterprise Third-Party Risk Management (TPRM) teams rely on four standard questionnaire taxonomies:

- **SIG Lite (Standardized Information Gathering, Shared Assessments)**: ~330 yes/no + narrative questions across 21 risk domains (broadest mid-market/enterprise financial standard). **SIG Core** expands to 800+ questions—push back on SIG Core for deals $< \$150\text{k}$ ACV unless handling regulated PHI/PCI data.
- **CSA CAIQ v4 (Consensus Assessments Initiative Questionnaire)**: 261 questions mapped 1:1 to the Cloud Security Alliance Cloud Controls Matrix (CCM v4). Favored by cloud-native tech enterprises.
- **VSAQ (Vendor Security Assessment Questionnaire)**: Open-source JSON-based branching questionnaire pioneered by Google; focuses heavily on Web AppSec, AuthN/AuthZ, and Privacy.
- **HECVAT**: Higher Education Community Vendor Assessment Toolkit (mandatory for universities and ed-tech).

**The 3-Tier Deflection Protocol**:
1. **Tier 1 (Deflect Completely)**: Reply immediately with your Trust Center link containing your SOC 2 Type II + pre-filled CAIQ v4 + SIG Lite + Pentest Exec Summary: *"To accelerate your review, we've granted instant access to our audited SOC 2 Type II, latest penetration test, and completed CAIQ v4 / SIG Lite. Most TPRM teams waive custom spreadsheets using this pack—please flag only residual gaps."* This deflects ~55% of bespoke spreadsheets outright.
2. **Tier 2 (Automated KB Synthesis)**: When a bank or healthcare buyer insists on their proprietary portal (OneTrust, Whistic, Archer, ProcessUnity), maintain a single-source-of-truth **Security Knowledge Base** in Git (`security/kb.yaml`) synced into Vanta/Conveyor/SafeBase AI autofill. Have a Staff Engineer review edge-case architecture answers (takes 45 minutes instead of 14 hours).
3. **Tier 3 (Scope Rejection)**: Never answer "Yes" aspirationally to a control you do not yet enforce—misrepresenting security posture in a questionnaire constitutes **fraudulent inducement** and voids your Limitation of Liability cap! Instead, answer *"No — Compensating Control / Roadmap"* and describe the concrete mitigating control (e.g., *"No dedicated single-tenant DB per customer; strict PostgreSQL Row-Level Security (RLS) enforced via signed tenant JWT claims + per-tenant KMS key hierarchy"*).

### SOC 2 Type II Engineering via Vanta / Drata

Understand the distinction auditors and CISOs care about:
- **SOC 2 Type I**: Point-in-time snapshot verifying controls are *designed* properly on a single date (useful to unblock early deals in Month 1–3, but Fortune 500 teams treat it as a bridge, not an endpoint).
- **SOC 2 Type II**: Verifies controls *operated continuously* across a **3-to-12 month observation window** (start with a 3-month initial Type II window, then roll into continuous 12-month periods; issue a signed **Bridge Letter** covering any gap between the report end date and the current date).

Start exclusively with the mandatory **Security** Trust Services Criterion (**Common Criteria CC1–CC9**) plus **Availability** or **Confidentiality** only if enterprise contracts explicitly require them—every extra criterion adds ~30% audit scope and evidence drift. Automate evidence generation directly in Terraform/GitHub/AWS so compliance is code, not screenshots:

```hcl
# infra/compliance/soc2_guardrails.tf
# Automates SOC 2 CC6.1 (Logical Access), CC6.7 (Encryption), and CC7.2 (Audit Monitoring)

# Dedicated CMK for audit logs (separate from tenant data CMK per CC6.1 separation of duties).
# Attach a key policy granting cloudtrail.amazonaws.com kms:GenerateDataKey* & kms:DescribeKey
# scoped to aws:SourceArn to avoid InsufficientEncryptionPolicyException.
resource "aws_kms_key" "audit_logs" {
  description             = "Dedicated CMK for immutable CloudTrail SOC 2 audit logs"
  deletion_window_in_days = 30
  enable_key_rotation     = true # Mandatory annual rotation evidence for CC6.7
}

# Object Lock MUST be enabled at bucket creation time alongside versioning
resource "aws_s3_bucket" "immutable_audit" {
  bucket              = "prod-soc2-immutable-audit-logs"
  object_lock_enabled = true
}

resource "aws_s3_bucket_versioning" "audit_logs" {
  bucket = aws_s3_bucket.immutable_audit.id
  versioning_configuration {
    status = "Enabled"
  }
}

# Primary automated S3 check verified continuously by Vanta / Drata
resource "aws_s3_bucket_public_access_block" "audit_logs" {
  bucket                  = aws_s3_bucket.immutable_audit.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "audit_logs" {
  bucket = aws_s3_bucket.immutable_audit.id

  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = aws_kms_key.audit_logs.arn
      sse_algorithm     = "aws:kms"
    }
    bucket_key_enabled = true
  }
}

# WORM Object Lock prevents even a compromised root/admin role from erasing CC7.2 audit trails
resource "aws_s3_bucket_object_lock_configuration" "audit_logs_worm" {
  bucket     = aws_s3_bucket.immutable_audit.id
  depends_on = [aws_s3_bucket_versioning.audit_logs]

  rule {
    default_retention {
      mode = "COMPLIANCE"
      days = 365
    }
  }
}

data "aws_caller_identity" "current" {}
data "aws_region" "current" {}

# Bucket policy required BEFORE aws_cloudtrail creation (scoped via aws:SourceArn to prevent confused-deputy writes)
resource "aws_s3_bucket_policy" "cloudtrail_audit" {
  bucket = aws_s3_bucket.immutable_audit.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "AWSCloudTrailAclCheck"
        Effect    = "Allow"
        Principal = { Service = "cloudtrail.amazonaws.com" }
        Action    = "s3:GetBucketAcl"
        Resource  = aws_s3_bucket.immutable_audit.arn
        Condition = {
          StringEquals = {
            "aws:SourceArn" = "arn:aws:cloudtrail:${data.aws_region.current.name}:${data.aws_caller_identity.current.account_id}:trail/prod-soc2-audit-trail"
          }
        }
      },
      {
        Sid       = "AWSCloudTrailWrite"
        Effect    = "Allow"
        Principal = { Service = "cloudtrail.amazonaws.com" }
        Action    = "s3:PutObject"
        Resource  = "${aws_s3_bucket.immutable_audit.arn}/AWSLogs/${data.aws_caller_identity.current.account_id}/*"
        Condition = {
          StringEquals = {
            "s3:x-amz-acl"  = "bucket-owner-full-control"
            "aws:SourceArn" = "arn:aws:cloudtrail:${data.aws_region.current.name}:${data.aws_caller_identity.current.account_id}:trail/prod-soc2-audit-trail"
          }
        }
      }
    ]
  })
}

resource "aws_cloudtrail" "org_trail" {
  name                          = "prod-soc2-audit-trail"
  s3_bucket_name                = aws_s3_bucket.immutable_audit.id
  include_global_service_events = true
  is_multi_region_trail         = true
  enable_log_file_validation    = true # SHA-256 digest chaining for tamper evidence
  kms_key_id                    = aws_kms_key.audit_logs.arn
  depends_on                    = [aws_s3_bucket_policy.cloudtrail_audit, aws_s3_bucket_object_lock_configuration.audit_logs_worm]
}
```

Pair IaC guardrails with five non-negotiable operational baselines that Vanta/Drata verify automatically via API integrations:
1. **Identity**: Okta/Google Workspace SSO + hardware/TOTP MFA everywhere (zero shared root logins, zero static AWS IAM access keys for humans—use AWS IAM Identity Center / OIDC short-lived STS tokens).
2. **Endpoints**: MDM (Kandji/Jamf/Fleet) enforcing FileVault/BitLocker full-disk encryption, OS auto-patching, and $\le 5\text{-minute}$ screen lock on 100% of employee laptops.
3. **SDLC Change Management (CC8.1)**: GitHub branch protection on `main` requiring $\ge 1$ independent peer PR approval, passing CI + SAST/dependency scans (`dependabot`, `trivy`, `gitleaks`), and zero direct pushes.
4. **Vulnerability Management (CC7.1)**: Automated container/OS CVE scanning with documented SLA remediation windows (Critical $\le 7\text{ days}$, High $\le 30\text{ days}$, Medium $\le 90\text{ days}$).
5. **Access Reviews**: Automated quarterly user-access recertification and $\le 24\text{-hour}$ offboarding revocation runbooks.

### GDPR DPA, Subprocessors & Zero-Data-Retention (ZDR) LLM Agreements

For any product touching EU/UK personal data—or any AI-powered B2B platform sending enterprise data to foundation models—InfoSec and Privacy Counsel examine three legal-technical interfaces:

#### 1. GDPR Data Processing Addendum (DPA) & Transfer Mechanics
- **Roles**: Your customer is the **Data Controller** (decides *why* and *how* personal data is processed); your SaaS platform is the **Data Processor** (processes data strictly on documented customer instructions); your cloud/infra vendors are **Subprocessors**.
- **Cross-Border Transfers**: Embed the **2021 EU Standard Contractual Clauses (SCCs)** (Module Two: Controller-to-Processor; Module Three: Processor-to-Processor) plus the **UK International Data Transfer Addendum (IDTA)** directly into your standard DPA (and certify under the **EU-US Data Privacy Framework (DPF)** if targeting European enterprise buyers at scale, keeping SCCs as contractual fallback). Maintain a boilerplate **Transfer Impact Assessment (TIA)** evaluating US surveillance exposure under FISA Section 702 and highlighting encryption/data-minimization safeguards.
- **Breach Notification Window**: GDPR Article 33 gives the *Controller* 72 hours to notify supervisory authorities, so enterprise DPAs demand Processor notification within **"without undue delay and no later than 24–48 hours"** *after confirmation* of a Personal Data Breach. Always negotiate **"upon confirmation"** (not *"upon suspicion"*—otherwise every noisy IDS alert triggers a legal breach notice!).
- **Subprocessor Governance**: Offer a **general written authorization** model with a public subprocessors URL + email/RSS subscription granting **30 days' advance notice** before adding a new subprocessor, with a customer right to object on reasonable data-protection grounds.

#### 2. Zero-Data-Retention (ZDR) LLM Vendor Agreements
If your product invokes external LLM APIs (Anthropic, OpenAI, Google, Cohere), standard commercial API terms guarantee **"no training on API data,"** *but* still retain prompts and completions on disk for **up to 30 days** for trust-and-safety abuse monitoring. Regulated enterprises (finance, healthcare, legal, Fortune 500 tech) routinely reject 30-day third-party prompt persistence!

To pass AI Security Review on the first pass:
- **Contractual ZDR Addendum**: Execute a formal **Zero-Data-Retention (ZDR)** agreement with your model provider—or route enterprise tenants through VPC-peered enterprise cloud endpoints (**AWS Bedrock** via PrivateLink, **Azure OpenAI** with abuse-monitoring opt-out approved, or **Google Cloud Vertex AI** with ZDR enabled) where prompts/outputs never leave your cloud provider's compliance boundary and incur zero disk persistence.
- **Architectural PII Redaction & Tenant Isolation**: Scrub high-risk identifiers before inference, enforce strict tenant-scoped caching (never share semantic/KV prompt caches across tenants!), and log only sanitized metadata (`token_count`, `latency_ms`, `model_id`, `policy_hash`)—never raw customer payloads—in observability stacks like Datadog or Sentry.

```yaml
# config/ai-governance-policy.yaml
# Runtime policy manifest referenced in DPA Annex II (TOMs) & Enterprise AI Addendum
tenant_tier: enterprise_zdr
inference_routing:
  allowed_endpoints:
    - provider: aws_bedrock
      region: eu-central-1          # Enforces EU data residency for EEA tenants
      vpce_privatelink: true        # Zero traversal over public internet
      model_training_opt_out: enforced
      provider_prompt_retention_hours: 0
  fallback_behavior: fail_closed    # Never silently fall back to non-ZDR public API

data_hygiene:
  pre_inference_redaction:
    enabled: true
    detectors: [SSN, CREDIT_CARD, IBAN, AWS_SECRET_KEY, PRIVATE_PEM]
    replacement_strategy: deterministic_ephemeral_token
  prompt_cache_isolation: per_tenant_kms_salt
  observability_logging:
    log_raw_prompts: false
    log_raw_completions: false
    retained_fields: [request_id, tenant_id, model_id, input_tokens, output_tokens, p99_ms]
```

---

## 4. Practical Contract Redlining for Founders & Tech Leads

> [!NOTE]
> *Operational Playbook Disclaimer*: The frameworks below reflect commercial SaaS market norms for technical founders and engineering leaders managing deal velocity. Always engage specialized commercial SaaS counsel before executing bespoke liability, indemnity, or regulatory commitments.

When Legal sends back a 45-page redlined Word document on a $\$50\text{k}$ deal, inexperienced founders either (a) panic and accept catastrophic uncapped risk just to close the quarter, or (b) forward the entire doc blindly to an hourly law firm that bills $\$18{,}000$ arguing over punctuation. Understanding **document hierarchy** and the **six load-bearing clauses** lets you resolve 85% of commercial redlines in a single 30-minute principals' call.

### Contract Document Hierarchy & Order of Precedence

Enterprise SaaS contracts are modular stacks. Explicitly define an **Order of Precedence** clause in your MSA so conflicts resolve deterministically:

1. **Order Form (Highest Precedence for Commercial Terms)**: ACV, seat/usage tiers, overage rates, subscription term, payment schedule, and explicit deal-specific amendments.
2. **DPA / BAA (Highest Precedence for Privacy & Security)**: GDPR/HIPAA obligations, subprocessors, breach notification, and ZDR commitments.
3. **Master Services Agreement — MSA (Core Legal Engine)**: Limitation of Liability, IP ownership, Indemnification, Warranties, Confidentiality, Governing Law, and Termination.
4. **Service Level Agreement — SLA**: Uptime calculation, scheduled maintenance exclusions, and service-credit remedy schedule.
5. **Acceptable Use Policy — AUP & Documentation**: Rate limits, prohibited content, and security rules.

> [!WARNING]
> **The Precedence Inversion Trap**: Never allow an Order Form to be *"subject to and superseded by the MSA"* if you negotiated a special liability cap, opt-out clause, or custom billing schedule in the Order Form. Draft the precedence clause as: *"In the event of conflict, the Order Form governs solely for commercial terms and express section-specific overrides; the DPA governs solely for Personal Data processing; the MSA governs all other legal terms."*

### The 6 Load-Bearing Clauses: Redline Playbook

| Contract Clause | Buyer's Aggressive Opening Ask | Market-Standard Fallback Position | Walk-Away Red Line |
| :--- | :--- | :--- | :--- |
| **1. Limitation of Liability (LoL) & Super-Caps** | Uncapped liability for Vendor; or $5\times$ fees for everything; Buyer liability capped at fees paid | **General Cap**: Mutual cap at **12 months' fees paid or payable** prior to claim. **Super-Cap**: **$2\times\text{--}3\times$ 12-month fees** (or fixed ceiling $\le$ your Cyber Insurance policy, e.g., $\$1\text{M}$) strictly for **Data Breach / Confidentiality**; mutual waiver of consequential/indirect damages. | **Uncapped general or data-breach liability** on a sub-$\$500\text{k}$ deal (makes your company uninsurable and un-acquirable in M&A diligence). |
| **2. IP Ownership & Outputs** | Broad *"Work Made for Hire"* assigning all deliverables, connectors, and learnings to Buyer | Buyer owns **Customer Data & Customer Outputs**; Vendor retains 100% of **Platform IP, Background IP, Connectors/SDKs, Feedback license**, and **Aggregated/De-identified Telemetry** (strictly non-reidentifiable). | Any clause restricting you from reusing architecture patterns, integrations, or anonymized performance telemetry across other customers. |
| **3. Indemnification** | Vendor indemnifies Buyer for *"any breach of Agreement, negligence, or regulatory fine"* (uncapped) | **IP Infringement**: Vendor defends third-party copyright/patent claims against *unmodified* platform use, subject to mitigation ladder (procure rights $\to$ modify $\to$ prorated refund). **Data Breach**: Strictly **inside the Super-Cap**. | Uncapped indemnity for *"any breach of contract"* (which quietly swallows and nullifies your entire Limitation of Liability clause!). |
| **4. SLA & Uptime Credits** | 99.99% uptime ($4.38\text{ min/mo}$), cash refunds, and breach-of-contract damages on any outage | **99.9%** ($43.8\text{ min/mo}$) or **99.95%** ($21.9\text{ min/mo}$), excluding scheduled maintenance & third-party cloud outages; service credits (5%–25% of monthly fee) as **sole and exclusive remedy**; chronic-failure termination if $< 99.5\%$ for **3 consecutive months**. | Missing *"sole and exclusive remedy"* language—allowing a 60-minute outage to become a $\$2\text{M}$ lost-revenue lawsuit. |
| **5. Auto-Renewal, Uplifts & Termination** | Termination for convenience at any time with prorated refund; zero price increases forever | **Notice Window**: 30–45 days non-renewal notice (drop aggressive 90-day auto-renewal traps). **Uplift Cap**: Renewal increases capped at **CPI or 5%–7%**. **Termination**: Only for uncured material breach (30-day cure period) or chronic SLA failure. | **Termination for convenience with refund** on a discounted annual deal (destroys ARR recognition under ASC 606 and valuation multiples). |
| **6. Payment Terms (Net-30 / Net-60)** | Net-90 or Net-120 payment terms paid quarterly in arrears | **Annual Upfront, Net-30** standard. Concede **Net-45 or Net-60** for Fortune 500 *only* as a documented Give-Get (e.g., in exchange for 2-year commitment, list price, or signature by month-end). Late-fee interest ($1.5\%/\text{mo}$) + suspension right after 30 days overdue + notice. | Net-90+ with monthly arrears billing (forces a lean startup to act as an unsecured bank financing a billion-dollar corporation). |

### Quantifying Working Capital Impact of Payment Terms

Conceding Net-90 instead of Net-30 Annual Upfront on a growing B2B book creates a severe **Working Capital Trough** ($\Delta \text{WC}$) that can starve a bootstrapped or seed-stage startup despite strong GAAP revenue:

$$
\Delta \text{WC}_{\text{receivables}} = \frac{\text{Annual Billed Bookings}}{365} \times (\text{DSO}_{\text{new}} - \text{DSO}_{\text{base}})
$$

On $\$2{,}400{,}000$ in annual bookings, slipping from $\text{DSO} = 30\text{ days}$ to $\text{DSO} = 90\text{ days}$ traps **$\$394{,}521$ in dead Accounts Receivable** permanently—equivalent to two full senior engineering salaries locked inside enterprise AP queues. Treat every 30 days of payment-term extension as a **real financing and working-capital cost** worth roughly $1.5\%\text{--}2.5\%$ of ACV (reflecting ~18%–30% startup cost of capital or invoice factoring rates) when trading in negotiations.

### Executing Fast Redlines Without Outside-Counsel Burn

<doc-steps>
<doc-step title="1. Start from Standardized Open Agreements (Common Paper / Bonterms)">

For deals under $\$150\text{k}$ ACV, never send a 35-page archaic law-firm MSA full of one-sided landmines—it guarantees 3 weeks of retaliatory redlining. Anchor on **Common Paper Cloud Service Agreement** or **Bonterms Cloud Terms** (standardized, balanced open-source legal frameworks already pre-approved by thousands of enterprise legal departments). State upfront: *"Our agreement uses the unmodified Common Paper standard terms with a 2-page Cover Page—your counsel only needs to review the Cover Page."*

</doc-step>
<doc-step title="2. Refuse Buyer Paper Below $150k ACV (Or Price the Legal Tax)">

Enterprise procurement frequently says *"we only sign on our own Master Vendor Agreement."* Buyer templates are written for hardware manufacturing or staffing agencies—they contain physical-delivery clauses, work-made-for-hire IP grabs, and uncapped indemnities that take $\$15\text{k} - \$25\text{k}$ of legal fees to rewrite for multi-tenant SaaS. Politely push back: *"Because we deliver a multi-tenant cloud service, our MSA maps directly to our SOC 2 and cloud architecture. Reviewing a bespoke template typically adds 4–6 weeks and puts your June 15 go-live at risk—can we start from our 6-page Common Paper MSA and redline the 3 clauses your counsel cares about?"*

</doc-step>
<doc-step title="3. Collapse Multi-Round Track-Changes into One Issues List Call">

Never let two law firms trade 4 rounds of asynchronous Word track-changes—each round adds 7–10 days and encourages defensive over-lawyering. After receiving Round 1 redlines, group all non-trivial edits into a **1-page Issues List Table** (typically only 4–6 substantive points: LoL Super-Cap, Breach Notice Hours, IP Output definition, Auto-Renewal Notice, Payment Terms) and book a **30-minute live call** with the business Champion + both Legal leads. Business owners resolve 90% of risk tolerances in real time when Legal hears the VP say *"we accept a 2x super-cap so we can hit our Q2 launch."*

</doc-step>
<doc-step title="4. Enforce the Commercial Give-Get Trade Matrix">

Never grant a free concession. Every legal or commercial "Give" must be paired with an explicit buyer "Get":
- **Give**: Net-60 payment terms $\longleftrightarrow$ **Get**: 24-month commitment OR countersignature by Friday 17:00.
- **Give**: 2x Data Breach Super-Cap $\longleftrightarrow$ **Get**: Accept standard SLA exclusive-remedy wording and drop buyer-paper demand.
- **Give**: 10% Year-1 multi-year discount $\longleftrightarrow$ **Get**: Public logo rights + anonymized ROI case study upon hitting KPIs 1–3.

</doc-step>
</doc-steps>

---

## 5. Anti-Ghosting Diagnostics & Operational Pipeline Hygiene

Enterprise deals rarely die in an explosion—they die quietly in a **zombie state** where the Champion stops replying to Slack, procurement sits on "pending internal review" for 19 days, and the founder keeps forecasting the deal for three consecutive months. Treat pipeline hygiene like production SLO monitoring: **instrument leading decay signals in your CRM/warehouse** and enforce automated triage.

### Automated Deal-Risk & Zombie-POC Telemetry (SQL)

Run a weekly pipeline audit query against your CRM warehouse (`deals`, `poc_sessions`, `activity_logs`) to surface single-threaded risk, MEDDPICC gaps, and stalled POCs before they distort hiring or burn-rate forecasts:

```sql
-- Weekly Enterprise Pipeline Hygiene & Anti-Ghosting Diagnostic
WITH deal_telemetry AS (
  SELECT
    d.deal_id,
    d.account_name,
    d.acv_usd,
    d.stage,
    d.meddpicc_score,
    d.eb_engaged_directly,
    d.infosec_started_at,
    d.legal_redlines_started_at,
    d.target_golive_date,
    FLOOR(EXTRACT(EPOCH FROM (NOW() - MIN(p.started_at))) / 86400) AS poc_age_days,
    -- Fall back to stage_entered_at when buyer has zero inbound replies so total ghosts are flagged
    FLOOR(
      EXTRACT(EPOCH FROM (NOW() - COALESCE(MAX(a.occurred_at), d.stage_entered_at))) / 86400
    )                                                              AS days_since_buyer_reply,
    COUNT(DISTINCT a.contact_id) FILTER (
      WHERE a.direction = 'inbound'
        AND a.occurred_at >= NOW() - INTERVAL '21 days'
    )                                                              AS active_buyer_threads
  FROM crm.deals d
  LEFT JOIN crm.poc_sessions p
    ON p.deal_id = d.deal_id AND p.status = 'active'
  LEFT JOIN crm.activity_logs a
    ON a.deal_id = d.deal_id AND a.direction = 'inbound'
  WHERE d.stage IN ('poc_active', 'security_legal', 'negotiation')
    AND d.acv_usd >= 10000
  GROUP BY
    d.deal_id, d.account_name, d.acv_usd, d.stage,
    d.meddpicc_score, d.eb_engaged_directly,
    d.infosec_started_at, d.legal_redlines_started_at,
    d.target_golive_date, d.stage_entered_at
)
SELECT
  deal_id,
  account_name,
  acv_usd,
  stage,
  meddpicc_score,
  poc_age_days,
  days_since_buyer_reply,
  active_buyer_threads,
  ARRAY_REMOVE(ARRAY[
    CASE WHEN meddpicc_score < 10                  THEN 'LOW_MEDDPICC' END,
    CASE WHEN NOT eb_engaged_directly              THEN 'NO_ECONOMIC_BUYER' END,
    CASE WHEN active_buyer_threads <= 1            THEN 'SINGLE_THREADED_RISK' END,
    CASE WHEN poc_age_days > 30                    THEN 'POC_OVERDUE_TEARDOWN' END,
    CASE WHEN poc_age_days >= 7
          AND infosec_started_at IS NULL           THEN 'SERIALIZED_INFOSEC_LAG' END,
    CASE WHEN days_since_buyer_reply >= 10         THEN 'GHOSTING_ALERT' END
  ], NULL) AS risk_flags
FROM deal_telemetry
ORDER BY acv_usd DESC;
```

### The Pattern-Interrupt Protocol for Stalled Deals

When a deal triggers `GHOSTING_ALERT` ($\ge 10\text{ calendar days}$—roughly 7–8 business days—of silence after a POC or redline delivery), stop sending polite, low-status check-ins (*"Just bumping this to the top of your inbox! Any update?"*)—those messages signal infinite availability and invite further ignoring.

Instead, send a **3-line executive pattern-interrupt** that grants explicit permission to say "No" and sets a concrete operational boundary:

> *"Hi [Name] — since we haven't connected since May 14 and InfoSec review hasn't kicked off, I'm assuming priorities shifted internally for Q2. Unless I hear otherwise by Thursday 17:00, I'll schedule automated teardown of your POC cluster on Friday morning and archive the Q2 pricing hold so we don't clutter your inbox. If the June 15 migration is still live, reply with a 10-minute slot tomorrow and we'll unblock InfoSec together."*

Empirical outcome: ~40% of silent Champions respond within 4 hours with the real internal blocker (e.g., *"Sorry—our VP paused discretionary spend until the Q3 board meeting next Tuesday, please hold the cluster"*), giving you actionable truth; the other ~60% confirm a clean loss immediately, reclaiming your engineering calendar and purging phantom revenue from your pipeline.

---

## 6. Enterprise Closing Readiness Checklist

Before scaling outbound or founder-led enterprise sales from $\$10\text{k}$ to $\$250\text{k}+$ ACV, verify these architectural and operational prerequisites are live in production:

- **Qualification Discipline**: CRM enforces mandatory MEDDPICC fields; zero custom SE/Staff engineering hours allocated below $10/16$ score or without Economic Buyer visibility.
- **Anti-Free-Work Boundaries**: Written 1-page POC Charter with 3 measurable KPIs, pre-agreed pricing envelope, hard TTL sandbox credential expiry, and paid-pilot or conditional opt-out commercial structure.
- **Parallelized MAP**: Reverse-engineered from the buyer's Compelling Event with named Customer owners across Technical, InfoSec, and Legal tracks running concurrently from Day 0.
- **Self-Serve Trust Center**: Click-wrap NDA portal hosting SOC 2 Type II (+ bridge letter), annual gray-box pentest executive summary, pre-completed CAIQ v4 / SIG Lite, Architecture DFD, and pre-signed GDPR DPA with 2021 SCCs + Subprocessors RSS.
- **AI / ZDR Compliance**: Contractual Zero-Data-Retention LLM agreements (or VPC-peered Bedrock/Azure/Vertex endpoints), fail-closed inference routing, and zero raw-payload observability logging.
- **Standardized Legal Stack**: Common Paper / Bonterms MSA baseline, explicit Order of Precedence, 12-month general LoL cap, bounded $2\times\text{--}3\times$ Data Breach Super-Cap aligned to Cyber E&O coverage, exclusive-remedy SLA credits, and a disciplined Give-Get redline trade matrix.
