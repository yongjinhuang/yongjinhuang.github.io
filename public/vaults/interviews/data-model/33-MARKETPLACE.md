# Data Model: Marketplace (Airbnb/Etsy/eBay)

A two-sided marketplace connects buyers and sellers, earning revenue by facilitating transactions. The data model must handle the full lifecycle: seller onboarding with KYC verification, hierarchical product categorization, listing management with quality scoring, payment escrow for trust, bilateral reviews, and dispute resolution. The core design challenge is building trust between strangers through escrow, reviews, and seller tiers.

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
      max-width: 1392px;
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
    svg { display: block; width: 100%; min-width: 1392px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>High-Level Architecture</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1392 1604" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="33-marketplace-0-0-title 33-marketplace-0-0-desc">
        <title id="33-marketplace-0-0-title">High-Level Architecture</title>
        <desc id="33-marketplace-0-0-desc">Architecture diagram for High-Level Architecture illustrating relationships across Buyer Client, Seller Client, Load Balancer, API Gateway and 14 related components.</desc>
        <defs>
          <pattern id="33-marketplace-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="33-marketplace-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="33-marketplace-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="33-marketplace-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="33-marketplace-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#33-marketplace-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 540,140 V 168 Q 540,176 548,176 H 613 Q 621,176 621,184 V 260" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 644,324 V 357 Q 644,360 641,360 H 641 Q 638,360 638,363 V 428" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#33-marketplace-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 744,140 V 184 Q 744,192 736,192 H 675 Q 667,192 667,200 V 260" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 591,492 V 520 Q 591,528 583,528 H 244 Q 236,528 236,536 V 676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 262,740 V 768 Q 262,776 270,776 H 1208 Q 1216,776 1216,784 V 1296 Q 1216,1304 1208,1304 H 733 Q 725,1304 725,1312 V 1452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 611,492 V 536 Q 611,544 603,544 H 456 Q 448,544 448,552 V 676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 471,740 V 784 Q 471,792 479,792 H 1224 Q 1232,792 1232,800 V 1312 Q 1232,1320 1224,1320 H 756 Q 748,1320 748,1328 V 1452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 632,492 V 552 Q 632,560 640,560 H 648 Q 656,560 656,568 V 676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 648,740 V 800 Q 648,808 656,808 H 1112 Q 1120,808 1120,816 V 988" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 652,492 V 568 Q 652,576 660,576 H 848 Q 856,576 856,584 V 676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 870,740 V 816 Q 870,824 878,824 H 1114 a 6,6 0 0,1 12,0 H 1210 a 6,6 0 0,1 12,0 H 1240 Q 1248,824 1248,832 V 1328 Q 1248,1336 1240,1336 H 779 Q 771,1336 771,1344 V 1452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 898,740 V 832 Q 898,840 906,840 H 1114 a 6,6 0 0,1 12,0 H 1210 a 6,6 0 0,1 12,0 H 1226 a 6,6 0 0,1 12,0 H 1256 Q 1264,840 1264,848 V 1080 Q 1264,1088 1256,1088 H 1254 a 6,6 0 0,0 -12,0 H 1238 a 6,6 0 0,0 -12,0 H 1222 a 6,6 0 0,0 -12,0 H 571 Q 563,1088 563,1096 V 1204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 544,1268 V 1348 Q 544,1352 540,1352 H 540 Q 536,1352 536,1356 V 1452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 693,492 V 584 Q 693,592 701,592 H 850 a 6,6 0 0,1 12,0 H 1272 Q 1280,592 1280,600 V 1096 Q 1280,1104 1272,1104 H 1254 a 6,6 0 0,0 -12,0 H 1238 a 6,6 0 0,0 -12,0 H 1222 a 6,6 0 0,0 -12,0 H 775 Q 767,1104 767,1112 V 1204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 740,1268 V 1360 Q 740,1368 732,1368 H 731 a 6,6 0 0,0 -12,0 H 709 Q 701,1368 701,1376 V 1452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 673,492 V 600 Q 673,608 681,608 H 850 a 6,6 0 0,1 12,0 H 1052 Q 1060,608 1060,616 V 676" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1064,740 V 848 Q 1064,856 1072,856 H 1114 a 6,6 0 0,1 12,0 H 1210 a 6,6 0 0,1 12,0 H 1226 a 6,6 0 0,1 12,0 H 1242 a 6,6 0 0,1 12,0 H 1258 a 6,6 0 0,1 12,0 H 1288 Q 1296,856 1296,864 V 1376 Q 1296,1384 1288,1384 H 803 Q 795,1384 795,1392 V 1452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 210,740 V 864 Q 210,872 218,872 H 392 Q 400,872 400,880 V 988" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 425,740 V 880 Q 425,888 433,888 H 896 Q 904,888 904,896 V 988" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 842,740 V 896 Q 842,904 834,904 H 670 Q 662,904 662,912 V 988" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 814,740 V 912 Q 814,920 806,920 H 668 a 6,6 0 0,0 -12,0 H 406 a 6,6 0 0,0 -12,0 H 172 Q 164,920 164,928 V 988" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 187,1052 V 1112 Q 187,1120 195,1120 H 557 a 6,6 0 0,1 12,0 H 713 Q 721,1120 721,1128 V 1204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 141,1052 V 1128 Q 141,1136 149,1136 H 509 Q 517,1136 517,1144 V 1204" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 644,324 V 357 Q 644,360 641,360 H 641 Q 638,360 638,363 V 428"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Buyer Client, Seller Client">
          <rect class="dd-mask" x="464" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="464" y="76" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="472" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="488" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="540" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Buyer Client</text>
          <rect class="dd-mask" x="668" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="668" y="76" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="676" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="692" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="744" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Seller Client</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Load Balancer">
          <rect class="dd-mask" x="568" y="260" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="568" y="260" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="576" y="266" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="590" y="275" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="644" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: API Gateway">
          <rect class="dd-mask" x="564" y="428" width="156" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="564" y="428" width="156" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="572" y="434" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="588" y="443" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="642" y="471" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
          <text class="dd-wm-accent" x="712" y="486" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: User / KYC Service, Catalog Service, Search Service">
          <rect class="dd-mask" x="152" y="676" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="152" y="676" width="168" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="160" y="682" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="176" y="691" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="236" y="719" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User / KYC Service</text>
          <rect class="dd-mask" x="372" y="676" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="372" y="676" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="380" y="682" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="398" y="691" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="448" y="719" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Catalog Service</text>
          <rect class="dd-mask" x="576" y="676" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="576" y="676" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="584" y="682" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="598" y="691" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="652" y="719" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search Service</text>
          <rect class="dd-mask" x="780" y="676" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="780" y="676" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="788" y="682" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="802" y="691" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="856" y="719" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Service</text>
          <rect class="dd-mask" x="984" y="676" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="984" y="676" width="152" height="64" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="992" y="682" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="1006" y="691" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="1060" y="719" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dispute Service</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Search Index, CDN / Image Storage, KYC Verification Provider">
          <rect class="dd-mask" x="1044" y="988" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1044" y="988" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1052" y="994" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1066" y="1003" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="1120" y="1031" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search Index</text>
          <rect class="dd-mask" x="816" y="988" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="816" y="988" width="176" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="824" y="994" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="842" y="1003" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="904" y="1031" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN / Image Storage</text>
          <rect class="dd-mask" x="292" y="988" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="988" width="216" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="994" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="1003" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="400" y="1031" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">KYC Verification Provider</text>
          <rect class="dd-mask" x="560" y="988" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="560" y="988" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="568" y="994" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="582" y="1003" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="662" y="1031" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shipping / Tracking API</text>
          <rect class="dd-mask" x="88" y="988" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="988" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="994" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="114" y="1003" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="164" y="1031" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Message Queue</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Escrow Service, Review Service">
          <rect class="dd-mask" x="464" y="1204" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="464" y="1204" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="472" y="1210" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="486" y="1219" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="540" y="1247" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Escrow Service</text>
          <rect class="dd-mask" x="668" y="1204" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="668" y="1204" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="676" y="1210" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="690" y="1219" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="744" y="1247" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Review Service</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: PostgreSQL, Payment Gateway">
          <rect class="dd-mask" x="668" y="1452" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="668" y="1452" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="676" y="1458" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="690" y="1467" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="744" y="1495" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL</text>
          <rect class="dd-mask" x="464" y="1452" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="464" y="1452" width="152" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="472" y="1458" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="488" y="1467" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="540" y="1489" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Gateway</text>
          <text class="dd-txt-muted" x="540" y="1507" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">e.g. Stripe Connect</text>
        </g>
        <line class="dd-rule" x1="40" y1="1552" x2="1352" y2="1552" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1568" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1580" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1588" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1580" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1588" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1580" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1588" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1580" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1588" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-external" x="495" y="1580" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="515" y="1588" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

---

## Table Responsibilities

| Table                | Purpose                                                        | Storage                 | Key Characteristic                                                 |
| -------------------- | -------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------ |
| **users**            | Unified buyer/seller accounts                                  | PostgreSQL              | Single identity table so any buyer can onboard as a seller         |
| **seller_profiles**  | KYC verification level (`1..4`), seller tier, ratings & payout | PostgreSQL              | Progressive KYC levels unlock higher selling limits and badges     |
| **categories**       | Self-referencing taxonomy tree with `allowed_attributes_json`  | PostgreSQL + Cache      | Leaf categories define structured facet schemas without DDL changes|
| **listings**         | Item catalog, condition, multi-currency price & `quality_score`| PostgreSQL + SearchIdx  | Pre-computed `quality_score` blends media, text & conversion rate  |
| **listing_photos**   | Ordered CDN image gallery per listing                          | PostgreSQL + S3/CDN     | `display_order` controls hero thumbnail and gallery sequencing     |
| **shipping_options** | Per-listing destination rates and carrier transit windows      | PostgreSQL              | Enables international/domestic shipping filtering at discovery     |
| **orders**           | Purchase contract, escrow lifecycle, locked fee & payout split | PostgreSQL              | Locks `platform_fee` + `seller_payout` and FX conversion at order  |
| **reviews**          | Double-blind bilateral ratings (`buyer <-> seller`)            | PostgreSQL              | Held hidden until both submit (or window closes) to curb retaliation|
| **disputes**         | Evidence-backed mediation and escrow resolution state machine  | PostgreSQL              | Freezes escrow release during open/mediation/escalated stages      |

---

## Detailed Field Descriptions

### users, seller_profiles & categories (PostgreSQL)

| Column                               | Type                                                      | Constraints                | Why It Exists                                                                                           |
| ------------------------------------ | --------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------- |
| users.user_id                        | UUID                                                      | PK                         | Unified account ID used across buying, selling, reviews, and disputes.                                  |
| users.email                          | VARCHAR(255)                                              | UNIQUE, NOT NULL           | Verified contact and login credential.                                                                  |
| seller_profiles.seller_id            | UUID                                                      | PK, FK -> users.user_id    | 1:1 extension created when a user begins seller onboarding.                                             |
| seller_profiles.kyc_level            | SMALLINT                                                  | NOT NULL, CHECK (`1..4`)   | `1`=email, `2`=gov ID, `3`=address, `4`=business docs; enforces progressive GMV caps.                   |
| seller_profiles.tier                 | ENUM('new', 'standard', 'top_rated', 'power_seller')      | NOT NULL                   | Composite trust badge combining volume, `avg_rating`, response speed, and low dispute rate.             |
| seller_profiles.avg_rating           | DECIMAL(3,2)                                              | NOT NULL, DEFAULT 0        | Denormalized rating updated when bilateral `reviews` are revealed.                                      |
| seller_profiles.review_count         | INT                                                       | NOT NULL, DEFAULT 0        | Distinguishes a `4.8` across 5,000 sales from a `5.0` across 2 sales.                                   |
| seller_profiles.payout_account_id    | VARCHAR(128)                                              | NOT NULL                   | External Stripe Connect / bank settlement reference receiving released escrow funds.                    |
| categories.category_id               | UUID                                                      | PK                         | Node in the hierarchical product taxonomy.                                                              |
| categories.parent_id                 | UUID                                                      | FK -> categories, NULLABLE | Self-referencing pointer (`NULL` for root nodes like `Electronics`).                                    |
| categories.depth                     | SMALLINT                                                  | NOT NULL                   | Tree level (`0, 1, 2...`) for UI hierarchy validation.                                                  |
| categories.is_leaf                   | BOOLEAN                                                   | NOT NULL                   | Enforces invariant that `listings` attach only to specific leaf categories (`Gaming Laptops`).          |
| categories.allowed_attributes_json   | JSONB                                                     | NOT NULL                   | Schema of structured attributes (`ram_gb`, `vintage_year`) valid for listings in this leaf category.    |

### listings, listing_photos & shipping_options (PostgreSQL)

| Column                               | Type                                                      | Constraints                | Why It Exists                                                                                           |
| ------------------------------------ | --------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------- |
| listings.listing_id                  | UUID                                                      | PK                         | Unique marketplace listing identifier synced to the search index.                                       |
| listings.seller_id                   | UUID                                                      | FK -> seller_profiles      | Owning seller.                                                                                          |
| listings.category_id                 | UUID                                                      | FK -> categories, INDEX    | Leaf category governing facet filters.                                                                  |
| listings.title / description         | VARCHAR(255) / TEXT                                       | NOT NULL                   | Indexed full-text copy; description word count (`> 100` words) feeds `quality_score`.                   |
| listings.condition                   | ENUM('new', 'like_new', 'good', 'fair', 'refurbished')    | NOT NULL                   | Critical trust expectation in secondhand/vintage marketplaces; benchmarked in "not as described" claims.|
| listings.price_cents / currency      | INT / VARCHAR(3)                                          | NOT NULL                   | Seller's native listing price and ISO currency.                                                         |
| listings.attributes_json             | JSONB                                                     | NOT NULL, GIN INDEX        | Validated key-value attributes conforming to `categories.allowed_attributes_json`.                      |
| listings.quantity                    | INT                                                       | NOT NULL, CHECK (`>= 0`)   | Remaining stock decremented atomically on purchase (`1` for one-of-a-kind vintage items).               |
| listings.quantity_sold               | INT                                                       | NOT NULL, DEFAULT 0        | Social-proof and search-ranking signal.                                                                 |
| listings.view_count                  | BIGINT                                                    | NOT NULL, DEFAULT 0        | Buffered view counter used to compute historical listing conversion rate.                               |
| listings.quality_score               | FLOAT                                                     | NOT NULL, INDEX            | Pre-computed `[0.0, 1.0]` search rank feature (photo count, description depth, price competitiveness).  |
| listings.status                      | ENUM('draft', 'active', 'sold_out', 'removed')            | NOT NULL, INDEX            | Controls search index visibility.                                                                       |
| listing_photos.photo_id              | UUID                                                      | PK                         | Individual listing image metadata row.                                                                  |
| listing_photos.listing_id            | UUID                                                      | FK -> listings, INDEX      | Parent listing (`>= 3` photos boosts `quality_score`).                                                  |
| listing_photos.cdn_url               | VARCHAR(512)                                              | NOT NULL                   | CDN image URL (raw binary stored in object storage).                                                    |
| listing_photos.display_order         | SMALLINT                                                  | NOT NULL                   | `0` = primary card thumbnail; `1..N` = gallery sequence.                                                |
| shipping_options.shipping_option_id  | UUID                                                      | PK                         | Selectable shipping tier for a listing.                                                                 |
| shipping_options.listing_id          | UUID                                                      | FK -> listings, INDEX      | Parent listing.                                                                                         |
| shipping_options.destination_region  | VARCHAR(64)                                               | NOT NULL                   | Target country/zone (`US`, `EU`, `WORLDWIDE`) enabling "Ships to me" search filters.                    |
| shipping_options.price_cents         | INT                                                       | NOT NULL, CHECK (`>= 0`)   | Shipping charge (`0` for free shipping).                                                                |

### orders, reviews & disputes (PostgreSQL)

| Column                          | Type                                                                                           | Constraints                  | Why It Exists                                                                                           |
| ------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| orders.order_id                 | UUID                                                                                           | PK                           | Escrowed transaction contract between `buyer_id` and `seller_id`.                                       |
| orders.buyer_id / seller_id     | UUID                                                                                           | FK -> users / seller_profiles| Counterparties to the transaction.                                                                      |
| orders.listing_id               | UUID                                                                                           | FK -> listings               | Purchased listing.                                                                                      |
| orders.shipping_option_id       | UUID                                                                                           | FK -> shipping_options       | Chosen delivery method.                                                                                 |
| orders.listing_price_cents      | INT                                                                                            | NOT NULL                     | Locked seller price in `listing_currency` at purchase time.                                             |
| orders.buyer_paid_cents         | INT                                                                                            | NOT NULL                     | Amount charged in `buyer_currency` (locks FX rate at checkout).                                         |
| orders.platform_fee             | INT                                                                                            | NOT NULL                     | Marketplace take-rate locked at checkout (discounted for higher `seller_profiles.tier`).                |
| orders.seller_payout            | INT                                                                                            | NOT NULL                     | Net amount held in escrow to release to `payout_account_id` after the 3-day inspection grace window.    |
| orders.tracking_number          | VARCHAR(128)                                                                                   | NULLABLE                     | Carrier tracking ID integrated via webhook to auto-detect `delivered` status.                           |
| orders.status                   | ENUM('paid', 'escrowed', 'shipped', 'delivered', 'completed', 'disputed', 'refunded')          | NOT NULL, INDEX              | Drives escrow hold/release timer: `completed` triggers payout transfer; `disputed` freezes escrow.      |
| orders.idempotency_key          | VARCHAR(64)                                                                                    | UNIQUE, NOT NULL             | Guarantees safe checkout retries without duplicate charges or double stock decrements.                  |
| orders.escrow_release_at        | TIMESTAMP                                                                                      | NULLABLE, INDEX              | Set to `delivered_at + INTERVAL '3 days'`; scanned by escrow release worker when no dispute exists.     |
| reviews.review_id               | UUID                                                                                           | PK                           | Bilateral trust record (`UNIQUE (order_id, reviewer_id)` requires a completed order).                   |
| reviews.order_id                | UUID                                                                                           | FK -> orders, INDEX          | Prevents fake reviews without an actual verified transaction.                                           |
| reviews.reviewer_id/reviewee_id | UUID                                                                                           | FK -> users                  | Supports both buyer-reviewing-seller and seller-reviewing-buyer.                                        |
| reviews.rating / comment        | SMALLINT / TEXT                                                                                | CHECK (`1 <= rating <= 5`)   | Star score and qualitative review checked for incentivized-review abuse.                                |
| reviews.is_revealed             | BOOLEAN                                                                                        | NOT NULL, DEFAULT false      | Kept `false` until both parties submit (or 14-day window expires) so neither can retaliate!             |
| disputes.dispute_id             | UUID                                                                                           | PK                           | Buyer/seller conflict record freezing escrow release.                                                   |
| disputes.order_id               | UUID                                                                                           | FK -> orders, UNIQUE         | At most one dispute lifecycle per order.                                                                |
| disputes.reason                 | ENUM('not_received', 'not_as_described', 'damaged')                                            | NOT NULL                     | Categorizes required evidence (carrier proof vs listing photo comparison).                              |
| disputes.evidence_json          | JSONB                                                                                          | NOT NULL                     | Buyer photos/messages and seller counter-evidence (tracking proof, packing video).                      |
| disputes.status                 | ENUM('open', 'mediation', 'escalated', 'closed')                                               | NOT NULL, INDEX              | Escalation workflow from peer negotiation -> staff mediation -> senior escalation.                      |
| disputes.resolution             | ENUM('full_refund', 'partial_refund', 'replacement', 'dismissed')                              | NULLABLE                     | Dictates how frozen escrow funds are disbursed upon closure.                                            |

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
      <svg viewBox="0 0 960 1460" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="33-marketplace-1-1-title 33-marketplace-1-1-desc">
        <title id="33-marketplace-1-1-title">ER Diagram</title>
        <desc id="33-marketplace-1-1-desc">Data Model diagram for ER Diagram illustrating relationships across users, seller_profiles, categories, listings and 5 related components.</desc>
        <defs>
          <pattern id="33-marketplace-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="33-marketplace-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="33-marketplace-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="33-marketplace-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="33-marketplace-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#33-marketplace-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 302,196 V 228 Q 302,236 310,236 H 444 Q 452,236 452,244 V 312" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#33-marketplace-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 537,68 V 32 Q 537,24 545,24 H 591 Q 599,24 599,32 V 68" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#33-marketplace-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 568,216 V 244 Q 568,252 576,252 H 792 Q 800,252 800,260 V 492 Q 800,500 792,500 H 490 Q 482,500 482,508 V 576" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#33-marketplace-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 426,480 V 516 H 422 V 576" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#33-marketplace-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 411,780 V 792 Q 411,800 403,800 H 228 Q 220,800 220,808 V 944" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#33-marketplace-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 456,780 V 812 Q 456,816 452,816 H 452 Q 448,816 448,820 V 944" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#33-marketplace-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 362,196 V 260 Q 362,268 370,268 H 446 a 6,6 0 0,1 12,0 H 808 Q 816,268 816,276 V 824 Q 816,832 808,832 H 692 Q 684,832 684,840 V 908" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#33-marketplace-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 486,480 V 524 Q 486,532 494,532 H 824 Q 832,532 832,540 V 840 Q 832,848 824,848 H 737 Q 729,848 729,856 V 908" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#33-marketplace-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 501,780 V 856 Q 501,864 509,864 H 631 Q 639,864 639,872 V 908" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#33-marketplace-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 654,1112 V 1124 Q 654,1132 646,1132 H 344 Q 336,1132 336,1140 V 1192" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#33-marketplace-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 714,1112 V 1140 Q 714,1148 706,1148 H 580 Q 572,1148 572,1156 V 1200" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#33-marketplace-1-1-arrow)"/>
        <rect class="dd-mask" x="327" y="217" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="377" y="226" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ONBOARDS WITH…</text>
        <rect class="dd-mask" x="518" y="31" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="568" y="40" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· PARENT_ID HIE…</text>
        <rect class="dd-mask" x="591" y="481" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="641" y="490" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· LEAF CATEGORY…</text>
        <rect class="dd-mask" x="430" y="540" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="480" y="549" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· PUBLISHES ITE…</text>
        <rect class="dd-mask" x="266" y="807" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="316" y="816" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ORDERED CDN G…</text>
        <rect class="dd-mask" x="456" y="874" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="506" y="883" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· CONFIGURES CA…</text>
        <rect class="dd-mask" x="824" y="544" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="872" y="553" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· PURCHASES AS…</text>
        <rect class="dd-mask" x="611" y="513" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="659" y="522" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· FULFILLS AND…</text>
        <rect class="dd-mask" x="520" y="845" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="570" y="854" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· DECREMENTED O…</text>
        <rect class="dd-mask" x="445" y="1113" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="495" y="1122" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· UNLOCKS DOUBL…</text>
        <rect class="dd-mask" x="593" y="1129" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="643" y="1138" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· FREEZES ESCRO…</text>
        <rect class="dd-mask" x="236" y="84" width="192" height="112" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="236" y="84" width="192" height="112" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="236" y1="128" x2="428" y2="128" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="248" y="99" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="248" y="118" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">users</text>
        <text class="dd-txt-ink" x="248" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id PK</text>
        <text class="dd-txt-ink" x="248" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR email UK</text>
        <text class="dd-txt-ink" x="248" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TIMESTAMP created_at</text>
        <rect class="dd-mask" x="356" y="312" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="356" y="312" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="356" y1="356" x2="548" y2="356" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="368" y="327" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="368" y="346" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">seller_profiles</text>
        <text class="dd-txt-ink" x="368" y="372" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID seller_id PK, FK</text>
        <text class="dd-txt-ink" x="368" y="390" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">SMALLINT kyc_level</text>
        <text class="dd-txt-ink" x="368" y="408" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM tier</text>
        <text class="dd-txt-ink" x="368" y="426" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">DECIMAL avg_rating</text>
        <text class="dd-txt-ink" x="368" y="444" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT review_count</text>
        <text class="dd-txt-ink" x="368" y="462" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR payout_account_id</text>
        <rect class="dd-mask" x="468" y="68" width="200" height="148" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="468" y="68" width="200" height="148" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="468" y1="112" x2="668" y2="112" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="480" y="83" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="480" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">categories</text>
        <text class="dd-txt-ink" x="480" y="128" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID category_id PK</text>
        <text class="dd-txt-ink" x="480" y="146" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID parent_id FK</text>
        <text class="dd-txt-ink" x="480" y="164" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">SMALLINT depth</text>
        <text class="dd-txt-ink" x="480" y="182" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN is_leaf</text>
        <text class="dd-txt-ink" x="480" y="200" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB allowed_attributes_json</text>
        <rect class="dd-mask" x="356" y="576" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="356" y="576" width="192" height="204" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="356" y1="620" x2="548" y2="620" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="368" y="591" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="368" y="610" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">listings</text>
        <text class="dd-txt-ink" x="368" y="636" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID listing_id PK</text>
        <text class="dd-txt-ink" x="368" y="654" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID seller_id FK</text>
        <text class="dd-txt-ink" x="368" y="672" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID category_id FK</text>
        <text class="dd-txt-ink" x="368" y="690" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR title</text>
        <text class="dd-txt-ink" x="368" y="708" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM condition</text>
        <text class="dd-txt-ink" x="368" y="726" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT price_cents</text>
        <text class="dd-txt-ink" x="368" y="744" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR currency</text>
        <text class="dd-txt-ink" x="368" y="762" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="124" y="944" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="124" y="944" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="124" y1="988" x2="316" y2="988" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="136" y="959" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="136" y="978" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">listing_photos</text>
        <text class="dd-txt-ink" x="136" y="1004" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID photo_id PK</text>
        <text class="dd-txt-ink" x="136" y="1022" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID listing_id FK</text>
        <text class="dd-txt-ink" x="136" y="1040" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR cdn_url</text>
        <text class="dd-txt-ink" x="136" y="1058" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">SMALLINT display_order</text>
        <rect class="dd-mask" x="356" y="944" width="192" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="356" y="944" width="192" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="356" y1="988" x2="548" y2="988" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="368" y="959" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="368" y="978" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">shipping_options</text>
        <text class="dd-txt-ink" x="368" y="1004" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID shipping_option_id PK</text>
        <text class="dd-txt-ink" x="368" y="1022" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID listing_id FK</text>
        <text class="dd-txt-ink" x="368" y="1040" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR destination_region</text>
        <text class="dd-txt-ink" x="368" y="1058" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT price_cents</text>
        <rect class="dd-mask" x="588" y="908" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="588" y="908" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="588" y1="952" x2="780" y2="952" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="600" y="923" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="600" y="942" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">orders</text>
        <text class="dd-txt-ink" x="600" y="968" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID order_id PK</text>
        <text class="dd-txt-ink" x="600" y="986" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID buyer_id FK</text>
        <text class="dd-txt-ink" x="600" y="1004" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID seller_id FK</text>
        <text class="dd-txt-ink" x="600" y="1022" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID listing_id FK</text>
        <text class="dd-txt-ink" x="600" y="1040" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID shipping_option_id FK</text>
        <text class="dd-txt-ink" x="600" y="1058" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT listing_price_cents</text>
        <text class="dd-txt-ink" x="600" y="1076" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">INT buyer_paid_cents</text>
        <text class="dd-txt-ink" x="600" y="1094" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="240" y="1192" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="240" y="1192" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="240" y1="1236" x2="432" y2="1236" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="252" y="1207" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="252" y="1226" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">reviews</text>
        <text class="dd-txt-ink" x="252" y="1252" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID review_id PK</text>
        <text class="dd-txt-ink" x="252" y="1270" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID order_id FK</text>
        <text class="dd-txt-ink" x="252" y="1288" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID reviewer_id FK</text>
        <text class="dd-txt-ink" x="252" y="1306" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID reviewee_id FK</text>
        <text class="dd-txt-ink" x="252" y="1324" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">SMALLINT rating</text>
        <text class="dd-txt-ink" x="252" y="1342" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">TEXT comment</text>
        <text class="dd-txt-ink" x="252" y="1360" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">BOOLEAN is_revealed</text>
        <rect class="dd-mask" x="472" y="1200" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="472" y="1200" width="192" height="168" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="472" y1="1244" x2="664" y2="1244" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="484" y="1215" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="484" y="1234" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">disputes</text>
        <text class="dd-txt-ink" x="484" y="1260" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID dispute_id PK</text>
        <text class="dd-txt-ink" x="484" y="1278" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID order_id FK, UK</text>
        <text class="dd-txt-ink" x="484" y="1296" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM reason</text>
        <text class="dd-txt-ink" x="484" y="1314" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">JSONB evidence_json</text>
        <text class="dd-txt-ink" x="484" y="1332" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM status</text>
        <text class="dd-txt-ink" x="484" y="1350" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">ENUM resolution</text>
        <line class="dd-rule" x1="40" y1="1408" x2="920" y2="1408" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1424" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1434" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1442" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="1434" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="1442" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

---

## Data Flow

1. **Seller onboarding** -- User registers and requests seller access. KYC verification progresses through levels: email verification (level 1), government ID upload (level 2), address verification (level 3), business documentation (level 4). Each level unlocks higher selling limits. A `seller_profiles` row is created.

2. **Listing creation** -- Seller selects a leaf category, which determines the available attributes (from allowed_attributes_json). They fill in title, description, condition, price, and category-specific attributes. Photos are uploaded and assigned display_order. Shipping options are configured. The listing starts as draft, then published to active.

3. **Quality scoring** -- The platform computes quality_score based on: number of photos (min 3 for high score), description word count (>100 words), price competitiveness (compared to similar listings), seller rating, and historical conversion rate. Quality_score influences search ranking.

4. **Discovery** -- Buyers browse by category tree or search by keywords. Results are ranked by a combination of quality_score, relevance, seller tier, view_count, and quantity_sold. Filters apply on category attributes, price range, condition, shipping destination, and seller rating.

5. **Purchase** -- Buyer selects a listing and shipping option. Payment is authorized through the payment processor. An `orders` row is created with status=paid. The platform_fee and seller_payout are calculated and locked. Listing quantity is decremented.

6. **Escrow** -- Payment funds are held in escrow (status=escrowed). The seller is notified to ship. This is the critical trust mechanism: the buyer's money is held by the platform, not sent to the seller.

7. **Shipping** -- Seller ships the item and enters the tracking_number. Order status changes to shipped. The buyer can track delivery.

8. **Delivery confirmation** -- When tracking shows delivered, or the buyer confirms receipt, status changes to delivered. A grace period (e.g., 3 days) begins for the buyer to inspect the item.

9. **Escrow release** -- After the grace period without dispute, status changes to completed. Escrow is released: seller_payout is transferred to the seller's payout_account_id. Platform retains platform_fee as revenue.

10. **Bilateral reviews** -- Both buyer and seller are prompted to leave reviews. Reviews are held until both parties submit (or the review window closes), then revealed simultaneously. Seller's avg_rating and review_count are updated. Tier re-evaluation may occur.

11. **Dispute flow** -- If the buyer is unhappy (item not received, not as described, damaged):
    - Buyer opens a dispute (status=open) with reason and evidence (photos, messages)
    - Seller responds with counter-evidence (tracking proof, listing photos)
    - If unresolved, status changes to mediation and platform staff reviews
    - Resolution options: full_refund (escrow returned to buyer), partial_refund, replacement (seller ships new item), dismissed (escrow released to seller)
    - If either party disagrees, dispute can be escalated

### Purchase and Escrow Flow

```html preview title="Purchase and Escrow Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Purchase and Escrow Flow</title>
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
    <h1>Purchase and Escrow Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 2020" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="33-marketplace-2-2-title 33-marketplace-2-2-desc">
        <title id="33-marketplace-2-2-title">Purchase and Escrow Flow</title>
        <desc id="33-marketplace-2-2-desc">Architecture diagram for Purchase and Escrow Flow illustrating relationships across Buyer selects listing + shipping, Authorize payment, Create order: status=paid, Calculate platform_fee + seller_payout and 13 related co</desc>
        <defs>
          <pattern id="33-marketplace-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="33-marketplace-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="33-marketplace-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="33-marketplace-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="33-marketplace-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#33-marketplace-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 478,104 V 121 Q 478,124 481,124 H 481 Q 484,124 484,127 V 168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 488,224 V 236 Q 488,244 480,244 H 480 Q 472,244 472,252 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 492,348 V 360 Q 492,368 484,368 H 483 Q 475,368 475,376 V 412" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,468 V 481 Q 482,488 475,488 H 475 Q 468,488 468,495 V 532" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,588 V 608 H 482 V 652" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,712 V 732 H 478 V 776" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,832 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,952 V 1016" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 478,1072 V 1092 H 482 V 1136" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,1192 V 1212 H 480 V 1256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,1312 V 1332 H 482 V 1376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 482,1432 V 1496" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#33-marketplace-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 454,1560 V 1572 Q 454,1580 446,1580 H 400 Q 392,1580 392,1588 V 1640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 396,1696 V 1708 Q 396,1716 404,1716 H 474 Q 482,1716 482,1724 V 1760" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 482,1816 V 1836 H 480 V 1880" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 510,1560 V 1588 Q 510,1596 518,1596 H 568 Q 576,1596 576,1604 V 1640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-2-2-arrow)"/>
        <path data-motion-item data-step="7" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 482,1432 V 1496"/>
        <rect class="dd-mask" x="411" y="1587" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="423" y="1596" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="527" y="1577" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="543" y="1586" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Buyer selects listing + shipping, Authorize payment">
          <rect class="dd-mask" x="376" y="48" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="48" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Buyer selects listing +</text>
          <text class="dd-txt-ink" x="478" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">shipping</text>
          <rect class="dd-mask" x="400" y="168" width="160" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="400" y="168" width="160" height="56" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="480" y="200" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Authorize payment</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Create order, Calculate platform_fee + seller_payout">
          <rect class="dd-mask" x="412" y="288" width="136" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="288" width="136" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="314" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create order</text>
          <text class="dd-txt-muted" x="480" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status=paid</text>
          <rect class="dd-mask" x="376" y="412" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="412" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="437" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Calculate platform_fee +</text>
          <text class="dd-txt-ink" x="482" y="452" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">seller_payout</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Decrement listing quantity, Hold funds in escrow">
          <rect class="dd-mask" x="368" y="532" width="224" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="532" width="224" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="564" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Decrement listing quantity</text>
          <rect class="dd-mask" x="392" y="652" width="180" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="652" width="180" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="678" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hold funds in escrow</text>
          <text class="dd-txt-muted" x="482" y="696" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">status=escrowed</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Notify seller to ship, Seller ships + enters tracking_number">
          <rect class="dd-mask" x="384" y="776" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="776" width="188" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="808" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notify seller to ship</text>
          <rect class="dd-mask" x="384" y="896" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="896" width="188" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="921" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Seller ships + enters</text>
          <text class="dd-txt-ink" x="478" y="936" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">tracking_number</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: status=shipped, Tracking shows delivered">
          <rect class="dd-mask" x="408" y="1016" width="140" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="408" y="1016" width="140" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="1048" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">status=shipped</text>
          <rect class="dd-mask" x="376" y="1136" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1136" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="1168" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tracking shows delivered</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: status=delivered, Grace period: 3 days">
          <rect class="dd-mask" x="404" y="1256" width="152" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1256" width="152" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1288" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">status=delivered</text>
          <rect class="dd-mask" x="392" y="1376" width="180" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="1376" width="180" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="1408" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Grace period: 3 days</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Buyer files dispute?, status=completed, Open dispute">
          <rect class="dd-mask" x="392" y="1496" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="392" y="1496" width="180" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="400" y="1502" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="420" y="1511" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="482" y="1539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Buyer files dispute?</text>
          <rect class="dd-mask" x="316" y="1640" width="152" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="316" y="1640" width="152" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="392" y="1672" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">status=completed</text>
          <rect class="dd-mask" x="508" y="1640" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="508" y="1640" width="136" height="56" rx="20" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="576" y="1672" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Open dispute</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Release escrow to seller, Platform retains platform_fee">
          <rect class="dd-mask" x="376" y="1760" width="212" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1760" width="212" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="1792" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Release escrow to seller</text>
          <rect class="dd-mask" x="404" y="1880" width="152" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1880" width="152" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="1905" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Platform retains</text>
          <text class="dd-txt-ink" x="480" y="1920" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">platform_fee</text>
        </g>
        <line class="dd-rule" x1="40" y1="1968" x2="920" y2="1968" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1984" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1996" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="2004" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="155" y="1996" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="175" y="2004" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-focal" x="285" y="1996" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="305" y="2004" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="405" y="1996" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="425" y="2004" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

### Dispute Resolution Flow

```html preview title="Dispute Resolution Flow"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dispute Resolution Flow</title>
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
    <h1>Dispute Resolution Flow</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1324" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="33-marketplace-3-3-title 33-marketplace-3-3-desc">
        <title id="33-marketplace-3-3-title">Dispute Resolution Flow</title>
        <desc id="33-marketplace-3-3-desc">Architecture diagram for Dispute Resolution Flow illustrating relationships across Buyer opens dispute with reason + evidence, status=open, Seller responds with counter-evidence, Resolved between buyer and seller? and 10</desc>
        <defs>
          <pattern id="33-marketplace-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="33-marketplace-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="33-marketplace-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="33-marketplace-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="33-marketplace-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#33-marketplace-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,108 V 128 H 484 V 172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 476,228 V 245 Q 476,248 473,248 H 473 Q 470,248 470,251 V 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 488,352 V 372 H 492 V 416" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 457,484 V 496 Q 457,504 449,504 H 390 Q 382,504 382,512 V 564" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 503,484 V 512 Q 503,520 511,520 H 596 Q 604,520 604,528 V 564" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 608,624 V 636 Q 608,644 600,644 H 481 Q 473,644 473,652 V 688" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 431,752 V 764 Q 431,772 423,772 H 190 Q 182,772 182,780 V 864" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 464,752 V 780 Q 464,788 456,788 H 386 Q 378,788 378,796 V 864" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 496,752 V 796 Q 496,804 504,804 H 558 Q 566,804 566,812 V 864" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 529,752 V 812 Q 529,820 537,820 H 560 a 6,6 0 0,1 12,0 H 764 Q 772,820 772,828 V 864" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 186,924 V 936 Q 186,944 194,944 H 430 Q 438,944 438,952 V 1036" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#33-marketplace-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 374,920 V 952 Q 374,960 382,960 H 432 a 6,6 0 0,1 12,0 H 458 Q 466,960 466,968 V 1036" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 570,924 V 968 Q 570,976 562,976 H 502 Q 494,976 494,984 V 1036" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 776,924 V 984 Q 776,992 768,992 H 530 Q 522,992 522,1000 V 1036" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 461,1100 V 1112 Q 461,1120 453,1120 H 396 Q 388,1120 388,1128 V 1180" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 507,1100 V 1128 Q 507,1136 515,1136 H 566 Q 574,1136 574,1144 V 1180" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-marketplace-3-3-arrow)"/>
        <path data-motion-item data-step="7" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 186,924 V 936 Q 186,944 194,944 H 430 Q 438,944 438,952 V 1036"/>
        <rect class="dd-mask" x="404" y="511" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="420" y="520" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="542" y="501" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="554" y="510" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="408" y="1127" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="424" y="1136" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="528" y="1117" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="540" y="1126" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Buyer opens dispute, status=open">
          <rect class="dd-mask" x="392" y="48" width="176" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="392" y="48" width="176" height="60" rx="20" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Buyer opens dispute</text>
          <text class="dd-txt-muted" x="480" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with reason + evidence</text>
          <rect class="dd-mask" x="412" y="172" width="136" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="172" width="136" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="204" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">status=open</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Seller responds">
          <rect class="dd-mask" x="400" y="292" width="156" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="292" width="156" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="318" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Seller responds</text>
          <text class="dd-txt-muted" x="478" y="336" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with counter-evidence</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Resolved between">
          <rect class="dd-mask" x="404" y="416" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="416" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="422" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="432" y="431" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="453" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Resolved between</text>
          <text class="dd-txt-muted" x="480" y="471" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">buyer and seller?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Apply agreed resolution, status=mediation">
          <rect class="dd-mask" x="280" y="564" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="564" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="382" y="596" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Apply agreed resolution</text>
          <rect class="dd-mask" x="524" y="564" width="160" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="524" y="564" width="160" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="604" y="590" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">status=mediation</text>
          <text class="dd-txt-muted" x="604" y="608" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Platform staff reviews</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Resolution decision">
          <rect class="dd-mask" x="392" y="688" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="688" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="694" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="420" y="703" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="731" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Resolution decision</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Full refund:, Partial refund, Replacement:">
          <rect class="dd-mask" x="96" y="864" width="172" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="96" y="864" width="172" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="182" y="890" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Full refund:</text>
          <text class="dd-txt-muted" x="182" y="908" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">escrow returned to buyer</text>
          <rect class="dd-mask" x="308" y="864" width="140" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="864" width="140" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="378" y="896" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Partial refund</text>
          <rect class="dd-mask" x="488" y="864" width="156" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="864" width="156" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="566" y="890" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Replacement:</text>
          <text class="dd-txt-muted" x="566" y="908" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">seller ships new item</text>
          <rect class="dd-mask" x="684" y="864" width="176" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="684" y="864" width="176" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="772" y="890" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dismissed:</text>
          <text class="dd-txt-muted" x="772" y="908" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">escrow released to seller</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Party disagrees?">
          <rect class="dd-mask" x="404" y="1036" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="1036" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="1042" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="432" y="1051" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="1079" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Party disagrees?</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: status=escalated, Dispute closed">
          <rect class="dd-mask" x="312" y="1180" width="152" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="312" y="1180" width="152" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="388" y="1206" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">status=escalated</text>
          <text class="dd-txt-muted" x="388" y="1224" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Senior review</text>
          <rect class="dd-mask" x="504" y="1180" width="140" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="504" y="1180" width="140" height="56" rx="20" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="574" y="1212" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dispute closed</text>
        </g>
        <line class="dd-rule" x1="40" y1="1272" x2="920" y2="1272" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1288" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-external" x="40" y="1300" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1308" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-backend" x="160" y="1300" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="1308" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="275" y="1300" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1308" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

## Interview Discussion Points

**Q: Why escrow instead of direct payment to sellers?**
Without escrow, the marketplace has no leverage over the transaction. If a buyer pays a seller directly and the item never arrives, the platform cannot intervene. Escrow gives the platform control: funds are released only after successful delivery. This is what makes strangers willing to transact.

**Q: How do you prevent review manipulation?**
Several mechanisms: (1) Reviews require a completed order (no fake reviews without a purchase). (2) Bilateral reveal prevents retaliation. (3) Anomaly detection flags suspicious patterns (many 5-star reviews from new accounts). (4) Review text is checked for incentivized language ("seller offered me a discount for 5 stars").

**Q: How does the category hierarchy scale?**
The self-referencing tree with depth and is_leaf flags supports any depth. For performance, the full category tree is cached (it changes infrequently). Breadcrumb navigation (Electronics > Computers > Laptops > Gaming) is computed by walking parent_id up to root. Category-specific attributes enable structured filtering without schema changes.

**Q: How do you handle multi-currency?**
Each listing has its own currency. At checkout, the platform converts to the buyer's preferred currency using current exchange rates. The order stores the original listing currency and price for the seller, plus the converted amount for the buyer. Exchange rate risk is managed by the platform.

**Q: Why seller tiers instead of just ratings?**
Ratings alone do not capture the full picture. A seller with a 4.8 rating but 3 sales is very different from one with 4.7 and 10,000 sales. Tiers combine multiple signals (rating, volume, response rate, dispute rate) into a single, actionable badge that buyers understand. Tiers also give the platform levers to incentivize desired behavior (lower fees for top-rated sellers).
